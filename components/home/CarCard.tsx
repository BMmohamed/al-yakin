"use client";

import { useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import {
  ChevronLeft,
  ChevronRight,
  Cog,
  Fuel,
  Info,
  MessageCircle,
  ShieldCheck,
} from "lucide-react";
import { EngineIcon, HorseIcon } from "@/components/common/CarSpecIcons";
import { LUXURY_EASE } from "@/components/common/Motion";
import { getCarGalleryImages } from "@/lib/carGallery";
import { logInquiryFromSite, useShowroomStore } from "@/lib/showroomStore";
import {
  formatCarSpecsSummary,
  getCarInquiryWhatsAppUrl,
} from "@/lib/whatsapp";
import { CAR_CATEGORY_LABELS, type Car } from "@/types/car";

interface CarCardProps {
  car: Car;
  onOpenDetails?: (
    car: Car,
    initialTrimIdx: number,
    initialColorIdx: number
  ) => void;
}

export function CarCard({ car, onOpenDetails }: CarCardProps) {
  const [selectedColorIdx, setSelectedColorIdx] = useState(0);
  const [selectedTrimIdx, setSelectedTrimIdx] = useState(0);
  const [activePhotoIdx, setActivePhotoIdx] = useState<number | null>(null);
  const touchStartXRef = useRef<number | null>(null);
  const didSwipeRef = useRef(false);
  const prefersReducedMotion = useReducedMotion();
  const { homepage } = useShowroomStore();

  const gallery = getCarGalleryImages(car);
  const selectedColor = car.colors[selectedColorIdx] ?? car.colors[0];
  const selectedTrim = car.trims[selectedTrimIdx] ?? car.trims[0];
  const displayPrice = selectedTrim?.price ?? car.startingPrice;

  const fallbackImage =
    selectedColor?.image ??
    gallery[0]?.url ??
    "/images/cars/jetour-t2.jpg";
  const resolvedIdx =
    activePhotoIdx !== null
      ? ((activePhotoIdx % Math.max(1, gallery.length)) +
          Math.max(1, gallery.length)) %
        Math.max(1, gallery.length)
      : Math.max(
          0,
          gallery.findIndex((item) => item.url === fallbackImage)
        );
  const displayImage =
    activePhotoIdx !== null
      ? gallery[resolvedIdx]?.url ?? fallbackImage
      : fallbackImage;

  const stepPhoto = (delta: number) => {
    if (gallery.length <= 1) return;
    setActivePhotoIdx((prev) => {
      const base = prev !== null ? prev : resolvedIdx;
      return (base + delta + gallery.length) % gallery.length;
    });
  };

  const whatsappUrl = getCarInquiryWhatsAppUrl({
    brand: car.brand,
    model: car.model,
    year: car.year,
    trim: selectedTrim?.name,
    color: selectedColor?.name,
    price: displayPrice,
    currency: car.currency,
    hidePrice: car.hidePrice,
    specsSummary: formatCarSpecsSummary(car.specs),
    phone: homepage.whatsappNumber,
  });

  return (
    <article className="group h-full bg-surface-card rounded-xl sm:rounded-2xl border border-border-subtle shadow-[0_12px_36px_-10px_rgba(11,30,62,0.08)] hover:border-gold-500 hover:shadow-[0_22px_50px_-14px_rgba(184,155,103,0.28)] transition-all duration-300 flex flex-col justify-between overflow-hidden">
      <div>
        {/* Prominent Brand Header & Year / Warranty Row */}
        <div className="px-2.5 sm:px-5 pt-2.5 sm:pt-4 pb-1.5 sm:pb-3 flex items-center justify-between gap-1.5 sm:gap-2">
          <span className="inline-flex items-center gap-1.5 px-2.5 sm:px-3.5 py-1 sm:py-1.5 rounded-full bg-navy-900 text-gold-400 border border-gold-500/50 text-xs sm:text-sm font-extrabold tracking-wide shadow-xs whitespace-nowrap">
            <span>{car.brand}</span>
            <span className="hidden sm:inline font-latin text-[11px] font-bold text-white/80 uppercase">
              • {car.brandEn}
            </span>
          </span>

          {car.warranty?.trim() ? (
            <span className="hidden sm:inline-flex items-center gap-1 text-xs font-semibold text-[#44474E]">
              <ShieldCheck
                className="w-4 h-4 text-gold-500 shrink-0"
                aria-hidden="true"
              />
              <span className="truncate max-w-[165px]">{car.warranty}</span>
            </span>
          ) : null}
          <span
            className={`font-latin text-[11px] sm:text-xs font-bold text-[#44474E] tabular-nums ${
              car.warranty?.trim() ? "sm:hidden" : ""
            }`}
          >
            {car.year}
          </span>
        </div>

        {/* Real Vehicle Photo Showcase (Swipeable + Clicks to Car Details Page) */}
        <div className="px-2.5 sm:px-5 pb-2 sm:pb-3">
          <div
            className="relative h-28 sm:h-52 w-full rounded-lg sm:rounded-xl overflow-hidden bg-navy-900 border border-border-subtle/50 touch-pan-y"
            onTouchStart={(e) => {
              touchStartXRef.current = e.touches[0]?.clientX ?? null;
              didSwipeRef.current = false;
            }}
            onTouchEnd={(e) => {
              if (touchStartXRef.current === null || gallery.length <= 1) return;
              const endX = e.changedTouches[0]?.clientX ?? touchStartXRef.current;
              const diff = endX - touchStartXRef.current;
              touchStartXRef.current = null;
              if (Math.abs(diff) > 30) {
                didSwipeRef.current = true;
                stepPhoto(diff > 0 ? -1 : 1);
              }
            }}
          >
            <Link
              href={`/cars/${car.slug}`}
              onClick={(e) => {
                if (didSwipeRef.current) {
                  e.preventDefault();
                  didSwipeRef.current = false;
                }
              }}
              aria-label={`عرض تفاصيل ${car.modelAr}`}
              className="block w-full h-full"
            >
              <AnimatePresence mode="wait">
                <motion.div
                  key={displayImage}
                  initial={prefersReducedMotion ? undefined : { opacity: 0.72 }}
                  animate={prefersReducedMotion ? undefined : { opacity: 1 }}
                  exit={prefersReducedMotion ? undefined : { opacity: 0.72 }}
                  transition={{ duration: 0.22, ease: LUXURY_EASE }}
                  className="relative w-full h-full"
                >
                  <Image
                    src={displayImage}
                    alt={`${car.modelAr} - ${selectedColor?.name ?? ""}`}
                    fill
                    sizes="(max-width: 768px) 50vw, 33vw"
                    unoptimized={/^(data:|https?:)/i.test(displayImage)}
                    className="object-cover transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-105"
                  />
                </motion.div>
              </AnimatePresence>
            </Link>

            {/* Subtle dark bottom gradient for badge/dots contrast */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-0 bottom-0 h-12 bg-gradient-to-t from-navy-900/70 to-transparent"
            />

            {gallery.length > 1 && (
              <>
                <button
                  type="button"
                  onClick={(e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    stepPhoto(-1);
                  }}
                  aria-label="الصورة السابقة"
                  className="hidden sm:flex absolute right-2 top-1/2 -translate-y-1/2 w-7 h-7 rounded-full bg-navy-900/75 text-white hover:bg-gold-500 hover:text-navy-900 items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity cursor-pointer"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={(e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    stepPhoto(1);
                  }}
                  aria-label="الصورة التالية"
                  className="hidden sm:flex absolute left-2 top-1/2 -translate-y-1/2 w-7 h-7 rounded-full bg-navy-900/75 text-white hover:bg-gold-500 hover:text-navy-900 items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity cursor-pointer"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>

                <div className="pointer-events-none absolute bottom-1.5 inset-x-0 flex items-center justify-center gap-1">
                  {gallery.slice(0, 6).map((_, idx) => (
                    <span
                      key={idx}
                      className={`h-1 rounded-full transition-all ${
                        idx === resolvedIdx
                          ? "w-3.5 bg-gold-400"
                          : "w-1 bg-white/60"
                      }`}
                    />
                  ))}
                </div>
              </>
            )}

            {car.badge?.trim() && (
              <span className="pointer-events-none absolute top-1.5 left-1.5 sm:top-2.5 sm:left-2.5 px-1.5 sm:px-2.5 py-0.5 rounded-md bg-navy-900/85 backdrop-blur-sm text-[9px] sm:text-[11px] font-bold text-gold-400 border border-gold-500/35">
                {car.badge}
              </span>
            )}
          </div>
        </div>

        {/* Model Info, Specs Strip & Interactive Trims + Colors */}
        <div className="px-2.5 sm:px-5 flex flex-col gap-1.5 sm:gap-2.5">
          <header className="flex items-center justify-between gap-2">
            <h3 className="text-sm sm:text-lg font-extrabold text-navy-900 leading-snug truncate">
              <Link
                href={`/cars/${car.slug}`}
                className="hover:text-gold-600 transition-colors"
              >
                {car.modelAr}
              </Link>
            </h3>
            <span className="hidden sm:inline text-[11px] font-semibold text-[#44474E] shrink-0">
              {CAR_CATEGORY_LABELS[car.category]}
            </span>
          </header>

          {/* Compact Technical Specs Strip */}
          <div className="grid grid-cols-2 gap-1.5 sm:gap-2 p-1.5 sm:p-2.5 rounded-lg sm:rounded-xl bg-surface border border-border-subtle/80 text-[10px] sm:text-[11px]">
            <div className="flex items-center gap-1.5 text-navy-900 min-w-0">
              <EngineIcon
                className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-gold-600 shrink-0"
                aria-hidden="true"
              />
              <span className="font-latin font-semibold truncate">
                {car.specs.engine}
              </span>
            </div>
            <div className="flex items-center gap-1.5 text-navy-900 min-w-0">
              <HorseIcon
                className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-gold-600 shrink-0"
                aria-hidden="true"
              />
              <span className="font-semibold truncate">
                {car.specs.horsepower}
              </span>
            </div>
            <div className="hidden sm:flex items-center gap-1.5 text-[#44474E] min-w-0">
              <Cog
                className="w-3.5 h-3.5 text-gold-600 shrink-0"
                aria-hidden="true"
              />
              <span className="truncate">{car.specs.transmission}</span>
            </div>
            <div className="hidden sm:flex items-center gap-1.5 text-[#44474E] min-w-0">
              <Fuel
                className="w-3.5 h-3.5 text-gold-600 shrink-0"
                aria-hidden="true"
              />
              <span className="truncate">{car.specs.fuel}</span>
            </div>
          </div>

          {/* Interactive Trim Selector Pills */}
          <div className="flex items-center justify-between gap-1.5 sm:gap-2">
            <span className="hidden sm:inline text-xs font-semibold text-[#44474E] shrink-0">
              الفئة:
            </span>
            <div
              className="flex items-center gap-1 sm:gap-1.5 flex-wrap sm:justify-end w-full sm:w-auto"
              role="group"
              aria-label={`فئات ${car.modelAr}`}
            >
              {car.trims.map((trim, idx) => {
                const isSelected = idx === selectedTrimIdx;
                return (
                  <button
                    key={trim.name}
                    type="button"
                    onClick={() => setSelectedTrimIdx(idx)}
                    aria-pressed={isSelected}
                    className={`px-1.5 sm:px-2.5 py-0.5 sm:py-1 rounded-md text-[10px] sm:text-[11px] font-bold transition-colors cursor-pointer ${
                      isSelected
                        ? "bg-navy-900 text-gold-400 border border-gold-500/60"
                        : "bg-surface text-[#44474E] border border-border-subtle hover:border-gold-500/60"
                    }`}
                  >
                    {trim.name}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Exterior Color Swatches */}
          {car.colors.length > 0 && (
            <div className="py-1.5 sm:py-2.5 border-y border-border-subtle/80 flex items-center justify-between gap-2 sm:gap-3">
              <div className="flex flex-col min-w-0">
                <span className="hidden sm:block text-xs font-semibold text-[#44474E]">
                  الألوان المتوفرة:
                </span>
                <span className="text-[10px] sm:text-xs font-bold text-navy-900 sm:mt-0.5 truncate">
                  <span className="hidden sm:inline">اللون المختار: </span>
                  {selectedColor?.name}
                </span>
              </div>

              <div
                className="flex items-center gap-1.5 sm:gap-2.5 shrink-0"
                role="group"
                aria-label={`ألوان ${car.modelAr}`}
              >
                {car.colors.map((color, idx) => {
                  const isActive = idx === selectedColorIdx;
                  return (
                    <button
                      key={color.name}
                      type="button"
                      onClick={() => {
                        setSelectedColorIdx(idx);
                        setActivePhotoIdx(null);
                      }}
                      aria-label={color.name}
                      aria-pressed={isActive}
                      title={color.name}
                      style={{ backgroundColor: color.hex }}
                      className={`w-4 h-4 sm:w-5 sm:h-5 rounded-full border border-navy-900/20 transition-transform duration-200 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold-500 ${
                        isActive
                          ? "ring-2 ring-gold-500 ring-offset-1 sm:ring-offset-2 scale-110"
                          : "hover:scale-110 opacity-85 hover:opacity-100"
                      }`}
                    />
                  );
                })}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Footer Price & Dual Action Buttons */}
      <footer className="p-2.5 sm:p-5 pt-2 sm:pt-4 flex flex-col gap-2 sm:gap-3">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-0.5 sm:gap-2">
          <span className="text-[10px] sm:text-xs font-semibold text-[#44474E]">
            {car.hidePrice
              ? `فئة (${selectedTrim?.name})`
              : `سعر فئة (${selectedTrim?.name})`}
          </span>
          {car.hidePrice ? (
            <a
              href={whatsappUrl}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() =>
                logInquiryFromSite({
                  carName: car.modelAr,
                  carId: car.id,
                  colorAndTrim: `${selectedColor?.name ?? ""} — ${selectedTrim?.name ?? ""}`,
                  currency: car.currency,
                  source: "بطاقة السيارة (طلب سعر)",
                })
              }
              className="inline-flex items-center justify-center gap-1 px-2 sm:px-3 py-1 rounded-full bg-gold-100 text-navy-900 border border-gold-500/60 hover:bg-gold-200/80 text-[10px] sm:text-xs font-extrabold transition-colors w-fit"
            >
              <MessageCircle className="w-3 h-3 sm:w-3.5 sm:h-3.5 text-gold-600 shrink-0" />
              <span>تواصل لطلب السعر</span>
            </a>
          ) : (
            <p className="font-latin text-base sm:text-2xl font-bold text-navy-900 tabular-nums">
              {displayPrice.toLocaleString("en-US")}{" "}
              <span className="font-sans text-[11px] sm:text-sm font-bold text-navy-900">
                {car.currency}
              </span>
            </p>
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 sm:gap-2.5">
          {onOpenDetails && (
            <button
              type="button"
              onClick={() =>
                onOpenDetails(car, selectedTrimIdx, selectedColorIdx)
              }
              className="inline-flex items-center justify-center gap-1 sm:gap-1.5 px-2 sm:px-3 py-1.5 sm:py-2.5 rounded-lg bg-surface text-navy-900 border border-border-subtle hover:border-gold-500 hover:bg-gold-100/40 font-bold text-[11px] sm:text-sm transition-colors duration-200 cursor-pointer"
            >
              <Info className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-gold-600 shrink-0" aria-hidden="true" />
              <span>التفاصيل والفئات</span>
            </button>
          )}

          <a
            href={whatsappUrl}
            target="_blank"
            rel="noopener noreferrer"
            onClick={() =>
              logInquiryFromSite({
                carName: car.modelAr,
                carId: car.id,
                colorAndTrim: `${selectedColor?.name ?? ""} — ${selectedTrim?.name ?? ""}`,
                price: car.hidePrice ? undefined : displayPrice,
                currency: car.currency,
                source: "بطاقة السيارة",
              })
            }
            className={`${
              onOpenDetails ? "" : "sm:col-span-2"
            } inline-flex items-center justify-center gap-1 sm:gap-1.5 px-2 sm:px-3 py-1.5 sm:py-2.5 rounded-lg bg-navy-900 text-white border border-gold-500/65 hover:bg-navy-800 hover:border-gold-400 font-bold text-[11px] sm:text-sm transition-colors duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold-500`}
          >
            <MessageCircle
              className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-gold-400 shrink-0"
              aria-hidden="true"
            />
            <span>{car.hidePrice ? "اطلب السعر" : "اطلب عرض سعر"}</span>
          </a>
        </div>
      </footer>
    </article>
  );
}
