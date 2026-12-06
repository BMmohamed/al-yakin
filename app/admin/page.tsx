"use client";

import { FormEvent, useEffect, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { CheckCircle2, Lock, Menu, Plus, X } from "lucide-react";
import { AdminKpiRow } from "@/components/admin/AdminKpiRow";
import { AdminSidebar, type AdminTabKey } from "@/components/admin/AdminSidebar";
import { CarsManagementView } from "@/components/admin/CarsManagementView";
import { HomepageEditorView } from "@/components/admin/HomepageEditorView";
import { OffersView } from "@/components/admin/OffersView";
import { QuotesView } from "@/components/admin/QuotesView";
import { ShowroomSettingsView } from "@/components/admin/ShowroomSettingsView";
import { LUXURY_EASE } from "@/components/common/Motion";
import { useShowroomStore } from "@/lib/showroomStore";

const VIEW_TITLES: Record<AdminTabKey, string> = {
  cars: "إدارة السيارات والمخزون",
  homepage: "إدارة محتوى الصفحة الرئيسية",
  offers: "العروض الترويجية والشارات",
  quotes: "طلبات عروض الأسعار",
  settings: "إعدادات المعرض والنسخ الاحتياطي",
};

const ADMIN_LOCK_PIN = "2026";

export default function AdminDashboardPage() {
  const store = useShowroomStore();
  const prefersReducedMotion = useReducedMotion();

  const [activeTab, setActiveTab] = useState<AdminTabKey>("cars");
  const [isMobileSidebarOpen, setIsMobileSidebarOpen] = useState(false);
  const [formFocusTrigger, setFormFocusTrigger] = useState(0);

  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [isLocked, setIsLocked] = useState(false);
  const [pinInput, setPinInput] = useState("");
  const [pinError, setPinError] = useState(false);

  useEffect(() => {
    if (!toastMessage) return;
    const timer = window.setTimeout(() => setToastMessage(null), 4500);
    return () => window.clearTimeout(timer);
  }, [toastMessage]);

  const showToast = (message: string) => {
    setToastMessage(message);
  };

  const handleOpenAddCar = () => {
    setActiveTab("cars");
    setFormFocusTrigger((n) => n + 1);
  };

  const handleUnlock = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (pinInput.trim() === ADMIN_LOCK_PIN) {
      setIsLocked(false);
      setPinInput("");
      setPinError(false);
      showToast("تم فتح لوحة الإدارة بنجاح.");
    } else {
      setPinError(true);
    }
  };

  const visibleCarsCount = store.cars.filter((c) => c.isVisible).length;
  const activeOffersCount = store.offers.filter(
    (o) => o.status === "نشط"
  ).length;
  const newQuotesCount = store.quotes.filter((q) => q.status === "جديد").length;
  const spotlightCar =
    store.cars.find((c) => c.id === store.homepage.spotlightCarId) ??
    store.cars[0];

  return (
    <div className="min-h-screen flex flex-col lg:flex-row bg-surface text-navy-900">
      {/* Persistent Deep Navy Sidebar (Right in RTL) */}
      <AdminSidebar
        activeTab={activeTab}
        onSelectTab={setActiveTab}
        carsCount={store.cars.length}
        activeOffersCount={activeOffersCount}
        newQuotesCount={newQuotesCount}
        isMobileOpen={isMobileSidebarOpen}
        onCloseMobile={() => setIsMobileSidebarOpen(false)}
        onLockScreen={() => setIsLocked(true)}
      />

      {/* Main Dashboard Workspace */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Sticky Top Bar */}
        <header className="sticky top-0 z-30 bg-white/95 backdrop-blur-md border-b border-border-subtle">
          <div className="px-4 sm:px-6 lg:px-8 h-20 flex items-center justify-between gap-4">
            <div className="flex items-center gap-3 min-w-0">
              <button
                type="button"
                onClick={() => setIsMobileSidebarOpen(true)}
                aria-label="فتح قائمة لوحة التحكم"
                className="lg:hidden inline-flex items-center justify-center w-10 h-10 rounded-xl border border-border-subtle bg-surface text-navy-900 hover:border-gold-500 cursor-pointer shrink-0"
              >
                <Menu className="w-5 h-5" />
              </button>

              <div className="flex flex-col min-w-0">
                <span className="text-[11px] sm:text-xs font-bold text-gold-600">
                  لوحة تحكم اليقين لتجارة السيارات
                </span>
                <h1 className="text-lg sm:text-xl font-extrabold text-navy-900 truncate">
                  {VIEW_TITLES[activeTab]}
                </h1>
              </div>
            </div>

            <button
              type="button"
              onClick={handleOpenAddCar}
              className="inline-flex items-center justify-center gap-2 px-4 sm:px-5 py-2.5 rounded-xl bg-gold-500 text-navy-900 hover:bg-gold-400 font-bold text-xs sm:text-sm transition-colors shadow-sm cursor-pointer shrink-0"
            >
              <Plus className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>إضافة سيارة جديدة</span>
            </button>
          </div>
        </header>

        {/* Live Feedback Toast */}
        <AnimatePresence>
          {toastMessage && (
            <motion.div
              initial={
                prefersReducedMotion ? undefined : { opacity: 0, y: -10 }
              }
              animate={
                prefersReducedMotion ? undefined : { opacity: 1, y: 0 }
              }
              exit={prefersReducedMotion ? undefined : { opacity: 0, y: -10 }}
              transition={{ duration: 0.2 }}
              role="status"
              className="mx-4 sm:mx-6 lg:mx-8 mt-5 p-4 rounded-xl bg-navy-900 text-white border border-gold-500 shadow-lg flex items-center justify-between gap-4"
            >
              <div className="flex items-center gap-2.5">
                <CheckCircle2
                  className="w-5 h-5 text-gold-400 shrink-0"
                  aria-hidden="true"
                />
                <span className="text-xs sm:text-sm font-bold">
                  {toastMessage}
                </span>
              </div>
              <button
                type="button"
                onClick={() => setToastMessage(null)}
                aria-label="إغلاق التنبيه"
                className="text-white/75 hover:text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Dashboard Body */}
        <main className="flex-1 p-4 sm:p-6 lg:p-8 flex flex-col gap-8">
          <AdminKpiRow
            visibleCarsCount={visibleCarsCount}
            totalCarsCount={store.cars.length}
            activeOffersCount={activeOffersCount}
            quotesCount={store.quotes.length}
            spotlightCarName={
              spotlightCar
                ? `${spotlightCar.brand} ${spotlightCar.model}`
                : "غير محدد"
            }
          />

          <AnimatePresence mode="wait">
            <motion.section
              key={activeTab}
              initial={prefersReducedMotion ? undefined : { opacity: 0, y: 8 }}
              animate={prefersReducedMotion ? undefined : { opacity: 1, y: 0 }}
              exit={prefersReducedMotion ? undefined : { opacity: 0, y: -8 }}
              transition={{ duration: 0.2, ease: LUXURY_EASE }}
            >
              {activeTab === "cars" && (
                <CarsManagementView
                  cars={store.cars}
                  spotlightCarId={store.homepage.spotlightCarId}
                  onNotify={showToast}
                  formFocusTrigger={formFocusTrigger}
                />
              )}

              {activeTab === "homepage" && (
                <HomepageEditorView
                  key={`${store.homepage.spotlightCarId}-${store.homepage.trendingCarId}-${store.homepage.heroTitlePrefix}`}
                  homepage={store.homepage}
                  cars={store.cars}
                  onNotify={showToast}
                />
              )}

              {activeTab === "offers" && (
                <OffersView offers={store.offers} onNotify={showToast} />
              )}

              {activeTab === "quotes" && (
                <QuotesView
                  quotes={store.quotes}
                  cars={store.cars}
                  whatsappNumber={store.homepage.whatsappNumber}
                  onNotify={showToast}
                />
              )}

              {activeTab === "settings" && (
                <ShowroomSettingsView
                  key={store.homepage.whatsappNumber}
                  state={store}
                  onNotify={showToast}
                />
              )}
            </motion.section>
          </AnimatePresence>
        </main>
      </div>

      {/* Optional Quick Screen Lock Overlay */}
      <AnimatePresence>
        {isLocked && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 bg-navy-900/95 backdrop-blur-md flex items-center justify-center p-4"
          >
            <form
              onSubmit={handleUnlock}
              className="w-full max-w-sm bg-white rounded-2xl p-6 sm:p-7 border border-gold-500/45 shadow-2xl space-y-5 text-center"
            >
              <div className="w-14 h-14 mx-auto rounded-2xl bg-navy-900 text-gold-400 flex items-center justify-center border border-gold-500/40">
                <Lock className="w-6 h-6" />
              </div>

              <div>
                <h2 className="text-lg font-extrabold text-navy-900">
                  تم قفل لوحة التحكم
                </h2>
                <p className="text-xs text-[#44474E] mt-1">
                  أدخل رمز الوصول السريع (الرمز الافتراضي:{" "}
                  <span className="font-latin font-bold text-navy-900">
                    2026
                  </span>
                  )
                </p>
              </div>

              <input
                type="password"
                dir="ltr"
                autoFocus
                value={pinInput}
                onChange={(e) => {
                  setPinInput(e.target.value);
                  setPinError(false);
                }}
                placeholder="••••"
                className="w-full text-center font-latin text-xl tracking-[0.5em] rounded-xl bg-surface border border-border-subtle py-3 px-4 focus:outline-none focus:border-gold-500"
              />

              {pinError && (
                <p className="text-xs font-bold text-rose-600">
                  الرمز غير صحيح — جرب 2026
                </p>
              )}

              <button
                type="submit"
                className="w-full py-3 rounded-xl bg-navy-900 text-white border border-gold-500 font-bold text-sm hover:bg-navy-800 cursor-pointer"
              >
                فتح لوحة التحكم
              </button>
            </form>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
