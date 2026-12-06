"use client";

import { useRef, type ReactNode } from "react";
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
  arrowSize?: "sm" | "md";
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
  arrowSize = "md",
  children,
}: SmoothGalleryStageProps) {
  const dragStartXRef = useRef<number | null>(null);
  const didSwipeRef = useRef(false);
  const prefersReducedMotion = useReducedMotion();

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
  );

  const arrowBaseClass =
    arrowSize === "sm"
      ? "w-8 h-8"
      : "w-10 h-10 sm:w-11 sm:h-11";
  const arrowIconClass = arrowSize === "sm" ? "w-4 h-4" : "w-5 h-5";
  const arrowVisibilityClass = showArrowsAlways
    ? "flex opacity-90 hover:opacity-100"
    : "hidden sm:flex opacity-0 group-hover:opacity-100";

  return (
    <div
      className={`relative overflow-hidden select-none touch-pan-y ${containerClassName}`}
      onTouchStart={(e) => {
        const x = e.touches[0]?.clientX;
        if (typeof x === "number") handleDragStart(x);
      }}
      onTouchEnd={(e) => {
        const x = e.changedTouches[0]?.clientX;
        if (typeof x === "number") handleDragEnd(x);
      }}
      onPointerDown={(e) => {
        if (e.pointerType === "mouse" && e.button === 0) {
          handleDragStart(e.clientX);
        }
      }}
      onPointerUp={(e) => {
        if (e.pointerType === "mouse") {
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
            }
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

      {canNavigate && (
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
