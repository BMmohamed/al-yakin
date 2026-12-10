"use client";

import { BadgeCheck, ShieldCheck, SlidersHorizontal, Zap } from "lucide-react";
import {
  FadeUp,
  StaggerContainer,
  StaggerItem,
} from "@/components/common/Motion";

const PILLARS = [
  {
    index: "01",
    title: "سيارات جديدة كلياً (زيرو)",
    description:
      "جميع المركبات جديدة كلياً وبحالة المصنع مع أحدث مواصفات السلامة والرفاهية والتقنية الذكية.",
    icon: BadgeCheck,
  },
  {
    index: "02",
    title: "فحص وموثوقية كاملة",
    description:
      "فحص فني شامل لكافة الأنظمة الميكانيكية والكهربائية قبل التسليم لراحة بال تامة وثقة مستدامة.",
    icon: ShieldCheck,
  },
  {
    index: "03",
    title: "تسليم فوري",
    description:
      "إنهاء إجراءات الفراغ والأوراق والتسليم بسرعة قياسية لتستلم سيارتك الجديدة في سوريا دون انتظار.",
    icon: Zap,
  },
  {
    index: "04",
    title: "خيارات فئات وألوان حصرية",
    description:
      "توفير كافة الفئات من ستاندر حتى فل كامل بألوان خارجية وتجهيزات داخلية فاخرة ومتنوعة.",
    icon: SlidersHorizontal,
  },
] as const;

export function WhyAlYaqeen() {
  return (
    <section
      aria-labelledby="why-alyaqeen-heading"
      className="py-16 lg:py-20 bg-surface bg-pattern"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Centered Header */}
        <FadeUp className="text-center max-w-2xl mx-auto mb-12 space-y-2.5">
          <div className="inline-flex items-center gap-3">
            <span className="w-7 h-0.5 bg-gold-500 rounded-full" />
            <span className="text-sm font-bold text-gold-600">
              لماذا تختار اليقين
            </span>
            <span className="w-7 h-0.5 bg-gold-500 rounded-full" />
          </div>
          <h2
            id="why-alyaqeen-heading"
            className="text-2xl sm:text-3xl lg:text-4xl font-extrabold text-navy-900"
          >
            معايير تنفيذية ترتقي بتجربة الاقتناء
          </h2>
        </FadeUp>

        {/* 4-Card Animated Bento Grid */}
        <StaggerContainer className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 items-stretch">
          {PILLARS.map((pillar) => {
            const Icon = pillar.icon;
            return (
              <StaggerItem key={pillar.index} className="h-full">
                <article className="group h-full bg-surface-card rounded-2xl p-6 sm:p-7 border border-border-subtle shadow-[0_12px_36px_-10px_rgba(11,30,62,0.06)] hover:border-gold-500 hover:-translate-y-1 hover:shadow-[0_20px_44px_-14px_rgba(184,155,103,0.24)] transition-all duration-300 flex flex-col justify-between gap-5">
                  <div className="space-y-4">
                    <div className="flex items-center justify-between">
                      <div className="w-12 h-12 rounded-xl bg-surface border border-gold-500/40 flex items-center justify-center text-gold-600 group-hover:bg-navy-900 group-hover:text-gold-400 transition-colors duration-300">
                        <Icon className="w-6 h-6" aria-hidden="true" />
                      </div>
                      <span className="font-latin text-xs font-bold text-gold-600/75 tracking-widest">
                        {pillar.index}
                      </span>
                    </div>

                    <h3 className="text-lg font-extrabold text-navy-900 leading-snug">
                      {pillar.title}
                    </h3>

                    <p className="text-sm text-[#44474E] leading-relaxed">
                      {pillar.description}
                    </p>
                  </div>

                  <div className="h-0.5 w-10 bg-gold-500/40 group-hover:w-full group-hover:bg-gold-500 transition-all duration-500 rounded-full" />
                </article>
              </StaggerItem>
            );
          })}
        </StaggerContainer>
      </div>
    </section>
  );
}
