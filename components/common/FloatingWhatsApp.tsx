"use client";

import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import { motion } from "framer-motion";
import { logInquiryFromSite, useShowroomStore } from "@/lib/showroomStore";
import { getContextualWhatsAppInquiry } from "@/lib/whatsapp";

function WhatsAppIcon({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="currentColor"
      aria-hidden="true"
      className={className}
    >
      <path d="M20.52 3.48A11.86 11.86 0 0 0 12.06 0C5.49 0 .14 5.35.14 11.92c0 2.1.55 4.15 1.6 5.96L0 24l6.29-1.65a11.88 11.88 0 0 0 5.77 1.47h.01c6.57 0 11.92-5.35 11.92-11.92 0-3.18-1.24-6.17-3.47-8.42ZM12.07 21.8h-.01a9.87 9.87 0 0 1-5.03-1.38l-.36-.21-3.73.98 1-3.64-.24-.37a9.86 9.86 0 0 1-1.52-5.26c0-5.45 4.44-9.89 9.9-9.89 2.64 0 5.12 1.03 6.99 2.9a9.82 9.82 0 0 1 2.9 6.99c0 5.46-4.44 9.88-9.9 9.88Zm5.43-7.41c-.3-.15-1.76-.87-2.03-.97-.27-.1-.47-.15-.67.15-.2.3-.77.97-.94 1.17-.17.2-.35.22-.65.07-.3-.15-1.26-.46-2.4-1.48-.89-.79-1.49-1.77-1.66-2.07-.17-.3-.02-.46.13-.61.13-.13.3-.35.45-.52.15-.17.2-.3.3-.5.1-.2.05-.37-.02-.52-.08-.15-.67-1.61-.92-2.21-.24-.58-.49-.5-.67-.51h-.57c-.2 0-.52.08-.8.37-.27.3-1.04 1.02-1.04 2.48s1.07 2.88 1.22 3.08c.15.2 2.1 3.21 5.09 4.5.71.31 1.27.49 1.7.63.71.23 1.36.2 1.87.12.57-.08 1.76-.72 2.01-1.41.25-.7.25-1.29.17-1.41-.07-.13-.27-.2-.57-.35Z" />
    </svg>
  );
}

export function FloatingWhatsApp() {
  const pathname = usePathname();
  const { homepage, cars } = useShowroomStore();
  const inquiry = getContextualWhatsAppInquiry({
    pathname,
    cars,
    phone: homepage.whatsappNumber,
  });

  // Step aside once the footer (which has its own contact buttons) is on screen.
  const [footerInView, setFooterInView] = useState(false);
  useEffect(() => {
    const footer = document.querySelector("footer");
    if (!footer) return;
    const observer = new IntersectionObserver(([entry]) =>
      setFooterInView(entry.isIntersecting)
    );
    observer.observe(footer);
    return () => observer.disconnect();
  }, [pathname]);

  return (
    // Hidden while a car card is open (html[data-car-open], see globals.css).
    <div
      className={`floating-whatsapp fixed bottom-4 left-4 sm:bottom-6 sm:left-6 z-40 transition-[opacity,transform] duration-300 ${
        footerInView ? "opacity-0 translate-y-4 pointer-events-none" : ""
      }`}
    >
    <motion.div
      initial={{ opacity: 0, scale: 0.85, y: 16 }}
      animate={{ opacity: 1, scale: 1, y: 0 }}
      transition={{ duration: 0.45, delay: 0.2, ease: [0.22, 1, 0.36, 1] }}
    >
      <motion.a
        href={inquiry.url}
        target="_blank"
        rel="noopener noreferrer"
        onClick={() =>
          logInquiryFromSite({
            carName: inquiry.carName,
            colorAndTrim: inquiry.colorAndTrim,
            source: "الزر العائم",
          })
        }
        whileHover={{ y: -2, scale: 1.02 }}
        whileTap={{ scale: 0.97 }}
        aria-label="تواصل مباشر عبر واتساب مع معرض اليقين"
        className="group relative inline-flex items-center gap-2.5 p-3 sm:px-5 sm:py-3.5 rounded-full bg-[#15803D] text-white border border-[#25D366]/75 hover:bg-[#166534] hover:border-[#4ADE80] shadow-[0_16px_38px_-10px_rgba(21,128,61,0.55)] transition-colors duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#25D366] focus-visible:ring-offset-2"
      >
        <span className="relative flex items-center justify-center w-7 h-7 sm:w-6 sm:h-6 rounded-full bg-[#25D366] text-white shrink-0">
          <WhatsAppIcon className="w-4 h-4 sm:w-3.5 sm:h-3.5 transition-transform duration-200 group-hover:scale-110" />
        </span>
        <span className="hidden sm:inline-block text-sm font-bold tracking-tight whitespace-nowrap">
          تواصل عبر واتساب
        </span>
      </motion.a>
    </motion.div>
    </div>
  );
}
