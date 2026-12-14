"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useQueryClient } from "@tanstack/react-query";
import {
  ChevronLeft,
  Clock,
  Loader2,
  Lock,
  LogIn,
  LogOut,
  MapPin,
  Monitor,
  Package,
  Phone,
  Search,
  Truck,
  User,
  UserPlus,
} from "lucide-react";
import { toast } from "sonner";
import { AccountAuthSplitView } from "@/components/account/account-auth-split-view";
import {
  AccountHub,
  type AccountSection,
} from "@/components/account/account-hub";
import {
  AppearancePanel,
  ShippingLookupPanel,
  StoreSupportPanel,
} from "@/components/account/account-settings-panels";
import { AddressesTab } from "@/components/account/addresses-tab";
import { OrdersTab } from "@/components/account/orders-tab";
import { ProfileTab } from "@/components/account/profile-tab";
import { PageHeader } from "@/components/layout/page-header";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { useAuth } from "@/hooks/use-auth";
import {
  queryKeys,
  useCustomerAddresses,
  useMyOrders,
} from "@/hooks/use-queries";
import { useStoreConfig } from "@/hooks/use-store-config";
import type { CustomerProfile } from "@/lib/api";
import { resolveSafeRedirectPath, type AuthMode } from "@/lib/auth-store";
import { useMobilePagerStore } from "@/lib/mobile-tabs";
import { cn } from "@/lib/utils";

const SECTION_TITLES: Record<AccountSection, string> = {
  profile: "Hồ sơ cá nhân",
  addresses: "Sổ địa chỉ giao hàng",
  orders: "Lịch sử đơn hàng",
  password: "Đổi mật khẩu",
  appearance: "Giao diện hiển thị",
  shipping: "Khu vực & phí giao hàng",
  store: "Thông tin nhà hàng",
};

const MEMBER_ONLY_SECTIONS: ReadonlySet<AccountSection> = new Set([
  "profile",
  "addresses",
  "orders",
  "password",
]);

function isValidSection(raw: string | null): raw is AccountSection {
  return (
    raw === "profile" ||
    raw === "addresses" ||
    raw === "orders" ||
    raw === "password" ||
    raw === "appearance" ||
    raw === "shipping" ||
    raw === "store"
  );
}

function subscribeDesktopMedia(cb: () => void) {
  const mql = window.matchMedia("(min-width: 768px)");
  mql.addEventListener("change", cb);
  return () => mql.removeEventListener("change", cb);
}

function getIsDesktopSnapshot(): boolean {
  return window.matchMedia("(min-width: 768px)").matches;
}

function SectionContent({
  section,
  customer,
  onProfileUpdated,
  onOpenAuth,
}: {
  section: AccountSection;
  customer: CustomerProfile | null;
  onProfileUpdated: (profile: CustomerProfile) => void;
  onOpenAuth: (mode: AuthMode) => void;
}) {
  if (section === "appearance") return <AppearancePanel />;
  if (section === "shipping") return <ShippingLookupPanel />;
  if (section === "store") return <StoreSupportPanel />;

  if (!customer) {
    return (
      <section className="rounded-sm border border-border/80 bg-card p-6 text-center soft-card space-y-3.5">
        <User className="mx-auto size-9 text-primary/80" />
        <div className="space-y-1">
          <h2 className="font-serif text-lg font-semibold text-foreground">
            Đăng nhập để sử dụng mục này
          </h2>
          <p className="text-xs sm:text-sm text-muted-foreground max-w-md mx-auto">
            Tính năng quản lý hồ sơ, sổ địa chỉ và lịch sử đơn hàng dành riêng
            cho tài khoản thành viên Hanbi Sushi.
          </p>
        </div>
        <div className="flex items-center justify-center gap-2.5 pt-1">
          <Button
            type="button"
            onClick={() => onOpenAuth("login")}
            className="h-10 rounded-sm px-5 text-xs font-semibold gap-1.5"
          >
            <LogIn className="size-3.5" />
            <span>Đăng nhập</span>
          </Button>
          <Button
            type="button"
            variant="outline"
            onClick={() => onOpenAuth("register")}
            className="h-10 rounded-sm px-5 text-xs font-semibold gap-1.5"
          >
            <UserPlus className="size-3.5 text-primary" />
            <span>Tạo tài khoản</span>
          </Button>
        </div>
      </section>
    );
  }

  if (section === "profile") {
    return (
      <ProfileTab
        customer={customer}
        onProfileUpdated={onProfileUpdated}
        show="info"
      />
    );
  }
  if (section === "password") {
    return (
      <ProfileTab
        customer={customer}
        onProfileUpdated={onProfileUpdated}
        show="password"
      />
    );
  }
  if (section === "addresses") return <AddressesTab customer={customer} />;
  return <OrdersTab customerPhone={customer.phone} />;
}

