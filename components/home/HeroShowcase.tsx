"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { HeroCar3D } from "@/components/home/hero3d/HeroCar3D";
import {
  CAR_MODEL_PHONE_URL,
  CAR_MODEL_URL,
  PHONE_MODEL_QUERY,
  WIDE_MODEL_QUERY,
} from "@/components/home/hero3d/modelUrls";
import { useShowroomStore } from "@/lib/showroomStore";

/**
 * White photo studio behind the 3D car: a bright wall that curves softly
 * into a light-grey floor (the stage is the section's whole height, so the
 * seam sits behind the car on every screen), lit from the centre.
 */
const STUDIO_BACKDROP = {
  backgroundColor: "#f4f5f7",
  backgroundImage: [
    "radial-gradient(ellipse 55% 40% at 50% 30%, rgba(255,255,255,0.95), transparent 72%)",
    "radial-gradient(ellipse 90% 70% at 50% 55%, transparent 60%, rgba(11,30,62,0.06))",
    "linear-gradient(180deg, #eef0f3 0%, #fafbfc 30%, #ffffff 46%, #f1f2f5 60%, #e4e7ec 100%)",
  ].join(", "),
} as const;

/**
 * The wall sign and the car's button rise in once the intro is over: fade
 * in, grow from 88 % and lift 12 px. Opacity and transform only: iOS Safari
 * showed the wall sign, then filtered (blur / drop-shadow) and transformed,
 * as a blank white box, so no CSS filter here.
 */
const ENTER_SHOW = {
  opacity: 1,
  transform: "translateY(0) scale(1)",
  transition:
    "opacity 750ms cubic-bezier(0.16, 1, 0.3, 1), transform 750ms cubic-bezier(0.16, 1, 0.3, 1), background-color 200ms",
} as const;
/** Hidden during the intro; a replay fades them out softly. */
const ENTER_HIDE = {
  opacity: 0,
  transform: "translateY(12px) scale(0.88)",
  transition: "opacity 400ms ease-out, transform 400ms ease-out",
} as const;

/** The car on the stage: its page in the catalogue. */
const HERO_CAR_HREF = "/cars/jetour-dasahing-2026-1796725210679";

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

export function HeroShowcase() {
  const { homepage } = useShowroomStore();
  /** The intro is over (or there is no 3D car): show the logo. */
  const [introDone, setIntroDone] = useState(false);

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

  return (
    <section
      aria-label="الواجهة الرئيسية"
      className="relative"
      style={STUDIO_BACKDROP}
    >
      {/* Start downloading the car straight from the HTML (React hoists these
          into <head>), alongside the page's JS rather than after it. The
          request must match the model loader's: a CORS fetch, same-origin
          credentials. Each screen size fetches only its own file. */}
      <link
        rel="preload"
        href={CAR_MODEL_PHONE_URL}
        as="fetch"
        crossOrigin="anonymous"
        media={PHONE_MODEL_QUERY}
      />
      <link rel="preload" href={CAR_MODEL_URL} as="fetch" crossOrigin="anonymous" media={WIDE_MODEL_QUERY} />

      <h1 className="sr-only">
        {homepage.heroTitlePrefix} {homepage.heroTitleHighlight}
      </h1>

      {/* On desktop the frame is as wide as possible while still fitting under
          the navbar; on phones it is a full-width portrait 3:4 stage, 16:9 from
          small tablets up. */}
      <div className="relative mx-auto w-full lg:w-[min(100%,calc((100svh-5rem)*16/9))]">
        <div className="relative aspect-[3/4] w-full sm:aspect-video">
          {/* The showroom's sign, mounted on the studio wall behind the car. Out
              of the way while the parts fly about; it rises in once the car
              is assembled and the intro is over, and leaves on a replay. */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 top-[7%] flex justify-center sm:top-[5%] lg:top-[4%]"
          >
            <Image
              src="/logo.png"
              alt=""
              width={772}
              height={360}
              preload
              sizes="(min-width: 1024px) 18vw, (min-width: 640px) 24vw, 46vw"
              className="h-auto w-[46%] select-none sm:w-[24%] lg:w-[18%]"
              style={introDone ? ENTER_SHOW : ENTER_HIDE}
            />
          </div>

          <HeroCar3D
            onIntroEnd={() => setIntroDone(true)}
            onReplay={() => setIntroDone(false)}
            onUnavailable={() => setIntroDone(true)}
          />

          {/* To the car's page, once the intro has handed the car over: above
              the toolbar on phones, beside it on tablets, bottom centre on
              desktop. */}
          <div className="pointer-events-none absolute inset-x-0 bottom-14 flex justify-center sm:bottom-3 lg:bottom-6">
            <Link
              href={HERO_CAR_HREF}
              aria-hidden={!introDone}
              inert={!introDone}
              tabIndex={introDone ? undefined : -1}
              style={introDone ? ENTER_SHOW : ENTER_HIDE}
              className={`inline-flex items-center gap-2 whitespace-nowrap rounded-full bg-gold-500 px-5 py-2.5 text-sm font-bold text-navy-900 shadow-[0_12px_28px_-8px_rgba(184,155,103,0.65)] hover:bg-gold-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-navy-900 focus-visible:ring-offset-2 lg:px-7 lg:py-3.5 lg:text-base ${
                introDone ? "pointer-events-auto" : "pointer-events-none"
              }`}
            >
              <span>اكتشف جيتور داشينغ</span>
              <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>

        </div>
      </div>
    </section>
  );
}
