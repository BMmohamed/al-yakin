import type { Metadata } from "next";
import { CarDetailPageClient } from "@/components/cars/CarDetailPageClient";
import { mockCars } from "@/data/mockCars";

interface PageProps {
  params: Promise<{ slug: string }>;
}

export function generateStaticParams() {
  return mockCars.map((car) => ({ slug: car.slug }));
}

export async function generateMetadata({
  params,
}: PageProps): Promise<Metadata> {
  const { slug } = await params;
  const car = mockCars.find((item) => item.slug === slug);

  if (!car) {
    return {
      title: "تفاصيل السيارة | اليقين لتجارة السيارات",
      description:
        "استعرض مواصفات وأسعار أحدث السيارات الحديثة والهجينة في معرض اليقين لتجارة السيارات.",
    };
  }

  const title = `${car.modelAr} (${car.year}) | اليقين لتجارة السيارات`;
  const warrantyPart = car.warranty?.trim() ? ` • ${car.warranty}` : "";
  const description = `${car.brand} ${car.model} موديل ${car.year} — ابتداءً من ${car.startingPrice.toLocaleString(
    "en-US"
  )} ${car.currency}${warrantyPart} • ${car.specs.engine} (${car.specs.horsepower}).`;
  const primaryImage = car.colors[0]?.image ?? "/images/hero-car.png";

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
  return <CarDetailPageClient slug={slug} />;
}
