// Sushi Platform Storefront Root Layout - Light mode white background
import { Suspense } from "react";
import type { Metadata } from "next";
import { Plus_Jakarta_Sans, Spectral } from "next/font/google";
import { ThemeProvider } from "@/components/theme-provider";
import { QueryProvider } from "@/components/providers/query-provider";
import { Header } from "@/components/layout/header";
import { Footer } from "@/components/layout/footer";
import { BottomNav } from "@/components/layout/bottom-nav";
import { StoreBackground } from "@/components/layout/store-background";
import { Toaster } from "@/components/ui/sonner";
import { ScrollToTopButton } from "@/components/ui/scroll-to-top";
import "./globals.css";

const plusJakartaSans = Plus_Jakarta_Sans({
  weight: ["400", "500", "600", "700", "800"],
  subsets: ["latin", "vietnamese"],
  variable: "--font-jakarta",
  display: "swap",
});

const spectral = Spectral({
  weight: ["500", "600", "700", "800"],
  style: ["normal", "italic"],
  subsets: ["latin", "vietnamese"],
  variable: "--font-spectral",
  display: "swap",
});

export const metadata: Metadata = {
  title: "Hanbi Sushi | Thưởng Thức Sushi Nhật Bản Chuẩn Vị",
  description: "Đặt món sushi trực tuyến mang đi (Take Away) nhanh chóng, tiện lợi và tươi ngon mỗi ngày",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="vi"
      data-scroll-behavior="smooth"
      suppressHydrationWarning
      className={`${plusJakartaSans.variable} ${spectral.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col bg-background text-foreground font-sans overflow-x-clip">
        <ThemeProvider
          attribute="class"
          defaultTheme="system"
          enableSystem
          disableTransitionOnChange
        >
          <QueryProvider>
            <Suspense fallback={null}>
              <StoreBackground />
            </Suspense>
            <Suspense fallback={<div className="h-16 sm:h-20 border-b border-border/70 bg-background/80" />}>
              <Header />
            </Suspense>
            <main className="relative z-10 flex-1 flex flex-col pb-16 md:pb-0">{children}</main>
            <Suspense fallback={null}>
              <Footer />
            </Suspense>
            <Suspense fallback={null}>
              <BottomNav />
            </Suspense>
            <Suspense fallback={null}>
              <ScrollToTopButton />
            </Suspense>
            <Toaster richColors position="top-right" />
          </QueryProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
