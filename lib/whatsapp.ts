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
    "أرغب في الاستفسار عن السيارات الصينية الجديدة (موديل 2026) المتوفرة لديكم في معرض اليقين لتجارة السيارات.",
  ].join("\n");

  return buildWhatsAppUrl(message, phone);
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
  phone,
}: CarWhatsAppInquiryParams): string {
  const lines = [
    "السلام عليكم، أرغب في طلب عرض سعر وتفاصيل الحجز للسيارة الجديدة:",
    `• السيارة: ${brand} ${model} (${year})`,
  ];

  if (trim) {
    lines.push(`• الفئة: ${trim}`);
  }

  if (color) {
    lines.push(`• اللون المطلوب: ${color}`);
  }

  if (typeof price === "number" && price > 0) {
    lines.push(`• السعر المعلن: ${price.toLocaleString("en-US")} ${currency}`);
  }

  lines.push("يرجى إفادتي بالتوفر الفوري وإجراءات التسليم.");

  return buildWhatsAppUrl(lines.join("\n"), phone);
}
