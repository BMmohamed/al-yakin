import {
  sanitizeColorHex,
  sanitizeDocumentUrl,
  sanitizeMediaUrl,
} from "@/lib/security";
import { supabase } from "@/lib/supabaseClient";
import type {
  AdminCar,
  HomepageConfig,
  OfferStatus,
  QuoteRequest,
  QuoteStatus,
  ShowroomOffer,
  ShowroomState,
} from "@/types/admin";
import type { CarBadge, CarCategory, CarCurrency } from "@/types/car";

/**
 * Columns the public site needs to render cars (cards, modal, comparison table,
 * gallery). Excludes bookkeeping columns such as created_at / updated_at.
 */
export const PUBLIC_CAR_COLUMNS =
  "id,slug,brand,brand_en,model,model_ar,year,category,starting_price,currency,warranty,badge,trims,colors,specs,comparison_rows,gallery,brochure_url,is_featured,is_visible,sort_order";

export interface CarDbRow {
  id: string;
  slug: string;
  brand: string;
  brand_en: string;
  model: string;
  model_ar: string;
  year: number;
  category: string;
  starting_price: number | string;
  currency: string;
  warranty: string;
  badge: string;
  trims: AdminCar["trims"];
  colors: AdminCar["colors"];
  specs: AdminCar["specs"];
  comparison_rows: AdminCar["comparisonRows"] | null;
  gallery: AdminCar["gallery"] | null;
  brochure_url: string | null;
  is_featured: boolean;
  is_visible: boolean;
  sort_order: number;
}

interface OfferDbRow {
  id: string;
  title: string;
  description: string;
  badge_label: string;
  status: string;
  target_note: string;
}

interface QuoteDbRow {
  id: string;
  customer_name: string;
  customer_phone: string | null;
  car_name: string;
  car_id: string | null;
  color_and_trim: string;
  price: number | string | null;
  currency: string | null;
  status: string;
  source: string;
  notes: string | null;
  created_at: string;
}

export function mapRowToAdminCar(row: CarDbRow): AdminCar {
  const rawSpecs = (row.specs ?? {}) as AdminCar["specs"] & {
    hidePrice?: boolean;
    featuresTitle?: string;
    description?: string;
  };
  return {
    id: row.id,
    slug: row.slug,
    brand: row.brand,
    brandEn: row.brand_en,
    model: row.model,
    modelAr: row.model_ar,
    year: row.year,
    category: row.category as CarCategory,
    startingPrice: Number(row.starting_price) || 0,
    currency: (row.currency as CarCurrency) || "دولار",
    warranty: row.warranty,
    badge:
      row.badge === "أصفار 2026" ? "موديل 2026" : (row.badge as CarBadge),
    trims: Array.isArray(row.trims) ? row.trims : [],
    colors: Array.isArray(row.colors)
      ? row.colors.map((c) => ({
          name: String(c?.name ?? ""),
          hex: sanitizeColorHex(c?.hex),
          image: sanitizeMediaUrl(c?.image),
        }))
      : [],
    specs: {
      engine: rawSpecs.engine ?? "",
      horsepower: rawSpecs.horsepower ?? "",
      transmission: rawSpecs.transmission ?? "",
      fuel: rawSpecs.fuel ?? "",
      driveType: rawSpecs.driveType ?? "",
    },
    hidePrice: Boolean(rawSpecs.hidePrice),
    featuresTitle:
      typeof rawSpecs.featuresTitle === "string"
        ? rawSpecs.featuresTitle
        : "",
    description:
      typeof rawSpecs.description === "string" ? rawSpecs.description : "",
    comparisonRows: row.comparison_rows ?? undefined,
    gallery: Array.isArray(row.gallery)
      ? row.gallery.map((g) => ({
          ...g,
          url: sanitizeMediaUrl(g?.url),
        }))
      : undefined,
    brochureUrl: sanitizeDocumentUrl(row.brochure_url),
    isFeatured: Boolean(row.is_featured),
    isVisible: Boolean(row.is_visible),
  };
}

function mapAdminCarToRow(car: AdminCar, sortOrder = 0): CarDbRow {
  return {
    id: car.id,
    slug: car.slug,
    brand: car.brand,
    brand_en: car.brandEn,
    model: car.model,
    model_ar: car.modelAr,
    year: car.year,
    category: car.category,
    starting_price: car.startingPrice,
    currency: car.currency,
    warranty: car.warranty,
    badge: car.badge,
    trims: car.trims,
    colors: car.colors,
    specs: {
      ...car.specs,
      hidePrice: Boolean(car.hidePrice),
      featuresTitle: car.featuresTitle?.trim() || "",
      description: car.description?.trim() || "",
    } as AdminCar["specs"],
    comparison_rows: car.comparisonRows ?? null,
    gallery: car.gallery ?? null,
    brochure_url: car.brochureUrl ?? null,
    is_featured: car.isFeatured,
    is_visible: car.isVisible,
    sort_order: sortOrder,
  };
}

