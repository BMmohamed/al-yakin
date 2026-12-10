import type { Metadata } from "next";
import { Cairo, Montserrat } from "next/font/google";
import { Analytics } from "@vercel/analytics/next";
import { SiteShell } from "@/components/layout/SiteShell";
import "./globals.css";

const cairo = Cairo({
  subsets: ["arabic", "latin"],
  weight: ["400", "500", "600", "700", "800"],
  variable: "--font-cairo",
  display: "swap",
});

const montserrat = Montserrat({
  subsets: ["latin"],
  weight: ["500", "600", "700", "800"],
  variable: "--font-montserrat",
  display: "swap",
});

export const metadata: Metadata = {
  metadataBase: new URL(
    process.env.NEXT_PUBLIC_SITE_URL || "https://al-yakin.vercel.app"
  ),
  title: "اليقين لتجارة السيارات | AL-YAQEEN CAR TRADING",
  description:
    "معرض اليقين لتجارة السيارات في سوريا — وجهتك الموثوقة لاقتناء أحدث السيارات الحديثة والهجينة (موديل 2026) بأعلى معايير الفحص والشفافية وتسليم فوري.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="ar"
      dir="rtl"
      className={`${cairo.variable} ${montserrat.variable} scroll-smooth`}
    >
      <body className="min-h-screen flex flex-col bg-surface bg-pattern text-navy-900 font-sans antialiased selection:bg-gold-500/20 selection:text-navy-900">
        <SiteShell>{children}</SiteShell>
        <Analytics />
      </body>
    </html>
  );
}
