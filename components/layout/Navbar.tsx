"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { motion } from "framer-motion";
import { TRIM_COMPARISON_ENABLED } from "@/lib/features";
import { useHomeIntro } from "@/components/layout/HomeIntroContext";

// `short` is shown on phones so every link fits on one row without a menu.
const NAV_LINKS = [
  { label: "الرئيسية", short: "الرئيسية", href: "/#top" },
  { label: "فهرس السيارات", short: "السيارات", href: "/cars" },
  { label: "قارن سيارتين", short: "المقارنة", href: "/compare#compare-cars" },
  ...(TRIM_COMPARISON_ENABLED
    ? [{ label: "مقارنة الفئات", short: "الفئات", href: "/compare#compare" }]
    : []),
  { label: "الأسئلة الشائعة", short: "الأسئلة", href: "/#faq" },
  { label: "تواصل معنا", short: "تواصل معنا", href: "/#contact" },
];

export function Navbar() {
  const [isScrolled, setIsScrolled] = useState(false);
  const [homeHref, setHomeHref] = useState<string>("/#top");
  const pathname = usePathname();
  // Home page only: stays hidden until the intro video reveals it.
  const { chromeHidden } = useHomeIntro();
  // Inner pages highlight their own link; on the home page follow the clicked anchor.
  const activeHref = pathname.startsWith("/cars")
    ? "/cars"
    : pathname.startsWith("/compare")
    ? "/compare#compare-cars"
    : homeHref;
  const setActiveHref = setHomeHref;

  useEffect(() => {
    const onScroll = () => {
      setIsScrolled(window.scrollY > 12);
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <header
      inert={chromeHidden}
      className={`sticky top-0 z-50 border-b [transition:opacity_700ms_ease-out,background-color_300ms,border-color_300ms,box-shadow_300ms] ${
        chromeHidden ? "opacity-0 pointer-events-none" : "opacity-100"
      } ${
        isScrolled
          ? "bg-white/95 backdrop-blur-lg border-border-subtle shadow-[0_10px_30px_-14px_rgba(11,30,62,0.14)]"
          : "bg-white/85 backdrop-blur-md border-border-subtle/80"
      }`}
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col lg:flex-row lg:items-center lg:h-20 lg:gap-8">
        {/* Right in RTL: Brand Logo */}
        <div className="h-16 lg:h-auto flex items-center justify-center lg:justify-start shrink-0">
          <Link
            href="/"
            onClick={() => setActiveHref("/#top")}
            className="flex items-center focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold-500 rounded-md"
            aria-label="اليقين لتجارة السيارات - الرئيسية"
          >
            <Image
              src="/logo.png"
              alt="اليقين لتجارة السيارات | AL-YAQEEN CAR TRADING"
              width={168}
              height={78}
              priority
              className="h-10 sm:h-12 w-auto object-contain"
            />
          </Link>
        </div>

        {/* Page links: shown directly on every screen size (no drawer). On phones
            they sit in a second row and wrap if a narrow screen can't fit them. */}
        <nav
          aria-label="التنقل الرئيسي"
          className="-mx-4 sm:-mx-6 lg:mx-0 px-2 sm:px-6 lg:px-0 py-1.5 lg:py-0 border-t border-border-subtle/70 lg:border-0 lg:flex-1 lg:flex lg:justify-center"
        >
          <ul className="flex flex-wrap items-center justify-center gap-x-4 min-[400px]:gap-x-5 gap-y-0.5 sm:gap-x-7 xl:gap-x-9">
            {NAV_LINKS.map((link) => {
              const isActive = activeHref === link.href;
              return (
                <li key={link.href}>
                  <Link
                    href={link.href}
                    onClick={() => setActiveHref(link.href)}
                    aria-label={link.label}
                    aria-current={isActive ? "page" : undefined}
                    className={`relative block py-2 whitespace-nowrap text-[13px] min-[400px]:text-sm lg:text-[15px] font-bold transition-colors duration-200 ${
                      isActive
                        ? "text-navy-900"
                        : "text-[#44474E] hover:text-navy-900"
                    }`}
                  >
                    <span className="sm:hidden">{link.short}</span>
                    <span className="hidden sm:inline">{link.label}</span>
                    {isActive && (
                      <motion.span
                        layoutId="navbar-active-underline"
                        transition={{
                          type: "spring",
                          stiffness: 380,
                          damping: 30,
                        }}
                        className="absolute inset-x-0 -bottom-0.5 h-0.5 rounded-full bg-gold-500"
                      />
                    )}
                  </Link>
                </li>
              );
            })}
          </ul>
        </nav>
      </div>
    </header>
  );
}
