import type { Metadata, Viewport } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "اسم‌فامیل آنلاین | دورهمی",
  description:
    "کلاسیک‌ترین بازی دورهمی به‌صورت اپ تحت وب: اتاق آنلاین با کد، حالت حضوری، زمان‌سنج، ۱۰ دسته و امتیازدهی هوشمند.",
  keywords: ["اسم فامیل", "بازی آنلاین", "دورهمی", "بازی فارسی", "esm famil"],
  authors: [{ name: "amirali931493" }],
  openGraph: {
    title: "اسم‌فامیل آنلاین | دورهمی",
    description: "حرف بیاید، قلم‌ها برق بزنند! بازی اسم‌فامیل آنلاین و حضوری.",
    siteName: "اسم‌فامیل آنلاین",
    type: "website",
    locale: "fa_IR",
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
  viewportFit: "cover",
  themeColor: "#0a0e1f",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="fa" dir="rtl" className="dark" suppressHydrationWarning>
      <body className="antialiased">{children}</body>
    </html>
  );
}