function mapRowToOffer(row: OfferDbRow): ShowroomOffer {
  return {
    id: row.id,
    title: row.title,
    description: row.description,
    badgeLabel: row.badge_label,
    status: row.status as OfferStatus,
    targetNote: row.target_note,
  };
}

function mapOfferToRow(offer: ShowroomOffer): OfferDbRow {
  return {
    id: offer.id,
    title: offer.title,
    description: offer.description,
    badge_label: offer.badgeLabel,
    status: offer.status,
    target_note: offer.targetNote,
  };
}

function mapRowToQuote(row: QuoteDbRow): QuoteRequest {
  return {
    id: row.id,
    customerName: row.customer_name,
    customerPhone: row.customer_phone ?? undefined,
    carName: row.car_name,
    carId: row.car_id ?? undefined,
    colorAndTrim: row.color_and_trim,
    price: row.price !== null ? Number(row.price) : undefined,
    currency: row.currency ?? undefined,
    status: row.status as QuoteStatus,
    source: row.source,
    notes: row.notes ?? undefined,
    createdAt: row.created_at,
  };
}

function mapQuoteToRow(quote: QuoteRequest): QuoteDbRow {
  return {
    id: quote.id,
    customer_name: quote.customerName,
    customer_phone: quote.customerPhone ?? null,
    car_name: quote.carName,
    car_id: quote.carId ?? null,
    color_and_trim: quote.colorAndTrim,
    price: typeof quote.price === "number" ? quote.price : null,
    currency: quote.currency ?? null,
    status: quote.status,
    source: quote.source,
    notes: quote.notes ?? null,
    created_at: quote.createdAt,
  };
}

export type ShowroomFetchResult =
  | { ok: true; data: Partial<ShowroomState> & { cars: AdminCar[] } }
  | { ok: false; error: string };

function describeError(err: unknown): string {
  if (err instanceof Error) return err.message;
  if (err && typeof err === "object" && "message" in err) {
    return String((err as { message: unknown }).message);
  }
  return String(err);
}

/**
 * Loads the showroom state from Supabase. Never swallows errors: a failure to
 * load the cars table is returned as `{ ok: false }` and logged with console.error.
 */
export async function fetchShowroomStateFromSupabase(): Promise<ShowroomFetchResult> {
  if (!supabase) {
    const error =
      "Supabase غير مهيأ (NEXT_PUBLIC_SUPABASE_URL / KEY مفقودة).";
    console.error("[Supabase] fetchShowroomState:", error);
    return { ok: false, error };
  }

  try {
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();
    const isAuthenticated = !authError && Boolean(user);

    const [carsRes, settingsRes, offersRes, quotesRes] = await Promise.all([
      // Visitors get only visible cars and only the columns the site renders;
      // the signed-in admin gets every row (hidden ones included) for editing.
      isAuthenticated
        ? supabase
            .from("al_yaqeen_cars")
            .select("*")
            .order("sort_order", { ascending: true })
            .order("created_at", { ascending: false })
        : supabase
            .from("al_yaqeen_cars")
            .select(PUBLIC_CAR_COLUMNS)
            .eq("is_visible", true)
            .order("sort_order", { ascending: true })
            .order("created_at", { ascending: false }),
      supabase
        .from("al_yaqeen_settings")
        .select("config")
        .eq("id", "default")
        .maybeSingle(),
      supabase
        .from("al_yaqeen_offers")
        .select("*")
        .order("created_at", { ascending: false }),
      isAuthenticated
        ? supabase
            .from("al_yaqeen_quotes")
            .select("*")
            .order("created_at", { ascending: false })
        : Promise.resolve({ data: null, error: null }),
    ]);

    if (carsRes.error || !Array.isArray(carsRes.data)) {
      const error = carsRes.error
        ? describeError(carsRes.error)
        : "استجابة غير صالحة من جدول السيارات.";
      console.error("[Supabase] al_yaqeen_cars select failed:", carsRes.error ?? carsRes);
      return { ok: false, error };
    }

    const result: Partial<ShowroomState> & { cars: AdminCar[] } = {
      cars: (carsRes.data as unknown as CarDbRow[]).map(mapRowToAdminCar),
    };

    if (settingsRes.error) {
      console.error("[Supabase] al_yaqeen_settings select failed:", settingsRes.error);
    } else if (settingsRes.data?.config) {
      result.homepage = settingsRes.data.config as HomepageConfig;
    }

    if (offersRes.error) {
      console.error("[Supabase] al_yaqeen_offers select failed:", offersRes.error);
    } else if (Array.isArray(offersRes.data)) {
      result.offers = (offersRes.data as OfferDbRow[]).map(mapRowToOffer);
    }

    if (isAuthenticated) {
      if (quotesRes.error) {
        console.error("[Supabase] al_yaqeen_quotes select failed:", quotesRes.error);
      } else if (Array.isArray(quotesRes.data)) {
        result.quotes = (quotesRes.data as QuoteDbRow[]).map(mapRowToQuote);
      }
    }

    return { ok: true, data: result };
  } catch (err) {
    console.error("[Supabase] fetchShowroomState threw:", err);
    return { ok: false, error: describeError(err) };
  }
}

