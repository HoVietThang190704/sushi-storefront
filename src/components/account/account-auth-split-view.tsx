"use client";

import * as React from "react";
import Link from "next/link";
import { CheckCircle2 } from "lucide-react";
import { AuthFormPanel } from "@/components/auth/auth-form-panel";
import { SafeImage } from "@/components/ui/safe-image";
import { useStoreConfig } from "@/hooks/use-store-config";
import type { AuthMode } from "@/lib/auth-store";

const DEFAULT_EDITORIAL_DISH_IMAGE =
  "https://images.unsplash.com/photo-1579871494447-9811cf80d66c?auto=format&fit=crop&w=1200&q=85";

const DESKTOP_AUTH_HIGHLIGHTS = [
  "Sổ địa chỉ 1 chạm",
  "Theo dõi bếp thời gian thực",
  "Đóng hộp giữ lạnh chuẩn Nhật",
];

const emptySubscribe = () => () => {};

export interface AccountAuthSplitViewProps {
  activeMode: AuthMode;
  redirectTarget: string | null;
  onModeChange: (mode: AuthMode) => void;
  onBackClick: () => void;
  onAuthSuccess: () => void;
}

export function AccountAuthSplitView({
  activeMode,
  redirectTarget,
  onModeChange,
  onBackClick,
  onAuthSuccess,
}: AccountAuthSplitViewProps) {
  const { brandStory } = useStoreConfig();
  const isMounted = React.useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false,
  );

  const configuredHeroTile = React.useMemo(() => {
    if (!isMounted || !Array.isArray(brandStory?.craftTiles)) return null;
    const candidate = brandStory.craftTiles.find(
      (tile) =>
        tile.imageUrl?.trim() &&
        (tile.imageUrl.trim().startsWith("/") ||
          tile.imageUrl.trim().startsWith("http://") ||
          tile.imageUrl.trim().startsWith("https://")),
    );
    return candidate
      ? {
          src: candidate.imageUrl.trim(),
          caption:
            candidate.caption?.trim() ||
            "Nghệ thuật Sushi & Sashimi tươi sống mỗi ngày",
        }
      : null;
  }, [isMounted, brandStory]);

  const dishImageSrc = configuredHeroTile?.src || DEFAULT_EDITORIAL_DISH_IMAGE;
  const dishCaption =
    configuredHeroTile?.caption ||
    "Nghệ thuật Sushi & Sashimi tươi sống mỗi ngày";

  return (
    <div className="mx-auto w-full max-w-6xl flex-1 px-4 py-4 sm:px-6 sm:py-6 lg:px-8 lg:py-4 min-h-[calc(100dvh-4rem)] md:min-h-dvh flex items-center justify-center">
      <div className="w-full lg:max-w-[1040px] lg:rounded-[32px] lg:border lg:border-border/75 lg:bg-muted/30 lg:dark:bg-card/90 lg:p-3 lg:shadow-2xl lg:shadow-black/8 lg:dark:shadow-black/50 grid grid-cols-1 lg:grid-cols-12 items-stretch">
        {/* CỘT TRÁI (CHỈ DESKTOP lg:): INSET FRAMED VISUAL PANEL */}
        <div className="hidden lg:flex lg:col-span-6">
          <div className="group relative w-full min-h-[510px] rounded-[24px] overflow-hidden bg-neutral-950 p-7 xl:p-8 flex flex-col justify-between text-white border border-white/10">
            <SafeImage
              src={dishImageSrc}
              alt="Khay sushi nghệ nhân Hanbi Sushi"
              fill
              sizes="45vw"
              className="object-cover object-center transition-transform duration-700 ease-out group-hover:scale-105 motion-reduce:transition-none motion-reduce:transform-none"
              fallbackSrc="/images/placeholder-dish.svg"
              fallbackText={dishCaption}
            />

            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/90 via-black/35 to-black/35"
            />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_top_right,rgba(220,38,38,0.18),transparent_55%)]"
            />

            <div className="relative z-10 flex items-center justify-between gap-3">
              <Link
                href="/"
                className="inline-flex items-center gap-2.5 rounded-full border border-white/15 bg-black/40 px-3.5 py-1.5 backdrop-blur-md transition-colors hover:bg-black/60 hover:border-white/30"
              >
                <span
                  aria-hidden="true"
                  className="flex size-5 items-center justify-center rounded-full bg-primary text-[11px] font-serif font-bold text-primary-foreground"
                >
                  和
                </span>
                <span className="font-mono text-[11px] font-semibold uppercase tracking-[0.16em] text-white">
                  HANBI SUSHI
                </span>
              </Link>

              <span className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-black/40 px-3 py-1 text-[11px] font-medium text-white/90 backdrop-blur-md">
                <span className="size-1.5 rounded-full bg-emerald-400 animate-pulse" />
                <span>Fresh Take-Away • TP.HCM</span>
              </span>
            </div>

            <div className="relative z-10 mt-auto pt-8 space-y-3.5">
              <div className="inline-flex items-center gap-2.5 text-[10px] font-mono uppercase tracking-[0.22em] text-white/75">
                <span className="h-px w-6 bg-primary" />
                <span>OMOTENASHI • 旬の寿司</span>
              </div>

              <blockquote className="font-serif text-xl xl:text-2xl font-bold leading-snug tracking-tight text-white">
                “Tinh hoa sushi tươi sống, chế biến riêng ngay khi bạn đặt món.”
              </blockquote>

              <p className="text-xs leading-relaxed text-white/75 max-w-md">
                Đồng bộ sổ địa chỉ giao nhanh tại TP.HCM, theo dõi tiến độ bếp
                trực tiếp và lưu lại những thực đơn yêu thích của riêng bạn.
              </p>

              <div className="flex flex-wrap items-center gap-2 pt-0.5">
                {DESKTOP_AUTH_HIGHLIGHTS.map((label) => (
                  <span
                    key={label}
                    className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/10 px-2.5 py-1 text-[11px] font-medium text-white/95 backdrop-blur-md"
                  >
                    <CheckCircle2 className="size-3 text-primary shrink-0" />
                    <span>{label}</span>
                  </span>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* CỘT PHẢI: SOFT PILL AUTH FORM */}
        <section className="lg:col-span-6 flex items-center justify-center w-full">
          <div className="w-full max-w-[440px] mx-auto rounded-[28px] sm:rounded-[32px] border border-border/70 bg-muted/35 dark:bg-card/90 p-6 sm:p-8 shadow-sm lg:max-w-[470px] lg:rounded-none lg:border-0 lg:bg-transparent lg:dark:bg-transparent lg:px-6 lg:py-4 xl:px-8 lg:shadow-none">
            <AuthFormPanel
              activeMode={activeMode}
              redirectTarget={redirectTarget}
              onModeChange={onModeChange}
              onBackClick={onBackClick}
              onSuccess={onAuthSuccess}
              idPrefix="auth-page"
            />
          </div>
        </section>
      </div>
    </div>
  );
}
