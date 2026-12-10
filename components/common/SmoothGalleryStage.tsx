"use client";

import { useEffect, useRef, useState, type MouseEvent as ReactMouseEvent, type ReactNode } from "react";
import Image from "next/image";
import Link from "next/link";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { LUXURY_EASE } from "@/components/common/Motion";

interface SmoothGalleryStageProps {
  imageKey: string;
  src: string;
  alt: string;
  direction: number;
  sizes: string;
  priority?: boolean;
  canNavigate: boolean;
  onPrev: () => void;
  onNext: () => void;
  href?: string;
  linkAriaLabel?: string;
  containerClassName?: string;
  imageClassName?: string;
  showArrowsAlways?: boolean;
  /** With showArrowsAlways: keep the arrows off phones (swipe there). */
  hideArrowsOnPhones?: boolean;
  arrowSize?: "xs" | "sm" | "md";
  enablePinchZoom?: boolean;
  /** Runs on a click on the photo link (not after a swipe). May preventDefault. */
  onLinkClick?: (event: ReactMouseEvent<HTMLAnchorElement>) => void;
  children?: ReactNode;
}

const SLIDE_VARIANTS = {
  enter: (dir: number) => ({
    x: dir >= 0 ? "100%" : "-100%",
    opacity: 0.45,
    scale: 1.02,
  }),
  center: {
    x: "0%",
    opacity: 1,
    scale: 1,
  },
  exit: (dir: number) => ({
    x: dir >= 0 ? "-100%" : "100%",
    opacity: 0.45,
    scale: 0.98,
  }),
};

function getTouchDistance(t1: Touch, t2: Touch): number {
  return Math.hypot(t1.clientX - t2.clientX, t1.clientY - t2.clientY);
}

