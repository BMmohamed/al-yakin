"use client";

import { useSyncExternalStore } from "react";
import { mockCars } from "@/data/mockCars";
import {
  dbDeleteCar,
  dbDeleteOffer,
  dbDeleteQuote,
  dbInsertQuote,
  dbSyncFullState,
  dbUpdateQuote,
  dbUpsertCar,
  dbUpsertOffer,
  dbUpsertSettings,
  fetchShowroomStateFromSupabase,
} from "@/lib/supabaseShowroom";
import {
  SHOWROOM_PHONE_DISPLAY,
  SHOWROOM_WHATSAPP_NUMBER,
} from "@/lib/whatsapp";
import type {
  AdminCar,
  HomepageConfig,
  OfferStatus,
  QuoteRequest,
  QuoteStatus,
  ShowroomOffer,
  ShowroomState,
} from "@/types/admin";

const STORAGE_KEY = "al_yaqeen_showroom_v1";
const STORE_EVENT = "alyaqeen:showroom-store-updated";

export const DEFAULT_HOMEPAGE_CONFIG: HomepageConfig = {
  heroBadge: "معرض السيارات الصينية الحديثة — موديل 2026",
  heroTitlePrefix: "فخامة الجديد..",
  heroTitleHighlight: "بثقة اليقين",
  heroSubtitle:
    "نخبة أحدث السيارات الصينية والهجينة الجديدة كلياً في السوق السوري، بضمان معتمد وتجهيزات تقنية فائقة وتسليم فوري.",
  heroCtaText: "تصفح السيارات الجديدة",
  heroImage: "/images/hero-car.png",
  heroCarModelLabel: "GEELY MONJARO 2026",
  heroCarPrice: 34800,
  spotlightCarId: "car-jetour-t2-2026",
  trendingCarId: "car-jetour-t2-2026",
  trendingBadge: "نجمة المعرض — الأكثر طلباً 2026",
  trendingTitleLabel: "السيارة المميزة:",
  trendingModelEn: "JETOUR T2 4WD XWD",
  trendingModelAr: "جيتور T2 الدفع الرباعي",
  trendingDescription:
    "السيارة الأكثر طلباً في السوق السوري بفضل تصميمها العصري الجريء، نظام الدفع الرباعي الذكي XWD، محرك 2.0T قوي، ومقصورة فاخرة بشاشات عالية الدقة مع ضمان الوكيل وتسليم فوري.",
  trendingImage: "/images/cars/jetour-t2.jpg",
  trendingStatusPill: "جديد كلياً • ضمان 5 سنوات أو 150,000 كم",
  trendingCtaText: "احجز موعداً لتجربة القيادة",
  whatsappNumber: SHOWROOM_WHATSAPP_NUMBER,
  phoneDisplay: SHOWROOM_PHONE_DISPLAY,
  showroomAddress: "حلب — مدينة الباب، معرض اليقين لتجارة السيارات",
  workingHours:
    "السبت – الخميس: 10:00 صباحاً – 11:00 مساءً | الجمعة: 4:00 – 11:00 مساءً",
};

export const DEFAULT_OFFERS: ShowroomOffer[] = [
  {
    id: "offer-warranty-2026",
    title: "ضمان شامل حتى 6 سنوات / 200,000 كم",
    description:
      "تغطية ضمان معتمدة على المحرك وناقل الحركة لجميع سيارات جيتور وشيري وإم جي وهافال الجديدة.",
    badgeLabel: "2026",
    status: "نشط",
    targetNote: "مفعل على 7 سيارات",
  },
  {
    id: "offer-hybrid-byd",
    title: "باقة صيانة وتجهيز سيارات الهايبرد DM-i",
    description:
      "فحص شامل مجاني للبطارية ونظام الهايبرد وشاحن منزلي هدية عند حجز BYD وهافال.",
    badgeLabel: "HYBRID",
    status: "نشط",
    targetNote: "مفعل على فئات الهايبرد",
  },
  {
    id: "offer-delivery-syria",
    title: "تسليم وفراغ فوري في حلب والمحافظات",
    description:
      "إنهاء معاملات التسليم والفراغ وشحن السيارة عبر ناقلات مؤمنة بأسرع وقت ممكن.",
    badgeLabel: "VIP",
    status: "مجدول",
    targetNote: "يبدأ الأسبوع القادم",
  },
];

