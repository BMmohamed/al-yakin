"use client";

import dynamic from "next/dynamic";
import { LazySection } from "@/components/common/LazySection";

const WhyAlYaqeen = dynamic(
  () => import("@/components/home/WhyAlYaqeen").then((m) => m.WhyAlYaqeen),
  { ssr: false }
);

const FaqSection = dynamic(
  () => import("@/components/home/FaqSection").then((m) => m.FaqSection),
  { ssr: false }
);

export function HomeLowerSections() {
  return (
    <>
      <LazySection minHeight={360}>
        <WhyAlYaqeen />
      </LazySection>
      <LazySection minHeight={340}>
        <FaqSection />
      </LazySection>
    </>
  );
}
