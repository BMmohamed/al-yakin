"use client";

import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { ArrowLeftRight, Check, ExternalLink, MessageCircle } from "lucide-react";
import { FadeUp } from "@/components/common/Motion";
import { logInquiryFromSite, useShowroomStore } from "@/lib/showroomStore";
import {
  formatCarSpecsSummary,
  getCarInquiryWhatsAppUrl,
} from "@/lib/whatsapp";
import { getCarCategoryLabel } from "@/types/car";

type Better = "A" | "B" | null;

/** First number in a spec string, e.g. "254 حصان" → 254. */
function parseNumber(value: string, pattern = /(\d[\d,]*)/): number | null {
  const match = value.match(pattern);
  if (!match) return null;
  const n = Number(match[1].replace(/,/g, ""));
  return Number.isFinite(n) ? n : null;
}

/** Which side wins; null when either value is unknown or they tie. */
function pickBetter(a: number | null, b: number | null, higherWins = true): Better {
  if (a === null || b === null || a === b) return null;
  return a > b === higherWins ? "A" : "B";
}

function BestBadge() {
  return (
    <span className="inline-flex items-center gap-0.5 rounded-full bg-gold-500 px-1.5 py-0.5 text-[9px] font-bold text-white font-sans">
      <Check className="w-2.5 h-2.5" />
      الأفضل
    </span>
  );
}

