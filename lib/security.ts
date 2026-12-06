const SAFE_RASTER_DATA_IMAGE_RE =
  /^data:image\/(webp|jpeg|jpg|png|avif|gif);base64,[A-Za-z0-9+/=\s]+$/i;
const SAFE_HEX_COLOR_RE = /^#([0-9a-f]{3}|[0-9a-f]{6})$/i;
const CSV_FORMULA_PREFIX_RE = /^[\s]*[=+\-@\t\r]/;

/**
 * Validates image/media URLs to allow only local paths, HTTPS URLs,
 * or safe raster data URLs (rejecting javascript:, data:text/html, and inline SVGs).
 */
export function sanitizeMediaUrl(
  rawUrl: string | null | undefined,
  fallback = "/images/cars/jetour-t2.jpg"
): string {
  if (typeof rawUrl !== "string") return fallback;
  const trimmed = rawUrl.trim();
  if (!trimmed) return fallback;

  if (trimmed.startsWith("/") && !trimmed.startsWith("//")) {
    return trimmed;
  }

  if (SAFE_RASTER_DATA_IMAGE_RE.test(trimmed)) {
    return trimmed;
  }

  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === "https:") {
      return parsed.toString();
    }
  } catch {
    // Reject invalid URLs
  }

  return fallback;
}

/**
 * Restricts brochure or external document links to safe local paths or HTTPS URLs.
 */
export function sanitizeDocumentUrl(
  rawUrl: string | null | undefined
): string | undefined {
  if (typeof rawUrl !== "string") return undefined;
  const trimmed = rawUrl.trim();
  if (!trimmed) return undefined;
  if (trimmed.startsWith("/") && !trimmed.startsWith("//")) {
    return trimmed;
  }
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === "https:") {
      return parsed.toString();
    }
  } catch {
    // Reject unsafe schemes (javascript:, data:, vbscript:)
  }
  return undefined;
}

/**
 * Ensures CSS color hex strings match strict #RGB or #RRGGBB format.
 */
export function sanitizeColorHex(
  rawHex: string | null | undefined,
  fallback = "#111827"
): string {
  if (typeof rawHex !== "string") return fallback;
  const trimmed = rawHex.trim();
  return SAFE_HEX_COLOR_RE.test(trimmed) ? trimmed : fallback;
}

/**
 * Neutralizes CSV/spreadsheet formula injection (CWE-1236) before RFC-4180 quoting.
 */
export function sanitizeCsvCell(value: unknown): string {
  const raw = String(value ?? "");
  const safe = CSV_FORMULA_PREFIX_RE.test(raw) ? `'${raw}` : raw;
  return `"${safe.replace(/"/g, '""')}"`;
}