export const DEFAULT_QUOTES: QuoteRequest[] = [
  {
    id: "quote-1001",
    customerName: "عمر الحلاق",
    customerPhone: "+963 944 128 900",
    carName: "جيتور T2 الدفع الرباعي 2026",
    carId: "car-jetour-t2-2026",
    colorAndTrim: "رملي صحراوي — فل كامل",
    price: 38900,
    currency: "دولار",
    status: "جديد",
    source: "مقارنة الفئات",
    notes: "يرغب بالمعاينة غداً الساعة 1 ظهراً",
    createdAt: "2026-12-06T09:15:00.000Z",
  },
  {
    id: "quote-1002",
    customerName: "ليث الشامي",
    customerPhone: "+963 933 450 211",
    carName: "بي واي دي سونغ بلس هايبرد",
    carId: "car-byd-songplus-2026",
    colorAndTrim: "رمادي تايم — نص فل",
    price: 29400,
    currency: "دولار",
    status: "تم التواصل",
    source: "بطاقة السيارة",
    notes: "تم إرسال تفاصيل المدى الكهربائي والبطارية",
    createdAt: "2026-12-06T08:30:00.000Z",
  },
  {
    id: "quote-1003",
    customerName: "رامي العلي",
    customerPhone: "+963 991 812 340",
    carName: "جيلي مونجارو الفاخرة",
    carId: "car-geely-monjaro-2026",
    colorAndTrim: "أبيض لؤلؤي — فل كامل",
    price: 40900,
    currency: "دولار",
    status: "تم الحجز",
    source: "بطاقة السيارة",
    notes: "حجز مبدئي وتثبيت اللون الأبيض اللؤلؤي",
    createdAt: "2026-12-05T17:45:00.000Z",
  },
];

export const DEFAULT_SHOWROOM_STATE: ShowroomState = {
  cars: mockCars.map((car) => ({ ...car, isVisible: true })),
  homepage: DEFAULT_HOMEPAGE_CONFIG,
  offers: DEFAULT_OFFERS,
  quotes: DEFAULT_QUOTES,
};

// Cached in-memory snapshot so useSyncExternalStore gets stable object references.
let cachedRawJson: string | null = null;
let cachedState: ShowroomState = DEFAULT_SHOWROOM_STATE;

function cleanLegacyText(value: string): string {
  return value
    .replace(/أصفار\s*2026/g, "موديل 2026")
    .replace(/بعداد\s*(?:أصفار\s*)?0\s*(?:كم|km)\s*/gi, "")
    .replace(/\(\s*(?:أصفار\s*)?0\s*(?:كم|km)\s*\)/gi, "")
    .replace(/عداد\s*أصفار/g, "جديد كلياً")
    .replace(/أصفار/g, "جديد")
    .replace(/صفر\s*(?:كيلومتر|كم|km)/gi, "جديد")
    .replace(/\s{2,}/g, " ")
    .trim();
}

