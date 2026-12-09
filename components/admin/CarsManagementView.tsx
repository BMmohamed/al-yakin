"use client";

import { ChangeEvent, FormEvent, useEffect, useRef, useState } from "react";
import Image from "next/image";
import {
  Download,
  Edit3,
  Eye,
  EyeOff,
  ImagePlus,
  Plus,
  RotateCcw,
  Save,
  Search,
  Star,
  Trash2,
  Upload,
  X,
} from "lucide-react";
import {
  CarFeaturesMatrixEditor,
  createDefaultMatrixRows,
  type MatrixFeatureRow,
} from "@/components/admin/CarFeaturesMatrixEditor";
import {
  collectReferencedImageUrls,
  deleteStorageFolder,
  deleteStorageImages,
  getCarImageUrls,
  isOwnStorageUrl,
  uploadImageToStorage,
} from "@/lib/carImageStorage";
import {
  addCarToStore,
  deleteCarFromStore,
  getShowroomSnapshot,
  setSpotlightCarInStore,
  toggleCarHidePriceInStore,
  toggleCarVisibilityInStore,
  updateCarInStore,
} from "@/lib/showroomStore";
import { convertImageFileToWebp } from "@/lib/imageUtils";
import type { AdminCar } from "@/types/admin";
import {
  CAR_CATEGORY_LABELS,
  getCarCategoryLabel,
  type CarBadge,
  type CarCategory,
  type CarComparisonRow,
  type CarGalleryImage,
  type ComparisonCellValue,
} from "@/types/car";

const BRAND_PRESETS = [
  { ar: "جيتور", en: "JETOUR" },
  { ar: "جيلي", en: "GEELY" },
  { ar: "شانجان", en: "CHANGAN" },
  { ar: "شيري", en: "CHERY" },
  { ar: "إم جي", en: "MG" },
  { ar: "كايي", en: "KAIYI" },
  { ar: "بي واي دي", en: "BYD" },
  { ar: "هافال", en: "HAVAL" },
] as const;

export const STUDIO_IMAGE_PRESETS = [
  { label: "جيتور T2 — رملي صحراوي", value: "/images/cars/jetour-t2.jpg" },
  { label: "جيتور T2 — رمادي مطفي", value: "/images/cars/jetour-t2-dark.jpg" },
  { label: "جيتور T2 — أبيض باندا", value: "/images/cars/jetour-t2-white.jpg" },
  { label: "جيلي مونجارو — لؤلؤي", value: "/images/cars/geely-monjaro.jpg" },
  { label: "شانجان UNI-K — فضي", value: "/images/cars/changan-unik.jpg" },
  { label: "شيري تيجو 8 برو ماكس", value: "/images/cars/chery-tiggo8.jpg" },
  { label: "إم جي HS الجديدة", value: "/images/cars/mg-hs.jpg" },
  { label: "كايي X3 برو", value: "/images/cars/kaiyi-x3pro.jpg" },
  { label: "بي واي دي سونغ بلس DM-i", value: "/images/cars/byd-songplus.jpg" },
  { label: "هافال H6 هايبرد", value: "/images/cars/haval-h6.jpg" },
  { label: "بي واي دي ديستروير 05", value: "/images/cars/byd-destroyer05.jpg" },
  { label: "سيارة الهيرو المعزولة (PNG)", value: "/images/hero-car.png" },
] as const;

interface CarFormState {
  modelAr: string;
  model: string;
  brand: string;
  brandEn: string;
  category: CarCategory;
  year: number;
  badge: CarBadge;
  hasWarranty: boolean;
  warranty: string;
  hidePrice: boolean;
  featuresTitle: string;
  description: string;
  stdEnabled: boolean;
  midEnabled: boolean;
  fullEnabled: boolean;
  stdName: string;
  midName: string;
  fullName: string;
  stdPrice: string;
  midPrice: string;
  fullPrice: string;
  engine: string;
  horsepower: string;
  transmission: string;
  fuel: string;
  driveType: string;
  image: string;
  gallery: CarGalleryImage[];
  colors: { name: string; hex: string; image?: string }[];
}

const EMPTY_FORM: CarFormState = {
  modelAr: "",
  model: "",
  brand: "جيتور",
  brandEn: "JETOUR",
  category: "SUV",
  year: 2026,
  badge: "موديل 2026",
  hasWarranty: false,
  warranty: "",
  hidePrice: false,
  featuresTitle: "",
  description: "",
  stdEnabled: true,
  midEnabled: true,
  fullEnabled: true,
  stdName: "ستاندر",
  midName: "نص فل",
  fullName: "فل كامل",
  stdPrice: "",
  midPrice: "",
  fullPrice: "",
  engine: "1.5L Turbo",
  horsepower: "180 حصان",
  transmission: "أوتوماتيك 7 سرعات DCT",
  fuel: "بنزين",
  driveType: "دفع أمامي FWD",
  image: "/images/cars/jetour-t2.jpg",
  gallery: [],
  colors: [{ name: "أبيض لؤلؤي", hex: "#F8FAFC" }],
};

interface CarsManagementViewProps {
  cars: AdminCar[];
  spotlightCarId: string;
  onNotify: (message: string) => void;
  formFocusTrigger: number;
}

