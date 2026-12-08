import type { Car } from "@/types/car";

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
  phone,
}: CarWhatsAppInquiryParams): string {
  const normalizedBrand = brand.trim();
  const normalizedModel = model.trim();
  const baseName =
    normalizedBrand && normalizedModel.startsWith(normalizedBrand)
      ? normalizedModel
      : [normalizedBrand, normalizedModel].filter(Boolean).join(" ").trim();
  const trimPart =
    trim && trim.trim() && !baseName.includes(trim.trim())
      ? ` ${trim.trim()}`
      : "";
  const carFullName = `${baseName}${trimPart}`.trim();
  const colorPart = color?.trim() ? ` باللون ${color.trim()}` : "";

  if (hidePrice) {
    const message = `السلام عليكم، أرغب في طلب عرض سعر وتفاصيل الحجز للسيارة ${carFullName} موديل ${year}${colorPart}، يرجى الإفادة بالسعر والتوفر الفوري وإجراءات التسليم.`;
    return buildWhatsAppUrl(message, phone);
  }

  const pricePart =
    typeof price === "number" && price > 0
      ? `، السعر المعلن ${price.toLocaleString("en-US")} ${currency}`
      : "";

  const message = `السلام عليكم، أرغب في طلب عرض سعر وتفاصيل الحجز للسيارة ${carFullName} موديل ${year}${colorPart}${pricePart}، يرجى الإفادة بالتوفر الفوري وإجراءات التسليم.`;
  return buildWhatsAppUrl(message, phone);
}

export interface ContextualWhatsAppInquiry {
  url: string;
  carName: string;
  colorAndTrim: string;
}

/**
 * Generates a page-specific WhatsApp URL and inquiry metadata based on the active route.
 */
export function getContextualWhatsAppInquiry({
  pathname,
  cars,
  phone,
}: {
  pathname?: string | null;
  cars: Car[];
  phone?: string;
}): ContextualWhatsAppInquiry {
  if (pathname?.startsWith("/cars/")) {
    const rawSlug = pathname.slice("/cars/".length).split("/")[0] ?? "";
    let slug = rawSlug;
    try {
      slug = decodeURIComponent(rawSlug);
    } catch {
      slug = rawSlug;
    }

    const matchedCar = cars.find((item) => item.slug === slug);
    if (matchedCar) {
      const displayName = matchedCar.modelAr?.trim() || `${matchedCar.brand} ${matchedCar.model}`;
      const modelWithoutDupBrand = displayName.startsWith(matchedCar.brand)
        ? displayName.slice(matchedCar.brand.length).trim() || matchedCar.model
        : matchedCar.model;

      return {
        url: getCarInquiryWhatsAppUrl({
          brand: matchedCar.brand,
          model: modelWithoutDupBrand,
          year: matchedCar.year,
          color: matchedCar.colors[0]?.name,
          price: matchedCar.startingPrice,
          currency: matchedCar.currency,
          hidePrice: matchedCar.hidePrice,
          phone,
        }),
        carName: displayName,
        colorAndTrim: "استفسار من صفحة السيارة",
      };
    }
  }

  if (pathname === "/cars") {
    const message = [
      "السلام عليكم ورحمة الله وبركاته،",
      "أتصفح حالياً فهرس السيارات في معرض اليقين، وأرغب في الاستفسار عن الموديلات المتوفرة والأسعار الحالية.",
    ].join("\n");

    return {
      url: buildWhatsAppUrl(message, phone),
      carName: "استفسار عن فهرس السيارات",
      colorAndTrim: "صفحة السيارات",
    };
  }

  if (pathname === "/compare") {
    const message = [
      "السلام عليكم ورحمة الله وبركاته،",
      "أقوم حالياً بمقارنة السيارات في موقع معرض اليقين، وأحتاج إلى استشارة لمعرفة الفروقات وأفضل خيار متاح.",
    ].join("\n");

    return {
      url: buildWhatsAppUrl(message, phone),
      carName: "استشارة مقارنة السيارات",
      colorAndTrim: "صفحة المقارنة",
    };
  }

  return {
    url: getGeneralInquiryWhatsAppUrl(phone),
    carName: "استفسار عن السيارات المتوفرة",
    colorAndTrim: "الصفحة الرئيسية",
  };
}