export function SmoothGalleryStage({
  imageKey,
  src,
  alt,
  direction,
  sizes,
  priority = false,
  canNavigate,
  onPrev,
  onNext,
  href,
  linkAriaLabel,
  containerClassName = "",
  imageClassName = "object-cover",
  showArrowsAlways = false,
  hideArrowsOnPhones = false,
  arrowSize = "md",
  enablePinchZoom = false,
  onLinkClick,
  children,
}: SmoothGalleryStageProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const dragStartXRef = useRef<number | null>(null);
  const didSwipeRef = useRef(false);
  const pinchStartDistRef = useRef<number | null>(null);
  const pinchStartScaleRef = useRef(1);
  const panStartRef = useRef<{ x: number; y: number } | null>(null);
  const lastTapRef = useRef<number>(0);

  const [zoomState, setZoomState] = useState({
    key: imageKey,
    scale: 1,
    x: 0,
    y: 0,
    interacting: false,
  });
  const zoomScale = zoomState.key === imageKey ? zoomState.scale : 1;
  const pan =
    zoomState.key === imageKey
      ? { x: zoomState.x, y: zoomState.y }
      : { x: 0, y: 0 };
  const isInteracting =
    zoomState.key === imageKey ? zoomState.interacting : false;

  const zoomScaleRef = useRef(1);
  const panRef = useRef({ x: 0, y: 0 });
  const currentKeyRef = useRef(imageKey);
  const prefersReducedMotion = useReducedMotion();

  useEffect(() => {
    if (currentKeyRef.current !== imageKey) {
      currentKeyRef.current = imageKey;
      zoomScaleRef.current = 1;
      panRef.current = { x: 0, y: 0 };
    }
  }, [imageKey]);

  const applyZoom = (
    nextScale: number,
    nextPan: { x: number; y: number },
    interacting: boolean
  ) => {
    zoomScaleRef.current = nextScale;
    panRef.current = nextPan;
    setZoomState({
      key: currentKeyRef.current,
      scale: nextScale,
      x: nextPan.x,
      y: nextPan.y,
      interacting,
    });
  };

  const resetZoom = () => {
    applyZoom(1, { x: 0, y: 0 }, false);
  };

  // Attach non-passive touch listeners for smooth two-finger pinch-to-zoom
  useEffect(() => {
    if (!enablePinchZoom) return;
    const el = containerRef.current;
    if (!el) return;

    const clampPan = (
      rawX: number,
      rawY: number,
      scale: number
    ): { x: number; y: number } => {
      if (scale <= 1.02) return { x: 0, y: 0 };
      const rect = el.getBoundingClientRect();
      const maxX = ((scale - 1) * rect.width) / 2;
      const maxY = ((scale - 1) * rect.height) / 2;
      return {
        x: Math.max(-maxX, Math.min(maxX, rawX)),
        y: Math.max(-maxY, Math.min(maxY, rawY)),
      };
    };

    const onTouchStartNative = (e: TouchEvent) => {
      if (e.touches.length === 2) {
        dragStartXRef.current = null;
        panStartRef.current = null;
        pinchStartDistRef.current = getTouchDistance(e.touches[0], e.touches[1]);
        pinchStartScaleRef.current = zoomScaleRef.current;
      } else if (e.touches.length === 1) {
        const now = Date.now();
        if (now - lastTapRef.current < 280) {
          lastTapRef.current = 0;
          if (zoomScaleRef.current > 1.05) {
            resetZoom();
          } else {
            applyZoom(2, { x: 0, y: 0 }, false);
          }
          return;
        }
        lastTapRef.current = now;

        if (zoomScaleRef.current > 1.05) {
          dragStartXRef.current = null;
          panStartRef.current = {
            x: e.touches[0].clientX - panRef.current.x,
            y: e.touches[0].clientY - panRef.current.y,
          };
        } else {
          panStartRef.current = null;
          dragStartXRef.current = e.touches[0].clientX;
          didSwipeRef.current = false;
        }
      }
    };

    const onTouchMoveNative = (e: TouchEvent) => {
      if (e.touches.length === 2 && pinchStartDistRef.current) {
        e.preventDefault();
        const currentDist = getTouchDistance(e.touches[0], e.touches[1]);
        const nextScale = Math.min(
          3.5,
          Math.max(1, pinchStartScaleRef.current * (currentDist / pinchStartDistRef.current))
        );
        const clamped = clampPan(panRef.current.x, panRef.current.y, nextScale);
        applyZoom(nextScale, clamped, true);
      } else if (
        e.touches.length === 1 &&
        zoomScaleRef.current > 1.05 &&
        panStartRef.current
      ) {
        e.preventDefault();
        const rawX = e.touches[0].clientX - panStartRef.current.x;
        const rawY = e.touches[0].clientY - panStartRef.current.y;
        const clamped = clampPan(rawX, rawY, zoomScaleRef.current);
        applyZoom(zoomScaleRef.current, clamped, true);
      }
    };

    const onTouchEndNative = (e: TouchEvent) => {
      if (e.touches.length < 2) {
        pinchStartDistRef.current = null;
      }
      if (e.touches.length === 0) {
        panStartRef.current = null;
        if (zoomScaleRef.current < 1.08) {
          resetZoom();
        } else {
          applyZoom(zoomScaleRef.current, panRef.current, false);
        }
        if (
          zoomScaleRef.current <= 1.05 &&
          dragStartXRef.current !== null &&
          canNavigate &&
          e.changedTouches[0]
        ) {
          const diff = e.changedTouches[0].clientX - dragStartXRef.current;
          dragStartXRef.current = null;
          if (Math.abs(diff) > 28) {
            didSwipeRef.current = true;
            if (diff > 0) {
              onPrev();
            } else {
              onNext();
            }
          }
        } else {
          dragStartXRef.current = null;
        }
      }
    };

    el.addEventListener("touchstart", onTouchStartNative, { passive: true });
    el.addEventListener("touchmove", onTouchMoveNative, { passive: false });
    el.addEventListener("touchend", onTouchEndNative, { passive: true });

    return () => {
      el.removeEventListener("touchstart", onTouchStartNative);
      el.removeEventListener("touchmove", onTouchMoveNative);
      el.removeEventListener("touchend", onTouchEndNative);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [enablePinchZoom, canNavigate, onPrev, onNext]);

  const handleDragStart = (clientX: number) => {
    dragStartXRef.current = clientX;
    didSwipeRef.current = false;
  };

  const handleDragEnd = (clientX: number) => {
    if (dragStartXRef.current === null || !canNavigate) {
      dragStartXRef.current = null;
      return;
    }
    const diff = clientX - dragStartXRef.current;
    dragStartXRef.current = null;
    if (Math.abs(diff) > 28) {
      didSwipeRef.current = true;
      if (diff > 0) {
        onPrev();
      } else {
        onNext();
      }
    }
  };

  const animatedSlide = (
    <div
      className="relative w-full h-full will-change-transform"
      style={
        enablePinchZoom && (zoomScale !== 1 || pan.x !== 0 || pan.y !== 0)
          ? {
              transform: `translate3d(${pan.x}px, ${pan.y}px, 0) scale(${zoomScale})`,
              transformOrigin: "center center",
              transition: isInteracting ? "none" : "transform 0.2s ease-out",
            }
          : undefined
      }
    >
      <AnimatePresence initial={false} custom={direction} mode="sync">
        <motion.div
          key={imageKey}
          custom={direction}
          variants={prefersReducedMotion ? undefined : SLIDE_VARIANTS}
          initial={prefersReducedMotion ? false : "enter"}
          animate="center"
          exit={prefersReducedMotion ? undefined : "exit"}
          transition={
            prefersReducedMotion
              ? { duration: 0.15 }
              : {
                  x: { duration: 0.38, ease: LUXURY_EASE },
                  opacity: { duration: 0.28, ease: "easeOut" },
                  scale: { duration: 0.38, ease: LUXURY_EASE },
                }
          }
          className="absolute inset-0 w-full h-full will-change-transform"
        >
          <Image
            src={src}
            alt={alt}
            fill
            priority={priority}
            sizes={sizes}
            draggable={false}
            unoptimized={/^(data:|https?:)/i.test(src)}
            className={`select-none ${imageClassName}`}
          />
        </motion.div>
      </AnimatePresence>
    </div>
  );

  const arrowBaseClass =
    arrowSize === "xs"
      ? "w-7 h-7"
      : arrowSize === "sm"
      ? "w-8 h-8"
      : "w-10 h-10 sm:w-11 sm:h-11";
  const arrowIconClass =
    arrowSize === "xs" ? "w-3.5 h-3.5" : arrowSize === "sm" ? "w-4 h-4" : "w-5 h-5";
  const arrowVisibilityClass = !showArrowsAlways
    ? "hidden sm:flex opacity-0 group-hover:opacity-100"
    : hideArrowsOnPhones
    ? "hidden sm:flex opacity-90 hover:opacity-100"
    : "flex opacity-90 hover:opacity-100";

  return (
    <div
      ref={containerRef}
      style={{
        touchAction: enablePinchZoom && zoomScale > 1.05 ? "none" : "pan-y",
      }}
      className={`relative overflow-hidden select-none ${containerClassName}`}
      onTouchStart={
        enablePinchZoom
          ? undefined
          : (e) => {
              const x = e.touches[0]?.clientX;
              if (typeof x === "number") handleDragStart(x);
            }
      }
      onTouchEnd={
        enablePinchZoom
          ? undefined
          : (e) => {
              const x = e.changedTouches[0]?.clientX;
              if (typeof x === "number") handleDragEnd(x);
            }
      }
      onPointerDown={(e) => {
        if (e.pointerType === "mouse" && e.button === 0 && zoomScale <= 1.05) {
          handleDragStart(e.clientX);
        }
      }}
      onPointerUp={(e) => {
        if (e.pointerType === "mouse" && zoomScale <= 1.05) {
          handleDragEnd(e.clientX);
        }
      }}
    >
      {href ? (
        <Link
          href={href}
          onClick={(e) => {
            if (didSwipeRef.current) {
              e.preventDefault();
              didSwipeRef.current = false;
              return;
            }
            onLinkClick?.(e);
          }}
          aria-label={linkAriaLabel}
          className="block relative w-full h-full"
        >
          {animatedSlide}
        </Link>
      ) : (
        <div className="relative w-full h-full cursor-grab active:cursor-grabbing">
          {animatedSlide}
        </div>
      )}

      {canNavigate && zoomScale <= 1.05 && (
        <>
          <button
            type="button"
            onClick={(e) => {
              e.preventDefault();
              e.stopPropagation();
              onPrev();
            }}
            aria-label="الصورة السابقة"
            className={`${arrowVisibilityClass} ${arrowBaseClass} absolute right-2.5 top-1/2 -translate-y-1/2 z-20 rounded-full bg-navy-900/75 text-white border border-white/15 hover:bg-gold-500 hover:text-navy-900 items-center justify-center transition-all shadow-md cursor-pointer`}
          >
            <ChevronRight className={arrowIconClass} />
          </button>
          <button
            type="button"
            onClick={(e) => {
              e.preventDefault();
              e.stopPropagation();
              onNext();
            }}
            aria-label="الصورة التالية"
            className={`${arrowVisibilityClass} ${arrowBaseClass} absolute left-2.5 top-1/2 -translate-y-1/2 z-20 rounded-full bg-navy-900/75 text-white border border-white/15 hover:bg-gold-500 hover:text-navy-900 items-center justify-center transition-all shadow-md cursor-pointer`}
          >
            <ChevronLeft className={arrowIconClass} />
          </button>
        </>
      )}

      {children}
    </div>
  );
}
