"use client";

import { ReactNode } from "react";
import { FadeUp } from "@/components/common/Motion";

interface BrandItem {
  id: string;
  nameEn: string;
  nameAr: string;
  icon: ReactNode;
}

const CHINESE_BRANDS: BrandItem[] = [
  {
    id: "jetour",
    nameEn: "JETOUR",
    nameAr: "جيتور",
    icon: (
      <svg
        className="w-8 h-8"
        viewBox="0 0 40 40"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.75"
        aria-hidden="true"
      >
        <path
          d="M20 5L33 13V27L20 35L7 27V13L20 5Z"
          strokeLinejoin="round"
        />
        <path d="M13 18H27M20 12V28" strokeLinecap="round" />
      </svg>
    ),
  },
  {
    id: "chery",
    nameEn: "CHERY",
    nameAr: "شيري",
    icon: (
      <svg
        className="w-8 h-8"
        viewBox="0 0 40 40"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.75"
        aria-hidden="true"
      >
        <ellipse cx="20" cy="20" rx="16" ry="11" />
        <path
          d="M12 26L20 11L28 26M15 21H25"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    ),
  },
  {
    id: "changan",
    nameEn: "CHANGAN",
    nameAr: "شانجان",
    icon: (
      <svg
        className="w-8 h-8"
        viewBox="0 0 40 40"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.75"
        aria-hidden="true"
      >
        <path
          d="M9 11L20 29L31 11"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path
          d="M14 11L20 21L26 11"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    ),
  },
  {
    id: "mg",
    nameEn: "MG",
    nameAr: "إم جي",
    icon: (
      <svg
        className="w-8 h-8"
        viewBox="0 0 40 40"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.75"
        aria-hidden="true"
      >
        <polygon
          points="14,6 26,6 34,14 34,26 26,34 14,34 6,26 6,14"
          strokeLinejoin="round"
        />
        <path
          d="M12 24V16L16 21L20 16V24M28 17C26.5 16 24 16 23 18C22 20 23 24 25.5 24C27.5 24 28.5 22.5 28.5 21H25.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    ),
  },
  {
    id: "geely",
    nameEn: "GEELY",
    nameAr: "جيلي",
    icon: (
      <svg
        className="w-8 h-8"
        viewBox="0 0 40 40"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.75"
        aria-hidden="true"
      >
        <path
          d="M9 9H31V21C31 28 20 34 20 34C20 34 9 28 9 21V9Z"
          strokeLinejoin="round"
        />
        <path d="M14 15H26M14 20H26M16 25H24" strokeLinecap="round" />
      </svg>
    ),
  },
  {
    id: "kaiyi",
    nameEn: "KAIYI",
    nameAr: "كايي",
    icon: (
      <svg
        className="w-8 h-8"
        viewBox="0 0 40 40"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.75"
        aria-hidden="true"
      >
        <path
          d="M8 15L20 28L32 15"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path
          d="M14 12L20 19L26 12"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    ),
  },
  {
    id: "byd",
    nameEn: "BYD",
    nameAr: "بي واي دي",
    icon: (
      <svg
        className="w-9 h-8"
        viewBox="0 0 44 40"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.75"
        aria-hidden="true"
      >
        <ellipse cx="22" cy="20" rx="18" ry="11" />
        <path
          d="M13 16V24M13 16H16.5C18 16 18 20 16.5 20H13M13 20H17C18.5 20 18.5 24 17 24H13M22 16V20L25 16M22 20V24M29 16V24M29 16H31.5C33.5 16 34 18 34 20C34 22 33.5 24 31.5 24H29"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    ),
  },
  {
    id: "haval",
    nameEn: "HAVAL",
    nameAr: "هافال",
    icon: (
      <svg
        className="w-8 h-8"
        viewBox="0 0 40 40"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.75"
        aria-hidden="true"
      >
        <rect x="6" y="12" width="28" height="16" rx="5" />
        <path d="M14 16V24M26 16V24M14 20H26" strokeLinecap="round" />
      </svg>
    ),
  },
];

function BrandTile({
  brand,
  isDuplicate = false,
}: {
  brand: BrandItem;
  isDuplicate?: boolean;
}) {
  const handleSelect = () => {
    window.dispatchEvent(
      new CustomEvent("alyaqeen:select-brand", { detail: brand.nameAr })
    );
    document
      .getElementById("new-arrivals")
      ?.scrollIntoView({ behavior: "smooth" });
  };

  return (
    <button
      type="button"
      onClick={handleSelect}
      tabIndex={isDuplicate ? -1 : undefined}
      title={`عرض سيارات ${brand.nameAr}`}
      className="group/brand flex items-center gap-3 px-6 py-3 rounded-xl border border-border-subtle/80 bg-surface/65 hover:bg-white hover:border-gold-500/70 transition-all duration-300 shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold-500"
    >
      <div className="text-navy-900/80 group-hover/brand:text-gold-600 transition-colors duration-300">
        {brand.icon}
      </div>
      <div className="flex flex-col text-left">
        <span className="font-latin text-xs font-bold tracking-widest text-navy-900 uppercase">
          {brand.nameEn}
        </span>
        <span className="text-[11px] font-semibold text-[#44474E]">
          {brand.nameAr}
        </span>
      </div>
    </button>
  );
}

export function BrandStrip() {
  return (
    <section
      id="brands"
      aria-labelledby="brands-strip-heading"
      className="bg-surface-card bg-pattern border-y border-border-subtle py-9"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <FadeUp className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-6">
          <div className="flex items-center gap-3">
            <span className="w-8 h-0.5 bg-gold-500 rounded-full" />
            <h2
              id="brands-strip-heading"
              className="text-sm font-bold text-navy-900"
            >
              أبرز الماركات في المعرض
            </h2>
          </div>
          <span className="font-latin text-[11px] font-bold tracking-[0.2em] uppercase text-gold-600">
            LEADING AUTOMOTIVE MARQUES • 2026
          </span>
        </FadeUp>

        {/* Infinite RTL-compatible Marquee (pauses cleanly on hover) */}
        <div
          dir="ltr"
          className="marquee-group relative overflow-hidden [contain:paint] py-1"
          aria-label="شريط العلامات التجارية المتوفرة في المعرض"
        >
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-y-0 left-0 w-12 sm:w-20 z-10 bg-gradient-to-r from-surface-card to-transparent"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-y-0 right-0 w-12 sm:w-20 z-10 bg-gradient-to-l from-surface-card to-transparent"
          />

          <div className="flex w-max animate-marquee">
            <div className="flex items-center gap-5 pr-5">
              {CHINESE_BRANDS.map((brand) => (
                <BrandTile key={`track-a-${brand.id}`} brand={brand} />
              ))}
            </div>
            <div className="flex items-center gap-5 pr-5" aria-hidden="true">
              {CHINESE_BRANDS.map((brand) => (
                <BrandTile key={`track-b-${brand.id}`} brand={brand} isDuplicate />
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
