"use client";

import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { Tag } from "lucide-react";
import { FadeUp, LUXURY_EASE } from "@/components/common/Motion";
import { CarCard } from "@/components/home/CarCard";
import {
  ExpandingCarOverlay,
  type ExpandSource,
} from "@/components/home/ExpandingCarOverlay";
import { useShowroomLoadState, useShowroomStore } from "@/lib/showroomStore";
import { CarsGridSkeleton, CarsLoadError } from "@/components/common/CarsLoadState";
import type { AdminCar } from "@/types/admin";

const INITIAL_BATCH_SIZE = 6;
const BATCH_INCREMENT = 6;

interface FeaturedCarsSectionProps {
  /** Visible cars fetched on the server, shown until the client store loads. */
  initialCars?: AdminCar[];
}

export function FeaturedCarsSection({
  initialCars = [],
}: FeaturedCarsSectionProps) {
  const { cars: storeCars, offers } = useShowroomStore();
  const loadState = useShowroomLoadState();
  const storeReady = loadState.status === "ready";
  // Server-rendered cars fill the first paint; the live store takes over once loaded.
  const useInitial = !storeReady && initialCars.length > 0;
  const cars = useInitial ? initialCars : storeCars;
  const isReady = storeReady || useInitial;
  const [selectedBrand, setSelectedBrand] = useState<string>("الكل");
  const [visibleLimit, setVisibleLimit] = useState(INITIAL_BATCH_SIZE);
  const loadMoreRef = useRef<HTMLDivElement>(null);
  // The card currently expanded to full screen (shared-element transition).
  const [expandSource, setExpandSource] = useState<ExpandSource | null>(null);

  const prefersReducedMotion = useReducedMotion();

  useEffect(() => {
    const handleBrandSelect = (event: Event) => {
      const customEvent = event as CustomEvent<string>;
      if (customEvent.detail) {
        setSelectedBrand(customEvent.detail);
      }
    };
    window.addEventListener("alyaqeen:select-brand", handleBrandSelect);
    return () => {
      window.removeEventListener("alyaqeen:select-brand", handleBrandSelect);
    };
  }, []);

  const publishedCars = cars
    .filter((car) => car.isVisible)
    .sort((a, b) => Number(b.isFeatured) - Number(a.isFeatured));

  const dynamicBrands = [
    "الكل",
    ...Array.from(new Set(publishedCars.map((car) => car.brand))),
  ];

  const activeFilterBrand = dynamicBrands.includes(selectedBrand)
    ? selectedBrand
    : "الكل";

  const visibleCars =
    activeFilterBrand === "الكل"
      ? publishedCars
      : publishedCars.filter((car) => car.brand === activeFilterBrand);

  const displayedCars = visibleCars.slice(0, visibleLimit);
  const hasMoreCars = visibleLimit < visibleCars.length;

  useEffect(() => {
    if (!hasMoreCars) return;
    const sentinel = loadMoreRef.current;
    if (!sentinel || typeof IntersectionObserver === "undefined") return;

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setVisibleLimit((prev) => prev + BATCH_INCREMENT);
        }
      },
      { rootMargin: "300px 0px" }
    );

    observer.observe(sentinel);
    return () => observer.disconnect();
  }, [hasMoreCars, activeFilterBrand]);

  const activeOffers = offers.filter((offer) => offer.status === "نشط");

  return (
    <section
      id="new-arrivals"
      aria-labelledby="featured-cars-heading"
      className="py-16 lg:py-20 bg-surface bg-pattern"
    >
      <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8">
        {/* Section Header with Gold Accent Line */}
        <FadeUp className="flex flex-col md:flex-row md:items-end justify-between gap-5 mb-8">
          <div className="space-y-2.5">
            <div className="flex items-center gap-3">
              <span className="w-10 h-0.5 bg-gold-500 rounded-full" />
              <span className="text-sm font-bold text-gold-600">
                وصل حديثاً للمعرض
              </span>
            </div>
            <h2
              id="featured-cars-heading"
              className="text-2xl sm:text-3xl lg:text-4xl font-extrabold text-navy-900"
            >
              سيارات حديثة <span className="font-latin tabular-nums">2026</span>{" "}
              جاهزة للتسليم
            </h2>
          </div>

          <p className="text-sm sm:text-base text-[#44474E] max-w-md leading-relaxed">
            تشكيلة مختارة من أبرز الموديلات المتوفرة في المعرض بكامل فئاتها
            ومواصفاتها وأسعارها — تسليم فوري وفحص فني شامل.
          </p>
        </FadeUp>

        {/* Active Showroom Offers Strip (Managed from Admin) */}
        {activeOffers.length > 0 && (
          <FadeUp className="mb-6">
            <div className="flex flex-wrap items-center gap-2.5 p-3.5 rounded-2xl bg-white border border-gold-500/35 shadow-sm">
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-navy-900 text-gold-400 text-xs font-bold shrink-0">
                <Tag className="w-3.5 h-3.5" aria-hidden="true" />
                <span>العروض النشطة</span>
              </span>
              <div className="flex flex-wrap items-center gap-2">
                {activeOffers.map((offer) => (
                  <span
                    key={offer.id}
                    className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-gold-100/80 border border-gold-500/40 text-xs font-bold text-navy-900"
                  >
                    <span>{offer.title}</span>
                    <span className="font-latin text-[10px] px-1.5 py-0.5 rounded bg-navy-900 text-gold-400">
                      {offer.badgeLabel}
                    </span>
                  </span>
                ))}
              </div>
            </div>
          </FadeUp>
        )}

        {/* Interactive Brand Filter Pills */}
        {isReady && (
        <FadeUp delay={0.05} className="mb-8">
          <div
            className="flex items-center gap-2 flex-wrap"
            role="tablist"
            aria-label="تصفية السيارات حسب الماركة"
          >
            {dynamicBrands.map((brand) => {
              const isActive = activeFilterBrand === brand;
              const count =
                brand === "الكل"
                  ? publishedCars.length
                  : publishedCars.filter((c) => c.brand === brand).length;
              return (
                <button
                  key={brand}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  onClick={() => {
                    setSelectedBrand(brand);
                    setVisibleLimit(INITIAL_BATCH_SIZE);
                  }}
                  className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-xs sm:text-sm font-bold transition-all duration-200 cursor-pointer ${
                    isActive
                      ? "bg-navy-900 text-gold-400 border border-gold-500/70 shadow-sm"
                      : "bg-white text-[#44474E] border border-border-subtle hover:border-gold-500/60 hover:text-navy-900"
                  }`}
                >
                  <span>{brand}</span>
                  <span
                    className={`font-latin text-[11px] px-1.5 py-0.5 rounded-full tabular-nums ${
                      isActive
                        ? "bg-navy-800 text-gold-400"
                        : "bg-surface text-[#44474E]"
                    }`}
                  >
                    {count}
                  </span>
                </button>
              );
            })}
          </div>
        </FadeUp>
        )}

        {/* 3-Column Responsive Grid */}
        {!isReady && loadState.status === "loading" ? (
          <CarsGridSkeleton count={INITIAL_BATCH_SIZE} />
        ) : !isReady && loadState.status === "error" ? (
          <CarsLoadError message={loadState.errorMessage} />
        ) : visibleCars.length === 0 ? (
          <div className="bg-white rounded-2xl border border-border-subtle p-10 text-center space-y-2">
            <p className="text-base font-bold text-navy-900">
              لا توجد سيارات معروضة حالياً ضمن هذا التصنيف
            </p>
            <p className="text-sm text-[#44474E]">
              يمكنك إضافة سيارات جديدة أو تفعيل ظهورها من لوحة التحكم.
            </p>
          </div>
        ) : (
          <motion.div
            layout={!prefersReducedMotion}
            className="grid grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-6 lg:gap-8 items-stretch"
          >
            {/* Server-rendered cards must be visible before JS loads (slow networks),
                so skip their entrance fade; filter changes still animate. */}
            <AnimatePresence mode="popLayout" initial={initialCars.length === 0}>
              {displayedCars.map((car) => (
                <motion.div
                  key={car.id}
                  layout={!prefersReducedMotion}
                  initial={
                    prefersReducedMotion
                      ? undefined
                      : { opacity: 0, scale: 0.97, y: 14 }
                  }
                  animate={
                    prefersReducedMotion
                      ? undefined
                      : { opacity: 1, scale: 1, y: 0 }
                  }
                  exit={
                    prefersReducedMotion
                      ? undefined
                      : { opacity: 0, scale: 0.97, y: 10 }
                  }
                  transition={{ duration: 0.3, ease: LUXURY_EASE }}
                  className="h-full"
                >
                  <CarCard
                    car={car}
                    onExpand={(source) =>
                      setExpandSource((current) => current ?? source)
                    }
                  />
                </motion.div>
              ))}
            </AnimatePresence>
          </motion.div>
        )}

        {hasMoreCars && (
          <div
            ref={loadMoreRef}
            className="mt-6 flex justify-center"
            aria-hidden="true"
          >
            <button
              type="button"
              onClick={() => setVisibleLimit((prev) => prev + BATCH_INCREMENT)}
              className="px-5 py-2.5 rounded-full bg-white border border-border-subtle text-xs font-bold text-navy-900 hover:border-gold-500 cursor-pointer"
            >
              عرض المزيد من السيارات ({visibleCars.length - displayedCars.length})
            </button>
          </div>
        )}
      </div>

      {/* Card expanded in place to full screen */}
      {expandSource && (
        <ExpandingCarOverlay
          key={expandSource.car.id}
          source={expandSource}
          onClosed={() => setExpandSource(null)}
        />
      )}
    </section>
  );
}
