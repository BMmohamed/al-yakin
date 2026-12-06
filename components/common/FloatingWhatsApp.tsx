"use client";

import { motion } from "framer-motion";
import { MessageCircle } from "lucide-react";
import { logInquiryFromSite, useShowroomStore } from "@/lib/showroomStore";
import { getGeneralInquiryWhatsAppUrl } from "@/lib/whatsapp";

export function FloatingWhatsApp() {
  const { homepage } = useShowroomStore();
  const whatsappUrl = getGeneralInquiryWhatsAppUrl(homepage.whatsappNumber);

  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.85, y: 16 }}
      animate={{ opacity: 1, scale: 1, y: 0 }}
      transition={{ duration: 0.45, delay: 0.2, ease: [0.22, 1, 0.36, 1] }}
      className="fixed bottom-5 left-5 sm:bottom-6 sm:left-6 z-40"
    >
      <motion.a
        href={whatsappUrl}
        target="_blank"
        rel="noopener noreferrer"
        onClick={() =>
          logInquiryFromSite({
            carName: "استفسار فوري عائم",
            colorAndTrim: "تواصل مباشر",
            source: "الزر العائم",
          })
        }
        whileHover={{ y: -2, scale: 1.02 }}
        whileTap={{ scale: 0.97 }}
        aria-label="تواصل مباشر عبر واتساب مع معرض اليقين"
        className="group relative inline-flex items-center gap-2.5 px-4 py-3 sm:px-5 sm:py-3.5 rounded-full bg-navy-900 text-white border border-gold-500/80 hover:bg-navy-800 hover:border-gold-400 shadow-[0_16px_38px_-10px_rgba(11,30,62,0.5)] transition-colors duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold-400 focus-visible:ring-offset-2"
      >
        <span className="relative flex items-center justify-center">
          <span
            aria-hidden="true"
            className="absolute -top-0.5 -right-0.5 w-2.5 h-2.5 rounded-full bg-emerald-400 ring-2 ring-navy-900"
          />
          <MessageCircle
            className="w-5 h-5 text-gold-400 transition-transform duration-200 group-hover:scale-110"
            aria-hidden="true"
          />
        </span>
        <span className="hidden sm:inline-block text-sm font-bold tracking-tight">
          تواصل عبر واتساب
        </span>
      </motion.a>
    </motion.div>
  );
}