interface AccountCenterProps {
  customer: CustomerProfile | null;
  activeSection: AccountSection | null;
  onSelectSection: (section: AccountSection) => void;
  onBackToHub: () => void;
  onOpenAuth: (mode: AuthMode) => void;
  onProfileUpdated: (profile: CustomerProfile) => void;
  onLogout: () => Promise<void>;
}

function AccountCenter({
  customer,
  activeSection,
  onSelectSection,
  onBackToHub,
  onOpenAuth,
  onProfileUpdated,
  onLogout,
}: AccountCenterProps) {
  const [isLoggingOut, setIsLoggingOut] = React.useState(false);
  const { contactPhone, contactPhoneTel } = useStoreConfig();

  const isDesktop = React.useSyncExternalStore(
    subscribeDesktopMedia,
    getIsDesktopSnapshot,
    () => false
  );

  const { data: addresses = [] } = useCustomerAddresses(Boolean(customer));
  const { data: orders = [] } = useMyOrders(Boolean(customer));

  const handleLogoutClick = async () => {
    setIsLoggingOut(true);
    try {
      await onLogout();
    } finally {
      setIsLoggingOut(false);
    }
  };

  // ===================== GIAO DIỆN MOBILE (< md): DANH SÁCH MỤC → MÀN HÌNH CON =====================
  if (!isDesktop) {
    if (!activeSection) {
      return (
        <div className="min-h-full bg-background store-surface pb-6">
          <AccountHub
            customer={customer}
            addressesCount={addresses.length}
            ordersCount={orders.length}
            onOpenSection={onSelectSection}
            onOpenAuth={onOpenAuth}
            onLogout={onLogout}
          />
        </div>
      );
    }

    return (
      <div className="min-h-full bg-background store-surface pb-8">
        <div className="sticky top-0 z-30 flex h-12 items-center gap-1.5 border-b border-border/75 bg-card/95 px-2.5 backdrop-blur-md">
          <button
            type="button"
            onClick={onBackToHub}
            className="min-h-0 flex size-9 items-center justify-center rounded-sm text-foreground/80 hover:text-primary active:scale-90 transition-all"
            aria-label="Quay lại trang tài khoản"
          >
            <ChevronLeft className="size-5.5 stroke-[2]" />
          </button>
          <h1 className="font-serif text-base font-semibold text-foreground truncate">
            {SECTION_TITLES[activeSection]}
          </h1>
        </div>

        <div className="mx-auto max-w-xl px-4 pt-4">
          <SectionContent
            key={activeSection}
            section={activeSection}
            customer={customer}
            onProfileUpdated={onProfileUpdated}
            onOpenAuth={onOpenAuth}
          />
        </div>
      </div>
    );
  }

  // ===================== GIAO DIỆN DESKTOP (>= md): SIDEBAR MỤC CHỌN + KHUNG CHI TIẾT =====================
  const defaultDesktopSection: AccountSection = customer
    ? "profile"
    : "appearance";
  const resolvedDesktopSection: AccountSection =
    activeSection && (customer || !MEMBER_ONLY_SECTIONS.has(activeSection))
      ? activeSection
      : defaultDesktopSection;

  const initialChar = customer?.fullName?.trim().charAt(0).toUpperCase() || "H";

  const sidebarGroups: Array<{
    title: string;
    items: Array<{
      id: AccountSection;
      label: string;
      icon: React.ComponentType<{ className?: string }>;
      badge?: number;
      memberOnly?: boolean;
    }>;
  }> = [
    {
      title: "Tài khoản cá nhân",
      items: [
        { id: "profile", label: "Hồ sơ cá nhân", icon: User, memberOnly: true },
        {
          id: "addresses",
          label: "Sổ địa chỉ giao hàng",
          icon: MapPin,
          badge: addresses.length,
          memberOnly: true,
        },
        {
          id: "orders",
          label: "Lịch sử đơn hàng",
          icon: Package,
          badge: orders.length,
          memberOnly: true,
        },
        { id: "password", label: "Đổi mật khẩu", icon: Lock, memberOnly: true },
      ],
    },
    {
      title: "Tùy chọn & nhà hàng",
      items: [
        { id: "appearance", label: "Giao diện hiển thị", icon: Monitor },
        { id: "shipping", label: "Khu vực & phí giao hàng", icon: Truck },
        { id: "store", label: "Thông tin nhà hàng", icon: Clock },
      ],
    },
  ];

  return (
    <div className="min-h-screen bg-background store-surface pb-20">
      <PageHeader
        breadcrumbs={[{ label: "Tài khoản & Tùy chọn" }]}
        eyebrow="TRUNG TÂM THÀNH VIÊN"
        title="Tài Khoản & Cài Đặt"
        description="Quản lý thông tin nhận món, sổ địa chỉ giao hàng, lịch sử đơn và tùy chỉnh trải nghiệm hiển thị."
      />

      <div className="mx-auto w-full max-w-7xl px-6 lg:px-8 pt-8">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-6 lg:gap-8 items-start">
          {/* CỘT TRÁI: THẺ THÀNH VIÊN & DANH SÁCH MỤC */}
          <aside className="md:col-span-4 lg:col-span-3 space-y-4 md:sticky md:top-24">
            {customer ? (
              <div className="rounded-sm border border-border/80 bg-card p-4.5 soft-card">
                <div className="flex items-center gap-3.5">
                  <span className="relative flex size-12 shrink-0 items-center justify-center rounded-sm border border-primary/30 bg-primary/10 font-serif text-xl font-semibold text-primary select-none">
                    {initialChar}
                    <span
                      aria-hidden="true"
                      className="absolute -bottom-0.5 -right-0.5 size-2.5 rounded-full bg-emerald-500 ring-2 ring-card"
                    />
                  </span>
                  <div className="min-w-0">
                    <p className="font-serif text-base font-semibold text-foreground truncate">
                      {customer.fullName}
                    </p>
                    <p className="text-xs text-muted-foreground truncate">
                      {customer.phone || customer.email}
                    </p>
                  </div>
                </div>
              </div>
            ) : (
              <div className="rounded-sm border border-border/80 bg-card p-4.5 soft-card space-y-3">
                <div>
                  <p className="font-serif text-base font-semibold text-foreground">
                    Khách vãng lai
                  </p>
                  <p className="mt-0.5 text-xs text-muted-foreground leading-relaxed">
                    Đăng nhập để đồng bộ sổ địa chỉ và xem lịch sử đơn đã đặt.
                  </p>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <Button
                    type="button"
                    size="sm"
                    onClick={() => onOpenAuth("login")}
                    className="h-9 rounded-sm text-xs font-semibold"
                  >
                    Đăng nhập
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={() => onOpenAuth("register")}
                    className="h-9 rounded-sm text-xs font-semibold"
                  >
                    Đăng ký
                  </Button>
                </div>
              </div>
            )}

            {/* Các nhóm mục điều hướng */}
            {sidebarGroups.map((group) => {
              const visibleItems = group.items.filter(
                (it) => !it.memberOnly || Boolean(customer)
              );
              if (visibleItems.length === 0) return null;

              return (
                <div key={group.title} className="space-y-1.5">
                  <p className="px-1 text-[11px] font-semibold uppercase tracking-[0.16em] text-muted-foreground">
                    {group.title}
                  </p>
                  <nav
                    aria-label={group.title}
                    className="overflow-hidden rounded-sm border border-border/80 bg-card divide-y divide-border/55 soft-card"
                  >
                    {visibleItems.map((item) => {
                      const Icon = item.icon;
                      const isActive = resolvedDesktopSection === item.id;

                      return (
                        <button
                          key={item.id}
                          type="button"
                          onClick={() => onSelectSection(item.id)}
                          className={cn(
                            "flex w-full items-center justify-between gap-2.5 px-3.5 py-2.5 text-left text-sm transition-colors cursor-pointer",
                            isActive
                              ? "border-l-2 border-l-primary bg-primary/[0.06] font-semibold text-primary"
                              : "text-foreground/85 hover:bg-secondary/45 hover:text-foreground font-medium"
                          )}
                        >
                          <span className="flex items-center gap-2.5 min-w-0">
                            <Icon
                              className={cn(
                                "size-4 shrink-0",
                                isActive
                                  ? "text-primary"
                                  : "text-muted-foreground"
                              )}
                            />
                            <span className="truncate">{item.label}</span>
                          </span>

                          {item.badge !== undefined && item.badge > 0 && (
                            <span className="rounded-full bg-secondary px-2 py-0.5 text-[11px] font-semibold text-foreground tabular-nums shrink-0">
                              {item.badge}
                            </span>
                          )}
                        </button>
                      );
                    })}
                  </nav>
                </div>
              );
            })}

            {/* Lối tắt nhanh & Đăng xuất */}
            <div className="overflow-hidden rounded-sm border border-border/80 bg-card divide-y divide-border/55 soft-card">
              <Link
                href="/track-order"
                className="flex w-full items-center gap-2.5 px-3.5 py-2.5 text-sm font-medium text-foreground/85 hover:bg-secondary/45 hover:text-foreground transition-colors"
              >
                <Search className="size-4 text-muted-foreground shrink-0" />
                <span>Tra cứu mã đơn hàng</span>
              </Link>

              <a
                href={`tel:${contactPhoneTel}`}
                className="flex w-full items-center justify-between gap-2 px-3.5 py-2.5 text-sm font-medium text-foreground/85 hover:bg-secondary/45 hover:text-foreground transition-colors"
              >
                <span className="flex items-center gap-2.5">
                  <Phone className="size-4 text-primary shrink-0" />
                  <span>Hotline</span>
                </span>
                <span className="font-mono text-xs text-muted-foreground">
                  {contactPhone}
                </span>
              </a>

              {customer && (
                <button
                  type="button"
                  onClick={() => void handleLogoutClick()}
                  disabled={isLoggingOut}
                  className="flex w-full items-center gap-2.5 px-3.5 py-2.5 text-left text-sm font-medium text-destructive hover:bg-destructive/8 transition-colors cursor-pointer disabled:opacity-60"
                >
                  {isLoggingOut ? (
                    <Loader2 className="size-4 animate-spin shrink-0" />
                  ) : (
                    <LogOut className="size-4 shrink-0" />
                  )}
                  <span>
                    {isLoggingOut ? "Đang đăng xuất..." : "Đăng xuất tài khoản"}
                  </span>
                </button>
              )}
            </div>
          </aside>

          {/* CỘT PHẢI: KHUNG NỘI DUNG MỤC ĐANG CHỌN */}
          <div className="md:col-span-8 lg:col-span-9 min-w-0">
            <SectionContent
              key={resolvedDesktopSection}
              section={resolvedDesktopSection}
              customer={customer}
              onProfileUpdated={onProfileUpdated}
              onOpenAuth={onOpenAuth}
            />
          </div>
        </div>
      </div>
    </div>
  );
}

