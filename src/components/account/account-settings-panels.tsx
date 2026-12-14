"use client";

import * as React from "react";
import Link from "next/link";
import {
  Check,
  Clock,
  MapPin,
  Monitor,
  Moon,
  PackageCheck,
  Phone,
  Search,
  Snowflake,
  Sun,
  UtensilsCrossed,
  X,
} from "lucide-react";
import { useTheme } from "next-themes";
import { Button, buttonVariants } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { useShippingLocations } from "@/hooks/use-queries";
import { useStoreConfig } from "@/hooks/use-store-config";
import { formatPrice } from "@/lib/api";
import { cn } from "@/lib/utils";

/**
 * 1. Màn hình tùy chọn Giao diện Sáng / Tối / Tự động theo thiết bị
 */
export function AppearancePanel() {
  const { theme, setTheme, resolvedTheme } = useTheme();
  const isMounted = React.useSyncExternalStore(
    () => () => {},
    () => true,
    () => false
  );

  const selectedTheme = isMounted ? (theme ?? "system") : "system";
  const effectiveTheme = isMounted ? (resolvedTheme ?? "light") : "light";

  const modes: Array<{
    id: "light" | "dark" | "system";
    title: string;
    description: string;
    icon: React.ComponentType<{ className?: string }>;
    previewBg: string;
    previewCard: string;
    previewLine: string;
    previewAccent: string;
  }> = [
    {
      id: "light",
      title: "Chế độ Sáng (Giấy Washi)",
      description: "Nền giấy kem ấm dịu mắt, rõ nét khi xem thực đơn ban ngày.",
      icon: Sun,
      previewBg: "bg-[#f8f4ec] border-[#dfd6c7]",
      previewCard: "bg-[#fdfbf7] border-[#e5ddd0]",
      previewLine: "bg-[#433931]/70",
      previewAccent: "bg-[#b92b27]",
    },
    {
      id: "dark",
      title: "Chế độ Tối (Mực than trầm)",
      description: "Tông nền tối sang trọng, giảm mỏi mắt khi đặt món buổi tối.",
      icon: Moon,
      previewBg: "bg-[#151210] border-[#2e2723]",
      previewCard: "bg-[#1f1b18] border-[#342c27]",
      previewLine: "bg-[#e8e0d5]/75",
      previewAccent: "bg-[#d9463e]",
    },
    {
      id: "system",
      title: "Tự động theo thiết bị",
      description: "Tự đồng bộ giao diện Sáng hoặc Tối theo cài đặt máy của bạn.",
      icon: Monitor,
      previewBg:
        "bg-gradient-to-r from-[#f8f4ec] from-50% to-[#151210] to-50% border-border",
      previewCard: "bg-card/90 border-border",
      previewLine: "bg-foreground/70",
      previewAccent: "bg-primary",
    },
  ];

  return (
    <div className="space-y-4">
      <div className="rounded-sm border border-border/80 bg-card p-5 soft-card">
        <div className="mb-4">
          <h2 className="font-serif text-lg sm:text-xl font-semibold text-foreground">
            Giao diện hiển thị
          </h2>
          <p className="mt-0.5 text-xs sm:text-sm text-muted-foreground">
            Chọn tông màu hiển thị phù hợp nhất với thói quen sử dụng của bạn.
            {isMounted && (
              <>
                {" "}
                Hiện đang hiển thị tông{" "}
                <strong className="font-medium text-foreground">
                  {effectiveTheme === "dark" ? "Tối" : "Sáng"}
                </strong>
                .
              </>
            )}
          </p>
        </div>

        <div className="grid gap-3 sm:grid-cols-3">
          {modes.map((mode) => {
            const Icon = mode.icon;
            const isSelected = selectedTheme === mode.id;

            return (
              <button
                key={mode.id}
                type="button"
                onClick={() => setTheme(mode.id)}
                aria-pressed={isSelected}
                className={cn(
                  "group relative flex flex-col justify-between rounded-sm border p-3.5 text-left transition-all cursor-pointer",
                  isSelected
                    ? "border-primary bg-primary/[0.04] ring-1 ring-primary/35"
                    : "border-border/80 bg-background/60 hover:border-primary/40 hover:bg-secondary/35"
                )}
              >
                {/* Khung mô phỏng mini */}
                <div
                  aria-hidden="true"
                  className={cn(
                    "mb-3 h-16 w-full rounded-[3px] border p-2.5 flex flex-col justify-between",
                    mode.previewBg
                  )}
                >
                  <div className="flex items-center justify-between">
                    <span
                      className={cn("h-2 w-10 rounded-xs", mode.previewAccent)}
                    />
                    <span className="size-2.5 rounded-full bg-amber-400/80" />
                  </div>
                  <div
                    className={cn(
                      "rounded-[2px] border px-2 py-1.5 space-y-1",
                      mode.previewCard
                    )}
                  >
                    <span
                      className={cn("block h-1.5 w-3/4 rounded-xs", mode.previewLine)}
                    />
                  </div>
                </div>

                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 text-sm font-semibold text-foreground">
                      <Icon className="size-4 text-primary shrink-0" />
                      <span>{mode.title}</span>
                    </span>
                    {isSelected && (
                      <span className="flex size-5 shrink-0 items-center justify-center rounded-full bg-primary text-primary-foreground">
                        <Check className="size-3 stroke-[2.5]" />
                      </span>
                    )}
                  </div>
                  <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
                    {mode.description}
                  </p>
                </div>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}

/**
 * 2. Màn hình tra cứu Khu vực & Phí giao hàng tại TP.HCM
 */
export function ShippingLookupPanel() {
  const { data: locations = [], isLoading } = useShippingLocations();
  const [query, setQuery] = React.useState("");

  const supportedLocations = React.useMemo(
    () => locations.filter((loc) => loc.isSupported),
    [locations]
  );

  const filtered = React.useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return supportedLocations.slice(0, 24);
    return supportedLocations
      .filter(
        (loc) =>
          loc.ward.toLowerCase().includes(q) ||
          loc.district.toLowerCase().includes(q) ||
          (loc.formerWards && loc.formerWards.toLowerCase().includes(q))
      )
      .slice(0, 30);
  }, [query, supportedLocations]);

  return (
    <div className="space-y-4">
      <section className="rounded-sm border border-border/80 bg-card p-5 soft-card space-y-4">
        <div>
          <h2 className="font-serif text-lg sm:text-xl font-semibold text-foreground">
            Tra cứu khu vực &amp; phí giao hàng
          </h2>
          <p className="mt-0.5 text-xs sm:text-sm text-muted-foreground">
            Nhập tên Phường / Xã tại TP. Hồ Chí Minh để kiểm tra nhanh chi nhánh
            phục vụ và phí giao tận nơi.
          </p>
        </div>

        <div className="relative">
          <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 size-4 text-muted-foreground" />
          <Input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Nhập tên phường, quận (ví dụ: Bến Nghé, Thảo Điền...)"
            className="h-10.5 rounded-sm pl-9 pr-9 text-sm bg-background"
          />
          {query && (
            <button
              type="button"
              onClick={() => setQuery("")}
              className="min-h-0 absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-muted-foreground hover:text-foreground"
              aria-label="Xóa từ khóa"
            >
              <X className="size-4" />
            </button>
          )}
        </div>

        {isLoading ? (
          <div className="space-y-2.5">
            {[1, 2, 3, 4].map((n) => (
              <Skeleton key={n} className="h-14 w-full rounded-sm" />
            ))}
          </div>
        ) : filtered.length === 0 ? (
          <div className="rounded-sm border border-dashed border-border py-8 px-4 text-center space-y-1.5">
            <MapPin className="mx-auto size-7 text-muted-foreground/60" />
            <p className="text-sm font-medium text-foreground">
              Không tìm thấy phường/xã khớp với &ldquo;{query}&rdquo;
            </p>
            <p className="text-xs text-muted-foreground">
              Bạn có thể thử tên phường khác hoặc gọi hotline nhà hàng để được hỗ
              trợ giao đơn ngoài vùng.
            </p>
          </div>
        ) : (
          <div className="divide-y divide-border/65 rounded-sm border border-border/75 bg-background/60 max-h-[380px] overflow-y-auto">
            {filtered.map((loc) => {
              const defaultBranch =
                loc.supportedBranches?.find((b) => b.isDefault) ||
                loc.supportedBranches?.[0];
              const fee = defaultBranch?.fee ?? 0;

              return (
                <div
                  key={`${loc.district}-${loc.ward}`}
                  className="px-3.5 py-2.5 flex items-center justify-between gap-3 text-sm"
                >
                  <div className="min-w-0">
                    <p className="font-medium text-foreground truncate">
                      {loc.ward}
                      {loc.district ? (
                        <span className="text-muted-foreground font-normal">
                          {" "}
                          — {loc.district}
                        </span>
                      ) : null}
                    </p>
                    <p className="text-xs text-muted-foreground truncate">
                      {defaultBranch
                        ? `Phục vụ từ: ${defaultBranch.name}`
                        : "Hỗ trợ giao tận nơi"}
                    </p>
                  </div>

                  <span
                    className={cn(
                      "shrink-0 text-xs sm:text-sm font-semibold tabular-nums",
                      fee === 0
                        ? "text-emerald-600 dark:text-emerald-400"
                        : "price text-primary"
                    )}
                  >
                    {fee === 0 ? "Miễn phí" : formatPrice(fee)}
                  </span>
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}

/**
 * 3. Màn hình Thông tin nhà hàng, Giờ mở cửa & Liên hệ hỗ trợ
 */
export function StoreSupportPanel() {
  const {
    contactPhone,
    contactPhoneTel,
    customerOrderingEnabled,
    footerConfig,
  } = useStoreConfig();

  const openingDays = footerConfig?.openingDays?.trim() || "Thứ Hai – Chủ Nhật";
  const openingHours =
    footerConfig?.openingHours?.trim() || "10:00 – 22:00 hàng ngày";
  const closingNote =
    footerConfig?.closingNote?.trim() || "(Nhận đơn giao hàng đến 21:30)";
  const addressNote =
    footerConfig?.addressNote?.trim() ||
    "Giao hàng tận nơi tại các chi nhánh khu vực TP. Hồ Chí Minh";

  return (
    <div className="space-y-4">
      <section className="rounded-sm border border-border/80 bg-card p-5 soft-card space-y-5">
        <div>
          <h2 className="font-serif text-lg sm:text-xl font-semibold text-foreground">
            Thông tin nhà hàng &amp; Hỗ trợ
          </h2>
          <p className="mt-0.5 text-xs sm:text-sm text-muted-foreground">
            Khung giờ hoạt động, quy chuẩn bảo quản lạnh và tổng đài hỗ trợ đơn
            hàng trực tiếp của Hanbi Sushi.
          </p>
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          <div className="rounded-sm border border-border/75 bg-background/60 p-4 space-y-1.5">
            <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-primary">
              <Clock className="size-4 shrink-0" />
              <span>Giờ phục vụ</span>
            </div>
            <p className="text-sm font-semibold text-foreground">
              {openingDays}: {openingHours}
            </p>
            <p className="text-xs text-muted-foreground">{closingNote}</p>
          </div>

          <div className="rounded-sm border border-border/75 bg-background/60 p-4 space-y-1.5">
            <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-primary">
              <MapPin className="size-4 shrink-0" />
              <span>Phạm vi phục vụ</span>
            </div>
            <p className="text-sm font-semibold text-foreground">
              {customerOrderingEnabled
                ? "Đang nhận đặt trực tuyến"
                : "Đặt món qua Hotline"}
            </p>
            <p className="text-xs text-muted-foreground leading-relaxed">
              {addressNote}
            </p>
          </div>

          <div className="rounded-sm border border-border/75 bg-background/60 p-4 space-y-1.5">
            <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-primary">
              <Snowflake className="size-4 shrink-0" />
              <span>Quy chuẩn đóng hộp lạnh</span>
            </div>
            <p className="text-xs text-muted-foreground leading-relaxed">
              Mọi phần sushi &amp; sashimi đều chế biến tươi ngay khi lên đơn,
              đóng khay chuyên biệt kèm đá gel giữ lạnh miễn phí.
            </p>
          </div>

          <div className="rounded-sm border border-border/75 bg-background/60 p-4 space-y-1.5">
            <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-primary">
              <PackageCheck className="size-4 shrink-0" />
              <span>Gia vị dùng kèm</span>
            </div>
            <p className="text-xs text-muted-foreground leading-relaxed">
              Đính kèm đầy đủ nước tương Nhật, wasabi tươi, gừng hồng muối và bộ
              đũa khăn giấy sạch cho từng phần ăn.
            </p>
          </div>
        </div>

        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5 pt-1">
          <a
            href={`tel:${contactPhoneTel}`}
            className={cn(
              buttonVariants({ variant: "default" }),
              "h-11 rounded-sm gap-2 font-semibold px-5"
            )}
          >
            <Phone className="size-4" />
            <span>Gọi Hotline: {contactPhone}</span>
          </a>

          <Button asChild variant="outline" className="h-11 rounded-sm px-5">
            <Link href="/menu">
              <UtensilsCrossed className="mr-2 size-4 text-primary" />
              <span>Xem Thực đơn</span>
            </Link>
          </Button>
        </div>
      </section>
    </div>
  );
}
