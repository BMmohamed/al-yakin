"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import {
  Cog,
  Compass,
  ExternalLink,
  Fuel,
  ShieldCheck,
  Sparkles,
  X,
} from "lucide-react";
import { EngineIcon, HorseIcon } from "@/components/common/CarSpecIcons";
import { LUXURY_EASE } from "@/components/common/Motion";
import { SmoothGalleryStage } from "@/components/common/SmoothGalleryStage";
import { TrimComparisonTable } from "@/components/home/TrimComparisonTable";
import { getCarGalleryImages } from "@/lib/carGallery";
import { TRIM_COMPARISON_ENABLED } from "@/lib/features";
import { getCarCategoryLabel, type Car } from "@/types/car";

interface CarDetailsModalProps {
  car: Car | null;
  initialTrimIdx?: number;
  initialColorIdx?: number;
  onClose: () => void;
}

interface CarDetailsModalContentProps {
  car: Car;
  initialTrimIdx: number;
  initialColorIdx: number;
  onClose: () => void;
}

export function CarDetailsModal({
  car,
  initialTrimIdx = 0,
  initialColorIdx = 0,
  onClose,
}: CarDetailsModalProps) {
  return (
    <AnimatePresence>
      {car && (
        <CarDetailsModalContent
          key={`${car.id}-${initialTrimIdx}-${initialColorIdx}`}
          car={car}
          initialTrimIdx={initialTrimIdx}
          initialColorIdx={initialColorIdx}
          onClose={onClose}
        />
      )}
    </AnimatePresence>
  );
}

