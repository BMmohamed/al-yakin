"use client";

import { ChangeEvent, FormEvent, useEffect, useRef, useState } from "react";
import Image from "next/image";
import {
  Download,
  Edit3,
  Eye,
  EyeOff,
  ImagePlus,
  RotateCcw,
  Save,
  Search,
  Star,
  Trash2,
  Upload,
} from "lucide-react";
import {
  addCarToStore,
  deleteCarFromStore,
  setSpotlightCarInStore,
  toggleCarVisibilityInStore,
  updateCarInStore,
} from "@/lib/showroomStore";
import type { AdminCar } from "@/types/admin";
import {
  CAR_CATEGORY_LABELS,
  type CarBadge,
  type CarCategory,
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
  stdEnabled: boolean;
  midEnabled: boolean;
  fullEnabled: boolean;
  stdPrice: string;
  midPrice: string;
  fullPrice: string;
  stdFeatures: string;
  midFeatures: string;
  fullFeatures: string;
  engine: string;
  horsepower: string;
  transmission: string;
  fuel: string;
  driveType: string;
  image: string;
  colorName: string;
  colorHex: string;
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
  stdEnabled: true,
  midEnabled: true,
  fullEnabled: true,
  stdPrice: "",
  midPrice: "",
  fullPrice: "",
  stdFeatures: "شاشة وسطية ذكية، كاميرا خلفية، حساسات ركن، إضاءة LED كاملة",
  midFeatures: "سقف بانورامي، كاميرات محيطية 360، مقاعد جلد بتحكم كهربائي، شاحن لاسلكي",
  fullFeatures: "رادار تفاعلي ونقط عمياء، تبريد وتدفئة المقاعد، باب صندوق كهربائي",
  engine: "1.5L Turbo",
  horsepower: "180 حصان",
  transmission: "أوتوماتيك 7 سرعات DCT",
  fuel: "بنزين",
  driveType: "دفع أمامي FWD",
  image: "/images/cars/jetour-t2.jpg",
  colorName: "أبيض لؤلؤي",
  colorHex: "#F8FAFC",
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
  const [editingCarId, setEditingCarId] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [brandFilter, setBrandFilter] = useState("الكل");
  const [visibilityFilter, setVisibilityFilter] = useState<
    "all" | "visible" | "hidden"
  >("all");
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const formRef = useRef<HTMLDivElement>(null);
  const firstInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (formFocusTrigger > 0) {
      formRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
      firstInputRef.current?.focus();
    }
  }, [formFocusTrigger]);

  const handleBrandChange = (arabicBrand: string) => {
    const matched = BRAND_PRESETS.find((b) => b.ar === arabicBrand);
    setForm((prev) => ({
      ...prev,
      brand: arabicBrand,
      brandEn: matched ? matched.en : prev.brandEn,
    }));
  };

  const handleUploadImage = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = () => {
      const img = new window.Image();
      img.onload = () => {
        const maxW = 900;
        const scale = Math.min(1, maxW / img.width);
        const canvas = document.createElement("canvas");
        canvas.width = Math.round(img.width * scale);
        canvas.height = Math.round(img.height * scale);
        const ctx = canvas.getContext("2d");
        if (!ctx) return;
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        const compressed = canvas.toDataURL("image/jpeg", 0.82);
        setForm((prev) => ({ ...prev, image: compressed }));
        onNotify("تم تحميل ومعالجة صورة السيارة بنجاح.");
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  };

  const startEditCar = (car: AdminCar) => {
    const stdTrim = car.trims.find((t) => t.name === "ستاندر") ?? car.trims[0];
    const midTrim =
      car.trims.find((t) => t.name === "نص فل") ??
      (car.trims.length >= 2 ? car.trims[1] : undefined);
    const fullTrim =
      car.trims.find((t) => t.name === "فل كامل") ??
      (car.trims.length >= 3 ? car.trims[2] : undefined);

    setEditingCarId(car.id);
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
      stdEnabled: Boolean(stdTrim),
      midEnabled: Boolean(midTrim),
      fullEnabled: Boolean(fullTrim),
      stdPrice: stdTrim ? String(stdTrim.price) : "",
      midPrice: midTrim ? String(midTrim.price) : "",
      fullPrice: fullTrim ? String(fullTrim.price) : "",
      stdFeatures: (stdTrim?.features ?? []).join("، "),
      midFeatures: (midTrim?.features ?? []).join("، "),
      fullFeatures: (fullTrim?.features ?? []).join("، "),
      engine: car.specs.engine,
      horsepower: car.specs.horsepower,
      transmission: car.specs.transmission,
      fuel: car.specs.fuel,
      driveType: car.specs.driveType,
      image: car.colors[0]?.image ?? "/images/cars/jetour-t2.jpg",
      colorName: car.colors[0]?.name ?? "أبيض لؤلؤي",
      colorHex: car.colors[0]?.hex ?? "#F8FAFC",
    });
    formRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
    onNotify(`تم فتح وضع تعديل "${car.modelAr}".`);
  };

  const resetForm = () => {
    setEditingCarId(null);
    setForm(EMPTY_FORM);
  };

  const splitFeatures = (raw: string): string[] =>
    raw
      .split(/[،,\n]/)
      .map((s) => s.trim())
      .filter(Boolean);

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    const trims: { name: string; price: number; features: string[] }[] = [];
    if (form.stdEnabled) {
      trims.push({
        name: "ستاندر",
        price: Math.max(1000, Number(form.stdPrice) || 20000),
        features: splitFeatures(form.stdFeatures),
      });
    }
    if (form.midEnabled) {
      trims.push({
        name: "نص فل",
        price: Math.max(1000, Number(form.midPrice) || 23000),
        features: splitFeatures(form.midFeatures),
      });
    }
    if (form.fullEnabled) {
      trims.push({
        name: "فل كامل",
        price: Math.max(1000, Number(form.fullPrice) || 26000),
        features: splitFeatures(form.fullFeatures),
      });
    }

    if (trims.length === 0) {
      onNotify("يرجى تفعيل فئة واحدة على الأقل للسيارة.");
      return;
    }

    const minPrice = Math.min(...trims.map((t) => t.price));
    const finalWarranty = form.hasWarranty ? form.warranty.trim() : "";

    if (editingCarId) {
      const existing = cars.find((c) => c.id === editingCarId);
      const existingColors = existing?.colors ?? [];
      const updatedColors =
        existingColors.length > 0
          ? [
              {
                name: form.colorName.trim() || existingColors[0].name,
                hex: form.colorHex,
                image: form.image.trim() || existingColors[0].image,
              },
              ...existingColors.slice(1),
            ]
          : [
              {
                name: form.colorName.trim() || "أبيض لؤلؤي",
                hex: form.colorHex,
                image: form.image.trim() || "/images/cars/jetour-t2.jpg",
              },
            ];

      updateCarInStore(editingCarId, {
        brand: form.brand.trim(),
        brandEn: form.brandEn.trim().toUpperCase(),
        model: form.model.trim().toUpperCase(),
        modelAr: form.modelAr.trim(),
        year: Number(form.year) || 2026,
        category: form.category,
        startingPrice: minPrice,
        warranty: finalWarranty,
        badge: form.badge,
        trims,
        colors: updatedColors,
        specs: {
          engine: form.engine.trim(),
          horsepower: form.horsepower.trim(),
          transmission: form.transmission.trim(),
          fuel: form.fuel.trim(),
          driveType: form.driveType.trim(),
        },
      });

      onNotify(`تم حفظ تعديلات "${form.modelAr}" وتحديث الموقع مباشرة.`);
      resetForm();
      return;
    }

    const cleanSlug = `${form.brandEn}-${form.model}-${form.year}`
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/(^-|-$)/g, "");

    const newCar: AdminCar = {
      id: `car-${Date.now()}`,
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
      badge: form.badge,
      trims,
      colors: [
        {
          name: form.colorName.trim() || "أبيض لؤلؤي",
          hex: form.colorHex,
          image: form.image.trim() || "/images/cars/jetour-t2.jpg",
        },
        {
          name: "أسود أوبسيديان",
          hex: "#111827",
          image: form.image.trim() || "/images/cars/jetour-t2.jpg",
        },
        {
          name: "رمادي ميتاليك",
          hex: "#64748B",
          image: form.image.trim() || "/images/cars/jetour-t2.jpg",
        },
      ],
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

    addCarToStore(newCar);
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
      CAR_CATEGORY_LABELS[car.category],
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
              <label className="flex flex-col gap-1.5">
                <span className="text-xs font-bold text-navy-900">الماركة</span>
                <select
                  value={
                    BRAND_PRESETS.some((b) => b.ar === form.brand)
                      ? form.brand
                      : "أخرى"
                  }
                  onChange={(e) => {
                    if (e.target.value !== "أخرى") {
                      handleBrandChange(e.target.value);
                    }
                  }}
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
                  placeholder="JETOUR"
                  className="w-full rounded-lg bg-surface border border-border-subtle text-navy-900 font-latin text-sm py-2.5 px-3 focus:outline-none focus:border-gold-500"
                />
              </label>
            </div>

            <label className="flex flex-col gap-1.5">
              <span className="text-xs font-bold text-navy-900">الفئة</span>
              <select
                value={form.category}
                onChange={(e) =>
                  setForm((p) => ({
                    ...p,
                    category: e.target.value as CarCategory,
                  }))
                }
                className="w-full rounded-lg bg-surface border border-border-subtle text-navy-900 text-sm py-2.5 px-3 focus:outline-none focus:border-gold-500"
              >
                {(Object.keys(CAR_CATEGORY_LABELS) as CarCategory[]).map(
                  (cat) => (
                    <option key={cat} value={cat}>
                      {CAR_CATEGORY_LABELS[cat]}
                    </option>
                  )
                )}
              </select>
            </label>

            <label className="flex flex-col gap-1.5">
              <span className="text-xs font-bold text-navy-900">الشارة</span>
              <select
                value={form.badge}
                onChange={(e) =>
                  setForm((p) => ({ ...p, badge: e.target.value as CarBadge }))
                }
                className="w-full rounded-lg bg-surface border border-border-subtle text-navy-900 text-sm py-2.5 px-3 focus:outline-none focus:border-gold-500"
              >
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

          {/* Flexible Trim Pricing & Features */}
          <div className="p-4 rounded-xl bg-surface border border-border-subtle space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-sm font-extrabold text-navy-900">
                الفئات المتوفرة وأسعارها (اختر الفئات الموجودة فقط)
              </h3>
              <span className="text-[11px] text-[#44474E] font-semibold">
                يمكنك إلغاء تحديد أي فئة غير متوفرة لهذه السيارة
              </span>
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
                  <span>تفعيل فئة ستاندر</span>
                </label>

                <label className="flex flex-col gap-1">
                  <span className="text-xs font-bold text-navy-900">
                    سعر ستاندر ($)
                  </span>
                  <input
                    type="number"
                    required={form.stdEnabled}
                    disabled={!form.stdEnabled}
                    min={1000}
                    value={form.stdPrice}
                    onChange={(e) =>
                      setForm((p) => ({ ...p, stdPrice: e.target.value }))
                    }
                    placeholder="24500"
                    className="w-full rounded-lg bg-surface border border-border-subtle font-latin text-sm py-2 px-3 tabular-nums focus:outline-none focus:border-gold-500 disabled:cursor-not-allowed"
                  />
                </label>
                <input
                  type="text"
                  disabled={!form.stdEnabled}
                  value={form.stdFeatures}
                  onChange={(e) =>
                    setForm((p) => ({ ...p, stdFeatures: e.target.value }))
                  }
                  placeholder="ميزات ستاندر مفصولة بفاصلة"
                  className="w-full rounded-lg bg-surface border border-border-subtle text-xs py-2 px-3 focus:outline-none focus:border-gold-500 disabled:cursor-not-allowed"
                />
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
                  <span>تفعيل فئة نص فل</span>
                </label>

                <label className="flex flex-col gap-1">
                  <span className="text-xs font-bold text-navy-900">
                    سعر نص فل ($)
                  </span>
                  <input
                    type="number"
                    required={form.midEnabled}
                    disabled={!form.midEnabled}
                    min={1000}
                    value={form.midPrice}
                    onChange={(e) =>
                      setForm((p) => ({ ...p, midPrice: e.target.value }))
                    }
                    placeholder="26900"
                    className="w-full rounded-lg bg-surface border border-border-subtle font-latin text-sm py-2 px-3 tabular-nums focus:outline-none focus:border-gold-500 disabled:cursor-not-allowed"
                  />
                </label>
                <input
                  type="text"
                  disabled={!form.midEnabled}
                  value={form.midFeatures}
                  onChange={(e) =>
                    setForm((p) => ({ ...p, midFeatures: e.target.value }))
                  }
                  placeholder="ميزات نص فل مفصولة بفاصلة"
                  className="w-full rounded-lg bg-surface border border-border-subtle text-xs py-2 px-3 focus:outline-none focus:border-gold-500 disabled:cursor-not-allowed"
                />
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
                  <span>تفعيل فئة فل كامل</span>
                </label>

                <label className="flex flex-col gap-1">
                  <span className="text-xs font-bold text-navy-900">
                    سعر فل كامل ($)
                  </span>
                  <input
                    type="number"
                    required={form.fullEnabled}
                    disabled={!form.fullEnabled}
                    min={1000}
                    value={form.fullPrice}
                    onChange={(e) =>
                      setForm((p) => ({ ...p, fullPrice: e.target.value }))
                    }
                    placeholder="29200"
                    className="w-full rounded-lg bg-surface border border-border-subtle font-latin text-sm py-2 px-3 tabular-nums focus:outline-none focus:border-gold-500 disabled:cursor-not-allowed"
                  />
                </label>
                <input
                  type="text"
                  disabled={!form.fullEnabled}
                  value={form.fullFeatures}
                  onChange={(e) =>
                    setForm((p) => ({ ...p, fullFeatures: e.target.value }))
                  }
                  placeholder="ميزات فل كامل مفصولة بفاصلة"
                  className="w-full rounded-lg bg-surface border border-border-subtle text-xs py-2 px-3 focus:outline-none focus:border-gold-500 disabled:cursor-not-allowed"
                />
              </div>
            </div>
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

              <div className="flex flex-col gap-1">
                <span className="text-xs font-bold text-navy-900">
                  اللون الأساسي
                </span>
                <div className="flex items-center gap-2">
                  <input
                    type="color"
                    value={form.colorHex}
                    onChange={(e) =>
                      setForm((p) => ({ ...p, colorHex: e.target.value }))
                    }
                    className="h-9 w-10 rounded border border-border-subtle cursor-pointer shrink-0"
                    aria-label="اختيار درجة اللون"
                  />
                  <input
                    type="text"
                    value={form.colorName}
                    onChange={(e) =>
                      setForm((p) => ({ ...p, colorName: e.target.value }))
                    }
                    className="w-full rounded-lg bg-surface border border-border-subtle text-xs py-2 px-2.5 focus:outline-none focus:border-gold-500"
                  />
                </div>
              </div>
            </div>

            {/* Image Selector + Local Upload + Live Thumbnail */}
            <div className="lg:col-span-5 flex flex-col sm:flex-row gap-3 p-3.5 rounded-xl bg-surface border border-border-subtle">
              <div className="relative w-full sm:w-32 h-24 rounded-lg overflow-hidden bg-navy-900 border border-border-subtle shrink-0">
                <Image
                  src={form.image || "/images/cars/jetour-t2.jpg"}
                  alt="معاينة الصورة"
                  fill
                  unoptimized={
                    form.image.startsWith("data:") ||
                    form.image.startsWith("http")
                  }
                  sizes="140px"
                  className="object-cover"
                />
              </div>

              <div className="flex-1 space-y-2">
                <label className="flex flex-col gap-1">
                  <span className="text-xs font-bold text-navy-900">
                    صورة السيارة (معرض الاستوديو)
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
                  <label className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-navy-900 text-gold-400 text-[11px] font-bold cursor-pointer hover:bg-navy-800 shrink-0">
                    <Upload className="w-3.5 h-3.5" />
                    <span>رفع</span>
                    <input
                      type="file"
                      accept="image/*"
                      onChange={handleUploadImage}
                      className="sr-only"
                    />
                  </label>
                </div>
              </div>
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
                onClick={resetForm}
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
                            {car.brandEn} {car.model}
                          </span>
                        </div>
                      </div>
                    </td>

                    <td className="py-3.5 px-4 text-xs font-semibold text-[#44474E]">
                      {CAR_CATEGORY_LABELS[car.category]}
                    </td>

                    <td className="py-3.5 px-4">
                      <div className="flex flex-col">
                        <span className="font-latin text-sm font-extrabold text-navy-900 tabular-nums">
                          {car.startingPrice.toLocaleString("en-US")}{" "}
                          <span className="font-sans text-[11px] font-bold">
                            {car.currency}
                          </span>
                        </span>
                        <span className="font-latin text-[10px] text-[#44474E]">
                          {car.trims.length} فئات
                        </span>
                      </div>
                    </td>

                    <td className="py-3.5 px-4">
                      <span className="inline-flex items-center px-2.5 py-1 rounded-full bg-gold-100 text-navy-900 text-[11px] font-bold border border-gold-500/40 whitespace-nowrap">
                        {car.badge}
                      </span>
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
                              deleteCarFromStore(car.id);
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
