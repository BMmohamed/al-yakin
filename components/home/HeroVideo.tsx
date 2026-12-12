"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { ArrowLeft, MessageCircle, Sparkles } from "lucide-react";
import { logInquiryFromSite, useShowroomStore } from "@/lib/showroomStore";
import { getGeneralInquiryWhatsAppUrl } from "@/lib/whatsapp";

const VIDEO_SRC = "/videos/hero-intro.mp4";
/** Light-grey studio backdrop of the video; letterboxing blends into it. */
const STUDIO_BG = "#91929B";
/** Playback time (s) at which the CTAs fade in. */
const REVEAL_AT_SECONDS = 2.6;
/** Safety net: never keep the UI hidden longer than this (ms). */
const REVEAL_FALLBACK_MS = 3000;

/**
 * The <video> is written as raw HTML so the server-rendered markup carries
 * the `muted` attribute (React only sets it as a property after hydration).
 * iOS Safari autoplays only videos that are muted in the markup, so this
 * starts playback as soon as the HTML arrives, without waiting for React.
 */
const VIDEO_HTML = `<video src="${VIDEO_SRC}" autoplay muted playsinline webkit-playsinline preload="auto" disablepictureinpicture aria-hidden="true" tabindex="-1" class="block w-full aspect-video object-contain" style="background-color:${STUDIO_BG}"></video>`;

/** Small trust badges under the CTAs: edit the wording here. */
const HERO_BADGES = [
  { icon: Sparkles, label: "جديد كلياً 2026" },
] as const;

/** True once the first full page load has been handled (not client navigations). */
let initialLoadHandled = false;

/** Jump to the top without the html `scroll-smooth` animation. */
function jumpToTop() {
  const root = document.documentElement;
  const previous = root.style.scrollBehavior;
  root.style.scrollBehavior = "auto";
  window.scrollTo(0, 0);
  root.style.scrollBehavior = previous;
}

