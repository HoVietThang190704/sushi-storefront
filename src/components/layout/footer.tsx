"use client";

import * as React from "react";
import Link from "next/link";
import Image from "next/image";
import { Phone, MapPin, Clock, ArrowUpRight } from "lucide-react";
import { usePathname, useSearchParams } from "next/navigation";
import { cn } from "@/lib/utils";
import { useAuth } from "@/hooks/use-auth";
import { useMobilePagerStore } from "@/lib/mobile-tabs";
import { useStoreConfig } from "@/hooks/use-store-config";
import { getJapanesePatternDataUri } from "@/lib/japanese-patterns";
import { FooterSocialLinks } from "./footer-social-links";

const DEFAULT_FOOTER_CONFIG = {
  patternPreset: "seigaiha",
  customBgImageUrl: "",
  bgColor: "#14110f",
  overlayOpacity: 84,
  patternOpacity: 14,
  brandDescription:
    "Hệ thống sushi tươi ngon chuẩn vị Nhật Bản. Đặt trực tuyến, đóng hộp giữ lạnh chuyên dụng và giao hàng tận nơi nhanh chóng tại TP.HCM.",
  openingDays: "Thứ Hai - Chủ Nhật",
  openingHours: "10:00 - 22:00 hàng ngày",
  closingNote: "(Nhận đơn giao hàng đến 21:30)",
  addressNote: "Giao hàng tận nơi tại các chi nhánh khu vực TP. Hồ Chí Minh",
  copyrightText: "© 2026 HANBI SUSHI Platform. All rights reserved.",
  facebookUrl: "",
  zaloUrl: "",
  tiktokUrl: "",
  instagramUrl: "",
  youtubeUrl: "",
  businessName: "",
  taxCode: "",
  businessAddress: "",
  foodSafetyCert: "",
  legalEmail: "",
};