function sanitizeState(parsed: Partial<ShowroomState>): ShowroomState {
  const cars: AdminCar[] =
    Array.isArray(parsed.cars) && parsed.cars.length > 0
      ? parsed.cars.map((car) => ({
          ...car,
          badge:
            (car.badge as string) === "أصفار 2026" ? "موديل 2026" : car.badge,
          isVisible: car.isVisible ?? true,
        }))
      : DEFAULT_SHOWROOM_STATE.cars;

  const rawHomepage: HomepageConfig = {
    ...DEFAULT_HOMEPAGE_CONFIG,
    ...(parsed.homepage ?? {}),
  };

  const homepage: HomepageConfig = {
    ...rawHomepage,
    heroBadge: cleanLegacyText(rawHomepage.heroBadge),
    heroTitlePrefix: cleanLegacyText(rawHomepage.heroTitlePrefix),
    heroTitleHighlight: cleanLegacyText(rawHomepage.heroTitleHighlight),
    heroSubtitle: cleanLegacyText(rawHomepage.heroSubtitle),
    trendingBadge: cleanLegacyText(rawHomepage.trendingBadge),
    trendingDescription: cleanLegacyText(rawHomepage.trendingDescription),
    trendingStatusPill: cleanLegacyText(rawHomepage.trendingStatusPill),
    whatsappNumber:
      rawHomepage.whatsappNumber === "963940000000"
        ? SHOWROOM_WHATSAPP_NUMBER
        : rawHomepage.whatsappNumber,
    phoneDisplay:
      rawHomepage.phoneDisplay === "+963 94 000 0000"
        ? SHOWROOM_PHONE_DISPLAY
        : rawHomepage.phoneDisplay,
    showroomAddress: rawHomepage.showroomAddress.includes("أوتوستراد المزة")
      ? DEFAULT_HOMEPAGE_CONFIG.showroomAddress
      : rawHomepage.showroomAddress,
    workingHours: rawHomepage.workingHours.includes("9:00 صباحاً")
      ? DEFAULT_HOMEPAGE_CONFIG.workingHours
      : rawHomepage.workingHours,
  };

  const offers: ShowroomOffer[] = Array.isArray(parsed.offers)
    ? parsed.offers
    : DEFAULT_OFFERS;

  const quotes: QuoteRequest[] = Array.isArray(parsed.quotes)
    ? parsed.quotes
    : DEFAULT_QUOTES;

  return { cars, homepage, offers, quotes };
}

function getSnapshot(): ShowroomState {
  if (typeof window === "undefined") {
    return DEFAULT_SHOWROOM_STATE;
  }

  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      cachedRawJson = null;
      cachedState = DEFAULT_SHOWROOM_STATE;
      return cachedState;
    }

    if (raw === cachedRawJson) {
      return cachedState;
    }

    const parsed = JSON.parse(raw) as Partial<ShowroomState>;
    cachedRawJson = raw;
    cachedState = sanitizeState(parsed);
    return cachedState;
  } catch {
    return DEFAULT_SHOWROOM_STATE;
  }
}

function getServerSnapshot(): ShowroomState {
  return DEFAULT_SHOWROOM_STATE;
}

let hasBootstrappedSupabase = false;

export async function refreshShowroomFromSupabase(): Promise<void> {
  if (typeof window === "undefined") return;
  const remote = await fetchShowroomStateFromSupabase();
  if (!remote) return;

  const current = getSnapshot();
  const merged = sanitizeState({
    cars: remote.cars ?? current.cars,
    homepage: remote.homepage ?? current.homepage,
    offers: remote.offers ?? current.offers,
    quotes: remote.quotes ?? current.quotes,
  });
  writeState(merged);
}

function subscribe(callback: () => void): () => void {
  if (typeof window === "undefined") {
    return () => {};
  }

  if (!hasBootstrappedSupabase) {
    hasBootstrappedSupabase = true;
    void refreshShowroomFromSupabase();
  }

  const handleStorage = (event: StorageEvent) => {
    if (event.key === STORAGE_KEY || event.key === null) {
      cachedRawJson = null;
      callback();
    }
  };

  const handleCustomEvent = () => {
    callback();
  };

  window.addEventListener("storage", handleStorage);
  window.addEventListener(STORE_EVENT, handleCustomEvent);

  return () => {
    window.removeEventListener("storage", handleStorage);
    window.removeEventListener(STORE_EVENT, handleCustomEvent);
  };
}

function writeState(nextState: ShowroomState): void {
  const serialized = JSON.stringify(nextState);
  cachedRawJson = serialized;
  cachedState = nextState;

  if (typeof window !== "undefined") {
    try {
      window.localStorage.setItem(STORAGE_KEY, serialized);
    } catch {
      // Ignore quota errors gracefully if user uploads huge image
    }
    window.dispatchEvent(new Event(STORE_EVENT));
  }
}

export function useShowroomStore(): ShowroomState {
  return useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
}

