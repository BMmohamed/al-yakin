import { BrandStrip } from "@/components/home/BrandStrip";
import { FeaturedCarsSection } from "@/components/home/FeaturedCarsSection";
import { HeroSection } from "@/components/home/HeroSection";
import { HomeLowerSections } from "@/components/home/HomeLowerSections";

export default function HomePage() {
  return (
    <>
      <HeroSection />
      <BrandStrip />
      <FeaturedCarsSection />
      <HomeLowerSections />
    </>
  );
}
