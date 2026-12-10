"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  ArrowRight,
  RotateCcw,
  Search,
  SlidersHorizontal,
} from "lucide-react";
import { CarCard } from "@/components/home/CarCard";
import { CarDetailsModal } from "@/components/home/CarDetailsModal";
import { useShowroomLoadState, useShowroomStore } from "@/lib/showroomStore";
import { CarsGridSkeleton, CarsLoadError } from "@/components/common/CarsLoadState";
import { CAR_CATEGORY_LABELS, type Car, type CarCategory } from "@/types/car";

type BudgetFilter = "all" | "under-20" | "20-30" | "above-30";
type FuelFilter = "all" | "petrol" | "hybrid";
type SortOption = "default" | "price-asc" | "price-desc";

function isHybridCar(car: Car): boolean {
  const f = car.specs.fuel.toLowerCase();
  return f.includes("هايبرد") || f.includes("hybrid") || f.includes("dm-i");
}

export function CarsCatalogClient() {
  const searchParams = useSearchParams();
  const { cars } = useShowroomStore();
  const loadState = useShowroomLoadState();

  const visibleCars = useMemo(() => cars.filter((c) => c.isVisible), [cars]);

  const initialBrand = searchParams.get("brand") ?? "all";
  const initialCategory = searchParams.get("category") ?? "all";
  const initialBudget = (searchParams.get("budget") as BudgetFilter) ?? "all";
  const initialFuel = (searchParams.get("fuel") as FuelFilter) ?? "all";
  const initialQuery = searchParams.get("q") ?? "";

  const [searchQuery, setSearchQuery] = useState(initialQuery);
  const [selectedBrand, setSelectedBrand] = useState(initialBrand);
  const [selectedCategory, setSelectedCategory] = useState(initialCategory);
  const [selectedBudget, setSelectedBudget] =
    useState<BudgetFilter>(initialBudget);
  const [selectedFuel, setSelectedFuel] = useState<FuelFilter>(initialFuel);
  const [sortBy, setSortBy] = useState<SortOption>("default");

  const [modalState, setModalState] = useState<{
    car: Car;
    trimIdx: number;
    colorIdx: number;
  } | null>(null);

  const brandOptions = useMemo(() => {
    const map = new Map<string, string>();
    visibleCars.forEach((car) => {
      const key = car.brandEn.toLowerCase();
      if (!map.has(key)) {
        map.set(key, `${car.brand} (${car.brandEn})`);
      }
    });
    return Array.from(map.entries());
  }, [visibleCars]);

  const filteredCars = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();

    const list = visibleCars.filter((car) => {
      if (q) {
        const matchesText =
          car.modelAr.toLowerCase().includes(q) ||
          car.model.toLowerCase().includes(q) ||
          car.brand.toLowerCase().includes(q) ||
          car.brandEn.toLowerCase().includes(q);
        if (!matchesText) return false;
      }

      if (selectedBrand !== "all") {
        const matchesBrand =
          car.brandEn.toLowerCase() === selectedBrand.toLowerCase() ||
          car.brand === selectedBrand;
        if (!matchesBrand) return false;
      }

      if (selectedCategory !== "all" && car.category !== selectedCategory) {
        return false;
      }

      if (
        selectedBudget === "under-20" &&
        (car.hidePrice || car.startingPrice >= 20000)
      ) {
        return false;
      }
      if (
        selectedBudget === "20-30" &&
        (car.hidePrice ||
          car.startingPrice < 20000 ||
          car.startingPrice > 30000)
      ) {
        return false;
      }
      if (
        selectedBudget === "above-30" &&
        (car.hidePrice || car.startingPrice <= 30000)
      ) {
        return false;
      }

      if (selectedFuel === "hybrid" && !isHybridCar(car)) {
        return false;
      }
      if (selectedFuel === "petrol" && isHybridCar(car)) {
        return false;
      }

      return true;
    });

    if (sortBy === "price-asc") {
      return [...list].sort((a, b) => {
        if (Boolean(a.hidePrice) !== Boolean(b.hidePrice)) {
          return a.hidePrice ? 1 : -1;
        }
        return a.startingPrice - b.startingPrice;
      });
    }
    if (sortBy === "price-desc") {
      return [...list].sort((a, b) => {
        if (Boolean(a.hidePrice) !== Boolean(b.hidePrice)) {
          return a.hidePrice ? 1 : -1;
        }
        return b.startingPrice - a.startingPrice;
      });
    }
    return list;
  }, [
    visibleCars,
    searchQuery,
    selectedBrand,
    selectedCategory,
    selectedBudget,
    selectedFuel,
    sortBy,
  ]);

  const handleReset = () => {
    setSearchQuery("");
    setSelectedBrand("all");
    setSelectedCategory("all");
    setSelectedBudget("all");
    setSelectedFuel("all");
    setSortBy("default");
  };

  const hasActiveFilters =
    searchQuery.trim() !== "" ||
    selectedBrand !== "all" ||
    selectedCategory !== "all" ||
    selectedBudget !== "all" ||
    selectedFuel !== "all" ||
    sortBy !== "default";

  return (
    <div className="min-h-screen bg-surface bg-pattern">
      {/* Navy Catalog Header */}
      <section className="bg-navy-900 text-white py-12 lg:py-16 border-b border-gold-500/25">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col gap-4">
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 text-xs font-bold text-gold-400 hover:text-gold-300 w-fit"
          >
            <ArrowRight className="w-4 h-4" aria-hidden="true" />
            <span>العودة للرئيسية</span>
          </Link>

          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
            <div className="space-y-2">
              <h1 className="text-3xl sm:text-4xl font-extrabold text-white">
                فهرس السيارات الجديدة{" "}
                <span className="font-latin text-gold-400 tabular-nums">
                  2026
                </span>
              </h1>
              <p className="text-sm sm:text-base text-white/80 max-w-2xl">
                ابحث وقارن بين أحدث الموديلات الحديثة والهجينة المتوفرة في معرض
                اليقين حسب الماركة، الفئة، نوع المحرك، والميزانية.
              </p>
            </div>

            <div className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-navy-800 border border-gold-500/35 text-xs sm:text-sm font-bold text-gold-400 w-fit">
              <span>السيارات المطابقة:</span>
              <span className="font-latin text-base tabular-nums text-white">
                {filteredCars.length}
              </span>
            </div>
          </div>
        </div>
      </section>

      {/* Advanced Filters Bar */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 -mt-6 relative z-10">
        <div className="bg-white rounded-2xl p-5 sm:p-6 border border-border-subtle shadow-[0_18px_45px_-14px_rgba(11,30,62,0.12)] space-y-4">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2 text-sm font-extrabold text-navy-900">
              <SlidersHorizontal
                className="w-4 h-4 text-gold-600"
                aria-hidden="true"
              />
              <span>فلاتر البحث المتقدمة</span>
            </div>

            {hasActiveFilters && (
              <button
                type="button"
                onClick={handleReset}
                className="inline-flex items-center gap-1.5 text-xs font-bold text-navy-900 hover:text-gold-600 cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                <span>إعادة ضبط الفلاتر</span>
              </button>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3">
            {/* Search Text */}
            <label className="relative lg:col-span-2">
              <span className="sr-only">بحث بالاسم أو الماركة</span>
              <Search
                className="w-4 h-4 text-[#44474E] absolute right-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                aria-hidden="true"
              />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="ابحث باسم السيارة أو الماركة..."
                className="w-full h-11 rounded-lg bg-surface border border-border-subtle text-navy-900 text-sm pr-10 pl-3 focus:outline-none focus:border-gold-500"
              />
            </label>

            {/* Brand */}
            <select
              aria-label="تصفية حسب الماركة"
              value={selectedBrand}
              onChange={(e) => setSelectedBrand(e.target.value)}
              className="h-11 rounded-lg bg-surface border border-border-subtle text-navy-900 text-sm font-semibold px-3 focus:outline-none focus:border-gold-500"
            >
              <option value="all">جميع الماركات</option>
              {brandOptions.map(([key, label]) => (
                <option key={key} value={key}>
                  {label}
                </option>
              ))}
            </select>

            {/* Category */}
            <select
              aria-label="تصفية حسب الفئة"
              value={selectedCategory}
              onChange={(e) => setSelectedCategory(e.target.value)}
              className="h-11 rounded-lg bg-surface border border-border-subtle text-navy-900 text-sm font-semibold px-3 focus:outline-none focus:border-gold-500"
            >
              <option value="all">جميع الفئات</option>
              {(Object.keys(CAR_CATEGORY_LABELS) as CarCategory[]).map(
                (cat) => (
                  <option key={cat} value={cat}>
                    {CAR_CATEGORY_LABELS[cat]}
                  </option>
                )
              )}
            </select>

            {/* Fuel / Powertrain */}
            <select
              aria-label="تصفية حسب نوع المحرك"
              value={selectedFuel}
              onChange={(e) => setSelectedFuel(e.target.value as FuelFilter)}
              className="h-11 rounded-lg bg-surface border border-border-subtle text-navy-900 text-sm font-semibold px-3 focus:outline-none focus:border-gold-500"
            >
              <option value="all">كل المحركات</option>
              <option value="petrol">بنزين تيربو</option>
              <option value="hybrid">هايبرد (DM-i / HEV)</option>
            </select>

            {/* Budget + Sort */}
            <select
              aria-label="تصفية حسب الميزانية"
              value={selectedBudget}
              onChange={(e) =>
                setSelectedBudget(e.target.value as BudgetFilter)
              }
              className="h-11 rounded-lg bg-surface border border-border-subtle text-navy-900 text-sm font-semibold px-3 focus:outline-none focus:border-gold-500"
            >
              <option value="all">جميع الميزانيات</option>
              <option value="under-20">أقل من 20,000 دولار</option>
              <option value="20-30">20,000 – 30,000 دولار</option>
              <option value="above-30">أكثر من 30,000 دولار</option>
            </select>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-border-subtle/70">
            <div className="flex flex-wrap items-center gap-2">
              {(
                [
                  { id: "default", label: "الترتيب الافتراضي" },
                  { id: "price-asc", label: "السعر: من الأقل للأعلى" },
                  { id: "price-desc", label: "السعر: من الأعلى للأقل" },
                ] as const
              ).map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setSortBy(opt.id)}
                  className={`px-3.5 py-1.5 rounded-full text-xs font-bold border transition-colors cursor-pointer ${
                    sortBy === opt.id
                      ? "bg-navy-900 text-white border-gold-500"
                      : "bg-surface text-navy-900 border-border-subtle hover:border-gold-500"
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>

            <Link
              href="/compare#compare-cars"
              className="text-xs font-bold text-gold-600 hover:text-navy-900 underline underline-offset-4"
            >
              قارن بين سيارتين جنباً إلى جنب ←
            </Link>
          </div>
        </div>
      </section>

      {/* Results Grid */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        {loadState.status === "loading" ? (
          <CarsGridSkeleton />
        ) : loadState.status === "error" ? (
          <CarsLoadError message={loadState.errorMessage} />
        ) : filteredCars.length > 0 ? (
          <div className="grid grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-6 lg:gap-7">
            {filteredCars.map((car) => (
              <CarCard
                key={car.id}
                car={car}
                onOpenDetails={(selectedCar, trimIdx, colorIdx) =>
                  setModalState({ car: selectedCar, trimIdx, colorIdx })
                }
              />
            ))}
          </div>
        ) : (
          <div className="bg-white rounded-2xl border border-border-subtle p-10 text-center space-y-4">
            <p className="text-base font-extrabold text-navy-900">
              لم يتم العثور على سيارات مطابقة لخيارات البحث الحالية
            </p>
            <p className="text-sm text-[#44474E]">
              جرّب توسيع الميزانية أو إعادة ضبط الفلاتر لعرض جميع الموديلات
              المتوفرة في المعرض.
            </p>
            <button
              type="button"
              onClick={handleReset}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-navy-900 text-white font-bold text-sm hover:bg-navy-800 cursor-pointer"
            >
              <RotateCcw className="w-4 h-4 text-gold-400" />
              <span>عرض جميع السيارات</span>
            </button>
          </div>
        )}
      </section>

      <CarDetailsModal
        car={modalState?.car ?? null}
        initialTrimIdx={modalState?.trimIdx ?? 0}
        initialColorIdx={modalState?.colorIdx ?? 0}
        onClose={() => setModalState(null)}
      />
    </div>
  );
}