function CarDetailsModalContent({
  car,
  initialTrimIdx,
  initialColorIdx,
  onClose,
}: CarDetailsModalContentProps) {
  const [selectedTrimIdx, setSelectedTrimIdx] = useState(initialTrimIdx);
  const [selectedColorIdx, setSelectedColorIdx] = useState(initialColorIdx);
  const [activeGalleryIdx, setActiveGalleryIdx] = useState<number | null>(null);
  const [slideDirection, setSlideDirection] = useState(1);
  const prefersReducedMotion = useReducedMotion();

  useEffect(() => {
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        onClose();
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [onClose]);

  const selectedColor = car.colors[selectedColorIdx] ?? car.colors[0];
  const gallery = getCarGalleryImages(car, selectedColor?.name);
  const displayImage =
    (activeGalleryIdx !== null ? gallery[activeGalleryIdx]?.url : null) ??
    selectedColor?.image ??
    car.colors[0]?.image ??
    "/images/cars/jetour-t2.jpg";
  const displayCaption =
    activeGalleryIdx !== null
      ? gallery[activeGalleryIdx]?.label
      : `خارجية — ${selectedColor?.name ?? ""}`;
  const resolvedModalIdx =
    activeGalleryIdx !== null
      ? activeGalleryIdx
      : Math.max(
          0,
          gallery.findIndex((item) => item.url === displayImage)
        );
  const stepModalImage = (delta: number) => {
    if (gallery.length <= 1) return;
    setSlideDirection(delta >= 0 ? 1 : -1);
    setActiveGalleryIdx(
      (resolvedModalIdx + delta + gallery.length) % gallery.length
    );
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="car-modal-title"
    >
          {/* Backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.25 }}
            onClick={onClose}
            className="fixed inset-0 bg-navy-900/70 backdrop-blur-sm"
            aria-hidden="true"
          />

          {/* Modal Dialog */}
          <motion.div
            initial={
              prefersReducedMotion
                ? undefined
                : { opacity: 0, scale: 0.96, y: 18 }
            }
            animate={
              prefersReducedMotion
                ? undefined
                : { opacity: 1, scale: 1, y: 0 }
            }
            exit={
              prefersReducedMotion
                ? undefined
                : { opacity: 0, scale: 0.96, y: 18 }
            }
            transition={{ duration: 0.3, ease: LUXURY_EASE }}
            className="relative z-10 w-full max-w-4xl max-h-[90vh] overflow-y-auto rounded-2xl bg-white border border-border-subtle shadow-[0_32px_80px_-20px_rgba(11,30,62,0.5)]"
          >
            {/* Sticky Modal Top Bar */}
            <div className="sticky top-0 z-20 bg-white/95 backdrop-blur-md border-b border-border-subtle px-5 sm:px-7 py-4 flex items-center justify-between gap-4">
              <div>
                <p className="font-latin text-xs font-bold text-gold-600 uppercase tracking-wider">
                  {car.brandEn} {car.model} • {car.year}
                </p>
                <h3
                  id="car-modal-title"
                  className="text-lg sm:text-xl font-extrabold text-navy-900"
                >
                  {car.modelAr}
                </h3>
              </div>

              <button
                type="button"
                onClick={onClose}
                aria-label="إغلاق نافذة التفاصيل"
                className="inline-flex items-center justify-center w-10 h-10 rounded-xl border border-border-subtle bg-surface text-navy-900 hover:border-gold-500 hover:bg-white transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" aria-hidden="true" />
              </button>
            </div>

            <div className="p-5 sm:p-7 space-y-6">
              {/* Top Photo + Core Summary Grid */}
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
                {/* Car Photo */}
                <div className="lg:col-span-6 space-y-3">
                  <SmoothGalleryStage
                    imageKey={`${resolvedModalIdx}-${displayImage}`}
                    src={displayImage}
                    alt={`${car.modelAr} - ${displayCaption ?? ""}`}
                    direction={slideDirection}
                    sizes="(max-width: 1024px) 100vw, 45vw"
                    canNavigate={gallery.length > 1}
                    showArrowsAlways
                    arrowSize="sm"
                    onPrev={() => stepModalImage(-1)}
                    onNext={() => stepModalImage(1)}
                    containerClassName="aspect-[16/10] w-full rounded-xl bg-navy-900 border border-border-subtle"
                  >
                    <span className="pointer-events-none absolute top-3 right-3 z-10 px-3 py-1 rounded-full bg-gold-100 text-navy-900 border border-gold-500/50 text-xs font-bold">
                      جديد كلياً - زيرو
                    </span>
                    {car.badge?.trim() && (
                      <span className="pointer-events-none absolute top-3 left-3 z-10 px-2.5 py-1 rounded-md bg-navy-900/85 text-gold-400 text-xs font-bold border border-gold-500/35">
                        {car.badge}
                      </span>
                    )}
                    {displayCaption && (
                      <span className="pointer-events-none absolute bottom-3 right-3 z-10 px-3 py-1 rounded-full bg-navy-900/85 text-white text-[11px] font-semibold border border-gold-500/35">
                        {displayCaption}
                      </span>
                    )}
                  </SmoothGalleryStage>

                  {/* Single-Row Gallery Slider */}
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between text-[11px] text-[#44474E] font-bold">
                      <span>معرض الصور ({gallery.length})</span>
                      <Link
                        href={`/cars/${car.slug}`}
                        onClick={onClose}
                        className="inline-flex items-center gap-1 text-gold-600 hover:text-navy-900 transition-colors"
                      >
                        <span>صفحة السيارة الكاملة</span>
                        <ExternalLink className="w-3 h-3" />
                      </Link>
                    </div>
                    <div className="flex items-center gap-2 overflow-x-auto pb-1 snap-x">
                      {gallery.map((item, idx) => {
                        const isSelected =
                          activeGalleryIdx === idx ||
                          (activeGalleryIdx === null &&
                            item.url === displayImage);
                        return (
                          <button
                            key={`${item.url}-${idx}`}
                            type="button"
                            onClick={() => setActiveGalleryIdx(idx)}
                            title={item.label}
                            className={`relative w-20 shrink-0 snap-start aspect-[16/10] rounded-lg overflow-hidden border-2 cursor-pointer transition-all ${
                              isSelected
                                ? "border-gold-500 ring-2 ring-gold-500/25"
                                : "border-border-subtle opacity-75 hover:opacity-100"
                            }`}
                          >
                            <Image
                              src={item.url}
                              alt={item.label}
                              fill
                              sizes="90px"
                              unoptimized={/^(data:|https?:)/i.test(item.url)}
                              className="object-cover"
                            />
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Color Switcher Inside Modal */}
                  <div className="flex items-center justify-between px-4 py-3 rounded-xl bg-surface border border-border-subtle">
                    <div className="text-xs">
                      <span className="text-[#44474E] block">اللون المختار</span>
                      <span className="font-bold text-navy-900 text-sm">
                        {selectedColor?.name}
                      </span>
                    </div>
                    <div className="flex items-center gap-2.5">
                      {car.colors.map((color, idx) => {
                        const isActive = idx === selectedColorIdx;
                        return (
                          <button
                            key={color.name}
                            type="button"
                            onClick={() => {
                              setSelectedColorIdx(idx);
                              setActiveGalleryIdx(null);
                            }}
                            aria-label={color.name}
                            aria-pressed={isActive}
                            style={{ backgroundColor: color.hex }}
                            className={`w-6 h-6 rounded-full border border-navy-900/20 cursor-pointer transition-transform ${
                              isActive
                                ? "ring-2 ring-gold-500 ring-offset-2 scale-110"
                                : "hover:scale-110 opacity-85"
                            }`}
                          />
                        );
                      })}
                    </div>
                  </div>
                </div>

                {/* Specs Matrix */}
                <div className="lg:col-span-6 space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-border-subtle">
                    {car.warranty?.trim() ? (
                      <span className="inline-flex items-center gap-1.5 text-xs font-bold text-navy-900 bg-gold-100/80 px-3 py-1.5 rounded-full border border-gold-500/40">
                        <ShieldCheck
                          className="w-4 h-4 text-gold-600"
                          aria-hidden="true"
                        />
                        {car.warranty}
                      </span>
                    ) : (
                      <span className="text-xs font-bold text-[#44474E]">
                        فحص شامل قبل التسليم
                      </span>
                    )}
                    <span className="text-xs font-bold text-[#44474E]">
                      {getCarCategoryLabel(car.category)}
                    </span>
                  </div>

                  <h4 className="text-sm font-bold text-navy-900">
                    المواصفات الميكانيكية والفنية
                  </h4>

                  <div className="grid grid-cols-2 gap-3">
                    <div className="p-3 rounded-xl bg-surface border border-border-subtle">
                      <div className="flex items-center gap-1.5 text-[11px] text-[#44474E] mb-1">
                        <EngineIcon className="w-4 h-4 text-gold-600" />
                        <span>المحرك</span>
                      </div>
                      <p className="font-latin text-xs sm:text-sm font-bold text-navy-900">
                        {car.specs.engine}
                      </p>
                    </div>

                    <div className="p-3 rounded-xl bg-surface border border-border-subtle">
                      <div className="flex items-center gap-1.5 text-[11px] text-[#44474E] mb-1">
                        <HorseIcon className="w-4 h-4 text-gold-600" />
                        <span>القوة الحصانية</span>
                      </div>
                      <p className="text-xs sm:text-sm font-bold text-navy-900">
                        {car.specs.horsepower}
                      </p>
                    </div>

                    <div className="p-3 rounded-xl bg-surface border border-border-subtle">
                      <div className="flex items-center gap-1.5 text-[11px] text-[#44474E] mb-1">
                        <Cog className="w-3.5 h-3.5 text-gold-600" />
                        <span>ناقل الحركة</span>
                      </div>
                      <p className="text-xs sm:text-sm font-bold text-navy-900">
                        {car.specs.transmission}
                      </p>
                    </div>

                    <div className="p-3 rounded-xl bg-surface border border-border-subtle">
                      <div className="flex items-center gap-1.5 text-[11px] text-[#44474E] mb-1">
                        <Fuel className="w-3.5 h-3.5 text-gold-600" />
                        <span>نوع الوقود</span>
                      </div>
                      <p className="text-xs sm:text-sm font-bold text-navy-900">
                        {car.specs.fuel}
                      </p>
                    </div>

                    <div className="col-span-2 p-3 rounded-xl bg-surface border border-border-subtle flex items-center justify-between">
                      <div className="flex items-center gap-1.5 text-xs text-[#44474E]">
                        <Compass className="w-4 h-4 text-gold-600" />
                        <span>نظام الدفع</span>
                      </div>
                      <p className="text-sm font-bold text-navy-900">
                        {car.specs.driveType}
                      </p>
                    </div>
                  </div>
                </div>
              </div>

              {/* Side-by-Side Trims & Pricing Comparison Table */}
              {TRIM_COMPARISON_ENABLED && car.trims.length > 1 && (
                <div className="space-y-3 pt-2 border-t border-border-subtle">
                  <div className="flex items-center gap-2">
                    <Sparkles
                      className="w-4 h-4 text-gold-600"
                      aria-hidden="true"
                    />
                    <h4 className="text-base font-extrabold text-navy-900">
                      مقارنة الفئات جنباً إلى جنب
                    </h4>
                  </div>

                  <TrimComparisonTable
                    car={car}
                    selectedColorName={selectedColor?.name}
                    activeTrimIdx={selectedTrimIdx}
                    onSelectTrim={setSelectedTrimIdx}
                    variant="light"
                  />
                </div>
              )}
            </div>
          </motion.div>
        </div>
  );
}
