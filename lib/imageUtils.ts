export interface WebpConversionResult {
  dataUrl: string;
  sizeKb: number;
  format: "webp" | "jpeg";
}

const MAX_IMAGE_UPLOAD_BYTES = 15 * 1024 * 1024;

/**
 * Converts any browser-readable image file (PNG, JPG, JPEG, GIF, AVIF, WEBP, etc.)
 * into an optimized WebP data URL while preserving visual quality and transparency.
 */
export function convertImageFileToWebp(
  file: File,
  options: { maxWidth?: number; quality?: number } = {}
): Promise<WebpConversionResult> {
  if (!file.type.startsWith("image/") || file.type === "image/svg+xml") {
    return Promise.reject(
      new Error("يرجى اختيار ملف صورة قياسي (JPG, PNG, WEBP, AVIF) فقط.")
    );
  }

  if (file.size > MAX_IMAGE_UPLOAD_BYTES) {
    return Promise.reject(
      new Error("حجم الصورة يتجاوز الحد المسموح به (15 ميجابايت).")
    );
  }

  const maxWidth = options.maxWidth ?? 1200;
  const quality = options.quality ?? 0.86;

  return new Promise((resolve, reject) => {
    const objectUrl = URL.createObjectURL(file);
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
          URL.revokeObjectURL(objectUrl);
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

        URL.revokeObjectURL(objectUrl);
        resolve({
          dataUrl: finalDataUrl,
          sizeKb,
          format: supportsWebp ? "webp" : "jpeg",
        });
      } catch (err) {
        URL.revokeObjectURL(objectUrl);
        reject(err instanceof Error ? err : new Error("فشل تحويل الصورة."));
      }
    };

    img.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      reject(new Error("تعذر قراءة ملف الصورة المحدد."));
    };

    img.src = objectUrl;
  });
}
