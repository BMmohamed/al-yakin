"use client";

import { useMemo, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Armchair,
  ArrowRight,
  Check,
  ChevronLeft,
  Cog,
  Compass,
  Fuel,
  Gauge,
  MessageCircle,
  MonitorSmartphone,
  Share2,
  Shield,
  ShieldCheck,
} from "lucide-react";
import { EngineIcon } from "@/components/common/CarSpecIcons";
import { TrimComparisonTable } from "@/components/home/TrimComparisonTable";
import { SmoothGalleryStage } from "@/components/common/SmoothGalleryStage";
import { getCarGalleryImages } from "@/lib/carGallery";
import { TRIM_COMPARISON_ENABLED } from "@/lib/features";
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
import { getCarCategoryLabel, type Car } from "@/types/car";
import type { AdminCar } from "@/types/admin";

interface CarDetailPageClientProps {
  slug: string;
  /** Car rendered on the server (ISR). Shown until the live store has loaded. */
  initialCar?: AdminCar | null;
}

interface FeatureCategoryBuckets {
  safety: string[];
  cabin: string[];
  tech: string[];
}

const SAFETY_KEYWORDS = [
  "abs",
  "ebd",
  "esp",
  "tpms",
  "أمان",
  "سلامة",
  "وسائد",
  "فرامل",
  "مكابح",
  "ثبات",
  "انغلاق",
  "رادار",
  "عمياء",
  "مسار",
  "مرتفعات",
  "كاميرا",
  "كاميرات",
  "حساسات",
  "ركن",
  "تصادم",
  "حماية",
  "محيطية",
  "تثبيت",
];

const CABIN_KEYWORDS = [
  "سقف",
  "بانورام",
  "فتحة",
  "مقاعد",
  "جلد",
  "قماش",
  "تكييف",
  "مكيف",
  "دخول",
  "بصمة",
  "مقود",
  "باب",
  "صندوق",
  "تدفئة",
  "تبريد",
  "تهوية",
  "ذاكرة",
  "مرايا",
  "ألكانتارا",
  "مقصورة",
  "مريحة",
  "عائلية",
  "راحة",
  "تشغيل",
];

const TECH_KEYWORDS = [
  "شاشة",
  "شاشات",
  "carplay",
  "android",
  "شاحن",
  "لاسلكي",
  "led",
  "إضاءة",
  "صوت",
  "سماعة",
  "سماعات",
  "bose",
  "sony",
  "hud",
  "snapdragon",
  "autohold",
  "auto hold",
  "epb",
  "كهربائية",
  "مثبت سرعة",
  "تفاعلي",
  "ماتريكس",
  "ذكية",
  "ذكي",
  "شحن",
];

function classifyFeature(text: string): "safety" | "cabin" | "tech" | null {
  const lower = text.toLowerCase();
  if (SAFETY_KEYWORDS.some((kw) => lower.includes(kw))) return "safety";
  if (TECH_KEYWORDS.some((kw) => lower.includes(kw))) return "tech";
  if (CABIN_KEYWORDS.some((kw) => lower.includes(kw))) return "cabin";
  return null;
}

function buildCategorizedFeatures(
  car: Car,
  trimIdx: number
): FeatureCategoryBuckets {
  const trim = car.trims[trimIdx] ?? car.trims[0];
  const collected: string[] = [];
  const seen = new Set<string>();

  const pushUnique = (item: string) => {
    const clean = item.trim();
    if (!clean) return;
    const key = clean.toLowerCase();
    if (seen.has(key)) return;
    seen.add(key);
    collected.push(clean);
  };

  trim?.features.forEach(pushUnique);

  if (car.comparisonRows && car.comparisonRows.length > 0) {
    car.comparisonRows.forEach((row) => {
      const val = row.values[trimIdx];
      if (val === true) {
        pushUnique(row.label);
      } else if (typeof val === "string" && val.trim() && val.trim() !== "-") {
        pushUnique(`${row.label}: ${val.trim()}`);
      }
    });
  }

  const buckets: FeatureCategoryBuckets = {
    safety: [],
    cabin: [],
    tech: [],
  };
  const unclassified: string[] = [];

  for (const item of collected) {
    const cat = classifyFeature(item);
    if (cat) {
      buckets[cat].push(item);
    } else {
      unclassified.push(item);
    }
  }

  for (const item of unclassified) {
    const order: (keyof FeatureCategoryBuckets)[] = ["safety", "cabin", "tech"];
    order.sort((a, b) => buckets[a].length - buckets[b].length);
    buckets[order[0]].push(item);
  }

  // Cap each card to 5 clean bullets to preserve visual balance
  buckets.safety = buckets.safety.slice(0, 5);
  buckets.cabin = buckets.cabin.slice(0, 5);
  buckets.tech = buckets.tech.slice(0, 5);

  return buckets;
}

