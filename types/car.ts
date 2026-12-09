export type CarCategory = string;

export type CarBadge = "" | "وصل حديثاً" | "موديل 2026" | "الأكثر طلباً";

export type CarCurrency = "دولار" | "USD" | "$";

export interface CarTrim {
  name: string;
  price: number;
  features: string[];
}

export interface CarColor {
  name: string;
  hex: string;
  image: string;
}

export interface CarSpecs {
  engine: string;
  horsepower: string;
  transmission: string;
  fuel: string;
  driveType: string;
}

export type ComparisonCellValue = boolean | string;

export interface CarGalleryImage {
  url: string;
  label: string;
  type: "خارجية" | "داخلية";
  /**
   * Name of the car color (CarColor.name) this photo shows. Unset = shared by
   * every color (e.g. interior shots). Selecting a color on the site shows its
   * photos plus the shared ones.
   */
  color?: string;
}

export interface CarComparisonRow {
  label: string;
  values: [ComparisonCellValue, ComparisonCellValue, ComparisonCellValue];
}

/**
 * Brand-new vehicle data model for AL-YAQEEN CAR TRADING.
 * Exclusively represents new vehicles with official warranty.
 */
export interface Car {
  id: string;
  slug: string;
  brand: string;
  brandEn: string;
  model: string;
  modelAr: string;
  year: number;
  category: CarCategory;
  startingPrice: number;
  currency: CarCurrency;
  warranty: string;
  badge: CarBadge;
  trims: CarTrim[];
  colors: CarColor[];
  specs: CarSpecs;
  comparisonRows?: CarComparisonRow[];
  gallery?: CarGalleryImage[];
  brochureUrl?: string;
  hidePrice?: boolean;
  featuresTitle?: string;
  description?: string;
  isFeatured: boolean;
}

export const CAR_CATEGORY_LABELS: Record<string, string> = {
  SUV: "دفع رباعي SUV",
  Sedan: "سيدان",
  Luxury: "فئة فاخرة",
  Coupe: "كوبيه رياضية",
  Executive: "عائلية تنفيذية",
};

export function getCarCategoryLabel(category: string): string {
  return CAR_CATEGORY_LABELS[category] ?? category;
}
