"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Camera,
  Clock,
  MapPin,
  MessageCircle,
  Phone,
  Share2,
} from "lucide-react";
import { logInquiryFromSite, useShowroomStore } from "@/lib/showroomStore";
import {
  SHOWROOM_SECONDARY_PHONE_DISPLAY,
  getContextualWhatsAppInquiry,
} from "@/lib/whatsapp";

const QUICK_LINKS = [
  { label: "الرئيسية", href: "/#top" },
  { label: "أحدث الموديلات", href: "/#new-arrivals" },
  { label: "الماركات", href: "/#brands" },
  { label: "قارن سيارتين", href: "/compare#compare-cars" },
  { label: "تواصل معنا", href: "/#contact" },
] as const;

export function Footer() {
  const pathname = usePathname();
  const { homepage, cars } = useShowroomStore();
  const inquiry = getContextualWhatsAppInquiry({
    pathname,
    cars,
    phone: homepage.whatsappNumber,
  });
  const whatsappUrl = inquiry.url;
  const cleanTel = homepage.phoneDisplay.replace(/\s+/g, "");

  return (
    <footer
      id="contact"
      className="relative bg-navy-900 text-white border-t border-gold-500/35"
    >
      {/* Subtle Top Champagne Gold Highlight */}
      <div
        aria-hidden="true"
        className="absolute top-0 inset-x-0 h-px bg-gradient-to-r from-transparent via-gold-400/70 to-transparent"
      />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 lg:py-16">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-10 lg:gap-8 items-start">
          {/* Brand Summary */}
          <div className="md:col-span-4 flex flex-col gap-4">
            <Link
              href="/"
              className="inline-flex items-center w-fit focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold-400 rounded-md"
              aria-label="اليقين لتجارة السيارات"
            >
              <Image
                src="/logo-light.png"
                alt="اليقين لتجارة السيارات | AL-YAQEEN CAR TRADING"
                width={176}
                height={82}
                className="h-14 w-auto object-contain"
              />
            </Link>

            <p className="text-sm leading-7 text-white/80 max-w-sm">
              وجهتك الموثوقة في سوريا لاقتناء أحدث السيارات الحديثة والهجينة
              الجديدة كلياً (موديل{" "}
              <span className="font-latin tabular-nums font-semibold text-gold-400">
                2026
              </span>
              ) بأعلى معايير الشفافية والفحص الشامل.
            </p>

            <div className="flex flex-wrap items-center gap-2 pt-1">
              <span className="px-3 py-1 rounded-full bg-navy-800 border border-gold-500/35 text-xs font-semibold text-gold-400">
                جديد 2026
              </span>
              <span className="px-3 py-1 rounded-full bg-navy-800 border border-gold-500/35 text-xs font-semibold text-white/90">
                فحص شامل قبل التسليم
              </span>
              <span className="px-3 py-1 rounded-full bg-navy-800 border border-gold-500/35 text-xs font-semibold text-white/90">
                تسليم فوري
              </span>
            </div>
          </div>

          {/* Quick Links */}
          <div className="md:col-span-2 flex flex-col gap-4">
            <h3 className="text-base font-bold text-gold-400">روابط سريعة</h3>
            <ul className="flex flex-col gap-2.5">
              {QUICK_LINKS.map((link) => (
                <li key={link.href}>
                  <Link
                    href={link.href}
                    className="text-sm text-white/80 hover:text-gold-400 transition-colors duration-200 inline-flex items-center gap-2"
                  >
                    <span className="w-1.5 h-1.5 rounded-full bg-gold-500/60" />
                    <span>{link.label}</span>
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Showroom Location & Working Hours */}
          <div className="md:col-span-3 flex flex-col gap-4">
            <h3 className="text-base font-bold text-gold-400">
              موقع المعرض وساعات العمل
            </h3>
            <ul className="flex flex-col gap-3.5 text-sm text-white/85">
              <li className="flex items-start gap-2.5">
                <MapPin
                  className="w-4 h-4 text-gold-400 shrink-0 mt-1"
                  aria-hidden="true"
                />
                <span className="leading-6">{homepage.showroomAddress}</span>
              </li>
              <li className="flex items-start gap-2.5">
                <Clock
                  className="w-4 h-4 text-gold-400 shrink-0 mt-1"
                  aria-hidden="true"
                />
                <span className="leading-6">{homepage.workingHours}</span>
              </li>
              <li className="flex items-start gap-2.5">
                <Phone
                  className="w-4 h-4 text-gold-400 shrink-0 mt-1"
                  aria-hidden="true"
                />
                <div className="flex flex-col gap-1">
                  <a
                    href={`tel:${cleanTel}`}
                    dir="ltr"
                    className="font-latin tabular-nums text-white/90 hover:text-gold-400 transition-colors"
                  >
                    {homepage.phoneDisplay}
                  </a>
                  <a
                    href={`tel:${SHOWROOM_SECONDARY_PHONE_DISPLAY.replace(/[^\d+]/g, "")}`}
                    dir="ltr"
                    className="font-latin tabular-nums text-white/90 hover:text-gold-400 transition-colors"
                  >
                    {SHOWROOM_SECONDARY_PHONE_DISPLAY}
                  </a>
                </div>
              </li>
            </ul>
          </div>

          {/* Direct Contact CTA & Social Links */}
          <div className="md:col-span-3 flex flex-col gap-4">
            <h3 className="text-base font-bold text-gold-400">تواصل مباشر</h3>
            <p className="text-xs leading-6 text-white/75">
              تحدث مباشرة مع مستشاري المبيعات لحجز سيارتك أو طلب عرض سعر فوري.
            </p>

            <a
              href={whatsappUrl}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() =>
                logInquiryFromSite({
                  carName: inquiry.carName,
                  colorAndTrim: inquiry.colorAndTrim,
                  source: "التذييل",
                })
              }
              className="inline-flex items-center justify-center gap-2.5 px-5 py-3 rounded-lg bg-gold-500 text-navy-900 font-bold text-sm hover:bg-gold-400 transition-colors duration-200 shadow-sm"
            >
              <MessageCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>تواصل عبر واتساب</span>
            </a>

            <div className="flex items-center gap-2.5 pt-1">
              <a
                href={whatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
                aria-label="إنستغرام اليقين للسيارات"
                className="w-10 h-10 rounded-full bg-navy-800 border border-gold-500/35 flex items-center justify-center text-white/90 hover:border-gold-400 hover:text-gold-400 transition-colors"
              >
                <Camera className="w-4 h-4" aria-hidden="true" />
              </a>
              <a
                href={whatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
                aria-label="حساب إكس اليقين للسيارات"
                className="w-10 h-10 rounded-full bg-navy-800 border border-gold-500/35 flex items-center justify-center text-white/90 hover:border-gold-400 hover:text-gold-400 transition-colors"
              >
                <Share2 className="w-4 h-4" aria-hidden="true" />
              </a>
              <a
                href={`tel:${cleanTel}`}
                aria-label="اتصال هاتفي بالمعرض"
                className="w-10 h-10 rounded-full bg-navy-800 border border-gold-500/35 flex items-center justify-center text-white/90 hover:border-gold-400 hover:text-gold-400 transition-colors"
              >
                <Phone className="w-4 h-4" aria-hidden="true" />
              </a>
            </div>
          </div>
        </div>

        {/* Interactive Showroom Map (Al-Bab, Aleppo) */}
        <div className="mt-10 rounded-2xl overflow-hidden border border-gold-500/30 bg-navy-800/60">
          <div className="px-5 py-3.5 border-b border-gold-500/20 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2 text-xs sm:text-sm font-bold text-white">
              <MapPin className="w-4 h-4 text-gold-400 shrink-0" />
              <span>موقع صالة اليقين على الخريطة — {homepage.showroomAddress}</span>
            </div>
            <a
              href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
                "معرض اليقين لتجارة السيارات، 9GF3+V2J، الباب، حلب، سوريا"
              )}`}
              target="_blank"
              rel="noopener noreferrer"
              className="text-xs font-bold text-gold-400 hover:text-gold-300 underline underline-offset-4"
            >
              فتح الموقع في خرائط غوغل ←
            </a>
          </div>
          <div className="w-full h-56 sm:h-64 bg-navy-900">
            <iframe
              title="معرض اليقين لتجارة السيارات، 9GF3+V2J، الباب، حلب، سوريا"
              src={`https://maps.google.com/maps?q=${encodeURIComponent(
                "معرض اليقين لتجارة السيارات، 9GF3+V2J، الباب، حلب، سوريا"
              )}&t=&z=16&ie=UTF8&iwloc=&output=embed`}
              loading="lazy"
              referrerPolicy="no-referrer-when-downgrade"
              className="w-full h-full border-0"
            />
          </div>
        </div>

        {/* Bottom Copyright Bar */}
        <div className="mt-12 pt-6 border-t border-gold-500/20 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-white/65">
          <p>
            © <span className="font-latin tabular-nums">2026</span> اليقين
            لتجارة السيارات — جميع الحقوق محفوظة
          </p>
          <div className="flex flex-col items-center gap-1.5 text-center">
            <p>
              تم تطوير هذا الموقع من طرف{" "}
              <span className="font-semibold text-gold-400">اللقطة الذهبية</span>
            </p>
            <div className="flex flex-wrap items-center justify-center gap-x-3 gap-y-1">
              {[
                { tel: "+963986408149", label: "+963 986 408 149" },
                { tel: "+905349888467", label: "+90 534 988 84 67" },
              ].map(({ tel, label }) => (
                <a
                  key={tel}
                  href={`tel:${tel}`}
                  dir="ltr"
                  className="font-latin tabular-nums text-white/75 hover:text-gold-400 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold-400 rounded"
                >
                  {label}
                </a>
              ))}
            </div>
          </div>
          <p className="font-latin tracking-widest uppercase text-gold-400/85">
            AL-YAQEEN CAR TRADING
          </p>
        </div>
      </div>
    </footer>
  );
}
