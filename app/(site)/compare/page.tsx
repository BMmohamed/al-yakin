import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { CompareTwoCarsSection } from "@/components/home/CompareTwoCarsSection";
import { FlagshipSpotlight } from "@/components/home/FlagshipSpotlight";
import { TRIM_COMPARISON_ENABLED } from "@/lib/features";

export const metadata: Metadata = {
  title: "مقارنة السيارات | اليقين لتجارة السيارات",
  description:
    "قارن بين سيارتين جنباً إلى جنب لمعرفة الفروقات والأسعار والمواصفات.",
};

export default function ComparePage() {
  return (
    <div className="min-h-screen bg-surface bg-pattern">
      <div className="bg-navy-900 text-white border-b border-gold-500/25">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-5 flex items-center justify-between gap-4">
          <nav
            aria-label="مسار الصفحة"
            className="flex items-center gap-2 text-xs sm:text-sm text-white/75"
          >
            <Link href="/" className="hover:text-gold-400 transition-colors">
              الرئيسية
            </Link>
            <span>/</span>
            <span className="text-gold-400 font-bold">مقارنة السيارات</span>
          </nav>

          <Link
            href="/"
            className="inline-flex items-center gap-1.5 text-xs font-bold text-white/85 hover:text-gold-400 transition-colors"
          >
            <ArrowRight className="w-3.5 h-3.5 text-gold-400" />
            <span>العودة للرئيسية</span>
          </Link>
        </div>
      </div>

      {TRIM_COMPARISON_ENABLED && <FlagshipSpotlight />}
      <CompareTwoCarsSection />
    </div>
  );
}
