import type { Metadata } from "next";
import { CarDetailPageClient } from "@/components/cars/CarDetailPageClient";
import { getVisibleCarBySlug, getVisibleCarSlugs } from "@/lib/carsServer";

// Regenerate each car page at most once a minute so admin edits show up quickly.
// Must be a literal (statically analyzable); matches CAR_PAGE_REVALIDATE_SECONDS.
export const revalidate = 60;

interface PageProps {
  params: Promise<{ slug: string }>;
}

export async function generateStaticParams() {
  const slugs = await getVisibleCarSlugs();
  return slugs.map((slug) => ({ slug }));
}

export async function generateMetadata({
  params,
}: PageProps): Promise<Metadata> {
  const { slug } = await params;
  const car = await getVisibleCarBySlug(slug);

  if (!car) {
    return {
      title: "تفاصيل السيارة | اليقين لتجارة السيارات",
      description:
        "استعرض مواصفات وأسعار أحدث السيارات الحديثة والهجينة في معرض اليقين لتجارة السيارات.",
      robots: { index: false },
    };
  }

  const title = `${car.modelAr} (${car.year}) | اليقين لتجارة السيارات`;
  const warrantyPart = car.warranty?.trim() ? ` • ${car.warranty}` : "";
  const pricePart = car.hidePrice
    ? ""
    : ` — ابتداءً من ${car.startingPrice.toLocaleString("en-US")} ${car.currency}`;
  const enginePart = car.specs.engine?.trim()
    ? ` • ${car.specs.engine}${car.specs.horsepower?.trim() ? ` (${car.specs.horsepower})` : ""}`
    : "";
  const description = `${car.brand} ${car.model} موديل ${car.year}${pricePart}${warrantyPart}${enginePart}.`;
  const primaryImage =
    car.colors.find((c) => c.image)?.image ||
    car.gallery?.find((g) => g.url)?.url ||
    "/images/hero-car.png";

  return {
    title,
    description,
    openGraph: {
      title,
      description,
      images: [{ url: primaryImage, alt: car.modelAr }],
      locale: "ar_SY",
      type: "website",
    },
  };
}

export default async function CarDetailPage({ params }: PageProps) {
  const { slug } = await params;
  const initialCar = await getVisibleCarBySlug(slug);
  return <CarDetailPageClient slug={slug} initialCar={initialCar} />;
}
