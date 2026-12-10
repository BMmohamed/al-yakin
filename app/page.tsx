import { BrandStrip } from "@/components/home/BrandStrip";
import { FeaturedCarsSection } from "@/components/home/FeaturedCarsSection";
import { HeroVideo } from "@/components/home/HeroVideo";
import { HomeLowerSections } from "@/components/home/HomeLowerSections";

export default function HomePage() {
  return (
    <>
      <HeroVideo />
      <BrandStrip />
      <FeaturedCarsSection />
      <HomeLowerSections />
    </>
  );
}
