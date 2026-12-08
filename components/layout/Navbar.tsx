"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import { ChevronLeft, Menu, MessageCircle, ShieldCheck, X } from "lucide-react";
import { logInquiryFromSite, useShowroomStore } from "@/lib/showroomStore";
import { getContextualWhatsAppInquiry } from "@/lib/whatsapp";

const NAV_LINKS = [
  { label: "الرئيسية", href: "/#top" },
  { label: "فهرس السيارات", href: "/cars" },
  { label: "قارن سيارتين", href: "/compare#compare-cars" },
  { label: "مقارنة الفئات", href: "/compare#compare" },
  { label: "الأسئلة الشائعة", href: "/#faq" },
  { label: "تواصل معنا", href: "/#contact" },
] as const;

export function Navbar() {
  const [isMobileOpen, setIsMobileOpen] = useState(false);
  const [isScrolled, setIsScrolled] = useState(false);
  const [activeHref, setActiveHref] = useState<string>("/#top");
  const pathname = usePathname();
  const { homepage, cars } = useShowroomStore();

  const inquiry = getContextualWhatsAppInquiry({
    pathname,
    cars,
    phone: homepage.whatsappNumber,
  });
  const whatsappUrl = inquiry.url;

  useEffect(() => {
    const onScroll = () => {
      setIsScrolled(window.scrollY > 12);
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    if (!isMobileOpen) {
      document.body.style.overflow = "";
      return;
    }

    document.body.style.overflow = "hidden";
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setIsMobileOpen(false);
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => {
      document.body.style.overflow = "";
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [isMobileOpen]);

  return (
    <>
      <header
        className={`sticky top-0 z-50 border-b transition-all duration-300 ${
          isScrolled
            ? "bg-white/95 backdrop-blur-lg border-border-subtle shadow-[0_10px_30px_-14px_rgba(11,30,62,0.14)]"
            : "bg-white/85 backdrop-blur-md border-border-subtle/80"
        }`}
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-20 flex items-center justify-between gap-4 lg:gap-8">
          {/* Right in RTL: Brand Logo */}
          <Link
            href="/"
            onClick={() => setActiveHref("/#top")}
            className="flex items-center shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold-500 rounded-md"
            aria-label="اليقين لتجارة السيارات - الرئيسية"
          >
            <Image
              src="/logo.png"
              alt="اليقين لتجارة السيارات | AL-YAQEEN CAR TRADING"
              width={168}
              height={78}
              priority
              className="h-11 sm:h-12 w-auto object-contain"
            />
          </Link>

          {/* Center: Desktop RTL Navigation */}
          <nav
            aria-label="التنقل الرئيسي"
            className="hidden lg:flex items-center gap-7 xl:gap-9"
          >
            {NAV_LINKS.map((link) => {
              const isActive = activeHref === link.href;
              return (
                <Link
                  key={link.href}
                  href={link.href}
                  onClick={() => setActiveHref(link.href)}
                  className={`relative py-2 text-[15px] font-bold transition-colors duration-200 ${
                    isActive
                      ? "text-navy-900"
                      : "text-[#44474E] hover:text-navy-900"
                  }`}
                >
                  {link.label}
                  {isActive && (
                    <motion.span
                      layoutId="navbar-active-underline"
                      transition={{ type: "spring", stiffness: 380, damping: 30 }}
                      className="absolute inset-x-0 -bottom-0.5 h-0.5 rounded-full bg-gold-500"
                    />
                  )}
                </Link>
              );
            })}
          </nav>

          {/* Left in RTL: WhatsApp CTA + Mobile Menu Button */}
          <div className="flex items-center gap-2.5 shrink-0">
            <a
              href={whatsappUrl}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() =>
                logInquiryFromSite({
                  carName: inquiry.carName,
                  colorAndTrim: inquiry.colorAndTrim,
                  source: "شريط الترويسة",
                })
              }
              className="inline-flex items-center justify-center gap-2 px-3.5 sm:px-5 py-2.5 rounded-lg bg-navy-900 text-white border border-gold-500/75 hover:bg-navy-800 hover:border-gold-400 transition-all duration-200 shadow-sm hover:shadow-[0_10px_24px_-10px_rgba(184,155,103,0.55)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold-500"
            >
              <MessageCircle className="w-4 h-4 text-gold-400 shrink-0" aria-hidden="true" />
              <span className="text-xs sm:text-sm font-bold whitespace-nowrap">
                تواصل عبر واتساب
              </span>
            </a>

            <button
              type="button"
              onClick={() => setIsMobileOpen(true)}
              className="lg:hidden inline-flex items-center justify-center w-10 h-10 rounded-lg border border-border-subtle bg-white text-navy-900 hover:border-gold-500 hover:bg-surface transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold-500"
              aria-label="فتح قائمة التنقل"
              aria-expanded={isMobileOpen}
              aria-controls="mobile-nav-drawer"
            >
              <Menu className="w-5 h-5" aria-hidden="true" />
            </button>
          </div>
        </div>
      </header>

      {/* Framer Motion RTL Mobile Drawer */}
      <AnimatePresence>
        {isMobileOpen && (
          <div className="fixed inset-0 z-50 lg:hidden">
            {/* Backdrop */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.25 }}
              onClick={() => setIsMobileOpen(false)}
              className="fixed inset-0 bg-navy-900/55 backdrop-blur-sm"
              aria-hidden="true"
            />

            {/* Slide-in Drawer from Right (RTL Anchor) */}
            <motion.aside
              id="mobile-nav-drawer"
              role="dialog"
              aria-modal="true"
              aria-label="القائمة الرئيسية"
              initial={{ x: "100%" }}
              animate={{ x: 0 }}
              exit={{ x: "100%" }}
              transition={{ duration: 0.32, ease: [0.22, 1, 0.36, 1] }}
              className="fixed inset-y-0 right-0 w-[86%] max-w-sm bg-white shadow-2xl border-l border-border-subtle flex flex-col justify-between"
            >
              <div>
                {/* Drawer Header */}
                <div className="flex items-center justify-between px-5 h-20 border-b border-border-subtle">
                  <Image
                    src="/logo.png"
                    alt="اليقين لتجارة السيارات"
                    width={136}
                    height={64}
                    className="h-10 w-auto object-contain"
                  />
                  <button
                    type="button"
                    onClick={() => setIsMobileOpen(false)}
                    className="inline-flex items-center justify-center w-10 h-10 rounded-lg border border-border-subtle text-navy-900 hover:border-gold-500 hover:bg-surface transition-colors"
                    aria-label="إغلاق القائمة"
                  >
                    <X className="w-5 h-5" aria-hidden="true" />
                  </button>
                </div>

                {/* New 2026 Guarantee Pill */}
                <div className="px-5 pt-5">
                  <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-gold-100/80 border border-gold-500/40 text-navy-900 text-xs font-bold">
                    <ShieldCheck className="w-4 h-4 text-gold-600" aria-hidden="true" />
                    <span>سيارات حديثة 2026 • تسليم فوري</span>
                  </div>
                </div>

                {/* Drawer Links */}
                <nav aria-label="التنقل للهاتف" className="px-4 py-5 flex flex-col gap-1.5">
                  {NAV_LINKS.map((link, index) => {
                    const isActive = activeHref === link.href;
                    return (
                      <motion.div
                        key={link.href}
                        initial={{ opacity: 0, x: 16 }}
                        animate={{ opacity: 1, x: 0 }}
                        transition={{ delay: 0.05 * index, duration: 0.22 }}
                      >
                        <Link
                          href={link.href}
                          onClick={() => {
                            setActiveHref(link.href);
                            setIsMobileOpen(false);
                          }}
                          className={`flex items-center justify-between px-4 py-3.5 rounded-xl font-bold text-base transition-colors ${
                            isActive
                              ? "bg-navy-900 text-white border border-gold-500/50"
                              : "text-navy-900 hover:bg-surface"
                          }`}
                        >
                          <span>{link.label}</span>
                          <ChevronLeft
                            className={`w-4 h-4 ${
                              isActive ? "text-gold-400" : "text-gold-500"
                            }`}
                            aria-hidden="true"
                          />
                        </Link>
                      </motion.div>
                    );
                  })}
                </nav>
              </div>

              {/* Drawer Footer CTA */}
              <div className="p-5 border-t border-border-subtle bg-surface flex flex-col gap-3">
                <a
                  href={whatsappUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() => {
                    logInquiryFromSite({
                      carName: inquiry.carName,
                      colorAndTrim: inquiry.colorAndTrim,
                      source: "قائمة الجوال",
                    });
                    setIsMobileOpen(false);
                  }}
                  className="w-full inline-flex items-center justify-center gap-2.5 px-5 py-3.5 rounded-xl bg-navy-900 text-white border border-gold-500 font-bold text-sm hover:bg-navy-800 transition-colors"
                >
                  <MessageCircle className="w-5 h-5 text-gold-400" aria-hidden="true" />
                  <span>تواصل مباشر عبر واتساب</span>
                </a>
                <p className="text-center text-xs text-[#44474E] font-latin tracking-wider uppercase">
                  AL-YAQEEN CAR TRADING
                </p>
              </div>
            </motion.aside>
          </div>
        )}
      </AnimatePresence>
    </>
  );
}
