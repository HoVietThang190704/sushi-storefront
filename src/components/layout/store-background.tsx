"use client";

import * as React from "react";
import { usePathname, useSearchParams } from "next/navigation";
import { useTheme } from "next-themes";
import { useStoreConfig } from "@/hooks/use-store-config";
import { useAuth } from "@/hooks/use-auth";
import { useMobilePagerStore } from "@/lib/mobile-tabs";
import { getJapanesePatternDataUri } from "@/lib/japanese-patterns";

const emptySubscribe = () => () => {};

/**
 * Tự động chèn tham số nén chuẩn f_auto,q_auto cho ảnh Cloudinary CDN
 * để ảnh nền dung lượng lớn vẫn tải nhanh dưới dạng WebP/AVIF.
 */
export function optimizeCloudinaryBgUrl(
  rawUrl: string,
  sizing: "cover" | "repeat" = "cover",
): string {
  const trimmed = rawUrl.trim();
  if (!trimmed.includes("res.cloudinary.com") || !trimmed.includes("/image/upload/")) {
    return trimmed;
  }
  if (trimmed.includes("f_auto") || trimmed.includes("q_auto")) {
    return trimmed;
  }
  const transform =
    sizing === "repeat" ? "f_auto,q_auto,w_800,c_limit" : "f_auto,q_auto,w_1920,c_limit";
  return trimmed.replace("/image/upload/", `/image/upload/${transform}/`);
}

export function StoreBackground() {
  const routerPathname = usePathname();
  const searchParams = useSearchParams();
  const instantPath = useMobilePagerStore((s) => s.instantPath);
  const pathname = instantPath ?? routerPathname;
  const authModeParam =
    !instantPath || instantPath === routerPathname
      ? searchParams.get("mode")
      : null;
  const { isAuthenticated } = useAuth();
  const { backgroundConfig } = useStoreConfig();
  const { resolvedTheme } = useTheme();

  const isMounted = React.useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false,
  );

  // Giữ nguyên giao diện đăng nhập / đăng ký tối giản không chèn nền cửa hàng
  const isAuthScreen =
    !isAuthenticated &&
    (pathname === "/login" ||
      pathname === "/register" ||
      ((pathname === "/account" || pathname?.startsWith("/account/")) &&
        Boolean(authModeParam)));

  const preset = backgroundConfig?.patternPreset?.trim() || "none";
  const rawImageUrl = backgroundConfig?.customBgImageUrl?.trim() || "";
  const imageSizing: "cover" | "repeat" =
    backgroundConfig?.imageSizing === "repeat" ? "repeat" : "cover";
  const overlayOpacity =
    typeof backgroundConfig?.overlayOpacity === "number"
      ? Math.min(96, Math.max(50, backgroundConfig.overlayOpacity))
      : 88;
  const blurPx =
    typeof backgroundConfig?.blurPx === "number"
      ? Math.min(16, Math.max(0, backgroundConfig.blurPx))
      : 0;
  const patternOpacity =
    typeof backgroundConfig?.patternOpacity === "number"
      ? Math.min(60, Math.max(5, backgroundConfig.patternOpacity))
      : 14;
  const scope = backgroundConfig?.scope || "home_menu";

  const isRouteInScope = React.useMemo(() => {
    if (isAuthScreen) return false;
    if (scope === "home") {
      return pathname === "/";
    }
    if (scope === "home_menu") {
      return (
        pathname === "/" ||
        pathname === "/menu" ||
        Boolean(pathname?.startsWith("/menu/")) ||
        pathname === "/track-order" ||
        pathname === "/cart" ||
        pathname === "/order-success"
      );
    }
    return true;
  }, [isAuthScreen, pathname, scope]);

  const isValidCustomUrl =
    rawImageUrl.startsWith("/") ||
    rawImageUrl.startsWith("http://") ||
    rawImageUrl.startsWith("https://");

  const isCustomImageActive = preset === "custom" && isValidCustomUrl;
  const isPatternActive = preset !== "none" && preset !== "custom";
  const isActive =
    isMounted && isRouteInScope && (isCustomImageActive || isPatternActive);

  // Đồng bộ data-store-bg="active" trên <html> để các section/page tự động chuyển nền trong suốt
  React.useEffect(() => {
    if (typeof document === "undefined") return;
    if (isActive) {
      document.documentElement.dataset.storeBg = "active";
    } else {
      delete document.documentElement.dataset.storeBg;
    }
    return () => {
      delete document.documentElement.dataset.storeBg;
    };
  }, [isActive]);

  const patternStyle = React.useMemo(() => {
    if (!isPatternActive) return {};
    const isDark = resolvedTheme === "dark";
    return getJapanesePatternDataUri(
      preset,
      patternOpacity / 100,
      isDark ? "#d4a853" : "#b8862d",
    );
  }, [isPatternActive, patternOpacity, preset, resolvedTheme]);

  if (!isActive) {
    return null;
  }

  const optimizedUrl = isCustomImageActive
    ? optimizeCloudinaryBgUrl(rawImageUrl, imageSizing)
    : "";

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-0 overflow-hidden select-none"
    >
      {/* Hoa văn Nhật Wagara (nếu chọn chế độ hoa văn) */}
      {isPatternActive && patternStyle.backgroundImage && (
        <div
          className="absolute inset-0"
          style={{
            backgroundImage: patternStyle.backgroundImage,
            backgroundSize: patternStyle.backgroundSize,
          }}
        />
      )}

      {/* Ảnh nền tùy chỉnh CDN + Hiệu ứng làm mờ + Lớp phủ bảo vệ chữ tự thích ứng Light/Dark */}
      {isCustomImageActive && (
        <>
          <div
            className={`absolute inset-0 ${
              imageSizing === "repeat"
                ? "bg-repeat"
                : "bg-cover bg-center bg-no-repeat"
            } ${blurPx > 0 ? "scale-105" : ""}`}
            style={{
              backgroundImage: `url("${optimizedUrl}")`,
              ...(imageSizing === "repeat"
                ? { backgroundSize: "300px auto" }
                : {}),
              ...(blurPx > 0 ? { filter: `blur(${blurPx}px)` } : {}),
            }}
          />
          <div
            className="absolute inset-0 bg-background transition-colors duration-300"
            style={{
              opacity: overlayOpacity / 100,
            }}
          />
        </>
      )}
    </div>
  );
}