export function CompareTwoCarsSection() {
  const { cars, homepage } = useShowroomStore();
  const visibleCars = cars.filter((c) => c.isVisible);

  const [carAId, setCarAId] = useState(
    visibleCars[0]?.id ?? "car-jetour-t2-2026"
  );
  const [carBId, setCarBId] = useState(
    visibleCars[1]?.id ?? visibleCars[0]?.id ?? "car-geely-monjaro-2026"
  );
  const [trimAIdx, setTrimAIdx] = useState(0);
  const [trimBIdx, setTrimBIdx] = useState(0);

  if (visibleCars.length < 2) {
    return null;
  }

  const carA = visibleCars.find((c) => c.id === carAId) ?? visibleCars[0];
  const carB = visibleCars.find((c) => c.id === carBId) ?? visibleCars[1];

  const trimA = carA.trims[trimAIdx] ?? carA.trims[0];
  const trimB = carB.trims[trimBIdx] ?? carB.trims[0];

  const priceA = trimA?.price ?? carA.startingPrice;
  const priceB = trimB?.price ?? carB.startingPrice;
  const priceDiff = Math.abs(priceA - priceB);

  const handleSwap = () => {
    setCarAId(carB.id);
    setCarBId(carA.id);
    setTrimAIdx(trimBIdx);
    setTrimBIdx(trimAIdx);
  };

  const whatsappA = getCarInquiryWhatsAppUrl({
    brand: carA.brand,
    model: carA.model,
    year: carA.year,
    trim: trimA?.name,
    color: carA.colors[0]?.name,
    price: priceA,
    currency: carA.currency,
    hidePrice: carA.hidePrice,
    specsSummary: formatCarSpecsSummary(carA.specs),
    phone: homepage.whatsappNumber,
  });

  const whatsappB = getCarInquiryWhatsAppUrl({
    brand: carB.brand,
    model: carB.model,
    year: carB.year,
    trim: trimB?.name,
    color: carB.colors[0]?.name,
    price: priceB,
    currency: carB.currency,
    hidePrice: carB.hidePrice,
    specsSummary: formatCarSpecsSummary(carB.specs),
    phone: homepage.whatsappNumber,
  });

  const bothPricesShown = !carA.hidePrice && !carB.hidePrice;
  const betterPrice: Better = bothPricesShown
    ? pickBetter(priceA, priceB, false)
    : null;

  const inquireA = () =>
    logInquiryFromSite({
      carName: carA.modelAr,
      carId: carA.id,
      colorAndTrim: `${carA.colors[0]?.name ?? ""} — ${trimA?.name ?? ""}`,
      price: carA.hidePrice ? undefined : priceA,
      currency: carA.currency,
      source: "مقارنة سيارتين",
    });

  const inquireB = () =>
    logInquiryFromSite({
      carName: carB.modelAr,
      carId: carB.id,
      colorAndTrim: `${carB.colors[0]?.name ?? ""} — ${trimB?.name ?? ""}`,
      price: carB.hidePrice ? undefined : priceB,
      currency: carB.currency,
      source: "مقارنة سيارتين",
    });

  const yearsPattern = /(\d+)\s*سن/;

  const specRows: {
    label: string;
    valueA: string;
    valueB: string;
    latin?: boolean;
    better?: Better;
  }[] =
    [
      {
        label: "الماركة والتصنيف",
        valueA: `${carA.brand} • ${getCarCategoryLabel(carA.category)}`,
        valueB: `${carB.brand} • ${getCarCategoryLabel(carB.category)}`,
      },
      {
        label: "المحرك",
        valueA: carA.specs.engine,
        valueB: carB.specs.engine,
        latin: true,
      },
      {
        label: "القوة الحصانية",
        valueA: carA.specs.horsepower,
        valueB: carB.specs.horsepower,
        better: pickBetter(
          parseNumber(carA.specs.horsepower),
          parseNumber(carB.specs.horsepower)
        ),
      },
      {
        label: "ناقل الحركة",
        valueA: carA.specs.transmission,
        valueB: carB.specs.transmission,
      },
      {
        label: "نوع الوقود",
        valueA: carA.specs.fuel,
        valueB: carB.specs.fuel,
      },
      {
        label: "نظام الدفع",
        valueA: carA.specs.driveType,
        valueB: carB.specs.driveType,
      },
      // Hide the warranty row when neither car has a warranty.
      ...(carA.warranty.trim() || carB.warranty.trim()
        ? [
            {
              label: "الضمان",
              valueA: carA.warranty.trim() || "بدون ضمان",
              valueB: carB.warranty.trim() || "بدون ضمان",
              better: pickBetter(
                carA.warranty.trim()
                  ? parseNumber(carA.warranty, yearsPattern)
                  : 0,
                carB.warranty.trim()
                  ? parseNumber(carB.warranty, yearsPattern)
                  : 0
              ),
            },
          ]
        : []),
    ];

  return (
    <section
      id="compare-cars"
      aria-labelledby="compare-two-cars-heading"
      className="py-16 lg:py-20 bg-white bg-pattern border-y border-border-subtle"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
        <FadeUp className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div className="space-y-2">
            <div className="flex items-center gap-3">
              <span className="w-10 h-0.5 bg-gold-500 rounded-full" />
              <span className="text-sm font-bold text-gold-600">
                مقارنة مباشرة لاتخاذ القرار الأفضل
              </span>
            </div>
            <h2
              id="compare-two-cars-heading"
              className="text-2xl sm:text-3xl lg:text-4xl font-extrabold text-navy-900"
            >
              قارن بين سيارتين جنباً إلى جنب
            </h2>
          </div>

          <p className="text-sm sm:text-base text-[#44474E] max-w-md leading-relaxed">
            اختر أي سيارتين من أسطول اليقين وحدد الفئة المناسبة لمقارنة السعر
            والقوة والتجهيزات في جدول واحد.
          </p>
        </FadeUp>

        {/* Dual Vehicle Selectors */}
        <div className="bg-surface rounded-2xl p-4 sm:p-6 border border-border-subtle grid grid-cols-1 lg:grid-cols-11 gap-4 items-end">
          {/* Vehicle A Selector */}
          <div className="lg:col-span-5 grid grid-cols-1 sm:grid-cols-3 gap-2.5">
            <label className="sm:col-span-2 flex flex-col gap-1.5">
              <span className="text-xs font-bold text-navy-900">
                السيارة الأولى
              </span>
              <select
                value={carA.id}
                onChange={(e) => {
                  setCarAId(e.target.value);
                  setTrimAIdx(0);
                }}
                className="h-11 rounded-lg bg-white border border-border-subtle text-navy-900 text-sm font-bold px-3 focus:outline-none focus:border-gold-500"
              >
                {visibleCars.map((car) => (
                  <option key={car.id} value={car.id}>
                    {car.modelAr} ({car.year})
                  </option>
                ))}
              </select>
            </label>

            <label className="flex flex-col gap-1.5">
              <span className="text-xs font-bold text-[#44474E]">الفئة</span>
              <select
                value={trimAIdx}
                onChange={(e) => setTrimAIdx(Number(e.target.value))}
                className="h-11 rounded-lg bg-white border border-border-subtle text-navy-900 text-sm font-semibold px-3 focus:outline-none focus:border-gold-500"
              >
                {carA.trims.map((trim, idx) => (
                  <option key={trim.name} value={idx}>
                    {trim.name}
                  </option>
                ))}
              </select>
            </label>
          </div>

          {/* Swap Button */}
          <div className="lg:col-span-1 flex justify-center">
            <button
              type="button"
              onClick={handleSwap}
              aria-label="تبديل السيارتين"
              title="تبديل السيارتين"
              className="w-11 h-11 rounded-xl bg-navy-900 text-gold-400 border border-gold-500/50 hover:bg-navy-800 flex items-center justify-center transition-colors cursor-pointer"
            >
              <ArrowLeftRight className="w-4 h-4" />
            </button>
          </div>

          {/* Vehicle B Selector */}
          <div className="lg:col-span-5 grid grid-cols-1 sm:grid-cols-3 gap-2.5">
            <label className="sm:col-span-2 flex flex-col gap-1.5">
              <span className="text-xs font-bold text-navy-900">
                السيارة الثانية
              </span>
              <select
                value={carB.id}
                onChange={(e) => {
                  setCarBId(e.target.value);
                  setTrimBIdx(0);
                }}
                className="h-11 rounded-lg bg-white border border-border-subtle text-navy-900 text-sm font-bold px-3 focus:outline-none focus:border-gold-500"
              >
                {visibleCars.map((car) => (
                  <option key={car.id} value={car.id}>
                    {car.modelAr} ({car.year})
                  </option>
                ))}
              </select>
            </label>

            <label className="flex flex-col gap-1.5">
              <span className="text-xs font-bold text-[#44474E]">الفئة</span>
              <select
                value={trimBIdx}
                onChange={(e) => setTrimBIdx(Number(e.target.value))}
                className="h-11 rounded-lg bg-white border border-border-subtle text-navy-900 text-sm font-semibold px-3 focus:outline-none focus:border-gold-500"
              >
                {carB.trims.map((trim, idx) => (
                  <option key={trim.name} value={idx}>
                    {trim.name}
                  </option>
                ))}
              </select>
            </label>
          </div>
        </div>

        {/* Comparison — mobile: two columns, spec name above the values */}
        <div className="md:hidden rounded-2xl border border-border-subtle bg-white shadow-[0_14px_40px_-14px_rgba(11,30,62,0.08)]">
          {/* top = mobile navbar height (logo row + links row) */}
          <div className="sticky top-[113px] z-20 rounded-t-2xl bg-navy-900 text-white border-b border-gold-500/30">
            <div className="grid grid-cols-2 divide-x divide-x-reverse divide-white/10">
              {[
                { car: carA, trim: trimA, price: priceA, whatsapp: whatsappA, side: "A" as const },
                { car: carB, trim: trimB, price: priceB, whatsapp: whatsappB, side: "B" as const },
              ].map((slot) => (
                <div key={slot.side} className="p-3 space-y-2 min-w-0">
                  <div className="relative h-16 w-full rounded-lg overflow-hidden bg-navy-800 border border-gold-500/30">
                    <Image
                      src={slot.car.colors[0]?.image ?? "/images/cars/jetour-t2.jpg"}
                      alt={slot.car.modelAr}
                      fill
                      sizes="50vw"
                      unoptimized={/^(data:|https?:)/i.test(
                        slot.car.colors[0]?.image ?? ""
                      )}
                      className="object-cover"
                    />
                  </div>
                  <div className="min-w-0">
                    <Link
                      href={`/cars/${slot.car.slug}`}
                      className="block truncate text-sm font-extrabold text-white hover:text-gold-400 transition-colors"
                    >
                      {slot.car.modelAr}
                    </Link>
                    <span className="block truncate text-[10px] text-white/70">
                      فئة {slot.trim?.name}
                    </span>
                  </div>
                  {slot.car.hidePrice ? (
                    <a
                      href={slot.whatsapp}
                      target="_blank"
                      rel="noopener noreferrer"
                      onClick={slot.side === "A" ? inquireA : inquireB}
                      className="inline-flex items-center gap-1 px-2 py-1 rounded-full bg-gold-500/20 border border-gold-500/45 text-gold-400 text-[10px] font-bold"
                    >
                      <MessageCircle className="w-3 h-3 shrink-0" />
                      <span>اطلب السعر</span>
                    </a>
                  ) : (
                    <div>
                      <span className="font-latin text-base font-extrabold text-gold-400 tabular-nums">
                        {slot.price.toLocaleString("en-US")}{" "}
                        <span className="font-sans text-[10px] font-bold text-white">
                          {slot.car.currency}
                        </span>
                      </span>
                      {betterPrice === slot.side && (
                        <span className="block text-[10px] font-bold text-gold-400">
                          ✓ الأقل سعراً
                        </span>
                      )}
                    </div>
                  )}
                </div>
              ))}
            </div>
            {bothPricesShown && priceDiff > 0 && (
              <div className="px-3 py-1.5 text-center text-[11px] font-semibold text-white/85 bg-navy-800 border-t border-gold-500/20">
                فرق السعر:{" "}
                <span className="font-latin text-gold-400 tabular-nums">
                  {priceDiff.toLocaleString("en-US")}
                </span>{" "}
                $
              </div>
            )}
          </div>

          <div className="divide-y divide-border-subtle">
            {specRows.map((row) => (
              <div key={row.label} className="px-3 py-2.5">
                <p className="text-center text-[11px] font-bold text-[#44474E] mb-1.5">
                  {row.label}
                </p>
                <div className="grid grid-cols-2 gap-2">
                  {(["A", "B"] as const).map((side) => (
                    <div
                      key={side}
                      className={`rounded-lg px-2 py-1.5 text-center text-xs font-semibold leading-snug break-words ${
                        row.latin ? "font-latin" : ""
                      } ${
                        row.better === side
                          ? "bg-gold-100/70 text-gold-600 ring-1 ring-gold-500/40"
                          : "text-navy-900"
                      }`}
                    >
                      {side === "A" ? row.valueA : row.valueB}
                      {row.better === side && (
                        <span className="block mt-0.5">
                          <BestBadge />
                        </span>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            ))}

            <div className="px-3 py-2.5">
              <p className="text-center text-[11px] font-bold text-[#44474E] mb-1.5">
                أبرز تجهيزات الفئة
              </p>
              <div className="grid grid-cols-2 gap-2">
                {[trimA, trimB].map((trim, idx) => (
                  <ul key={idx} className="space-y-1.5 text-[11px] text-navy-900">
                    {(trim?.features ?? []).slice(0, 4).map((feat) => (
                      <li key={feat} className="flex items-start gap-1.5">
                        <Check className="w-3 h-3 text-gold-600 shrink-0 mt-0.5" />
                        <span>{feat}</span>
                      </li>
                    ))}
                  </ul>
                ))}
              </div>
            </div>

            <div className="p-3 grid grid-cols-2 gap-2 bg-surface rounded-b-2xl">
              {[
                { car: carA, href: whatsappA, onClick: inquireA },
                { car: carB, href: whatsappB, onClick: inquireB },
              ].map((cta, idx) => (
                <a
                  key={idx}
                  href={cta.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={cta.onClick}
                  className="inline-flex items-center justify-center gap-1.5 px-2 py-2.5 rounded-xl bg-navy-900 text-white border border-gold-500/60 text-[11px] font-bold min-w-0"
                >
                  <MessageCircle className="w-3.5 h-3.5 text-gold-400 shrink-0" />
                  <span className="text-center leading-tight">استفسر عن {cta.car.modelAr}</span>
                </a>
              ))}
            </div>
          </div>
        </div>

        {/* Comparison Table — tablet and desktop */}
        <div className="hidden md:block overflow-x-auto rounded-2xl border border-border-subtle shadow-[0_14px_40px_-14px_rgba(11,30,62,0.08)]">
          <table className="w-full min-w-[680px] text-right border-collapse bg-white">
            <thead>
              <tr className="bg-navy-900 text-white border-b border-gold-500/30">
                <th className="p-5 w-1/5 text-xs font-bold text-gold-400 align-top">
                  <div className="space-y-2">
                    <span className="block">المواصفة / الفئة</span>
                    {!carA.hidePrice && !carB.hidePrice && priceDiff > 0 && (
                      <span className="inline-block px-2.5 py-1 rounded-md bg-navy-800 border border-gold-500/35 text-[11px] font-semibold text-white/90">
                        فرق السعر:{" "}
                        <span className="font-latin text-gold-400 tabular-nums">
                          {priceDiff.toLocaleString("en-US")}
                        </span>{" "}
                        $
                      </span>
                    )}
                  </div>
                </th>

                {[
                  { car: carA, trim: trimA, price: priceA },
                  { car: carB, trim: trimB, price: priceB },
                ].map((slot, i) => (
                  <th key={`${slot.car.id}-${i}`} className="p-5 w-2/5">
                    <div className="space-y-3">
                      <div className="relative h-40 w-full rounded-xl overflow-hidden bg-navy-800 border border-gold-500/30">
                        <Image
                          src={
                            slot.car.colors[0]?.image ??
                            "/images/cars/jetour-t2.jpg"
                          }
                          alt={slot.car.modelAr}
                          fill
                          sizes="(max-width: 1024px) 50vw, 35vw"
                          unoptimized={/^(data:|https?:)/i.test(
                            slot.car.colors[0]?.image ?? ""
                          )}
                          className="object-cover"
                        />
                      </div>
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <p className="font-latin text-[11px] font-bold text-gold-400 uppercase tracking-wider">
                            {slot.car.brandEn} {slot.car.model}
                          </p>
                          <Link
                            href={`/cars/${slot.car.slug}`}
                            className="text-base sm:text-lg font-extrabold text-white hover:text-gold-400 transition-colors inline-flex items-center gap-1.5"
                          >
                            <span>{slot.car.modelAr}</span>
                            <ExternalLink className="w-3.5 h-3.5 text-gold-400" />
                          </Link>
                        </div>
                        <div className="text-left">
                          <span className="text-[11px] text-white/70 block">
                            فئة {slot.trim?.name}
                          </span>
                          {slot.car.hidePrice ? (
                            <a
                              href={slot.car.id === carA.id ? whatsappA : whatsappB}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1 px-2.5 py-1 mt-1 rounded-full bg-gold-500/20 border border-gold-500/45 text-gold-400 hover:bg-gold-500 hover:text-navy-900 text-[11px] font-bold transition-colors"
                            >
                              <MessageCircle className="w-3 h-3 shrink-0" />
                              <span>اطلب السعر</span>
                            </a>
                          ) : (
                            <span className="font-latin text-xl font-extrabold text-gold-400 tabular-nums">
                              {slot.price.toLocaleString("en-US")}{" "}
                              <span className="font-sans text-xs font-bold text-white">
                                {slot.car.currency}
                              </span>
                            </span>
                          )}
                          {betterPrice === (i === 0 ? "A" : "B") && (
                            <span className="block mt-1 text-[10px] font-bold text-gold-400">
                              ✓ الأقل سعراً
                            </span>
                          )}
                        </div>
                      </div>
                    </div>
                  </th>
                ))}
              </tr>
            </thead>

            <tbody className="divide-y divide-border-subtle text-xs sm:text-sm">
              {specRows.map((row, idx) => (
                <tr
                  key={row.label}
                  className={idx % 2 === 0 ? "bg-white" : "bg-surface/65"}
                >
                  <td className="p-4 font-bold text-navy-900">{row.label}</td>
                  {(["A", "B"] as const).map((side) => (
                    <td
                      key={side}
                      className={`p-4 font-semibold ${
                        row.latin ? "font-latin" : ""
                      } ${
                        row.better === side
                          ? "bg-gold-100/70 text-gold-600"
                          : "text-[#2C313A]"
                      }`}
                    >
                      <span className="inline-flex items-center gap-1.5">
                        {side === "A" ? row.valueA : row.valueB}
                        {row.better === side && <BestBadge />}
                      </span>
                    </td>
                  ))}
                </tr>
              ))}

              {/* Key Trim Features Row */}
              <tr className="bg-white align-top">
                <td className="p-4 font-bold text-navy-900">
                  أبرز تجهيزات الفئة
                </td>
                {[trimA, trimB].map((trim, idx) => (
                  <td key={idx} className="p-4">
                    <ul className="space-y-1.5 text-xs text-navy-900">
                      {(trim?.features ?? []).slice(0, 4).map((feat) => (
                        <li key={feat} className="flex items-start gap-2">
                          <Check className="w-3.5 h-3.5 text-gold-600 shrink-0 mt-0.5" />
                          <span>{feat}</span>
                        </li>
                      ))}
                    </ul>
                  </td>
                ))}
              </tr>

              {/* WhatsApp CTAs Row */}
              <tr className="bg-surface">
                <td className="p-4 font-bold text-navy-900">طلب عرض سعر</td>
                <td className="p-4">
                  <a
                    href={whatsappA}
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={inquireA}
                    className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-navy-900 text-white border border-gold-500/60 hover:bg-navy-800 text-xs font-bold transition-colors"
                  >
                    <MessageCircle className="w-4 h-4 text-gold-400" />
                    <span>
                      {carA.hidePrice
                        ? `اطلب سعر ${carA.modelAr}`
                        : `استفسر عن ${carA.modelAr}`}
                    </span>
                  </a>
                </td>
                <td className="p-4">
                  <a
                    href={whatsappB}
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={inquireB}
                    className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-navy-900 text-white border border-gold-500/60 hover:bg-navy-800 text-xs font-bold transition-colors"
                  >
                    <MessageCircle className="w-4 h-4 text-gold-400" />
                    <span>استفسر عن {carB.modelAr}</span>
                  </a>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </section>
  );
}
