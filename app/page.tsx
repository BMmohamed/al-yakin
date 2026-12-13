import { BrandStrip } from "@/components/home/BrandStrip";
import { FeaturedCarsSection } from "@/components/home/FeaturedCarsSection";
import { HeroShowcase } from "@/components/home/HeroShowcase";
import { HomeLowerSections } from "@/components/home/HomeLowerSections";

export default function HomePage() {
  return (
    <>
      <HeroShowcase />
      <BrandStrip />
      <FeaturedCarsSection />
      <HomeLowerSections />
    </>
  );
}
