export type CarCategory = "SUV" | "Sedan" | "Luxury" | "Coupe" | "Executive";

export type CarBadge = "وصل حديثاً" | "أصفار 2026" | "الأكثر طلباً";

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

export interface CarComparisonRow {
  label: string;
  values: [ComparisonCellValue, ComparisonCellValue, ComparisonCellValue];
}

/**
 * Brand-new (0 km) vehicle data model for AL-YAQEEN CAR TRADING.
 * Exclusively represents zero-mileage vehicles with official warranty.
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
  brochureUrl?: string;
  isFeatured: boolean;
}

export const CAR_CATEGORY_LABELS: Record<CarCategory, string> = {
  SUV: "دفع رباعي SUV",
  Sedan: "سيدان",
  Luxury: "فئة فاخرة",
  Coupe: "كوبيه رياضية",
  Executive: "عائلية تنفيذية",
};
