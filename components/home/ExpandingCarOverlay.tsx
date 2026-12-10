"use client";

import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { createPortal } from "react-dom";
import { useRouter } from "next/navigation";
import { useReducedMotion } from "framer-motion";
import {
  ArrowRight,
  Cog,
  Compass,
  ExternalLink,
  Fuel,
  MessageCircle,
  X,
} from "lucide-react";
import { EngineIcon, HorseIcon } from "@/components/common/CarSpecIcons";
import { SmoothGalleryStage } from "@/components/common/SmoothGalleryStage";
import { getCarGalleryImages } from "@/lib/carGallery";
import { logInquiryFromSite, useShowroomStore } from "@/lib/showroomStore";
import {
  formatCarSpecsSummary,
  getCarInquiryWhatsAppUrl,
} from "@/lib/whatsapp";
import { getCarCategoryLabel, type Car } from "@/types/car";

/** The card the overlay grows out of, captured when the user clicks it. */
export interface ExpandSource {
  card: HTMLElement;
  image: HTMLElement;
  title: HTMLElement;
  car: Car;
  trimIdx: number;
  colorIdx: number;
  imageUrl: string;
}

interface ExpandingCarOverlayProps {
  source: ExpandSource;
  /** Called once the card has shrunk back into its slot. */
  onClosed: () => void;
}

type Phase = "measure" | "expanding" | "open" | "fadingOut" | "collapsing";

const EXPAND_MS = 750;
const DETAILS_OUT_MS = 160;
/** Keyframes sampled per animation: enough for the easing to look exact. */
const FLIP_SAMPLES = 30;

/* ---------- Geometry ---------- */

interface Box {
  left: number;
  top: number;
  width: number;
  height: number;
}

const toBox = (r: DOMRect): Box => ({
  left: r.left,
  top: r.top,
  width: r.width,
  height: r.height,
});
const toPx = (value: string) => parseFloat(value) || 0;
const lerp = (a: number, b: number, p: number) => a + (b - a) * p;
const lerpBox = (a: Box, b: Box, p: number): Box => ({
  left: lerp(a.left, b.left, p),
  top: lerp(a.top, b.top, p),
  width: lerp(a.width, b.width, p),
  height: lerp(a.height, b.height, p),
});

/** The clicked card, read in viewport coordinates. */
interface CardRects {
  card: Box;
  cardRadius: number;
  image: Box;
  imageRadius: number;
  title: Box;
  titleFont: number;
}

function measureCard(source: ExpandSource): CardRects {
  return {
    card: toBox(source.card.getBoundingClientRect()),
    cardRadius: toPx(getComputedStyle(source.card).borderTopLeftRadius),
    image: toBox(source.image.getBoundingClientRect()),
    imageRadius: toPx(getComputedStyle(source.image).borderTopLeftRadius),
    title: toBox(source.title.getBoundingClientRect()),
    titleFont: toPx(getComputedStyle(source.title).fontSize),
  };
}

/** Elements the FLIP animation moves. */
interface FlipTargets {
  overlay: HTMLElement;
  hero: HTMLElement;
  heroInner: HTMLElement;
  title: HTMLElement;
  ghost: HTMLElement;
  details: HTMLElement;
}

/** The overlay's own expanded layout, relative to the overlay. */
interface OpenRects {
  overlay: Box;
  hero: Box;
  heroRadius: number;
  title: Box;
  titleFont: number;
}

function clearFrame(t: FlipTargets) {
  for (const el of [t.overlay, t.hero, t.heroInner, t.title, t.ghost, t.details]) {
    el.style.transform = "";
  }
  t.overlay.style.borderRadius = "";
  t.hero.style.borderRadius = "";
}

/** Reads the expanded layout. Clears any FLIP transform first. */
function measureOpen(t: FlipTargets): OpenRects {
  clearFrame(t);
  const o = t.overlay.getBoundingClientRect();
  const rel = (r: DOMRect): Box => ({
    left: r.left - o.left,
    top: r.top - o.top,
    width: r.width,
    height: r.height,
  });
  return {
    overlay: toBox(o),
    hero: rel(t.hero.getBoundingClientRect()),
    heroRadius: toPx(getComputedStyle(t.hero).borderTopLeftRadius),
    title: rel(t.title.getBoundingClientRect()),
    titleFont: toPx(getComputedStyle(t.title).fontSize),
  };
}

