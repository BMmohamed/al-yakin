"use client";

import { useEffect, useRef, useState, useSyncExternalStore, type ReactNode } from "react";
import dynamic from "next/dynamic";
import Image, { getImageProps } from "next/image";
import { Minus, Plus, RotateCcw, ScanEye } from "lucide-react";
import type { HeroCarApi } from "./CarStage";

/**
 * three.js needs WebGL and `window`: the stage renders only in the browser,
 * in its own chunk, so the rest of the page does not wait for it.
 */
const CarStage = dynamic(() => import("./CarStage"), { ssr: false, loading: () => null });

/**
 * Stills of the intro's first frame, rendered from the model at the stage's
 * two shapes (3:4 on phones, 16:9 from 640 px). The car shows at once and the
 * 3D stage takes over from the identical frame, so the model's download
 * never reads as a wait. Re-render them if the model or the intro's opening
 * camera changes.
 */
const POSTER_ALT = "جيتور داشينغ";
const {
  props: { srcSet: widePosterSrcSet },
} = getImageProps({
  src: "/images/hero-car-poster-wide.webp",
  alt: POSTER_ALT,
  width: 2560,
  height: 1440,
  sizes: "100vw",
});
const { props: phonePoster } = getImageProps({
  src: "/images/hero-car-poster-portrait.webp",
  alt: POSTER_ALT,
  width: 1125,
  height: 1500,
  sizes: "100vw",
  loading: "eager",
  fetchPriority: "high",
});

/** How long the drag / zoom hint stays after the intro. */
const HINT_MS = 5000;

type HeroCar3DProps = {
  /** The intro is over and the car is the visitor's. */
  onIntroEnd?: () => void;
  /** The visitor asked to replay the intro. */
  onReplay?: () => void;
  /** No WebGL, or the model failed to load: a still image is shown. */
  onUnavailable?: () => void;
  className?: string;
};

let webglSupport: boolean | undefined;
function supportsWebGL() {
  if (webglSupport === undefined) {
    try {
      const canvas = document.createElement("canvas");
      webglSupport = Boolean(canvas.getContext("webgl2") ?? canvas.getContext("webgl"));
    } catch {
      webglSupport = false;
    }
  }
  return webglSupport;
}

const noSubscription = () => () => {};
const REDUCED_MOTION = "(prefers-reduced-motion: reduce)";
function subscribeReducedMotion(onChange: () => void) {
  const query = window.matchMedia(REDUCED_MOTION);
  query.addEventListener("change", onChange);
  return () => query.removeEventListener("change", onChange);
}

/** Car side door, drawn to match the lucide icons' 24 px / 2 px stroke. */
function CarDoorIcon({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      <path d="M4 12.5 10.5 4H19a1 1 0 0 1 1 1v14a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1z" />
      <path d="M7.5 12 11.5 7H17v5z" />
      <path d="M14.5 15.5H17" />
    </svg>
  );
}

function ControlButton({
  label,
  onClick,
  pressed,
  disabled,
  children,
}: {
  label: string;
  onClick: () => void;
  /** Set for a toggle button. */
  pressed?: boolean;
  disabled?: boolean;
  children: ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={label}
      aria-pressed={pressed}
      disabled={disabled}
      title={label}
      className={`grid h-8 w-8 place-items-center rounded-full transition-colors duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold-500 disabled:pointer-events-none disabled:opacity-35 lg:h-10 lg:w-10 ${
        pressed
          ? "bg-navy-900 text-gold-400 hover:bg-navy-800"
          : "text-navy-900 hover:bg-white hover:text-gold-600"
      }`}
    >
      {children}
    </button>
  );
}

