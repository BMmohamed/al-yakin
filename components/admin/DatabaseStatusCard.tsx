"use client";

import { useCallback, useEffect, useState } from "react";
import {
  AlertTriangle,
  CheckCircle2,
  Database,
  RefreshCw,
  ShieldCheck,
  WifiOff,
} from "lucide-react";
import { refreshShowroomFromSupabase } from "@/lib/showroomStore";
import { isSupabaseConfigured, supabase } from "@/lib/supabaseClient";

interface DatabaseStatusCardProps {
  adminEmail?: string | null;
  onNotify: (message: string) => void;
}

type ConnectionState = "checking" | "connected" | "unconfigured" | "error";

interface HealthReport {
  state: ConnectionState;
  latencyMs: number | null;
  carsCount: number | null;
  errorMessage: string | null;
  checkedAt: string | null;
}

async function runSupabaseHealthCheck(): Promise<HealthReport> {
  if (!isSupabaseConfigured || !supabase) {
    return {
      state: "unconfigured",
      latencyMs: null,
      carsCount: null,
      errorMessage:
        "متغيرات البيئة (NEXT_PUBLIC_SUPABASE_URL / KEY) غير مضافة، يعمل النظام بالتخزين المحلي.",
      checkedAt: new Date().toLocaleTimeString("en-GB"),
    };
  }

  const startedAt = performance.now();
  try {
    const { count, error } = await supabase
      .from("al_yaqeen_cars")
      .select("id", { count: "exact", head: true });

    const latencyMs = Math.round(performance.now() - startedAt);

    if (error) {
      return {
        state: "error",
        latencyMs,
        carsCount: null,
        errorMessage: error.message,
        checkedAt: new Date().toLocaleTimeString("en-GB"),
      };
    }

    return {
      state: "connected",
      latencyMs,
      carsCount: count ?? 0,
      errorMessage: null,
      checkedAt: new Date().toLocaleTimeString("en-GB"),
    };
  } catch (err) {
    return {
      state: "error",
      latencyMs: null,
      carsCount: null,
      errorMessage:
        err instanceof Error ? err.message : "تعذر الوصول إلى خادم Supabase",
      checkedAt: new Date().toLocaleTimeString("en-GB"),
    };
  }
}

