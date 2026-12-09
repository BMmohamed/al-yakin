"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import {
  animate,
  AnimatePresence,
  motion,
  useReducedMotion,
} from "framer-motion";
import {
  Gauge,
  MessageCircle,
  ShieldCheck,
  Sparkles,
  Zap,
} from "lucide-react";
import {
  FadeUp,
  LUXURY_EASE,
  ParallaxSection,
} from "@/components/common/Motion";
import { TrimComparisonTable } from "@/components/home/TrimComparisonTable";
import {
  logInquiryFromSite,
  useShowroomLoadState,
  useShowroomStore,
} from "@/lib/showroomStore";
import { CarDetailSkeleton, CarsLoadError } from "@/components/common/CarsLoadState";
import {
  formatCarSpecsSummary,
  getCarInquiryWhatsAppUrl,
} from "@/lib/whatsapp";

function AnimatedPrice({
  value,
  currency,
}: {
  value: number;
  currency: string;
}) {
  const prefersReducedMotion = useReducedMotion();
  const [displayValue, setDisplayValue] = useState(value);
  const prevValueRef = useRef(value);

  useEffect(() => {
    if (prefersReducedMotion) {
      prevValueRef.current = value;
      return;
    }

    const from = prevValueRef.current;
    const controls = animate(from, value, {
      duration: 0.45,
      ease: LUXURY_EASE,
      onUpdate: (latest) => {
        setDisplayValue(Math.round(latest));
      },
      onComplete: () => {
        prevValueRef.current = value;
      },
    });

    return () => {
      controls.stop();
      prevValueRef.current = value;
    };
  }, [value, prefersReducedMotion]);

  const shownValue = prefersReducedMotion ? value : displayValue;

  return (
    <span className="font-latin text-3xl sm:text-4xl font-extrabold text-gold-400 tabular-nums">
      {shownValue.toLocaleString("en-US")}{" "}
      <span className="font-sans text-base font-bold text-white/90">
        {currency}
      </span>
    </span>
  );
}

export function FlagshipSpotlight() {
  const { cars } = useShowroomStore();
  const loadState = useShowroomLoadState();

  if (loadState.status === "loading") {
    return <CarDetailSkeleton />;
  }

  if (loadState.status === "error") {
    return (
      <div className="max-w-3xl mx-auto px-4 py-12">
        <CarsLoadError message={loadState.errorMessage} />
      </div>
    );
  }

  if (cars.length === 0) return null;

  return <FlagshipSpotlightContent />;
}

