"use client";

import { useState } from "react";
import { Check, MessageCircle, SlidersHorizontal, Sparkles, X } from "lucide-react";
import { logInquiryFromSite, useShowroomStore } from "@/lib/showroomStore";
import {
  formatCarSpecsSummary,
  getCarInquiryWhatsAppUrl,
} from "@/lib/whatsapp";
import type { Car, CarComparisonRow, ComparisonCellValue } from "@/types/car";

interface TrimComparisonTableProps {
  car: Car;
  selectedColorName?: string;
  activeTrimIdx?: number;
  onSelectTrim?: (idx: number) => void;
  variant?: "dark" | "light";
  hideWhatsAppCta?: boolean;
}

function getTrimBadge(idx: number, total: number): string | null {
  if (idx === total - 1) return "أعلى تجهيز";
  if (idx === 1 && total >= 3) return "الأكثر طلباً";
  return null;
}

function areAllValuesEqual(values: ComparisonCellValue[]): boolean {
  if (values.length <= 1) return true;
  return values.every((v) => v === values[0]);
}

function buildFallbackRows(car: Car): CarComparisonRow[] {
  const uniqueFeatures = Array.from(
    new Set(car.trims.flatMap((t) => t.features))
  );
  return uniqueFeatures.map((feature) => ({
    label: feature,
    values: car.trims.map((t) => t.features.includes(feature)) as [
      ComparisonCellValue,
      ComparisonCellValue,
      ComparisonCellValue,
    ],
  }));
}

