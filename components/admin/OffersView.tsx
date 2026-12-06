"use client";

import { FormEvent, useState } from "react";
import { Edit3, Plus, Power, Save, Trash2, X } from "lucide-react";
import {
  addOfferToStore,
  cycleOfferStatusInStore,
  deleteOfferFromStore,
  updateOfferInStore,
} from "@/lib/showroomStore";
import type { OfferStatus, ShowroomOffer } from "@/types/admin";

interface OffersViewProps {
  offers: ShowroomOffer[];
  onNotify: (message: string) => void;
}

const EMPTY_OFFER: Omit<ShowroomOffer, "id"> = {
  title: "",
  description: "",
  badgeLabel: "2026",
  status: "نشط",
  targetNote: "مفعل على جميع السيارات",
};

export function OffersView({ offers, onNotify }: OffersViewProps) {
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingOfferId, setEditingOfferId] = useState<string | null>(null);
  const [form, setForm] = useState(EMPTY_OFFER);

  const openNewOffer = () => {
    setEditingOfferId(null);
    setForm(EMPTY_OFFER);
    setIsFormOpen(true);
  };

  const openEditOffer = (offer: ShowroomOffer) => {
    setEditingOfferId(offer.id);
    setForm({
      title: offer.title,
      description: offer.description,
      badgeLabel: offer.badgeLabel,
      status: offer.status,
      targetNote: offer.targetNote,
    });
    setIsFormOpen(true);
  };

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (editingOfferId) {
      updateOfferInStore(editingOfferId, form);
      onNotify(`تم تحديث عرض "${form.title}" بنجاح.`);
    } else {
      addOfferToStore({
        id: `offer-${Date.now()}`,
        ...form,
      });
      onNotify(`تمت إضافة عرض "${form.title}" ونشره.`);
    }
    setIsFormOpen(false);
    setEditingOfferId(null);
    setForm(EMPTY_OFFER);
  };

  const getStatusBadgeClasses = (status: OfferStatus) => {
    if (status === "نشط") {
      return "bg-gold-100 text-navy-900 border-gold-500/45";
    }
    if (status === "مجدول") {
      return "bg-surface text-[#44474E] border-border-subtle";
    }
    return "bg-rose-50 text-rose-700 border-rose-200";
  };

  return (
    <div className="flex flex-col gap-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-lg sm:text-xl font-extrabold text-navy-900">
            العروض الترويجية والشارات
          </h2>
          <p className="text-xs sm:text-sm text-[#44474E]">
            العروض ذات الحالة &quot;نشط&quot; تظهر تلقائياً في شريط العروض
            بالصفحة الرئيسية.
          </p>
        </div>

        <button
          type="button"
          onClick={() => (isFormOpen ? setIsFormOpen(false) : openNewOffer())}
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-navy-900 text-white border border-gold-500 hover:bg-navy-800 text-sm font-bold transition-colors cursor-pointer w-fit"
        >
          {isFormOpen ? (
            <>
              <X className="w-4 h-4 text-gold-400" />
              <span>إغلاق النموذج</span>
            </>
          ) : (
            <>
              <Plus className="w-4 h-4 text-gold-400" />
              <span>إضافة عرض</span>
            </>
          )}
        </button>
      </div>

      {/* Add / Edit Offer Panel */}
      {isFormOpen && (
        <form
          onSubmit={handleSubmit}
          className="bg-white rounded-2xl p-6 border border-gold-500/45 shadow-sm grid grid-cols-1 md:grid-cols-2 gap-4"
        >
          <label className="flex flex-col gap-1.5">
            <span className="text-xs font-bold text-navy-900">عنوان العرض *</span>
            <input
              type="text"
              required
              value={form.title}
              onChange={(e) => setForm((p) => ({ ...p, title: e.target.value }))}
              placeholder="مثال: صيانة مجانية لأول 20,000 كم"
              className="w-full rounded-lg bg-surface border border-border-subtle text-sm py-2.5 px-3 focus:outline-none focus:border-gold-500"
            />
          </label>

          <div className="grid grid-cols-2 gap-3">
            <label className="flex flex-col gap-1.5">
              <span className="text-xs font-bold text-navy-900">شارة العرض</span>
              <input
                type="text"
                dir="ltr"
                value={form.badgeLabel}
                onChange={(e) =>
                  setForm((p) => ({ ...p, badgeLabel: e.target.value }))
                }
                placeholder="VIP"
                className="w-full rounded-lg bg-surface border border-border-subtle font-latin text-sm py-2.5 px-3 focus:outline-none focus:border-gold-500"
              />
            </label>

            <label className="flex flex-col gap-1.5">
              <span className="text-xs font-bold text-navy-900">الحالة</span>
              <select
                value={form.status}
                onChange={(e) =>
                  setForm((p) => ({
                    ...p,
                    status: e.target.value as OfferStatus,
                  }))
                }
                className="w-full rounded-lg bg-surface border border-border-subtle text-sm py-2.5 px-3 focus:outline-none focus:border-gold-500"
              >
                <option value="نشط">نشط</option>
                <option value="مجدول">مجدول</option>
                <option value="متوقف">متوقف</option>
              </select>
            </label>
          </div>

          <label className="flex flex-col gap-1.5 md:col-span-2">
            <span className="text-xs font-bold text-navy-900">
              تفاصيل العرض *
            </span>
            <textarea
              rows={2}
              required
              value={form.description}
              onChange={(e) =>
                setForm((p) => ({ ...p, description: e.target.value }))
              }
              className="w-full rounded-lg bg-surface border border-border-subtle text-sm py-2.5 px-3 focus:outline-none focus:border-gold-500"
            />
          </label>

          <label className="flex flex-col gap-1.5">
            <span className="text-xs font-bold text-navy-900">
              نطاق التفعيل (ملاحظة قصيرة)
            </span>
            <input
              type="text"
              value={form.targetNote}
              onChange={(e) =>
                setForm((p) => ({ ...p, targetNote: e.target.value }))
              }
              className="w-full rounded-lg bg-surface border border-border-subtle text-sm py-2.5 px-3 focus:outline-none focus:border-gold-500"
            />
          </label>

          <div className="flex items-end justify-end gap-2">
            <button
              type="submit"
              className="inline-flex items-center gap-2 px-6 py-2.5 rounded-xl bg-gold-500 text-navy-900 hover:bg-gold-400 text-sm font-bold transition-colors cursor-pointer"
            >
              <Save className="w-4 h-4" />
              <span>{editingOfferId ? "حفظ التعديلات" : "نشر العرض"}</span>
            </button>
          </div>
        </form>
      )}

      {/* Offers Cards Grid */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {offers.map((offer) => (
          <article
            key={offer.id}
            className="bg-white rounded-2xl p-6 border border-border-subtle shadow-[0_12px_36px_-10px_rgba(11,30,62,0.06)] flex flex-col justify-between gap-5 hover:border-gold-500 transition-colors"
          >
            <div className="space-y-3">
              <div className="flex items-center justify-between gap-2">
                <span
                  className={`px-3 py-1 rounded-full text-xs font-bold border ${getStatusBadgeClasses(
                    offer.status
                  )}`}
                >
                  {offer.status}
                </span>
                <span className="font-latin text-xs font-bold text-[#44474E] uppercase">
                  {offer.badgeLabel}
                </span>
              </div>

              <h3 className="text-lg font-extrabold text-navy-900 leading-snug">
                {offer.title}
              </h3>

              <p className="text-sm text-[#44474E] leading-relaxed">
                {offer.description}
              </p>
            </div>

            <div className="pt-4 border-t border-border-subtle flex items-center justify-between gap-2">
              <span className="text-xs font-bold text-gold-600">
                {offer.targetNote}
              </span>

              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => {
                    const nextStatus = cycleOfferStatusInStore(offer.id);
                    onNotify(
                      `تم تغيير حالة "${offer.title}" إلى "${nextStatus}".`
                    );
                  }}
                  title="تبديل الحالة (نشط / مجدول / متوقف)"
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-surface text-xs font-bold text-navy-900 border border-border-subtle hover:border-gold-500 cursor-pointer"
                >
                  <Power className="w-3.5 h-3.5 text-gold-600" />
                  <span>تبديل</span>
                </button>

                <button
                  type="button"
                  onClick={() => openEditOffer(offer)}
                  aria-label="تعديل العرض"
                  className="p-2 rounded-lg hover:bg-surface text-navy-900 cursor-pointer"
                >
                  <Edit3 className="w-4 h-4" />
                </button>

                <button
                  type="button"
                  onClick={() => {
                    deleteOfferFromStore(offer.id);
                    onNotify(`تم حذف عرض "${offer.title}".`);
                  }}
                  aria-label="حذف العرض"
                  className="p-2 rounded-lg hover:bg-rose-50 text-rose-600 cursor-pointer"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          </article>
        ))}
      </div>
    </div>
  );
}
