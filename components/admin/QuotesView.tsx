"use client";

import { FormEvent, useState } from "react";
import {
  Download,
  MessageCircle,
  Plus,
  Search,
  Trash2,
  X,
} from "lucide-react";
import {
  addQuoteToStore,
  deleteQuoteFromStore,
  updateQuoteInStore,
} from "@/lib/showroomStore";
import { sanitizeCsvCell } from "@/lib/security";
import { buildWhatsAppUrl } from "@/lib/whatsapp";
import type { AdminCar, QuoteRequest, QuoteStatus } from "@/types/admin";

interface QuotesViewProps {
  quotes: QuoteRequest[];
  cars: AdminCar[];
  whatsappNumber: string;
  onNotify: (message: string) => void;
}

const STATUS_TABS: ("الكل" | QuoteStatus)[] = [
  "الكل",
  "جديد",
  "تم التواصل",
  "تم الحجز",
  "مكتمل",
];

export function QuotesView({
  quotes,
  cars,
  whatsappNumber,
  onNotify,
}: QuotesViewProps) {
  const [statusFilter, setStatusFilter] = useState<"الكل" | QuoteStatus>("الكل");
  const [searchQuery, setSearchQuery] = useState("");
  const [isAddOpen, setIsAddOpen] = useState(false);

  const [customerName, setCustomerName] = useState("");
  const [customerPhone, setCustomerPhone] = useState("");
  const [carName, setCarName] = useState(cars[0]?.modelAr ?? "");
  const [colorAndTrim, setColorAndTrim] = useState("فل كامل");
  const [notes, setNotes] = useState("");

  const handleAddManualQuote = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    addQuoteToStore({
      id: `quote-${Date.now()}`,
      customerName: customerName.trim(),
      customerPhone: customerPhone.trim() || undefined,
      carName: carName.trim(),
      colorAndTrim: colorAndTrim.trim(),
      status: "جديد",
      source: "إضافة يدوية",
      notes: notes.trim() || undefined,
      createdAt: new Date().toISOString(),
    });
    setCustomerName("");
    setCustomerPhone("");
    setNotes("");
    setIsAddOpen(false);
    onNotify("تمت إضافة طلب العميل إلى سجل المتابعة بنجاح.");
  };

  const handleExportCsv = () => {
    const headers = [
      "العميل",
      "الهاتف",
      "السيارة",
      "اللون والفئة",
      "الحالة",
      "المصدر",
      "ملاحظات",
      "التاريخ",
    ];
    const rows = quotes.map((q) => [
      q.customerName,
      q.customerPhone ?? "",
      q.carName,
      q.colorAndTrim,
      q.status,
      q.source,
      q.notes ?? "",
      new Date(q.createdAt).toLocaleString("en-GB"),
    ]);
    const csv =
      "\uFEFF" +
      [headers, ...rows]
        .map((r) => r.map((c) => sanitizeCsvCell(c)).join(","))
        .join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "al-yaqeen-quotes.csv";
    a.click();
    URL.revokeObjectURL(url);
    onNotify("تم تصدير سجل طلبات الأسعار بصيغة CSV.");
  };

  const filteredQuotes = quotes.filter((q) => {
    const matchesStatus = statusFilter === "الكل" || q.status === statusFilter;
    const query = searchQuery.trim().toLowerCase();
    const matchesQuery =
      !query ||
      q.customerName.toLowerCase().includes(query) ||
      q.carName.toLowerCase().includes(query) ||
      q.colorAndTrim.toLowerCase().includes(query) ||
      (q.customerPhone ?? "").toLowerCase().includes(query);
    return matchesStatus && matchesQuery;
  });

  const getStatusStyle = (status: QuoteStatus) => {
    switch (status) {
      case "جديد":
        return "bg-gold-100 text-navy-900 border-gold-500/45";
      case "تم التواصل":
        return "bg-blue-50 text-blue-900 border-blue-200";
      case "تم الحجز":
        return "bg-emerald-50 text-emerald-800 border-emerald-200";
      case "مكتمل":
        return "bg-surface text-[#44474E] border-border-subtle";
    }
  };

  return (
    <div className="bg-white rounded-2xl border border-border-subtle shadow-[0_12px_36px_-10px_rgba(11,30,62,0.06)] overflow-hidden">
      {/* Header & Controls */}
      <div className="p-5 sm:p-6 border-b border-border-subtle space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div>
            <h2 className="text-lg sm:text-xl font-extrabold text-navy-900">
              طلبات عروض الأسعار الواردة ({filteredQuotes.length})
            </h2>
            <p className="text-xs sm:text-sm text-[#44474E]">
              يتم تسجيل نقرات &quot;اطلب عرض سعر&quot; من الصفحة الرئيسية تلقائياً
              هنا للمتابعة الفورية.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <div className="relative">
              <Search className="w-4 h-4 text-[#44474E] absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="بحث بالعميل أو السيارة..."
                className="w-48 sm:w-56 rounded-lg bg-surface border border-border-subtle text-sm py-2 pr-9 pl-3 focus:outline-none focus:border-gold-500"
              />
            </div>

            <button
              type="button"
              onClick={() => setIsAddOpen((p) => !p)}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-navy-900 text-white border border-gold-500/60 hover:bg-navy-800 text-xs font-bold cursor-pointer"
            >
              {isAddOpen ? <X className="w-3.5 h-3.5" /> : <Plus className="w-3.5 h-3.5 text-gold-400" />}
              <span>{isAddOpen ? "إلغاء" : "إضافة طلب يدوي"}</span>
            </button>

            <button
              type="button"
              onClick={handleExportCsv}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-surface border border-border-subtle text-xs font-bold text-navy-900 hover:border-gold-500 cursor-pointer"
            >
              <Download className="w-3.5 h-3.5 text-gold-600" />
              <span>CSV</span>
            </button>
          </div>
        </div>

        {/* Status Filter Pills */}
        <div className="flex items-center gap-2 flex-wrap">
          {STATUS_TABS.map((tab) => {
            const isActive = statusFilter === tab;
            return (
              <button
                key={tab}
                type="button"
                onClick={() => setStatusFilter(tab)}
                className={`px-3.5 py-1.5 rounded-full text-xs font-bold transition-colors cursor-pointer ${
                  isActive
                    ? "bg-navy-900 text-gold-400 border border-gold-500/70"
                    : "bg-surface text-[#44474E] border border-border-subtle hover:border-gold-500/50"
                }`}
              >
                {tab}
              </button>
            );
          })}
        </div>

        {/* Manual Quote Entry Form */}
        {isAddOpen && (
          <form
            onSubmit={handleAddManualQuote}
            className="p-4 rounded-xl bg-surface border border-gold-500/40 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 items-end"
          >
            <label className="flex flex-col gap-1">
              <span className="text-xs font-bold text-navy-900">اسم العميل *</span>
              <input
                type="text"
                required
                value={customerName}
                onChange={(e) => setCustomerName(e.target.value)}
                placeholder="مثال: حسام الدمشقي"
                className="rounded-lg bg-white border border-border-subtle text-sm py-2 px-3 focus:outline-none focus:border-gold-500"
              />
            </label>

            <label className="flex flex-col gap-1">
              <span className="text-xs font-bold text-navy-900">رقم الهاتف</span>
              <input
                type="text"
                dir="ltr"
                value={customerPhone}
                onChange={(e) => setCustomerPhone(e.target.value)}
                placeholder="+963 9XX XXX XXX"
                className="rounded-lg bg-white border border-border-subtle font-latin text-xs py-2 px-3 focus:outline-none focus:border-gold-500"
              />
            </label>

            <label className="flex flex-col gap-1">
              <span className="text-xs font-bold text-navy-900">السيارة</span>
              <select
                value={carName}
                onChange={(e) => setCarName(e.target.value)}
                className="rounded-lg bg-white border border-border-subtle text-sm py-2 px-3 focus:outline-none focus:border-gold-500"
              >
                {cars.map((car) => (
                  <option key={car.id} value={car.modelAr}>
                    {car.modelAr}
                  </option>
                ))}
              </select>
            </label>

            <label className="flex flex-col gap-1">
              <span className="text-xs font-bold text-navy-900">اللون / الفئة</span>
              <input
                type="text"
                value={colorAndTrim}
                onChange={(e) => setColorAndTrim(e.target.value)}
                className="rounded-lg bg-white border border-border-subtle text-sm py-2 px-3 focus:outline-none focus:border-gold-500"
              />
            </label>

            <button
              type="submit"
              className="h-10 px-4 rounded-lg bg-gold-500 text-navy-900 font-bold text-xs hover:bg-gold-400 transition-colors cursor-pointer"
            >
              حفظ الطلب
            </button>
          </form>
        )}
      </div>

      {/* Quotes Table */}
      <div className="overflow-x-auto">
        <table className="w-full text-right border-collapse">
          <thead className="bg-surface border-b border-border-subtle text-[#44474E] text-xs">
            <tr>
              <th className="py-3.5 px-5">العميل والمصدر</th>
              <th className="py-3.5 px-4">السيارة المطلوبة</th>
              <th className="py-3.5 px-4">اللون / الفئة</th>
              <th className="py-3.5 px-4">ملاحظات المتابعة</th>
              <th className="py-3.5 px-4">الحالة</th>
              <th className="py-3.5 px-5">متابعة</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border-subtle">
            {filteredQuotes.map((quote) => {
              const followUpPhone = quote.customerPhone || whatsappNumber;
              const waFollowUp = buildWhatsAppUrl(
                `مرحباً ${quote.customerName}، نتابع معكم بخصوص طلبكم لسيارة ${quote.carName} (${quote.colorAndTrim}) من معرض اليقين لتجارة السيارات.`,
                followUpPhone
              );

              return (
                <tr key={quote.id} className="hover:bg-surface/70 transition-colors">
                  <td className="py-4 px-5">
                    <div className="flex flex-col">
                      <span className="text-sm font-bold text-navy-900">
                        {quote.customerName}
                      </span>
                      {quote.customerPhone && (
                        <span
                          dir="ltr"
                          className="font-latin text-xs text-[#44474E] w-fit"
                        >
                          {quote.customerPhone}
                        </span>
                      )}
                      <span className="text-[11px] text-gold-600 font-semibold mt-0.5">
                        {quote.source}
                      </span>
                    </div>
                  </td>

                  <td className="py-4 px-4">
                    <span className="text-sm font-bold text-navy-900 block">
                      {quote.carName}
                    </span>
                    {quote.price && (
                      <span className="font-latin text-xs font-semibold text-gold-600 tabular-nums">
                        {quote.price.toLocaleString("en-US")}{" "}
                        <span className="font-sans">{quote.currency ?? "دولار"}</span>
                      </span>
                    )}
                  </td>

                  <td className="py-4 px-4 text-xs sm:text-sm text-[#44474E]">
                    {quote.colorAndTrim}
                  </td>

                  <td className="py-4 px-4 min-w-[200px]">
                    <input
                      type="text"
                      defaultValue={quote.notes ?? ""}
                      onBlur={(e) => {
                        if (e.target.value !== (quote.notes ?? "")) {
                          updateQuoteInStore(quote.id, {
                            notes: e.target.value,
                          });
                          onNotify("تم حفظ ملاحظة المتابعة.");
                        }
                      }}
                      placeholder="أضف ملاحظة..."
                      className="w-full rounded-lg bg-surface border border-border-subtle text-xs py-1.5 px-2.5 focus:outline-none focus:border-gold-500"
                    />
                  </td>

                  <td className="py-4 px-4">
                    <select
                      value={quote.status}
                      onChange={(e) => {
                        const next = e.target.value as QuoteStatus;
                        updateQuoteInStore(quote.id, { status: next });
                        onNotify(`تم تحديث حالة طلب ${quote.customerName} إلى "${next}".`);
                      }}
                      className={`rounded-full text-xs font-bold px-3 py-1 border cursor-pointer focus:outline-none ${getStatusStyle(
                        quote.status
                      )}`}
                    >
                      <option value="جديد">جديد</option>
                      <option value="تم التواصل">تم التواصل</option>
                      <option value="تم الحجز">تم الحجز</option>
                      <option value="مكتمل">مكتمل</option>
                    </select>
                  </td>

                  <td className="py-4 px-5">
                    <div className="flex items-center gap-1.5">
                      <a
                        href={waFollowUp}
                        target="_blank"
                        rel="noopener noreferrer"
                        onClick={() => {
                          if (quote.status === "جديد") {
                            updateQuoteInStore(quote.id, {
                              status: "تم التواصل",
                            });
                          }
                          onNotify(`تم فتح محادثة واتساب مع ${quote.customerName}.`);
                        }}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-navy-900 text-white text-xs font-bold hover:bg-navy-800 whitespace-nowrap"
                      >
                        <MessageCircle className="w-3.5 h-3.5 text-gold-400" />
                        <span>رد فوري</span>
                      </a>

                      <button
                        type="button"
                        onClick={() => {
                          deleteQuoteFromStore(quote.id);
                          onNotify("تم حذف الطلب من السجل.");
                        }}
                        aria-label="حذف الطلب"
                        className="p-2 rounded-lg hover:bg-rose-50 text-rose-600 cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </td>
                </tr>
              );
            })}

            {filteredQuotes.length === 0 && (
              <tr>
                <td
                  colSpan={6}
                  className="py-10 text-center text-sm text-[#44474E]"
                >
                  لا توجد طلبات أسعار ضمن هذا التصنيف.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
