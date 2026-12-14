"use client";

import * as React from "react";
import Link from "next/link";
import {
  ChevronRight,
  Clock,
  Loader2,
  Lock,
  LogIn,
  LogOut,
  MapPin,
  Monitor,
  Moon,
  Package,
  Phone,
  Search,
  ShoppingBag,
  Sun,
  Truck,
  User,
  UserPlus,
  UtensilsCrossed,
} from "lucide-react";
import { useTheme } from "next-themes";
import { Button } from "@/components/ui/button";
import { useCartStore } from "@/lib/cart-store";
import { useRecentOrders } from "@/lib/recent-orders";
import { useStoreConfig } from "@/hooks/use-store-config";
import type { CustomerProfile } from "@/lib/api";
import type { AuthMode } from "@/lib/auth-store";
import { cn } from "@/lib/utils";

export type AccountSection =
  | "profile"
  | "addresses"
  | "orders"
  | "password"
  | "appearance"
  | "shipping"
  | "store";

interface HubRowProps {
  icon: React.ComponentType<{ className?: string }>;
  label: string;
  hint?: string;
  badge?: string | number;
  valueLabel?: string;
  href?: string;
  onClick?: () => void;
  danger?: boolean;
  disabled?: boolean;
}

function HubRow({
  icon: Icon,
  label,
  hint,
  badge,
  valueLabel,
  href,
  onClick,
  danger,
  disabled,
}: HubRowProps) {
  const content = (
    <>
      <span
        className={cn(
          "flex size-9 shrink-0 items-center justify-center rounded-sm border",
          danger
            ? "border-destructive/25 bg-destructive/8 text-destructive"
            : "border-border/75 bg-secondary/55 text-primary"
        )}
      >
        <Icon className={cn("size-[18px]", danger && disabled && "animate-spin")} />
      </span>

      <span className="min-w-0 flex-1 text-left">
        <span
          className={cn(
            "block truncate text-[14.5px] font-medium leading-tight",
            danger ? "text-destructive" : "text-foreground"
          )}
        >
          {label}
        </span>
        {hint && (
          <span className="mt-0.5 block truncate text-xs text-muted-foreground">
            {hint}
          </span>
        )}
      </span>

      {valueLabel && (
        <span className="shrink-0 rounded-sm border border-border/80 bg-secondary/50 px-2 py-0.5 text-[11px] font-medium text-muted-foreground">
          {valueLabel}
        </span>
      )}

      {badge !== undefined && badge !== 0 && badge !== "0" && (
        <span className="flex min-w-5 h-5 items-center justify-center rounded-full bg-primary px-1.5 text-[11px] font-bold leading-none text-primary-foreground tabular-nums shrink-0">
          {badge}
        </span>
      )}

      {!danger && (
        <ChevronRight className="size-4 shrink-0 text-muted-foreground/65" />
      )}
    </>
  );

  const className =
    "flex w-full min-h-[54px] items-center gap-3 px-3.5 py-2.5 text-left transition-colors active:bg-secondary/70 hover:bg-secondary/40 disabled:opacity-60 cursor-pointer";

  if (href) {
    if (href.startsWith("tel:")) {
      return (
        <a href={href} className={className}>
          {content}
        </a>
      );
    }
    return (
      <Link href={href} className={className}>
        {content}
      </Link>
    );
  }

  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      className={className}
    >
      {content}
    </button>
  );
}

function HubGroup({
  title,
  children,
}: {
  title?: string;
  children: React.ReactNode;
}) {
  return (
    <section>
      {title && (
        <h2 className="mb-1.5 px-1 text-[11px] font-semibold uppercase tracking-[0.16em] text-muted-foreground">
          {title}
        </h2>
      )}
      <div className="overflow-hidden rounded-sm border border-border/80 bg-card divide-y divide-border/60 soft-card">
        {children}
      </div>
    </section>
  );
}

export interface AccountHubProps {
  customer: CustomerProfile | null;
  addressesCount?: number;
  ordersCount?: number;
  onOpenSection: (section: AccountSection) => void;
  onOpenAuth: (mode: AuthMode) => void;
  onLogout: () => Promise<void>;
}

