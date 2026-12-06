"use client";

import Image from "next/image";
import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import {
  Car,
  ExternalLink,
  Globe,
  Lock,
  LogOut,
  MessageSquare,
  Settings,
  Tag,
  X,
} from "lucide-react";

export type AdminTabKey = "cars" | "homepage" | "offers" | "quotes" | "settings";

interface AdminSidebarProps {
  activeTab: AdminTabKey;
  onSelectTab: (tab: AdminTabKey) => void;
  carsCount: number;
  activeOffersCount: number;
  newQuotesCount: number;
  isMobileOpen: boolean;
  onCloseMobile: () => void;
  onLockScreen: () => void;
  adminEmail?: string | null;
  onSignOut?: () => void;
}

export function AdminSidebar({
  activeTab,
  onSelectTab,
  carsCount,
  activeOffersCount,
  newQuotesCount,
  isMobileOpen,
  onCloseMobile,
  onLockScreen,
  adminEmail,
  onSignOut,
}: AdminSidebarProps) {
  const navItems: {
    key: AdminTabKey;
    label: string;
    icon: typeof Car;
    badge?: number;
    badgeHighlight?: boolean;
  }[] = [
    { key: "cars", label: "إدارة السيارات", icon: Car, badge: carsCount },
    { key: "homepage", label: "محتوى الصفحة الرئيسية", icon: Globe },
    {
      key: "offers",
      label: "العروض والشارات",
      icon: Tag,
      badge: activeOffersCount,
    },
    {
      key: "quotes",
      label: "طلبات عروض الأسعار",
      icon: MessageSquare,
      badge: newQuotesCount,
      badgeHighlight: newQuotesCount > 0,
    },
    { key: "settings", label: "إعدادات المعرض والنسخ", icon: Settings },
  ];

  const renderSidebarBody = (isMobile: boolean) => (
    <div className="flex flex-col justify-between h-full bg-navy-900 text-white">
      <div className="p-6 flex flex-col gap-8">
        {/* Brand Header */}
        <div className="flex items-center justify-between gap-3 pb-5 border-b border-gold-500/25">
          <div className="flex items-center gap-3">
            <Image
              src="/logo-light.png"
              alt="اليقين لتجارة السيارات"
              width={118}
              height={55}
              className="h-10 w-auto object-contain"
            />
            <div className="flex flex-col leading-tight border-r border-gold-500/25 pr-3">
              <span className="text-sm font-extrabold text-white">لوحة التحكم</span>
              <span className="font-latin text-[10px] font-bold text-gold-400 tracking-widest uppercase">
                ADMIN STUDIO
              </span>
            </div>
          </div>

          {isMobile && (
            <button
              type="button"
              onClick={onCloseMobile}
              aria-label="إغلاق القائمة الجانبية"
              className="p-2 rounded-lg border border-gold-500/30 text-white/80 hover:text-white cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>

        {/* Navigation Menu */}
        <nav aria-label="أقسام لوحة التحكم" role="tablist" className="flex flex-col gap-1.5">
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.key;

            return (
              <button
                key={item.key}
                type="button"
                role="tab"
                aria-selected={isActive}
                onClick={() => {
                  onSelectTab(item.key);
                  if (isMobile) onCloseMobile();
                }}
                className={`w-full flex items-center justify-between gap-3 px-4 py-3 rounded-xl text-sm font-bold transition-all duration-200 cursor-pointer text-right ${
                  isActive
                    ? "bg-gold-500 text-navy-900 shadow-sm"
                    : "text-white/80 hover:bg-navy-800 hover:text-white"
                }`}
              >
                <div className="flex items-center gap-3">
                  <Icon className="w-5 h-5 shrink-0" aria-hidden="true" />
                  <span>{item.label}</span>
                </div>

                {typeof item.badge === "number" && (
                  <span
                    className={`font-latin text-xs px-2 py-0.5 rounded-full tabular-nums ${
                      isActive
                        ? "bg-navy-900 text-gold-400"
                        : item.badgeHighlight
                        ? "bg-gold-500 text-navy-900"
                        : "bg-navy-800 text-white/80 border border-gold-500/25"
                    }`}
                  >
                    {item.badge}
                  </span>
                )}
              </button>
            );
          })}
        </nav>
      </div>

      {/* Sidebar Footer */}
      <div className="p-6 border-t border-gold-500/25 flex flex-col gap-3">
        <Link
          href="/"
          className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-navy-800 text-white border border-gold-500/40 hover:border-gold-400 text-xs font-bold transition-colors"
        >
          <ExternalLink className="w-4 h-4 text-gold-400" aria-hidden="true" />
          <span>معاينة الصفحة الرئيسية</span>
        </Link>

        <button
          type="button"
          onClick={() => {
            if (isMobile) onCloseMobile();
            onLockScreen();
          }}
          className="w-full inline-flex items-center justify-center gap-2 px-4 py-2 rounded-xl bg-transparent text-white/75 border border-white/15 hover:border-gold-400 hover:text-white text-xs font-semibold transition-colors cursor-pointer"
        >
          <Lock className="w-3.5 h-3.5 text-gold-400" aria-hidden="true" />
          <span>قفل الشاشة السريع</span>
        </button>

        <div className="flex items-center justify-between gap-2 pt-2">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-full bg-gold-500 text-navy-900 flex items-center justify-center font-extrabold text-sm shrink-0">
              م
            </div>
            <div className="flex flex-col min-w-0">
              <span className="text-sm font-bold text-white truncate">
                إدارة المعرض
              </span>
              <span className="text-[11px] text-gold-400 font-semibold truncate">
                {adminEmail ?? "مشرف النظام"}
              </span>
            </div>
          </div>

          {onSignOut && (
            <button
              type="button"
              onClick={onSignOut}
              title="تسجيل الخروج"
              aria-label="تسجيل الخروج"
              className="p-2 rounded-lg border border-white/15 text-white/75 hover:text-rose-300 hover:border-rose-400/50 transition-colors cursor-pointer shrink-0"
            >
              <LogOut className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>
    </div>
  );

  return (
    <>
      {/* Persistent Desktop Sidebar (Right in RTL) */}
      <aside className="hidden lg:block lg:w-72 shrink-0 border-l border-gold-500/25 min-h-screen sticky top-0 h-screen overflow-y-auto">
        {renderSidebarBody(false)}
      </aside>

      {/* Mobile Drawer */}
      <AnimatePresence>
        {isMobileOpen && (
          <div className="fixed inset-0 z-50 lg:hidden">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={onCloseMobile}
              className="fixed inset-0 bg-navy-900/60 backdrop-blur-sm"
              aria-hidden="true"
            />
            <motion.aside
              initial={{ x: "100%" }}
              animate={{ x: 0 }}
              exit={{ x: "100%" }}
              transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
              className="fixed inset-y-0 right-0 w-72 max-w-[85%] shadow-2xl border-l border-gold-500/30 z-10 overflow-y-auto"
            >
              {renderSidebarBody(true)}
            </motion.aside>
          </div>
        )}
      </AnimatePresence>
    </>
  );
}
