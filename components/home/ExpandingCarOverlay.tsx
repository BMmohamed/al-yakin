"use client";

import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type CSSProperties,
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

interface Geometry {
  top: number;
  left: number;
  width: number;
  height: number;
  radius: string;
  img: { top: number; left: number; width: number; height: number; radius: string };
  title: { top: number; right: number; width: number; fontSize: string };
}

function measure(source: ExpandSource): Geometry {
  const c = source.card.getBoundingClientRect();
  const i = source.image.getBoundingClientRect();
  const t = source.title.getBoundingClientRect();
  return {
    top: c.top,
    left: c.left,
    width: c.width,
    height: c.height,
    radius: getComputedStyle(source.card).borderTopLeftRadius,
    img: {
      top: i.top - c.top,
      left: i.left - c.left,
      width: i.width,
      height: i.height,
      radius: getComputedStyle(source.image).borderTopLeftRadius,
    },
    title: {
      top: t.top - c.top,
      right: c.right - t.right,
      width: t.width,
      fontSize: getComputedStyle(source.title).fontSize,
    },
  };
}

/** Elements that recede into the background while a car is open. */
function getRecedeTargets(): HTMLElement[] {
  return Array.from(
    document.querySelectorAll<HTMLElement>(
      "body > header, body > main, body > footer"
    )
  );
}

const RECEDE_TRANSITION = [
  "transform 0.75s cubic-bezier(0.32, 0.72, 0, 1)",
  "filter 0.75s cubic-bezier(0.32, 0.72, 0, 1)",
  "opacity 0.75s cubic-bezier(0.32, 0.72, 0, 1)",
].join(", ");

type SavedStyle = { el: HTMLElement; cssText: string };
type BodyStyle = { overflow: string; paddingRight: string };

/* DOM helpers kept outside the component: they act on page elements the
   component does not own (the clicked card, <main>, <body>). */

function fillGhost(ghost: HTMLElement, card: HTMLElement) {
  const clone = card.cloneNode(true) as HTMLElement;
  clone.removeAttribute("id");
  clone.querySelectorAll("[id]").forEach((n) => n.removeAttribute("id"));
  clone.setAttribute("aria-hidden", "true");
  clone.setAttribute("inert", "");
  ghost.replaceChildren(clone);
}

/** Hides the card, locks page scroll and makes the page recede. */
function takeOverPage(card: HTMLElement, reducedMotion: boolean) {
  card.style.visibility = "hidden";

  // Lock background scroll without the page jumping sideways when the
  // scrollbar disappears.
  const scrollbar = window.innerWidth - document.documentElement.clientWidth;
  const body: BodyStyle = {
    overflow: document.body.style.overflow,
    paddingRight: document.body.style.paddingRight,
  };
  document.body.style.overflow = "hidden";
  if (scrollbar > 0) document.body.style.paddingRight = `${scrollbar}px`;

  const vw = window.innerWidth;
  const vh = window.innerHeight;
  const saved: SavedStyle[] = getRecedeTargets().map((el) => {
    const entry = { el, cssText: el.style.cssText };
    const rect = el.getBoundingClientRect();
    // Scale around the middle of the viewport, not the middle of a
    // page-tall element, so what the user is looking at recedes in place.
    el.style.transformOrigin = `${vw / 2 - rect.left}px ${vh / 2 - rect.top}px`;
    el.style.transition = RECEDE_TRANSITION;
    return entry;
  });
  // Next frame: apply the receded state so it transitions.
  requestAnimationFrame(() => {
    for (const { el } of saved) {
      el.style.transform = "scale(0.94)";
      el.style.filter = reducedMotion ? "none" : "blur(6px)";
      el.style.opacity = "0.45";
      el.style.pointerEvents = "none";
    }
  });
  return { saved, body };
}

/** Brings the page back to the front (animated). */
function releaseRecede(saved: SavedStyle[]) {
  for (const { el } of saved) {
    el.style.transform = "scale(1)";
    el.style.filter = "blur(0px)";
    el.style.opacity = "1";
  }
}

/** Puts every touched element back exactly as it was. */
function restorePage(saved: SavedStyle[], body: BodyStyle, card: HTMLElement) {
  for (const { el, cssText } of saved) el.style.cssText = cssText;
  document.body.style.overflow = body.overflow;
  document.body.style.paddingRight = body.paddingRight;
  card.style.visibility = "";
}