/** CSS cubic-bezier() as a function of time (0..1). */
function cubicBezier(x1: number, y1: number, x2: number, y2: number) {
  const bez = (a: number, b: number, u: number) =>
    3 * a * u * (1 - u) ** 2 + 3 * b * u * u * (1 - u) + u ** 3;
  return (t: number) => {
    if (t <= 0) return 0;
    if (t >= 1) return 1;
    let lo = 0;
    let hi = 1;
    let u = t;
    for (let i = 0; i < 24; i++) {
      u = (lo + hi) / 2;
      if (bez(x1, x2, u) < t) lo = u;
      else hi = u;
    }
    return bez(y1, y2, u);
  };
}

const EXPAND_EASE = cubicBezier(0.32, 0.72, 0, 1);

interface FlipFrame {
  overlay: string;
  overlayRadius: string;
  hero: string;
  heroRadius: string;
  heroInner: string;
  title: string;
  /** Undoes the overlay's scale: card snapshot and details keep true size. */
  counter: string;
}

/**
 * One frame of the FLIP: p = 0 is the card, p = 1 the expanded layout.
 * Only transforms (and border radii) change; nothing is laid out again.
 */
function flipFrame(c: CardRects, o: OpenRects, p: number): FlipFrame {
  const box = lerpBox(c.card, o.overlay, p);
  const sx = box.width / o.overlay.width;
  const sy = box.height / o.overlay.height;

  // Local transform (origin 0 0) that puts a child laid out at `from`
  // (overlay coordinates) visually at `to` (viewport coordinates).
  const place = (from: Box, to: Box) =>
    `translate3d(${(to.left - box.left) / sx - from.left}px, ${
      (to.top - box.top) / sy - from.top
    }px, 0) scale(${to.width / (from.width * sx)}, ${to.height / (from.height * sy)})`;
  // Elliptical radius that looks round under a non-uniform scale.
  const radius = (r: number, rx: number, ry: number) => `${r / rx}px / ${r / ry}px`;

  // Photo: its frame is stretched, the picture inside is scaled evenly
  // (like object-fit: cover) so it never looks squashed.
  const hero = lerpBox(c.image, { ...o.hero, left: o.hero.left + o.overlay.left, top: o.hero.top + o.overlay.top }, p);
  const nx = hero.width / o.hero.width;
  const ny = hero.height / o.hero.height;
  const cover = Math.max(nx, ny);

  // Title: scaled evenly from the card's font size, anchored top-right (RTL).
  const ts = lerp(c.titleFont / o.titleFont, 1, p);
  const right = lerp(
    c.title.left + c.title.width,
    o.overlay.left + o.title.left + o.title.width,
    p
  );
  const title: Box = {
    left: right - o.title.width * ts,
    top: lerp(c.title.top, o.overlay.top + o.title.top, p),
    width: o.title.width * ts,
    height: o.title.height * ts,
  };

  return {
    overlay: `translate3d(${box.left - o.overlay.left}px, ${box.top - o.overlay.top}px, 0) scale(${sx}, ${sy})`,
    overlayRadius: radius(lerp(c.cardRadius, 0, p), sx, sy),
    hero: place(o.hero, hero),
    heroRadius: radius(lerp(c.imageRadius, o.heroRadius, p), nx, ny),
    heroInner: `scale(${cover / nx}, ${cover / ny})`,
    title: place(o.title, title),
    counter: `scale(${1 / sx}, ${1 / sy})`,
  };
}

function applyFrame(t: FlipTargets, f: FlipFrame) {
  t.overlay.style.transform = f.overlay;
  t.overlay.style.borderRadius = f.overlayRadius;
  t.hero.style.transform = f.hero;
  t.hero.style.borderRadius = f.heroRadius;
  t.heroInner.style.transform = f.heroInner;
  t.title.style.transform = f.title;
  t.ghost.style.transform = f.counter;
  t.details.style.transform = f.counter;
}

/**
 * Plays the FLIP with the Web Animations API. Transform animations run on
 * the compositor; border radii are separate animations so they cannot pull
 * the transforms back onto the main thread.
 */
