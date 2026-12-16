"use client";

import { FormEvent, useEffect, useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { CheckCircle2, Database, Lock, Menu, Plus, ShieldCheck, X } from "lucide-react";
import { AdminKpiRow } from "@/components/admin/AdminKpiRow";
import { AdminSidebar, type AdminTabKey } from "@/components/admin/AdminSidebar";
import { CarsManagementView } from "@/components/admin/CarsManagementView";
import { DatabaseStatusCard } from "@/components/admin/DatabaseStatusCard";
import { HomepageEditorView } from "@/components/admin/HomepageEditorView";
import { OffersView } from "@/components/admin/OffersView";
import { QuotesView } from "@/components/admin/QuotesView";
import { ShowroomSettingsView } from "@/components/admin/ShowroomSettingsView";
import { LUXURY_EASE } from "@/components/common/Motion";
import {
  refreshShowroomFromSupabase,
  useShowroomLoadState,
  useShowroomStore,
} from "@/lib/showroomStore";
import { CarsLoadError } from "@/components/common/CarsLoadState";
import { DB_ERROR_EVENT } from "@/lib/supabaseShowroom";
import { isSupabaseConfigured, supabase } from "@/lib/supabaseClient";
import {
  clearLoginFailures,
  formatLockMessage,
  loginLockRemainingMs,
  recordLoginFailure,
} from "@/lib/loginRateLimit";

const VIEW_TITLES: Record<AdminTabKey, string> = {
  cars: "إدارة السيارات والمخزون",
  homepage: "إدارة محتوى الصفحة الرئيسية",
  offers: "العروض الترويجية والشارات",
  quotes: "طلبات عروض الأسعار",
  settings: "إعدادات المعرض والنسخ الاحتياطي",
};

const LOCK_STORAGE_KEY = "al_yaqeen_admin_locked";

export default function AdminDashboardPage() {
  const store = useShowroomStore();
  const loadState = useShowroomLoadState();
  const prefersReducedMotion = useReducedMotion();

  const [activeTab, setActiveTab] = useState<AdminTabKey>("cars");
  const [isMobileSidebarOpen, setIsMobileSidebarOpen] = useState(false);
  const [formFocusTrigger, setFormFocusTrigger] = useState(0);

  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [isLocked, setIsLocked] = useState(() => {
    if (typeof window === "undefined") return false;
    return window.sessionStorage.getItem(LOCK_STORAGE_KEY) === "1";
  });
  const [unlockPassword, setUnlockPassword] = useState("");
  const [unlockError, setUnlockError] = useState<string | null>(null);
  const [unlockSubmitting, setUnlockSubmitting] = useState(false);

  const [authChecking, setAuthChecking] = useState(isSupabaseConfigured);
  const [sessionEmail, setSessionEmail] = useState<string | null>(null);
  const [loginEmail, setLoginEmail] = useState("");
  const [loginPassword, setLoginPassword] = useState("");
  const [loginError, setLoginError] = useState<string | null>(null);
  const [loginSubmitting, setLoginSubmitting] = useState(false);

  // Shared by the login form and the lock screen.
  const [lockRemainingMs, setLockRemainingMs] = useState(() =>
    typeof window === "undefined" ? 0 : loginLockRemainingMs()
  );
  const isThrottled = lockRemainingMs > 0;

  useEffect(() => {
    if (!isThrottled) return;
    const timer = window.setInterval(
      () => setLockRemainingMs(loginLockRemainingMs()),
      1000
    );
    return () => window.clearInterval(timer);
  }, [isThrottled]);

  /** Signs in unless too many recent failures; updates the countdown. */
  const attemptSignIn = async (email: string, password: string) => {
    if (!supabase) return "failed";
    // Re-read storage: another tab may have used up the attempts.
    const waitMs = loginLockRemainingMs();
    if (waitMs > 0) {
      setLockRemainingMs(waitMs);
      return "throttled";
    }

    const { error } = await supabase.auth.signInWithPassword({
      email,
      password,
    });

    if (!error) {
      clearLoginFailures();
      return "ok";
    }

    recordLoginFailure();
    setLockRemainingMs(loginLockRemainingMs());
    return "failed";
  };

  useEffect(() => {
    if (!supabase) return;
    let isMounted = true;

    supabase.auth.getUser().then(({ data, error }) => {
      if (!isMounted) return;
      const email = !error ? data.user?.email ?? null : null;
      setSessionEmail(email);
      setAuthChecking(false);
      if (email) {
        void refreshShowroomFromSupabase({ force: true });
      }
    });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      const email = session?.user?.email ?? null;
      setSessionEmail(email);
      if (email) {
        void refreshShowroomFromSupabase({ force: true });
      } else if (typeof window !== "undefined") {
        window.sessionStorage.removeItem(LOCK_STORAGE_KEY);
        setIsLocked(false);
      }
    });

    return () => {
      isMounted = false;
      subscription.unsubscribe();
    };
  }, []);

  const handleSupabaseLogin = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!supabase) return;
    setLoginSubmitting(true);
    setLoginError(null);

    const result = await attemptSignIn(loginEmail.trim(), loginPassword);

    setLoginSubmitting(false);

    if (result !== "ok") {
      if (result === "failed") {
        setLoginError("البريد الإلكتروني أو كلمة المرور غير صحيحة.");
      }
      return;
    }

    setLoginPassword("");
    showToast("تم تسجيل الدخول والاتصال بقاعدة بيانات Supabase بنجاح.");
  };

  const handleSignOut = async () => {
    if (typeof window !== "undefined") {
      window.sessionStorage.removeItem(LOCK_STORAGE_KEY);
    }
    setIsLocked(false);
    if (!supabase) return;
    await supabase.auth.signOut();
    setSessionEmail(null);
  };

  useEffect(() => {
    if (!toastMessage) return;
    const timer = window.setTimeout(() => setToastMessage(null), 4500);
    return () => window.clearTimeout(timer);
  }, [toastMessage]);

  useEffect(() => {
    const handleDbError = (event: Event) => {
      const detail = (event as CustomEvent<string>).detail;
      if (detail) {
        setToastMessage(detail);
      }
    };
    window.addEventListener(DB_ERROR_EVENT, handleDbError);
    return () => window.removeEventListener(DB_ERROR_EVENT, handleDbError);
  }, []);

  const showToast = (message: string) => {
    setToastMessage(message);
  };

  const handleOpenAddCar = () => {
    setActiveTab("cars");
    setFormFocusTrigger((n) => n + 1);
  };

  const handleLockScreen = () => {
    if (typeof window !== "undefined") {
      window.sessionStorage.setItem(LOCK_STORAGE_KEY, "1");
    }
    setUnlockPassword("");
    setUnlockError(null);
    setIsLocked(true);
  };

  const handleUnlock = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!supabase || !sessionEmail) {
      if (typeof window !== "undefined") {
        window.sessionStorage.removeItem(LOCK_STORAGE_KEY);
      }
      setIsLocked(false);
      return;
    }

    setUnlockSubmitting(true);
    setUnlockError(null);
    const result = await attemptSignIn(sessionEmail, unlockPassword);
    setUnlockSubmitting(false);

    if (result !== "ok") {
      if (result === "failed") {
        setUnlockError("كلمة المرور غير صحيحة.");
      }
      return;
    }

    if (typeof window !== "undefined") {
      window.sessionStorage.removeItem(LOCK_STORAGE_KEY);
    }
    setIsLocked(false);
    setUnlockPassword("");
    setUnlockError(null);
    showToast("تم فتح لوحة الإدارة بنجاح.");
  };

  const visibleCarsCount = store.cars.filter((c) => c.isVisible).length;
  const activeOffersCount = store.offers.filter(
    (o) => o.status === "نشط"
  ).length;
  const newQuotesCount = store.quotes.filter((q) => q.status === "جديد").length;
  const spotlightCar =
    store.cars.find((c) => c.id === store.homepage.spotlightCarId) ??
    store.cars[0];

  if (authChecking) {
    return (
      <div className="min-h-screen bg-navy-900 text-white flex flex-col items-center justify-center gap-3 p-6">
        <Database className="w-8 h-8 text-gold-400 animate-pulse" />
        <p className="text-sm font-bold text-white/85">
          جاري التحقق من جلسة الإدارة والاتصال بـ Supabase...
        </p>
      </div>
    );
  }

  if (!isSupabaseConfigured && process.env.NODE_ENV === "production") {
    return (
      <div className="min-h-screen bg-navy-900 text-white flex flex-col items-center justify-center gap-4 p-6 text-center">
        <ShieldCheck className="w-10 h-10 text-gold-400" />
        <h1 className="text-xl font-extrabold">
          لوحة الإدارة مقفلة لعدم تهيئة المصادقة
        </h1>
        <p className="text-xs text-white/75 max-w-md leading-relaxed">
          يجب ضبط متغيرات Supabase البيئية في بيئة الإنتاج قبل إتاحة الوصول إلى
          لوحة التحكم.
        </p>
        <Link
          href="/"
          className="px-5 py-2.5 rounded-xl bg-gold-500 text-navy-900 text-xs font-bold"
        >
          العودة إلى الموقع الرئيسي
        </Link>
      </div>
    );
  }

  if (isSupabaseConfigured && !sessionEmail) {
    return (
      <div className="min-h-screen bg-navy-900 flex items-center justify-center p-4">
        <form
          onSubmit={handleSupabaseLogin}
          className="w-full max-w-md bg-white rounded-3xl p-7 sm:p-8 border border-gold-500/45 shadow-2xl space-y-5"
        >
          <div className="text-center space-y-2">
            <div className="w-14 h-14 mx-auto rounded-2xl bg-navy-900 text-gold-400 flex items-center justify-center border border-gold-500/40">
              <ShieldCheck className="w-7 h-7" />
            </div>
            <h1 className="text-xl font-extrabold text-navy-900">
              تسجيل دخول إدارة اليقين
            </h1>
            <p className="text-xs text-[#44474E] leading-relaxed">
              سجّل الدخول بحساب المشرف المرتبط بـ Supabase لإدارة السيارات
              والأسعار وطلبات العملاء بشكل مباشر.
            </p>
          </div>

          <label className="flex flex-col gap-1.5">
            <span className="text-xs font-bold text-navy-900">
              البريد الإلكتروني للمشرف
            </span>
            <input
              type="email"
              dir="ltr"
              required
              value={loginEmail}
              onChange={(e) => setLoginEmail(e.target.value)}
              placeholder="admin@alyaqeen.sy"
              className="w-full rounded-xl bg-surface border border-border-subtle font-latin text-sm py-3 px-3.5 focus:outline-none focus:border-gold-500"
            />
          </label>

          <label className="flex flex-col gap-1.5">
            <span className="text-xs font-bold text-navy-900">كلمة المرور</span>
            <input
              type="password"
              dir="ltr"
              required
              value={loginPassword}
              onChange={(e) => setLoginPassword(e.target.value)}
              placeholder="••••••••"
              className="w-full rounded-xl bg-surface border border-border-subtle font-latin text-sm py-3 px-3.5 focus:outline-none focus:border-gold-500"
            />
          </label>

          {(isThrottled || loginError) && (
            <p
              role="alert"
              className="text-xs font-bold text-rose-600 text-center"
            >
              {isThrottled ? formatLockMessage(lockRemainingMs) : loginError}
            </p>
          )}

          <button
            type="submit"
            disabled={loginSubmitting || isThrottled}
            className="w-full py-3.5 rounded-xl bg-navy-900 text-white border border-gold-500 hover:bg-navy-800 font-extrabold text-sm transition-colors disabled:opacity-60 cursor-pointer"
          >
            {loginSubmitting ? "جاري تسجيل الدخول..." : "دخول لوحة الإدارة"}
          </button>

          <div className="pt-2 border-t border-border-subtle text-center">
            <Link
              href="/"
              className="text-xs font-bold text-gold-600 hover:text-navy-900"
            >
              العودة إلى واجهة الموقع الرئيسية ←
            </Link>
          </div>
        </form>
      </div>
    );
  }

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
        onLockScreen={handleLockScreen}
        adminEmail={sessionEmail}
        onSignOut={isSupabaseConfigured ? handleSignOut : undefined}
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
          {loadState.status === "loading" && (
            <div
              role="status"
              className="p-4 rounded-xl bg-white border border-border-subtle text-sm font-bold text-navy-900 animate-pulse"
            >
              جاري تحميل البيانات من قاعدة البيانات...
            </div>
          )}
          {loadState.status === "error" && (
            <CarsLoadError message={loadState.errorMessage} />
          )}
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

          <DatabaseStatusCard
            adminEmail={sessionEmail}
            onNotify={showToast}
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

      {/* Screen Lock Overlay */}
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
                  {isSupabaseConfigured && sessionEmail
                    ? `أدخل كلمة مرور حساب المشرف (${sessionEmail}) للمتابعة.`
                    : "اضغط فتح للمتابعة في وضع التطوير المحلي."}
                </p>
              </div>

              {isSupabaseConfigured && sessionEmail && (
                <input
                  type="password"
                  dir="ltr"
                  required
                  autoFocus
                  value={unlockPassword}
                  onChange={(e) => {
                    setUnlockPassword(e.target.value);
                    setUnlockError(null);
                  }}
                  placeholder="••••••••"
                  className="w-full text-center font-latin text-lg rounded-xl bg-surface border border-border-subtle py-3 px-4 focus:outline-none focus:border-gold-500"
                />
              )}

              {(isThrottled || unlockError) && (
                <p role="alert" className="text-xs font-bold text-rose-600">
                  {isThrottled
                    ? formatLockMessage(lockRemainingMs)
                    : unlockError}
                </p>
              )}

              <div className="space-y-2">
                <button
                  type="submit"
                  disabled={unlockSubmitting || isThrottled}
                  className="w-full py-3 rounded-xl bg-navy-900 text-white border border-gold-500 font-bold text-sm hover:bg-navy-800 disabled:opacity-60 cursor-pointer"
                >
                  {unlockSubmitting ? "جاري التحقق..." : "فتح لوحة التحكم"}
                </button>

                {isSupabaseConfigured && (
                  <button
                    type="button"
                    onClick={() => void handleSignOut()}
                    className="w-full py-2 rounded-xl text-xs font-bold text-[#44474E] hover:text-rose-600 cursor-pointer"
                  >
                    تسجيل الخروج الكامل
                  </button>
                )}
              </div>
            </form>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
