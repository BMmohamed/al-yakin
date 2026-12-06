"use client";

import { ChangeEvent, FormEvent, useState } from "react";
import { Download, RotateCcw, Save, Settings, Upload } from "lucide-react";
import {
  importShowroomJson,
  resetShowroomToDefaults,
  updateHomepageConfigInStore,
} from "@/lib/showroomStore";
import type { HomepageConfig, ShowroomState } from "@/types/admin";

interface ShowroomSettingsViewProps {
  state: ShowroomState;
  onNotify: (message: string) => void;
}

export function ShowroomSettingsView({
  state,
  onNotify,
}: ShowroomSettingsViewProps) {
  const [contactForm, setContactForm] = useState<
    Pick<
      HomepageConfig,
      "whatsappNumber" | "phoneDisplay" | "showroomAddress" | "workingHours"
    >
  >({
    whatsappNumber: state.homepage.whatsappNumber,
    phoneDisplay: state.homepage.phoneDisplay,
    showroomAddress: state.homepage.showroomAddress,
    workingHours: state.homepage.workingHours,
  });

  const [confirmReset, setConfirmReset] = useState(false);

  const handleSaveContact = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    updateHomepageConfigInStore({
      whatsappNumber: contactForm.whatsappNumber.replace(/[^\d]/g, ""),
      phoneDisplay: contactForm.phoneDisplay.trim(),
      showroomAddress: contactForm.showroomAddress.trim(),
      workingHours: contactForm.workingHours.trim(),
    });
    onNotify("تم تحديث بيانات التواصل وموقع المعرض في جميع صفحات الموقع.");
  };

  const handleExportJson = () => {
    const json = JSON.stringify(state, null, 2);
    const blob = new Blob([json], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `al-yaqeen-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    onNotify("تم تصدير النسخة الاحتياطية الكاملة بصيغة JSON.");
  };

  const handleImportJson = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    if (file.size > 5 * 1024 * 1024) {
      onNotify("حجم ملف النسخة الاحتياطية يتجاوز الحد المسموح به (5 ميجابايت).");
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      const ok = importShowroomJson(String(reader.result));
      onNotify(
        ok
          ? "تمت استعادة بيانات المعرض من النسخة الاحتياطية بنجاح."
          : "تعذر قراءة الملف؛ يرجى التأكد من صحة ملف JSON وبنية البيانات."
      );
    };
    reader.readAsText(file);
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      {/* Showroom Contact & Location Settings */}
      <div className="lg:col-span-7 bg-white rounded-2xl p-6 sm:p-7 border border-border-subtle shadow-[0_12px_36px_-10px_rgba(11,30,62,0.06)] space-y-5">
        <div className="flex items-center justify-between pb-4 border-b border-border-subtle">
          <div>
            <h2 className="text-lg font-extrabold text-navy-900">
              إعدادات التواصل وموقع المعرض
            </h2>
            <p className="text-xs text-[#44474E]">
              يتم ربط رقم الواتساب والعنوان تلقائياً بجميع أزرار الموقع
              والتذييل.
            </p>
          </div>
          <Settings className="w-6 h-6 text-gold-600" aria-hidden="true" />
        </div>

        <form onSubmit={handleSaveContact} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <label className="flex flex-col gap-1.5">
              <span className="text-xs font-bold text-navy-900">
                رقم واتساب الرسمي (أرقام دولية بدون +)
              </span>
              <input
                type="text"
                dir="ltr"
                required
                value={contactForm.whatsappNumber}
                onChange={(e) =>
                  setContactForm((p) => ({
                    ...p,
                    whatsappNumber: e.target.value,
                  }))
                }
                placeholder="963933530781"
                className="w-full rounded-lg bg-surface border border-border-subtle font-latin text-sm py-2.5 px-3 focus:outline-none focus:border-gold-500"
              />
            </label>

            <label className="flex flex-col gap-1.5">
              <span className="text-xs font-bold text-navy-900">
                رقم الهاتف الظاهر للزوار
              </span>
              <input
                type="text"
                dir="ltr"
                required
                value={contactForm.phoneDisplay}
                onChange={(e) =>
                  setContactForm((p) => ({
                    ...p,
                    phoneDisplay: e.target.value,
                  }))
                }
                placeholder="+963 933 530 781"
                className="w-full rounded-lg bg-surface border border-border-subtle font-latin text-sm py-2.5 px-3 focus:outline-none focus:border-gold-500"
              />
            </label>
          </div>

          <label className="flex flex-col gap-1.5">
            <span className="text-xs font-bold text-navy-900">
              عنوان صالة العرض
            </span>
            <input
              type="text"
              required
              value={contactForm.showroomAddress}
              onChange={(e) =>
                setContactForm((p) => ({
                  ...p,
                  showroomAddress: e.target.value,
                }))
              }
              className="w-full rounded-lg bg-surface border border-border-subtle text-sm py-2.5 px-3 focus:outline-none focus:border-gold-500"
            />
          </label>

          <label className="flex flex-col gap-1.5">
            <span className="text-xs font-bold text-navy-900">
              ساعات العمل
            </span>
            <input
              type="text"
              required
              value={contactForm.workingHours}
              onChange={(e) =>
                setContactForm((p) => ({ ...p, workingHours: e.target.value }))
              }
              className="w-full rounded-lg bg-surface border border-border-subtle text-sm py-2.5 px-3 focus:outline-none focus:border-gold-500"
            />
          </label>

          <button
            type="submit"
            className="inline-flex items-center justify-center gap-2 px-6 py-3 rounded-xl bg-navy-900 text-white border border-gold-500 hover:bg-navy-800 text-sm font-bold transition-colors cursor-pointer"
          >
            <Save className="w-4 h-4 text-gold-400" />
            <span>حفظ إعدادات المعرض</span>
          </button>
        </form>
      </div>

      {/* Backup, Import & Reset Card */}
      <div className="lg:col-span-5 bg-navy-900 text-white rounded-2xl p-6 sm:p-7 border border-gold-500/40 space-y-5">
        <div>
          <h3 className="text-lg font-extrabold text-white">
            النسخ الاحتياطي وإدارة البيانات
          </h3>
          <p className="text-xs text-white/75 mt-1 leading-relaxed">
            احفظ نسخة احتياطية كاملة للمخزون والإعدادات والطلبات، أو أعد ضبط
            البيانات إلى الحالة الافتراضية.
          </p>
        </div>

        <div className="flex flex-col gap-3">
          <button
            type="button"
            onClick={handleExportJson}
            className="w-full inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-gold-500 text-navy-900 hover:bg-gold-400 font-bold text-sm transition-colors cursor-pointer"
          >
            <Download className="w-4 h-4" />
            <span>تصدير نسخة احتياطية (JSON)</span>
          </button>

          <label className="w-full inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-navy-800 text-white border border-gold-500/40 hover:border-gold-400 font-bold text-sm transition-colors cursor-pointer">
            <Upload className="w-4 h-4 text-gold-400" />
            <span>استعادة من ملف (JSON)</span>
            <input
              type="file"
              accept="application/json"
              onChange={handleImportJson}
              className="sr-only"
            />
          </label>

          <div className="pt-3 border-t border-gold-500/20">
            {confirmReset ? (
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    resetShowroomToDefaults();
                    setConfirmReset(false);
                    onNotify("تمت استعادة كافة البيانات الافتراضية بنجاح.");
                  }}
                  className="flex-1 py-2.5 rounded-xl bg-rose-600 text-white text-xs font-bold hover:bg-rose-700 cursor-pointer"
                >
                  تأكيد الاستعادة الكاملة
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmReset(false)}
                  className="px-4 py-2.5 rounded-xl bg-navy-800 text-white text-xs font-semibold cursor-pointer"
                >
                  إلغاء
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setConfirmReset(true)}
                className="w-full inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl border border-rose-400/40 text-rose-300 hover:bg-rose-500/15 text-xs font-bold transition-colors cursor-pointer"
              >
                <RotateCcw className="w-4 h-4" />
                <span>استعادة البيانات الافتراضية للمعرض</span>
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
