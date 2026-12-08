"use client";

import { useState } from "react";
import {
  Check,
  Pencil,
  Plus,
  RotateCcw,
  ShieldCheck,
  Trash2,
  X,
} from "lucide-react";
import type { ComparisonCellValue } from "@/types/car";

export interface MatrixFeatureRow {
  id: string;
  label: string;
  /** Always 3 slots: [ستاندر, نص فل, فل كامل] */
  values: [ComparisonCellValue, ComparisonCellValue, ComparisonCellValue];
}

export const CORE_SAFETY_AND_STANDARD_ROWS: Omit<MatrixFeatureRow, "id">[] = [
  { label: "نظام مانع انغلاق المكابح ABS + EBD", values: [true, true, true] },
  {
    label: "نظام الثبات الإلكتروني ESP ومساعد المرتفعات",
    values: [true, true, true],
  },
  { label: "وسائد هوائية متعددة للسلامة", values: [true, true, true] },
  { label: "نظام مراقبة ضغط الإطارات TPMS", values: [true, true, true] },
  { label: "مثبت سرعة وتحكم من المقود", values: [true, true, true] },
  { label: "تكييف أوتوماتيكي مع فتحات خلفية", values: [true, true, true] },
  { label: "مرايا جانبية كهربائية", values: [true, true, true] },
];

export const DEFAULT_MATRIX_ROWS: Omit<MatrixFeatureRow, "id">[] = [
  ...CORE_SAFETY_AND_STANDARD_ROWS,
  { label: "شاشة وسطية ذكية", values: [true, true, true] },
  { label: "Apple CarPlay و Android Auto", values: [true, true, true] },
  { label: "إضاءة LED كاملة", values: [true, true, true] },
  { label: "دخول وتشغيل ذكي (بصمة)", values: [true, true, true] },
  { label: "كاميرا خلفية", values: [true, true, true] },
  { label: "كاميرات محيطية 360°", values: [false, true, true] },
  {
    label: "حساسات ركن 360° (أمامية وخلفية)",
    values: ["خلفية فقط", true, true],
  },
  { label: "سقف بانورامي / فتحة سقف", values: [false, true, true] },
  { label: "مقاعد جلد فاخرة", values: [false, true, true] },
  { label: "تحكم كهربائي بالمقاعد", values: [false, true, true] },
  { label: "شاحن هاتف لاسلكي", values: [false, true, true] },
  { label: "باب صندوق خلفي كهربائي", values: [false, false, true] },
  { label: "تبريد وتدفئة المقاعد", values: [false, false, true] },
  { label: "رادار تفاعلي ونقط عمياء", values: [false, false, true] },
  { label: "شاشة عرض أمامية HUD", values: [false, false, true] },
];

const EXTRA_QUICK_CHIPS = [
  "7 مقاعد عائلية",
  "نظام صوتي فاخر",
  "إضاءة محيطية ذكية",
  "تشغيل المحرك عن بعد",
  "ركن آلي ذاتي",
  "فرامل يد إلكترونية EPB + Auto Hold",
  "جنوط ألمنيوم رياضية",
] as const;

export function createDefaultMatrixRows(): MatrixFeatureRow[] {
  return DEFAULT_MATRIX_ROWS.map((row, idx) => ({
    id: `feat-preset-${idx}`,
    label: row.label,
    values: [...row.values] as MatrixFeatureRow["values"],
  }));
}

interface CarFeaturesMatrixEditorProps {
  rows: MatrixFeatureRow[];
  onChange: (rows: MatrixFeatureRow[]) => void;
  enabledSlots: [boolean, boolean, boolean];
  slotTitles?: [string, string, string];
}

const DEFAULT_SLOT_TITLES = ["ستاندر", "نص فل", "فل كامل"] as const;