function runFlip(
  t: FlipTargets,
  c: CardRects,
  o: OpenRects,
  direction: "open" | "close",
  duration: number
): Animation[] {
  const frames: FlipFrame[] = [];
  for (let i = 0; i <= FLIP_SAMPLES; i++) {
    const eased = EXPAND_EASE(i / FLIP_SAMPLES);
    frames.push(flipFrame(c, o, direction === "open" ? eased : 1 - eased));
  }
  const animate = (
    el: HTMLElement,
    prop: "transform" | "borderRadius",
    pick: (f: FlipFrame) => string
  ) =>
    el.animate(
      frames.map((f, i) => ({ [prop]: pick(f), offset: i / FLIP_SAMPLES })),
      { duration, easing: "linear", fill: "forwards" }
    );
  return [
    animate(t.overlay, "transform", (f) => f.overlay),
    animate(t.overlay, "borderRadius", (f) => f.overlayRadius),
    animate(t.hero, "transform", (f) => f.hero),
    animate(t.hero, "borderRadius", (f) => f.heroRadius),
    animate(t.heroInner, "transform", (f) => f.heroInner),
    animate(t.title, "transform", (f) => f.title),
    animate(t.ghost, "transform", (f) => f.counter),
    animate(t.details, "transform", (f) => f.counter),
  ];
}

const allFinished = (anims: Animation[]) =>
  Promise.all(anims.map((a) => a.finished)).then(() => undefined);

/* ---------- Page: recede, scroll lock (DOM the component does not own) ---------- */

const RECEDE_TRANSITION =
  "transform 0.75s cubic-bezier(0.32, 0.72, 0, 1), opacity 0.75s cubic-bezier(0.32, 0.72, 0, 1)";

interface PageLock {
  htmlOverflow: string;
  bodyOverflow: string;
  bodyPaddingRight: string;
  cardOpacity: string;
  recede: HTMLElement | null;
  recedeCss: string;
  blockTouch: (event: TouchEvent) => void;
}

function fillGhost(ghost: HTMLElement, card: HTMLElement) {
  const clone = card.cloneNode(true) as HTMLElement;
  clone.removeAttribute("id");
  clone.querySelectorAll("[id]").forEach((n) => n.removeAttribute("id"));
  clone.setAttribute("aria-hidden", "true");
  clone.setAttribute("inert", "");
  ghost.replaceChildren(clone);
}

/**
 * Locks background scrolling without touching the scroll position:
 * overflow: hidden on <html> (which iOS Safari honours) plus a touchmove
 * guard for anything outside the overlay. No position: fixed / scrollTo,
 * so the page never jumps.
 */
function lockPage(overlay: HTMLElement, card: HTMLElement): PageLock {
  const html = document.documentElement;
  const body = document.body;
  const scrollbar = window.innerWidth - html.clientWidth;
  const recede = card.closest<HTMLElement>("section") ?? document.querySelector("main");
  const blockTouch = (event: TouchEvent) => {
    if (!overlay.contains(event.target as Node)) event.preventDefault();
  };
  const lock: PageLock = {
    htmlOverflow: html.style.overflow,
    bodyOverflow: body.style.overflow,
    bodyPaddingRight: body.style.paddingRight,
    cardOpacity: card.style.opacity,
    recede,
    recedeCss: recede?.style.cssText ?? "",
    blockTouch,
  };
  html.style.overflow = "hidden";
  body.style.overflow = "hidden";
  if (scrollbar > 0) body.style.paddingRight = `${scrollbar}px`;
  document.addEventListener("touchmove", blockTouch, { passive: false });
  return lock;
}

/** Shrinks the car grid slightly (GPU only: transform + opacity, no blur). */
function recedePage(lock: PageLock, receded: boolean) {
  const el = lock.recede;
  if (!el) return;
  if (receded) {
    const rect = el.getBoundingClientRect();
    // Scale around the middle of the viewport, so what the user is looking
    // at recedes in place.
    el.style.transformOrigin = `${window.innerWidth / 2 - rect.left}px ${
      window.innerHeight / 2 - rect.top
    }px`;
    el.style.transition = RECEDE_TRANSITION;
    el.style.willChange = "transform, opacity";
    el.style.transform = "scale(0.96)";
    el.style.opacity = "0.5";
    el.style.pointerEvents = "none";
  } else {
    el.style.transform = "scale(1)";
    el.style.opacity = "1";
  }
}