export function AccountView() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const queryClient = useQueryClient();

  const {
    customer,
    isAuthenticated,
    isLoading,
    hasInitialized,
    setCustomer,
    logout,
  } = useAuth();

  const [redirectingTarget, setRedirectingTarget] = React.useState<
    string | null
  >(null);

  const rawTab = searchParams.get("tab");
  const activeSection: AccountSection | null = isValidSection(rawTab)
    ? rawTab
    : null;

  const rawMode = searchParams.get("mode");
  const isExplicitAuthMode =
    rawMode === "login" || rawMode === "register" || rawMode === "forgot";
  const activeAuthMode: AuthMode =
    rawMode === "register"
      ? "register"
      : rawMode === "forgot"
        ? "forgot"
        : "login";

  const safeRedirect = resolveSafeRedirectPath(searchParams.get("redirect"));

  const handleSelectSection = (section: AccountSection) => {
    useMobilePagerStore.getState().setInstantPath(null);
    router.push(`/account?tab=${section}`, { scroll: false });
  };

  const handleBackToHub = () => {
    useMobilePagerStore.getState().setInstantPath(null);
    router.replace("/account", { scroll: false });
  };

  const handleOpenAuth = (mode: AuthMode) => {
    useMobilePagerStore.getState().setInstantPath(null);
    const params = new URLSearchParams({ mode });
    if (safeRedirect) {
      params.set("redirect", safeRedirect);
    }
    router.push(`/account?${params.toString()}`);
  };

  const handleAuthModeChange = (mode: AuthMode) => {
    const params = new URLSearchParams({ mode });
    if (safeRedirect) {
      params.set("redirect", safeRedirect);
    }
    router.replace(`/account?${params.toString()}`, { scroll: false });
  };

  const handleAuthBackClick = () => {
    if (activeAuthMode === "forgot") {
      handleAuthModeChange("login");
      return;
    }
    router.push(safeRedirect || "/account");
  };

  const handleAuthSuccess = () => {
    if (safeRedirect) {
      setRedirectingTarget(safeRedirect);
      router.push(safeRedirect);
      return;
    }
    router.replace("/account", { scroll: false });
  };

  const handleLogout = async () => {
    await logout();
    queryClient.removeQueries({ queryKey: queryKeys.customerAddresses });
    queryClient.removeQueries({ queryKey: queryKeys.myOrders });
    router.replace("/account", { scroll: false });
    toast.success("Đã đăng xuất tài khoản.");
  };

  if (redirectingTarget) {
    return (
      <div className="min-h-[60vh] flex flex-col items-center justify-center px-4 text-center gap-3">
        <Loader2 className="size-6 animate-spin text-primary" />
        <p className="text-sm font-medium text-foreground">
          Đang chuyển hướng quay lại trang của bạn...
        </p>
      </div>
    );
  }

  if (!hasInitialized || (isLoading && !customer)) {
    return (
      <div className="mx-auto w-full max-w-xl md:max-w-7xl px-4 sm:px-6 lg:px-8 py-6 space-y-4">
        <Skeleton className="h-28 w-full rounded-sm" />
        <Skeleton className="h-44 w-full rounded-sm" />
        <Skeleton className="h-44 w-full rounded-sm" />
      </div>
    );
  }

  // Mở màn hình Đăng nhập / Đăng ký chuyên biệt khi có ?mode=login|register|forgot
  if ((!isAuthenticated || !customer) && isExplicitAuthMode) {
    return (
      <AccountAuthSplitView
        activeMode={activeAuthMode}
        redirectTarget={safeRedirect}
        onModeChange={handleAuthModeChange}
        onBackClick={handleAuthBackClick}
        onAuthSuccess={handleAuthSuccess}
      />
    );
  }

  return (
    <AccountCenter
      key={customer?.id ?? "guest"}
      customer={isAuthenticated ? customer : null}
      activeSection={activeSection}
      onSelectSection={handleSelectSection}
      onBackToHub={handleBackToHub}
      onOpenAuth={handleOpenAuth}
      onProfileUpdated={(updated) => setCustomer(updated)}
      onLogout={handleLogout}
    />
  );
}
