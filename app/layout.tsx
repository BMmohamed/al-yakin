import type { Metadata } from "next";
import { Cairo, Montserrat } from "next/font/google";
import { FloatingWhatsApp } from "@/components/common/FloatingWhatsApp";
import { Footer } from "@/components/layout/Footer";
import { Navbar } from "@/components/layout/Navbar";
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
  title: "اليقين لتجارة السيارات | AL-YAQEEN CAR TRADING",
  description:
    "معرض اليقين لتجارة السيارات في سوريا — وجهتك الموثوقة لاقتناء أحدث السيارات الصينية والهجينة الجديدة كلياً (أصفار 0 كم) بضمان معتمد وتسليم فوري.",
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
      <body className="min-h-screen flex flex-col bg-surface text-navy-900 font-sans antialiased selection:bg-gold-500/20 selection:text-navy-900">
        <Navbar />
        <main id="top" className="flex-1">
          {children}
        </main>
        <Footer />
        <FloatingWhatsApp />
      </body>
    </html>
  );
}