export function CarFeaturesMatrixEditor({
  rows,
  onChange,
  enabledSlots,
  slotTitles,
}: CarFeaturesMatrixEditorProps) {
  const [newFeatureName, setNewFeatureName] = useState("");
  const [editingCell, setEditingCell] = useState<{
    rowId: string;
    colIdx: 0 | 1 | 2;
  } | null>(null);
  const [customDraft, setCustomDraft] = useState("");

  const activeColumns = ([0, 1, 2] as const).filter((idx) => enabledSlots[idx]);

  const handleToggleBoolean = (rowId: string, colIdx: 0 | 1 | 2) => {
    onChange(
      rows.map((row) => {
        if (row.id !== rowId) return row;
        const nextValues = [...row.values] as MatrixFeatureRow["values"];
        const curr = nextValues[colIdx];
        nextValues[colIdx] = typeof curr === "boolean" ? !curr : true;
        return { ...row, values: nextValues };
      })
    );
  };

  const handleOpenTextEdit = (
    rowId: string,
    colIdx: 0 | 1 | 2,
    currentVal: ComparisonCellValue
  ) => {
    setEditingCell({ rowId, colIdx });
    setCustomDraft(typeof currentVal === "string" ? currentVal : "");
  };

  const handleCommitTextEdit = () => {
    if (!editingCell) return;
    const trimmed = customDraft.trim();
    onChange(
      rows.map((row) => {
        if (row.id !== editingCell.rowId) return row;
        const nextValues = [...row.values] as MatrixFeatureRow["values"];
        nextValues[editingCell.colIdx] = trimmed ? trimmed : true;
        return { ...row, values: nextValues };
      })
    );
    setEditingCell(null);
    setCustomDraft("");
  };

  const handleRenameRow = (rowId: string, label: string) => {
    onChange(rows.map((r) => (r.id === rowId ? { ...r, label } : r)));
  };

  const handleDeleteRow = (rowId: string) => {
    onChange(rows.filter((r) => r.id !== rowId));
  };

  const handleAddFeature = (labelToAdd: string) => {
    const clean = labelToAdd.trim();
    if (!clean) return;
    if (rows.some((r) => r.label.trim() === clean)) return;

    onChange([
      ...rows,
      {
        id: `feat-custom-${rows.length + 1}-${clean}`,
        label: clean,
        values: [false, true, true],
      },
    ]);
    setNewFeatureName("");
  };

  const handleResetPresets = () => {
    onChange(createDefaultMatrixRows());
  };

  const handlePrependCoreSafety = () => {
    const existingLabels = new Set(rows.map((r) => r.label.trim()));
    const missing = CORE_SAFETY_AND_STANDARD_ROWS.filter(
      (item) => !existingLabels.has(item.label.trim())
    ).map((item, idx) => ({
      id: `feat-safety-${Date.now()}-${idx}`,
      label: item.label,
      values: [...item.values] as MatrixFeatureRow["values"],
    }));

    if (missing.length > 0) {
      onChange([...missing, ...rows]);
    }
  };

  return (
    <div className="rounded-xl bg-white border border-border-subtle p-4 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h4 className="text-sm font-extrabold text-navy-900">
            جدول المميزات والمقارنة السريع (اضغط ✓ / ✕ أو عدّل أي نص)
          </h4>
          <p className="text-[11px] text-[#44474E]">
            كل ما تحدده هنا يبني تلقائياً جدول المقارنة بين الفئات في الموقع
            وقائمة تجهيزات كل فئة.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handlePrependCoreSafety}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-gold-100/70 border border-gold-500/45 text-[11px] font-bold text-navy-900 hover:bg-gold-100 transition-colors cursor-pointer"
          >
            <ShieldCheck className="w-3.5 h-3.5 text-gold-600" />
            <span>إضافة ميزات الأمان في المقدمة</span>
          </button>

          <button
            type="button"
            onClick={handleResetPresets}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-surface border border-border-subtle text-[11px] font-bold text-navy-900 hover:border-gold-500 transition-colors cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5 text-gold-600" />
            <span>استعادة المميزات الشائعة</span>
          </button>
        </div>
      </div>

      {/* Quick Add Chips */}
      <div className="flex flex-wrap items-center gap-1.5">
        <span className="text-[11px] font-bold text-[#44474E] ml-1">
          إضافة سريعة:
        </span>
        {EXTRA_QUICK_CHIPS.map((chip) => {
          const alreadyAdded = rows.some((r) => r.label.trim() === chip);
          return (
            <button
              key={chip}
              type="button"
              disabled={alreadyAdded}
              onClick={() => handleAddFeature(chip)}
              className={`px-2.5 py-1 rounded-full text-[11px] font-semibold border transition-colors ${
                alreadyAdded
                  ? "bg-surface/60 text-[#44474E]/50 border-border-subtle/50 cursor-default"
                  : "bg-surface text-navy-900 border-border-subtle hover:border-gold-500 hover:bg-gold-100/40 cursor-pointer"
              }`}
            >
              + {chip}
            </button>
          );
        })}
      </div>

      {/* Interactive Matrix Table */}
      <div className="overflow-x-auto rounded-xl border border-border-subtle">
        <table className="w-full min-w-[540px] text-right border-collapse">
          <thead className="bg-navy-900 text-white text-xs">
            <tr>
              <th className="py-2.5 px-3 font-bold text-gold-400">
                الميزة / التجهيز (قابل للتعديل)
              </th>
              {activeColumns.map((colIdx) => (
                <th
                  key={colIdx}
                  className="py-2.5 px-3 text-center font-bold w-32 sm:w-40"
                >
                  {slotTitles?.[colIdx]?.trim() || DEFAULT_SLOT_TITLES[colIdx]}
                </th>
              ))}
              <th className="py-2.5 px-2 text-center font-bold w-12">حذف</th>
            </tr>
          </thead>

          <tbody className="divide-y divide-border-subtle text-xs">
            {rows.map((row, rIdx) => {
              const activeVals = activeColumns.map((c) => row.values[c]);
              const hasDiff =
                activeVals.length > 1 &&
                !activeVals.every((v) => v === activeVals[0]);

              return (
                <tr
                  key={row.id}
                  className={rIdx % 2 === 0 ? "bg-white" : "bg-surface/60"}
                >
                  <td className="py-2 px-3">
                    <div className="flex items-center gap-2">
                      <input
                        type="text"
                        value={row.label}
                        onChange={(e) =>
                          handleRenameRow(row.id, e.target.value)
                        }
                        aria-label="اسم الميزة"
                        className="w-full rounded-md bg-transparent hover:bg-surface focus:bg-white border border-transparent focus:border-gold-500 px-2 py-1 font-bold text-navy-900 text-xs focus:outline-none"
                      />
                      {hasDiff && (
                        <span className="px-1.5 py-0.5 rounded bg-gold-100 text-gold-600 text-[10px] font-extrabold shrink-0">
                          فرق
                        </span>
                      )}
                    </div>
                  </td>

                  {activeColumns.map((colIdx) => {
                    const val = row.values[colIdx];
                    const isEditingThis =
                      editingCell?.rowId === row.id &&
                      editingCell?.colIdx === colIdx;

                    return (
                      <td key={colIdx} className="py-2 px-2 text-center">
                        {isEditingThis ? (
                          <div className="flex items-center gap-1">
                            <input
                              type="text"
                              autoFocus
                              value={customDraft}
                              onChange={(e) => setCustomDraft(e.target.value)}
                              onKeyDown={(e) => {
                                if (e.key === "Enter") {
                                  e.preventDefault();
                                  handleCommitTextEdit();
                                } else if (e.key === "Escape") {
                                  setEditingCell(null);
                                }
                              }}
                              placeholder="مثلاً: 15.6 بوصة"
                              className="w-full min-w-[85px] rounded border border-gold-500 bg-white px-2 py-1 text-[11px] font-semibold text-navy-900 focus:outline-none"
                            />
                            <button
                              type="button"
                              onClick={handleCommitTextEdit}
                              title="حفظ النص"
                              className="p-1 rounded bg-navy-900 text-gold-400 cursor-pointer shrink-0"
                            >
                              <Check className="w-3 h-3" />
                            </button>
                          </div>
                        ) : (
                          <div className="inline-flex items-center justify-center gap-1.5">
                            {typeof val === "string" ? (
                              <button
                                type="button"
                                onClick={() =>
                                  handleOpenTextEdit(row.id, colIdx, val)
                                }
                                title="اضغط لتعديل النص"
                                className="px-2 py-1 rounded-md bg-gold-100 text-navy-900 border border-gold-500/40 font-bold text-[11px] hover:border-gold-500 cursor-pointer max-w-[125px] truncate"
                              >
                                {val}
                              </button>
                            ) : (
                              <button
                                type="button"
                                onClick={() =>
                                  handleToggleBoolean(row.id, colIdx)
                                }
                                title={
                                  val
                                    ? "متوفر — اضغط للتحويل إلى غير متوفر"
                                    : "غير متوفر — اضغط للتحويل إلى متوفر"
                                }
                                className={`inline-flex items-center justify-center w-7 h-7 rounded-full border transition-colors cursor-pointer ${
                                  val
                                    ? "bg-emerald-50 border-emerald-300 text-emerald-600 hover:bg-emerald-100"
                                    : "bg-surface border-border-subtle text-rose-500 hover:bg-rose-50"
                                }`}
                              >
                                {val ? (
                                  <Check className="w-4 h-4 stroke-[2.5]" />
                                ) : (
                                  <X className="w-3.5 h-3.5 stroke-[2.2]" />
                                )}
                              </button>
                            )}

                            <button
                              type="button"
                              onClick={() =>
                                handleOpenTextEdit(row.id, colIdx, val)
                              }
                              title="كتابة نص مخصص لهذه الفئة"
                              aria-label="تعديل كنص"
                              className="p-1 rounded text-[#44474E]/60 hover:text-navy-900 hover:bg-surface cursor-pointer"
                            >
                              <Pencil className="w-3 h-3" />
                            </button>

                            {typeof val === "string" && (
                              <button
                                type="button"
                                onClick={() =>
                                  handleToggleBoolean(row.id, colIdx)
                                }
                                title="إرجاع إلى صح / خطأ"
                                className="p-1 rounded text-[#44474E]/60 hover:text-emerald-700 hover:bg-surface cursor-pointer"
                              >
                                <Check className="w-3 h-3" />
                              </button>
                            )}
                          </div>
                        )}
                      </td>
                    );
                  })}

                  <td className="py-2 px-2 text-center">
                    <button
                      type="button"
                      onClick={() => handleDeleteRow(row.id)}
                      title="حذف الميزة"
                      aria-label={`حذف ${row.label}`}
                      className="p-1.5 rounded-lg text-rose-500 hover:bg-rose-50 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* Add Custom Feature Row */}
      <div className="flex flex-col sm:flex-row gap-2">
        <input
          type="text"
          value={newFeatureName}
          onChange={(e) => setNewFeatureName(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              e.preventDefault();
              handleAddFeature(newFeatureName);
            }
          }}
          placeholder="أضف ميزة أخرى غير موجودة في القائمة (مثلاً: ثلاجة في الكونسول الوسطي)..."
          className="flex-1 rounded-lg bg-surface border border-border-subtle text-navy-900 text-xs py-2.5 px-3 focus:outline-none focus:border-gold-500"
        />
        <button
          type="button"
          onClick={() => handleAddFeature(newFeatureName)}
          className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-lg bg-navy-900 text-gold-400 hover:bg-navy-800 text-xs font-bold transition-colors cursor-pointer shrink-0"
        >
          <Plus className="w-4 h-4" />
          <span>إضافة الميزة للجدول</span>
        </button>
      </div>
    </div>
  );
}
