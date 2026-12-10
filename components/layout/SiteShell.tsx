"use client";

import { ReactNode } from "react";
import { usePathname } from "next/navigation";
import { FloatingWhatsApp } from "@/components/common/FloatingWhatsApp";
import { Footer } from "@/components/layout/Footer";
import { HomeIntroProvider } from "@/components/layout/HomeIntroContext";
import { Navbar } from "@/components/layout/Navbar";

export function SiteShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const isAdminRoute = pathname?.startsWith("/admin");

  if (isAdminRoute) {
    return <>{children}</>;
  }

  return (
    <HomeIntroProvider>
      <Navbar />
      <main id="top" className="flex-1">
        {children}
      </main>
      <Footer />
      <FloatingWhatsApp />
    </HomeIntroProvider>
  );
}
