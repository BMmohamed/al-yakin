"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { ArrowLeft, MessageCircle, Sparkles } from "lucide-react";
import { useHomeIntro } from "@/components/layout/HomeIntroContext";
import { logInquiryFromSite, useShowroomStore } from "@/lib/showroomStore";
import { getGeneralInquiryWhatsAppUrl } from "@/lib/whatsapp";

const VIDEO_SRC = "/videos/hero-intro.mp4";
/** Light-grey studio backdrop of the video; letterboxing blends into it. */
const STUDIO_BG = "#91929B";
/** Playback time (s) at which the navbar and CTAs fade in. */
const REVEAL_AT_SECONDS = 2.6;
/** Safety net: never keep the UI hidden longer than this (ms). */
const REVEAL_FALLBACK_MS = 3000;

/** Small trust badges under the CTAs: edit the wording here. */
const HERO_BADGES = [
  { icon: Sparkles, label: "جديد كلياً 2026" },
] as const;

export function HeroVideo() {
  const videoRef = useRef<HTMLVideoElement>(null);
  const revealedRef = useRef(false);
  const [revealed, setRevealed] = useState(false);
  const { revealChrome } = useHomeIntro();
  const { homepage } = useShowroomStore();
  const whatsappUrl = getGeneralInquiryWhatsAppUrl(homepage.whatsappNumber);

  const reveal = useCallback(() => {
    if (revealedRef.current) return;
    revealedRef.current = true;
    setRevealed(true);
    revealChrome();
  }, [revealChrome]);

  /** Stop playback and rest on the final frame. */
  const showLastFrame = useCallback(() => {
    const video = videoRef.current;
    if (!video) return;
    video.pause();
    const seek = () => {
      if (Number.isFinite(video.duration)) {
        video.currentTime = Math.max(0, video.duration - 0.05);
      }
    };
    if (video.readyState >= HTMLMediaElement.HAVE_METADATA) seek();
    else video.addEventListener("loadedmetadata", seek, { once: true });
  }, []);

  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;

    const prefersReducedMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches;
    if (prefersReducedMotion) {
      showLastFrame();
      reveal();
      return;
    }

    // Autoplay can be blocked (data saver, browser policy): skip to the end.
    video.play()?.catch(() => {
      showLastFrame();
      reveal();
    });

    const fallback = window.setTimeout(reveal, REVEAL_FALLBACK_MS);
    return () => window.clearTimeout(fallback);
  }, [reveal, showLastFrame]);

  const handleTimeUpdate = () => {
    const video = videoRef.current;
    if (video && video.currentTime >= REVEAL_AT_SECONDS) reveal();
  };

  return (
    <section
      aria-label="الواجهة الرئيسية"
      className="relative"
      style={{ backgroundColor: STUDIO_BG }}
    >
      <h1 className="sr-only">
        {homepage.heroTitlePrefix} {homepage.heroTitleHighlight}
      </h1>

      {/* On desktop the frame is as wide as possible while still fitting under
          the navbar; on phones it is the full 16:9 frame (never cropped). */}
      <div className="relative mx-auto w-full lg:w-[min(100%,calc((100svh-5rem)*16/9))]">
        <video
          ref={videoRef}
          src={VIDEO_SRC}
          autoPlay
          muted
          playsInline
          preload="auto"
          onTimeUpdate={handleTimeUpdate}
          onEnded={reveal}
          onError={reveal}
          aria-hidden="true"
          tabIndex={-1}
          className="block w-full aspect-video object-contain"
          style={{ backgroundColor: STUDIO_BG }}
        />

        {/* CTA cluster: below the video on phones, in a column right under the
            logo on desktop, clear of the car (which ends ~70% across). */}
        <div
          inert={!revealed}
          className={`flex flex-col items-center gap-3 px-4 pt-5 pb-8 lg:absolute lg:top-[56%] lg:right-[3%] lg:w-[min(22rem,26%)] lg:items-stretch lg:p-0 transition-all duration-700 ease-out ${
            revealed
              ? "opacity-100 translate-y-0"
              : "opacity-0 translate-y-2 pointer-events-none"
          }`}
        >
          <div className="flex w-full flex-col min-[420px]:flex-row min-[420px]:justify-center lg:flex-col items-stretch gap-3 lg:gap-3.5">
            <a
              href="#new-arrivals"
              className="inline-flex items-center justify-center gap-3 px-7 lg:px-5 xl:px-7 py-3.5 xl:py-4 whitespace-nowrap rounded-lg bg-navy-900 text-white font-bold text-base xl:text-lg hover:bg-navy-800 transition-colors duration-200 shadow-[0_12px_28px_-10px_rgba(11,30,62,0.55)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold-500 focus-visible:ring-offset-2"
            >
              <span>{homepage.heroCtaText}</span>
              <ArrowLeft className="w-5 h-5 text-gold-400" aria-hidden="true" />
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
              className="inline-flex items-center justify-center gap-3 px-7 lg:px-5 xl:px-7 py-3.5 xl:py-4 whitespace-nowrap rounded-lg bg-white/80 backdrop-blur-md text-navy-900 border border-gold-500/60 hover:bg-white hover:border-gold-500 font-bold text-base xl:text-lg transition-colors duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold-500"
            >
              <MessageCircle className="w-5 h-5 text-gold-600" aria-hidden="true" />
              <span>تواصل عبر واتساب</span>
            </a>
          </div>

          {/* Bottom badges / copy: placeholder wording, easy to edit above. */}
          <ul className="flex flex-wrap justify-center lg:justify-start gap-2 text-xs font-semibold text-navy-900">
            {HERO_BADGES.map(({ icon: Icon, label }) => (
              <li
                key={label}
                className="inline-flex items-center gap-1.5 rounded-full bg-white/70 backdrop-blur-sm px-3 py-1 border border-white/80"
              >
                <Icon className="w-3.5 h-3.5 text-gold-600" aria-hidden="true" />
                <span>{label}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}
