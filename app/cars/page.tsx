import { Suspense } from "react";
import type { Metadata } from "next";
import { CarsCatalogClient } from "@/components/cars/CarsCatalogClient";

export const metadata: Metadata = {
  title: "فهرس السيارات الجديدة 2026 | اليقين لتجارة السيارات",
  description:
    "تصفح جميع السيارات الصينية والهجينة الحديثة في معرض اليقين بحلب – مدينة الباب مع فلاتر البحث حسب الماركة والفئة والميزانية ونوع المحرك.",
};

export default function CarsCatalogPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-[60vh] flex items-center justify-center bg-surface text-navy-900 font-bold text-sm">
          جاري تحميل فهرس السيارات...
        </div>
      }
    >
      <CarsCatalogClient />
    </Suspense>
  );
}
