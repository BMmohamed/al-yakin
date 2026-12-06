"use client";

import { useState } from "react";
import Image from "next/image";
import { motion, useReducedMotion } from "framer-motion";
import { CalendarCheck, CheckCircle2, Eye, Star } from "lucide-react";
import { FadeUp, LUXURY_EASE } from "@/components/common/Motion";
import { CarDetailsModal } from "@/components/home/CarDetailsModal";
import { logInquiryFromSite, useShowroomStore } from "@/lib/showroomStore";
import { buildWhatsAppUrl } from "@/lib/whatsapp";

export function TrendingSpotlightSection() {
  const { homepage, cars } = useShowroomStore();
  const prefersReducedMotion = useReducedMotion();
  const [isDetailsOpen, setIsDetailsOpen] = useState(false);

  const linkedCar = cars.find((c) => c.id === homepage.trendingCarId);
  const imageSrc =
    homepage.trendingImage ||
    linkedCar?.colors[0]?.image ||
    "/images/cars/jetour-t2.jpg";

  const bookingMessage = [
    "السلام عليكم،",
    `أرغب في حجز موعد للمعاينة أو تجربة القيادة للسيارة المميزة (${homepage.trendingModelAr}):`,
    `• الموديل: ${homepage.trendingModelEn}`,
    "يرجى تأكيد المواعيد المتاحة في صالة العرض.",
  ].join("\n");

  const bookingUrl = buildWhatsAppUrl(bookingMessage, homepage.whatsappNumber);

  return (
    <section
      aria-labelledby="trending-spotlight-heading"
      className="relative overflow-hidden bg-navy-900 text-white py-14 lg:py-20 border-y border-gold-500/20"
    >
      {/* Subtle Golden Ambient Studio Glow */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_25%_50%,rgba(184,155,103,0.14)_0%,transparent_60%)]"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-gold-500/40 to-transparent"
      />

      <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
          {/* Right in RTL: Executive Copy & Booking CTA */}
          <FadeUp className="lg:col-span-5 flex flex-col items-start gap-5">
            <span className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-navy-800/80 border border-gold-500/40 text-xs font-bold text-gold-400">
              <Star
                className="w-3.5 h-3.5 text-gold-400 fill-gold-400 shrink-0"
                aria-hidden="true"
              />
              <span>{homepage.trendingBadge}</span>
            </span>

            <div className="space-y-2">
              <p className="font-latin text-xs sm:text-sm font-bold tracking-[0.18em] text-gold-400 uppercase">
                {homepage.trendingModelEn}
              </p>
              <h2
                id="trending-spotlight-heading"
                className="text-3xl sm:text-4xl lg:text-[2.6rem] font-extrabold leading-[1.2] text-white"
              >
                <span className="block">{homepage.trendingTitleLabel}</span>
                <span className="block mt-1 text-white">
                  {homepage.trendingModelAr}
                </span>
              </h2>
            </div>

            <p className="text-sm sm:text-base text-white/80 leading-8 max-w-xl">
              {homepage.trendingDescription}
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-2">
              <a
                href={bookingUrl}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() =>
                  logInquiryFromSite({
                    carName: homepage.trendingModelAr,
                    carId: linkedCar?.id,
                    colorAndTrim: "طلب معاينة وتجربة قيادة",
                    price: linkedCar?.hidePrice
                      ? undefined
                      : linkedCar?.startingPrice,
                    currency: linkedCar?.currency ?? "دولار",
                    source: "السيارة المميزة والتريند",
                  })
                }
                className="inline-flex items-center justify-center gap-2.5 px-6 py-3.5 rounded-xl bg-gold-500 text-navy-900 hover:bg-gold-400 font-extrabold text-sm transition-all duration-200 shadow-[0_14px_34px_-12px_rgba(184,155,103,0.65)] hover:-translate-y-0.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold-400"
              >
                <CalendarCheck className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>{homepage.trendingCtaText}</span>
              </a>

              {linkedCar && (
                <button
                  type="button"
                  onClick={() => setIsDetailsOpen(true)}
                  className="inline-flex items-center justify-center gap-2 px-5 py-3.5 rounded-xl bg-navy-800/80 text-white border border-gold-500/35 hover:border-gold-400 hover:bg-navy-800 font-bold text-sm transition-colors cursor-pointer"
                >
                  <Eye className="w-4 h-4 text-gold-400 shrink-0" aria-hidden="true" />
                  <span>عرض الفئات والأسعار</span>
                </button>
              )}
            </div>
          </FadeUp>

          {/* Left in RTL: Studio Vehicle Showcase Card */}
          <motion.div
            initial={prefersReducedMotion ? undefined : { opacity: 0, y: 20 }}
            whileInView={prefersReducedMotion ? undefined : { opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.25 }}
            transition={{ duration: 0.65, ease: LUXURY_EASE }}
            className="lg:col-span-7"
          >
            <div className="relative rounded-2xl overflow-hidden border border-gold-500/35 bg-[#08152B] shadow-[0_32px_75px_-20px_rgba(0,0,0,0.75)]">
              <div className="relative aspect-[16/10] w-full overflow-hidden">
                <Image
                  src={imageSrc}
                  alt={homepage.trendingModelAr}
                  fill
                  sizes="(max-width: 1024px) 100vw, 58vw"
                  unoptimized={/^(data:|https?:)/i.test(imageSrc)}
                  className="object-cover transition-transform duration-700 ease-out hover:scale-[1.03]"
                />
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-x-0 bottom-0 h-28 bg-gradient-to-t from-[#08152B] via-[#08152B]/40 to-transparent"
                />
              </div>

              {/* Bottom Status Pill Matching Studio Design */}
              <div className="absolute bottom-4 left-4 inline-flex items-center gap-2 px-4 py-2 rounded-full bg-navy-900/90 backdrop-blur-md border border-gold-500/40 text-xs sm:text-sm font-bold text-white/95 shadow-lg">
                <CheckCircle2
                  className="w-4 h-4 text-gold-400 shrink-0"
                  aria-hidden="true"
                />
                <span>{homepage.trendingStatusPill}</span>
              </div>
            </div>
          </motion.div>
        </div>
      </div>

      {linkedCar && (
        <CarDetailsModal
          car={isDetailsOpen ? linkedCar : null}
          onClose={() => setIsDetailsOpen(false)}
        />
      )}
    </section>
  );
}