export function HeroVideo() {
  const videoHostRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const revealedRef = useRef(false);
  const finishedRef = useRef(false);
  const [revealed, setRevealed] = useState(false);
  const [frozen, setFrozen] = useState(false);
  const { homepage } = useShowroomStore();
  const whatsappUrl = getGeneralInquiryWhatsAppUrl(homepage.whatsappNumber);

  const reveal = useCallback(() => {
    if (revealedRef.current) return;
    revealedRef.current = true;
    setRevealed(true);
  }, []);

  /**
   * Copy the frame on screen into a canvas laid over the video. iOS Safari
   * drops the decoded frame of an off-screen video and shows its first frame
   * again when it scrolls back into view; the canvas keeps the final frame.
   */
  const freezeFrame = useCallback((video: HTMLVideoElement) => {
    finishedRef.current = true;
    // Without `autoplay`, Safari will not restart the video on re-entry.
    video.autoplay = false;
    video.removeAttribute("autoplay");
    video.pause();
    const canvas = canvasRef.current;
    if (!canvas || !video.videoWidth) return;
    try {
      canvas.width = video.videoWidth;
      canvas.height = video.videoHeight;
      canvas.getContext("2d")?.drawImage(video, 0, 0);
      setFrozen(true);
    } catch {
      // Canvas unavailable: the video element still shows the frame.
    }
  }, []);

  /** Stop playback and rest on the final frame. */
  const showLastFrame = useCallback(
    (video: HTMLVideoElement) => {
      finishedRef.current = true;
      video.pause();
      const seek = () => {
        if (!Number.isFinite(video.duration)) return;
        video.addEventListener("seeked", () => freezeFrame(video), { once: true });
        video.currentTime = Math.max(0, video.duration - 0.05);
      };
      if (video.readyState >= HTMLMediaElement.HAVE_METADATA) seek();
      else video.addEventListener("loadedmetadata", seek, { once: true });
    },
    [freezeFrame]
  );

  /**
   * Always open the home page on the intro. iOS Safari reopens a tab, or
   * reloads it, at the old scroll position or at a `#section` hash left in
   * the address bar, which drops the visitor straight into the car list.
   */
  useEffect(() => {
    if (initialLoadHandled) return;
    initialLoadHandled = true;

    const nav = performance.getEntriesByType?.("navigation")[0] as
      | PerformanceNavigationTiming
      | undefined;
    const hasHash = window.location.hash.length > 1;
    const forceTop =
      nav?.type === "reload" || (nav?.type === "back_forward" && hasHash);

    // One-shot work for this page load: deliberately no cleanup, so a
    // StrictMode effect re-run (which the flag above skips) cannot cancel it.
    if (hasHash) {
      // A fresh visit to /#section still lands on that section; the hash is
      // then dropped so a later reload or reopened tab starts at the top.
      window.setTimeout(() => {
        if (window.location.hash.length <= 1) return;
        const url = window.location.pathname + window.location.search;
        window.history.replaceState(window.history.state, "", url);
      }, 1500);
    }
    if (!forceTop) return;

    // Never yank the page away once the visitor has started scrolling.
    let userMoved = false;
    const moveEvents = ["touchstart", "wheel", "keydown"] as const;
    const onMove = () => {
      userMoved = true;
    };
    moveEvents.forEach((type) =>
      window.addEventListener(type, onMove, { once: true, passive: true })
    );
    const toTop = () => {
      if (!userMoved) jumpToTop();
    };

    // Stop the browser restoring the old position for this load only, then
    // hand restoration back so the back button keeps working elsewhere.
    const history = window.history;
    const restoration = history.scrollRestoration;
    history.scrollRestoration = "manual";

    toTop();
    // Safari applies its own restoration late (around `load`), so repeat.
    requestAnimationFrame(toTop);
    if (document.readyState !== "complete") {
      window.addEventListener("load", toTop, { once: true });
    }
    window.setTimeout(toTop, 300);
    window.setTimeout(() => {
      toTop();
      history.scrollRestoration = restoration;
      moveEvents.forEach((type) => window.removeEventListener(type, onMove));
    }, 1200);
  }, []);

  useEffect(() => {
    const video = videoHostRef.current?.querySelector("video");
    if (!video) return;
    video.muted = true;
    video.defaultMuted = true;

    const onTimeUpdate = () => {
      if (video.currentTime >= REVEAL_AT_SECONDS) reveal();
    };
    const onEnded = () => {
      reveal();
      freezeFrame(video);
    };
    video.addEventListener("timeupdate", onTimeUpdate);
    video.addEventListener("ended", onEnded);
    video.addEventListener("error", reveal);

    // iOS pauses an autoplaying video while it is off screen. When it comes
    // back: resume it if it had not finished, or re-show the last frame.
    const onBackInView = () => {
      if (document.visibilityState !== "visible") return;
      if (finishedRef.current) {
        if (!canvasRef.current?.width) showLastFrame(video);
      } else if (video.paused && !video.ended) {
        video.play()?.catch(() => {});
      }
    };
    const observer = new IntersectionObserver((entries) => {
      if (entries.some((entry) => entry.isIntersecting)) onBackInView();
    });
    observer.observe(video);
    document.addEventListener("visibilitychange", onBackInView);
    window.addEventListener("pageshow", onBackInView);

    const resumeEvents = ["touchstart", "pointerdown", "scroll", "keydown"] as const;
    const resumeOnInteraction = () => {
      removeResume();
      video.play()?.catch(() => showLastFrame(video));
    };
    const removeResume = () =>
      resumeEvents.forEach((type) => window.removeEventListener(type, resumeOnInteraction));

    const prefersReducedMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches;
    if (video.ended) {
      onEnded();
    } else if (prefersReducedMotion) {
      showLastFrame(video);
      reveal();
    } else if (video.paused && !video.ended) {
      // Usually already playing from the HTML autoplay. If the browser blocked
      // it (e.g. iOS Low Power Mode), show the buttons now and start the video
      // on the visitor's first touch instead of leaving it frozen.
      video.play()?.catch(() => {
        reveal();
        resumeEvents.forEach((type) =>
          window.addEventListener(type, resumeOnInteraction, { once: true, passive: true })
        );
      });
    }

    const fallback = window.setTimeout(reveal, REVEAL_FALLBACK_MS);
    return () => {
      window.clearTimeout(fallback);
      removeResume();
      observer.disconnect();
      document.removeEventListener("visibilitychange", onBackInView);
      window.removeEventListener("pageshow", onBackInView);
      video.removeEventListener("timeupdate", onTimeUpdate);
      video.removeEventListener("ended", onEnded);
      video.removeEventListener("error", reveal);
    };
  }, [reveal, freezeFrame, showLastFrame]);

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
        <div className="relative">
          <div
            ref={videoHostRef}
            className="contents"
            suppressHydrationWarning
            dangerouslySetInnerHTML={{ __html: VIDEO_HTML }}
          />
          {/* Holds the final frame once the intro ends (see freezeFrame). */}
          <canvas
            ref={canvasRef}
            aria-hidden="true"
            className={`absolute inset-0 h-full w-full object-contain pointer-events-none ${
              frozen ? "" : "invisible"
            }`}
            style={{ backgroundColor: STUDIO_BG }}
          />
        </div>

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
              onClick={(event) => {
                // Scroll without writing #new-arrivals into the address bar,
                // so reopening the page later starts at the intro again.
                const target = document.getElementById("new-arrivals");
                if (!target) return;
                event.preventDefault();
                target.scrollIntoView({ behavior: "smooth" });
              }}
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
