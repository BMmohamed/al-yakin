import Link from "next/link";
import { SiteShell } from "@/components/layout/SiteShell";

export default function NotFound() {
  return (
    <SiteShell>
      <div className="min-h-[60vh] flex flex-col items-center justify-center gap-4 p-6 text-center">
        <h1 className="text-2xl font-extrabold text-navy-900">
          404 — الصفحة غير موجودة
        </h1>
        <Link
          href="/"
          className="px-5 py-2.5 rounded-xl bg-gold-500 text-navy-900 text-xs font-bold"
        >
          العودة إلى الصفحة الرئيسية
        </Link>
      </div>
    </SiteShell>
  );
}
