"use client";

import { useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { ChevronDown, HelpCircle } from "lucide-react";
import { FadeUp, LUXURY_EASE } from "@/components/common/Motion";

const FAQ_ITEMS = [
  {
    question: "هل جميع السيارات المتوفرة جديدة كلياً وما حالة العداد عند الاستلام؟",
    answer:
      "نعم، جميع سياراتنا مستوردة حديثة وبحالة المصنع الجديدة (موديلات 2026). قد يسجل العداد مسافات بسيطة جداً (بين 10 إلى 100 كم تقريباً) ناتجة عن النقل والشحن والتخليص الجمركي والفحص، ويتم تسليم السيارة للعميل بعد فحص شامل وشفاف أمامه في صالة العرض.",
  },
  {
    question: "ما تفاصيل الصيانة وقطع الغيار والضمان في سوريا؟",
    answer:
      "تختلف شروط الضمان حسب الموديل والمصدر (يُذكر الضمان صراحةً داخل بطاقة السيارة المشمولة بالضمان)، كما تتوفر مراكز صيانة متخصصة وقطع غيار أصلية للمحركات وناقلات الحركة والهيكل بشكل مستمر في السوق السوري.",
  },
  {
    question: "هل تتوفر صيانة وفحص لسيارات الهايبرد (DM-i و HEV) والبطاريات؟",
    answer:
      "نعم، نوفر فحصاً تقنياً متخصصاً لأنظمة الهايبرد والبطاريات في سيارات BYD وهافال وجيتور، وتتمتع بطاريات الهايبرد بعمر افتراضي طويل وكفاءة ممتازة، كما نزود المشتري بكافة إرشادات الاستخدام والشحن المثالي.",
  },
  {
    question: "كيف تتم إجراءات الفراغ والنمر والتسليم الفوري؟",
    answer:
      "يتم تجهيز الأوراق الرسمية والفراغ القانوني للسيارات الجاهزة في صالتنا بحلب – مدينة الباب بسرعة قياسية خلال نفس اليوم أو أيام العمل التالية مباشرة، مع متابعة كاملة من فريقنا لإنجاز المعاملة بسلاسة وأمان.",
  },
  {
    question: "هل يمكن شحن السيارة وتسليمها إلى المحافظات السورية الأخرى؟",
    answer:
      "بالتأكيد، نوفر خدمة الشحن والتوصيل عبر ناقلات سيارات مؤمنة ومغلقة أو مفتوحة إلى كافة المحافظات (حلب، حمص، حماة، اللاذقية، طرطوس وغيرها) بعد إتمام المعاينة والفحص أو التوكيل.",
  },
  {
    question: "كيف يمكنني حجز سيارة وتثبيت اللون والفئة المطلوبة؟",
    answer:
      "يمكنك التواصل معنا مباشرة عبر زر الواتساب في أي بطاقة سيارة أو زيارة صالتنا في حلب – مدينة الباب لمعاينة السيارة على أرض الواقع وتثبيت الفئة واللون المطلوبين بعقد حجز رسمي.",
  },
] as const;

export function FaqSection() {
  const [openIndex, setOpenIndex] = useState<number | null>(0);
  const prefersReducedMotion = useReducedMotion();

  return (
    <section
      id="faq"
      aria-labelledby="faq-heading"
      className="py-16 lg:py-20 bg-surface bg-pattern"
    >
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
        <FadeUp className="text-center space-y-3">
          <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-white border border-gold-500/40 text-xs font-bold text-gold-600 shadow-xs">
            <HelpCircle className="w-4 h-4" aria-hidden="true" />
            <span>إجابات واضحة لثقة تامة</span>
          </div>
          <h2
            id="faq-heading"
            className="text-2xl sm:text-3xl lg:text-4xl font-extrabold text-navy-900"
          >
            الأسئلة الشائعة
          </h2>
          <p className="text-sm sm:text-base text-[#44474E] max-w-xl mx-auto">
            كل ما يهمك معرفته حول الشراء، الفحص، الفراغ، وصيانة السيارات الحديثة
            والهجينة في سوريا.
          </p>
        </FadeUp>

        <div className="space-y-3">
          {FAQ_ITEMS.map((item, idx) => {
            const isOpen = openIndex === idx;
            return (
              <div
                key={item.question}
                className={`rounded-2xl border transition-colors bg-white overflow-hidden ${
                  isOpen
                    ? "border-gold-500 shadow-[0_12px_34px_-12px_rgba(184,155,103,0.28)]"
                    : "border-border-subtle hover:border-gold-500/50"
                }`}
              >
                <button
                  type="button"
                  onClick={() => setOpenIndex(isOpen ? null : idx)}
                  aria-expanded={isOpen}
                  className="w-full px-5 sm:px-6 py-4 sm:py-5 flex items-center justify-between gap-4 text-right cursor-pointer"
                >
                  <span className="text-sm sm:text-base font-extrabold text-navy-900 leading-relaxed">
                    {item.question}
                  </span>
                  <ChevronDown
                    className={`w-5 h-5 text-gold-600 shrink-0 transition-transform duration-300 ${
                      isOpen ? "rotate-180" : ""
                    }`}
                    aria-hidden="true"
                  />
                </button>

                <AnimatePresence initial={false}>
                  {isOpen && (
                    <motion.div
                      initial={
                        prefersReducedMotion
                          ? undefined
                          : { height: 0, opacity: 0 }
                      }
                      animate={
                        prefersReducedMotion
                          ? undefined
                          : { height: "auto", opacity: 1 }
                      }
                      exit={
                        prefersReducedMotion
                          ? undefined
                          : { height: 0, opacity: 0 }
                      }
                      transition={{ duration: 0.28, ease: LUXURY_EASE }}
                      className="overflow-hidden"
                    >
                      <div className="px-5 sm:px-6 pb-5 pt-1 text-xs sm:text-sm text-[#44474E] leading-7 border-t border-border-subtle/70">
                        {item.answer}
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
