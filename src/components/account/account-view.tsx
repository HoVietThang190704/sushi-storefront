"use client";

import * as React from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useQueryClient } from "@tanstack/react-query";
import { Loader2, LogOut, MapPin, Package, User } from "lucide-react";
import { toast } from "sonner";
import { AccountAuthSplitView } from "@/components/account/account-auth-split-view";
import { AddressesTab } from "@/components/account/addresses-tab";
import { OrdersTab } from "@/components/account/orders-tab";
import { ProfileTab } from "@/components/account/profile-tab";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { useAuth } from "@/hooks/use-auth";
import { queryKeys } from "@/hooks/use-queries";
import type { CustomerProfile } from "@/lib/api";
import { resolveSafeRedirectPath, type AuthMode } from "@/lib/auth-store";
import { cn } from "@/lib/utils";

type AccountTab = "profile" | "addresses" | "orders";

interface AccountDashboardProps {
  customer: CustomerProfile;
  activeTab: AccountTab;
  onSelectTab: (tab: AccountTab) => void;
  onProfileUpdated: (profile: CustomerProfile) => void;
  onLogout: () => Promise<void>;
}

function AccountDashboard({
  customer,
  activeTab,
  onSelectTab,
  onProfileUpdated,
  onLogout,
}: AccountDashboardProps) {
  const [isLoggingOut, setIsLoggingOut] = React.useState(false);

  const handleLogoutClick = async () => {
    setIsLoggingOut(true);
    try {
      await onLogout();
    } finally {
      setIsLoggingOut(false);
    }
  };

  const tabs: Array<{
    id: AccountTab;
    label: string;
    mobileLabel: string;
    icon: React.ComponentType<{ className?: string }>;
  }> = [
    {
      id: "profile",
      label: "Hồ sơ cá nhân",
      mobileLabel: "Hồ sơ",
      icon: User,
    },
    {
      id: "addresses",
      label: "Sổ địa chỉ",
      mobileLabel: "Địa chỉ",
      icon: MapPin,
    },
    {
      id: "orders",
      label: "Lịch sử đơn hàng",
      mobileLabel: "Đơn hàng",
      icon: Package,
    },
  ];

  const initialChar =
    customer.fullName?.trim().charAt(0).toUpperCase() || "和";

  return (
    <div className="mx-auto w-full max-w-6xl px-3.5 py-4 pb-24 sm:px-6 sm:py-8 md:pb-12 lg:px-8 lg:py-10 space-y-4 sm:space-y-6">
      <header className="rounded-2xl border border-border/75 bg-card p-4 sm:p-6 shadow-xs">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 sm:gap-4 min-w-0">
            <div className="relative flex size-11 sm:size-13 shrink-0 items-center justify-center rounded-2xl border border-primary/30 bg-primary/10 font-serif text-lg sm:text-xl font-bold text-primary select-none">
              <span>{initialChar}</span>
              <span
                aria-hidden="true"
                className="absolute -bottom-0.5 -right-0.5 size-2.5 sm:size-3 rounded-full bg-emerald-500 ring-2 ring-card"
              />
            </div>

            <div className="min-w-0">
              <div className="inline-flex items-center gap-1.5 text-[10px] font-mono font-semibold uppercase tracking-[0.18em] text-primary">
                <span>THÀNH VIÊN • 会員</span>
              </div>
              <h1 className="font-serif text-lg sm:text-2xl font-bold tracking-tight text-foreground truncate leading-snug">
                {customer.fullName}
              </h1>
              <p className="text-xs text-muted-foreground truncate">
                {customer.email}
                {customer.phone ? (
                  <>
                    {" "}
                    • <span className="font-mono">{customer.phone}</span>
                  </>
                ) : null}
              </p>
            </div>
          </div>

          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => void handleLogoutClick()}
            disabled={isLoggingOut}
            aria-label="Đăng xuất"
            className="h-9 shrink-0 rounded-full border-border/80 bg-muted/35 px-3 sm:px-3.5 text-xs font-medium text-muted-foreground hover:border-destructive/35 hover:bg-destructive/10 hover:text-destructive"
          >
            <LogOut className="size-3.5 sm:mr-1.5" />
            <span className="hidden sm:inline">
              {isLoggingOut ? "Đang xuất..." : "Đăng xuất"}
            </span>
            <span className="sm:hidden ml-1">
              {isLoggingOut ? "..." : "Thoát"}
            </span>
          </Button>
        </div>

        <nav
          aria-label="Quản lý tài khoản"
          className="mt-4 grid grid-cols-3 gap-1 rounded-xl sm:rounded-full border border-border/60 bg-muted/45 dark:bg-background/50 p-1"
        >
          {tabs.map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => onSelectTab(tab.id)}
                className={cn(
                  "flex items-center justify-center gap-1.5 rounded-lg sm:rounded-full py-2 px-2 text-xs sm:text-sm transition-all cursor-pointer select-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/30",
                  isActive
                    ? "bg-primary text-primary-foreground font-semibold shadow-xs"
                    : "text-muted-foreground hover:text-foreground font-medium",
                )}
              >
                <Icon className="size-3.5 shrink-0" />
                <span className="sm:hidden truncate">{tab.mobileLabel}</span>
                <span className="hidden sm:inline truncate">{tab.label}</span>
              </button>
            );
          })}
        </nav>
      </header>

      {activeTab === "profile" && (
        <ProfileTab customer={customer} onProfileUpdated={onProfileUpdated} />
      )}
      {activeTab === "addresses" && <AddressesTab customer={customer} />}
      {activeTab === "orders" && <OrdersTab customerPhone={customer.phone} />}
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
  const activeTab: AccountTab =
    rawTab === "addresses" || rawTab === "orders" ? rawTab : "profile";

  const rawMode = searchParams.get("mode");
  const activeAuthMode: AuthMode =
    rawMode === "register"
      ? "register"
      : rawMode === "forgot"
        ? "forgot"
        : "login";

  const safeRedirect = resolveSafeRedirectPath(searchParams.get("redirect"));

  const handleSelectTab = (tab: AccountTab) => {
    router.replace(`/account?tab=${tab}`, { scroll: false });
  };

  const handleAuthModeChange = (mode: AuthMode) => {
    const params = new URLSearchParams({ mode });
    if (safeRedirect) {
      params.set("redirect", safeRedirect);
    }
    router.replace(`/account?${params.toString()}`, { scroll: false });
  };

  const handleBackClick = () => {
    if (activeAuthMode === "forgot") {
      handleAuthModeChange("login");
      return;
    }
    router.push(safeRedirect || "/");
  };

  const handleAuthSuccess = () => {
    if (safeRedirect) {
      setRedirectingTarget(safeRedirect);
      router.push(safeRedirect);
    }
  };

  const handleLogout = async () => {
    await logout();
    queryClient.removeQueries({ queryKey: queryKeys.customerAddresses });
    queryClient.removeQueries({ queryKey: queryKeys.myOrders });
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
      <div className="mx-auto w-full max-w-6xl flex-1 px-4 py-4 sm:px-6 sm:py-6 lg:px-8 lg:py-4 min-h-[calc(100dvh-4rem)] md:min-h-dvh flex items-center justify-center">
        <div className="w-full lg:max-w-[1040px] lg:rounded-[32px] lg:border lg:border-border/75 lg:bg-muted/30 lg:dark:bg-card/90 lg:p-3 grid grid-cols-1 lg:grid-cols-12 items-stretch">
          <div className="hidden lg:flex lg:col-span-6">
            <Skeleton className="w-full min-h-[510px] rounded-[24px]" />
          </div>
          <div className="lg:col-span-6 flex items-center justify-center w-full">
            <div className="w-full max-w-[440px] rounded-[28px] sm:rounded-[32px] border border-border/70 bg-muted/35 p-6 sm:p-8 space-y-4 lg:max-w-[470px] lg:rounded-none lg:border-0 lg:bg-transparent lg:px-6 lg:py-4">
              <div className="flex justify-between items-center">
                <Skeleton className="size-9 rounded-full" />
                <Skeleton className="h-3 w-24" />
              </div>
              <div className="space-y-2 text-center pt-1">
                <Skeleton className="size-9 mx-auto rounded-lg" />
                <Skeleton className="h-7 w-40 mx-auto" />
                <Skeleton className="h-4 w-56 mx-auto" />
              </div>
              <Skeleton className="h-11 w-full rounded-full" />
              <Skeleton className="h-11 w-full rounded-full" />
              <Skeleton className="h-11 w-full rounded-full" />
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (!isAuthenticated || !customer) {
    return (
      <AccountAuthSplitView
        activeMode={activeAuthMode}
        redirectTarget={safeRedirect}
        onModeChange={handleAuthModeChange}
        onBackClick={handleBackClick}
        onAuthSuccess={handleAuthSuccess}
      />
    );
  }

  return (
    <AccountDashboard
      key={customer.id}
      customer={customer}
      activeTab={activeTab}
      onSelectTab={handleSelectTab}
      onProfileUpdated={(updated) => setCustomer(updated)}
      onLogout={handleLogout}
    />
  );
}
