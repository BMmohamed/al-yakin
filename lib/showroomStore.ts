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

const STORAGE_KEY = "al_yaqeen_showroom_v1";
const STORE_EVENT = "alyaqeen:showroom-store-updated";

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
      : DEFAULT_SHOWROOM_STATE.cars;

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

const CACHE_META_KEY = "al_yaqeen_showroom_cached_at";
const CACHE_TTL_MS = 5 * 60 * 1000;
let hasBootstrappedSupabase = false;
let pendingDbWrites = 0;

function trackDbWrite(promise: Promise<unknown>): void {
  pendingDbWrites += 1;
  void promise.finally(() => {
    pendingDbWrites = Math.max(0, pendingDbWrites - 1);
    markCacheFresh();
  });
}

function isCacheFresh(): boolean {
  if (typeof window === "undefined") return false;
  try {
    if (!window.localStorage.getItem(STORAGE_KEY)) return false;
    const rawTs = window.localStorage.getItem(CACHE_META_KEY);
    if (!rawTs) return false;
    const ts = Number(rawTs);
    return Number.isFinite(ts) && Date.now() - ts < CACHE_TTL_MS;
  } catch {
    return false;
  }
}

function markCacheFresh(): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(CACHE_META_KEY, String(Date.now()));
  } catch {
    // Ignore storage quota issues
  }
}

export async function refreshShowroomFromSupabase(
  options: { force?: boolean } = {}
): Promise<void> {
  if (typeof window === "undefined") return;
  if (pendingDbWrites > 0) return;
  if (!options.force && isCacheFresh()) return;

  const remote = await fetchShowroomStateFromSupabase();
  if (!remote || pendingDbWrites > 0) return;

  const current = getSnapshot();
  const merged = sanitizeState({
    cars: remote.cars ?? current.cars,
    homepage: remote.homepage ?? current.homepage,
    offers: remote.offers ?? current.offers,
    quotes: remote.quotes ?? current.quotes,
  });
  writeState(merged);
  markCacheFresh();
}

function subscribe(callback: () => void): () => void {
  if (typeof window === "undefined") {
    return () => {};
  }

  if (!hasBootstrappedSupabase) {
    hasBootstrappedSupabase = true;
    const runRefresh = () => {
      void refreshShowroomFromSupabase();
    };
    const w = window as Window & {
      requestIdleCallback?: (cb: () => void, opts?: { timeout: number }) => number;
    };
    if (typeof w.requestIdleCallback === "function") {
      w.requestIdleCallback(runRefresh, { timeout: 1500 });
    } else {
      window.setTimeout(runRefresh, 150);
    }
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
