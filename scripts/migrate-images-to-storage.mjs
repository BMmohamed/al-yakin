#!/usr/bin/env node
/**
 * One-time migration: move Base64 images (data:image/...;base64,...) stored inside
 * al_yaqeen_cars and al_yaqeen_settings into the public Supabase Storage bucket
 * "car-images", and replace them with their public URLs.
 *
 * Usage (from the project root):
 *   node scripts/migrate-images-to-storage.mjs                 # same as --dry-run
 *   node scripts/migrate-images-to-storage.mjs --dry-run       # report only, writes nothing
 *   node scripts/migrate-images-to-storage.mjs --apply         # backup, upload, verify, update
 *   node scripts/migrate-images-to-storage.mjs --restore backups/<file>.json
 *
 * Credentials are read from .env.migration (git-ignored):
 *   SUPABASE_URL=https://<project-ref>.supabase.co
 *   SUPABASE_SERVICE_ROLE_KEY=<service_role / secret key>
 *
 * Safety:
 *   - --apply writes a full JSON backup of both tables to backups/ and re-reads it
 *     before touching any row; it stops if the backup does not match.
 *   - Every image is uploaded, then downloaded from its public URL and compared
 *     byte-for-byte (sha256) before any row is updated.
 *   - A row is updated only if ALL of its images were migrated and verified; it is
 *     re-read afterwards to confirm no data: image remains.
 *   - Re-running is safe: file names are content hashes, so nothing is duplicated.
 */

import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { createClient } from "@supabase/supabase-js";

const BUCKET = "car-images";
const CARS_TABLE = "al_yaqeen_cars";
const SETTINGS_TABLE = "al_yaqeen_settings";
const MAX_FILE_BYTES = 5 * 1024 * 1024; // matches the bucket's file_size_limit
const ONE_YEAR_SECONDS = "31536000";
const DATA_URL_RE = /^data:(image\/(?:webp|jpeg|jpg|png));base64,([A-Za-z0-9+/=\s]+)$/i;

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const BACKUP_DIR = path.join(ROOT, "backups");

// ---------------------------------------------------------------------------
// CLI + env
// ---------------------------------------------------------------------------

function parseArgs(argv) {
  const args = { mode: "dry-run", restoreFile: null };
  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    if (arg === "--dry-run") args.mode = "dry-run";
    else if (arg === "--apply") args.mode = "apply";
    else if (arg === "--restore") {
      args.mode = "restore";
      args.restoreFile = argv[i + 1];
      i += 1;
    } else {
      throw new Error(`Unknown argument: ${arg}`);
    }
  }
  if (args.mode === "restore" && !args.restoreFile) {
    throw new Error("--restore needs a backup file path.");
  }
  return args;
}

function loadEnvFile(file) {
  if (!existsSync(file)) {
    throw new Error(`Missing ${path.basename(file)} in the project root.`);
  }
  const env = {};
  for (const rawLine of readFileSync(file, "utf8").split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line || line.startsWith("#")) continue;
    const eq = line.indexOf("=");
    if (eq === -1) continue;
    const key = line.slice(0, eq).trim();
    let value = line.slice(eq + 1).trim();
    if ((value.startsWith('"') && value.endsWith('"')) || (value.startsWith("'") && value.endsWith("'"))) {
      value = value.slice(1, -1);
    }
    env[key] = value;
  }
  return env;
}

function describeKey(key) {
  if (key.startsWith("sb_secret_")) return "secret";
  if (key.startsWith("sb_publishable_")) return "publishable";
  const parts = key.split(".");
  if (parts.length === 3) {
    try {
      const payload = JSON.parse(Buffer.from(parts[1], "base64url").toString("utf8"));
      return payload.role ?? "unknown";
    } catch {
      return "unknown";
    }
  }
  return "unknown";
}

function createAdminClient() {
  const env = loadEnvFile(path.join(ROOT, ".env.migration"));
  const url = env.SUPABASE_URL;
  const key = env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !/^https:\/\/[^/]+$/.test(url.replace(/\/$/, ""))) {
    throw new Error("SUPABASE_URL is missing or not of the form https://<project-ref>.supabase.co");
  }
  if (!key) throw new Error("SUPABASE_SERVICE_ROLE_KEY is missing.");
  const kind = describeKey(key);
  if (kind !== "service_role" && kind !== "secret") {
    throw new Error(
      `SUPABASE_SERVICE_ROLE_KEY looks like a "${kind}" key. Use the service_role (legacy) or secret (sb_secret_...) key.`
    );
  }
  return {
    url: url.replace(/\/$/, ""),
    client: createClient(url.replace(/\/$/, ""), key, {
      auth: { persistSession: false, autoRefreshToken: false },
    }),
  };
}

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

