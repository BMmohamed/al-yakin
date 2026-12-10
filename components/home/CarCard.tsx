"use client";

import { useRef, useState, type MouseEvent } from "react";
import Link from "next/link";
import {
  Cog,
  Fuel,
  Info,
  MessageCircle,
  ShieldCheck,
} from "lucide-react";
import { EngineIcon, HorseIcon } from "@/components/common/CarSpecIcons";
import { SmoothGalleryStage } from "@/components/common/SmoothGalleryStage";
import { getCarGalleryImages } from "@/lib/carGallery";
import { logInquiryFromSite, useShowroomStore } from "@/lib/showroomStore";
import {
  formatCarSpecsSummary,
  getCarInquiryWhatsAppUrl,
} from "@/lib/whatsapp";
import { getCarCategoryLabel, type Car } from "@/types/car";
import type { ExpandSource } from "@/components/home/ExpandingCarOverlay";

interface CarCardProps {
  car: Car;
  onOpenDetails?: (
    car: Car,
    initialTrimIdx: number,
    initialColorIdx: number
  ) => void;
  /**
   * When set (homepage only), clicking the photo, title or details button
   * expands this card in place instead of navigating / opening a modal.
   */
  onExpand?: (source: ExpandSource) => void;
}

export function CarCard({ car, onOpenDetails, onExpand }: CarCardProps) {
  const [selectedColorIdx, setSelectedColorIdx] = useState(0);
  const [selectedTrimIdx, setSelectedTrimIdx] = useState(0);
  const [activePhotoIdx, setActivePhotoIdx] = useState<number | null>(null);
  const [slideDirection, setSlideDirection] = useState(1);
  const { homepage } = useShowroomStore();
  const cardRef = useRef<HTMLElement>(null);
  const imageWrapRef = useRef<HTMLDivElement>(null);
  const titleRef = useRef<HTMLHeadingElement>(null);

  const selectedColor = car.colors[selectedColorIdx] ?? car.colors[0];
  // Photos of the selected color (plus shared ones) when the admin tagged them.
  const gallery = getCarGalleryImages(car, selectedColor?.name);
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
    setSlideDirection(delta >= 0 ? 1 : -1);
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

  const expand = () => {
    const card = cardRef.current;
    const image = imageWrapRef.current?.firstElementChild as HTMLElement | null;
    const title = titleRef.current;
    if (!onExpand || !card || !image || !title) return false;
    onExpand({
      card,
      image,
      title,
      car,
      trimIdx: selectedTrimIdx,
      colorIdx: selectedColorIdx,
      imageUrl: displayImage,
    });
    return true;
  };

  // Plain clicks expand the card; ctrl/cmd/middle clicks still open the page.
  const handleExpandLinkClick = (event: MouseEvent<HTMLAnchorElement>) => {
    if (!onExpand) return;
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.button !== 0) return;
    if (expand()) event.preventDefault();
  };

  return (
    <article ref={cardRef} className="group h-full bg-surface-card rounded-xl sm:rounded-2xl border border-border-subtle shadow-[0_12px_36px_-10px_rgba(11,30,62,0.08)] hover:border-gold-500 hover:shadow-[0_22px_50px_-14px_rgba(184,155,103,0.28)] transition-all duration-300 flex flex-col justify-between overflow-hidden">
      <div>
        {/* Prominent Borderless Brand Header & Year / Warranty Row */}
        <div className="px-2.5 sm:px-5 pt-2.5 sm:pt-4 pb-1.5 sm:pb-3 flex items-center justify-between gap-1.5 sm:gap-2">
          <div className="inline-flex items-baseline gap-1.5 min-w-0">
            <span className="text-sm sm:text-base font-black text-navy-900 truncate">
              {car.brand}
            </span>
            <span className="hidden sm:inline font-latin text-xs font-extrabold text-gold-600 tracking-[0.14em] uppercase">
              {car.brandEn}
            </span>
          </div>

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

        {/* Real Vehicle Photo Showcase (Smooth Swipeable + Clicks to Car Details Page) */}
        <div ref={imageWrapRef} className="px-2.5 sm:px-5 pb-2 sm:pb-3">
          <SmoothGalleryStage
            imageKey={displayImage}
            src={displayImage}
            alt={`${car.modelAr} - ${selectedColor?.name ?? ""}`}
            direction={slideDirection}
            sizes="(max-width: 768px) 50vw, 33vw"
            canNavigate={gallery.length > 1}
            onPrev={() => stepPhoto(-1)}
            onNext={() => stepPhoto(1)}
            href={`/cars/${car.slug}`}
            linkAriaLabel={`عرض تفاصيل ${car.modelAr}`}
            onLinkClick={onExpand ? handleExpandLinkClick : undefined}
            arrowSize="xs"
            showArrowsAlways
            hideArrowsOnPhones
            containerClassName="h-28 sm:h-52 w-full rounded-lg sm:rounded-xl bg-navy-900 border border-border-subtle/50"
            imageClassName="object-cover transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-105"
          >
            {/* Subtle dark bottom gradient for badge/dots contrast */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-0 bottom-0 h-12 z-10 bg-gradient-to-t from-navy-900/70 to-transparent"
            />

            {gallery.length > 1 && (
              <div className="pointer-events-none absolute bottom-1.5 inset-x-0 z-10 flex items-center justify-center gap-1">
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
            )}

            {car.badge?.trim() && (
              <span className="pointer-events-none absolute top-1.5 left-1.5 sm:top-2.5 sm:left-2.5 z-10 px-1.5 sm:px-2.5 py-0.5 rounded-md bg-navy-900/85 backdrop-blur-sm text-[9px] sm:text-[11px] font-bold text-gold-400 border border-gold-500/35">
                {car.badge}
              </span>
            )}
          </SmoothGalleryStage>
        </div>

        {/* Model Info, Specs Strip & Interactive Trims + Colors */}
        <div className="px-2.5 sm:px-5 flex flex-col gap-1.5 sm:gap-2.5">
          <header className="flex items-center justify-between gap-2">
            <h3 ref={titleRef} className="text-sm sm:text-lg font-extrabold text-navy-900 leading-snug truncate">
              <Link
                href={`/cars/${car.slug}`}
                onClick={onExpand ? handleExpandLinkClick : undefined}
                className="hover:text-gold-600 transition-colors"
              >
                {car.modelAr}
              </Link>
            </h3>
            <span className="hidden sm:inline text-[11px] font-semibold text-[#44474E] shrink-0">
              {getCarCategoryLabel(car.category)}
            </span>
          </header>

          {/* Compact Technical Specs Strip */}
          <div className="grid grid-cols-2 gap-1.5 sm:gap-2 p-1.5 sm:p-2.5 rounded-lg sm:rounded-xl bg-surface border border-border-subtle/80 text-[10px] sm:text-[11px]">
            <div className="flex items-center gap-1.5 text-navy-900 min-w-0">
              <EngineIcon
                className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-gold-600 shrink-0"
                aria-hidden="true"
              />
              <span className="font-latin font-semibold leading-tight break-words min-w-0">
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
        {/* Price row: only when the car has a public price. Cars with a hidden
            price skip it entirely; the "اطلب السعر" button below covers them. */}
        {!car.hidePrice && (
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-0.5 sm:gap-2">
            <span className="text-[10px] sm:text-xs font-semibold text-[#44474E]">
              {`سعر فئة (${selectedTrim?.name})`}
            </span>
            <p className="font-latin text-base sm:text-2xl font-bold text-navy-900 tabular-nums">
              {displayPrice.toLocaleString("en-US")}{" "}
              <span className="font-sans text-[11px] sm:text-sm font-bold text-navy-900">
                {car.currency}
              </span>
            </p>
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 sm:gap-2.5">
          {(onOpenDetails || onExpand) && (
            <button
              type="button"
              onClick={() => {
                if (expand()) return;
                onOpenDetails?.(car, selectedTrimIdx, selectedColorIdx);
              }}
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
              onOpenDetails || onExpand ? "" : "sm:col-span-2"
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