export function HeroCar3D({ onIntroEnd, onReplay, onUnavailable, className = "" }: HeroCar3DProps) {
  const hostRef = useRef<HTMLDivElement>(null);
  const apiRef = useRef<HeroCarApi | null>(null);
  /** null on the server and during hydration, so both markups match. */
  const webgl = useSyncExternalStore<boolean | null>(noSubscription, supportsWebGL, () => null);
  const reducedMotion = useSyncExternalStore(
    subscribeReducedMotion,
    () => window.matchMedia(REDUCED_MOTION).matches,
    () => false
  );
  const [failed, setFailed] = useState(false);
  const canRender = failed ? false : webgl;
  const [ready, setReady] = useState(false);
  const [introDone, setIntroDone] = useState(false);
  const [hint, setHint] = useState(false);
  const [doorsOpen, setDoorsOpen] = useState(false);
  /** The 360° door tour is running: the camera is not the visitor's. */
  const [touring, setTouring] = useState(false);
  const interactive = introDone && !touring;
  const [active, setActive] = useState(true);

  // No WebGL: tell the hero straight away (it shows the CTAs).
  const onUnavailableRef = useRef(onUnavailable);
  useEffect(() => {
    onUnavailableRef.current = onUnavailable;
  });
  useEffect(() => {
    if (webgl === false) onUnavailableRef.current?.();
  }, [webgl]);

  // Pause rendering while the hero is scrolled away.
  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;
    const observer = new IntersectionObserver(([entry]) => setActive(entry.isIntersecting));
    observer.observe(host);
    return () => observer.disconnect();
  }, []);

  // A plain wheel scrolls the page; only Ctrl + wheel (and trackpad pinch,
  // which browsers report as Ctrl + wheel) reaches the 3D zoom.
  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;
    const onWheel = (event: WheelEvent) => {
      if (!event.ctrlKey) event.stopPropagation();
    };
    host.addEventListener("wheel", onWheel, { capture: true });
    return () => host.removeEventListener("wheel", onWheel, { capture: true });
  }, []);

  useEffect(() => {
    if (!hint) return;
    const timer = window.setTimeout(() => setHint(false), HINT_MS);
    return () => window.clearTimeout(timer);
  }, [hint]);

  return (
    <div ref={hostRef} className={`relative h-full w-full overflow-hidden ${className}`}>
      {/* The car at once, as a still; swapped for the 3D stage in the same paint. */}
      {canRender !== false && !ready && (
        <>
          <picture>
            <source media="(min-width: 640px)" srcSet={widePosterSrcSet} sizes="100vw" />
            <img {...phonePoster} alt={POSTER_ALT} className="absolute inset-0 h-full w-full object-cover" />
          </picture>
          {/* A quiet sign that the car is still on its way. */}
          <span
            aria-hidden="true"
            className="pointer-events-none absolute bottom-3 left-3 h-4 w-4 animate-spin rounded-full border-2 border-navy-900/15 border-t-gold-500 lg:bottom-5 lg:left-5"
          />
        </>
      )}

      {canRender && (
        <div
          className={`absolute inset-0 ${ready ? "opacity-100" : "opacity-0"} ${
            interactive ? "" : "pointer-events-none"
          }`}
        >
          {/* Locked during the intro and the door tour: no drag, pinch or zoom,
              and taps and wheel scrolls pass straight through to the page. */}
          <CarStage
            apiRef={apiRef}
            active={active}
            interactive={interactive}
            reducedMotion={reducedMotion}
            revealed={ready}
            onReady={() => setReady(true)}
            onIntroEnd={() => {
              setIntroDone(true);
              setHint(true);
              onIntroEnd?.();
            }}
            onInteract={() => setHint(false)}
            onTourEnd={() => setTouring(false)}
            onError={() => {
              setFailed(true);
              onUnavailable?.();
            }}
          />
        </div>
      )}

      {canRender === false && (
        <Image
          src="/images/hero-car.png"
          alt="جيتور داشينغ"
          fill
          priority
          sizes="100vw"
          className="object-contain p-6"
        />
      )}

      {ready && (
        <>
          {/* Shown, and usable, only once the intro has handed over control. */}
          <div
            role="toolbar"
            aria-label="التحكم بعرض السيارة"
            aria-hidden={!introDone}
            inert={!introDone}
            className={`absolute bottom-2 left-2 flex items-center gap-0.5 rounded-full border border-navy-900/10 bg-white/80 p-0.5 shadow-[0_8px_24px_-12px_rgba(11,30,62,0.45)] backdrop-blur-md transition-all duration-500 ease-out lg:bottom-auto lg:top-5 lg:left-5 lg:p-1 ${
              introDone ? "opacity-100 translate-y-0" : "pointer-events-none opacity-0 translate-y-1"
            }`}
          >
            <ControlButton
              label={doorsOpen ? "إغلاق الأبواب" : "فتح الأبواب"}
              pressed={doorsOpen}
              onClick={() => {
                const open = !doorsOpen;
                setDoorsOpen(open);
                // Opening runs the camera tour; shutting is instant and calm.
                setTouring(open);
                setHint(false);
                apiRef.current?.setDoors(open);
              }}
            >
              <CarDoorIcon className="h-4 w-4" />
            </ControlButton>
            <span aria-hidden="true" className="mx-0.5 h-5 w-px bg-navy-900/15" />
            <ControlButton label="تقريب" disabled={touring} onClick={() => apiRef.current?.zoom(0.8)}>
              <Plus className="h-4 w-4" aria-hidden="true" />
            </ControlButton>
            <ControlButton label="تبعيد" disabled={touring} onClick={() => apiRef.current?.zoom(1.25)}>
              <Minus className="h-4 w-4" aria-hidden="true" />
            </ControlButton>
            <span aria-hidden="true" className="mx-0.5 h-5 w-px bg-navy-900/15" />
            <ControlButton
              label="إعادة ضبط الزاوية"
              disabled={touring}
              onClick={() => apiRef.current?.resetView()}
            >
              <ScanEye className="h-4 w-4" aria-hidden="true" />
            </ControlButton>
            <ControlButton
              label="إعادة تشغيل العرض"
              onClick={() => {
                setHint(false);
                setIntroDone(false); // lock the controls again for the replay
                setDoorsOpen(false); // the stage stops any tour and shuts them first
                setTouring(false);
                onReplay?.();
                apiRef.current?.replayIntro();
              }}
            >
              <RotateCcw className="h-4 w-4" aria-hidden="true" />
            </ControlButton>
          </div>

          <p
            aria-hidden={!introDone || !hint}
            className={`pointer-events-none absolute top-2 left-2 rounded-full bg-navy-900/70 px-2.5 py-1 text-[10px] lg:px-3 lg:text-[11px] font-semibold text-white backdrop-blur-sm transition-opacity duration-500 lg:top-[4.5rem] lg:left-5 ${
              introDone && hint ? "opacity-100" : "opacity-0"
            }`}
          >
            <span className="hidden lg:inline">اسحب لتدوير السيارة · Ctrl + التمرير للتقريب</span>
            <span className="lg:hidden">اسحب جانبياً للتدوير · إصبعان للتقريب</span>
          </p>
        </>
      )}
    </div>
  );
}
