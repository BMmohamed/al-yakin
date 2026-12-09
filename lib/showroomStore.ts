"use client";

import { useSyncExternalStore } from "react";
import { mockCars } from "@/data/mockCars";
import {
  sanitizeColorHex,
  sanitizeDocumentUrl,
  sanitizeMediaUrl,
} from "@/lib/security";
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

export const DEFAULT_HOMEPAGE_CONFIG: HomepageConfig = {
  heroBadge: "معرض السيارات الحديثة — موديل 2026",
  heroTitlePrefix: "فخامة الجديد..",
  heroTitleHighlight: "بثقة اليقين",
  heroSubtitle:
    "تشكيلة مختارة من أحدث السيارات الحديثة والهجينة في السوق السوري، بفحص فني شامل وضمان معتمد وتسليم فوري.",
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
    "السيارة الأكثر طلباً في السوق السوري بفضل تصميمها العصري الجريء، نظام الدفع الرباعي الذكي XWD، محرك 2.0T قوي، ومقصورة فاخرة بشاشات عالية الدقة مع تسليم فوري.",
  trendingImage: "/images/cars/jetour-t2.jpg",
  trendingStatusPill: "جديد كلياً • تسليم فوري",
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
    title: "فحص فني شامل وتجهيز مجاني قبل التسليم",
    description:
      "فحص متكامل للأنظمة الميكانيكية والكهربائية وبطاريات الهايبرد لجميع السيارات المتوفرة في المعرض.",
    badgeLabel: "2026",
    status: "نشط",
    targetNote: "مفعل على جميع السيارات",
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

/**
 * Demo dataset. Only used by the explicit admin action "reset to defaults";
 * it is never shown to visitors as a loading or error fallback.
 */
export const DEFAULT_SHOWROOM_STATE: ShowroomState = {
  cars: mockCars.map((car) => ({ ...car, isVisible: true })),
  homepage: DEFAULT_HOMEPAGE_CONFIG,
  offers: DEFAULT_OFFERS,
  quotes: DEFAULT_QUOTES,
};

/** State before Supabase has answered: no cars (the UI shows a skeleton). */
const INITIAL_STATE: ShowroomState = {
  cars: [],
  homepage: DEFAULT_HOMEPAGE_CONFIG,
  offers: [],
  quotes: [],
};

export type ShowroomLoadStatus = "loading" | "ready" | "error";

export interface ShowroomLoadState {
  status: ShowroomLoadStatus;
  errorMessage: string | null;
}

const INITIAL_LOAD_STATE: ShowroomLoadState = {
  status: "loading",
  errorMessage: null,
};

// In-memory only. Supabase is the single source of truth; nothing about cars is
// persisted in the browser (Base64 images used to overflow the localStorage quota
// and left every device stuck on a stale snapshot).
let memoryState: ShowroomState = INITIAL_STATE;
let loadState: ShowroomLoadState = INITIAL_LOAD_STATE;
const listeners = new Set<() => void>();

function emitChange(): void {
  listeners.forEach((listener) => listener());
}

function setLoadState(next: ShowroomLoadState): void {
  if (
    next.status === loadState.status &&
    next.errorMessage === loadState.errorMessage
  ) {
    return;
  }
  loadState = next;
  emitChange();
}

function cleanLegacyText(value: string): string {
  const cleaned = value
    .replace(
      /نخبة أحدث السيارات الصينية والهجينة الجديدة كلياً[^.]*\./g,
      "تشكيلة مختارة من أحدث السيارات الحديثة والهجينة في السوق السوري، بفحص فني شامل وضمان معتمد وتسليم فوري."
    )
    .replace(/السيارات الصينية/g, "السيارات الحديثة")
    .replace(/أصفار\s*2026/g, "موديل 2026")
    .replace(/بعداد\s*(?:أصفار\s*)?0\s*(?:كم|km)\s*/gi, "")
    .replace(/\(\s*(?:أصفار\s*)?0\s*(?:كم|km)\s*\)/gi, "")
    .replace(/عداد\s*أصفار/g, "جديد كلياً")
    .replace(/أصفار/g, "جديد")
    .replace(/صفر\s*(?:كيلومتر|كم|km)/gi, "جديد")
    .replace(/\s{2,}/g, " ")
    .trim();
  return cleaned;
}

function isPlainRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function pickStr(
  obj: Record<string, unknown>,
  key: keyof HomepageConfig,
  fallback: string
): string {
  const val = obj[key];
  return typeof val === "string" ? val : fallback;
}

function sanitizeState(parsed: Partial<ShowroomState>): ShowroomState {
  const safeCarsInput = Array.isArray(parsed.cars)
    ? parsed.cars.filter(
        (car): car is AdminCar =>
          isPlainRecord(car) &&
          typeof car.id === "string" &&
          typeof car.slug === "string" &&
          typeof car.modelAr === "string" &&
          Array.isArray(car.trims) &&
          Array.isArray(car.colors) &&
          isPlainRecord(car.specs)
      )
    : [];

  const cars: AdminCar[] =
    safeCarsInput.length > 0
      ? safeCarsInput.map((car) => ({
          ...car,
          badge:
            (car.badge as string) === "أصفار 2026" ? "موديل 2026" : car.badge,
          colors: car.colors.map((c) => ({
            name: String(c.name ?? ""),
            hex: sanitizeColorHex(c.hex),
            image: sanitizeMediaUrl(c.image),
          })),
          gallery: Array.isArray(car.gallery)
            ? car.gallery.map((g) => ({
                ...g,
                url: sanitizeMediaUrl(g.url),
              }))
            : undefined,
          brochureUrl: sanitizeDocumentUrl(car.brochureUrl),
          hidePrice: Boolean(car.hidePrice),
          featuresTitle:
            typeof car.featuresTitle === "string" ? car.featuresTitle : "",
          description:
            typeof car.description === "string" ? car.description : "",
          isVisible: car.isVisible ?? true,
        }))
      : [];

  const hp: Record<string, unknown> = isPlainRecord(parsed.homepage)
    ? parsed.homepage
    : {};
  const rawWhatsappDigits = pickStr(
    hp,
    "whatsappNumber",
    DEFAULT_HOMEPAGE_CONFIG.whatsappNumber
  ).replace(/[^\d]/g, "");

  const rawHomepage: HomepageConfig = {
    heroBadge: pickStr(hp, "heroBadge", DEFAULT_HOMEPAGE_CONFIG.heroBadge),
    heroTitlePrefix: pickStr(
      hp,
      "heroTitlePrefix",
      DEFAULT_HOMEPAGE_CONFIG.heroTitlePrefix
    ),
    heroTitleHighlight: pickStr(
      hp,
      "heroTitleHighlight",
      DEFAULT_HOMEPAGE_CONFIG.heroTitleHighlight
    ),
    heroSubtitle: pickStr(
      hp,
      "heroSubtitle",
      DEFAULT_HOMEPAGE_CONFIG.heroSubtitle
    ),
    heroCtaText: pickStr(
      hp,
      "heroCtaText",
      DEFAULT_HOMEPAGE_CONFIG.heroCtaText
    ),
    heroImage: sanitizeMediaUrl(
      pickStr(hp, "heroImage", DEFAULT_HOMEPAGE_CONFIG.heroImage),
      DEFAULT_HOMEPAGE_CONFIG.heroImage
    ),
    heroCarModelLabel: pickStr(
      hp,
      "heroCarModelLabel",
      DEFAULT_HOMEPAGE_CONFIG.heroCarModelLabel
    ),
    heroCarPrice:
      typeof hp.heroCarPrice === "number" && Number.isFinite(hp.heroCarPrice)
        ? hp.heroCarPrice
        : DEFAULT_HOMEPAGE_CONFIG.heroCarPrice,
    spotlightCarId: pickStr(
      hp,
      "spotlightCarId",
      DEFAULT_HOMEPAGE_CONFIG.spotlightCarId
    ),
    trendingCarId: pickStr(
      hp,
      "trendingCarId",
      DEFAULT_HOMEPAGE_CONFIG.trendingCarId
    ),
    trendingBadge: pickStr(
      hp,
      "trendingBadge",
      DEFAULT_HOMEPAGE_CONFIG.trendingBadge
    ),
    trendingTitleLabel: pickStr(
      hp,
      "trendingTitleLabel",
      DEFAULT_HOMEPAGE_CONFIG.trendingTitleLabel
    ),
    trendingModelEn: pickStr(
      hp,
      "trendingModelEn",
      DEFAULT_HOMEPAGE_CONFIG.trendingModelEn
    ),
    trendingModelAr: pickStr(
      hp,
      "trendingModelAr",
      DEFAULT_HOMEPAGE_CONFIG.trendingModelAr
    ),
    trendingDescription: pickStr(
      hp,
      "trendingDescription",
      DEFAULT_HOMEPAGE_CONFIG.trendingDescription
    ),
    trendingImage: sanitizeMediaUrl(
      pickStr(hp, "trendingImage", DEFAULT_HOMEPAGE_CONFIG.trendingImage),
      DEFAULT_HOMEPAGE_CONFIG.trendingImage
    ),
    trendingStatusPill: pickStr(
      hp,
      "trendingStatusPill",
      DEFAULT_HOMEPAGE_CONFIG.trendingStatusPill
    ),
    trendingCtaText: pickStr(
      hp,
      "trendingCtaText",
      DEFAULT_HOMEPAGE_CONFIG.trendingCtaText
    ),
    whatsappNumber:
      rawWhatsappDigits.length >= 7
        ? rawWhatsappDigits
        : DEFAULT_HOMEPAGE_CONFIG.whatsappNumber,
    phoneDisplay: pickStr(
      hp,
      "phoneDisplay",
      DEFAULT_HOMEPAGE_CONFIG.phoneDisplay
    ),
    showroomAddress: pickStr(
      hp,
      "showroomAddress",
      DEFAULT_HOMEPAGE_CONFIG.showroomAddress
    ),
    workingHours: pickStr(
      hp,
      "workingHours",
      DEFAULT_HOMEPAGE_CONFIG.workingHours
    ),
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
    ? parsed.offers.filter(
        (o): o is ShowroomOffer =>
          isPlainRecord(o) &&
          typeof o.id === "string" &&
          typeof o.title === "string" &&
          typeof o.description === "string"
      )
    : DEFAULT_OFFERS;

  const quotes: QuoteRequest[] = Array.isArray(parsed.quotes)
    ? parsed.quotes.filter(
        (q): q is QuoteRequest =>
          isPlainRecord(q) &&
          typeof q.id === "string" &&
          typeof q.customerName === "string" &&
          typeof q.carName === "string"
      )
    : DEFAULT_QUOTES;

  return { cars, homepage, offers, quotes };
}

function getSnapshot(): ShowroomState {
  return memoryState;
}

function getServerSnapshot(): ShowroomState {
  return INITIAL_STATE;
}

function getLoadSnapshot(): ShowroomLoadState {
  return loadState;
}

function getServerLoadSnapshot(): ShowroomLoadState {
  return INITIAL_LOAD_STATE;
}

/** Keys written by the old localStorage cache (v1). Removed on app load to free the quota. */
const LEGACY_STORAGE_KEYS = [
  "al_yaqeen_showroom_v1",
  "al_yaqeen_showroom_cached_at",
];

function purgeLegacyShowroomCache(): void {
  for (const key of LEGACY_STORAGE_KEYS) {
    try {
      window.localStorage.removeItem(key);
    } catch (err) {
      console.error(`[showroomStore] could not remove legacy cache key "${key}":`, err);
    }
  }
}

let hasBootstrapped = false;
let pendingDbWrites = 0;
let inflightRefresh: Promise<void> | null = null;

function trackDbWrite(promise: Promise<unknown>): void {
  pendingDbWrites += 1;
  void promise.finally(() => {
    pendingDbWrites = Math.max(0, pendingDbWrites - 1);
  });
}

async function runRefresh(force: boolean): Promise<void> {
  const hadData = loadState.status === "ready";
  if (hadData && pendingDbWrites > 0 && !force) return;

  if (!hadData) {
    setLoadState({ status: "loading", errorMessage: null });
  }

  const result = await fetchShowroomStateFromSupabase();

  if (!result.ok) {
    if (hadData) {
      // Keep the data already on screen; the real error is logged by the fetcher.
      return;
    }
    setLoadState({ status: "error", errorMessage: result.error });
    return;
  }

  // Don't overwrite optimistic admin edits that are still being saved.
  if (hadData && pendingDbWrites > 0) return;

  const remote = result.data;
  writeState(
    sanitizeState({
      cars: remote.cars,
      homepage: remote.homepage ?? memoryState.homepage,
      offers: remote.offers ?? memoryState.offers,
      quotes: remote.quotes ?? memoryState.quotes,
    })
  );
  setLoadState({ status: "ready", errorMessage: null });
}

/**
 * Fetches the showroom from Supabase into memory. Concurrent calls share one request.
 * `force` refreshes even while admin writes are pending (used after sign-in and by retry).
 */
export function refreshShowroomFromSupabase(
  options: { force?: boolean } = {}
): Promise<void> {
  if (typeof window === "undefined") return Promise.resolve();
  if (inflightRefresh) return inflightRefresh;

  inflightRefresh = runRefresh(Boolean(options.force)).finally(() => {
    inflightRefresh = null;
  });
  return inflightRefresh;
}

/** Retry button handler for the visitor-facing error state. */
export function retryShowroomLoad(): void {
  void refreshShowroomFromSupabase({ force: true });
}

function subscribe(callback: () => void): () => void {
  if (typeof window === "undefined") {
    return () => {};
  }

  if (!hasBootstrapped) {
    hasBootstrapped = true;
    purgeLegacyShowroomCache();
    void refreshShowroomFromSupabase();
  }

  listeners.add(callback);
  return () => {
    listeners.delete(callback);
  };
}

function writeState(nextState: ShowroomState): void {
  memoryState = nextState;
  emitChange();
}

export function useShowroomStore(): ShowroomState {
  return useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
}

/** Loading / error status of the Supabase fetch, for skeletons and retry UI. */
export function useShowroomLoadState(): ShowroomLoadState {
  return useSyncExternalStore(subscribe, getLoadSnapshot, getServerLoadSnapshot);
}

// --- Store Mutation Actions ---

export function addCarToStore(car: AdminCar): void {
  const current = getSnapshot();
  writeState({
    ...current,
    cars: [car, ...current.cars],
  });
  trackDbWrite(dbUpsertCar(car, 0));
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
    trackDbWrite(dbUpsertCar(updatedCar, updatedIdx));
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

export function toggleCarHidePriceInStore(carId: string): boolean {
  const current = getSnapshot();
  let newHidePrice = false;
  let updatedCar: AdminCar | null = null;
  let updatedIdx = 0;

  const cars = current.cars.map((car, idx) => {
    if (car.id === carId) {
      newHidePrice = !car.hidePrice;
      updatedCar = { ...car, hidePrice: newHidePrice };
      updatedIdx = idx;
      return updatedCar;
    }
    return car;
  });

  writeState({ ...current, cars });
  if (updatedCar) {
    void dbUpsertCar(updatedCar, updatedIdx);
  }
  return newHidePrice;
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
  if (jsonStr.length > 5 * 1024 * 1024) {
    return false;
  }
  try {
    const parsed = JSON.parse(jsonStr, (key, value) =>
      key === "__proto__" || key === "constructor" || key === "prototype"
        ? undefined
        : value
    ) as unknown;
    if (!isPlainRecord(parsed) || !Array.isArray(parsed.cars)) {
      return false;
    }
    const sanitized = sanitizeState(parsed as Partial<ShowroomState>);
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
