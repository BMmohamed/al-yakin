import { BrandStrip } from "@/components/home/BrandStrip";
import { FeaturedCarsSection } from "@/components/home/FeaturedCarsSection";
import { HeroVideo } from "@/components/home/HeroVideo";
import { HomeLowerSections } from "@/components/home/HomeLowerSections";
import { getVisibleCars, withoutInlineGalleryImages } from "@/lib/carsServer";

// Regenerate the homepage at most once a minute so admin edits show up quickly.
// Must be a literal (statically analyzable); matches CAR_PAGE_REVALIDATE_SECONDS.
export const revalidate = 60;

export default async function HomePage() {
  const initialCars = withoutInlineGalleryImages(await getVisibleCars());
  return (
    <>
      <HeroVideo />
      <BrandStrip />
      <FeaturedCarsSection initialCars={initialCars} />
      <HomeLowerSections />
    </>
  );
}