export function AccountHub({
  customer,
  addressesCount = 0,
  ordersCount = 0,
  onOpenSection,
  onOpenAuth,
  onLogout,
}: AccountHubProps) {
  const {
    customerOrderingEnabled,
    contactPhone,
    contactPhoneTel,
    footerConfig,
  } = useStoreConfig();
  const { theme, resolvedTheme } = useTheme();
  const [isLoggingOut, setIsLoggingOut] = React.useState(false);

  const isMounted = React.useSyncExternalStore(
    () => () => {},
    () => true,
    () => false
  );

  const cartCount = useCartStore((s) => s.totalItems());
  const recentOrders = useRecentOrders();

  const themeSummary = React.useMemo(() => {
    if (!isMounted) return { label: "Tự động", icon: Monitor };
    if (theme === "light") return { label: "Sáng", icon: Sun };
    if (theme === "dark") return { label: "Tối", icon: Moon };
    return {
      label: resolvedTheme === "dark" ? "Tự động (Tối)" : "Tự động (Sáng)",
      icon: Monitor,
    };
  }, [isMounted, theme, resolvedTheme]);

  const openingHoursHint =
    footerConfig?.openingHours?.trim() || "10:00 – 22:00 hàng ngày";

  const handleLogout = async () => {
    setIsLoggingOut(true);
    try {
      await onLogout();
    } finally {
      setIsLoggingOut(false);
    }
  };

  // Tên hiển thị mặc định khi hồ sơ chưa có họ tên: lấy từ email / số điện thoại
  const displayName =
    customer?.fullName?.trim() ||
    customer?.email?.split("@")[0]?.trim() ||
    customer?.phone?.trim() ||
    "Thành viên Hanbi";
  const initialChar = displayName.charAt(0).toUpperCase() || "H";

  return (
    <div className="mx-auto w-full max-w-xl px-4 pt-3.5 pb-6 space-y-5">
      {/* ==================== THẺ ĐẦU TRANG: THÀNH VIÊN HOẶC KHÁCH ==================== */}
      {customer ? (
        <div className="overflow-hidden rounded-sm border border-border/80 bg-card soft-card">
          <button
            type="button"
            onClick={() => onOpenSection("profile")}
            className="flex w-full items-center gap-3.5 p-4 text-left active:bg-secondary/50 hover:bg-secondary/30 transition-colors cursor-pointer"
          >
            <span className="relative flex size-13 shrink-0 items-center justify-center rounded-sm border border-primary/30 bg-primary/10 font-serif text-xl font-semibold text-primary select-none">
              {initialChar}
              <span
                aria-hidden="true"
                className="absolute -bottom-0.5 -right-0.5 size-2.5 rounded-full bg-emerald-500 ring-2 ring-card"
              />
            </span>
            <span className="min-w-0 flex-1">
              <span className="block truncate font-serif text-lg font-semibold leading-tight text-foreground">
                {displayName}
              </span>
              <span className="mt-0.5 block truncate text-xs text-muted-foreground">
                {customer.phone ? `${customer.phone} · ` : ""}
                {customer.email}
              </span>
              <span className="mt-1.5 inline-flex items-center rounded-[3px] border border-primary/25 bg-primary/8 px-2 py-0.5 text-[10px] font-medium tracking-[0.08em] text-primary">
                Thành viên Hanbi
              </span>
            </span>
            <ChevronRight className="size-4 shrink-0 text-muted-foreground/70" />
          </button>

          {/* Thanh thống kê truy cập nhanh 1 chạm */}
          <div className="grid grid-cols-3 divide-x divide-border/65 border-t border-border/65 bg-secondary/25">
            <button
              type="button"
              onClick={() => onOpenSection("orders")}
              className="min-h-0 py-2.5 px-2 text-center active:bg-secondary/60 hover:bg-secondary/40 transition-colors cursor-pointer"
            >
              <span className="block font-serif text-base font-semibold text-foreground tabular-nums leading-tight">
                {ordersCount}
              </span>
              <span className="block text-[11px] text-muted-foreground">
                Đơn đã đặt
              </span>
            </button>

            <button
              type="button"
              onClick={() => onOpenSection("addresses")}
              className="min-h-0 py-2.5 px-2 text-center active:bg-secondary/60 hover:bg-secondary/40 transition-colors cursor-pointer"
            >
              <span className="block font-serif text-base font-semibold text-foreground tabular-nums leading-tight">
                {addressesCount}
              </span>
              <span className="block text-[11px] text-muted-foreground">
                Địa chỉ lưu
              </span>
            </button>

            <Link
              href={customerOrderingEnabled ? "/cart" : "/menu"}
              className="py-2.5 px-2 text-center active:bg-secondary/60 hover:bg-secondary/40 transition-colors"
            >
              <span className="block font-serif text-base font-semibold text-primary tabular-nums leading-tight">
                {isMounted ? cartCount : 0}
              </span>
              <span className="block text-[11px] text-muted-foreground">
                Trong giỏ
              </span>
            </Link>
          </div>
        </div>
      ) : (
        <section className="rounded-sm border border-border/80 bg-card p-4.5 soft-card space-y-3.5">
          <div className="flex items-start gap-3">
            <span className="flex size-11 shrink-0 items-center justify-center rounded-sm border border-primary/25 bg-primary/10 text-primary">
              <User className="size-5" />
            </span>
            <div className="min-w-0">
              <h1 className="font-serif text-lg font-semibold text-foreground leading-snug">
                Tài khoản thành viên
              </h1>
              <p className="mt-0.5 text-xs leading-relaxed text-muted-foreground">
                Đăng nhập để lưu sổ địa chỉ giao nhanh tại TP.HCM và quản lý lịch
                sử đơn hàng của bạn.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            <Button
              type="button"
              onClick={() => onOpenAuth("login")}
              className="h-10 rounded-sm text-xs font-semibold gap-1.5"
            >
              <LogIn className="size-3.5" />
              <span>Đăng nhập</span>
            </Button>
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenAuth("register")}
              className="h-10 rounded-sm text-xs font-semibold gap-1.5 bg-background/60"
            >
              <UserPlus className="size-3.5 text-primary" />
              <span>Tạo tài khoản</span>
            </Button>
          </div>
        </section>
      )}

      {/* ==================== NHÓM 1: TÀI KHOẢN CÁ NHÂN ==================== */}
      {customer && (
        <HubGroup title="Tài khoản cá nhân">
          <HubRow
            icon={User}
            label="Hồ sơ cá nhân"
            hint="Cập nhật họ tên và số điện thoại nhận món"
            onClick={() => onOpenSection("profile")}
          />
          <HubRow
            icon={MapPin}
            label="Sổ địa chỉ giao hàng"
            hint="Địa chỉ nhận hàng đã lưu tại TP.HCM"
            badge={addressesCount > 0 ? addressesCount : undefined}
            onClick={() => onOpenSection("addresses")}
          />
          <HubRow
            icon={Lock}
            label="Đổi mật khẩu"
            hint="Cập nhật mật khẩu bảo vệ tài khoản"
            onClick={() => onOpenSection("password")}
          />
        </HubGroup>
      )}

      {/* ==================== NHÓM 2: ĐƠN HÀNG & MUA SẮM ==================== */}
      <HubGroup title="Đơn hàng & mua sắm">
        {customer && (
          <HubRow
            icon={Package}
            label="Lịch sử đơn hàng"
            hint="Xem lại chi tiết các đơn bạn đã đặt"
            badge={ordersCount > 0 ? ordersCount : undefined}
            onClick={() => onOpenSection("orders")}
          />
        )}
        <HubRow
          icon={Search}
          label="Tra cứu hành trình đơn"
          hint="Kiểm tra tiến độ bếp & giao nhận theo mã đơn"
          badge={
            !customer && isMounted && recentOrders.length > 0
              ? recentOrders.length
              : undefined
          }
          href="/track-order"
        />
        {customerOrderingEnabled && (
          <HubRow
            icon={ShoppingBag}
            label="Giỏ hàng hiện tại"
            hint="Xem các món đang chọn và thanh toán"
            badge={isMounted && cartCount > 0 ? cartCount : undefined}
            href="/cart"
          />
        )}
        <HubRow
          icon={UtensilsCrossed}
          label="Thực đơn Hanbi Sushi"
          hint="Khám phá sushi, sashimi & combo tươi trong ngày"
          href="/menu"
        />
      </HubGroup>

      {/* ==================== NHÓM 3: CÀI ĐẶT & NHÀ HÀNG ==================== */}
      <HubGroup title="Tùy chọn & nhà hàng">
        <HubRow
          icon={themeSummary.icon}
          label="Giao diện hiển thị"
          hint="Tùy chọn chế độ Sáng, Tối hoặc tự động theo máy"
          valueLabel={themeSummary.label}
          onClick={() => onOpenSection("appearance")}
        />
        <HubRow
          icon={Truck}
          label="Khu vực & phí giao hàng"
          hint="Tra cứu nhanh phường/xã hỗ trợ giao tại TP.HCM"
          onClick={() => onOpenSection("shipping")}
        />
        <HubRow
          icon={Clock}
          label="Thông tin nhà hàng & giờ mở cửa"
          hint={openingHoursHint}
          onClick={() => onOpenSection("store")}
        />
        <HubRow
          icon={Phone}
          label="Gọi Hotline đặt món"
          hint={isMounted ? contactPhone : undefined}
          href={`tel:${contactPhoneTel}`}
        />
      </HubGroup>

      {/* ==================== NHÓM 4: ĐĂNG XUẤT ==================== */}
      {customer && (
        <HubGroup>
          <HubRow
            icon={isLoggingOut ? Loader2 : LogOut}
            label={isLoggingOut ? "Đang đăng xuất..." : "Đăng xuất tài khoản"}
            onClick={() => void handleLogout()}
            disabled={isLoggingOut}
            danger
          />
        </HubGroup>
      )}
    </div>
  );
}