export function Footer({ forceVisibleInPager = false }: { forceVisibleInPager?: boolean } = {}) {
  const routerPathname = usePathname();
  const searchParams = useSearchParams();
  const instantPath = useMobilePagerStore((s) => s.instantPath);
  const pagerActive = useMobilePagerStore((s) => s.pagerActive);
  const pathname = instantPath ?? routerPathname;
  const authModeParam =
    !instantPath || instantPath === routerPathname
      ? searchParams.get("mode")
      : null;
  const { isAuthenticated } = useAuth();
  const { contactPhone, contactPhoneTel, footerConfig: remoteFooter } =
    useStoreConfig();

  const isMounted = React.useSyncExternalStore(
    () => () => {},
    () => true,
    () => false
  );

  const isAuthScreen =
    !isAuthenticated &&
    (pathname === "/login" ||
      pathname === "/register" ||
      ((pathname === "/account" || pathname?.startsWith("/account/")) &&
        Boolean(authModeParam)));

  const isMinimalMobile =
    pathname === "/cart" ||
    pathname === "/checkout" ||
    pathname === "/order-success" ||
    pathname === "/menu" ||
    pathname?.startsWith("/menu/") ||
    pathname === "/track-order" ||
    pathname === "/account" ||
    pathname?.startsWith("/account/");

  const activeFooter = React.useMemo(() => {
    if (!isMounted || !remoteFooter) {
      return DEFAULT_FOOTER_CONFIG;
    }
    return {
      patternPreset:
        remoteFooter.patternPreset?.trim() || DEFAULT_FOOTER_CONFIG.patternPreset,
      customBgImageUrl: remoteFooter.customBgImageUrl?.trim() || "",
      bgColor: remoteFooter.bgColor?.trim() || DEFAULT_FOOTER_CONFIG.bgColor,
      overlayOpacity:
        typeof remoteFooter.overlayOpacity === "number"
          ? remoteFooter.overlayOpacity
          : DEFAULT_FOOTER_CONFIG.overlayOpacity,
      patternOpacity:
        typeof remoteFooter.patternOpacity === "number"
          ? remoteFooter.patternOpacity
          : DEFAULT_FOOTER_CONFIG.patternOpacity,
      brandDescription:
        remoteFooter.brandDescription?.trim() ||
        DEFAULT_FOOTER_CONFIG.brandDescription,
      openingDays:
        remoteFooter.openingDays?.trim() || DEFAULT_FOOTER_CONFIG.openingDays,
      openingHours:
        remoteFooter.openingHours?.trim() || DEFAULT_FOOTER_CONFIG.openingHours,
      closingNote:
        remoteFooter.closingNote?.trim() || DEFAULT_FOOTER_CONFIG.closingNote,
      addressNote:
        remoteFooter.addressNote?.trim() || DEFAULT_FOOTER_CONFIG.addressNote,
      copyrightText:
        remoteFooter.copyrightText?.trim() ||
        DEFAULT_FOOTER_CONFIG.copyrightText,
      facebookUrl: remoteFooter.facebookUrl?.trim() || "",
      zaloUrl: remoteFooter.zaloUrl?.trim() || "",
      tiktokUrl: remoteFooter.tiktokUrl?.trim() || "",
      instagramUrl: remoteFooter.instagramUrl?.trim() || "",
      youtubeUrl: remoteFooter.youtubeUrl?.trim() || "",
      businessName: remoteFooter.businessName?.trim() || "",
      taxCode: remoteFooter.taxCode?.trim() || "",
      businessAddress: remoteFooter.businessAddress?.trim() || "",
      foodSafetyCert: remoteFooter.foodSafetyCert?.trim() || "",
      legalEmail: remoteFooter.legalEmail?.trim() || "",
    };
  }, [isMounted, remoteFooter]);

  const patternStyle = React.useMemo(() => {
    if (
      activeFooter.patternPreset === "none" ||
      activeFooter.patternPreset === "custom"
    ) {
      return {};
    }
    const strokeAlpha = (activeFooter.patternOpacity ?? 14) / 100;
    return getJapanesePatternDataUri(
      activeFooter.patternPreset,
      strokeAlpha,
      "#d4a853"
    );
  }, [activeFooter.patternPreset, activeFooter.patternOpacity]);

  const hasCustomImage =
    activeFooter.patternPreset === "custom" &&
    Boolean(activeFooter.customBgImageUrl);

  if (isAuthScreen || (pagerActive && !forceVisibleInPager)) {
    return null;
  }

  return (
    <footer
      id="footer-contact"
      suppressHydrationWarning
      style={{
        backgroundColor: activeFooter.bgColor,
        ...(patternStyle.backgroundImage
          ? {
              backgroundImage: patternStyle.backgroundImage,
              backgroundSize: patternStyle.backgroundSize,
            }
          : {}),
      }}
      className={cn(
        "relative z-10 overflow-hidden border-t-2 border-amber-500/30 text-stone-200 scroll-mt-20 transition-colors duration-300",
        forceVisibleInPager && "pb-[calc(4.5rem+env(safe-area-inset-bottom,0px))]",
        isMounted && isMinimalMobile && "hidden sm:block"
      )}
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-1 h-px bg-amber-400/15"
      />

      {hasCustomImage && (
        <>
          <div
            className="pointer-events-none absolute inset-0 bg-cover bg-center bg-no-repeat"
            style={{
              backgroundImage: `url("${activeFooter.customBgImageUrl}")`,
            }}
          />
          <div
            className="pointer-events-none absolute inset-0"
            style={{
              backgroundColor: activeFooter.bgColor,
              opacity: (activeFooter.overlayOpacity ?? 84) / 100,
            }}
          />
        </>
      )}

      <div
        className="pointer-events-none absolute inset-0 bg-gradient-to-b from-white/[0.02] via-transparent to-black/35"
        aria-hidden="true"
      />

      <div className="relative z-10 mx-auto max-w-7xl px-4 py-12 sm:py-16 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-10 md:grid-cols-12 md:gap-8">
          <div className="space-y-4 md:col-span-4 md:pr-6">
            <div className="flex items-center gap-3">
              <div className="relative flex h-11.5 sm:h-12.5 items-center justify-start">
                <Image
                  src="/images/logo.svg"
                  alt="HANBI SUSHI"
                  width={461}
                  height={95}
                  unoptimized
                  className="h-full w-auto object-contain object-left brightness-110"
                />
              </div>
              <span className="hanko shrink-0" aria-hidden="true">
                味
              </span>
            </div>
            <p
              suppressHydrationWarning
              className="text-sm text-stone-300/90 leading-relaxed max-w-sm"
            >
              {activeFooter.brandDescription}
            </p>
            <p className="jp-label text-xs text-amber-300/75 pt-1">
              厳選江戸前寿司 · 心を込めて
            </p>
            <FooterSocialLinks footer={activeFooter} />
          </div>

          <div className="space-y-3.5 md:col-span-2">
            <div>
              <span className="block jp-label text-[11px] text-amber-300/80">
                ご案内
              </span>
              <h4 className="mt-0.5 font-serif text-base font-semibold tracking-wide text-stone-50">
                Khám Phá
              </h4>
            </div>
            <ul className="space-y-2.5 text-sm text-stone-300">
              <li>
                <Link
                  href="/"
                  className="inline-flex items-center gap-1 hover:text-amber-200 transition-colors"
                >
                  Trang chủ
                </Link>
              </li>
              <li>
                <Link
                  href="/menu"
                  className="inline-flex items-center gap-1 hover:text-amber-200 transition-colors"
                >
                  <span>Thực đơn món ăn</span>
                  <ArrowUpRight className="size-3.5 text-amber-300/70" />
                </Link>
              </li>
              <li>
                <Link
                  href="/cart"
                  className="inline-flex items-center gap-1 hover:text-amber-200 transition-colors"
                >
                  Giỏ hàng đặt món
                </Link>
              </li>
              <li>
                <Link
                  href="/terms"
                  className="inline-flex items-center gap-1 hover:text-amber-200 transition-colors"
                >
                  Điều kiện giao dịch
                </Link>
              </li>
              <li>
                <Link
                  href="/policies"
                  className="inline-flex items-center gap-1 hover:text-amber-200 transition-colors"
                >
                  Vận chuyển &amp; Đổi trả
                </Link>
              </li>
              <li>
                <Link
                  href="/privacy"
                  className="inline-flex items-center gap-1 hover:text-amber-200 transition-colors"
                >
                  Bảo vệ dữ liệu cá nhân
                </Link>
              </li>
              {/* Tạm ẩn liên kết Tra cứu đơn hàng:
              <li>
                <Link
                  href="/track-order"
                  className="inline-flex items-center gap-1 hover:text-amber-200 transition-colors"
                >
                  Tra cứu đơn hàng
                </Link>
              </li>
              */}
            </ul>
          </div>

          <div className="space-y-3.5 md:col-span-3">
            <div>
              <span className="block jp-label text-[11px] text-amber-300/80">
                営業時間
              </span>
              <h4 className="mt-0.5 font-serif text-base font-semibold tracking-wide text-stone-50">
                Thời Gian Phục Vụ
              </h4>
            </div>
            <div className="flex items-start gap-2.5 text-sm text-stone-300">
              <Clock className="size-4 shrink-0 text-amber-400 mt-1" />
              <div>
                <p
                  suppressHydrationWarning
                  className="font-medium text-stone-100"
                >
                  {activeFooter.openingDays}
                </p>
                <p suppressHydrationWarning className="mt-0.5 text-stone-200">
                  {activeFooter.openingHours}
                </p>
                {activeFooter.closingNote && (
                  <p
                    suppressHydrationWarning
                    className="mt-1 text-xs text-stone-400"
                  >
                    {activeFooter.closingNote}
                  </p>
                )}
              </div>
            </div>
          </div>

          <div className="space-y-3.5 md:col-span-3">
            <div>
              <span className="block jp-label text-[11px] text-amber-300/80">
                お問い合わせ
              </span>
              <h4 className="mt-0.5 font-serif text-base font-semibold tracking-wide text-stone-50">
                Hỗ Trợ Khách Hàng
              </h4>
            </div>
            <div className="space-y-3 text-sm text-stone-300">
              <a
                suppressHydrationWarning
                href={`tel:${isMounted ? contactPhoneTel : "19006868"}`}
                className="inline-flex items-center gap-2.5 rounded-sm border border-amber-400/30 bg-white/[0.04] px-3.5 py-2 text-stone-100 hover:border-primary hover:bg-primary/20 transition-colors"
              >
                <Phone className="size-4 shrink-0 text-primary" />
                <span className="font-mono font-semibold tracking-wide">
                  {isMounted ? contactPhone : "1900 6868"}
                </span>
              </a>
              <div className="flex items-start gap-2.5">
                <MapPin className="size-4 shrink-0 text-amber-400 mt-0.5" />
                <span suppressHydrationWarning className="leading-relaxed">
                  {activeFooter.addressNote}
                </span>
              </div>
            </div>
          </div>
        </div>

        {(activeFooter.businessName ||
          activeFooter.taxCode ||
          activeFooter.businessAddress ||
          activeFooter.foodSafetyCert ||
          activeFooter.legalEmail) && (
          <div className="mt-8 rounded-md border border-white/10 bg-white/[0.03] px-4 py-3 text-xs text-stone-300/90 leading-relaxed space-y-1">
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
              {activeFooter.businessName && (
                <span className="font-semibold text-stone-100">
                  {activeFooter.businessName}
                </span>
              )}
              {activeFooter.taxCode && (
                <span>MST / ĐKKD: {activeFooter.taxCode}</span>
              )}
              {activeFooter.foodSafetyCert && (
                <span>GCN ATTP: {activeFooter.foodSafetyCert}</span>
              )}
            </div>
            {(activeFooter.businessAddress || activeFooter.legalEmail) && (
              <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-stone-400">
                {activeFooter.businessAddress && (
                  <span>Trụ sở: {activeFooter.businessAddress}</span>
                )}
                {activeFooter.legalEmail && (
                  <span>Email: {activeFooter.legalEmail}</span>
                )}
              </div>
            )}
          </div>
        )}

        <div className="mt-6 border-t border-white/12 pt-6 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-stone-400">
          <p suppressHydrationWarning>{activeFooter.copyrightText}</p>
          <p className="text-stone-400/90">
            Chế biến tươi mỗi ngày · Đóng hộp giữ lạnh chuyên dụng
          </p>
        </div>
      </div>
    </footer>
  );
}