/** Card rects as they are with the grid at full size (it may be receded). */
function measureCardUnreceded(source: ExpandSource, lock: PageLock | null): CardRects {
  const el = lock?.recede;
  if (!el || !el.style.transform) return measureCard(source);
  const { transition, transform } = el.style;
  el.style.transition = "none";
  el.style.transform = "none";
  const rects = measureCard(source);
  el.style.transform = transform;
  void el.offsetWidth; // commit the receded state again before animating
  el.style.transition = transition;
  return rects;
}

function unlockPage(lock: PageLock, card: HTMLElement) {
  const html = document.documentElement;
  html.style.overflow = lock.htmlOverflow;
  document.body.style.overflow = lock.bodyOverflow;
  document.body.style.paddingRight = lock.bodyPaddingRight;
  document.removeEventListener("touchmove", lock.blockTouch);
  if (lock.recede) lock.recede.style.cssText = lock.recedeCss;
  card.style.opacity = lock.cardOpacity;
}

export function ExpandingCarOverlay({ source, onClosed }: ExpandingCarOverlayProps) {
  const { car } = source;
  const router = useRouter();
  const { homepage } = useShowroomStore();
  const prefersReducedMotion = useReducedMotion();

  const overlayRef = useRef<HTMLDivElement>(null);
  const heroRef = useRef<HTMLDivElement>(null);
  const heroInnerRef = useRef<HTMLDivElement>(null);
  const titleRef = useRef<HTMLHeadingElement>(null);
  const ghostRef = useRef<HTMLDivElement>(null);
  const detailsRef = useRef<HTMLDivElement>(null);
  const backButtonRef = useRef<HTMLButtonElement>(null);
  const timersRef = useRef<number[]>([]);
  const historyPushedRef = useRef(false);
  const closingRef = useRef(false);
  const lockRef = useRef<PageLock | null>(null);
  const animationsRef = useRef<Animation[]>([]);
  const openedRef = useRef<Promise<void>>(Promise.resolve());
  const restoreFocusRef = useRef<HTMLElement | null>(null);

  const [phase, setPhase] = useState<Phase>("measure");
  // Size of the card snapshot; read on first render, before anything changes.
  const [cardSize] = useState(() => {
    const r = source.card.getBoundingClientRect();
    return { width: r.width, height: r.height };
  });

  const [selectedTrimIdx, setSelectedTrimIdx] = useState(source.trimIdx);
  const [selectedColorIdx, setSelectedColorIdx] = useState(source.colorIdx);
  const [activePhotoIdx, setActivePhotoIdx] = useState<number | null>(null);
  const [slideDirection, setSlideDirection] = useState(1);

  const expandMs = prefersReducedMotion ? 1 : EXPAND_MS;
  const detailsOutMs = prefersReducedMotion ? 1 : DETAILS_OUT_MS;

  const later = useCallback((fn: () => void, ms: number) => {
    timersRef.current.push(window.setTimeout(fn, ms));
  }, []);

  const getTargets = useCallback((): FlipTargets | null => {
    const overlay = overlayRef.current;
    const hero = heroRef.current;
    const heroInner = heroInnerRef.current;
    const title = titleRef.current;
    const ghost = ghostRef.current;
    const details = detailsRef.current;
    if (!overlay || !hero || !heroInner || !title || !ghost || !details) return null;
    return { overlay, hero, heroInner, title, ghost, details };
  }, []);

  const releasePage = useCallback(() => {
    if (lockRef.current) unlockPage(lockRef.current, source.card);
    lockRef.current = null;
  }, [source.card]);

  /* ---------- Open ---------- */

  useLayoutEffect(() => {
    restoreFocusRef.current = document.activeElement as HTMLElement | null;
    const targets = getTargets();
    if (!targets) return;

    // 1. Measure first, before the page is locked or changed in any way.
    const cardRects = measureCard(source);
    fillGhost(targets.ghost, source.card);
    const openRects = measureOpen(targets);

    // 2. Paint the first frame exactly over the card (before the browser's
    //    first paint of the overlay, since this is a layout effect).
    applyFrame(targets, flipFrame(cardRects, openRects, 0));

    // 3. Lock scrolling (scroll position untouched).
    lockRef.current = lockPage(targets.overlay, source.card);

    // 4. Double rAF: the first frame is on screen before anything moves.
    let raf2 = 0;
    let resolveOpened: () => void = () => {};
    openedRef.current = new Promise<void>((resolve) => {
      resolveOpened = resolve;
    });
    const raf1 = requestAnimationFrame(() => {
      raf2 = requestAnimationFrame(() => {
        const lock = lockRef.current;
        if (closingRef.current || !lock) return resolveOpened();
        // The overlay now covers the card: hide the card (no unmount, no
        // state change) and let the grid recede.
        source.card.style.opacity = "0";
        recedePage(lock, true);
        setPhase("expanding");
        const anims = runFlip(targets, cardRects, openRects, "open", expandMs);
        animationsRef.current = anims;
        allFinished(anims)
          .then(() => {
            if (closingRef.current) return;
            clearFrame(targets);
            anims.forEach((a) => a.cancel());
            setPhase("open");
            backButtonRef.current?.focus({ preventScroll: true });
          })
          .catch(() => {})
          .finally(resolveOpened);
      });
    });

    // Let the browser / phone back gesture close the car instead of leaving.
    // (Guarded: React StrictMode runs this effect twice in development.)
    if (!historyPushedRef.current && !closingRef.current) {
      window.history.pushState(null, "");
      historyPushedRef.current = true;
    }

    const timers = timersRef.current;
    return () => {
      cancelAnimationFrame(raf1);
      cancelAnimationFrame(raf2);
      resolveOpened();
      timers.forEach((id) => window.clearTimeout(id));
      animationsRef.current.forEach((a) => a.cancel());
      animationsRef.current = [];
      releasePage();
    };
    // Runs once per opened card.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  /* ---------- Close ---------- */

  const runClose = useCallback(() => {
    if (closingRef.current) return;
    closingRef.current = true;
    setPhase("fadingOut");

    const finish = () => {
      releasePage(); // also restores the card's opacity
      // One frame with the card back under the overlay, then remove it.
      requestAnimationFrame(() => {
        restoreFocusRef.current?.focus?.({ preventScroll: true });
        onClosed();
      });
    };

    later(() => {
      // If the card is still opening, let it land first (no jump).
      void openedRef.current.then(() => {
        const targets = getTargets();
        const lock = lockRef.current;
        if (!targets || !lock) return finish();
        animationsRef.current.forEach((a) => a.cancel());
        targets.overlay.scrollTop = 0; // the overlay's own scroll, not the page
        const openRects = measureOpen(targets);
        const cardRects = measureCardUnreceded(source, lock);
        setPhase("collapsing");
        recedePage(lock, false);
        const anims = runFlip(targets, cardRects, openRects, "close", expandMs);
        animationsRef.current = anims;
        allFinished(anims).then(finish, finish);
      });
    }, detailsOutMs);
  }, [detailsOutMs, expandMs, getTargets, later, onClosed, releasePage, source]);

  /** Close from the UI: go back through the history entry we pushed. */
  const requestClose = useCallback(() => {
    if (closingRef.current) return;
    if (historyPushedRef.current) {
      window.history.back(); // the popstate handler runs the animation
    } else {
      runClose();
    }
  }, [runClose]);

  useEffect(() => {
    const onPopState = () => {
      historyPushedRef.current = false;
      runClose();
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") requestClose();
    };
    window.addEventListener("popstate", onPopState);
    window.addEventListener("keydown", onKeyDown);
    return () => {
      window.removeEventListener("popstate", onPopState);
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [requestClose, runClose]);

  /* ---------- Car data ---------- */

  const selectedColor = car.colors[selectedColorIdx] ?? car.colors[0];
  const selectedTrim = car.trims[selectedTrimIdx] ?? car.trims[0];
  const displayPrice = selectedTrim?.price ?? car.startingPrice;
  const gallery = getCarGalleryImages(car, selectedColor?.name);
  const galleryLen = Math.max(1, gallery.length);

  const baseImage =
    selectedColorIdx === source.colorIdx
      ? source.imageUrl
      : selectedColor?.image ?? gallery[0]?.url ?? source.imageUrl;
  const baseIdx = Math.max(
    0,
    gallery.findIndex((item) => item.url === baseImage)
  );
  const resolvedIdx =
    activePhotoIdx !== null
      ? ((activePhotoIdx % galleryLen) + galleryLen) % galleryLen
      : baseIdx;
  const displayImage =
    activePhotoIdx !== null ? gallery[resolvedIdx]?.url ?? baseImage : baseImage;

  const stepPhoto = (delta: number) => {
    if (gallery.length <= 1) return;
    setSlideDirection(delta >= 0 ? 1 : -1);
    setActivePhotoIdx((resolvedIdx + delta + gallery.length) % gallery.length);
  };

  const whatsappUrl = getCarInquiryWhatsAppUrl({
    brand: car.brand,
    model: car.model,
    year: car.year,
    trim: selectedTrim?.name,
    color: selectedColor?.name,
    price: displayPrice,
    currency: car.currency,
    hidePrice: car.hidePrice,
    specsSummary: formatCarSpecsSummary(car.specs),
    phone: homepage.whatsappNumber,
  });

  // The small photo the card already loaded: shown under the full-size one so
  // the photo never blanks out while the larger file downloads.
  const [placeholderSrc] = useState(
    () => source.image.querySelector("img")?.currentSrc ?? ""
  );
  const photoChanged = displayImage !== source.imageUrl || activePhotoIdx !== null;
  const [placeholderRetired, setPlaceholderRetired] = useState(false);
  if (photoChanged && !placeholderRetired) setPlaceholderRetired(true);

  const chromeVisible = phase === "expanding" || phase === "open";
  const backdropVisible = chromeVisible || phase === "fadingOut";

  return createPortal(
    <>
      {/* Plain dimming layer behind the card (no blur) */}
      <div
        className="car-expand-backdrop"
        data-visible={backdropVisible}
        aria-hidden="true"
      />
      <div
        ref={overlayRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="expanded-car-title"
        dir="rtl"
        data-phase={phase}
        className="car-expand"
      >
        {/* Photo: stays on screen for the whole transition */}
        <div ref={heroRef} className="car-expand-hero group">
          <div ref={heroInnerRef} className="car-expand-hero-inner">
          {/* Only until the photo first changes: after that it would show
              through the half-transparent slides while flipping. */}
          {placeholderSrc && displayImage === source.imageUrl && !placeholderRetired && (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={placeholderSrc} alt="" aria-hidden="true" className="car-expand-hero-placeholder" />
          )}
          <SmoothGalleryStage
            imageKey={displayImage}
            src={displayImage}
            alt={`${car.modelAr} - ${selectedColor?.name ?? ""}`}
            direction={slideDirection}
            sizes="100vw"
            priority
            canNavigate={gallery.length > 1 && phase === "open"}
            showArrowsAlways
            onPrev={() => stepPhoto(-1)}
            onNext={() => stepPhoto(1)}
            containerClassName="absolute inset-0 w-full h-full"
          >
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-0 bottom-0 h-24 z-10 bg-gradient-to-t from-navy-900/60 to-transparent"
            />
            {gallery.length > 1 && (
              <div className="pointer-events-none absolute bottom-3 inset-x-0 z-10 flex items-center justify-center gap-1.5">
                {gallery.slice(0, 10).map((_, idx) => (
                  <span
                    key={idx}
                    className={`h-1.5 rounded-full transition-all ${
                      idx === resolvedIdx ? "w-5 bg-gold-400" : "w-1.5 bg-white/60"
                    }`}
                  />
                ))}
              </div>
            )}
          </SmoothGalleryStage>
          </div>
        </div>

        {/* Title: stays on screen and grows into the page heading */}
        <h2 ref={titleRef} id="expanded-car-title" className="car-expand-title">
          {car.modelAr}
        </h2>

        {/* Fading snapshot of the card for the first and last frames */}
        <div
          ref={ghostRef}
          className="car-expand-ghost"
          style={{ width: cardSize.width, height: cardSize.height }}
          aria-hidden="true"
        />

        {/* Everything else: fades and slides up after the card starts growing */}
        <div ref={detailsRef} className="car-expand-details-frame">
        <div className="car-expand-details">
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5 text-xs sm:text-sm">
            <span className="font-latin font-extrabold text-gold-600 tracking-[0.12em] uppercase">
              {car.model.toLowerCase().startsWith(car.brandEn.toLowerCase())
                ? car.model
                : `${car.brandEn} ${car.model}`}
            </span>
            <span className="font-latin font-bold text-[#44474E] tabular-nums">
              {car.year}
            </span>
            <span className="text-[#44474E] font-semibold">
              {getCarCategoryLabel(car.category)}
            </span>
            {car.badge?.trim() && (
              <span className="px-2 py-0.5 rounded-md bg-navy-900 text-gold-400 text-[11px] font-bold border border-gold-500/35">
                {car.badge}
              </span>
            )}
          </div>

          <div className="mt-6 grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-10 items-start">
            {/* Price, trims, colors, actions */}
            <section
              aria-label="السعر والفئات"
              className="lg:col-span-5 space-y-5 p-4 sm:p-6 rounded-2xl bg-surface border border-border-subtle"
            >
              {car.hidePrice ? (
                <p className="text-sm font-bold text-navy-900">
                  السعر عند الطلب — تواصل معنا لأفضل عرض
                </p>
              ) : (
                <div>
                  <span className="text-xs font-semibold text-[#44474E]">
                    {`سعر فئة (${selectedTrim?.name})`}
                  </span>
                  <p className="font-latin text-3xl sm:text-4xl font-bold text-navy-900 tabular-nums">
                    {displayPrice.toLocaleString("en-US")}{" "}
                    <span className="font-sans text-base font-bold">{car.currency}</span>
                  </p>
                </div>
              )}

              {car.trims.length > 0 && (
                <div className="space-y-2">
                  <span className="text-xs font-semibold text-[#44474E]">الفئة</span>
                  <div className="flex flex-wrap gap-2" role="group" aria-label={`فئات ${car.modelAr}`}>
                    {car.trims.map((trim, idx) => {
                      const isSelected = idx === selectedTrimIdx;
                      return (
                        <button
                          key={trim.name}
                          type="button"
                          onClick={() => setSelectedTrimIdx(idx)}
                          aria-pressed={isSelected}
                          className={`px-3 py-1.5 rounded-lg text-xs sm:text-sm font-bold transition-colors cursor-pointer ${
                            isSelected
                              ? "bg-navy-900 text-gold-400 border border-gold-500/60"
                              : "bg-white text-[#44474E] border border-border-subtle hover:border-gold-500/60"
                          }`}
                        >
                          {trim.name}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {car.colors.length > 0 && (
                <div className="flex items-center justify-between gap-3 py-3 border-y border-border-subtle">
                  <div className="text-xs">
                    <span className="block text-[#44474E]">اللون المختار</span>
                    <span className="text-sm font-bold text-navy-900">{selectedColor?.name}</span>
                  </div>
                  <div className="flex items-center gap-2.5" role="group" aria-label={`ألوان ${car.modelAr}`}>
                    {car.colors.map((color, idx) => {
                      const isActive = idx === selectedColorIdx;
                      return (
                        <button
                          key={color.name}
                          type="button"
                          onClick={() => {
                            setSelectedColorIdx(idx);
                            setActivePhotoIdx(null);
                          }}
                          aria-label={color.name}
                          aria-pressed={isActive}
                          title={color.name}
                          style={{ backgroundColor: color.hex }}
                          className={`w-6 h-6 rounded-full border border-navy-900/20 cursor-pointer transition-transform ${
                            isActive ? "ring-2 ring-gold-500 ring-offset-2 scale-110" : "hover:scale-110 opacity-85"
                          }`}
                        />
                      );
                    })}
                  </div>
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <a
                  href={whatsappUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() =>
                    logInquiryFromSite({
                      carName: car.modelAr,
                      carId: car.id,
                      colorAndTrim: `${selectedColor?.name ?? ""} — ${selectedTrim?.name ?? ""}`,
                      price: car.hidePrice ? undefined : displayPrice,
                      currency: car.currency,
                      source: "بطاقة السيارة",
                    })
                  }
                  className="inline-flex items-center justify-center gap-1.5 px-4 py-3 rounded-xl bg-navy-900 text-white border border-gold-500/65 hover:bg-navy-800 font-bold text-sm transition-colors"
                >
                  <MessageCircle className="w-4 h-4 text-gold-400" aria-hidden="true" />
                  <span>{car.hidePrice ? "اطلب السعر" : "اطلب عرض سعر"}</span>
                </a>
                <a
                  href={`/cars/${car.slug}`}
                  onClick={(event) => {
                    if (event.metaKey || event.ctrlKey || event.shiftKey || event.button !== 0) return;
                    event.preventDefault();
                    // Replace the history entry this overlay pushed, so "back"
                    // from the car page returns straight to the homepage.
                    historyPushedRef.current = false;
                    router.replace(`/cars/${car.slug}`);
                  }}
                  className="inline-flex items-center justify-center gap-1.5 px-4 py-3 rounded-xl bg-white text-navy-900 border border-border-subtle hover:border-gold-500 font-bold text-sm transition-colors"
                >
                  <span>صفحة السيارة الكاملة</span>
                  <ExternalLink className="w-4 h-4 text-gold-600" aria-hidden="true" />
                </a>
              </div>
            </section>

            {/* Specs */}
            <section aria-label="المواصفات" className="lg:col-span-7 space-y-4">
              <h3 className="text-base font-extrabold text-navy-900">
                المواصفات الميكانيكية والفنية
              </h3>
              <div className="grid grid-cols-2 gap-3">
                <SpecTile icon={<EngineIcon className="w-4 h-4 text-gold-600" />} label="المحرك" value={car.specs.engine} latin />
                <SpecTile icon={<HorseIcon className="w-4 h-4 text-gold-600" />} label="القوة الحصانية" value={car.specs.horsepower} />
                <SpecTile icon={<Cog className="w-4 h-4 text-gold-600" />} label="ناقل الحركة" value={car.specs.transmission} />
                <SpecTile icon={<Fuel className="w-4 h-4 text-gold-600" />} label="نوع الوقود" value={car.specs.fuel} />
                <SpecTile icon={<Compass className="w-4 h-4 text-gold-600" />} label="نظام الدفع" value={car.specs.driveType} wide />
              </div>
              {car.description?.trim() && (
                <p className="text-sm leading-relaxed text-[#44474E] whitespace-pre-line">
                  {car.description}
                </p>
              )}
            </section>
          </div>
        </div>
        </div>
      </div>

      {/* Back / close controls */}
      <div
        className="car-expand-chrome"
        data-visible={chromeVisible}
        style={{ right: "calc(12px + env(safe-area-inset-right, 0px))" }}
      >
        <button
          ref={backButtonRef}
          type="button"
          onClick={requestClose}
          className="inline-flex items-center gap-1.5 h-10 px-4 rounded-full bg-white/90 backdrop-blur-md text-navy-900 text-sm font-bold border border-border-subtle shadow-md hover:border-gold-500 cursor-pointer"
        >
          <ArrowRight className="w-4 h-4" aria-hidden="true" />
          <span>رجوع</span>
        </button>
      </div>
      <div
        className="car-expand-chrome"
        data-visible={chromeVisible}
        style={{ left: "calc(12px + env(safe-area-inset-left, 0px))" }}
      >
        <button
          type="button"
          onClick={requestClose}
          aria-label="إغلاق تفاصيل السيارة"
          className="inline-flex items-center justify-center w-10 h-10 rounded-full bg-white/90 backdrop-blur-md text-navy-900 border border-border-subtle shadow-md hover:border-gold-500 cursor-pointer"
        >
          <X className="w-5 h-5" aria-hidden="true" />
        </button>
      </div>
    </>,
    document.body
  );
}

function SpecTile({
  icon,
  label,
  value,
  latin = false,
  wide = false,
}: {
  icon: ReactNode;
  label: string;
  value: string;
  latin?: boolean;
  wide?: boolean;
}) {
  return (
    <div className={`${wide ? "col-span-2 justify-self-center w-[calc(50%-6px)] text-center " : ""}p-3 sm:p-4 rounded-xl bg-surface border border-border-subtle`}>
      <div className={`flex items-center ${wide ? "justify-center " : ""}gap-1.5 text-[11px] sm:text-xs text-[#44474E] mb-1`}>
        <span aria-hidden="true">{icon}</span>
        <span>{label}</span>
      </div>
      <p className={`${latin ? "font-latin " : ""}text-sm sm:text-base font-bold text-navy-900`}>
        {value}
      </p>
    </div>
  );
}