// --- Store Mutation Actions ---

export function addCarToStore(car: AdminCar): void {
  const current = getSnapshot();
  writeState({
    ...current,
    cars: [car, ...current.cars],
  });
  void dbUpsertCar(car, 0);
}

export function updateCarInStore(
  carId: string,
  updates: Partial<AdminCar>
): void {
  const current = getSnapshot();
  let updatedCar: AdminCar | null = null;
  let updatedIdx = 0;

  const cars = current.cars.map((car, idx) => {
    if (car.id === carId) {
      updatedCar = { ...car, ...updates };
      updatedIdx = idx;
      return updatedCar;
    }
    return car;
  });

  writeState({ ...current, cars });
  if (updatedCar) {
    void dbUpsertCar(updatedCar, updatedIdx);
  }
}

export function deleteCarFromStore(carId: string): void {
  const current = getSnapshot();
  const remaining = current.cars.filter((car) => car.id !== carId);
  const nextSpotlightId =
    current.homepage.spotlightCarId === carId
      ? remaining[0]?.id ?? ""
      : current.homepage.spotlightCarId;

  const nextHomepage = {
    ...current.homepage,
    spotlightCarId: nextSpotlightId,
  };

  writeState({
    ...current,
    cars: remaining,
    homepage: nextHomepage,
  });
  void dbDeleteCar(carId);
  if (nextSpotlightId !== current.homepage.spotlightCarId) {
    void dbUpsertSettings(nextHomepage);
  }
}

export function toggleCarVisibilityInStore(carId: string): boolean {
  const current = getSnapshot();
  let newVisible = true;
  let updatedCar: AdminCar | null = null;
  let updatedIdx = 0;

  const cars = current.cars.map((car, idx) => {
    if (car.id === carId) {
      newVisible = !car.isVisible;
      updatedCar = { ...car, isVisible: newVisible };
      updatedIdx = idx;
      return updatedCar;
    }
    return car;
  });

  writeState({ ...current, cars });
  if (updatedCar) {
    void dbUpsertCar(updatedCar, updatedIdx);
  }
  return newVisible;
}

export function setSpotlightCarInStore(carId: string): void {
  const current = getSnapshot();
  let updatedCar: AdminCar | null = null;
  let updatedIdx = 0;

  const cars = current.cars.map((car, idx) => {
    if (car.id === carId) {
      updatedCar = { ...car, isFeatured: true };
      updatedIdx = idx;
      return updatedCar;
    }
    return car;
  });

  const nextHomepage = {
    ...current.homepage,
    spotlightCarId: carId,
  };

  writeState({
    ...current,
    cars,
    homepage: nextHomepage,
  });
  if (updatedCar) {
    void dbUpsertCar(updatedCar, updatedIdx);
  }
  void dbUpsertSettings(nextHomepage);
}

export function updateHomepageConfigInStore(
  updates: Partial<HomepageConfig>
): void {
  const current = getSnapshot();
  const nextHomepage = {
    ...current.homepage,
    ...updates,
  };
  writeState({
    ...current,
    homepage: nextHomepage,
  });
  void dbUpsertSettings(nextHomepage);
}

export function updateSpotlightCarQuickDetails(
  carId: string,
  payload: {
    trimPrices: [number, number, number];
    engine: string;
    warranty: string;
  }
): void {
  const current = getSnapshot();
  let updatedCar: AdminCar | null = null;
  let updatedIdx = 0;

  const cars = current.cars.map((car, idx) => {
    if (car.id !== carId) return car;
    const updatedTrims = car.trims.map((trim, tIdx) => ({
      ...trim,
      price: payload.trimPrices[tIdx] ?? trim.price,
    }));
    updatedCar = {
      ...car,
      startingPrice: updatedTrims[0]?.price ?? car.startingPrice,
      warranty: payload.warranty,
      specs: {
        ...car.specs,
        engine: payload.engine,
      },
      trims: updatedTrims,
      isFeatured: true,
    };
    updatedIdx = idx;
    return updatedCar;
  });

  const nextHomepage = {
    ...current.homepage,
    spotlightCarId: carId,
  };

  writeState({
    ...current,
    cars,
    homepage: nextHomepage,
  });
  if (updatedCar) {
    void dbUpsertCar(updatedCar, updatedIdx);
  }
  void dbUpsertSettings(nextHomepage);
}

