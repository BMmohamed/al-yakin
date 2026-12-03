import { BrandStrip } from "@/components/home/BrandStrip";
import { FeaturedCarsSection } from "@/components/home/FeaturedCarsSection";
import { FlagshipSpotlight } from "@/components/home/FlagshipSpotlight";
import { HeroSection } from "@/components/home/HeroSection";
import { WhyAlYaqeen } from "@/components/home/WhyAlYaqeen";

export default function HomePage() {
  return (
    <>
      <HeroSection />
      <BrandStrip />
      <FeaturedCarsSection />
      <FlagshipSpotlight />
      <WhyAlYaqeen />
    </>
  );
}
