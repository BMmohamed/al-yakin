export const SHOWROOM_WHATSAPP_NUMBER =
  process.env.NEXT_PUBLIC_WHATSAPP_NUMBER ?? "963933530781";

export const SHOWROOM_PHONE_DISPLAY = "+963 933 530 781";
export const SHOWROOM_SECONDARY_PHONE_DISPLAY = "+963 933 204 304";

export interface CarWhatsAppInquiryParams {
  brand: string;
  model: string;
  year: number;
  trim?: string;
  color?: string;
  price?: number;
  currency?: string;
  hidePrice?: boolean;
  specsSummary?: string;
  phone?: string;
}

/**
 * Sanitizes a phone number to international digits only for wa.me links.
 */
function normalizeWhatsAppNumber(phone: string): string {
  return phone.replace(/[^\d]/g, "");
}

/**
 * Builds a WhatsApp click-to-chat URL with an optional pre-filled Arabic message.
 */
export function buildWhatsAppUrl(
  message?: string,
  phone: string = SHOWROOM_WHATSAPP_NUMBER
): string {
  const normalizedPhone = normalizeWhatsAppNumber(phone);
  const baseUrl = `https://wa.me/${normalizedPhone}`;

  if (!message || !message.trim()) {
    return baseUrl;
  }

  return `${baseUrl}?text=${encodeURIComponent(message.trim())}`;
}

/**
 * Pre-filled Arabic WhatsApp inquiry for general showroom & new stock inquiries.
 */
export function getGeneralInquiryWhatsAppUrl(phone?: string): string {
  const message = [
    "السلام عليكم ورحمة الله وبركاته،",
    "أرغب في الاستفسار عن السيارات الحديثة (موديل 2026) المتوفرة لديكم في معرض اليقين لتجارة السيارات.",
  ].join("\n");

  return buildWhatsAppUrl(message, phone);
}

/**
 * Builds a concise general specs summary for WhatsApp price inquiries.
 */
export function formatCarSpecsSummary(specs?: {
  engine?: string;
  horsepower?: string;
  transmission?: string;
  fuel?: string;
}): string {
  if (!specs) return "";
  return [specs.engine, specs.horsepower, specs.transmission, specs.fuel]
    .filter((v) => Boolean(v && v.trim()))
    .join(" • ");
}

/**
 * Pre-filled Arabic WhatsApp inquiry for a specific brand-new vehicle, trim, and color.
 */
export function getCarInquiryWhatsAppUrl({
  brand,
  model,
  year,
  trim,
  color,
  price,
  currency = "دولار",
  hidePrice = false,
  specsSummary,
  phone,
}: CarWhatsAppInquiryParams): string {
  const lines = [
    hidePrice
      ? "السلام عليكم، أرغب في معرفة السعر وتفاصيل التوفر للسيارة:"
      : "السلام عليكم، أرغب في طلب عرض سعر وتفاصيل الحجز للسيارة الجديدة:",
    `• السيارة: ${brand} ${model} (${year})`,
  ];

  if (trim) {
    lines.push(`• الفئة: ${trim}`);
  }

  if (color) {
    lines.push(`• اللون المطلوب: ${color}`);
  }

  if (specsSummary?.trim()) {
    lines.push(`• المواصفات العامة: ${specsSummary.trim()}`);
  }

  if (!hidePrice && typeof price === "number" && price > 0) {
    lines.push(`• السعر المعلن: ${price.toLocaleString("en-US")} ${currency}`);
  }

  lines.push(
    hidePrice
      ? "يرجى تزويدي بالسعر النهائي وإجراءات الحجز والتسليم."
      : "يرجى إفادتي بالتوفر الفوري وإجراءات التسليم."
  );

  return buildWhatsAppUrl(lines.join("\n"), phone);
}
