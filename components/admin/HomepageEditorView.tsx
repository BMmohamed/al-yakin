"use client";

import { ChangeEvent, FormEvent, useRef, useState } from "react";
import Image from "next/image";
import { Award, MonitorPlay, Save, Star, Upload } from "lucide-react";
import { STUDIO_IMAGE_PRESETS } from "@/components/admin/CarsManagementView";
import {
  collectReferencedImageUrls,
  deleteStorageImages,
  uploadImageToStorage,
} from "@/lib/carImageStorage";
import { convertImageFileToWebp } from "@/lib/imageUtils";
import {
  getShowroomSnapshot,
  updateHomepageConfigInStore,
  updateSpotlightCarQuickDetails,
} from "@/lib/showroomStore";
import type { AdminCar, HomepageConfig } from "@/types/admin";

interface HomepageEditorViewProps {
  homepage: HomepageConfig;
  cars: AdminCar[];
  onNotify: (message: string) => void;
}

export function HomepageEditorView({
  homepage,
  cars,
  onNotify,
}: HomepageEditorViewProps) {
  const [heroForm, setHeroForm] = useState({
    heroBadge: homepage.heroBadge,
    heroTitlePrefix: homepage.heroTitlePrefix,
    heroTitleHighlight: homepage.heroTitleHighlight,
    heroSubtitle: homepage.heroSubtitle,
    heroCtaText: homepage.heroCtaText,
    heroImage: homepage.heroImage,
    heroCarModelLabel: homepage.heroCarModelLabel,
    heroCarPrice: String(homepage.heroCarPrice),
  });

  const initialSpotlightCar =
    cars.find((c) => c.id === homepage.spotlightCarId) ?? cars[0];

  const [spotlightId, setSpotlightId] = useState(
    initialSpotlightCar?.id ?? ""
  );
  const [spotlightStdPrice, setSpotlightStdPrice] = useState(
    String(
      initialSpotlightCar?.trims[0]?.price ??
        initialSpotlightCar?.startingPrice ??
        0
    )
  );
  const [spotlightMidPrice, setSpotlightMidPrice] = useState(
    String(
      initialSpotlightCar?.trims[1]?.price ??
        initialSpotlightCar?.startingPrice ??
        0
    )
  );
  const [spotlightFullPrice, setSpotlightFullPrice] = useState(
    String(
      initialSpotlightCar?.trims[2]?.price ??
        initialSpotlightCar?.startingPrice ??
        0
    )
  );
  const [spotlightEngine, setSpotlightEngine] = useState(
    initialSpotlightCar?.specs.engine ?? ""
  );
  const [spotlightWarranty, setSpotlightWarranty] = useState(
    initialSpotlightCar?.warranty ?? ""
  );

  const [trendingForm, setTrendingForm] = useState({
    trendingCarId: homepage.trendingCarId,
    trendingBadge: homepage.trendingBadge,
    trendingTitleLabel: homepage.trendingTitleLabel,
    trendingModelEn: homepage.trendingModelEn,
    trendingModelAr: homepage.trendingModelAr,
    trendingDescription: homepage.trendingDescription,
    trendingImage: homepage.trendingImage,
    trendingStatusPill: homepage.trendingStatusPill,
    trendingCtaText: homepage.trendingCtaText,
  });

  const handleSelectTrendingCar = (carId: string) => {
    const matched = cars.find((c) => c.id === carId);
    if (!matched) {
      setTrendingForm((p) => ({ ...p, trendingCarId: carId }));
      return;
    }

    const topFeatures =
      matched.trims[2]?.features.slice(0, 3).join("، ") ||
      matched.trims[0]?.features.slice(0, 3).join("، ") ||
      "";

    setTrendingForm((p) => ({
      ...p,
      trendingCarId: matched.id,
      trendingModelEn: `${matched.brandEn} ${matched.model}`,
      trendingModelAr: matched.modelAr,
      trendingImage: matched.colors[0]?.image || p.trendingImage,
      trendingStatusPill: `جديد كلياً • ${matched.warranty}`,
      trendingDescription: topFeatures
        ? `${matched.modelAr} (${matched.year}) — ${topFeatures}، مع فحص شامل وتسليم فوري.`
        : p.trendingDescription,
    }));
  };

  // Images uploaded to Storage since the editor opened, per section.
  const sessionUploadsRef = useRef<{ hero: Set<string>; trending: Set<string> }>({
    hero: new Set(),
    trending: new Set(),
  });

  /**
   * After the settings are saved, delete the section's previous image and any image
   * uploaded in this session but not kept. Images still used anywhere are never deleted.
   */
  const cleanupSectionImages = (
    target: "hero" | "trending",
    save: Promise<boolean>,
    previousUrl: string
  ) => {
    const candidates = [previousUrl, ...sessionUploadsRef.current[target]];
    sessionUploadsRef.current[target] = new Set();
    void save.then((ok) => {
      if (!ok) return;
      void deleteStorageImages(
        candidates,
        collectReferencedImageUrls(getShowroomSnapshot())
      );
    });
  };

  const handleSaveTrending = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const previousImage = homepage.trendingImage;
    const save = updateHomepageConfigInStore({
      trendingCarId: trendingForm.trendingCarId,
      trendingBadge: trendingForm.trendingBadge.trim(),
      trendingTitleLabel: trendingForm.trendingTitleLabel.trim(),
      trendingModelEn: trendingForm.trendingModelEn.trim(),
      trendingModelAr: trendingForm.trendingModelAr.trim(),
      trendingDescription: trendingForm.trendingDescription.trim(),
      trendingImage: trendingForm.trendingImage.trim(),
      trendingStatusPill: trendingForm.trendingStatusPill.trim(),
      trendingCtaText: trendingForm.trendingCtaText.trim(),
    });
    cleanupSectionImages("trending", save, previousImage);
    onNotify("تم تحديث قسم السيارة المميزة (التريند) أسفل الماركات.");
  };

  const handleUploadSectionImage = async (
    event: ChangeEvent<HTMLInputElement>,
    target: "hero" | "trending"
  ) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;

    try {
      const { blob, sizeKb, format } = await convertImageFileToWebp(file, {
        maxWidth: 1400,
        quality: 0.88,
      });
      const publicUrl = await uploadImageToStorage(blob, `site/${target}`);
      sessionUploadsRef.current[target].add(publicUrl);
      if (target === "hero") {
        setHeroForm((p) => ({ ...p, heroImage: publicUrl }));
      } else {
        setTrendingForm((p) => ({ ...p, trendingImage: publicUrl }));
      }
      onNotify(
        `تم رفع الصورة بصيغة ${format.toUpperCase()} (${sizeKb} KB). اضغط حفظ لتطبيقها.`
      );
    } catch (err) {
      console.error("[HomepageEditor] image upload failed:", err);
      onNotify(
        err instanceof Error
          ? err.message
          : "تعذر تحويل أو رفع الصورة؛ يرجى اختيار ملف صورة صالح."
      );
    }
  };

  const handleSelectSpotlightCar = (carId: string) => {
    setSpotlightId(carId);
    const matched = cars.find((c) => c.id === carId);
    if (matched) {
      setSpotlightStdPrice(
        String(matched.trims[0]?.price ?? matched.startingPrice)
      );
      setSpotlightMidPrice(
        String(matched.trims[1]?.price ?? matched.startingPrice)
      );
      setSpotlightFullPrice(
        String(matched.trims[2]?.price ?? matched.startingPrice)
      );
      setSpotlightEngine(matched.specs.engine);
      setSpotlightWarranty(matched.warranty);
    }
  };

  const handleSaveHero = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const previousImage = homepage.heroImage;
    const save = updateHomepageConfigInStore({
      heroBadge: heroForm.heroBadge.trim(),
      heroTitlePrefix: heroForm.heroTitlePrefix.trim(),
      heroTitleHighlight: heroForm.heroTitleHighlight.trim(),
      heroSubtitle: heroForm.heroSubtitle.trim(),
      heroCtaText: heroForm.heroCtaText.trim(),
      heroImage: heroForm.heroImage.trim(),
      heroCarModelLabel: heroForm.heroCarModelLabel.trim(),
      heroCarPrice: Number(heroForm.heroCarPrice) || homepage.heroCarPrice,
    });
    cleanupSectionImages("hero", save, previousImage);
    onNotify("تم تحديث نصوص وصورة البانر الرئيسي في الصفحة الرئيسية.");
  };

  const handleSaveSpotlight = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!spotlightId) return;

    const std = Math.max(1000, Number(spotlightStdPrice) || 20000);
    const mid = Math.max(std, Number(spotlightMidPrice) || std + 2500);
    const full = Math.max(mid, Number(spotlightFullPrice) || mid + 3000);

    updateSpotlightCarQuickDetails(spotlightId, {
      trimPrices: [std, mid, full],
      engine: spotlightEngine.trim(),
      warranty: spotlightWarranty.trim(),
    });
    onNotify("تم تحديث أسعار ومواصفات الموديل الحصري في الصفحة الرئيسية.");
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
      {/* Hero Section Editor */}
      <div className="bg-white rounded-2xl p-6 sm:p-7 border border-border-subtle shadow-[0_12px_36px_-10px_rgba(11,30,62,0.06)] flex flex-col gap-5">
        <div className="flex items-center justify-between pb-4 border-b border-border-subtle">
          <div>
            <h2 className="text-lg font-extrabold text-navy-900">
              إعدادات البانر الرئيسي (Hero)
            </h2>
            <p className="text-xs text-[#44474E]">
              تعديل النصوص والصورة الظاهرة في أعلى الصفحة الرئيسية
            </p>
          </div>
          <MonitorPlay
            className="w-6 h-6 text-gold-600 shrink-0"
            aria-hidden="true"
          />
        </div>

        <form onSubmit={handleSaveHero} className="flex flex-col gap-4">
          <label className="flex flex-col gap-1.5">
            <span className="text-xs font-bold text-navy-900">
              الشارة العلوية (Badge)
            </span>
            <input
              type="text"
              required
              value={heroForm.heroBadge}
              onChange={(e) =>
                setHeroForm((p) => ({ ...p, heroBadge: e.target.value }))
              }
              className="w-full rounded-lg bg-surface border border-border-subtle text-navy-900 text-sm py-2.5 px-3 focus:outline-none focus:border-gold-500"
            />
          </label>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <label className="flex flex-col gap-1.5">
              <span className="text-xs font-bold text-navy-900">
                بداية العنوان الرئيسي
              </span>
              <input
                type="text"
                required
                value={heroForm.heroTitlePrefix}
                onChange={(e) =>
                  setHeroForm((p) => ({
                    ...p,
                    heroTitlePrefix: e.target.value,
                  }))
                }
                className="w-full rounded-lg bg-surface border border-border-subtle text-navy-900 text-sm py-2.5 px-3 focus:outline-none focus:border-gold-500"
              />
            </label>

            <label className="flex flex-col gap-1.5">
              <span className="text-xs font-bold text-navy-900">
                الجزء الذهبي المميز
              </span>
              <input
                type="text"
                required
                value={heroForm.heroTitleHighlight}
                onChange={(e) =>
                  setHeroForm((p) => ({
                    ...p,
                    heroTitleHighlight: e.target.value,
                  }))
                }
                className="w-full rounded-lg bg-surface border border-border-subtle text-navy-900 text-sm py-2.5 px-3 focus:outline-none focus:border-gold-500"
              />
            </label>
          </div>

          <label className="flex flex-col gap-1.5">
            <span className="text-xs font-bold text-navy-900">
              النص التعريفي الفرعي
            </span>
            <textarea
              rows={3}
              required
              value={heroForm.heroSubtitle}
              onChange={(e) =>
                setHeroForm((p) => ({ ...p, heroSubtitle: e.target.value }))
              }
              className="w-full rounded-lg bg-surface border border-border-subtle text-navy-900 text-sm py-2.5 px-3 focus:outline-none focus:border-gold-500"
            />
          </label>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <label className="flex flex-col gap-1.5">
              <span className="text-xs font-bold text-navy-900">
                نص الزر الرئيسي
              </span>
              <input
                type="text"
                required
                value={heroForm.heroCtaText}
                onChange={(e) =>
                  setHeroForm((p) => ({ ...p, heroCtaText: e.target.value }))
                }
                className="w-full rounded-lg bg-surface border border-border-subtle text-navy-900 text-sm py-2.5 px-3 focus:outline-none focus:border-gold-500"
              />
            </label>

            <label className="flex flex-col gap-1.5">
              <span className="text-xs font-bold text-navy-900">
                اسم السيارة (EN)
              </span>
              <input
                type="text"
                dir="ltr"
                value={heroForm.heroCarModelLabel}
                onChange={(e) =>
                  setHeroForm((p) => ({
                    ...p,
                    heroCarModelLabel: e.target.value,
                  }))
                }
                className="w-full rounded-lg bg-surface border border-border-subtle font-latin text-xs py-2.5 px-3 focus:outline-none focus:border-gold-500"
              />
            </label>

            <label className="flex flex-col gap-1.5">
              <span className="text-xs font-bold text-navy-900">
                السعر المعروض ($)
              </span>
              <input
                type="number"
                value={heroForm.heroCarPrice}
                onChange={(e) =>
                  setHeroForm((p) => ({ ...p, heroCarPrice: e.target.value }))
                }
                className="w-full rounded-lg bg-surface border border-border-subtle font-latin text-sm py-2.5 px-3 tabular-nums focus:outline-none focus:border-gold-500"
              />
            </label>
          </div>

          <div className="flex flex-col gap-1.5">
            <span className="text-xs font-bold text-navy-900">
              صورة سيارة البانر الرئيسي
            </span>
            <div className="flex items-center gap-2">
              <select
                value={
                  STUDIO_IMAGE_PRESETS.some((p) => p.value === heroForm.heroImage)
                    ? heroForm.heroImage
                    : "custom"
                }
                onChange={(e) => {
                  if (e.target.value !== "custom") {
                    setHeroForm((p) => ({ ...p, heroImage: e.target.value }));
                  }
                }}
                className="flex-1 rounded-lg bg-surface border border-border-subtle text-navy-900 text-sm py-2.5 px-3 focus:outline-none focus:border-gold-500"
              >
                {STUDIO_IMAGE_PRESETS.map((preset) => (
                  <option key={preset.value} value={preset.value}>
                    {preset.label}
                  </option>
                ))}
                <option value="custom">صورة مخصصة / مرفوعة (WebP)</option>
              </select>
              <label className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-lg bg-navy-900 text-gold-400 text-xs font-bold cursor-pointer hover:bg-navy-800 shrink-0">
                <Upload className="w-3.5 h-3.5" />
                <span>رفع (WebP)</span>
                <input
                  type="file"
                  accept="image/*"
                  onChange={(e) => void handleUploadSectionImage(e, "hero")}
                  className="sr-only"
                />
              </label>
            </div>
          </div>

          {/* Live Navy Studio Preview */}
          <div className="flex items-center gap-4 p-4 rounded-xl bg-navy-900 text-white border border-gold-500/30">
            <div className="relative w-28 h-16 rounded-lg overflow-hidden bg-navy-800 shrink-0 flex items-center justify-center">
              <Image
                src={heroForm.heroImage || "/images/hero-car.png"}
                alt="معاينة البانر"
                fill
                unoptimized={
                  heroForm.heroImage.startsWith("data:") ||
                  heroForm.heroImage.startsWith("http")
                }
                sizes="120px"
                className={
                  heroForm.heroImage === "/images/hero-car.png"
                    ? "object-contain p-1"
                    : "object-cover"
                }
              />
            </div>
            <div className="flex flex-col">
              <span className="text-xs font-bold text-gold-400">
                معاينة خلفية البانر الحالية
              </span>
              <span className="text-xs text-white/80 mt-0.5">
                استوديو كحلي مع إضاءة ذهبية • {heroForm.heroCarModelLabel}
              </span>
            </div>
          </div>

          <button
            type="submit"
            className="w-full py-3 rounded-xl bg-navy-900 text-white border border-gold-500 hover:bg-navy-800 font-bold text-sm inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
          >
            <Save className="w-4 h-4 text-gold-400" />
            <span>حفظ إعدادات البانر</span>
          </button>
        </form>
      </div>

      {/* Flagship Spotlight Editor */}
      <div className="bg-navy-900 text-white rounded-2xl p-6 sm:p-7 border border-gold-500/40 shadow-[0_20px_50px_-14px_rgba(11,30,62,0.4)] flex flex-col gap-5">
        <div className="flex items-center justify-between pb-4 border-b border-gold-500/25">
          <div>
            <h2 className="text-lg font-extrabold text-white">
              إدارة الموديل الحصري (Spotlight)
            </h2>
            <p className="text-xs text-white/75">
              تحديد السيارة الافتراضية في قسم مقارنة الفئات وتحديث أسعارها
            </p>
          </div>
          <Award className="w-6 h-6 text-gold-400 shrink-0" aria-hidden="true" />
        </div>

        <form onSubmit={handleSaveSpotlight} className="flex flex-col gap-4">
          <label className="flex flex-col gap-1.5">
            <span className="text-xs font-bold text-gold-400">
              الموديل المختار للعرض الحصري
            </span>
            <select
              value={spotlightId}
              onChange={(e) => handleSelectSpotlightCar(e.target.value)}
              className="w-full rounded-lg bg-navy-800 border border-gold-500/35 text-white text-sm py-2.5 px-3 focus:outline-none focus:border-gold-400"
            >
              {cars.map((car) => (
                <option key={car.id} value={car.id}>
                  {car.modelAr} ({car.year})
                </option>
              ))}
            </select>
          </label>

          <div className="grid grid-cols-3 gap-3">
            <label className="flex flex-col gap-1.5">
              <span className="text-xs text-white/80 font-semibold">
                سعر ستاندر ($)
              </span>
              <input
                type="number"
                required
                value={spotlightStdPrice}
                onChange={(e) => setSpotlightStdPrice(e.target.value)}
                className="w-full rounded-lg bg-navy-800 border border-gold-500/35 text-white font-latin text-sm py-2 px-3 tabular-nums focus:outline-none focus:border-gold-400"
              />
            </label>
            <label className="flex flex-col gap-1.5">
              <span className="text-xs text-white/80 font-semibold">
                سعر نص فل ($)
              </span>
              <input
                type="number"
                required
                value={spotlightMidPrice}
                onChange={(e) => setSpotlightMidPrice(e.target.value)}
                className="w-full rounded-lg bg-navy-800 border border-gold-500/35 text-white font-latin text-sm py-2 px-3 tabular-nums focus:outline-none focus:border-gold-400"
              />
            </label>
            <label className="flex flex-col gap-1.5">
              <span className="text-xs text-white/80 font-semibold">
                سعر فل كامل ($)
              </span>
              <input
                type="number"
                required
                value={spotlightFullPrice}
                onChange={(e) => setSpotlightFullPrice(e.target.value)}
                className="w-full rounded-lg bg-navy-800 border border-gold-500/35 text-white font-latin text-sm py-2 px-3 tabular-nums focus:outline-none focus:border-gold-400"
              />
            </label>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <label className="flex flex-col gap-1.5">
              <span className="text-xs text-white/80 font-semibold">
                المحرك
              </span>
              <input
                type="text"
                dir="ltr"
                value={spotlightEngine}
                onChange={(e) => setSpotlightEngine(e.target.value)}
                className="w-full rounded-lg bg-navy-800 border border-gold-500/35 text-white font-latin text-sm py-2 px-3 focus:outline-none focus:border-gold-400"
              />
            </label>
            <label className="flex flex-col gap-1.5">
              <span className="text-xs text-white/80 font-semibold">
                الضمان
              </span>
              <input
                type="text"
                value={spotlightWarranty}
                onChange={(e) => setSpotlightWarranty(e.target.value)}
                className="w-full rounded-lg bg-navy-800 border border-gold-500/35 text-white text-sm py-2 px-3 focus:outline-none focus:border-gold-400"
              />
            </label>
          </div>

          <button
            type="submit"
            className="w-full py-3 rounded-xl bg-gold-500 text-navy-900 hover:bg-gold-400 font-extrabold text-sm inline-flex items-center justify-center gap-2 transition-colors mt-2 cursor-pointer"
          >
            <Save className="w-4 h-4" />
            <span>تحديث الموديل الحصري</span>
          </button>
        </form>
      </div>

      {/* Trending / Featured Car Section Editor (Below Brands) */}
      <div className="lg:col-span-2 bg-white rounded-2xl p-6 sm:p-7 border border-border-subtle shadow-[0_12px_36px_-10px_rgba(11,30,62,0.06)] flex flex-col gap-5">
        <div className="flex items-center justify-between pb-4 border-b border-border-subtle">
          <div>
            <h2 className="text-lg font-extrabold text-navy-900">
              السيارة المميزة والتريند (أسفل شريط الماركات)
            </h2>
            <p className="text-xs text-[#44474E]">
              اختر سيارة من المخزون أو عدّل النصوص والصورة لإبراز أحدث سيارة
              مميزة في مقدمة الصفحة الرئيسية
            </p>
          </div>
          <Star
            className="w-6 h-6 text-gold-600 fill-gold-500/20 shrink-0"
            aria-hidden="true"
          />
        </div>

        <form
          onSubmit={handleSaveTrending}
          className="grid grid-cols-1 md:grid-cols-2 gap-4"
        >
          <label className="flex flex-col gap-1.5">
            <span className="text-xs font-bold text-navy-900">
              اختيار سيارة من المخزون (تعبئة تلقائية)
            </span>
            <select
              value={trendingForm.trendingCarId}
              onChange={(e) => handleSelectTrendingCar(e.target.value)}
              className="w-full rounded-lg bg-surface border border-border-subtle text-navy-900 text-sm py-2.5 px-3 focus:outline-none focus:border-gold-500"
            >
              {cars.map((car) => (
                <option key={car.id} value={car.id}>
                  {car.modelAr} — {car.brand} ({car.year})
                </option>
              ))}
            </select>
          </label>

          <label className="flex flex-col gap-1.5">
            <span className="text-xs font-bold text-navy-900">
              شارة التريند العلوية
            </span>
            <input
              type="text"
              required
              value={trendingForm.trendingBadge}
              onChange={(e) =>
                setTrendingForm((p) => ({
                  ...p,
                  trendingBadge: e.target.value,
                }))
              }
              className="w-full rounded-lg bg-surface border border-border-subtle text-navy-900 text-sm py-2.5 px-3 focus:outline-none focus:border-gold-500"
            />
          </label>

          <label className="flex flex-col gap-1.5">
            <span className="text-xs font-bold text-navy-900">
              العنوان الفرعي (مثال: السيارة المميزة:)
            </span>
            <input
              type="text"
              required
              value={trendingForm.trendingTitleLabel}
              onChange={(e) =>
                setTrendingForm((p) => ({
                  ...p,
                  trendingTitleLabel: e.target.value,
                }))
              }
              className="w-full rounded-lg bg-surface border border-border-subtle text-navy-900 text-sm py-2.5 px-3 focus:outline-none focus:border-gold-500"
            />
          </label>

          <label className="flex flex-col gap-1.5">
            <span className="text-xs font-bold text-navy-900">
              اسم السيارة بالعربية
            </span>
            <input
              type="text"
              required
              value={trendingForm.trendingModelAr}
              onChange={(e) =>
                setTrendingForm((p) => ({
                  ...p,
                  trendingModelAr: e.target.value,
                }))
              }
              className="w-full rounded-lg bg-surface border border-border-subtle text-navy-900 text-sm py-2.5 px-3 focus:outline-none focus:border-gold-500"
            />
          </label>

          <label className="flex flex-col gap-1.5">
            <span className="text-xs font-bold text-navy-900">
              الاسم الإنجليزي
            </span>
            <input
              type="text"
              dir="ltr"
              required
              value={trendingForm.trendingModelEn}
              onChange={(e) =>
                setTrendingForm((p) => ({
                  ...p,
                  trendingModelEn: e.target.value,
                }))
              }
              className="w-full rounded-lg bg-surface border border-border-subtle text-navy-900 font-latin text-sm py-2.5 px-3 focus:outline-none focus:border-gold-500"
            />
          </label>

          <label className="flex flex-col gap-1.5">
            <span className="text-xs font-bold text-navy-900">
              شارة الضمان أسفل الصورة
            </span>
            <input
              type="text"
              required
              value={trendingForm.trendingStatusPill}
              onChange={(e) =>
                setTrendingForm((p) => ({
                  ...p,
                  trendingStatusPill: e.target.value,
                }))
              }
              className="w-full rounded-lg bg-surface border border-border-subtle text-navy-900 text-sm py-2.5 px-3 focus:outline-none focus:border-gold-500"
            />
          </label>

          <label className="flex flex-col gap-1.5 md:col-span-2">
            <span className="text-xs font-bold text-navy-900">
              الوصف التسويقي للسيارة المميزة
            </span>
            <textarea
              rows={2}
              required
              value={trendingForm.trendingDescription}
              onChange={(e) =>
                setTrendingForm((p) => ({
                  ...p,
                  trendingDescription: e.target.value,
                }))
              }
              className="w-full rounded-lg bg-surface border border-border-subtle text-navy-900 text-sm py-2.5 px-3 focus:outline-none focus:border-gold-500"
            />
          </label>

          <div className="flex flex-col gap-1.5">
            <span className="text-xs font-bold text-navy-900">
              صورة السيارة المميزة (رفع أو رابط أو اختيار سريع)
            </span>
            <div className="flex items-center gap-2">
              <input
                type="text"
                dir="ltr"
                required
                value={trendingForm.trendingImage}
                onChange={(e) =>
                  setTrendingForm((p) => ({
                    ...p,
                    trendingImage: e.target.value,
                  }))
                }
                className="flex-1 rounded-lg bg-surface border border-border-subtle text-navy-900 font-latin text-xs py-2.5 px-3 focus:outline-none focus:border-gold-500"
              />
              <label className="inline-flex items-center gap-1.5 px-3 py-2.5 rounded-lg bg-navy-900 text-gold-400 text-xs font-bold cursor-pointer hover:bg-navy-800 shrink-0">
                <Upload className="w-3.5 h-3.5" />
                <span>رفع (WebP)</span>
                <input
                  type="file"
                  accept="image/*"
                  onChange={(e) => void handleUploadSectionImage(e, "trending")}
                  className="sr-only"
                />
              </label>
            </div>
            <select
              value=""
              onChange={(e) => {
                if (e.target.value) {
                  setTrendingForm((p) => ({
                    ...p,
                    trendingImage: e.target.value,
                  }));
                }
              }}
              className="w-full rounded-lg bg-surface border border-border-subtle text-navy-900 text-xs py-2 px-3 focus:outline-none focus:border-gold-500"
            >
              <option value="">-- اختيار صورة من استوديو المعرض --</option>
              {STUDIO_IMAGE_PRESETS.map((preset) => (
                <option key={preset.value} value={preset.value}>
                  {preset.label}
                </option>
              ))}
            </select>
          </div>

          <label className="flex flex-col gap-1.5">
            <span className="text-xs font-bold text-navy-900">
              نص زر الحجز (CTA)
            </span>
            <input
              type="text"
              required
              value={trendingForm.trendingCtaText}
              onChange={(e) =>
                setTrendingForm((p) => ({
                  ...p,
                  trendingCtaText: e.target.value,
                }))
              }
              className="w-full rounded-lg bg-surface border border-border-subtle text-navy-900 text-sm py-2.5 px-3 focus:outline-none focus:border-gold-500"
            />
          </label>

          <div className="md:col-span-2 flex justify-end pt-2">
            <button
              type="submit"
              className="px-6 py-3 rounded-xl bg-navy-900 text-white hover:bg-navy-800 border border-gold-500/50 font-bold text-sm inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
            >
              <Save className="w-4 h-4 text-gold-400" />
              <span>حفظ قسم السيارة المميزة</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
