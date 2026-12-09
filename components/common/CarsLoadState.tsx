"use client";

import { RotateCcw, TriangleAlert } from "lucide-react";
import { retryShowroomLoad } from "@/lib/showroomStore";

function CarCardSkeleton() {
  return (
    <div
      aria-hidden="true"
      className="h-full bg-surface-card rounded-xl sm:rounded-2xl border border-border-subtle overflow-hidden animate-pulse"
    >
      <div className="aspect-[4/3] bg-navy-900/10" />
      <div className="p-3 sm:p-5 space-y-3">
        <div className="h-3 w-1/3 rounded-full bg-navy-900/10" />
        <div className="h-4 w-3/4 rounded-full bg-navy-900/15" />
        <div className="h-3 w-1/2 rounded-full bg-navy-900/10" />
        <div className="h-9 w-full rounded-xl bg-navy-900/10 mt-4" />
      </div>
    </div>
  );
}

export function CarsGridSkeleton({ count = 6 }: { count?: number }) {
  return (
    <div role="status" aria-busy="true" aria-live="polite">
      <span className="sr-only">جاري تحميل السيارات...</span>
      <div className="grid grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-6 lg:gap-7">
        {Array.from({ length: count }, (_, idx) => (
          <CarCardSkeleton key={idx} />
        ))}
      </div>
    </div>
  );
}

export function CarDetailSkeleton() {
  return (
    <div
      role="status"
      aria-busy="true"
      aria-live="polite"
      className="min-h-[60vh] bg-surface max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10"
    >
      <span className="sr-only">جاري تحميل تفاصيل السيارة...</span>
      <div className="grid lg:grid-cols-2 gap-8 animate-pulse" aria-hidden="true">
        <div className="aspect-[4/3] rounded-2xl bg-navy-900/10" />
        <div className="space-y-4">
          <div className="h-4 w-1/4 rounded-full bg-navy-900/10" />
          <div className="h-8 w-3/4 rounded-full bg-navy-900/15" />
          <div className="h-4 w-1/2 rounded-full bg-navy-900/10" />
          <div className="h-24 w-full rounded-2xl bg-navy-900/10" />
          <div className="h-12 w-full rounded-xl bg-navy-900/10" />
        </div>
      </div>
    </div>
  );
}

export function CarsLoadError({ message }: { message: string | null }) {
  return (
    <div
      role="alert"
      className="bg-white rounded-2xl border border-red-200 p-8 sm:p-10 text-center space-y-4"
    >
      <TriangleAlert className="w-8 h-8 text-red-600 mx-auto" aria-hidden="true" />
      <p className="text-base font-extrabold text-navy-900">
        تعذر تحميل السيارات حالياً
      </p>
      <p className="text-sm text-[#44474E] max-w-md mx-auto leading-relaxed">
        حدث خطأ أثناء الاتصال بقاعدة البيانات. تحقق من اتصالك بالإنترنت ثم أعد
        المحاولة.
      </p>
      {message && (
        <p className="text-[11px] text-[#44474E]/70 font-latin break-words" dir="ltr">
          {message}
        </p>
      )}
      <button
        type="button"
        onClick={retryShowroomLoad}
        className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-navy-900 text-white font-bold text-sm hover:bg-navy-800 cursor-pointer"
      >
        <RotateCcw className="w-4 h-4 text-gold-400" aria-hidden="true" />
        <span>إعادة المحاولة</span>
      </button>
    </div>
  );
}