export function TrimComparisonTable({
  car,
  selectedColorName,
  activeTrimIdx,
  onSelectTrim,
  variant = "dark",
  hideWhatsAppCta = false,
}: TrimComparisonTableProps) {
  const [differencesOnly, setDifferencesOnly] = useState(false);
  const { homepage } = useShowroomStore();

  const isDark = variant === "dark";
  const allRows =
    car.comparisonRows && car.comparisonRows.length > 0
      ? car.comparisonRows
      : buildFallbackRows(car);

  const visibleRows = differencesOnly
    ? allRows.filter((row) =>
        !areAllValuesEqual(row.values.slice(0, car.trims.length))
      )
    : allRows;

  return (
    <div className="space-y-4">
      {/* Top Toolbar: Legend + "Differences Only" Filter */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-3 text-xs">
          <span
            className={`inline-flex items-center gap-1.5 font-semibold ${
              isDark ? "text-white/85" : "text-navy-900"
            }`}
          >
            <span className="inline-flex items-center justify-center w-5 h-5 rounded-full bg-emerald-500/20 text-emerald-400">
              <Check className="w-3.5 h-3.5 text-emerald-500" aria-hidden="true" />
            </span>
            متوفر
          </span>

          <span
            className={`inline-flex items-center gap-1.5 font-semibold ${
              isDark ? "text-white/75" : "text-[#44474E]"
            }`}
          >
            <span
              className={`inline-flex items-center justify-center w-5 h-5 rounded-full ${
                isDark ? "bg-white/10" : "bg-surface-muted"
              }`}
            >
              <X
                className={`w-3.5 h-3.5 ${
                  isDark ? "text-rose-400/80" : "text-rose-500/80"
                }`}
                aria-hidden="true"
              />
            </span>
            غير متوفر
          </span>

          <span
            className={`inline-flex items-center gap-1.5 font-semibold ${
              isDark ? "text-gold-400" : "text-gold-600"
            }`}
          >
            <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
            فرق بين الفئات
          </span>
        </div>

        {/* Toggle Show Differences Only */}
        <button
          type="button"
          onClick={() => setDifferencesOnly((prev) => !prev)}
          aria-pressed={differencesOnly}
          className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs font-bold border transition-colors cursor-pointer w-fit ${
            differencesOnly
              ? "bg-gold-500 text-navy-900 border-gold-400"
              : isDark
              ? "bg-navy-800 text-white/90 border-gold-500/35 hover:border-gold-400"
              : "bg-surface text-navy-900 border-border-subtle hover:border-gold-500"
          }`}
        >
          <SlidersHorizontal className="w-3.5 h-3.5" aria-hidden="true" />
          <span>
            {differencesOnly ? "عرض جميع المواصفات" : "إظهار الفروقات فقط"}
          </span>
        </button>
      </div>

      {/* Responsive Side-by-Side Comparison Table */}
      <div
        className={`overflow-x-auto rounded-2xl border ${
          isDark
            ? "border-gold-500/30 bg-navy-800/70"
            : "border-border-subtle bg-white"
        }`}
      >
        <table className="w-full min-w-[640px] border-collapse text-right">
          <thead>
            <tr
              className={
                isDark
                  ? "bg-navy-900/85 border-b border-gold-500/30"
                  : "bg-navy-900 text-white border-b border-gold-500/40"
              }
            >
              <th
                scope="col"
                className={`sticky right-0 z-10 px-4 sm:px-5 py-4 text-xs sm:text-sm font-bold align-bottom min-w-[165px] ${
                  isDark ? "bg-navy-900 text-gold-400" : "bg-navy-900 text-gold-400"
                }`}
              >
                المواصفة / الميزة
              </th>

              {car.trims.map((trim, idx) => {
                const isSelected = activeTrimIdx === idx;
                const badge = getTrimBadge(idx, car.trims.length);
                return (
                  <th
                    key={trim.name}
                    scope="col"
                    onClick={() => onSelectTrim?.(idx)}
                    className={`px-3 sm:px-4 py-4 text-center align-bottom transition-colors ${
                      onSelectTrim ? "cursor-pointer" : ""
                    } ${
                      isSelected
                        ? "bg-gold-500/15 border-x border-gold-500/40"
                        : ""
                    }`}
                  >
                    <div className="flex flex-col items-center gap-1.5">
                      {badge ? (
                        <span className="px-2.5 py-0.5 rounded-full bg-gold-500 text-navy-900 text-[10px] font-extrabold">
                          {badge}
                        </span>
                      ) : (
                        <span className="h-4" aria-hidden="true" />
                      )}
                      <span className="text-sm sm:text-base font-extrabold text-white">
                        {trim.name}
                      </span>
                      {car.hidePrice ? (
                        <a
                          href={getCarInquiryWhatsAppUrl({
                            brand: car.brand,
                            model: car.model,
                            year: car.year,
                            trim: trim.name,
                            color: selectedColorName ?? car.colors[0]?.name,
                            currency: car.currency,
                            hidePrice: true,
                            specsSummary: formatCarSpecsSummary(car.specs),
                            phone: homepage.whatsappNumber,
                          })}
                          target="_blank"
                          rel="noopener noreferrer"
                          onClick={(e) => {
                            e.stopPropagation();
                            logInquiryFromSite({
                              carName: car.modelAr,
                              carId: car.id,
                              colorAndTrim: `${selectedColorName ?? car.colors[0]?.name ?? ""} — ${trim.name}`,
                              currency: car.currency,
                              source: "جدول مقارنة الفئات (طلب سعر)",
                            });
                          }}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-gold-500/15 border border-gold-500/45 text-gold-400 hover:bg-gold-500 hover:text-navy-900 text-[11px] font-bold transition-colors"
                        >
                          <MessageCircle className="w-3 h-3 shrink-0" />
                          <span>اطلب السعر</span>
                        </a>
                      ) : (
                        <span className="font-latin text-base sm:text-lg font-extrabold text-gold-400 tabular-nums">
                          {trim.price.toLocaleString("en-US")}{" "}
                          <span className="font-sans text-[11px] font-bold text-white/85">
                            {car.currency}
                          </span>
                        </span>
                      )}
                    </div>
                  </th>
                );
              })}
            </tr>
          </thead>

          <tbody
            className={
              isDark
                ? "divide-y divide-gold-500/15"
                : "divide-y divide-border-subtle"
            }
          >
            {visibleRows.map((row, rowIdx) => {
              const hasDiff = !areAllValuesEqual(row.values);
              return (
                <tr
                  key={row.label}
                  className={
                    isDark
                      ? rowIdx % 2 === 0
                        ? "bg-navy-800/40 hover:bg-navy-800/80 transition-colors"
                        : "bg-navy-900/35 hover:bg-navy-800/80 transition-colors"
                      : rowIdx % 2 === 0
                      ? "bg-white hover:bg-surface transition-colors"
                      : "bg-surface/60 hover:bg-surface transition-colors"
                  }
                >
                  {/* Sticky Spec Label Column */}
                  <th
                    scope="row"
                    className={`sticky right-0 z-10 px-4 sm:px-5 py-3.5 text-xs sm:text-sm font-bold ${
                      isDark
                        ? "bg-navy-900/95 text-white border-l border-gold-500/15"
                        : "bg-white text-navy-900 border-l border-border-subtle"
                    }`}
                  >
                    <div className="flex items-center gap-2">
                      <span>{row.label}</span>
                      {hasDiff && (
                        <span
                          title="تختلف بين الفئات"
                          className={`px-1.5 py-0.5 rounded text-[10px] font-bold shrink-0 ${
                            isDark
                              ? "bg-gold-500/20 text-gold-400"
                              : "bg-gold-100 text-gold-600"
                          }`}
                        >
                          فرق
                        </span>
                      )}
                    </div>
                  </th>

                  {/* Trim Values */}
                  {row.values.slice(0, car.trims.length).map((val, colIdx) => {
                    const isSelectedCol = activeTrimIdx === colIdx;
                    return (
                      <td
                        key={`${row.label}-${colIdx}`}
                        onClick={() => onSelectTrim?.(colIdx)}
                        className={`px-3 sm:px-4 py-3.5 text-center text-xs sm:text-sm align-middle ${
                          onSelectTrim ? "cursor-pointer" : ""
                        } ${
                          isSelectedCol
                            ? isDark
                              ? "bg-gold-500/10"
                              : "bg-gold-100/35"
                            : ""
                        }`}
                      >
                        {typeof val === "boolean" ? (
                          val ? (
                            <span
                              className="inline-flex items-center justify-center w-7 h-7 rounded-full bg-emerald-500/18 border border-emerald-500/40 text-emerald-500"
                              aria-label="متوفر"
                            >
                              <Check className="w-4 h-4 stroke-[2.5]" />
                            </span>
                          ) : (
                            <span
                              className={`inline-flex items-center justify-center w-7 h-7 rounded-full border ${
                                isDark
                                  ? "bg-white/5 border-white/10 text-rose-400/75"
                                  : "bg-surface border-border-subtle text-rose-500/75"
                              }`}
                              aria-label="غير متوفر"
                            >
                              <X className="w-4 h-4 stroke-[2.2]" />
                            </span>
                          )
                        ) : (
                          <span
                            className={`font-semibold leading-snug inline-block ${
                              hasDiff
                                ? isDark
                                  ? "text-gold-400 font-bold"
                                  : "text-navy-900 font-bold"
                                : isDark
                                ? "text-white/80"
                                : "text-[#44474E]"
                            }`}
                          >
                            {val}
                          </span>
                        )}
                      </td>
                    );
                  })}
                </tr>
              );
            })}
          </tbody>

          {/* Bottom Direct WhatsApp Booking Row Per Trim */}
          {!hideWhatsAppCta && (
            <tfoot>
            <tr
              className={
                isDark
                  ? "bg-navy-900/75 border-t border-gold-500/30"
                  : "bg-surface border-t border-border-subtle"
              }
            >
              <td
                className={`sticky right-0 z-10 px-4 sm:px-5 py-4 text-xs font-bold ${
                  isDark
                    ? "bg-navy-900 text-white/75 border-l border-gold-500/15"
                    : "bg-surface text-[#44474E] border-l border-border-subtle"
                }`}
              >
                حجز مباشر عبر واتساب
              </td>

              {car.trims.map((trim, idx) => {
                const chosenColor = selectedColorName ?? car.colors[0]?.name;
                const waUrl = getCarInquiryWhatsAppUrl({
                  brand: car.brand,
                  model: car.model,
                  year: car.year,
                  trim: trim.name,
                  color: chosenColor,
                  price: trim.price,
                  currency: car.currency,
                  hidePrice: car.hidePrice,
                  specsSummary: formatCarSpecsSummary(car.specs),
                  phone: homepage.whatsappNumber,
                });

                return (
                  <td key={`cta-${trim.name}`} className="px-3 py-4 text-center">
                    <a
                      href={waUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      onClick={() =>
                        logInquiryFromSite({
                          carName: car.modelAr,
                          carId: car.id,
                          colorAndTrim: `${chosenColor ?? ""} — ${trim.name}`,
                          price: car.hidePrice ? undefined : trim.price,
                          currency: car.currency,
                          source: "جدول مقارنة الفئات",
                        })
                      }
                      className={`inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-bold transition-colors whitespace-nowrap ${
                        idx === car.trims.length - 1
                          ? "bg-gold-500 text-navy-900 hover:bg-gold-400"
                          : isDark
                          ? "bg-navy-800 text-white border border-gold-500/45 hover:border-gold-400"
                          : "bg-navy-900 text-white hover:bg-navy-800"
                      }`}
                    >
                      <MessageCircle className="w-3.5 h-3.5 shrink-0" />
                      <span>
                        {car.hidePrice
                          ? `اطلب سعر ${trim.name}`
                          : `احجز ${trim.name}`}
                      </span>
                    </a>
                  </td>
                );
              })}
            </tr>
          </tfoot>
          )}
        </table>
      </div>
    </div>
  );
}
