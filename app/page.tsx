import { BrandStrip } from "@/components/home/BrandStrip";
import { CompareTwoCarsSection } from "@/components/home/CompareTwoCarsSection";
import { FaqSection } from "@/components/home/FaqSection";
import { FeaturedCarsSection } from "@/components/home/FeaturedCarsSection";
import { FlagshipSpotlight } from "@/components/home/FlagshipSpotlight";
import { HeroSection } from "@/components/home/HeroSection";
import { TrendingSpotlightSection } from "@/components/home/TrendingSpotlightSection";
import { WhyAlYaqeen } from "@/components/home/WhyAlYaqeen";

export default function HomePage() {
  return (
    <>
      <HeroSection />
      <BrandStrip />
      <TrendingSpotlightSection />
      <FeaturedCarsSection />
      <FlagshipSpotlight />
      <CompareTwoCarsSection />
      <WhyAlYaqeen />
      <FaqSection />
    </>
  );
}