export function DatabaseStatusCard({
  adminEmail,
  onNotify,
}: DatabaseStatusCardProps) {
  const [report, setReport] = useState<HealthReport>({
    state: isSupabaseConfigured ? "checking" : "unconfigured",
    latencyMs: null,
    carsCount: null,
    errorMessage: null,
    checkedAt: null,
  });
  const [isRefreshing, setIsRefreshing] = useState(false);

  useEffect(() => {
    let cancelled = false;

    void (async () => {
      const nextReport = await runSupabaseHealthCheck();
      if (!cancelled) {
        setReport(nextReport);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, []);

  const handleRecheckAndSync = useCallback(async () => {
    setIsRefreshing(true);
    const nextReport = await runSupabaseHealthCheck();
    if (nextReport.state === "connected") {
      await refreshShowroomFromSupabase();
    }
    setReport(nextReport);
    setIsRefreshing(false);

    if (nextReport.state === "connected") {
      onNotify(
        `الاتصال بقاعدة البيانات سليم (${nextReport.latencyMs ?? 0} ms) وتمت مزامنة البيانات.`
      );
    } else if (nextReport.state === "error") {
      onNotify("تعذر الاتصال بقاعدة البيانات؛ راجع تفاصيل الحالة.");
    }
  }, [onNotify]);

  const supabaseHost = (() => {
    const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
    if (!url) return "غير محدد";
    try {
      return new URL(url).hostname;
    } catch {
      return url;
    }
  })();

  const isConnected = report.state === "connected";
  const isError = report.state === "error";
  const isUnconfigured = report.state === "unconfigured";

  return (
    <section
      aria-label="حالة الاتصال بقاعدة البيانات"
      className="bg-white rounded-2xl p-4 sm:p-5 border border-border-subtle shadow-[0_12px_34px_-12px_rgba(11,30,62,0.06)] flex flex-col lg:flex-row lg:items-center justify-between gap-4"
    >
      {/* Right: Connection Status Indicator */}
      <div className="flex items-start sm:items-center gap-3.5 min-w-0">
        <div
          className={`w-11 h-11 rounded-xl flex items-center justify-center border shrink-0 ${
            isConnected
              ? "bg-emerald-50 border-emerald-200 text-emerald-700"
              : isError
              ? "bg-rose-50 border-rose-200 text-rose-700"
              : isUnconfigured
              ? "bg-amber-50 border-amber-200 text-amber-700"
              : "bg-surface border-border-subtle text-navy-900"
          }`}
        >
          {isConnected ? (
            <Database className="w-5 h-5" aria-hidden="true" />
          ) : isError ? (
            <WifiOff className="w-5 h-5" aria-hidden="true" />
          ) : isUnconfigured ? (
            <AlertTriangle className="w-5 h-5" aria-hidden="true" />
          ) : (
            <Database className="w-5 h-5 animate-pulse" aria-hidden="true" />
          )}
        </div>

        <div className="min-w-0 space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="text-sm sm:text-base font-extrabold text-navy-900">
              حالة قاعدة البيانات (Supabase)
            </h2>

            <span
              className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-bold border ${
                isConnected
                  ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                  : isError
                  ? "bg-rose-50 text-rose-700 border-rose-200"
                  : isUnconfigured
                  ? "bg-amber-50 text-amber-800 border-amber-200"
                  : "bg-surface text-navy-900 border-border-subtle"
              }`}
            >
              <span
                className={`w-2 h-2 rounded-full ${
                  isConnected
                    ? "bg-emerald-500 animate-pulse"
                    : isError
                    ? "bg-rose-500"
                    : isUnconfigured
                    ? "bg-amber-500"
                    : "bg-navy-900/50 animate-pulse"
                }`}
              />
              <span>
                {isConnected
                  ? "متصل ويعمل بشكل مباشر"
                  : isError
                  ? "فشل الاتصال"
                  : isUnconfigured
                  ? "وضع التخزين المحلي"
                  : "جاري الفحص..."}
              </span>
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-[#44474E]">
            <span className="font-latin">
              Host: <strong className="text-navy-900">{supabaseHost}</strong>
            </span>

            {report.latencyMs !== null && (
              <span>
                زمن الاستجابة:{" "}
                <strong className="font-latin text-navy-900 tabular-nums">
                  {report.latencyMs} ms
                </strong>
              </span>
            )}

            {report.carsCount !== null && (
              <span>
                السيارات في القاعدة:{" "}
                <strong className="font-latin text-navy-900 tabular-nums">
                  {report.carsCount}
                </strong>
              </span>
            )}

            {adminEmail && (
              <span className="inline-flex items-center gap-1 text-emerald-700 font-semibold">
                <ShieldCheck className="w-3.5 h-3.5" aria-hidden="true" />
                <span>جلسة مصادقة:</span>
                <span className="font-latin">{adminEmail}</span>
              </span>
            )}

            {report.checkedAt && (
              <span className="font-latin text-[11px] text-[#44474E]/80">
                آخر فحص: {report.checkedAt}
              </span>
            )}
          </div>

          {report.errorMessage && (
            <p className="text-xs font-semibold text-rose-700 pt-0.5">
              {report.errorMessage}
            </p>
          )}
        </div>
      </div>

      {/* Left: Action Button */}
      <div className="flex items-center gap-2 shrink-0">
        {isConnected && (
          <span className="hidden sm:inline-flex items-center gap-1 text-xs font-bold text-emerald-700">
            <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
            <span>مزامنة فورية مفعلة</span>
          </span>
        )}

        <button
          type="button"
          onClick={() => void handleRecheckAndSync()}
          disabled={isRefreshing}
          className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-navy-900 text-white border border-gold-500/60 hover:bg-navy-800 font-bold text-xs transition-colors disabled:opacity-60 cursor-pointer"
        >
          <RefreshCw
            className={`w-3.5 h-3.5 text-gold-400 ${
              isRefreshing ? "animate-spin" : ""
            }`}
            aria-hidden="true"
          />
          <span>
            {isRefreshing ? "جاري الفحص..." : "فحص ومزامنة الاتصال"}
          </span>
        </button>
      </div>
    </section>
  );
}
