import { cache } from "react";
import { createClient } from "@supabase/supabase-js";
import {
  PUBLIC_CAR_COLUMNS,
  mapRowToAdminCar,
  type CarDbRow,
} from "@/lib/supabaseShowroom";
import type { AdminCar } from "@/types/admin";

/**
 * Seconds a server-rendered car page (and its Supabase reads) stays cached
 * before Next.js regenerates it in the background. Keep in sync with
 * `revalidate` in app/cars/[slug]/page.tsx.
 */
export const CAR_PAGE_REVALIDATE_SECONDS = 60;

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "";
const supabaseKey =
  process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ??
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ??
  "";

/**
 * Server-only, anonymous Supabase client (public key, no session). Reads go
 * through Next's fetch cache with a short revalidate window, so admin edits
 * reach the server-rendered pages within about a minute.
 */
const serverSupabase =
  supabaseUrl && supabaseKey
    ? createClient(supabaseUrl, supabaseKey, {
        auth: { persistSession: false, autoRefreshToken: false },
        global: {
          fetch: (input, init) =>
            fetch(input, {
              ...init,
              next: { revalidate: CAR_PAGE_REVALIDATE_SECONDS },
            }),
        },
      })
    : null;

/** Slugs of all visible cars, for generateStaticParams. Empty on failure. */
export async function getVisibleCarSlugs(): Promise<string[]> {
  if (!serverSupabase) return [];
  const { data, error } = await serverSupabase
    .from("al_yaqeen_cars")
    .select("slug")
    .eq("is_visible", true);
  if (error || !Array.isArray(data)) {
    console.error("[Supabase] getVisibleCarSlugs failed:", error);
    return [];
  }
  return data
    .map((row) => String((row as { slug: unknown }).slug ?? ""))
    .filter(Boolean);
}

/**
 * Full record of one visible car by slug, or null if it is missing, hidden or
 * the request failed. Wrapped in React `cache` so generateMetadata and the page
 * share one request per render.
 */
export const getVisibleCarBySlug = cache(
  async (slug: string): Promise<AdminCar | null> => {
    if (!serverSupabase) return null;
    const { data, error } = await serverSupabase
      .from("al_yaqeen_cars")
      .select(PUBLIC_CAR_COLUMNS)
      .eq("slug", slug)
      .eq("is_visible", true)
      .maybeSingle();
    if (error) {
      console.error(`[Supabase] getVisibleCarBySlug(${slug}) failed:`, error);
      return null;
    }
    return data ? mapRowToAdminCar(data as unknown as CarDbRow) : null;
  }
);

/**
 * All visible cars in the same order the client store uses, for the homepage's
 * server-rendered first paint. Empty on failure (the client store still loads).
 */
export async function getVisibleCars(): Promise<AdminCar[]> {
  if (!serverSupabase) return [];
  const { data, error } = await serverSupabase
    .from("al_yaqeen_cars")
    .select(PUBLIC_CAR_COLUMNS)
    .eq("is_visible", true)
    .order("sort_order", { ascending: true })
    .order("created_at", { ascending: false });
  if (error || !Array.isArray(data)) {
    console.error("[Supabase] getVisibleCars failed:", error);
    return [];
  }
  return (data as unknown as CarDbRow[]).map(mapRowToAdminCar);
}

/**
 * Drops inline `data:` gallery images (legacy base64 uploads, often 50–90 KB
 * each) from cars sent with the server-rendered HTML, so slow connections get
 * a light first page. Colour images (the card photo) are kept; the client
 * store replaces these cars with the full records once it loads.
 */
export function withoutInlineGalleryImages(cars: AdminCar[]): AdminCar[] {
  return cars.map((car) =>
    car.gallery?.some((g) => g.url?.startsWith("data:"))
      ? { ...car, gallery: car.gallery.filter((g) => !g.url?.startsWith("data:")) }
      : car
  );
}
