"use client";

import { useEffect, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import {
  FadeUp,
  LUXURY_EASE,
} from "@/components/common/Motion";
import { CarCard } from "@/components/home/CarCard";
import { CarDetailsModal } from "@/components/home/CarDetailsModal";
import { mockCars } from "@/data/mockCars";
import type { Car } from "@/types/car";

const BRAND_TABS = [
  "الكل",
  "جيتور",
  "جيلي",
  "شانجان",
  "شيري",
  "إم جي",
  "كايي",
  "بي واي دي",
  "هافال",
] as const;

export function FeaturedCarsSection() {
  const [selectedBrand, setSelectedBrand] = useState<string>("الكل");
  const [modalState, setModalState] = useState<{
    car: Car | null;
    trimIdx: number;
    colorIdx: number;
  }>({
    car: null,
    trimIdx: 0,
    colorIdx: 0,
  });

  const prefersReducedMotion = useReducedMotion();

  // Listen for brand clicks coming from BrandStrip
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

  const orderedCars = [...mockCars].sort(
    (a, b) => Number(b.isFeatured) - Number(a.isFeatured)
  );

  const visibleCars =
    selectedBrand === "الكل"
      ? orderedCars
      : orderedCars.filter((car) => car.brand === selectedBrand);

  return (
    <section
      id="new-arrivals"
      aria-labelledby="featured-cars-heading"
      className="py-16 lg:py-20 bg-surface"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Section Header with Gold Accent Line */}
        <FadeUp className="flex flex-col md:flex-row md:items-end justify-between gap-5 mb-8">
          <div className="space-y-2.5">
            <div className="flex items-center gap-3">
              <span className="w-10 h-0.5 bg-gold-500 rounded-full" />
              <span className="text-sm font-bold text-gold-600">
                أحدث الوصول للمعرض
              </span>
            </div>
            <h2
              id="featured-cars-heading"
              className="text-2xl sm:text-3xl lg:text-4xl font-extrabold text-navy-900"
            >
              سيارات أصفار <span className="font-latin tabular-nums">2026</span>{" "}
              جاهزة للتسليم
            </h2>
          </div>

          <p className="text-sm sm:text-base text-[#44474E] max-w-md leading-relaxed">
            سيارة من كل ماركة صينية رائدة في السوق السوري بكامل فئاتها ومواصفاتها
            وأسعارها — جديدة كلياً بعداد أصفار وضمان معتمد.
          </p>
        </FadeUp>

        {/* Interactive Brand Filter Pills */}
        <FadeUp delay={0.05} className="mb-8">
          <div
            className="flex items-center gap-2 flex-wrap"
            role="tablist"
            aria-label="تصفية السيارات حسب الماركة"
          >
            {BRAND_TABS.map((brand) => {
              const isActive = selectedBrand === brand;
              const count =
                brand === "الكل"
                  ? orderedCars.length
                  : orderedCars.filter((c) => c.brand === brand).length;
              return (
                <button
                  key={brand}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  onClick={() => setSelectedBrand(brand)}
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

        {/* 3-Column Responsive Grid */}
        <motion.div
          layout={!prefersReducedMotion}
          className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 lg:gap-8 items-stretch"
        >
          <AnimatePresence mode="popLayout">
            {visibleCars.map((car) => (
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
                  onOpenDetails={(selectedCar, trimIdx, colorIdx) =>
                    setModalState({
                      car: selectedCar,
                      trimIdx,
                      colorIdx,
                    })
                  }
                />
              </motion.div>
            ))}
          </AnimatePresence>
        </motion.div>
      </div>

      {/* Full Specifications & Trims Modal */}
      <CarDetailsModal
        car={modalState.car}
        initialTrimIdx={modalState.trimIdx}
        initialColorIdx={modalState.colorIdx}
        onClose={() =>
          setModalState({
            car: null,
            trimIdx: 0,
            colorIdx: 0,
          })
        }
      />
    </section>
  );
}