const sha256 = (buf) => createHash("sha256").update(buf).digest("hex");
const kb = (bytes) => `${(bytes / 1024).toFixed(1)} KB`;
const mb = (bytes) => `${(bytes / 1024 / 1024).toFixed(2)} MB`;

function safeSegment(value) {
  return String(value).toLowerCase().replace(/[^a-z0-9_-]+/g, "-").replace(/(^-|-$)/g, "") || "item";
}

function parseDataUrl(value) {
  const match = DATA_URL_RE.exec(value);
  if (!match) return null;
  const mime = match[1].toLowerCase() === "image/jpg" ? "image/jpeg" : match[1].toLowerCase();
  const bytes = Buffer.from(match[2].replace(/\s+/g, ""), "base64");
  const ext = mime === "image/webp" ? "webp" : mime === "image/png" ? "png" : "jpg";
  return { mime, ext, bytes };
}

/** Walks any JSON value and returns every string that is a data:image URL, with its location. */
function findDataImages(value, location, found = []) {
  if (typeof value === "string") {
    if (value.startsWith("data:image")) found.push({ location, value });
  } else if (Array.isArray(value)) {
    value.forEach((item, idx) => findDataImages(item, `${location}[${idx}]`, found));
  } else if (value && typeof value === "object") {
    for (const [key, item] of Object.entries(value)) findDataImages(item, `${location}.${key}`, found);
  }
  return found;
}

/** Deep-copies a JSON value replacing strings found in `replacements` (data URL -> public URL). */
function replaceStrings(value, replacements) {
  if (typeof value === "string") return replacements.get(value) ?? value;
  if (Array.isArray(value)) return value.map((item) => replaceStrings(item, replacements));
  if (value && typeof value === "object") {
    return Object.fromEntries(Object.entries(value).map(([k, v]) => [k, replaceStrings(v, replacements)]));
  }
  return value;
}

async function fetchAll(client) {
  const cars = await client.from(CARS_TABLE).select("*").order("sort_order", { ascending: true });
  if (cars.error) throw new Error(`Reading ${CARS_TABLE} failed: ${cars.error.message}`);
  const settings = await client.from(SETTINGS_TABLE).select("*");
  if (settings.error) throw new Error(`Reading ${SETTINGS_TABLE} failed: ${settings.error.message}`);
  return { cars: cars.data ?? [], settings: settings.data ?? [] };
}

/** Builds the migration plan: per row, which columns hold which data: images. */
function buildPlan(data) {
  const rows = [];
  for (const car of data.cars) {
    const columns = {};
    for (const [column, value] of Object.entries(car)) {
      const images = findDataImages(value, column);
      if (images.length > 0) columns[column] = images;
    }
    rows.push({ table: CARS_TABLE, id: car.id, label: `${car.brand_en ?? ""} ${car.model ?? ""}`.trim() || car.id, folder: `cars/${safeSegment(car.id)}`, row: car, columns });
  }
  for (const setting of data.settings) {
    const columns = {};
    const images = findDataImages(setting.config, "config");
    if (images.length > 0) columns.config = images;
    rows.push({ table: SETTINGS_TABLE, id: setting.id, label: `settings:${setting.id}`, folder: `site/${safeSegment(setting.id)}`, row: setting, columns });
  }
  return rows;
}

function printReport(plan) {
  const totals = {};
  let invalidCount = 0;
  console.log("\n=== Base64 images found ===");
  for (const entry of plan) {
    const images = Object.values(entry.columns).flat();
    const t = (totals[entry.table] ??= { rows: 0, rowsWithImages: 0, images: 0, unique: new Set(), bytes: 0, uniqueBytes: 0 });
    t.rows += 1;
    if (images.length === 0) continue;
    t.rowsWithImages += 1;
    let rowBytes = 0;
    const lines = [];
    for (const img of images) {
      const parsed = parseDataUrl(img.value);
      if (!parsed) {
        invalidCount += 1;
        lines.push(`    ! ${img.location}: unsupported data URL (${img.value.slice(0, 40)}...)`);
        continue;
      }
      t.images += 1;
      t.bytes += parsed.bytes.length;
      rowBytes += parsed.bytes.length;
      const hash = sha256(parsed.bytes);
      if (!t.unique.has(hash)) {
        t.unique.add(hash);
        t.uniqueBytes += parsed.bytes.length;
      }
      const tooBig = parsed.bytes.length > MAX_FILE_BYTES ? "  !! larger than 5 MB bucket limit" : "";
      lines.push(`    - ${img.location}: ${parsed.mime}, ${kb(parsed.bytes.length)}${tooBig}`);
    }
    console.log(`\n[${entry.table}] ${entry.label} (id=${entry.id}) — ${images.length} image(s), ${kb(rowBytes)}`);
    lines.forEach((line) => console.log(line));
  }

  console.log("\n=== Summary ===");
  for (const [table, t] of Object.entries(totals)) {
    console.log(
      `${table}: ${t.rows} row(s), ${t.rowsWithImages} with Base64 images, ${t.images} image reference(s) = ${mb(t.bytes)}; ` +
        `${t.unique.size} unique file(s) to upload = ${mb(t.uniqueBytes)}`
    );
  }
  if (invalidCount > 0) console.log(`Unsupported data URLs (rows containing them will be skipped): ${invalidCount}`);
  return { invalidCount };
}

