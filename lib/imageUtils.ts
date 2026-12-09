export interface WebpConversionResult {
  /** Encoded image ready to upload to Supabase Storage (never stored as Base64). */
  blob: Blob;
  sizeKb: number;
  format: "webp" | "jpeg";
}

const MAX_IMAGE_UPLOAD_BYTES = 20 * 1024 * 1024;
const HEIC_CONVERSION_TIMEOUT_MS = 25_000;
const SAFE_RASTER_EXT_RE = /\.(png|jpe?g|webp|avif|gif|bmp|jfif)$/i;
const HEIC_RE = /\.(heic|heif)$/i;

function blobToDataUrl(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error("تعذر قراءة بيانات الصورة."));
    reader.onload = () => {
      const result = typeof reader.result === "string" ? reader.result : "";
      if (!result) {
        reject(new Error("بيانات الصورة فارغة."));
        return;
      }
      resolve(result);
    };
    reader.readAsDataURL(blob);
  });
}

function canvasToBlob(
  canvas: HTMLCanvasElement,
  type: string,
  quality: number
): Promise<Blob | null> {
  return new Promise((resolve) => {
    canvas.toBlob((blob) => resolve(blob), type, quality);
  });
}

async function encodeCanvasToWebpResult(
  source: CanvasImageSource,
  srcWidth: number,
  srcHeight: number,
  maxWidth: number,
  quality: number
): Promise<WebpConversionResult> {
  const scale = srcWidth > maxWidth ? maxWidth / srcWidth : 1;
  const targetWidth = Math.max(1, Math.round(srcWidth * scale));
  const targetHeight = Math.max(1, Math.round(srcHeight * scale));

  const canvas = document.createElement("canvas");
  canvas.width = targetWidth;
  canvas.height = targetHeight;

  const ctx = canvas.getContext("2d");
  if (!ctx) {
    throw new Error("تعذر تهيئة معالج الصور في المتصفح.");
  }

  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = "high";
  ctx.drawImage(source, 0, 0, targetWidth, targetHeight);

  // Browsers without WebP encoding (older Safari) silently return PNG; fall back to JPEG then.
  const webpBlob = await canvasToBlob(canvas, "image/webp", quality);
  const supportsWebp = webpBlob?.type === "image/webp";
  const finalBlob = supportsWebp
    ? webpBlob
    : await canvasToBlob(canvas, "image/jpeg", quality);

  if (!finalBlob) {
    throw new Error("فشل ترميز الصورة في المتصفح.");
  }

  return {
    blob: finalBlob,
    sizeKb: Math.max(1, Math.round(finalBlob.size / 1024)),
    format: supportsWebp ? "webp" : "jpeg",
  };
}

async function decodeWithNativeBrowser(
  blob: Blob,
  maxWidth: number,
  quality: number
): Promise<WebpConversionResult> {
  if (typeof createImageBitmap === "function") {
    try {
      const bitmap = await createImageBitmap(blob);
      try {
        return await encodeCanvasToWebpResult(
          bitmap,
          bitmap.width,
          bitmap.height,
          maxWidth,
          quality
        );
      } finally {
        bitmap.close();
      }
    } catch {
      // Fall through to HTMLImageElement decoder
    }
  }

  const sourceDataUrl = await blobToDataUrl(blob);
  return new Promise((resolve, reject) => {
    const img = new window.Image();
    img.onload = () => {
      encodeCanvasToWebpResult(img, img.width, img.height, maxWidth, quality)
        .then(resolve)
        .catch((err: unknown) => {
          reject(err instanceof Error ? err : new Error("فشل تحويل الصورة."));
        });
    };
    img.onerror = () => {
      reject(new Error("تعذر فك ترميز الصورة في المتصفح."));
    };
    img.src = sourceDataUrl;
  });
}

async function convertHeicWithTimeout(file: File): Promise<Blob> {
  const heic2any = (await import("heic2any")).default;

  const conversionPromise = heic2any({
    blob: file,
    toType: "image/jpeg",
    quality: 0.9,
  }).then((converted) => (Array.isArray(converted) ? converted[0] : converted));

  let timerId: number | undefined;
  const timeoutPromise = new Promise<never>((_, reject) => {
    timerId = window.setTimeout(() => {
      reject(
        new Error(
          `استغرق تحويل ملف HEIC (${file.name}) وقتاً طويلاً جداً؛ حاول تقليل حجمه أو تحويله إلى JPG.`
        )
      );
    }, HEIC_CONVERSION_TIMEOUT_MS);
  });

  try {
    return await Promise.race([conversionPromise, timeoutPromise]);
  } finally {
    if (timerId !== undefined) {
      window.clearTimeout(timerId);
    }
  }
}

/**
 * Converts any browser-readable image file (including iPhone HEIC/HEIF, PNG, JPG, GIF, AVIF, WEBP)
 * into an optimized WebP Blob (ready for Supabase Storage) using fast native ImageBitmap decoding first and timed HEIC fallback.
 */
export async function convertImageFileToWebp(
  file: File,
  options: { maxWidth?: number; quality?: number } = {}
): Promise<WebpConversionResult> {
  const fileName = file.name ?? "";
  const isSvg = file.type === "image/svg+xml" || /\.svg$/i.test(fileName);
  const isHeic =
    file.type === "image/heic" ||
    file.type === "image/heif" ||
    HEIC_RE.test(fileName);

  const isAllowedType = isHeic
    ? true
    : file.type
    ? file.type.startsWith("image/") && !isSvg
    : SAFE_RASTER_EXT_RE.test(fileName);

  if (!isAllowedType || isSvg) {
    throw new Error("يرجى اختيار ملف صورة قياسي (JPG, PNG, WEBP, HEIC) فقط.");
  }

  if (file.size > MAX_IMAGE_UPLOAD_BYTES) {
    throw new Error("حجم الصورة يتجاوز الحد المسموح به (20 ميجابايت).");
  }

  const maxWidth = options.maxWidth ?? 1200;
  const quality = options.quality ?? 0.86;

  // Try native browser decode first (handles regular images & Safari native HEIC in ~20ms)
  try {
    return await decodeWithNativeBrowser(file, maxWidth, quality);
  } catch (nativeErr) {
    if (!isHeic) {
      throw nativeErr;
    }
  }

  // Fallback to timed client-side HEIC decoder
  const decodedBlob = await convertHeicWithTimeout(file);
  return decodeWithNativeBrowser(decodedBlob, maxWidth, quality);
}