export function ExpandingCarOverlay({ source, onClosed }: ExpandingCarOverlayProps) {
  const { car } = source;
  const router = useRouter();
  const { homepage } = useShowroomStore();
  const prefersReducedMotion = useReducedMotion();

  const overlayRef = useRef<HTMLDivElement>(null);
  const ghostRef = useRef<HTMLDivElement>(null);
  const backButtonRef = useRef<HTMLButtonElement>(null);
  const timersRef = useRef<number[]>([]);
  const historyPushedRef = useRef(false);
  const closingRef = useRef(false);
  const savedStylesRef = useRef<SavedStyle[]>([]);
  const restoreFocusRef = useRef<HTMLElement | null>(null);
  const bodyStyleRef = useRef<BodyStyle>({ overflow: "", paddingRight: "" });

  const [phase, setPhase] = useState<Phase>("measure");
  const [geom, setGeom] = useState<Geometry>(() => measure(source));

  const [selectedTrimIdx, setSelectedTrimIdx] = useState(source.trimIdx);
  const [selectedColorIdx, setSelectedColorIdx] = useState(source.colorIdx);
  const [activePhotoIdx, setActivePhotoIdx] = useState<number | null>(null);
  const [slideDirection, setSlideDirection] = useState(1);

  const expandMs = prefersReducedMotion ? 1 : EXPAND_MS;
  const detailsOutMs = prefersReducedMotion ? 1 : DETAILS_OUT_MS;

  const later = useCallback((fn: () => void, ms: number) => {
    timersRef.current.push(window.setTimeout(fn, ms));
  }, []);

  const restoreBackground = useCallback(() => {
    restorePage(savedStylesRef.current, bodyStyleRef.current, source.card);
    savedStylesRef.current = [];
  }, [source.card]);

  /* ---------- Open ---------- */

  useLayoutEffect(() => {
    restoreFocusRef.current = document.activeElement as HTMLElement | null;

    // Snapshot of the card that fades out over the first frames, so the
    // overlay starts out looking exactly like the card it replaces.
    if (ghostRef.current) fillGhost(ghostRef.current, source.card);
    const { saved, body } = takeOverPage(source.card, Boolean(prefersReducedMotion));
    savedStylesRef.current = saved;
    bodyStyleRef.current = body;

    // Commit the collapsed frame before switching to the expanded one.
    overlayRef.current?.getBoundingClientRect();
    const raf = requestAnimationFrame(() => {
      setPhase("expanding");
      later(() => {
        if (!closingRef.current) {
          setPhase("open");
          backButtonRef.current?.focus({ preventScroll: true });
        }
      }, expandMs);
    });

    // Let the browser / phone back gesture close the car instead of leaving.
    // (Guarded: React StrictMode runs this effect twice in development.)
    if (!historyPushedRef.current && !closingRef.current) {
      window.history.pushState(null, "");
      historyPushedRef.current = true;
    }

    const timers = timersRef.current;
    return () => {
      cancelAnimationFrame(raf);
      timers.forEach((id) => window.clearTimeout(id));
      restoreBackground();
    };
    // Runs once per opened card.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  /* ---------- Close ---------- */

  const runClose = useCallback(() => {
    if (closingRef.current) return;
    closingRef.current = true;
    setPhase("fadingOut");

    later(() => {
      overlayRef.current?.scrollTo({ top: 0 });
      setGeom(measure(source));
      setPhase("collapsing");
      releaseRecede(savedStylesRef.current);

      later(() => {
        restoreBackground();
        restoreFocusRef.current?.focus?.({ preventScroll: true });
        onClosed();
      }, expandMs + 30);
    }, detailsOutMs);
  }, [detailsOutMs, expandMs, later, onClosed, restoreBackground, source]);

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

  /* ---------- Geometry per phase ---------- */

  const expanded = phase === "expanding" || phase === "open" || phase === "fadingOut";

  const overlayStyle: CSSProperties = expanded
    ? { top: 0, left: 0, width: "100vw", height: "100dvh", borderRadius: 0 }
    : {
        top: geom.top,
        left: geom.left,
        width: geom.width,
        height: geom.height,
        borderRadius: geom.radius,
      };

  const heroStyle: CSSProperties = expanded
    ? {
        top: "var(--hero-top)",
        left: "calc((100% - var(--hero-w)) / 2)",
        width: "var(--hero-w)",
        height: "var(--hero-h)",
        borderRadius: "var(--hero-radius)",
      }
    : {
        top: geom.img.top,
        left: geom.img.left,
        width: geom.img.width,
        height: geom.img.height,
        borderRadius: geom.img.radius,
      };

  const titleStyle: CSSProperties = expanded
    ? {
        top: "calc(var(--hero-top) + var(--hero-h) + 20px)",
        right: "var(--inset)",
        maxWidth: "calc(100% - 2 * var(--inset))",
        fontSize: "var(--title-size)",
      }
    : {
        top: geom.title.top,
        right: geom.title.right,
        maxWidth: geom.title.width,
        fontSize: geom.title.fontSize,
      };

  const chromeVisible = phase === "expanding" || phase === "open";

  return createPortal(
    <>
      <div
        ref={overlayRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="expanded-car-title"
        dir="rtl"
        data-phase={phase}
        className="car-expand"
        style={overlayStyle}
      >
        {/* Photo: stays on screen for the whole transition */}
        <div className={`car-expand-hero group`} style={heroStyle}>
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

        {/* Title: stays on screen and grows into the page heading */}
        <h2 id="expanded-car-title" className="car-expand-title" style={titleStyle}>
          {car.modelAr}
        </h2>

        {/* Fading snapshot of the card for the first and last frames */}
        <div
          ref={ghostRef}
          className="car-expand-ghost"
          style={{ width: geom.width, height: geom.height }}
          aria-hidden="true"
        />

        {/* Everything else: fades and slides up after the card starts growing */}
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
