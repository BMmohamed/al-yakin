import { supabase } from "@/lib/supabaseClient";
import type { HomepageConfig, ShowroomState } from "@/types/admin";
import type { Car } from "@/types/car";

/** Public Supabase Storage bucket holding car and homepage images. */
export const CAR_IMAGES_BUCKET = "car-images";

const ONE_YEAR_SECONDS = "31536000";

function getBucketPublicPrefix(): string | null {
  if (!supabase) return null;
  const { data } = supabase.storage.from(CAR_IMAGES_BUCKET).getPublicUrl("");
  // getPublicUrl("") yields ".../object/public/car-images/" (with or without the trailing slash).
  return data.publicUrl.replace(/\/?$/, "/");
}

/** Returns the object path inside our bucket, or null for any other URL (presets, data: URLs, other hosts). */
export function storagePathFromPublicUrl(url: string | null | undefined): string | null {
  if (typeof url !== "string" || !url) return null;
  const prefix = getBucketPublicPrefix();
  if (!prefix || !url.startsWith(prefix)) return null;
  const path = decodeURIComponent(url.slice(prefix.length).split("?")[0] ?? "");
  return path && !path.includes("..") ? path : null;
}

export function isOwnStorageUrl(url: string | null | undefined): boolean {
  return storagePathFromPublicUrl(url) !== null;
}

function sanitizeFolder(folder: string): string {
  return folder
    .split("/")
    .map((part) => part.toLowerCase().replace(/[^a-z0-9_-]+/g, "-").replace(/(^-|-$)/g, ""))
    .filter(Boolean)
    .join("/");
}

function randomId(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  return `${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

/**
 * Uploads an image blob to `car-images/<folder>/<uuid>.<ext>` and returns its public URL.
 * Throws with a readable Arabic message on failure.
 */
export async function uploadImageToStorage(blob: Blob, folder: string): Promise<string> {
  if (!supabase) {
    throw new Error("Supabase غير مهيأ؛ لا يمكن رفع الصور.");
  }
  const ext = blob.type === "image/webp" ? "webp" : blob.type === "image/png" ? "png" : "jpg";
  const safeFolder = sanitizeFolder(folder) || "misc";
  const path = `${safeFolder}/${randomId()}.${ext}`;

  const { error } = await supabase.storage.from(CAR_IMAGES_BUCKET).upload(path, blob, {
    contentType: blob.type || "image/webp",
    cacheControl: ONE_YEAR_SECONDS,
    upsert: false,
  });
  if (error) {
    console.error("[Storage] upload failed:", path, error);
    throw new Error(`تعذر رفع الصورة إلى التخزين: ${error.message}`);
  }

  const { data } = supabase.storage.from(CAR_IMAGES_BUCKET).getPublicUrl(path);
  return data.publicUrl;
}

/** All image URLs a car references (colors + gallery). */
export function getCarImageUrls(car: Pick<Car, "colors" | "gallery">): string[] {
  return [
    ...car.colors.map((c) => c.image),
    ...(car.gallery ?? []).map((g) => g.url),
  ].filter((url): url is string => typeof url === "string" && url.length > 0);
}

function getHomepageImageUrls(homepage: HomepageConfig): string[] {
  return [homepage.heroImage, homepage.trendingImage].filter(Boolean);
}

/** Every image URL still in use in the showroom, optionally ignoring one car. */
export function collectReferencedImageUrls(
  state: ShowroomState,
  options: { excludeCarId?: string; excludeHomepage?: boolean } = {}
): Set<string> {
  const urls = new Set<string>();
  for (const car of state.cars) {
    if (car.id === options.excludeCarId) continue;
    getCarImageUrls(car).forEach((url) => urls.add(url));
  }
  if (!options.excludeHomepage) {
    getHomepageImageUrls(state.homepage).forEach((url) => urls.add(url));
  }
  return urls;
}

/**
 * Deletes images from our bucket. URLs that are not ours (presets, data: URLs) or that are
 * still referenced (`keep`) are skipped. Failures are logged, never thrown.
 */
export async function deleteStorageImages(
  urls: Iterable<string>,
  keep: Set<string> = new Set()
): Promise<void> {
  if (!supabase) return;
  const paths = Array.from(
    new Set(
      Array.from(urls)
        .filter((url) => !keep.has(url))
        .map(storagePathFromPublicUrl)
        .filter((path): path is string => path !== null)
    )
  );
  if (paths.length === 0) return;

  const { error } = await supabase.storage.from(CAR_IMAGES_BUCKET).remove(paths);
  if (error) {
    console.error("[Storage] delete failed:", paths, error);
  }
}

/** Deletes every file in `car-images/<folder>/` except those still referenced. */
export async function deleteStorageFolder(folder: string, keep: Set<string>): Promise<void> {
  const client = supabase;
  if (!client) return;
  const safeFolder = sanitizeFolder(folder);
  if (!safeFolder) return;

  const { data, error } = await client.storage
    .from(CAR_IMAGES_BUCKET)
    .list(safeFolder, { limit: 1000 });
  if (error) {
    console.error("[Storage] list failed:", safeFolder, error);
    return;
  }

  const urls = (data ?? [])
    .filter((item) => item.id !== null) // skip nested "folders"
    .map((item) => {
      const { data: pub } = client.storage
        .from(CAR_IMAGES_BUCKET)
        .getPublicUrl(`${safeFolder}/${item.name}`);
      return pub.publicUrl;
    });
  await deleteStorageImages(urls, keep);
}
