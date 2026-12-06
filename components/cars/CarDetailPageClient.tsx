"use client";

import { useMemo, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import {
  ArrowRight,
  Check,
  Cog,
  Compass,
  Copy,
  Fuel,
  MessageCircle,
  Share2,
  ShieldCheck,
} from "lucide-react";
import { EngineIcon, HorseIcon } from "@/components/common/CarSpecIcons";
import { TrimComparisonTable } from "@/components/home/TrimComparisonTable";
import { SmoothGalleryStage } from "@/components/common/SmoothGalleryStage";
import { getCarGalleryImages } from "@/lib/carGallery";
import { logInquiryFromSite, useShowroomStore } from "@/lib/showroomStore";
import {
  formatCarSpecsSummary,
  getCarInquiryWhatsAppUrl,
} from "@/lib/whatsapp";
import { CAR_CATEGORY_LABELS } from "@/types/car";

interface CarDetailPageClientProps {
  slug: string;
}

export function CarDetailPageClient({ slug }: CarDetailPageClientProps) {
  const { cars, homepage } = useShowroomStore();
  const car = useMemo(() => cars.find((c) => c.slug === slug), [cars, slug]);

  const [selectedColorIdx, setSelectedColorIdx] = useState(0);
  const [selectedTrimIdx, setSelectedTrimIdx] = useState(0);
  const [selectedImageIdx, setSelectedImageIdx] = useState(0);
  const [slideDirection, setSlideDirection] = useState(1);
  const [copiedLink, setCopiedLink] = useState(false);

  if (!car) {
    return (
      <div className="min-h-[60vh] bg-surface flex flex-col items-center justify-center p-6 text-center gap-4">
        <h1 className="text-2xl font-extrabold text-navy-900">
          السيارة غير متوفرة حالياً
        </h1>
        <p className="text-sm text-[#44474E] max-w-md">
          لم يتم العثور على هذا الموديل أو تم إخفاؤه من مخزون المعرض. يمكنك
          تصفح جميع الموديلات المتوفرة حالياً.
        </p>
        <Link
          href="/cars"
          className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-navy-900 text-white font-bold text-sm"
        >
          <ArrowRight className="w-4 h-4 text-gold-400" />
          <span>تصفح فهرس السيارات</span>
        </Link>
      </div>
    );
  }

  const gallery = getCarGalleryImages(car);
  const safeImageIdx =
    selectedImageIdx < gallery.length ? selectedImageIdx : 0;
  const activeGalleryItem = gallery[safeImageIdx] ?? gallery[0];

  const stepGalleryImage = (delta: number) => {
    if (gallery.length <= 1) return;
    setSlideDirection(delta >= 0 ? 1 : -1);
    setSelectedImageIdx(
      (safeImageIdx + delta + gallery.length) % gallery.length
    );
  };

  const selectedColor = car.colors[selectedColorIdx] ?? car.colors[0];
  const selectedTrim = car.trims[selectedTrimIdx] ?? car.trims[0];

  const whatsappUrl = getCarInquiryWhatsAppUrl({
    brand: car.brand,
    model: car.model,
    year: car.year,
    trim: selectedTrim?.name,
    color: selectedColor?.name,
    price: selectedTrim?.price ?? car.startingPrice,
    currency: car.currency,
    hidePrice: car.hidePrice,
    specsSummary: formatCarSpecsSummary(car.specs),
    phone: homepage.whatsappNumber,
  });

  const handleCopyShareLink = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setCopiedLink(true);
      window.setTimeout(() => setCopiedLink(false), 2500);
    } catch {
      // Fallback ignored if clipboard blocked
    }
  };

  return (
    <div className="min-h-screen bg-surface pb-16">
      {/* Top Breadcrumb Bar */}
      <div className="bg-navy-900 text-white border-b border-gold-500/25">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-5 flex flex-wrap items-center justify-between gap-3">
          <nav
            aria-label="مسار الصفحة"
            className="flex items-center gap-2 text-sm sm:text-base text-white/80"
          >
            <Link href="/" className="hover:text-gold-400 transition-colors">
              الرئيسية
            </Link>
            <span>/</span>
            <Link
              href="/cars"
              className="hover:text-gold-400 transition-colors"
            >
              السيارات
            </Link>
            <span>/</span>
            <span className="text-gold-400 font-bold">{car.modelAr}</span>
          </nav>

          <button
            type="button"
            onClick={handleCopyShareLink}
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-navy-800 border border-gold-500/35 text-xs font-bold text-white hover:border-gold-400 cursor-pointer"
          >
            {copiedLink ? (
              <>
                <Check className="w-3.5 h-3.5 text-emerald-400" />
                <span>تم نسخ رابط السيارة</span>
              </>
            ) : (
              <>
                <Share2 className="w-3.5 h-3.5 text-gold-400" />
                <span>مشاركة رابط السيارة</span>
                <Copy className="w-3 h-3 opacity-70" />
              </>
            )}
          </button>
        </div>
      </div>

      {/* Main Content */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-8 space-y-10">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Right in RTL: Multi-Angle Exterior + Interior Gallery */}
          <div className="lg:col-span-7 space-y-4">
            <SmoothGalleryStage
              imageKey={`${safeImageIdx}-${activeGalleryItem?.url ?? ""}`}
              src={activeGalleryItem?.url ?? "/images/cars/jetour-t2.jpg"}
              alt={`${car.modelAr} — ${activeGalleryItem?.label ?? ""}`}
              direction={slideDirection}
              sizes="(max-width: 1024px) 100vw, 58vw"
              priority
              canNavigate={gallery.length > 1}
              showArrowsAlways
              arrowSize="md"
              onPrev={() => stepGalleryImage(-1)}
              onNext={() => stepGalleryImage(1)}
              containerClassName="aspect-[16/10] w-full rounded-2xl bg-navy-900 border border-border-subtle shadow-lg"
            >
              <span className="pointer-events-none absolute top-3.5 right-3.5 z-10 px-3.5 py-1.5 rounded-full bg-gold-100 text-navy-900 border border-gold-500/50 text-xs sm:text-sm font-bold">
                جديد كلياً - زيرو
              </span>
              {car.badge?.trim() && (
                <span className="pointer-events-none absolute top-3.5 left-3.5 z-10 px-3.5 py-1.5 rounded-md bg-navy-900/90 text-gold-400 text-xs sm:text-sm font-bold border border-gold-500/35">
                  {car.badge}
                </span>
              )}
              {activeGalleryItem && (
                <div className="pointer-events-none absolute bottom-3.5 right-3.5 z-10 px-4 py-1.5 rounded-full bg-navy-900/85 backdrop-blur-sm border border-gold-500/35 text-xs sm:text-sm font-semibold text-white">
                  {activeGalleryItem.label}
                </div>
              )}
              {gallery.length > 1 && (
                <div className="pointer-events-none absolute bottom-3.5 left-3.5 z-10 px-3 py-1 rounded-full bg-navy-900/85 backdrop-blur-sm border border-gold-500/35 font-latin text-xs font-bold text-gold-400 tabular-nums">
                  {safeImageIdx + 1} / {gallery.length}
                </div>
              )}
            </SmoothGalleryStage>

            {/* Single-Row Horizontal Gallery Slider */}
            {gallery.length > 0 && (
              <div className="bg-white rounded-2xl p-4 border border-border-subtle space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-sm font-extrabold text-navy-900">
                    معرض الصور ({gallery.length}) — اسحب أو استخدم الأسهم للتنقل
                  </span>
                </div>

                <div className="flex items-center gap-2.5 overflow-x-auto pb-1.5 snap-x">
                  {gallery.map((item, idx) => {
                    const isActive = idx === safeImageIdx;
                    return (
                      <button
                        key={`${item.url}-${idx}`}
                        type="button"
                        onClick={() => {
                          setSlideDirection(idx >= safeImageIdx ? 1 : -1);
                          setSelectedImageIdx(idx);
                        }}
                        aria-label={item.label}
                        className={`relative w-24 sm:w-28 aspect-[16/10] shrink-0 snap-start rounded-lg overflow-hidden border-2 transition-all cursor-pointer ${
                          isActive
                            ? "border-gold-500 ring-2 ring-gold-500/30"
                            : "border-border-subtle opacity-75 hover:opacity-100"
                        }`}
                      >
                        <Image
                          src={item.url}
                          alt={item.label}
                          fill
                          sizes="120px"
                          unoptimized={/^(data:|https?:)/i.test(item.url)}
                          className="object-cover"
                        />
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </div>

          {/* Left in RTL: Vehicle Info, Color, Trim Selector & Actions */}
          <div className="lg:col-span-5 bg-white rounded-2xl p-6 sm:p-8 border border-border-subtle shadow-[0_14px_40px_-14px_rgba(11,30,62,0.08)] space-y-6">
            <div className="space-y-2.5 border-b border-border-subtle pb-5">
              <div className="flex items-center justify-between gap-2">
                <span className="font-latin text-sm font-bold uppercase tracking-widest text-gold-600">
                  {car.brandEn} {car.model} • {car.year}
                </span>
                <span className="px-3 py-1 rounded-md bg-surface text-sm font-bold text-navy-900">
                  {CAR_CATEGORY_LABELS[car.category]}
                </span>
              </div>
              <h1 className="text-3xl sm:text-4xl font-extrabold text-navy-900 leading-tight">
                {car.modelAr}
              </h1>
              {car.warranty?.trim() && (
                <div className="inline-flex items-center gap-2 text-sm sm:text-base font-semibold text-[#44474E]">
                  <ShieldCheck className="w-5 h-5 text-gold-600 shrink-0" />
                  <span>{car.warranty}</span>
                </div>
              )}
            </div>

            {/* Color Picker */}
            <div className="space-y-3">
              <div className="flex items-center justify-between text-sm sm:text-base">
                <span className="font-bold text-navy-900">اللون المختار</span>
                <span className="font-semibold text-[#44474E]">
                  {selectedColor?.name}
                </span>
              </div>
              <div className="flex items-center gap-2.5">
                {car.colors.map((color, idx) => (
                  <button
                    key={color.name}
                    type="button"
                    onClick={() => {
                      setSelectedColorIdx(idx);
                      const matchIdx = gallery.findIndex(
                        (g) => g.url === color.image
                      );
                      if (matchIdx >= 0) {
                        setSlideDirection(matchIdx >= safeImageIdx ? 1 : -1);
                        setSelectedImageIdx(matchIdx);
                      }
                    }}
                    aria-label={color.name}
                    style={{ backgroundColor: color.hex }}
                    className={`w-8 h-8 rounded-full border border-navy-900/20 cursor-pointer ${
                      idx === selectedColorIdx
                        ? "ring-2 ring-gold-500 ring-offset-2 scale-110"
                        : "opacity-80 hover:opacity-100"
                    }`}
                  />
                ))}
              </div>
            </div>

            {/* Trim Picker */}
            <div className="space-y-3">
              <span className="text-sm sm:text-base font-bold text-navy-900 block">
                {car.trims.length > 1
                  ? "اختر الفئة لمعرفة السعر والتجهيزات"
                  : "الفئة المتوفرة والتجهيزات"}
              </span>
              <div
                className={`grid gap-2.5 ${
                  car.trims.length === 1
                    ? "grid-cols-1"
                    : car.trims.length === 2
                    ? "grid-cols-2"
                    : "grid-cols-3"
                }`}
              >
                {car.trims.map((trim, idx) => (
                  <button
                    key={trim.name}
                    type="button"
                    onClick={() => setSelectedTrimIdx(idx)}
                    className={`py-3 px-3 rounded-xl text-sm sm:text-base font-bold border transition-all cursor-pointer ${
                      idx === selectedTrimIdx
                        ? "bg-navy-900 text-white border-gold-500"
                        : "bg-surface text-navy-900 border-border-subtle hover:border-gold-500"
                    }`}
                  >
                    {trim.name}
                  </button>
                ))}
              </div>
            </div>

            {/* Price & Features Box */}
            <div className="rounded-xl bg-surface p-5 border border-border-subtle space-y-3.5">
              <div className="flex items-center justify-between gap-2">
                <span className="text-sm sm:text-base font-bold text-[#44474E]">
                  {car.hidePrice
                    ? `فئة (${selectedTrim?.name})`
                    : `سعر فئة (${selectedTrim?.name})`}
                </span>
                {car.hidePrice ? (
                  <span className="px-3.5 py-1.5 rounded-full bg-gold-100 text-navy-900 border border-gold-500/50 text-sm font-extrabold">
                    السعر عند الطلب
                  </span>
                ) : (
                  <p className="font-latin text-3xl sm:text-4xl font-extrabold text-navy-900 tabular-nums">
                    {(selectedTrim?.price ?? car.startingPrice).toLocaleString(
                      "en-US"
                    )}{" "}
                    <span className="font-sans text-base font-bold">
                      {car.currency}
                    </span>
                  </p>
                )}
              </div>
              <ul className="space-y-2.5 text-sm sm:text-base text-navy-900 leading-relaxed pt-3 border-t border-border-subtle">
                {selectedTrim?.features.map((feat) => (
                  <li key={feat} className="flex items-start gap-2.5">
                    <Check className="w-4 h-4 text-gold-600 shrink-0 mt-1" />
                    <span>{feat}</span>
                  </li>
                ))}
              </ul>
            </div>

            {/* Technical Specs Mini Grid */}
            <div className="grid grid-cols-2 gap-3 text-sm sm:text-base">
              <div className="p-3.5 rounded-xl bg-surface border border-border-subtle flex items-center gap-2.5">
                <EngineIcon className="w-5 h-5 text-gold-600 shrink-0" />
                <span className="font-latin font-bold text-navy-900 truncate">
                  {car.specs.engine}
                </span>
              </div>
              <div className="p-3.5 rounded-xl bg-surface border border-border-subtle flex items-center gap-2.5">
                <HorseIcon className="w-5 h-5 text-gold-600 shrink-0" />
                <span className="font-bold text-navy-900 truncate">
                  {car.specs.horsepower}
                </span>
              </div>
              <div className="p-3.5 rounded-xl bg-surface border border-border-subtle flex items-center gap-2.5">
                <Cog className="w-5 h-5 text-gold-600 shrink-0" />
                <span className="font-bold text-navy-900 truncate">
                  {car.specs.transmission}
                </span>
              </div>
              <div className="p-3.5 rounded-xl bg-surface border border-border-subtle flex items-center gap-2.5">
                <Compass className="w-5 h-5 text-gold-600 shrink-0" />
                <span className="font-bold text-navy-900 truncate">
                  {car.specs.driveType}
                </span>
              </div>
              <div className="col-span-2 p-3.5 rounded-xl bg-surface border border-border-subtle flex items-center gap-2.5">
                <Fuel className="w-5 h-5 text-gold-600 shrink-0" />
                <span className="font-bold text-navy-900">
                  نوع الوقود: {car.specs.fuel}
                </span>
              </div>
            </div>

            {/* Single Direct WhatsApp CTA */}
            <a
              href={whatsappUrl}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() =>
                logInquiryFromSite({
                  carName: car.modelAr,
                  carId: car.id,
                  colorAndTrim: `${selectedColor?.name ?? ""} — ${selectedTrim?.name ?? ""}`,
                  price: car.hidePrice
                    ? undefined
                    : selectedTrim?.price ?? car.startingPrice,
                  currency: car.currency,
                  source: "صفحة السيارة المستقلة",
                })
              }
              className="w-full inline-flex items-center justify-center gap-2.5 px-6 py-4 rounded-xl bg-navy-900 text-white border border-gold-500 hover:bg-navy-800 font-extrabold text-base transition-colors shadow-md"
            >
              <MessageCircle className="w-5 h-5 text-gold-400" />
              <span>
                {car.hidePrice
                  ? "اطلب سعر هذه الفئة عبر واتساب"
                  : "احجز هذه الفئة عبر واتساب"}
              </span>
            </a>
          </div>
        </div>

        {/* Full Trim Comparison Table (Hidden when car has only 1 trim) */}
        {car.trims.length > 1 && (
          <section className="rounded-3xl bg-navy-900 text-white p-6 sm:p-8 border border-gold-500/35 shadow-xl space-y-5">
            <div className="space-y-1">
              <span className="text-sm font-bold text-gold-400">
                المقارنة التفصيلية للفئات
              </span>
              <h2 className="text-xl sm:text-2xl font-extrabold text-white">
                جدول مقارنة فئات {car.modelAr}
              </h2>
            </div>

            <TrimComparisonTable
              car={car}
              selectedColorName={selectedColor?.name}
              activeTrimIdx={selectedTrimIdx}
              onSelectTrim={setSelectedTrimIdx}
              hideWhatsAppCta
            />
          </section>
        )}
      </div>
    </div>
  );
}
