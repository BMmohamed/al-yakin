"use client";

import { FormEvent, MouseEvent, useRef, useState } from "react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import {
  motion,
  useMotionValue,
  useReducedMotion,
  useScroll,
  useSpring,
  useTransform,
} from "framer-motion";
import {
  ArrowLeft,
  Award,
  MessageCircle,
  Search,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import { LUXURY_EASE } from "@/components/common/Motion";
import { logInquiryFromSite, useShowroomStore } from "@/lib/showroomStore";
import { getGeneralInquiryWhatsAppUrl } from "@/lib/whatsapp";

const BRAND_OPTIONS = [
  { value: "all", label: "جميع الماركات" },
  { value: "jetour", label: "جيتور (Jetour)" },
  { value: "chery", label: "شيري (Chery)" },
  { value: "changan", label: "شانجان (Changan)" },
  { value: "mg", label: "إم جي (MG)" },
  { value: "geely", label: "جيلي (Geely)" },
  { value: "kaiyi", label: "كايي (Kaiyi)" },
  { value: "byd", label: "بي واي دي (BYD)" },
  { value: "haval", label: "هافال (Haval)" },
] as const;

const CATEGORY_OPTIONS = [
  { value: "all", label: "جميع الفئات" },
  { value: "SUV", label: "دفع رباعي SUV" },
  { value: "Luxury", label: "فئة فاخرة" },
  { value: "Coupe", label: "كوبيه رياضية" },
  { value: "Sedan", label: "سيدان" },
  { value: "Executive", label: "عائلية تنفيذية" },
] as const;

const BUDGET_OPTIONS = [
  { value: "all", label: "جميع الميزانيات" },
  { value: "under-20", label: "أقل من 20,000 دولار" },
  { value: "20-30", label: "20,000 – 30,000 دولار" },
  { value: "above-30", label: "أكثر من 30,000 دولار" },
] as const;

const textStagger = {
  hidden: {},
  visible: {
    transition: {
      staggerChildren: 0.1,
      delayChildren: 0.05,
    },
  },
};

const textItem = {
  hidden: { opacity: 0, y: 20 },
  visible: {
    opacity: 1,
    y: 0,
    transition: {
      duration: 0.6,
      ease: LUXURY_EASE,
    },
  },
};

export function HeroSection() {
  const router = useRouter();
  const prefersReducedMotion = useReducedMotion();
  const heroStageRef = useRef<HTMLElement>(null);

  const [brand, setBrand] = useState("all");
  const [category, setCategory] = useState("all");
  const [budget, setBudget] = useState("all");
  const { homepage } = useShowroomStore();

  const whatsappUrl = getGeneralInquiryWhatsAppUrl(homepage.whatsappNumber);
  const isTransparentHero = homepage.heroImage === "/images/hero-car.png";

  const { scrollYProgress } = useScroll({
    target: heroStageRef,
    offset: ["start start", "end start"],
  });
  const carParallaxY = useTransform(scrollYProgress, [0, 1], [0, 48]);
  const backdropScale = useTransform(scrollYProgress, [0, 1], [1, 1.06]);

  const pointerX = useMotionValue(0);
  const pointerY = useMotionValue(0);
  const smoothX = useSpring(pointerX, { stiffness: 140, damping: 20 });
  const smoothY = useSpring(pointerY, { stiffness: 140, damping: 20 });
  const rotateY = useTransform(smoothX, [-0.5, 0.5], [-6, 6]);
  const rotateX = useTransform(smoothY, [-0.5, 0.5], [4, -4]);

  const handleStageMouseMove = (event: MouseEvent<HTMLDivElement>) => {
    if (prefersReducedMotion) return;
    const rect = event.currentTarget.getBoundingClientRect();
    const normalizedX = (event.clientX - rect.left) / rect.width - 0.5;
    const normalizedY = (event.clientY - rect.top) / rect.height - 0.5;
    pointerX.set(normalizedX);
    pointerY.set(normalizedY);
  };

  const handleStageMouseLeave = () => {
    pointerX.set(0);
    pointerY.set(0);
  };

  const handleFilterSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const params = new URLSearchParams();
    if (brand !== "all") params.set("brand", brand);
    if (category !== "all") params.set("category", category);
    if (budget !== "all") params.set("budget", budget);
    const query = params.toString();
    router.push(`/cars${query ? `?${query}` : ""}`);
  };

  return (
    <section ref={heroStageRef} className="relative bg-surface">
      {/* Deep Navy Full-Height Studio Hero */}
      <div className="relative overflow-hidden bg-navy-900 text-white min-h-[calc(100vh-5rem)] flex items-center pb-24 lg:pb-28 pt-10 lg:pt-12">
        {/* Golden Radial Ambient Lighting */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 overflow-hidden"
        >
          <div className="absolute -top-32 right-1/4 w-[620px] h-[620px] rounded-full bg-gold-500/12 blur-[130px]" />
          <div className="absolute bottom-0 left-0 w-[540px] h-[540px] rounded-full bg-gold-400/10 blur-[140px]" />
          <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top_left,rgba(19,43,84,0.85),rgba(11,30,62,0.96))]" />
        </div>

        {/* Sleek Curved Gold Silhouette Accent Lines */}
        <svg
          aria-hidden="true"
          viewBox="0 0 1440 420"
          fill="none"
          className="pointer-events-none absolute top-6 inset-x-0 w-full h-auto opacity-30"
        >
          <path
            d="M1440 245C1210 95 940 35 620 98C395 142 195 225 0 320"
            stroke="url(#heroGoldLine)"
            strokeWidth="1.75"
          />
          <path
            d="M1440 295C1190 155 885 95 520 158C310 194 140 262 0 345"
            stroke="url(#heroGoldLine)"
            strokeWidth="0.9"
            strokeOpacity="0.65"
          />
          <defs>
            <linearGradient
              id="heroGoldLine"
              x1="1440"
              y1="100"
              x2="0"
              y2="340"
              gradientUnits="userSpaceOnUse"
            >
              <stop offset="0%" stopColor="#D4BA8A" stopOpacity="0.1" />
              <stop offset="45%" stopColor="#B89B67" stopOpacity="0.85" />
              <stop offset="100%" stopColor="#D4BA8A" stopOpacity="0.05" />
            </linearGradient>
          </defs>
        </svg>

        {/* Main Hero Grid */}
        <div className="relative z-10 max-w-7xl mx-auto w-full px-4 sm:px-6 lg:px-8 grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-8 items-center">
          {/* Right in RTL: Staggered Editorial Copy & Dual CTAs */}
          <motion.div
            variants={prefersReducedMotion ? undefined : textStagger}
            initial={prefersReducedMotion ? undefined : "hidden"}
            animate={prefersReducedMotion ? undefined : "visible"}
            className="lg:col-span-5 flex flex-col items-start gap-6"
          >
            <motion.div variants={prefersReducedMotion ? undefined : textItem}>
              <span className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-navy-800/90 text-gold-400 border border-gold-500/40 text-xs sm:text-sm font-bold shadow-sm">
                <Award className="w-4 h-4 text-gold-400" aria-hidden="true" />
                <span>{homepage.heroBadge}</span>
              </span>
            </motion.div>

            <motion.h1
              variants={prefersReducedMotion ? undefined : textItem}
              className="text-4xl sm:text-5xl lg:text-[54px] font-extrabold text-white leading-[1.2] tracking-tight"
            >
              {homepage.heroTitlePrefix}{" "}
              <span className="text-gold-400">{homepage.heroTitleHighlight}</span>
            </motion.h1>

            <motion.p
              variants={prefersReducedMotion ? undefined : textItem}
              className="text-base sm:text-lg text-white/82 leading-relaxed max-w-xl"
            >
              {homepage.heroSubtitle}
            </motion.p>

            {/* Dual CTAs */}
            <motion.div
              variants={prefersReducedMotion ? undefined : textItem}
              className="flex flex-wrap items-center gap-3.5 pt-1"
            >
              <a
                href="#new-arrivals"
                className="inline-flex items-center justify-center gap-2.5 px-7 py-3.5 rounded-lg bg-gold-500 text-navy-900 font-bold text-sm sm:text-base hover:bg-gold-400 transition-colors duration-200 shadow-[0_12px_28px_-8px_rgba(184,155,103,0.55)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold-400 focus-visible:ring-offset-2 focus-visible:ring-offset-navy-900"
              >
                <span>{homepage.heroCtaText}</span>
                <ArrowLeft className="w-4 h-4" aria-hidden="true" />
              </a>

              <a
                href={whatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() =>
                  logInquiryFromSite({
                    carName: homepage.heroCarModelLabel,
                    colorAndTrim: "استفسار من البانر الرئيسي",
                    price: homepage.heroCarPrice,
                    currency: "دولار",
                    source: "زر الهيرو الرئيسي",
                  })
                }
                className="inline-flex items-center justify-center gap-2.5 px-6 py-3.5 rounded-lg bg-navy-800/85 text-white border border-gold-500/45 hover:border-gold-400 hover:bg-navy-800 font-bold text-sm sm:text-base transition-colors duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold-400"
              >
                <MessageCircle
                  className="w-4 h-4 text-gold-400"
                  aria-hidden="true"
                />
                <span>تواصل عبر واتساب</span>
              </a>
            </motion.div>

            {/* Trust Micro-Bar */}
            <motion.div
              variants={prefersReducedMotion ? undefined : textItem}
              className="flex flex-wrap items-center gap-x-6 gap-y-2 pt-3 border-t border-gold-500/20 text-xs sm:text-sm text-white/75"
            >
              <span className="inline-flex items-center gap-1.5">
                <Sparkles
                  className="w-4 h-4 text-gold-400"
                  aria-hidden="true"
                />
                <span>
                  جديد كلياً <span className="font-latin tabular-nums">2026</span>
                </span>
              </span>
              <span className="inline-flex items-center gap-1.5">
                <ShieldCheck
                  className="w-4 h-4 text-gold-400"
                  aria-hidden="true"
                />
                <span>ضمان الوكيل والصيانة</span>
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full bg-gold-400" />
                <span>تسليم فوري في سوريا</span>
              </span>
            </motion.div>
          </motion.div>

          {/* Left in RTL: Frameless Floating Studio Car Showcase */}
          <div className="lg:col-span-7 relative">
            <motion.div
              initial={
                prefersReducedMotion
                  ? undefined
                  : { opacity: 0, x: -36, scale: 0.96 }
              }
              animate={
                prefersReducedMotion
                  ? undefined
                  : { opacity: 1, x: 0, scale: 1 }
              }
              transition={{ duration: 0.9, delay: 0.12, ease: LUXURY_EASE }}
              style={
                prefersReducedMotion
                  ? undefined
                  : { y: carParallaxY, perspective: 1200 }
              }
              onMouseMove={handleStageMouseMove}
              onMouseLeave={handleStageMouseLeave}
              className="relative flex flex-col items-center justify-center py-2 lg:py-4"
            >
              {/* Soft Golden Radial Spotlight Glow Behind Car */}
              <motion.div
                aria-hidden="true"
                animate={
                  prefersReducedMotion
                    ? undefined
                    : {
                        opacity: [0.35, 0.65, 0.35],
                        scale: [0.95, 1.04, 0.95],
                      }
                }
                transition={{
                  duration: 6.5,
                  repeat: Infinity,
                  ease: "easeInOut",
                }}
                className="pointer-events-none absolute inset-x-4 top-4 bottom-8 rounded-full bg-radial from-gold-500/24 via-gold-400/8 to-transparent blur-3xl"
              />

              {/* Floating Car Cutout (No Frame / No Box) */}
              <motion.div
                style={
                  prefersReducedMotion
                    ? undefined
                    : {
                        rotateX,
                        rotateY,
                        transformStyle: "preserve-3d",
                        scale: backdropScale,
                      }
                }
                animate={
                  prefersReducedMotion
                    ? undefined
                    : {
                        y: [0, -10, 0],
                      }
                }
                transition={{
                  duration: 5.5,
                  repeat: Infinity,
                  ease: "easeInOut",
                }}
                className="relative z-10 w-full max-w-[760px] lg:scale-[1.08] lg:-translate-x-3"
              >
                <Image
                  src={homepage.heroImage || "/images/hero-car.png"}
                  alt={`${homepage.heroCarModelLabel} الجديدة`}
                  width={1255}
                  height={646}
                  priority
                  sizes="(max-width: 1024px) 100vw, 58vw"
                  className={
                    isTransparentHero
                      ? "w-full h-auto object-contain select-none drop-shadow-[0_24px_34px_rgba(3,9,22,0.72)]"
                      : "w-full aspect-[16/10] object-cover rounded-2xl select-none shadow-[0_28px_60px_-14px_rgba(0,0,0,0.65)]"
                  }
                />
              </motion.div>

              {/* Synced Soft Ground Shadow Under Tires */}
              <motion.div
                aria-hidden="true"
                animate={
                  prefersReducedMotion
                    ? undefined
                    : {
                        scaleX: [1, 0.93, 1],
                        opacity: [0.65, 0.42, 0.65],
                      }
                }
                transition={{
                  duration: 5.5,
                  repeat: Infinity,
                  ease: "easeInOut",
                }}
                className="-mt-4 sm:-mt-6 w-[76%] h-7 rounded-full bg-[#030A17]/80 blur-xl pointer-events-none"
              />

              {/* Subtle Studio Floor Line & Minimalist Floating Caption */}
              <div className="mt-4 w-full max-w-md flex flex-col items-center gap-2">
                <div
                  aria-hidden="true"
                  className="w-full h-px bg-gradient-to-r from-transparent via-gold-500/45 to-transparent"
                />
                <div className="flex flex-wrap items-center justify-center gap-x-4 gap-y-1 text-xs sm:text-sm">
                  <span className="font-latin font-bold tracking-wider text-gold-400 uppercase">
                    {homepage.heroCarModelLabel}
                  </span>
                  <span className="text-white/35">•</span>
                  <span className="text-white/85 font-semibold">
                    جديد كلياً — زيرو
                  </span>
                  <span className="text-white/35">•</span>
                  <span className="font-latin font-bold text-gold-400 tabular-nums">
                    {homepage.heroCarPrice.toLocaleString("en-US")}{" "}
                    <span className="font-sans text-xs font-semibold text-white/85">
                      دولار
                    </span>
                  </span>
                </div>
              </div>
            </motion.div>
          </div>
        </div>
      </div>

      {/* Overlapping Floating White Quick-Filter Bar */}
      <div className="relative z-20 max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 -mt-12 lg:-mt-14 pb-8">
        <motion.form
          onSubmit={handleFilterSubmit}
          initial={prefersReducedMotion ? undefined : { opacity: 0, y: 24 }}
          animate={prefersReducedMotion ? undefined : { opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.25, ease: LUXURY_EASE }}
          aria-label="البحث السريع عن السيارات الصينية الجديدة"
          className="bg-surface-card rounded-2xl p-5 sm:p-6 border border-border-subtle shadow-[0_20px_50px_-14px_rgba(11,30,62,0.16)] grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 items-end"
        >
          {/* Brand Select */}
          <label className="flex flex-col gap-1.5">
            <span className="text-xs font-bold text-[#44474E]">الماركة</span>
            <select
              name="brand"
              value={brand}
              onChange={(e) => setBrand(e.target.value)}
              className="w-full h-11 rounded-lg bg-surface border border-border-subtle text-navy-900 text-sm font-semibold px-3.5 focus:outline-none focus:border-gold-500 focus:ring-2 focus:ring-gold-500/20 transition-colors"
            >
              {BRAND_OPTIONS.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
          </label>

          {/* Category Select */}
          <label className="flex flex-col gap-1.5">
            <span className="text-xs font-bold text-[#44474E]">الفئة</span>
            <select
              name="category"
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="w-full h-11 rounded-lg bg-surface border border-border-subtle text-navy-900 text-sm font-semibold px-3.5 focus:outline-none focus:border-gold-500 focus:ring-2 focus:ring-gold-500/20 transition-colors"
            >
              {CATEGORY_OPTIONS.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
          </label>

          {/* Budget Select */}
          <label className="flex flex-col gap-1.5">
            <span className="text-xs font-bold text-[#44474E]">الميزانية</span>
            <select
              name="budget"
              value={budget}
              onChange={(e) => setBudget(e.target.value)}
              className="w-full h-11 rounded-lg bg-surface border border-border-subtle text-navy-900 text-sm font-semibold px-3.5 focus:outline-none focus:border-gold-500 focus:ring-2 focus:ring-gold-500/20 transition-colors"
            >
              {BUDGET_OPTIONS.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
          </label>

          {/* Submit Search Button */}
          <button
            type="submit"
            className="w-full h-11 inline-flex items-center justify-center gap-2 px-6 rounded-lg bg-navy-900 text-white font-bold text-sm border border-gold-500/70 hover:bg-navy-800 hover:border-gold-400 transition-colors duration-200 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold-500"
          >
            <Search className="w-4 h-4 text-gold-400" aria-hidden="true" />
            <span>بحث</span>
          </button>
        </motion.form>
      </div>
    </section>
  );
}