export function CarsManagementView({
  cars,
  spotlightCarId,
  onNotify,
  formFocusTrigger,
}: CarsManagementViewProps) {
  const [form, setForm] = useState<CarFormState>(EMPTY_FORM);
  const [matrixRows, setMatrixRows] = useState<MatrixFeatureRow[]>(() =>
    createDefaultMatrixRows()
  );
  const [editingCarId, setEditingCarId] = useState<string | null>(null);
  const [isCustomBrand, setIsCustomBrand] = useState(false);
  const [isUploadingImages, setIsUploadingImages] = useState(false);
  // Color the next uploaded photos are tagged with ("" = shared by all colors).
  const [uploadColor, setUploadColor] = useState("");
  const [uploadProgress, setUploadProgress] = useState<{
    done: number;
    total: number;
  } | null>(null);
  const [uploadFeedback, setUploadFeedback] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [brandFilter, setBrandFilter] = useState("الكل");
  const [visibilityFilter, setVisibilityFilter] = useState<
    "all" | "visible" | "hidden"
  >("all");
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  // Storage bookkeeping: id used as the upload folder of a new (unsaved) car, and the
  // URLs uploaded since the form was opened (deleted again if the form is cancelled).
  const draftCarIdRef = useRef<string | null>(null);
  const sessionUploadsRef = useRef<Set<string>>(new Set());

  const getDraftCarId = (): string => {
    if (!draftCarIdRef.current) {
      draftCarIdRef.current = `car-${Date.now()}`;
    }
    return draftCarIdRef.current;
  };

  const discardSessionUploads = () => {
    const pending = Array.from(sessionUploadsRef.current);
    sessionUploadsRef.current = new Set();
    if (pending.length === 0) return;
    void deleteStorageImages(
      pending,
      collectReferencedImageUrls(getShowroomSnapshot())
    );
  };

  const formRef = useRef<HTMLDivElement>(null);
  const firstInputRef = useRef<HTMLInputElement>(null);
  const imageUploadInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (formFocusTrigger > 0) {
      formRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
      firstInputRef.current?.focus();
    }
  }, [formFocusTrigger]);

  const handleBrandChange = (arabicBrand: string) => {
    if (arabicBrand === "أخرى") {
      setIsCustomBrand(true);
      setForm((prev) => ({
        ...prev,
        brand: BRAND_PRESETS.some((b) => b.ar === prev.brand) ? "" : prev.brand,
        brandEn: BRAND_PRESETS.some((b) => b.en === prev.brandEn)
          ? ""
          : prev.brandEn,
      }));
      return;
    }

    const matched = BRAND_PRESETS.find((b) => b.ar === arabicBrand);
    setIsCustomBrand(false);
    setForm((prev) => ({
      ...prev,
      brand: arabicBrand,
      brandEn: matched ? matched.en : prev.brandEn,
    }));
  };

  const handleUploadImages = async (event: ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(event.target.files ?? []);
    event.target.value = "";
    if (files.length === 0) return;

    setIsUploadingImages(true);
    setUploadProgress({ done: 0, total: files.length });
    setUploadFeedback(null);

    let successCount = 0;
    let totalKb = 0;
    let lastError = "";
    const uploadFolder = `cars/${editingCarId ?? getDraftCarId()}`;

    try {
      for (let idx = 0; idx < files.length; idx += 1) {
        const file = files[idx];
        try {
          const conv = await convertImageFileToWebp(file, {
            maxWidth: 960,
            quality: 0.8,
          });
          const publicUrl = await uploadImageToStorage(conv.blob, uploadFolder);
          sessionUploadsRef.current.add(publicUrl);
          const item: CarGalleryImage = {
            url: publicUrl,
            label:
              file.name.replace(/\.[^/.]+$/, "").trim() || "صورة السيارة",
            type: "خارجية",
            ...(uploadColor ? { color: uploadColor } : {}),
          };
          successCount += 1;
          totalKb += conv.sizeKb;

          setForm((prev) => {
            const exists = prev.gallery.some((g) => g.url === item.url);
            const nextGallery = exists ? prev.gallery : [...prev.gallery, item];
            const shouldAutoPrimary =
              prev.gallery.length === 0 &&
              (prev.image === EMPTY_FORM.image ||
                !(
                  prev.image.startsWith("data:") ||
                  isOwnStorageUrl(prev.image)
                ));

            return {
              ...prev,
              image: shouldAutoPrimary ? item.url : prev.image,
              gallery: nextGallery,
            };
          });
        } catch (err) {
          lastError =
            err instanceof Error
              ? err.message
              : "تعذر قراءة أو تحويل أو رفع أحد الملفات.";
        } finally {
          setUploadProgress({ done: idx + 1, total: files.length });
        }
      }

      if (successCount === 0) {
        const msg = lastError || "تعذر قراءة أو تحويل الصور المحددة.";
        setUploadFeedback({ type: "error", text: msg });
        onNotify(msg);
        return;
      }

      const msg = lastError
        ? `تم رفع ${successCount} صورة (${totalKb} KB). تنبيه: ${lastError}`
        : `تم رفع ${successCount} صورة بنجاح (${totalKb} KB). اضغط النجمة لاختيار الصورة الأساسية.`;
      setUploadFeedback({ type: "success", text: msg });
      onNotify(msg);
    } finally {
      setIsUploadingImages(false);
      setUploadProgress(null);
    }
  };

  const handleSetPrimaryImage = (url: string) => {
    setForm((prev) => ({ ...prev, image: url }));
    onNotify("تم تعيين الصورة كصورة رئيسية لواجهة السيارة.");
  };

  const handleRemoveGalleryImage = (idx: number) => {
    setForm((prev) => {
      const removed = prev.gallery[idx];
      const nextGallery = prev.gallery.filter((_, i) => i !== idx);
      const nextPrimary =
        removed && prev.image === removed.url
          ? nextGallery[0]?.url ?? EMPTY_FORM.image
          : prev.image;
      return {
        ...prev,
        image: nextPrimary,
        gallery: nextGallery,
      };
    });
  };

  const startEditCar = (car: AdminCar) => {
    discardSessionUploads();
    draftCarIdRef.current = null;
    const stdTrim = car.trims[0];
    const midTrim = car.trims[1];
    const fullTrim = car.trims[2];

    if (car.comparisonRows && car.comparisonRows.length > 0) {
      setMatrixRows(
        car.comparisonRows.map((row, idx) => ({
          id: `edit-row-${car.id}-${idx}`,
          label: row.label,
          values: [
            stdTrim ? row.values[0] ?? false : false,
            midTrim ? row.values[1] ?? false : false,
            fullTrim ? row.values[2] ?? false : false,
          ],
        }))
      );
    } else {
      const uniqueLabels = Array.from(
        new Set(car.trims.flatMap((t) => t.features))
      );
      setMatrixRows(
        uniqueLabels.length > 0
          ? uniqueLabels.map((label, idx) => ({
              id: `edit-feat-${car.id}-${idx}`,
              label,
              values: [
                stdTrim ? stdTrim.features.includes(label) : false,
                midTrim ? midTrim.features.includes(label) : false,
                fullTrim ? fullTrim.features.includes(label) : false,
              ],
            }))
          : createDefaultMatrixRows()
      );
    }

    setEditingCarId(car.id);
    setIsCustomBrand(!BRAND_PRESETS.some((b) => b.ar === car.brand));
    setUploadColor("");
    setForm({
      modelAr: car.modelAr,
      model: car.model,
      brand: car.brand,
      brandEn: car.brandEn,
      category: car.category,
      year: car.year,
      badge: car.badge,
      hasWarranty: Boolean(car.warranty?.trim()),
      warranty: car.warranty ?? "",
      hidePrice: Boolean(car.hidePrice),
      featuresTitle: car.featuresTitle ?? "",
      description: car.description ?? "",
      stdEnabled: Boolean(stdTrim),
      midEnabled: Boolean(midTrim),
      fullEnabled: Boolean(fullTrim),
      stdName: stdTrim?.name || "ستاندر",
      midName: midTrim?.name || "نص فل",
      fullName: fullTrim?.name || "فل كامل",
      stdPrice: stdTrim ? String(stdTrim.price) : "",
      midPrice: midTrim ? String(midTrim.price) : "",
      fullPrice: fullTrim ? String(fullTrim.price) : "",
      engine: car.specs.engine,
      horsepower: car.specs.horsepower,
      transmission: car.specs.transmission,
      fuel: car.specs.fuel,
      driveType: car.specs.driveType,
      // The saved gallery starts with the primary image; colors[0].image may now
      // be that color's own photo, so prefer the gallery for the primary.
      image:
        car.gallery?.[0]?.url ??
        car.colors[0]?.image ??
        "/images/cars/jetour-t2.jpg",
      gallery:
        car.gallery && car.gallery.length > 0
          ? car.gallery
          : car.colors[0]?.image
          ? [
              {
                url: car.colors[0].image,
                label: `${car.modelAr} — الواجهة الرئيسية`,
                type: "خارجية",
              },
            ]
          : [],
      colors: car.colors.map((c) => ({
        name: c.name,
        hex: c.hex,
        image: c.image,
      })),
    });
    formRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
    onNotify(`تم فتح وضع تعديل "${car.modelAr}".`);
  };

  const resetForm = () => {
    draftCarIdRef.current = null;
    setEditingCarId(null);
    setIsCustomBrand(false);
    setUploadFeedback(null);
    setUploadColor("");
    setForm(EMPTY_FORM);
    setMatrixRows(createDefaultMatrixRows());
  };

  const handleCancelForm = () => {
    discardSessionUploads();
    resetForm();
  };

  /**
   * After a successful save, delete Storage images the car no longer uses: images it
   * had before, and images uploaded in this form session but removed before saving.
   * Anything still referenced by any car or the homepage is kept.
   */
  const cleanupReplacedImages = (
    save: Promise<boolean>,
    candidateUrls: string[],
    carLabel: string
  ) => {
    void save.then((ok) => {
      if (!ok) {
        console.error(
          `[Storage] save of "${carLabel}" failed; replaced images were kept.`
        );
        return;
      }
      void deleteStorageImages(
        candidateUrls,
        collectReferencedImageUrls(getShowroomSnapshot())
      );
    });
  };

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    const activeSlots = ([0, 1, 2] as const).filter((idx) =>
      idx === 0 ? form.stdEnabled : idx === 1 ? form.midEnabled : form.fullEnabled
    );

    if (activeSlots.length === 0) {
      onNotify("يرجى تفعيل فئة واحدة على الأقل للسيارة.");
      return;
    }

    const validMatrixRows = matrixRows.filter(
      (row) => row.label.trim().length > 0
    );

    const buildTrimFeaturesFromMatrix = (slotIdx: 0 | 1 | 2): string[] =>
      validMatrixRows
        .map((row) => {
          const val = row.values[slotIdx];
          if (val === true) return row.label.trim();
          if (typeof val === "string" && val.trim().length > 0) {
            return `${row.label.trim()}: ${val.trim()}`;
          }
          return null;
        })
        .filter((item): item is string => Boolean(item));

    const trims: { name: string; price: number; features: string[] }[] = [];
    if (form.stdEnabled) {
      trims.push({
        name: form.stdName.trim() || "ستاندر",
        price: Math.max(1000, Number(form.stdPrice) || 20000),
        features: buildTrimFeaturesFromMatrix(0),
      });
    }
    if (form.midEnabled) {
      trims.push({
        name: form.midName.trim() || "نص فل",
        price: Math.max(1000, Number(form.midPrice) || 23000),
        features: buildTrimFeaturesFromMatrix(1),
      });
    }
    if (form.fullEnabled) {
      trims.push({
        name: form.fullName.trim() || "فل كامل",
        price: Math.max(1000, Number(form.fullPrice) || 26000),
        features: buildTrimFeaturesFromMatrix(2),
      });
    }

    const comparisonRows: CarComparisonRow[] = validMatrixRows.map((row) => ({
      label: row.label.trim(),
      values: activeSlots.map((slot) => row.values[slot]) as [
        ComparisonCellValue,
        ComparisonCellValue,
        ComparisonCellValue,
      ],
    }));

    const minPrice = Math.min(...trims.map((t) => t.price));
    const finalWarranty = form.hasWarranty ? form.warranty.trim() : "";

    const primaryImageUrl = form.image.trim() || "/images/cars/jetour-t2.jpg";
    const validColorNames = new Set(
      form.colors.map((c) => c.name.trim()).filter(Boolean)
    );
    // Drop tags that point at a color that no longer exists.
    const cleanTag = (g: CarGalleryImage): CarGalleryImage => {
      const tag = g.color?.trim();
      if (tag && validColorNames.has(tag)) return { ...g, color: tag };
      const rest = { ...g };
      delete rest.color;
      return rest;
    };
    const primaryItem = form.gallery.find((g) => g.url === primaryImageUrl);
    const mergedGallery: CarGalleryImage[] = [
      cleanTag({
        url: primaryImageUrl,
        label: `${form.modelAr.trim() || "السيارة"} — الصورة الرئيسية`,
        type: "خارجية",
        ...(primaryItem?.color ? { color: primaryItem.color } : {}),
      }),
      ...form.gallery.filter((g) => g.url !== primaryImageUrl).map(cleanTag),
    ];

    // Each color's main photo is the first photo tagged with it; colors without
    // tagged photos keep the previous behavior (primary image).
    const finalColors = form.colors
      .filter((c) => c.name.trim().length > 0)
      .map((c, idx) => {
        const name = c.name.trim();
        const tagged = mergedGallery.find((g) => g.color === name)?.url;
        return {
          name,
          hex: c.hex,
          image:
            tagged ?? (idx === 0 ? primaryImageUrl : c.image || primaryImageUrl),
        };
      });

    const sessionUploads = Array.from(sessionUploadsRef.current);
    sessionUploadsRef.current = new Set();

    if (editingCarId) {
      const previousCar = cars.find((c) => c.id === editingCarId);
      const previousUrls = previousCar ? getCarImageUrls(previousCar) : [];
      const save = updateCarInStore(editingCarId, {
        brand: form.brand.trim(),
        brandEn: form.brandEn.trim().toUpperCase(),
        model: form.model.trim().toUpperCase(),
        modelAr: form.modelAr.trim(),
        year: Number(form.year) || 2026,
        category: form.category,
        startingPrice: minPrice,
        warranty: finalWarranty,
        hidePrice: form.hidePrice,
        featuresTitle: form.featuresTitle.trim(),
        description: form.description.trim(),
        badge: form.badge,
        trims,
        comparisonRows,
        colors: finalColors,
        gallery: mergedGallery,
        specs: {
          engine: form.engine.trim(),
          horsepower: form.horsepower.trim(),
          transmission: form.transmission.trim(),
          fuel: form.fuel.trim(),
          driveType: form.driveType.trim(),
        },
      });

      cleanupReplacedImages(
        save,
        [...previousUrls, ...sessionUploads],
        form.modelAr
      );
      onNotify(`تم حفظ تعديلات "${form.modelAr}" وتحديث الموقع مباشرة.`);
      resetForm();
      return;
    }

    const cleanSlug = `${form.brandEn}-${form.model}-${form.year}`
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/(^-|-$)/g, "");

    const newCar: AdminCar = {
      id: getDraftCarId(),
      slug: `${cleanSlug || "new-car"}-${Date.now()}`,
      brand: form.brand.trim(),
      brandEn: form.brandEn.trim().toUpperCase(),
      model: form.model.trim().toUpperCase(),
      modelAr: form.modelAr.trim(),
      year: Number(form.year) || 2026,
      category: form.category,
      startingPrice: minPrice,
      currency: "دولار",
      warranty: finalWarranty,
      hidePrice: form.hidePrice,
      featuresTitle: form.featuresTitle.trim(),
      description: form.description.trim(),
      badge: form.badge,
      trims,
      comparisonRows,
      colors: finalColors,
      gallery: mergedGallery,
      specs: {
        engine: form.engine.trim(),
        horsepower: form.horsepower.trim(),
        transmission: form.transmission.trim(),
        fuel: form.fuel.trim(),
        driveType: form.driveType.trim(),
      },
      isFeatured: true,
      isVisible: true,
    };

    cleanupReplacedImages(addCarToStore(newCar), sessionUploads, newCar.modelAr);
    onNotify(`تمت إضافة "${newCar.modelAr}" ونشرها في الصفحة الرئيسية بنجاح.`);
    resetForm();
  };

  const handleExportCsv = () => {
    const headers = [
      "الاسم العربي",
      "الماركة",
      "الموديل",
      "الفئة",
      "ستاندر ($)",
      "نص فل ($)",
      "فل كامل ($)",
      "الحالة",
      "الضمان",
    ];
    const rows = cars.map((car) => [
      car.modelAr,
      car.brand,
      car.model,
      getCarCategoryLabel(car.category),
      car.trims[0]?.price ?? car.startingPrice,
      car.trims[1]?.price ?? "",
      car.trims[2]?.price ?? "",
      car.isVisible ? "معروضة" : "مخفية",
      car.warranty,
    ]);
    const csv =
      "\uFEFF" +
      [headers, ...rows]
        .map((r) => r.map((cell) => `"${String(cell).replace(/"/g, '""')}"`).join(","))
        .join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "al-yaqeen-inventory-2026.csv";
    a.click();
    URL.revokeObjectURL(url);
    onNotify("تم تصدير جدول مخزون السيارات بصيغة CSV.");
  };

  const uniqueBrands = ["الكل", ...Array.from(new Set(cars.map((c) => c.brand)))];

  const filteredCars = cars.filter((car) => {
    const q = searchQuery.trim().toLowerCase();
    const matchesSearch =
      !q ||
      car.modelAr.toLowerCase().includes(q) ||
      car.model.toLowerCase().includes(q) ||
      car.brand.toLowerCase().includes(q) ||
      car.brandEn.toLowerCase().includes(q);
    const matchesBrand = brandFilter === "الكل" || car.brand === brandFilter;
    const matchesVis =
      visibilityFilter === "all" ||
      (visibilityFilter === "visible" ? car.isVisible : !car.isVisible);
    return matchesSearch && matchesBrand && matchesVis;
  });

  return (
    <div className="flex flex-col gap-8">
      {/* Add / Edit Car Form Card */}
      <div
        ref={formRef}
        id="add-car-panel"
        className="bg-white rounded-2xl p-6 sm:p-7 border border-border-subtle shadow-[0_12px_36px_-10px_rgba(11,30,62,0.06)]"
      >
        <div className="flex flex-wrap items-center justify-between gap-3 pb-4 mb-6 border-b border-border-subtle">
          <div>
            <h2 className="text-lg sm:text-xl font-extrabold text-navy-900">
              {editingCarId
                ? `تعديل بيانات: ${form.modelAr}`
                : "إضافة سيارة جديدة إلى المعرض"}
            </h2>
            <p className="text-xs sm:text-sm text-[#44474E] mt-0.5">
              أدخل بيانات السيارة والفئات والمواصفات والأسعار بالدولار لتظهر
              مباشرة في الصفحة الرئيسية.
            </p>
          </div>
          <span className="inline-flex items-center px-3 py-1 rounded-full bg-gold-100 text-navy-900 text-xs font-bold border border-gold-500/45">
            {editingCarId ? "وضع التعديل الحي" : "نشر فوري"}
          </span>
        </div>

        <form onSubmit={handleSubmit} className="space-y-6">
          {/* Core Identity Fields */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <label className="flex flex-col gap-1.5">
              <span className="text-xs font-bold text-navy-900">
                اسم السيارة بالعربي *
              </span>
              <input
                ref={firstInputRef}
                type="text"
                required
                value={form.modelAr}
                onChange={(e) =>
                  setForm((p) => ({ ...p, modelAr: e.target.value }))
                }
                placeholder="مثال: جيتور داشينغ 2026"
                className="w-full rounded-lg bg-surface border border-border-subtle text-navy-900 text-sm py-2.5 px-3 focus:outline-none focus:border-gold-500 focus:ring-1 focus:ring-gold-500"
              />
            </label>

            <label className="flex flex-col gap-1.5">
              <span className="text-xs font-bold text-navy-900">
                اسم الموديل بالإنجليزي *
              </span>
              <input
                type="text"
                required
                dir="ltr"
                value={form.model}
                onChange={(e) =>
                  setForm((p) => ({ ...p, model: e.target.value }))
                }
                placeholder="DASHING 1.6T"
                className="w-full rounded-lg bg-surface border border-border-subtle text-navy-900 font-latin text-sm py-2.5 px-3 focus:outline-none focus:border-gold-500 focus:ring-1 focus:ring-gold-500"
              />
            </label>

            <div className="grid grid-cols-2 gap-2.5">
              <div className="flex flex-col gap-1.5">
                <label className="flex flex-col gap-1.5">
                  <span className="text-xs font-bold text-navy-900">الماركة</span>
                  <select
                    value={
                      !isCustomBrand &&
                      BRAND_PRESETS.some((b) => b.ar === form.brand)
                        ? form.brand
                        : "أخرى"
                    }
                    onChange={(e) => handleBrandChange(e.target.value)}
                    className="w-full rounded-lg bg-surface border border-border-subtle text-navy-900 text-sm py-2.5 px-3 focus:outline-none focus:border-gold-500"
                  >
                    {BRAND_PRESETS.map((b) => (
                      <option key={b.en} value={b.ar}>
                        {b.ar}
                      </option>
                    ))}
                    <option value="أخرى">ماركة مخصصة</option>
                  </select>
                </label>

                {(isCustomBrand ||
                  !BRAND_PRESETS.some((b) => b.ar === form.brand)) && (
                  <input
                    type="text"
                    required
                    autoFocus
                    value={form.brand}
                    onChange={(e) =>
                      setForm((p) => ({ ...p, brand: e.target.value }))
                    }
                    placeholder="اكتب اسم الماركة (مثال: تويوتا)"
                    className="w-full rounded-lg bg-surface border border-gold-500 text-navy-900 text-sm py-2 px-3 focus:outline-none focus:ring-1 focus:ring-gold-500"
                  />
                )}
              </div>

              <label className="flex flex-col gap-1.5">
                <span className="text-xs font-bold text-navy-900">
                  الماركة (EN)
                </span>
                <input
                  type="text"
                  required
                  dir="ltr"
                  value={form.brandEn}
                  onChange={(e) =>
                    setForm((p) => ({ ...p, brandEn: e.target.value }))
                  }
                  placeholder="TOYOTA"
                  className="w-full rounded-lg bg-surface border border-border-subtle text-navy-900 font-latin text-sm py-2.5 px-3 focus:outline-none focus:border-gold-500"
                />
              </label>
            </div>

            <div className="flex flex-col gap-1.5">
              <span className="text-xs font-bold text-navy-900">الفئة</span>
              <select
                value={
                  form.category in CAR_CATEGORY_LABELS
                    ? form.category
                    : "__custom__"
                }
                onChange={(e) => {
                  const val = e.target.value;
                  setForm((p) => ({
                    ...p,
                    category: val === "__custom__" ? "" : val,
                  }));
                }}
                className="w-full rounded-lg bg-surface border border-border-subtle text-navy-900 text-sm py-2.5 px-3 focus:outline-none focus:border-gold-500"
              >
                {Object.keys(CAR_CATEGORY_LABELS).map((cat) => (
                  <option key={cat} value={cat}>
                    {CAR_CATEGORY_LABELS[cat]}
                  </option>
                ))}
                <option value="__custom__">أخرى (إضافة فئة مخصصة)</option>
              </select>
              {!(form.category in CAR_CATEGORY_LABELS) && (
                <input
                  type="text"
                  required
                  value={form.category}
                  onChange={(e) =>
                    setForm((p) => ({ ...p, category: e.target.value }))
                  }
                  placeholder="اكتب اسم الفئة (مثلاً: هاتشباك، بيك أب، فان)..."
                  className="w-full rounded-lg bg-white border border-gold-500/60 text-navy-900 text-sm py-2 px-3 focus:outline-none focus:border-gold-500"
                />
              )}
            </div>

            <div className="flex flex-col gap-1.5">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-bold text-navy-900">
                  سنة الموديل (الصنع) *
                </span>
                <div className="flex items-center gap-1">
                  {[2026, 2025, 2024, 2023].map((yr) => (
                    <button
                      key={yr}
                      type="button"
                      onClick={() => setForm((p) => ({ ...p, year: yr }))}
                      className={`px-2 py-0.5 rounded text-[11px] font-latin font-bold border transition-colors cursor-pointer ${
                        form.year === yr
                          ? "bg-navy-900 text-gold-400 border-gold-500"
                          : "bg-surface text-[#44474E] border-border-subtle hover:border-gold-500"
                      }`}
                    >
                      {yr}
                    </button>
                  ))}
                </div>
              </div>
              <input
                type="number"
                required
                min={2000}
                max={2035}
                dir="ltr"
                value={form.year || ""}
                onChange={(e) =>
                  setForm((p) => ({
                    ...p,
                    year: Number(e.target.value) || 2026,
                  }))
                }
                placeholder="2025"
                className="w-full rounded-lg bg-surface border border-border-subtle text-navy-900 font-latin text-sm py-2.5 px-3 tabular-nums focus:outline-none focus:border-gold-500"
              />
            </div>

            <label className="flex flex-col gap-1.5">
              <span className="text-xs font-bold text-navy-900">
                الشارة (اختياري)
              </span>
              <select
                value={form.badge}
                onChange={(e) =>
                  setForm((p) => ({ ...p, badge: e.target.value as CarBadge }))
                }
                className="w-full rounded-lg bg-surface border border-border-subtle text-navy-900 text-sm py-2.5 px-3 focus:outline-none focus:border-gold-500"
              >
                <option value="">بدون شارة (إخفاء الشارة)</option>
                <option value="الأكثر طلباً">الأكثر طلباً</option>
                <option value="موديل 2026">موديل 2026</option>
                <option value="وصل حديثاً">وصل حديثاً</option>
              </select>
            </label>

            <div className="flex flex-col gap-1.5">
              <label className="inline-flex items-center gap-2 text-xs font-bold text-navy-900 cursor-pointer">
                <input
                  type="checkbox"
                  checked={form.hasWarranty}
                  onChange={(e) =>
                    setForm((p) => ({
                      ...p,
                      hasWarranty: e.target.checked,
                      warranty:
                        e.target.checked && !p.warranty
                          ? "ضمان 5 سنوات أو 150,000 كم"
                          : p.warranty,
                    }))
                  }
                  className="w-4 h-4 accent-navy-900 rounded cursor-pointer"
                />
                <span>السيارة مشمولة بضمان (اختياري)</span>
              </label>
              {form.hasWarranty ? (
                <input
                  type="text"
                  value={form.warranty}
                  onChange={(e) =>
                    setForm((p) => ({ ...p, warranty: e.target.value }))
                  }
                  placeholder="مثال: ضمان 5 سنوات أو 150,000 كم"
                  className="w-full rounded-lg bg-surface border border-border-subtle text-navy-900 text-sm py-2.5 px-3 focus:outline-none focus:border-gold-500"
                />
              ) : (
                <div className="w-full rounded-lg bg-surface/60 border border-dashed border-border-subtle text-[#44474E] text-xs py-2.5 px-3">
                  بدون ضمان (فعّل الخيار أعلاه لإضافة ضمان لهذه السيارة)
                </div>
              )}
            </div>
          </div>

          {/* Vehicle Features Title & Bio / Description */}
          <div className="p-4 rounded-xl bg-surface border border-border-subtle space-y-3">
            <div>
              <h3 className="text-sm font-extrabold text-navy-900">
                وصف السيارة والميزات (اختياري)
              </h3>
              <span className="text-[11px] text-[#44474E] font-semibold">
                يظهر العنوان والوصف (البايو) في صفحة تفاصيل السيارة لإبراز مزاياها للزبون.
              </span>
            </div>
            <div className="grid grid-cols-1 gap-3">
              <label className="flex flex-col gap-1">
                <span className="text-xs font-bold text-navy-900">
                  عنوان الميزات
                </span>
                <input
                  type="text"
                  value={form.featuresTitle}
                  onChange={(e) =>
                    setForm((p) => ({ ...p, featuresTitle: e.target.value }))
                  }
                  placeholder="مثال: تصميم عصري واقتصادي مثالي للعائلة والمدينة"
                  className="w-full rounded-lg bg-white border border-border-subtle text-navy-900 text-sm py-2.5 px-3 focus:outline-none focus:border-gold-500"
                />
              </label>

              <label className="flex flex-col gap-1">
                <span className="text-xs font-bold text-navy-900">
                  الوصف أو البايو
                </span>
                <textarea
                  rows={3}
                  value={form.description}
                  onChange={(e) =>
                    setForm((p) => ({ ...p, description: e.target.value }))
                  }
                  placeholder="اكتب وصفاً تفصيلياً أو نبذة عن السيارة، حالتها، وتجهيزاتها..."
                  className="w-full rounded-lg bg-white border border-border-subtle text-navy-900 text-sm py-2.5 px-3 leading-relaxed focus:outline-none focus:border-gold-500 resize-y"
                />
              </label>
            </div>
          </div>

          {/* Flexible Trim Pricing & Features */}
          <div className="p-4 rounded-xl bg-surface border border-border-subtle space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h3 className="text-sm font-extrabold text-navy-900">
                  الفئات المتوفرة وأسعارها (اختر الفئات الموجودة فقط)
                </h3>
                <span className="text-[11px] text-[#44474E] font-semibold">
                  يمكنك إلغاء تحديد أي فئة غير متوفرة لهذه السيارة
                </span>
              </div>

              <label className="inline-flex items-center gap-2 px-3 py-2 rounded-xl bg-white border border-gold-500/50 text-xs font-extrabold text-navy-900 cursor-pointer shadow-xs">
                <input
                  type="checkbox"
                  checked={form.hidePrice}
                  onChange={(e) =>
                    setForm((p) => ({ ...p, hidePrice: e.target.checked }))
                  }
                  className="w-4 h-4 accent-navy-900 rounded cursor-pointer"
                />
                <span>إخفاء السعر (عرض «اطلب السعر» عبر واتساب)</span>
              </label>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {/* Standard Trim */}
              <div
                className={`p-3 rounded-xl border transition-opacity space-y-2 ${
                  form.stdEnabled
                    ? "bg-white border-border-subtle"
                    : "bg-surface/40 border-border-subtle/60 opacity-60"
                }`}
              >
                <label className="inline-flex items-center gap-2 text-xs font-extrabold text-navy-900 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={form.stdEnabled}
                    onChange={(e) => {
                      if (!e.target.checked && !form.midEnabled && !form.fullEnabled) {
                        onNotify("يجب الإبقاء على فئة واحدة مفعلة على الأقل.");
                        return;
                      }
                      setForm((p) => ({ ...p, stdEnabled: e.target.checked }));
                    }}
                    className="w-4 h-4 accent-navy-900 cursor-pointer"
                  />
                  <span>تفعيل الفئة الأولى</span>
                </label>

                <label className="flex flex-col gap-1">
                  <span className="text-[11px] font-bold text-[#44474E]">
                    اسم الفئة (مثال: وارد كوري / ستاندر)
                  </span>
                  <input
                    type="text"
                    required={form.stdEnabled}
                    disabled={!form.stdEnabled}
                    value={form.stdName}
                    onChange={(e) =>
                      setForm((p) => ({ ...p, stdName: e.target.value }))
                    }
                    placeholder="ستاندر"
                    className="w-full rounded-lg bg-surface border border-border-subtle text-navy-900 text-xs font-bold py-2 px-3 focus:outline-none focus:border-gold-500 disabled:cursor-not-allowed disabled:opacity-60"
                  />
                </label>

                <label className="flex flex-col gap-1">
                  <span className="text-xs font-bold text-navy-900">
                    {form.hidePrice
                      ? `سعر ${form.stdName.trim() || "الفئة الأولى"} (مخفي)`
                      : `سعر ${form.stdName.trim() || "الفئة الأولى"} ($)`}
                  </span>
                  <input
                    type="number"
                    required={form.stdEnabled && !form.hidePrice}
                    disabled={!form.stdEnabled || form.hidePrice}
                    min={1000}
                    value={form.hidePrice ? "" : form.stdPrice}
                    onChange={(e) =>
                      setForm((p) => ({ ...p, stdPrice: e.target.value }))
                    }
                    placeholder={form.hidePrice ? "مخفي — اطلب السعر" : "24500"}
                    className="w-full rounded-lg bg-surface border border-border-subtle font-latin text-sm py-2 px-3 tabular-nums focus:outline-none focus:border-gold-500 disabled:cursor-not-allowed disabled:opacity-60"
                  />
                </label>
              </div>

              {/* Mid Trim */}
              <div
                className={`p-3 rounded-xl border transition-opacity space-y-2 ${
                  form.midEnabled
                    ? "bg-white border-border-subtle"
                    : "bg-surface/40 border-border-subtle/60 opacity-60"
                }`}
              >
                <label className="inline-flex items-center gap-2 text-xs font-extrabold text-navy-900 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={form.midEnabled}
                    onChange={(e) => {
                      if (!e.target.checked && !form.stdEnabled && !form.fullEnabled) {
                        onNotify("يجب الإبقاء على فئة واحدة مفعلة على الأقل.");
                        return;
                      }
                      setForm((p) => ({ ...p, midEnabled: e.target.checked }));
                    }}
                    className="w-4 h-4 accent-navy-900 cursor-pointer"
                  />
                  <span>تفعيل الفئة الثانية</span>
                </label>

                <label className="flex flex-col gap-1">
                  <span className="text-[11px] font-bold text-[#44474E]">
                    اسم الفئة (مثال: وارد خليجي / نص فل)
                  </span>
                  <input
                    type="text"
                    required={form.midEnabled}
                    disabled={!form.midEnabled}
                    value={form.midName}
                    onChange={(e) =>
                      setForm((p) => ({ ...p, midName: e.target.value }))
                    }
                    placeholder="نص فل"
                    className="w-full rounded-lg bg-surface border border-border-subtle text-navy-900 text-xs font-bold py-2 px-3 focus:outline-none focus:border-gold-500 disabled:cursor-not-allowed disabled:opacity-60"
                  />
                </label>

                <label className="flex flex-col gap-1">
                  <span className="text-xs font-bold text-navy-900">
                    {form.hidePrice
                      ? `سعر ${form.midName.trim() || "الفئة الثانية"} (مخفي)`
                      : `سعر ${form.midName.trim() || "الفئة الثانية"} ($)`}
                  </span>
                  <input
                    type="number"
                    required={form.midEnabled && !form.hidePrice}
                    disabled={!form.midEnabled || form.hidePrice}
                    min={1000}
                    value={form.hidePrice ? "" : form.midPrice}
                    onChange={(e) =>
                      setForm((p) => ({ ...p, midPrice: e.target.value }))
                    }
                    placeholder={form.hidePrice ? "مخفي — اطلب السعر" : "26900"}
                    className="w-full rounded-lg bg-surface border border-border-subtle font-latin text-sm py-2 px-3 tabular-nums focus:outline-none focus:border-gold-500 disabled:cursor-not-allowed disabled:opacity-60"
                  />
                </label>
              </div>

              {/* Full Trim */}
              <div
                className={`p-3 rounded-xl border transition-opacity space-y-2 ${
                  form.fullEnabled
                    ? "bg-white border-border-subtle"
                    : "bg-surface/40 border-border-subtle/60 opacity-60"
                }`}
              >
                <label className="inline-flex items-center gap-2 text-xs font-extrabold text-navy-900 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={form.fullEnabled}
                    onChange={(e) => {
                      if (!e.target.checked && !form.stdEnabled && !form.midEnabled) {
                        onNotify("يجب الإبقاء على فئة واحدة مفعلة على الأقل.");
                        return;
                      }
                      setForm((p) => ({ ...p, fullEnabled: e.target.checked }));
                    }}
                    className="w-4 h-4 accent-navy-900 cursor-pointer"
                  />
                  <span>تفعيل الفئة الثالثة</span>
                </label>

                <label className="flex flex-col gap-1">
                  <span className="text-[11px] font-bold text-[#44474E]">
                    اسم الفئة (مثال: فل كامل / خاص)
                  </span>
                  <input
                    type="text"
                    required={form.fullEnabled}
                    disabled={!form.fullEnabled}
                    value={form.fullName}
                    onChange={(e) =>
                      setForm((p) => ({ ...p, fullName: e.target.value }))
                    }
                    placeholder="فل كامل"
                    className="w-full rounded-lg bg-surface border border-border-subtle text-navy-900 text-xs font-bold py-2 px-3 focus:outline-none focus:border-gold-500 disabled:cursor-not-allowed disabled:opacity-60"
                  />
                </label>

                <label className="flex flex-col gap-1">
                  <span className="text-xs font-bold text-navy-900">
                    {form.hidePrice
                      ? `سعر ${form.fullName.trim() || "الفئة الثالثة"} (مخفي)`
                      : `سعر ${form.fullName.trim() || "الفئة الثالثة"} ($)`}
                  </span>
                  <input
                    type="number"
                    required={form.fullEnabled && !form.hidePrice}
                    disabled={!form.fullEnabled || form.hidePrice}
                    min={1000}
                    value={form.hidePrice ? "" : form.fullPrice}
                    onChange={(e) =>
                      setForm((p) => ({ ...p, fullPrice: e.target.value }))
                    }
                    placeholder={form.hidePrice ? "مخفي — اطلب السعر" : "29200"}
                    className="w-full rounded-lg bg-surface border border-border-subtle font-latin text-sm py-2 px-3 tabular-nums focus:outline-none focus:border-gold-500 disabled:cursor-not-allowed disabled:opacity-60"
                  />
                </label>
              </div>
            </div>

            <CarFeaturesMatrixEditor
              rows={matrixRows}
              onChange={setMatrixRows}
              enabledSlots={[form.stdEnabled, form.midEnabled, form.fullEnabled]}
              slotTitles={[
                form.stdName.trim() || "ستاندر",
                form.midName.trim() || "نص فل",
                form.fullName.trim() || "فل كامل",
              ]}
            />
          </div>

          {/* Technical Specs + Image & Color Picker */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
            <div className="lg:col-span-7 grid grid-cols-2 sm:grid-cols-3 gap-3">
              <label className="flex flex-col gap-1">
                <span className="text-xs font-bold text-navy-900">المحرك</span>
                <input
                  type="text"
                  dir="ltr"
                  value={form.engine}
                  onChange={(e) =>
                    setForm((p) => ({ ...p, engine: e.target.value }))
                  }
                  className="w-full rounded-lg bg-surface border border-border-subtle font-latin text-xs py-2.5 px-3 focus:outline-none focus:border-gold-500"
                />
              </label>

              <label className="flex flex-col gap-1">
                <span className="text-xs font-bold text-navy-900">
                  القوة الحصانية
                </span>
                <input
                  type="text"
                  value={form.horsepower}
                  onChange={(e) =>
                    setForm((p) => ({ ...p, horsepower: e.target.value }))
                  }
                  className="w-full rounded-lg bg-surface border border-border-subtle text-xs py-2.5 px-3 focus:outline-none focus:border-gold-500"
                />
              </label>

              <label className="flex flex-col gap-1">
                <span className="text-xs font-bold text-navy-900">
                  ناقل الحركة
                </span>
                <input
                  type="text"
                  value={form.transmission}
                  onChange={(e) =>
                    setForm((p) => ({ ...p, transmission: e.target.value }))
                  }
                  className="w-full rounded-lg bg-surface border border-border-subtle text-xs py-2.5 px-3 focus:outline-none focus:border-gold-500"
                />
              </label>

              <label className="flex flex-col gap-1">
                <span className="text-xs font-bold text-navy-900">
                  نوع الوقود
                </span>
                <input
                  type="text"
                  value={form.fuel}
                  onChange={(e) =>
                    setForm((p) => ({ ...p, fuel: e.target.value }))
                  }
                  className="w-full rounded-lg bg-surface border border-border-subtle text-xs py-2.5 px-3 focus:outline-none focus:border-gold-500"
                />
              </label>

              <label className="flex flex-col gap-1">
                <span className="text-xs font-bold text-navy-900">
                  نظام الدفع
                </span>
                <input
                  type="text"
                  value={form.driveType}
                  onChange={(e) =>
                    setForm((p) => ({ ...p, driveType: e.target.value }))
                  }
                  className="w-full rounded-lg bg-surface border border-border-subtle text-xs py-2.5 px-3 focus:outline-none focus:border-gold-500"
                />
              </label>

              <div className="col-span-2 sm:col-span-3 flex flex-col gap-2 pt-1">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-bold text-navy-900">
                    الألوان المتوفرة ({form.colors.length})
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      setForm((p) => ({
                        ...p,
                        colors: [
                          ...p.colors,
                          { name: "أسود ملكي", hex: "#111827" },
                        ],
                      }))
                    }
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-navy-900 text-gold-400 text-[11px] font-bold hover:bg-navy-800 cursor-pointer"
                  >
                    <Plus className="w-3 h-3" />
                    <span>إضافة لون</span>
                  </button>
                </div>

                {form.colors.length === 0 ? (
                  <p className="text-[11px] text-[#44474E] bg-surface border border-dashed border-border-subtle rounded-lg px-3 py-2">
                    لا توجد ألوان مضافة حالياً — يمكنك تركها فارغة أو الضغط على
                    &quot;إضافة لون&quot;.
                  </p>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {form.colors.map((color, idx) => (
                      <div
                        key={`color-slot-${idx}`}
                        className="flex items-center gap-2 p-1.5 rounded-lg bg-surface border border-border-subtle"
                      >
                        <input
                          type="color"
                          value={color.hex}
                          onChange={(e) =>
                            setForm((p) => ({
                              ...p,
                              colors: p.colors.map((item, i) =>
                                i === idx
                                  ? { ...item, hex: e.target.value }
                                  : item
                              ),
                            }))
                          }
                          className="h-8 w-8 rounded border border-border-subtle cursor-pointer shrink-0"
                          aria-label={`درجة اللون ${idx + 1}`}
                        />
                        <input
                          type="text"
                          value={color.name}
                          onChange={(e) => {
                            const oldName = color.name;
                            const newName = e.target.value;
                            setForm((p) => ({
                              ...p,
                              colors: p.colors.map((item, i) =>
                                i === idx ? { ...item, name: newName } : item
                              ),
                              // Keep photos linked to this color after renaming it.
                              gallery: oldName
                                ? p.gallery.map((g) =>
                                    g.color === oldName
                                      ? { ...g, color: newName }
                                      : g
                                  )
                                : p.gallery,
                            }));
                            if (oldName && uploadColor === oldName) {
                              setUploadColor(newName);
                            }
                          }}
                          placeholder="اسم اللون"
                          className="flex-1 min-w-0 rounded bg-white border border-border-subtle text-xs py-1.5 px-2 focus:outline-none focus:border-gold-500"
                        />
                        <button
                          type="button"
                          onClick={() => {
                            setForm((p) => ({
                              ...p,
                              colors: p.colors.filter((_, i) => i !== idx),
                              // Photos of a deleted color become shared.
                              gallery: p.gallery.map((g) => {
                                if (!color.name || g.color !== color.name) return g;
                                const rest = { ...g };
                                delete rest.color;
                                return rest;
                              }),
                            }));
                            if (uploadColor === color.name) setUploadColor("");
                          }}
                          aria-label={`حذف اللون ${color.name}`}
                          className="p-1.5 rounded text-rose-600 hover:bg-rose-50 cursor-pointer shrink-0"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>

            {/* Image Selector + Multi-Image Upload + Primary Cover Picker */}
            <div className="lg:col-span-5 flex flex-col gap-3 p-3.5 rounded-xl bg-surface border border-border-subtle">
              <div className="flex flex-col sm:flex-row gap-3">
                <div className="relative w-full sm:w-32 h-24 rounded-lg overflow-hidden bg-navy-900 border-2 border-gold-500/70 shrink-0">
                  <Image
                    src={form.image || "/images/cars/jetour-t2.jpg"}
                    alt="الصورة الأساسية للمنشور"
                    fill
                    unoptimized={
                      form.image.startsWith("data:") ||
                      form.image.startsWith("http")
                    }
                    sizes="140px"
                    className="object-cover"
                  />
                  <span className="absolute bottom-1 right-1 px-1.5 py-0.5 rounded bg-navy-900/90 text-[9px] font-bold text-gold-400">
                    الصورة الأساسية
                  </span>
                </div>

                <div className="flex-1 space-y-2">
                  <label className="flex flex-col gap-1">
                    <span className="text-xs font-bold text-navy-900">
                      الصورة الأساسية ورفع صور متعددة
                    </span>
                    <select
                      value={
                        STUDIO_IMAGE_PRESETS.some((i) => i.value === form.image)
                          ? form.image
                          : "custom"
                      }
                      onChange={(e) => {
                        if (e.target.value !== "custom") {
                          setForm((p) => ({ ...p, image: e.target.value }));
                        }
                      }}
                      className="w-full rounded-lg bg-white border border-border-subtle text-xs py-2 px-2.5 focus:outline-none focus:border-gold-500"
                    >
                      {STUDIO_IMAGE_PRESETS.map((preset) => (
                        <option key={preset.value} value={preset.value}>
                          {preset.label}
                        </option>
                      ))}
                      <option value="custom">صورة مخصصة / مرفوعة</option>
                    </select>
                  </label>

                  <div className="flex items-center gap-2">
                    <input
                      type="text"
                      dir="ltr"
                      value={form.image}
                      onChange={(e) =>
                        setForm((p) => ({ ...p, image: e.target.value }))
                      }
                      placeholder="/images/cars/..."
                      className="flex-1 rounded-lg bg-white border border-border-subtle font-latin text-[11px] py-1.5 px-2.5 focus:outline-none focus:border-gold-500"
                    />
                    <button
                      type="button"
                      disabled={isUploadingImages}
                      onClick={() => imageUploadInputRef.current?.click()}
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-navy-900 text-gold-400 text-[11px] font-bold cursor-pointer hover:bg-navy-800 shrink-0 disabled:opacity-60"
                    >
                      <Upload className="w-3.5 h-3.5" />
                      <span>
                        {isUploadingImages && uploadProgress
                          ? `جاري الرفع (${uploadProgress.done}/${uploadProgress.total})...`
                          : isUploadingImages
                          ? "جاري الرفع..."
                          : "رفع صور"}
                      </span>
                    </button>
                    <input
                      ref={imageUploadInputRef}
                      type="file"
                      accept="image/*,.heic,.heif"
                      multiple
                      onChange={(e) => void handleUploadImages(e)}
                      className="hidden"
                    />
                  </div>

                  {form.colors.some((c) => c.name.trim()) && (
                    <label className="flex items-center gap-2 text-[11px] font-bold text-navy-900">
                      <span className="shrink-0">الصور التي سترفعها للون:</span>
                      <select
                        value={uploadColor}
                        onChange={(e) => setUploadColor(e.target.value)}
                        className="flex-1 min-w-0 rounded-lg bg-white border border-border-subtle text-[11px] py-1.5 px-2 focus:outline-none focus:border-gold-500"
                      >
                        <option value="">كل الألوان (صور مشتركة كالداخلية)</option>
                        {form.colors
                          .filter((c) => c.name.trim())
                          .map((c) => (
                            <option key={c.name} value={c.name}>
                              {c.name}
                            </option>
                          ))}
                      </select>
                    </label>
                  )}

                  {uploadFeedback && (
                    <p
                      className={`text-[11px] font-bold px-2.5 py-1.5 rounded-lg border ${
                        uploadFeedback.type === "error"
                          ? "bg-rose-50 text-rose-700 border-rose-200"
                          : "bg-emerald-50 text-emerald-800 border-emerald-200"
                      }`}
                    >
                      {uploadFeedback.text}
                    </p>
                  )}
                </div>
              </div>

              {form.gallery.length > 0 && (
                <div className="pt-2 border-t border-border-subtle space-y-2">
                  <div className="flex items-center justify-between text-[11px]">
                    <span className="font-bold text-navy-900">
                      الصور المرفوعة ({form.gallery.length}) — اضغط على النجمة
                      لاختيار الصورة الأساسية، واختر تحت كل صورة اللون الذي
                      تظهر فيه:
                    </span>
                  </div>

                  <div className="grid grid-cols-3 sm:grid-cols-4 gap-2">
                    {form.gallery.map((item, idx) => {
                      const isPrimary = item.url === form.image;
                      return (
                        <div
                          key={`${item.url.slice(0, 48)}-${idx}`}
                          className={`relative rounded-lg overflow-hidden border-2 bg-white transition-all ${
                            isPrimary
                              ? "border-gold-500 ring-2 ring-gold-500/25"
                              : "border-border-subtle"
                          }`}
                        >
                          <div className="relative aspect-[16/10] w-full bg-navy-900">
                            <Image
                              src={item.url}
                              alt={item.label}
                              fill
                              unoptimized={/^(data:|https?:)/i.test(item.url)}
                              sizes="100px"
                              className="object-cover"
                            />
                            <button
                              type="button"
                              onClick={() => handleRemoveGalleryImage(idx)}
                              aria-label="حذف الصورة"
                              className="absolute top-1 left-1 w-5 h-5 rounded-full bg-navy-900/85 text-white hover:bg-rose-600 flex items-center justify-center cursor-pointer"
                            >
                              <X className="w-3 h-3" />
                            </button>
                            <button
                              type="button"
                              onClick={() => handleSetPrimaryImage(item.url)}
                              title="تعيين كصورة أساسية"
                              className={`absolute top-1 right-1 px-1.5 py-0.5 rounded text-[9px] font-bold inline-flex items-center gap-0.5 cursor-pointer ${
                                isPrimary
                                  ? "bg-gold-500 text-navy-900"
                                  : "bg-navy-900/85 text-white hover:bg-gold-500 hover:text-navy-900"
                              }`}
                            >
                              <Star
                                className={`w-2.5 h-2.5 ${
                                  isPrimary ? "fill-navy-900" : ""
                                }`}
                              />
                              <span>{isPrimary ? "أساسية" : "تعيين"}</span>
                            </button>
                          </div>
                          {form.colors.some((c) => c.name.trim()) && (
                            <select
                              value={item.color ?? ""}
                              onChange={(e) => {
                                const value = e.target.value;
                                setForm((p) => ({
                                  ...p,
                                  gallery: p.gallery.map((g, i) => {
                                    if (i !== idx) return g;
                                    if (value) return { ...g, color: value };
                                    const rest = { ...g };
                                    delete rest.color;
                                    return rest;
                                  }),
                                }));
                              }}
                              aria-label="لون هذه الصورة"
                              className="w-full border-t border-border-subtle bg-white text-[10px] font-bold text-navy-900 py-1 px-1 focus:outline-none"
                            >
                              <option value="">كل الألوان</option>
                              {form.colors
                                .filter((c) => c.name.trim())
                                .map((c) => (
                                  <option key={c.name} value={c.name}>
                                    {c.name}
                                  </option>
                                ))}
                              {item.color &&
                                !form.colors.some(
                                  (c) => c.name.trim() === item.color
                                ) && (
                                  <option value={item.color}>
                                    {item.color} (لون محذوف)
                                  </option>
                                )}
                            </select>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Submit Footer */}
          <div className="flex flex-wrap items-center justify-between gap-3 pt-4 border-t border-border-subtle">
            <div className="flex items-center gap-2 text-xs text-[#44474E]">
              <ImagePlus className="w-4 h-4 text-gold-600" />
              <span>تظهر التغييرات فوراً في الصفحة الرئيسية وجدول المقارنة.</span>
            </div>

            <div className="flex items-center gap-2.5">
              <button
                type="button"
                onClick={handleCancelForm}
                className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl border border-border-subtle text-xs sm:text-sm font-bold text-[#44474E] hover:border-navy-900 hover:text-navy-900 transition-colors cursor-pointer"
              >
                <RotateCcw className="w-4 h-4" />
                <span>{editingCarId ? "إلغاء التعديل" : "مسح الحقول"}</span>
              </button>

              <button
                type="submit"
                className="inline-flex items-center gap-2 px-6 py-2.5 rounded-xl bg-navy-900 text-white border border-gold-500 hover:bg-navy-800 text-xs sm:text-sm font-bold transition-colors cursor-pointer"
              >
                <Save className="w-4 h-4 text-gold-400" />
                <span>
                  {editingCarId ? "حفظ التعديلات" : "حفظ ونشر السيارة"}
                </span>
              </button>
            </div>
          </div>
        </form>
      </div>

      {/* Inventory Table Card */}
      <div className="bg-white rounded-2xl border border-border-subtle shadow-[0_12px_36px_-10px_rgba(11,30,62,0.06)] overflow-hidden">
        <div className="p-5 sm:p-6 border-b border-border-subtle flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div>
            <h2 className="text-lg font-extrabold text-navy-900">
              قائمة السيارات المنشورة في الرئيسية ({filteredCars.length})
            </h2>
            <p className="text-xs sm:text-sm text-[#44474E]">
              تحكم بظهور السيارات، الأسعار، تعيين الموديل الحصري، والتعديل الفوري.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <div className="relative">
              <Search
                className="w-4 h-4 text-[#44474E] absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none"
                aria-hidden="true"
              />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="ابحث باسم الموديل..."
                className="w-48 sm:w-56 rounded-lg bg-surface border border-border-subtle text-sm py-2 pr-9 pl-3 focus:outline-none focus:border-gold-500"
              />
            </div>

            <select
              value={brandFilter}
              onChange={(e) => setBrandFilter(e.target.value)}
              aria-label="تصفية حسب الماركة"
              className="rounded-lg bg-surface border border-border-subtle text-xs sm:text-sm font-semibold py-2 px-3 focus:outline-none focus:border-gold-500"
            >
              {uniqueBrands.map((b) => (
                <option key={b} value={b}>
                  {b === "الكل" ? "كل الماركات" : b}
                </option>
              ))}
            </select>

            <select
              value={visibilityFilter}
              onChange={(e) =>
                setVisibilityFilter(
                  e.target.value as "all" | "visible" | "hidden"
                )
              }
              aria-label="تصفية حسب الظهور"
              className="rounded-lg bg-surface border border-border-subtle text-xs sm:text-sm font-semibold py-2 px-3 focus:outline-none focus:border-gold-500"
            >
              <option value="all">جميع الحالات</option>
              <option value="visible">المعروضة فقط</option>
              <option value="hidden">المخفية فقط</option>
            </select>

            <button
              type="button"
              onClick={handleExportCsv}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-border-subtle bg-surface text-xs font-bold text-navy-900 hover:border-gold-500 cursor-pointer"
            >
              <Download className="w-3.5 h-3.5 text-gold-600" />
              <span>CSV</span>
            </button>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-right border-collapse">
            <thead className="bg-surface border-b border-border-subtle text-[#44474E] text-xs">
              <tr>
                <th className="py-3.5 px-5 min-w-[260px]">السيارة</th>
                <th className="py-3.5 px-4">الفئة</th>
                <th className="py-3.5 px-4">السعر (دولار)</th>
                <th className="py-3.5 px-4">الشارة</th>
                <th className="py-3.5 px-4">الظهور</th>
                <th className="py-3.5 px-5">إجراءات</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border-subtle">
              {filteredCars.map((car) => {
                const isSpotlight = car.id === spotlightCarId;
                const thumb = car.colors[0]?.image ?? "/images/cars/jetour-t2.jpg";
                return (
                  <tr
                    key={car.id}
                    className={`hover:bg-surface/70 transition-colors ${
                      !car.isVisible ? "opacity-60" : ""
                    }`}
                  >
                    <td className="py-3.5 px-5">
                      <div className="flex items-center gap-3">
                        <div className="relative w-16 h-12 rounded-lg overflow-hidden bg-navy-900 border border-border-subtle shrink-0">
                          <Image
                            src={thumb}
                            alt={car.modelAr}
                            fill
                            unoptimized={
                              thumb.startsWith("data:") ||
                              thumb.startsWith("http")
                            }
                            sizes="64px"
                            className="object-cover"
                          />
                        </div>
                        <div className="flex flex-col">
                          <span className="text-sm font-bold text-navy-900">
                            {car.modelAr}
                          </span>
                          <span className="font-latin text-xs font-semibold text-gold-600 uppercase">
                            {car.brandEn} {car.model} • {car.year}
                          </span>
                        </div>
                      </div>
                    </td>

                    <td className="py-3.5 px-4 text-xs font-semibold text-[#44474E]">
                      {getCarCategoryLabel(car.category)}
                    </td>

                    <td className="py-3.5 px-4">
                      <div className="flex flex-col gap-1 items-start">
                        {car.hidePrice ? (
                          <span className="inline-flex items-center px-2 py-0.5 rounded-md bg-amber-50 text-amber-800 border border-amber-200 text-[11px] font-bold">
                            اطلب السعر (مخفي)
                          </span>
                        ) : (
                          <span className="font-latin text-sm font-extrabold text-navy-900 tabular-nums">
                            {car.startingPrice.toLocaleString("en-US")}{" "}
                            <span className="font-sans text-[11px] font-bold">
                              {car.currency}
                            </span>
                          </span>
                        )}
                        <div className="flex items-center gap-2">
                          <span className="font-latin text-[10px] text-[#44474E]">
                            {car.trims.length} فئات
                          </span>
                          <button
                            type="button"
                            onClick={() => {
                              const hidden = toggleCarHidePriceInStore(car.id);
                              onNotify(
                                hidden
                                  ? `تم إخفاء السعر لسيارة "${car.modelAr}" وعرض زر اطلب السعر.`
                                  : `تم إعادة إظهار السعر لسيارة "${car.modelAr}".`
                              );
                            }}
                            className="text-[10px] font-bold text-gold-600 hover:text-navy-900 underline cursor-pointer"
                          >
                            {car.hidePrice ? "إظهار السعر" : "إخفاء السعر"}
                          </button>
                        </div>
                      </div>
                    </td>

                    <td className="py-3.5 px-4">
                      {car.badge?.trim() ? (
                        <span className="inline-flex items-center px-2.5 py-1 rounded-full bg-gold-100 text-navy-900 text-[11px] font-bold border border-gold-500/40 whitespace-nowrap">
                          {car.badge}
                        </span>
                      ) : (
                        <span className="text-[11px] text-[#44474E]">
                          بدون شارة
                        </span>
                      )}
                    </td>

                    <td className="py-3.5 px-4">
                      <button
                        type="button"
                        onClick={() => {
                          const nowVisible = toggleCarVisibilityInStore(car.id);
                          onNotify(
                            nowVisible
                              ? `تم إظهار "${car.modelAr}" في الصفحة الرئيسية.`
                              : `تم إخفاء "${car.modelAr}" من الصفحة الرئيسية.`
                          );
                        }}
                        className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold border cursor-pointer transition-colors ${
                          car.isVisible
                            ? "bg-emerald-500/12 text-emerald-700 border-emerald-500/35"
                            : "bg-surface text-[#44474E] border-border-subtle"
                        }`}
                      >
                        {car.isVisible ? (
                          <>
                            <Eye className="w-3.5 h-3.5" />
                            <span>معروضة</span>
                          </>
                        ) : (
                          <>
                            <EyeOff className="w-3.5 h-3.5" />
                            <span>مخفية</span>
                          </>
                        )}
                      </button>
                    </td>

                    <td className="py-3.5 px-5">
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => {
                            setSpotlightCarInStore(car.id);
                            onNotify(
                              `تم تعيين "${car.modelAr}" كالموديل الحصري في الرئيسية.`
                            );
                          }}
                          className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold border transition-colors cursor-pointer whitespace-nowrap ${
                            isSpotlight
                              ? "bg-gold-500 text-navy-900 border-gold-400"
                              : "bg-surface text-navy-900 border-gold-500/45 hover:bg-gold-100/70"
                          }`}
                        >
                          <Star
                            className={`w-3.5 h-3.5 ${
                              isSpotlight ? "fill-navy-900" : "text-gold-600"
                            }`}
                          />
                          <span>
                            {isSpotlight ? "مميزة في الرئيسية" : "تعيين كمميزة"}
                          </span>
                        </button>

                        <button
                          type="button"
                          onClick={() => startEditCar(car)}
                          aria-label={`تعديل ${car.modelAr}`}
                          className="p-2 rounded-lg hover:bg-surface text-navy-900 transition-colors cursor-pointer"
                        >
                          <Edit3 className="w-4 h-4" />
                        </button>

                        {confirmDeleteId === car.id ? (
                          <button
                            type="button"
                            onClick={() => {
                              void deleteCarFromStore(car.id).then((ok) => {
                                if (!ok) return;
                                const keep = collectReferencedImageUrls(
                                  getShowroomSnapshot()
                                );
                                void deleteStorageImages(
                                  getCarImageUrls(car),
                                  keep
                                ).then(() =>
                                  deleteStorageFolder(`cars/${car.id}`, keep)
                                );
                              });
                              setConfirmDeleteId(null);
                              onNotify(`تم حذف "${car.modelAr}" من المخزون.`);
                            }}
                            className="px-2.5 py-1 rounded-lg bg-rose-600 text-white text-[11px] font-bold cursor-pointer"
                          >
                            تأكيد الحذف
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(car.id)}
                            aria-label={`حذف ${car.modelAr}`}
                            className="p-2 rounded-lg hover:bg-rose-50 text-rose-600 transition-colors cursor-pointer"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}

              {filteredCars.length === 0 && (
                <tr>
                  <td
                    colSpan={6}
                    className="py-10 text-center text-sm text-[#44474E]"
                  >
                    لا توجد سيارات مطابقة لمعايير البحث الحالية.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