export const DB_ERROR_EVENT = "alyaqeen:db-error";

function notifyDbError(action: string, error: { message?: string } | null): void {
  if (!error) return;
  const msg = error.message ?? "خطأ غير معروف في قاعدة البيانات";
  if (process.env.NODE_ENV !== "production") {
    console.warn(`[Supabase] ${action} failed:`, msg);
  }
  if (typeof window !== "undefined") {
    window.dispatchEvent(
      new CustomEvent<string>(DB_ERROR_EVENT, {
        detail: `تعذر المزامنة مع قاعدة البيانات (${msg}). يرجى التأكد من الاتصال وصلاحية الجلسة.`,
      })
    );
  }
}

export async function dbUpsertCar(car: AdminCar, sortOrder = 0): Promise<boolean> {
  if (!supabase) return false;
  const { error } = await supabase
    .from("al_yaqeen_cars")
    .upsert(mapAdminCarToRow(car, sortOrder));
  notifyDbError("dbUpsertCar", error);
  return !error;
}

export async function dbDeleteCar(carId: string): Promise<boolean> {
  if (!supabase) return false;
  const { error } = await supabase
    .from("al_yaqeen_cars")
    .delete()
    .eq("id", carId);
  notifyDbError("dbDeleteCar", error);
  return !error;
}

export async function dbUpsertSettings(config: HomepageConfig): Promise<boolean> {
  if (!supabase) return false;
  const { error } = await supabase.from("al_yaqeen_settings").upsert({
    id: "default",
    config,
    updated_at: new Date().toISOString(),
  });
  notifyDbError("dbUpsertSettings", error);
  return !error;
}

export async function dbUpsertOffer(offer: ShowroomOffer): Promise<boolean> {
  if (!supabase) return false;
  const { error } = await supabase
    .from("al_yaqeen_offers")
    .upsert(mapOfferToRow(offer));
  notifyDbError("dbUpsertOffer", error);
  return !error;
}

export async function dbDeleteOffer(offerId: string): Promise<boolean> {
  if (!supabase) return false;
  const { error } = await supabase
    .from("al_yaqeen_offers")
    .delete()
    .eq("id", offerId);
  notifyDbError("dbDeleteOffer", error);
  return !error;
}

export async function dbInsertQuote(quote: QuoteRequest): Promise<void> {
  if (!supabase) return;
  const { error } = await supabase
    .from("al_yaqeen_quotes")
    .insert(mapQuoteToRow(quote));
  if (error && process.env.NODE_ENV !== "production") {
    console.warn("[Supabase] dbInsertQuote failed:", error.message);
  }
}

export async function dbUpdateQuote(
  quoteId: string,
  updates: Partial<QuoteRequest>
): Promise<boolean> {
  if (!supabase) return false;
  const payload: Partial<QuoteDbRow> = {};
  if (updates.status !== undefined) payload.status = updates.status;
  if (updates.notes !== undefined) payload.notes = updates.notes ?? null;
  if (updates.customerName !== undefined)
    payload.customer_name = updates.customerName;
  if (updates.customerPhone !== undefined)
    payload.customer_phone = updates.customerPhone ?? null;
  const { error } = await supabase
    .from("al_yaqeen_quotes")
    .update(payload)
    .eq("id", quoteId);
  notifyDbError("dbUpdateQuote", error);
  return !error;
}

export async function dbDeleteQuote(quoteId: string): Promise<boolean> {
  if (!supabase) return false;
  const { error } = await supabase
    .from("al_yaqeen_quotes")
    .delete()
    .eq("id", quoteId);
  notifyDbError("dbDeleteQuote", error);
  return !error;
}

export async function dbSyncFullState(state: ShowroomState): Promise<void> {
  if (!supabase) return;
  await Promise.all([
    supabase
      .from("al_yaqeen_cars")
      .upsert(state.cars.map((car, idx) => mapAdminCarToRow(car, idx))),
    dbUpsertSettings(state.homepage),
    supabase
      .from("al_yaqeen_offers")
      .upsert(state.offers.map(mapOfferToRow)),
  ]);
}
