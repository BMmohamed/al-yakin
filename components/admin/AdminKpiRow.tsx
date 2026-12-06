"use client";

import { Award, Car as CarIcon, MessageSquare, Tag } from "lucide-react";

interface AdminKpiRowProps {
  visibleCarsCount: number;
  totalCarsCount: number;
  activeOffersCount: number;
  quotesCount: number;
  spotlightCarName: string;
}

export function AdminKpiRow({
  visibleCarsCount,
  totalCarsCount,
  activeOffersCount,
  quotesCount,
  spotlightCarName,
}: AdminKpiRowProps) {
  return (
    <section
      aria-label="إحصائيات المعرض"
      className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-5"
    >
      <article className="bg-white rounded-2xl p-5 border border-border-subtle shadow-[0_12px_36px_-10px_rgba(11,30,62,0.06)] flex items-center justify-between gap-4">
        <div className="flex flex-col gap-1">
          <span className="text-xs font-bold text-[#44474E]">
            السيارات المعروضة
          </span>
          <div className="flex items-baseline gap-1.5">
            <span className="font-latin text-3xl font-extrabold text-navy-900 tabular-nums">
              {visibleCarsCount}
            </span>
            <span className="font-latin text-xs font-semibold text-[#44474E]">
              / {totalCarsCount}
            </span>
          </div>
        </div>
        <div className="w-12 h-12 rounded-xl bg-surface flex items-center justify-center border border-gold-500/40 shrink-0">
          <CarIcon className="w-6 h-6 text-gold-600" aria-hidden="true" />
        </div>
      </article>

      <article className="bg-white rounded-2xl p-5 border border-border-subtle shadow-[0_12px_36px_-10px_rgba(11,30,62,0.06)] flex items-center justify-between gap-4">
        <div className="flex flex-col gap-1">
          <span className="text-xs font-bold text-[#44474E]">
            العروض النشطة
          </span>
          <span className="font-latin text-3xl font-extrabold text-navy-900 tabular-nums">
            {activeOffersCount}
          </span>
        </div>
        <div className="w-12 h-12 rounded-xl bg-surface flex items-center justify-center border border-gold-500/40 shrink-0">
          <Tag className="w-6 h-6 text-gold-600" aria-hidden="true" />
        </div>
      </article>

      <article className="bg-white rounded-2xl p-5 border border-border-subtle shadow-[0_12px_36px_-10px_rgba(11,30,62,0.06)] flex items-center justify-between gap-4">
        <div className="flex flex-col gap-1">
          <span className="text-xs font-bold text-[#44474E]">
            طلبات واتساب والاستفسارات
          </span>
          <span className="font-latin text-3xl font-extrabold text-navy-900 tabular-nums">
            {quotesCount}
          </span>
        </div>
        <div className="w-12 h-12 rounded-xl bg-surface flex items-center justify-center border border-gold-500/40 shrink-0">
          <MessageSquare
            className="w-6 h-6 text-gold-600"
            aria-hidden="true"
          />
        </div>
      </article>

      <article className="bg-navy-900 text-white rounded-2xl p-5 border border-gold-500/45 shadow-[0_14px_38px_-12px_rgba(11,30,62,0.45)] flex items-center justify-between gap-4">
        <div className="flex flex-col gap-1 min-w-0">
          <span className="text-xs font-bold text-gold-400">
            الموديل الحصري في الرئيسية
          </span>
          <span className="text-base sm:text-lg font-extrabold text-white truncate">
            {spotlightCarName || "غير محدد"}
          </span>
        </div>
        <div className="w-12 h-12 rounded-xl bg-navy-800 flex items-center justify-center border border-gold-500/40 shrink-0">
          <Award className="w-6 h-6 text-gold-400" aria-hidden="true" />
        </div>
      </article>
    </section>
  );
}