export function addOfferToStore(offer: ShowroomOffer): void {
  const current = getSnapshot();
  writeState({
    ...current,
    offers: [offer, ...current.offers],
  });
  void dbUpsertOffer(offer);
}

export function updateOfferInStore(
  offerId: string,
  updates: Partial<ShowroomOffer>
): void {
  const current = getSnapshot();
  let updatedOffer: ShowroomOffer | null = null;
  const offers = current.offers.map((offer) => {
    if (offer.id === offerId) {
      updatedOffer = { ...offer, ...updates };
      return updatedOffer;
    }
    return offer;
  });
  writeState({ ...current, offers });
  if (updatedOffer) {
    void dbUpsertOffer(updatedOffer);
  }
}

export function cycleOfferStatusInStore(offerId: string): OfferStatus {
  const current = getSnapshot();
  const order: OfferStatus[] = ["نشط", "مجدول", "متوقف"];
  let nextStatus: OfferStatus = "نشط";
  let updatedOffer: ShowroomOffer | null = null;

  const offers = current.offers.map((offer) => {
    if (offer.id !== offerId) return offer;
    const idx = order.indexOf(offer.status);
    nextStatus = order[(idx + 1) % order.length];
    updatedOffer = { ...offer, status: nextStatus };
    return updatedOffer;
  });

  writeState({ ...current, offers });
  if (updatedOffer) {
    void dbUpsertOffer(updatedOffer);
  }
  return nextStatus;
}

export function deleteOfferFromStore(offerId: string): void {
  const current = getSnapshot();
  writeState({
    ...current,
    offers: current.offers.filter((offer) => offer.id !== offerId),
  });
  void dbDeleteOffer(offerId);
}

export function addQuoteToStore(quote: QuoteRequest): void {
  const current = getSnapshot();
  writeState({
    ...current,
    quotes: [quote, ...current.quotes],
  });
  void dbInsertQuote(quote);
}

export function logInquiryFromSite(params: {
  carName: string;
  carId?: string;
  colorAndTrim: string;
  price?: number;
  currency?: string;
  source: string;
}): void {
  const current = getSnapshot();
  const newQuote: QuoteRequest = {
    id: `quote-${Date.now()}`,
    customerName: "زائر الموقع (واتساب)",
    carName: params.carName,
    carId: params.carId,
    colorAndTrim: params.colorAndTrim,
    price: params.price,
    currency: params.currency ?? "دولار",
    status: "جديد",
    source: params.source,
    createdAt: new Date().toISOString(),
  };

  writeState({
    ...current,
    quotes: [newQuote, ...current.quotes].slice(0, 100),
  });
  void dbInsertQuote(newQuote);
}

export function updateQuoteInStore(
  quoteId: string,
  updates: Partial<QuoteRequest> & { status?: QuoteStatus }
): void {
  const current = getSnapshot();
  writeState({
    ...current,
    quotes: current.quotes.map((q) =>
      q.id === quoteId ? { ...q, ...updates } : q
    ),
  });
  void dbUpdateQuote(quoteId, updates);
}

export function deleteQuoteFromStore(quoteId: string): void {
  const current = getSnapshot();
  writeState({
    ...current,
    quotes: current.quotes.filter((q) => q.id !== quoteId),
  });
  void dbDeleteQuote(quoteId);
}

export function importShowroomJson(jsonStr: string): boolean {
  try {
    const parsed = JSON.parse(jsonStr) as Partial<ShowroomState>;
    const sanitized = sanitizeState(parsed);
    writeState(sanitized);
    void dbSyncFullState(sanitized);
    return true;
  } catch {
    return false;
  }
}

export function resetShowroomToDefaults(): void {
  writeState(DEFAULT_SHOWROOM_STATE);
  void dbSyncFullState(DEFAULT_SHOWROOM_STATE);
}