export function CarDetailPageClient({
  slug,
  initialCar = null,
}: CarDetailPageClientProps) {
  const { cars, homepage } = useShowroomStore();
  const loadState = useShowroomLoadState();
  // Once the live store has loaded it is the source of truth (fresh admin edits,
  // hidden/removed cars); until then use the server-rendered car.
  const car = useMemo(() => {
    if (loadState.status === "ready") {
      return cars.find((c) => c.slug === slug);
    }
    return cars.find((c) => c.slug === slug) ?? initialCar ?? undefined;
  }, [cars, slug, initialCar, loadState.status]);

  const [selectedColorIdx, setSelectedColorIdx] = useState(0);
  const [selectedTrimIdx, setSelectedTrimIdx] = useState(0);
  const [selectedImageIdx, setSelectedImageIdx] = useState(0);
  const [slideDirection, setSlideDirection] = useState(1);
  const [copiedLink, setCopiedLink] = useState(false);
  const router = useRouter();

  // Same "رجوع" as the expanded car card: go back to where the visitor came
  // from; with no earlier page in this tab (a shared link), open the catalog.
  const handleBack = () => {
    if (window.history.length > 1) router.back();
    else router.push("/cars");
  };

  if (!car && loadState.status === "loading") {
    return <CarDetailSkeleton />;
  }

  if (!car && loadState.status === "error") {
    return (
      <div className="min-h-[60vh] bg-surface bg-pattern max-w-3xl mx-auto px-4 py-12">
        <CarsLoadError message={loadState.errorMessage} />
      </div>
    );
  }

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

  const selectedColor = car.colors[selectedColorIdx] ?? car.colors[0];
  // Photos of the selected color (plus shared ones) when the admin tagged them.
  const gallery = getCarGalleryImages(car, selectedColor?.name);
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

  const safeTrimIdx =
    selectedTrimIdx < car.trims.length ? selectedTrimIdx : 0;
  const selectedTrim = car.trims[safeTrimIdx] ?? car.trims[0];

  const categorizedFeatures = buildCategorizedFeatures(car, safeTrimIdx);

  const specTiles = [
    {
      label: "المحرك",
      value: car.specs.engine,
      icon: <EngineIcon className="w-4 h-4 text-gold-600" />,
      latin: true,
    },
    {
      label: "القوة",
      value: car.specs.horsepower,
      icon: <Gauge className="w-4 h-4 text-gold-600" />,
      latin: true,
    },
    {
      label: "ناقل الحركة",
      value: car.specs.transmission,
      icon: <Cog className="w-4 h-4 text-gold-600" />,
    },
    {
      label: "الدفع",
      value: car.specs.driveType,
      icon: <Compass className="w-4 h-4 text-gold-600" />,
    },
    {
      label: "الوقود",
      value: car.specs.fuel,
      icon: <Fuel className="w-4 h-4 text-gold-600" />,
    },
  ].filter((tile) => tile.value?.trim());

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

  const topBadgeLabel = car.badge?.trim() || `جديد ${car.year}`;

  const featureCards = [
    {
      key: "safety",
      title: "الأمان والثبات",
      icon: Shield,
      items: categorizedFeatures.safety,
    },
    {
      key: "cabin",
      title: "المقصورة والراحة",
      icon: Armchair,
      items: categorizedFeatures.cabin,
    },
    {
      key: "tech",
      title: "التقنية والإضاءة",
      icon: MonitorSmartphone,
      items: categorizedFeatures.tech,
    },
  ];

  return (
    <div className="min-h-screen bg-surface bg-pattern pb-16">
      {/* Top Breadcrumb & Share Bar */}
      <div className="bg-navy-900 text-white border-b border-gold-500/25">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 sm:gap-4 min-w-0">
          <button
            type="button"
            onClick={handleBack}
            className="inline-flex shrink-0 items-center gap-1.5 h-10 px-4 rounded-full bg-white/90 backdrop-blur-md text-navy-900 text-sm font-bold border border-border-subtle shadow-md hover:border-gold-500 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold-400"
          >
            <ArrowRight className="w-4 h-4" aria-hidden="true" />
            <span>رجوع</span>
          </button>
          <nav
            aria-label="مسار الصفحة"
            className="flex flex-wrap items-center gap-1.5 text-xs sm:text-sm text-white/75 min-w-0"
          >
            <Link href="/" className="hover:text-gold-400 transition-colors">
              الرئيسية
            </Link>
            <ChevronLeft className="w-3.5 h-3.5 text-white/40 shrink-0" />
            <Link
              href="/cars"
              className="hover:text-gold-400 transition-colors"
            >
              السيارات
            </Link>
            <ChevronLeft className="w-3.5 h-3.5 text-white/40 shrink-0" />
            <span className="text-gold-400 font-bold">{car.modelAr}</span>
          </nav>
          </div>

          <button
            type="button"
            onClick={handleCopyShareLink}
            aria-label={copiedLink ? "تم نسخ رابط السيارة" : "مشاركة رابط السيارة"}
            title={copiedLink ? "تم نسخ رابط السيارة" : "مشاركة رابط السيارة"}
            className="ms-auto inline-flex shrink-0 items-center justify-center w-11 h-11 rounded-full bg-navy-800 border border-white/20 text-gold-400 hover:border-gold-400 hover:bg-navy-700 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold-400"
          >
            {copiedLink ? (
              <Check className="w-5 h-5 text-emerald-400" aria-hidden="true" />
            ) : (
              <Share2 className="w-5 h-5" aria-hidden="true" />
            )}
          </button>
        </div>
      </div>

      {/* Main Content */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-8 space-y-12">
        {/* Top Hero: Gallery + Vehicle Details Card */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-7 items-start">
          {/* Right in RTL: Gallery Stage + Thumbnail Strip */}
          <div className="lg:col-span-7 space-y-3.5">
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
              enablePinchZoom
              onPrev={() => stepGalleryImage(-1)}
              onNext={() => stepGalleryImage(1)}
              containerClassName="aspect-[16/10] w-full rounded-2xl bg-navy-900 border border-border-subtle shadow-lg"
            >
              {gallery.length > 1 && (
                <div
                  dir="ltr"
                  className="pointer-events-none absolute bottom-3 right-3 z-10 px-3 py-1 rounded-full bg-navy-900/80 backdrop-blur-sm border border-white/15 font-latin text-xs font-bold text-white/95 tabular-nums"
                >
                  {safeImageIdx + 1} / {gallery.length}
                </div>
              )}
            </SmoothGalleryStage>

            {/* Clean Horizontal Thumbnail Strip */}
            {gallery.length > 0 && (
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
                      className={`relative w-24 sm:w-28 aspect-[16/10] shrink-0 snap-start rounded-xl overflow-hidden border-2 transition-all cursor-pointer ${
                        isActive
                          ? "border-navy-900 ring-2 ring-gold-500/40 shadow-sm"
                          : "border-border-subtle opacity-80 hover:opacity-100"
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
            )}
          </div>

          {/* Left in RTL: Vehicle Info, Color, Trim Selector, Specs Grid & WhatsApp CTA */}
          <div className="lg:col-span-5 bg-white rounded-2xl p-6 sm:p-7 border border-border-subtle shadow-[0_14px_40px_-14px_rgba(11,30,62,0.08)] space-y-5">
            {/* Top Badges + Model Title */}
            <div className="space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <span className="px-3 py-1 rounded-full bg-gold-100/90 border border-gold-500/35 text-xs font-extrabold text-gold-600">
                  {topBadgeLabel}
                </span>
                <span className="px-3 py-1 rounded-full bg-surface border border-border-subtle text-xs font-bold text-[#44474E]">
                  {getCarCategoryLabel(car.category)}
                </span>
              </div>

              <div className="pt-1 space-y-1">
                <p className="font-latin text-xs font-bold uppercase tracking-widest text-[#44474E]/75">
                  {car.brandEn} {car.model} • {car.year}
                </p>
                <h1 className="text-2xl sm:text-3xl font-extrabold text-navy-900 leading-tight">
                  {car.modelAr}
                </h1>
              </div>
            </div>

            {/* Price Box */}
            <div className="rounded-xl bg-surface/90 px-4 py-3.5 border border-border-subtle flex items-center justify-between gap-3">
              <span className="text-xs sm:text-sm font-bold text-[#44474E]">
                {car.hidePrice
                  ? "السعر النقدي"
                  : `سعر فئة (${selectedTrim?.name})`}
              </span>
              {car.hidePrice ? (
                <span className="text-base sm:text-lg font-extrabold text-navy-900">
                  السعر عند الطلب
                </span>
              ) : (
                <p className="font-latin text-2xl sm:text-3xl font-extrabold text-navy-900 tabular-nums">
                  {(selectedTrim?.price ?? car.startingPrice).toLocaleString(
                    "en-US"
                  )}{" "}
                  <span className="font-sans text-sm font-bold text-[#44474E]">
                    {car.currency}
                  </span>
                </p>
              )}
            </div>

            {/* Color Picker */}
            <div className="space-y-2.5">
              <div className="flex items-center gap-1.5 text-xs sm:text-sm">
                <span className="text-[#44474E] font-medium">
                  اللون المختار:
                </span>
                <span className="font-extrabold text-navy-900">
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
                      const nextGallery = getCarGalleryImages(car, color.name);
                      const matchIdx = nextGallery.findIndex(
                        (g) => g.url === color.image
                      );
                      setSlideDirection(matchIdx >= safeImageIdx ? 1 : -1);
                      setSelectedImageIdx(Math.max(0, matchIdx));
                    }}
                    aria-label={color.name}
                    style={{ backgroundColor: color.hex }}
                    className={`w-7 h-7 rounded-full border border-navy-900/20 cursor-pointer transition-transform ${
                      idx === selectedColorIdx
                        ? "ring-2 ring-gold-500 ring-offset-2 scale-110"
                        : "opacity-80 hover:opacity-100"
                    }`}
                  />
                ))}
              </div>
            </div>

            {/* Trim Segmented Picker */}
            <div className="space-y-2">
              <span className="text-xs font-bold text-[#44474E] block">
                {car.trims.length > 1 ? "اختر الفئة" : "الفئة المتوفرة"}
              </span>
              <div
                className={`p-1 rounded-xl bg-surface border border-border-subtle grid gap-1 ${
                  car.trims.length === 1
                    ? "grid-cols-1"
                    : car.trims.length === 2
                    ? "grid-cols-2"
                    : "grid-cols-3"
                }`}
              >
                {car.trims.map((trim, idx) => {
                  const isActive = idx === safeTrimIdx;
                  return (
                    <button
                      key={trim.name}
                      type="button"
                      onClick={() => setSelectedTrimIdx(idx)}
                      className={`py-2.5 px-3 rounded-lg text-xs sm:text-sm font-bold transition-all cursor-pointer ${
                        isActive
                          ? "bg-navy-900 text-white shadow-sm"
                          : "text-[#44474E] hover:text-navy-900"
                      }`}
                    >
                      {trim.name}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Technical Specs Mini Grid (engine and horsepower in separate tiles so
                both stay readable on narrow phones; an odd last tile spans the row) */}
            <div className="grid grid-cols-2 gap-2.5">
              {specTiles.map((tile, idx) => (
                <div
                  key={tile.label}
                  className={`p-3 rounded-xl bg-surface/80 border border-border-subtle flex items-center gap-2.5 ${
                    specTiles.length % 2 === 1 && idx === specTiles.length - 1
                      ? "col-span-2 justify-center text-center"
                      : ""
                  }`}
                >
                  <span className="w-8 h-8 rounded-lg bg-white border border-border-subtle flex items-center justify-center shrink-0">
                    {tile.icon}
                  </span>
                  <div className="min-w-0">
                    <span className="block text-[10px] font-semibold text-[#44474E]">
                      {tile.label}
                    </span>
                    <span
                      className={`block text-xs font-extrabold text-navy-900 leading-snug break-words ${
                        tile.latin ? "font-latin" : ""
                      }`}
                    >
                      {tile.value}
                    </span>
                  </div>
                </div>
              ))}
            </div>

            {/* Trim-specific WhatsApp CTA: only shown when there are several trims to
                choose from; with one trim the floating WhatsApp button covers it. */}
            {car.trims.length > 1 && (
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
                className="w-full inline-flex items-center justify-center gap-2.5 px-5 py-3.5 rounded-xl bg-navy-900 text-white hover:bg-navy-800 font-extrabold text-sm sm:text-base transition-colors shadow-md"
              >
                <MessageCircle className="w-5 h-5 text-gold-400 shrink-0" />
                <span>
                  {car.hidePrice
                    ? `اطلب سعر فئة (${selectedTrim?.name}) عبر واتساب`
                    : `احجز فئة (${selectedTrim?.name}) عبر واتساب`}
                </span>
              </a>
            )}
          </div>
        </div>

        {/* Middle Section: Selected Trim Key Features & Specifications */}
        <section className="space-y-5">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div className="space-y-1">
              <span className="text-xs font-bold text-gold-600 block">
                تجهيزات الفئة المختارة
              </span>
              <h2 className="text-xl sm:text-2xl font-extrabold text-navy-900">
                أبرز المزايا والمواصفات
              </h2>
            </div>

            {/* Warranty line only when the admin set one for this car. */}
            {car.warranty?.trim() && (
              <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#44474E]">
                <ShieldCheck className="w-4 h-4 text-gold-600 shrink-0" />
                <span>{car.warranty}</span>
              </div>
            )}
          </div>

          {(car.featuresTitle?.trim() || car.description?.trim()) && (
            <div className="rounded-2xl bg-white p-5 border border-border-subtle space-y-1.5 shadow-sm">
              {car.featuresTitle?.trim() && (
                <h3 className="text-sm sm:text-base font-extrabold text-navy-900">
                  {car.featuresTitle}
                </h3>
              )}
              {car.description?.trim() && (
                <p className="text-xs sm:text-sm text-[#44474E] leading-relaxed whitespace-pre-line">
                  {car.description}
                </p>
              )}
            </div>
          )}

          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            {featureCards.map((card) => {
              const Icon = card.icon;
              return (
                <div
                  key={card.key}
                  className="bg-white rounded-2xl border border-border-subtle p-5 sm:p-6 shadow-[0_8px_28px_-12px_rgba(11,30,62,0.06)] flex flex-col"
                >
                  <div className="flex items-center gap-2.5 pb-3.5 mb-4 border-b border-border-subtle">
                    <span className="w-8 h-8 rounded-lg bg-surface border border-border-subtle flex items-center justify-center shrink-0">
                      <Icon className="w-4 h-4 text-gold-600" />
                    </span>
                    <h3 className="text-base font-extrabold text-navy-900">
                      {card.title}
                    </h3>
                  </div>

                  {card.items.length > 0 ? (
                    <ul className="space-y-3 text-xs sm:text-sm text-[#44474E]">
                      {card.items.map((item) => (
                        <li key={item} className="flex items-start gap-2.5">
                          <span className="w-4 h-4 rounded-full border border-gold-500/50 bg-gold-100/40 flex items-center justify-center shrink-0 mt-0.5">
                            <Check className="w-2.5 h-2.5 text-gold-600 stroke-[2.5]" />
                          </span>
                          <span className="leading-snug font-medium text-navy-900/90">
                            {item}
                          </span>
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <p className="text-xs text-[#44474E]/75">
                      مجهزة وفق معايير السلامة والجودة القياسية للفئة.
                    </p>
                  )}
                </div>
              );
            })}
          </div>
        </section>

        {/* Bottom Section: Available Trims Comparison Table (Only shown when > 1 trim) */}
        {TRIM_COMPARISON_ENABLED && car.trims.length > 1 && (
          <section className="space-y-5">
            <div className="flex flex-wrap items-end justify-between gap-3">
              <div className="space-y-1">
                <span className="text-xs font-bold text-gold-600 block">
                  اختر الأنسب لك
                </span>
                <h2 className="text-xl sm:text-2xl font-extrabold text-navy-900">
                  مقارنة الفئات المتوفرة
                </h2>
              </div>

              <span className="text-xs font-semibold text-[#44474E]">
                مقارنة سريعة لأهم الفروقات بين الفئات
              </span>
            </div>

            <TrimComparisonTable
              car={car}
              selectedColorName={selectedColor?.name}
              activeTrimIdx={safeTrimIdx}
              onSelectTrim={setSelectedTrimIdx}
              variant="editorial"
            />
          </section>
        )}
      </div>
    </div>
  );
}
