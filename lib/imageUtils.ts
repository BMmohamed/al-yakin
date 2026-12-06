export interface WebpConversionResult {
  dataUrl: string;
  sizeKb: number;
  format: "webp" | "jpeg";
}

const MAX_IMAGE_UPLOAD_BYTES = 20 * 1024 * 1024;
const SAFE_RASTER_EXT_RE = /\.(png|jpe?g|webp|avif|gif|bmp|jfif)$/i;
const HEIC_RE = /\.(heic|heif)$/i;

/**
 * Converts any browser-readable image file (including iPhone HEIC/HEIF, PNG, JPG, GIF, AVIF, WEBP)
 * into an optimized WebP data URL while preserving visual quality and transparency.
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

  let sourceBlob: Blob = file;
  if (isHeic) {
    const heic2any = (await import("heic2any")).default;
    const converted = await heic2any({
      blob: file,
      toType: "image/jpeg",
      quality: 0.92,
    });
    sourceBlob = Array.isArray(converted) ? converted[0] : converted;
  }

  const maxWidth = options.maxWidth ?? 1200;
  const quality = options.quality ?? 0.86;

  return new Promise((resolve, reject) => {
    const reader = new FileReader();

    reader.onerror = () => {
      reject(new Error("تعذر قراءة ملف الصورة المحدد."));
    };

    reader.onload = () => {
      const sourceDataUrl =
        typeof reader.result === "string" ? reader.result : "";
      if (!sourceDataUrl) {
        reject(new Error("تعذر قراءة بيانات الصورة."));
        return;
      }

      const img = new window.Image();

      img.onload = () => {
        try {
          const scale = img.width > maxWidth ? maxWidth / img.width : 1;
          const targetWidth = Math.max(1, Math.round(img.width * scale));
          const targetHeight = Math.max(1, Math.round(img.height * scale));

          const canvas = document.createElement("canvas");
          canvas.width = targetWidth;
          canvas.height = targetHeight;

          const ctx = canvas.getContext("2d");
          if (!ctx) {
            reject(new Error("تعذر تهيئة معالج الصور في المتصفح."));
            return;
          }

          ctx.imageSmoothingEnabled = true;
          ctx.imageSmoothingQuality = "high";
          ctx.drawImage(img, 0, 0, targetWidth, targetHeight);

          const webpDataUrl = canvas.toDataURL("image/webp", quality);
          const supportsWebp = webpDataUrl.startsWith("data:image/webp");
          const finalDataUrl = supportsWebp
            ? webpDataUrl
            : canvas.toDataURL("image/jpeg", quality);

          const base64Payload = finalDataUrl.split(",")[1] ?? "";
          const sizeBytes = Math.round((base64Payload.length * 3) / 4);
          const sizeKb = Math.max(1, Math.round(sizeBytes / 1024));

          resolve({
            dataUrl: finalDataUrl,
            sizeKb,
            format: supportsWebp ? "webp" : "jpeg",
          });
        } catch (err) {
          reject(err instanceof Error ? err : new Error("فشل تحويل الصورة."));
        }
      };

      img.onerror = () => {
        reject(new Error("تعذر فك ترميز الصورة في المتصفح."));
      };

      img.src = sourceDataUrl;
    };

    reader.readAsDataURL(sourceBlob);
  });
}