function FlagshipSpotlightContent() {
  const { cars, homepage } = useShowroomStore();
  const availableCars = cars.filter((c) => c.isVisible);
  const poolCars = availableCars.length > 0 ? availableCars : cars;

  const [pickedCarId, setPickedCarId] = useState<string | null>(null);
  const selectedCar =
    poolCars.find((c) => c.id === (pickedCarId ?? homepage.spotlightCarId)) ??
    poolCars[0];

  const [pickedTrimIdx, setPickedTrimIdx] = useState<number | null>(null);
  const selectedTrimIdx =
    pickedTrimIdx !== null && pickedTrimIdx < selectedCar.trims.length
      ? pickedTrimIdx
      : Math.max(0, selectedCar.trims.length - 1);

  const [selectedColorIdx, setSelectedColorIdx] = useState(0);
  const prefersReducedMotion = useReducedMotion();

  const handleSelectCar = (carId: string) => {
    setPickedCarId(carId);
    setPickedTrimIdx(null);
    setSelectedColorIdx(0);
  };

  const selectedTrim =
    selectedCar.trims[selectedTrimIdx] ?? selectedCar.trims[0];
  const selectedColor =
    selectedCar.colors[selectedColorIdx] ?? selectedCar.colors[0];

  const whatsappUrl = getCarInquiryWhatsAppUrl({
    brand: selectedCar.brand,
    model: selectedCar.model,
    year: selectedCar.year,
    trim: selectedTrim?.name,
    color: selectedColor?.name,
    price: selectedTrim?.price ?? selectedCar.startingPrice,
    currency: selectedCar.currency,
    hidePrice: selectedCar.hidePrice,
    specsSummary: formatCarSpecsSummary(selectedCar.specs),
    phone: homepage.whatsappNumber,
  });

  return (
    <section
      id="compare"
      aria-labelledby="spotlight-heading"
      className="relative bg-navy-900 text-white py-16 lg:py-24 overflow-hidden"
    >
      {/* Subtle Top & Bottom Gold Hairlines */}
      <div
        aria-hidden="true"
        className="absolute top-0 inset-x-0 h-px bg-gradient-to-r from-transparent via-gold-500/60 to-transparent"
      />
      <div
        aria-hidden="true"
        className="absolute bottom-0 inset-x-0 h-px bg-gradient-to-r from-transparent via-gold-500/40 to-transparent"
      />

      {/* Ambient Studio Glow */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-24 left-1/4 w-[500px] h-[500px] rounded-full bg-gold-500/10 blur-[140px]"
      />

      <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-12">
        {/* Top Section Header + Interactive Model Selector Pills */}
        <FadeUp className="space-y-5">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
            <div>
              <div className="flex items-center gap-2.5 mb-2">
                <span className="w-8 h-0.5 bg-gold-500 rounded-full" />
                <span className="text-xs sm:text-sm font-bold text-gold-400">
                  مقارنة الفئات والمواصفات التفصيلية
                </span>
              </div>
              <h2
                id="spotlight-heading"
                className="text-2xl sm:text-3xl lg:text-4xl font-extrabold text-white leading-tight"
              >
                قارن الفئات جنباً إلى جنب واختر الأنسب لك
              </h2>
            </div>

            <p className="text-sm text-white/75 max-w-md">
              اختر السيارة لعرض مقارنة كاملة بين فئات (ستاندر، نص فل، فل كامل)
              مع توضيح الفروقات والأسعار مباشرة.
            </p>
          </div>

          {/* Model Switcher Pills */}
          <div
            className="flex items-center gap-2 flex-wrap"
            role="tablist"
            aria-label="اختر السيارة لمقارنة الفئات"
          >
            {poolCars.map((car) => {
              const isSelected = car.id === selectedCar.id;
              return (
                <button
                  key={car.id}
                  type="button"
                  role="tab"
                  aria-selected={isSelected}
                  onClick={() => handleSelectCar(car.id)}
                  className={`px-3.5 py-2 rounded-full text-xs font-bold transition-all duration-200 cursor-pointer ${
                    isSelected
                      ? "bg-gold-500 text-navy-900 shadow-sm"
                      : "bg-navy-800/80 text-white/80 border border-gold-500/25 hover:border-gold-400 hover:text-white"
                  }`}
                >
                  {car.brand} {car.model}
                </button>
              );
            })}
          </div>
        </FadeUp>

        {/* Split-Screen Vehicle Overview & Color Switcher */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
          {/* Right in RTL: Selected Car Details & Active Trim Summary */}
          <FadeUp className="lg:col-span-6 flex flex-col gap-5">
            <div>
              <p className="font-latin text-xs sm:text-sm font-bold text-gold-400/90 tracking-wider uppercase mb-1">
                {selectedCar.brandEn} {selectedCar.model} {selectedCar.year}
              </p>
              <h3 className="text-2xl sm:text-3xl font-extrabold text-white">
                {selectedCar.modelAr}
              </h3>
            </div>

            {/* Active Trim Highlight + Animated Price */}
            <div className="rounded-2xl bg-navy-800/75 border border-gold-500/30 p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <span className="text-xs font-semibold text-white/70 block mb-1">
                  الفئة المحددة للمقارنة:{" "}
                  <strong className="text-gold-400">{selectedTrim?.name}</strong>
                </span>
                {selectedCar.hidePrice ? (
                  <a
                    href={whatsappUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={() =>
                      logInquiryFromSite({
                        carName: selectedCar.modelAr,
                        carId: selectedCar.id,
                        colorAndTrim: `${selectedColor?.name ?? ""} — ${selectedTrim?.name ?? ""}`,
                        currency: selectedCar.currency,
                        source: "قسم مقارنة الفئات (طلب سعر)",
                      })
                    }
                    className="inline-flex items-center gap-1.5 mt-1 px-3.5 py-1.5 rounded-full bg-gold-500/15 border border-gold-500/45 text-gold-400 hover:bg-gold-500 hover:text-navy-900 text-sm font-extrabold transition-colors"
                  >
                    <MessageCircle className="w-4 h-4 shrink-0" />
                    <span>تواصل لطلب السعر</span>
                  </a>
                ) : (
                  <AnimatedPrice
                    value={selectedTrim?.price ?? selectedCar.startingPrice}
                    currency={selectedCar.currency}
                  />
                )}
              </div>

              <a
                href={whatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() =>
                  logInquiryFromSite({
                    carName: selectedCar.modelAr,
                    carId: selectedCar.id,
                    colorAndTrim: `${selectedColor?.name ?? ""} — ${selectedTrim?.name ?? ""}`,
                    price: selectedCar.hidePrice
                      ? undefined
                      : selectedTrim?.price ?? selectedCar.startingPrice,
                    currency: selectedCar.currency,
                    source: "قسم مقارنة الفئات",
                  })
                }
                className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-gold-500 text-navy-900 hover:bg-gold-400 font-bold text-xs sm:text-sm transition-colors shrink-0"
              >
                <MessageCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>
                  {selectedCar.hidePrice
                    ? `اطلب سعر (${selectedTrim?.name})`
                    : `احجز فئة (${selectedTrim?.name})`}
                </span>
              </a>
            </div>

            {/* Interactive Exterior Color Switcher */}
            <div className="flex flex-wrap items-center gap-3 py-1">
              <span className="text-sm font-semibold text-white/80">
                الألوان المتوفرة:
              </span>
              <div
                className="flex items-center gap-3"
                role="group"
                aria-label={`ألوان ${selectedCar.modelAr}`}
              >
                {selectedCar.colors.map((color, idx) => {
                  const isActive = idx === selectedColorIdx;
                  return (
                    <button
                      key={color.name}
                      type="button"
                      onClick={() => setSelectedColorIdx(idx)}
                      aria-label={color.name}
                      aria-pressed={isActive}
                      style={{ backgroundColor: color.hex }}
                      className={`w-6 h-6 rounded-full border border-white/30 transition-transform duration-200 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold-400 ${
                        isActive
                          ? "ring-2 ring-gold-400 ring-offset-2 ring-offset-navy-900 scale-110"
                          : "hover:scale-110 opacity-85 hover:opacity-100"
                      }`}
                    />
                  );
                })}
              </div>
              <span className="text-xs sm:text-sm font-bold text-gold-400">
                {selectedColor?.name}
              </span>
            </div>

            {/* Key Specs Cards */}
            <div className="grid grid-cols-3 gap-3">
              <div className="bg-navy-800/75 rounded-xl p-3.5 border border-gold-500/20">
                <div className="flex items-center gap-1.5 text-xs text-white/70 mb-1">
                  <Gauge
                    className="w-3.5 h-3.5 text-gold-400"
                    aria-hidden="true"
                  />
                  <span>المحرك</span>
                </div>
                <span className="font-latin text-xs sm:text-sm font-bold text-white tabular-nums block">
                  {selectedCar.specs.engine}
                </span>
              </div>

              <div className="bg-navy-800/75 rounded-xl p-3.5 border border-gold-500/20">
                <div className="flex items-center gap-1.5 text-xs text-white/70 mb-1">
                  <Zap
                    className="w-3.5 h-3.5 text-gold-400"
                    aria-hidden="true"
                  />
                  <span>القوة</span>
                </div>
                <span className="text-xs sm:text-sm font-bold text-white block">
                  {selectedCar.specs.horsepower}
                </span>
              </div>

              <div className="bg-navy-800/75 rounded-xl p-3.5 border border-gold-500/20">
                <div className="flex items-center gap-1.5 text-xs text-white/70 mb-1">
                  <ShieldCheck
                    className="w-3.5 h-3.5 text-gold-400"
                    aria-hidden="true"
                  />
                  <span>الحالة</span>
                </div>
                <span className="text-xs sm:text-sm font-bold text-gold-400 block">
                  جديد كلياً (
                  <span className="font-latin tabular-nums">
                    {selectedCar.year}
                  </span>
                  )
                </span>
              </div>
            </div>
          </FadeUp>

          {/* Left in RTL: Parallax Visual Showcase */}
          <div className="lg:col-span-6">
            <ParallaxSection offset={16}>
              <div className="relative rounded-2xl overflow-hidden border border-gold-500/40 bg-navy-800/60 p-3 shadow-[0_28px_70px_-18px_rgba(0,0,0,0.65)]">
                <div className="relative aspect-[16/10] w-full rounded-xl overflow-hidden bg-navy-900">
                  <AnimatePresence mode="wait">
                    <motion.div
                      key={`${selectedCar.id}-${selectedColor?.image}`}
                      initial={
                        prefersReducedMotion
                          ? undefined
                          : { opacity: 0.45, scale: 0.985 }
                      }
                      animate={
                        prefersReducedMotion
                          ? undefined
                          : { opacity: 1, scale: 1 }
                      }
                      exit={
                        prefersReducedMotion
                          ? undefined
                          : { opacity: 0.45, scale: 0.985 }
                      }
                      transition={{ duration: 0.35, ease: LUXURY_EASE }}
                      className="relative w-full h-full"
                    >
                      <Image
                        src={
                          selectedColor?.image ??
                          "/images/cars/jetour-t2.jpg"
                        }
                        alt={`${selectedCar.modelAr} - ${selectedColor?.name ?? ""}`}
                        fill
                        sizes="(max-width: 1024px) 100vw, 50vw"
                        unoptimized={/^(data:|https?:)/i.test(
                          selectedColor?.image ?? ""
                        )}
                        className="object-cover"
                      />
                    </motion.div>
                  </AnimatePresence>

                  <div className="absolute top-3.5 right-3.5 inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-navy-900/90 backdrop-blur-sm border border-gold-500/45 text-xs font-bold text-gold-400">
                    <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>{selectedTrim?.name}</span>
                  </div>

                  <div className="absolute bottom-3.5 left-3.5 inline-flex items-center gap-2 px-3.5 py-1.5 rounded-lg bg-navy-900/90 backdrop-blur-sm border border-gold-500/40 text-xs font-bold text-gold-400">
                    <span
                      className="w-2.5 h-2.5 rounded-full border border-white/50"
                      style={{ backgroundColor: selectedColor?.hex }}
                      aria-hidden="true"
                    />
                    <span>متوفر للتسليم الفوري</span>
                  </div>
                </div>
              </div>
            </ParallaxSection>
          </div>
        </div>

        {/* Side-by-Side Trim Comparison Table */}
        <FadeUp delay={0.08}>
          <TrimComparisonTable
            car={selectedCar}
            selectedColorName={selectedColor?.name}
            activeTrimIdx={selectedTrimIdx}
            onSelectTrim={setPickedTrimIdx}
            variant="dark"
          />
        </FadeUp>
      </div>
    </section>
  );
}
