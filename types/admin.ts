import type { Car } from "@/types/car";

export interface AdminCar extends Car {
  isVisible: boolean;
}

export interface HomepageConfig {
  heroBadge: string;
  heroTitlePrefix: string;
  heroTitleHighlight: string;
  heroSubtitle: string;
  heroCtaText: string;
  heroImage: string;
  heroCarModelLabel: string;
  heroCarPrice: number;
  spotlightCarId: string;
  trendingCarId: string;
  trendingBadge: string;
  trendingTitleLabel: string;
  trendingModelEn: string;
  trendingModelAr: string;
  trendingDescription: string;
  trendingImage: string;
  trendingStatusPill: string;
  trendingCtaText: string;
  whatsappNumber: string;
  phoneDisplay: string;
  showroomAddress: string;
  workingHours: string;
}

export type OfferStatus = "نشط" | "مجدول" | "متوقف";

export interface ShowroomOffer {
  id: string;
  title: string;
  description: string;
  badgeLabel: string;
  status: OfferStatus;
  targetNote: string;
}

export type QuoteStatus = "جديد" | "تم التواصل" | "تم الحجز" | "مكتمل";

export interface QuoteRequest {
  id: string;
  customerName: string;
  customerPhone?: string;
  carName: string;
  carId?: string;
  colorAndTrim: string;
  price?: number;
  currency?: string;
  status: QuoteStatus;
  source: string;
  notes?: string;
  createdAt: string;
}

export interface ShowroomState {
  cars: AdminCar[];
  homepage: HomepageConfig;
  offers: ShowroomOffer[];
  quotes: QuoteRequest[];
}