// ---------------------------------------------------------------------------
// Backup
// ---------------------------------------------------------------------------

function writeVerifiedBackup(data) {
  mkdirSync(BACKUP_DIR, { recursive: true });
  const stamp = new Date().toISOString().replace(/[:.]/g, "-");
  const file = path.join(BACKUP_DIR, `al_yaqeen-${stamp}.json`);
  const payload = { created_at: new Date().toISOString(), tables: { [CARS_TABLE]: data.cars, [SETTINGS_TABLE]: data.settings } };
  const serialized = JSON.stringify(payload, null, 2);
  writeFileSync(file, serialized, "utf8");

  const reread = JSON.parse(readFileSync(file, "utf8"));
  const ok =
    reread.tables?.[CARS_TABLE]?.length === data.cars.length &&
    reread.tables?.[SETTINGS_TABLE]?.length === data.settings.length &&
    JSON.stringify(reread.tables) === JSON.stringify(payload.tables);
  if (!ok) throw new Error(`Backup verification failed for ${file}. Nothing was changed.`);
  console.log(`\nBackup written and verified: ${path.relative(ROOT, file)} (${mb(Buffer.byteLength(serialized))}, ${data.cars.length} car rows, ${data.settings.length} settings rows)`);
  return file;
}

// ---------------------------------------------------------------------------
// Upload + verify
// ---------------------------------------------------------------------------

async function uploadAndVerify(client, folder, parsed, cache) {
  const hash = sha256(parsed.bytes);
  const cached = cache.get(hash);
  if (cached) return cached;

  if (parsed.bytes.length > MAX_FILE_BYTES) {
    throw new Error(`file is ${mb(parsed.bytes.length)}, above the 5 MB bucket limit`);
  }

  const objectPath = `${folder}/${hash.slice(0, 32)}.${parsed.ext}`;
  const { error } = await client.storage.from(BUCKET).upload(objectPath, parsed.bytes, {
    contentType: parsed.mime,
    cacheControl: ONE_YEAR_SECONDS,
    upsert: false,
  });
  const alreadyExists = error && /exist|duplicate/i.test(`${error.message} ${error.statusCode ?? ""} ${error.error ?? ""}`);
  if (error && !alreadyExists) throw new Error(`upload failed: ${error.message}`);

  const { data } = client.storage.from(BUCKET).getPublicUrl(objectPath);
  const publicUrl = data.publicUrl;

  const response = await fetch(publicUrl, { cache: "no-store" });
  if (!response.ok) throw new Error(`public URL returned HTTP ${response.status}`);
  const body = Buffer.from(await response.arrayBuffer());
  if (body.length !== parsed.bytes.length || sha256(body) !== hash) {
    throw new Error(`public URL content does not match (got ${body.length} bytes, expected ${parsed.bytes.length})`);
  }

  const result = { publicUrl, objectPath, reused: Boolean(alreadyExists) };
  cache.set(hash, result);
  return result;
}

