// Sushi Platform Storefront Root Layout - Light mode white background
import { Suspense } from "react";
import type { Metadata } from "next";
import { cacheLife } from "next/cache";
import { Noto_Sans, Lora, Shippori_Mincho } from "next/font/google";
import type { StoreBrandingConfig } from "@/types/api.types";
import { ThemeProvider } from "@/components/theme-provider";
import { QueryProvider } from "@/components/providers/query-provider";
import { TrafficTracker } from "@/components/providers/traffic-tracker";
import { Header } from "@/components/layout/header";
import { Footer } from "@/components/layout/footer";
import { BottomNav } from "@/components/layout/bottom-nav";
import { MobilePageTransition } from "@/components/layout/mobile-page-transition";
import { StoreBackground } from "@/components/layout/store-background";
import { Toaster } from "@/components/ui/sonner";
import { ScrollToTopButton } from "@/components/ui/scroll-to-top";
import "./globals.css";

const notoSans = Noto_Sans({
  weight: ["400", "500", "600", "700"],
  subsets: ["latin", "vietnamese"],
  variable: "--font-noto-sans",
  display: "swap",
});

const shippori = Shippori_Mincho({
  weight: ["400", "500"],
  subsets: ["latin"],
  variable: "--font-shippori",
  display: "swap",
  preload: false,
});

const lora = Lora({
  weight: ["400", "500", "600"],
  style: ["normal", "italic"],
  subsets: ["latin", "vietnamese"],
  variable: "--font-lora",
  display: "swap",
});

const DEFAULT_SITE_NAME = "Hanbi Sushi";
const DEFAULT_SITE_TITLE = "Hanbi Sushi | Thưởng Thức Sushi Nhật Bản Chuẩn Vị";
const DEFAULT_SITE_DESCRIPTION =
  "Đặt món sushi trực tuyến mang đi (Take Away) nhanh chóng, tiện lợi và tươi ngon mỗi ngày";
const DEFAULT_FAVICON_URL = "/icon.svg";

function resolveMetadataBase(): URL {
  const storeDomain = process.env.STOREFRONT_DOMAIN?.trim();
  const raw =
    process.env.NEXT_PUBLIC_SITE_URL?.trim() ||
    process.env.SITE_URL?.trim() ||
    (storeDomain && !storeDomain.startsWith(":")
      ? `https://${storeDomain.replace(/^https?:\/\//, "")}`
      : "") ||
    "https://hanbi.vn";

  try {
    return new URL(raw.startsWith("http") ? raw : `https://${raw}`);
  } catch {
    return new URL("https://hanbi.vn");
  }
}

function resolveSafeFaviconUrl(url?: string | null): string {
  const trimmed = url?.trim();
  if (!trimmed) return DEFAULT_FAVICON_URL;
  if (
    trimmed.startsWith("/") ||
    trimmed.startsWith("https://") ||
    trimmed.startsWith("http://")
  ) {
    return trimmed;
  }
  return DEFAULT_FAVICON_URL;
}

function resolveZaloFriendlyOgImage(url?: string | null): string | undefined {
  const trimmed = url?.trim();
  if (!trimmed) return undefined;
  if (
    !trimmed.startsWith("/") &&
    !trimmed.startsWith("https://") &&
    !trimmed.startsWith("http://")
  ) {
    return undefined;
  }
  // Zalo and several social crawlers skip .webp/.svg og:image URLs.
  // Force 1200x630 JPG via Cloudinary transformation when hosted on Cloudinary.
  const uploadMarker = "/image/upload/";
  if (trimmed.includes("res.cloudinary.com") && trimmed.includes(uploadMarker)) {
    const idx = trimmed.indexOf(uploadMarker) + uploadMarker.length;
    const prefix = trimmed.slice(0, idx);
    const rest = trimmed.slice(idx);
    if (!rest.startsWith("f_jpg")) {
      return `${prefix}f_jpg,q_auto,w_1200,h_630,c_fill,g_auto/${rest}`;
    }
  }
  return trimmed;
}

async function getCachedBrandingConfig(): Promise<StoreBrandingConfig | null> {
  "use cache";
  cacheLife({ revalidate: 30 });

  const baseUrl = process.env.INTERNAL_API_URL || "http://localhost:3000";
  try {
    const res = await fetch(`${baseUrl}/api/orders/store-config`, {
      signal: AbortSignal.timeout(3000),
    });
    if (!res.ok) return null;
    const raw = (await res.json()) as {
      success?: boolean;
      data?: { brandingConfig?: StoreBrandingConfig | null } | null;
      brandingConfig?: StoreBrandingConfig | null;
    };
    const configPayload =
      raw && typeof raw === "object" && "data" in raw && raw.data
        ? raw.data
        : raw;
    return configPayload?.brandingConfig ?? null;
  } catch {
    return null;
  }
}

export async function generateMetadata(): Promise<Metadata> {
  let siteName = DEFAULT_SITE_NAME;
  let title = DEFAULT_SITE_TITLE;
  let description = DEFAULT_SITE_DESCRIPTION;
  let favicon = DEFAULT_FAVICON_URL;
  let keywords: string[] | undefined;

  const branding = await getCachedBrandingConfig();
  if (branding?.siteName?.trim()) {
    siteName = branding.siteName.trim();
  }
  if (branding?.siteTitle?.trim()) {
    title = branding.siteTitle.trim();
  }
  if (branding?.siteDescription?.trim()) {
    description = branding.siteDescription.trim();
  }
  if (branding?.keywords?.trim()) {
    keywords = branding.keywords
      .split(",")
      .map((kw) => kw.trim())
      .filter(Boolean);
  }
  favicon = resolveSafeFaviconUrl(branding?.faviconUrl);
  const ogImage = resolveZaloFriendlyOgImage(branding?.ogImageUrl);

  const siteOrigin = process.env.NEXT_PUBLIC_SITE_URL || "https://hanbi.vn";
  let metadataBase: URL | undefined;
  try {
    metadataBase = new URL(siteOrigin);
  } catch {
    metadataBase = undefined;
  }

  return {
    metadataBase: resolveMetadataBase(),
    title,
    description,
    ...(keywords && keywords.length > 0 ? { keywords } : {}),
    icons: {
      icon: favicon,
      shortcut: favicon,
      apple: favicon,
    },
    openGraph: {
      type: "website",
      locale: "vi_VN",
      siteName,
      title,
      description,
      ...(ogImage
        ? {
            images: [
              {
                url: ogImage,
                width: 1200,
                height: 630,
                alt: title,
              },
            ],
          }
        : {}),
    },
    twitter: {
      card: ogImage ? "summary_large_image" : "summary",
      title,
      description,
      ...(ogImage ? { images: [ogImage] } : {}),
    },
  };
}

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
      className={`${notoSans.variable} ${lora.variable} ${shippori.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col bg-background text-foreground font-sans washi overflow-x-clip">
        <ThemeProvider
          attribute="class"
          defaultTheme="system"
          enableSystem
          disableTransitionOnChange
        >
          <QueryProvider>
            <Suspense fallback={null}>
              <TrafficTracker />
            </Suspense>
            <Suspense fallback={null}>
              <StoreBackground />
            </Suspense>
            <Suspense
              fallback={
                <div className="h-16 sm:h-20 border-b border-border/70 bg-background/80" />
              }
            >
              <Header />
            </Suspense>
            <main className="relative z-10 flex-1 flex flex-col pb-16 md:pb-0">
              <Suspense fallback={children}><MobilePageTransition>{children}</MobilePageTransition></Suspense>
            </main>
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