async function migrateRow(client, entry, cache) {
  const replacements = new Map();
  for (const images of Object.values(entry.columns)) {
    for (const img of images) {
      if (replacements.has(img.value)) continue;
      const parsed = parseDataUrl(img.value);
      if (!parsed) throw new Error(`${img.location}: unsupported data URL`);
      try {
        const uploaded = await uploadAndVerify(client, entry.folder, parsed, cache);
        replacements.set(img.value, uploaded.publicUrl);
        console.log(`    ✓ ${img.location} -> ${uploaded.objectPath}${uploaded.reused ? " (already uploaded, verified)" : ""}`);
      } catch (err) {
        throw new Error(`${img.location}: ${err.message}`);
      }
    }
  }

  const update = {};
  for (const column of Object.keys(entry.columns)) {
    update[column] = replaceStrings(entry.row[column], replacements);
  }

  const { error } = await client.from(entry.table).update(update).eq("id", entry.id);
  if (error) throw new Error(`row update failed: ${error.message}`);

  const { data: after, error: readError } = await client
    .from(entry.table)
    .select(Object.keys(update).join(","))
    .eq("id", entry.id)
    .single();
  if (readError) throw new Error(`re-read failed: ${readError.message}`);
  for (const column of Object.keys(update)) {
    if (JSON.stringify(after[column]) !== JSON.stringify(update[column])) {
      throw new Error(`re-read mismatch in column ${column}`);
    }
    if (findDataImages(after[column], column).length > 0) {
      throw new Error(`column ${column} still contains data: images after update`);
    }
  }
  return replacements.size;
}

// ---------------------------------------------------------------------------
// Modes
// ---------------------------------------------------------------------------

async function runDryRun(client) {
  const data = await fetchAll(client);
  const plan = buildPlan(data);
  printReport(plan);
  console.log("\nDry run only: nothing was uploaded, backed up or changed.");
}

async function runApply(client) {
  const data = await fetchAll(client);
  const plan = buildPlan(data);
  printReport(plan);

  writeVerifiedBackup(data);

  const cache = new Map();
  const results = { migrated: [], skipped: [], unchanged: 0 };
  for (const entry of plan) {
    if (Object.keys(entry.columns).length === 0) {
      results.unchanged += 1;
      continue;
    }
    console.log(`\n→ [${entry.table}] ${entry.label} (id=${entry.id})`);
    try {
      const count = await migrateRow(client, entry, cache);
      results.migrated.push(entry.label);
      console.log(`  ✔ row updated (${count} image(s)) and verified`);
    } catch (err) {
      results.skipped.push(`${entry.label}: ${err.message}`);
      console.error(`  ✘ row NOT updated: ${err.message}`);
    }
  }

  console.log("\n=== Apply result ===");
  console.log(`Rows migrated: ${results.migrated.length}`);
  console.log(`Rows without Base64 images (untouched): ${results.unchanged}`);
  console.log(`Rows skipped (left exactly as they were): ${results.skipped.length}`);
  results.skipped.forEach((line) => console.log(`  - ${line}`));
  if (results.skipped.length > 0) process.exitCode = 1;
}

async function runRestore(client, file) {
  const fullPath = path.resolve(ROOT, file);
  const backup = JSON.parse(readFileSync(fullPath, "utf8"));
  const cars = backup.tables?.[CARS_TABLE];
  const settings = backup.tables?.[SETTINGS_TABLE];
  if (!Array.isArray(cars) || !Array.isArray(settings)) throw new Error("Not a valid backup file.");

  console.log(`Restoring image columns from ${path.relative(ROOT, fullPath)} (${cars.length} cars, ${settings.length} settings rows)`);
  let failures = 0;
  for (const car of cars) {
    const { error } = await client
      .from(CARS_TABLE)
      // Only the image-bearing columns: prices, trims and texts edited after the backup are kept.
      .update({ colors: car.colors, gallery: car.gallery })
      .eq("id", car.id);
    if (error) {
      failures += 1;
      console.error(`  ✘ ${car.id}: ${error.message}`);
    } else console.log(`  ✓ ${car.id}`);
  }
  for (const setting of settings) {
    const { error } = await client.from(SETTINGS_TABLE).update({ config: setting.config }).eq("id", setting.id);
    if (error) {
      failures += 1;
      console.error(`  ✘ settings:${setting.id}: ${error.message}`);
    } else console.log(`  ✓ settings:${setting.id}`);
  }
  console.log(failures === 0 ? "Restore complete." : `Restore finished with ${failures} failure(s).`);
  if (failures > 0) process.exitCode = 1;
}

async function main() {
  const args = parseArgs(process.argv.slice(2));
  const { url, client } = createAdminClient();
  console.log(`Mode: ${args.mode} | Project: ${new URL(url).host} | Bucket: ${BUCKET}`);

  if (args.mode === "dry-run") await runDryRun(client);
  else if (args.mode === "apply") await runApply(client);
  else await runRestore(client, args.restoreFile);
}

main().catch((err) => {
  console.error(`\nERROR: ${err.message}`);
  process.exitCode = 1;
});
