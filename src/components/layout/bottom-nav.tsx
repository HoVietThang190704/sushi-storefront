"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Home,
  UtensilsCrossed,
  ShoppingBag,
  Package,
  User,
} from "lucide-react";
import { useCartStore } from "@/lib/cart-store";
import { useAuth } from "@/hooks/use-auth";
import { useStoreConfig } from "@/hooks/use-store-config";
import { useScrollDirection } from "@/hooks/use-scroll-direction";
import {
  getMobileTabIndex,
  switchMobileTabInstant,
  useMobilePagerStore,
} from "@/lib/mobile-tabs";
import { cn } from "@/lib/utils";

interface NavTab {
  label: string;
  href: string;
  icon: React.ComponentType<{ className?: string }>;
  authStatus?: boolean;
  isCart?: boolean;
}

export function BottomNav() {
  const routerPathname = usePathname();
  const router = useRouter();
  const isScrollVisible = useScrollDirection({ threshold: 12 });
  const { isAuthenticated } = useAuth();
  const { customerOrderingEnabled } = useStoreConfig();

  const instantPath = useMobilePagerStore((s) => s.instantPath);
  const pagerActive = useMobilePagerStore((s) => s.pagerActive);
  const pathname = instantPath ?? routerPathname;

  const isMounted = React.useSyncExternalStore(
    () => () => {},
    () => true,
    () => false
  );

  const totalItems = useCartStore((state) => state.totalItems());
  const orderingEnabled = !isMounted || customerOrderingEnabled;

  const tabs: NavTab[] = React.useMemo(() => {
    const base: NavTab[] = [
      { label: "Trang chủ", href: "/", icon: Home },
      { label: "Thực đơn", href: "/menu", icon: UtensilsCrossed },
    ];
    if (orderingEnabled) {
      base.push({
        label: "Giỏ hàng",
        href: "/cart",
        icon: ShoppingBag,
        isCart: true,
      });
    }
    base.push(
      { label: "Đơn mua", href: "/track-order", icon: Package },
      { label: "Tài khoản", href: "/account", icon: User, authStatus: true }
    );
    return base;
  }, [orderingEnabled]);

  const activeIndex = getMobileTabIndex(pathname, orderingEnabled);

  const isMinimalFlow =
    pathname === "/checkout" ||
    pathname === "/order-success" ||
    (pathname === "/cart" && isMounted && totalItems > 0) ||
    (pathname.startsWith("/menu/") && pathname !== "/menu") ||
    (isMounted && pathname === "/account" && !isAuthenticated);

  if (isMinimalFlow) {
    return null;
  }

  const slotWidthPercent = 100 / tabs.length;
  const isVisible = pagerActive || isScrollVisible;

  return (
    <nav
      suppressHydrationWarning
      aria-label="Điều hướng chính trên di động"
      className={cn(
        "fixed bottom-0 inset-x-0 z-40 md:hidden",
        "bg-card/95 backdrop-blur-md border-t border-primary/20",
        "shadow-[0_-4px_20px_rgba(0,0,0,0.08)] dark:shadow-[0_-4px_25px_rgba(0,0,0,0.4)]",
        "transition-transform duration-300 ease-in-out will-change-transform",
        "pb-[max(env(safe-area-inset-bottom,0px),0.35rem)] px-1",
        !isVisible && "translate-y-full pointer-events-none"
      )}
    >
      <div
        className={cn(
          "relative grid items-center max-w-md mx-auto",
          tabs.length === 5 ? "grid-cols-5" : "grid-cols-4"
        )}
      >
        {/* Đèn spotlight hình nón nhạt dịu trượt mượt 0ms (và dính theo ngón tay khi vuốt) */}
        {activeIndex >= 0 && (
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-y-0 left-0 z-0 flex justify-center overflow-visible will-change-transform transition-transform duration-320 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none"
            style={{
              width: `${slotWidthPercent}%`,
              transform: `translate3d(calc((${activeIndex} + var(--pager-drag-ratio, 0)) * 100%), 0, 0)`,
            }}
          >
            <svg
              viewBox="0 0 100 64"
              preserveAspectRatio="none"
              className="h-full w-full max-w-[84px] overflow-visible"
            >
              <defs>
                <linearGradient id="nav-spot-cone" x1="50%" y1="0%" x2="50%" y2="100%">
                  <stop offset="0%" stopColor="var(--primary)" stopOpacity="0.18" />
                  <stop offset="35%" stopColor="var(--primary)" stopOpacity="0.06" />
                  <stop offset="78%" stopColor="var(--primary)" stopOpacity="0.02" />
                  <stop offset="100%" stopColor="var(--primary)" stopOpacity="0" />
                </linearGradient>
                <linearGradient id="nav-spot-ray" x1="50%" y1="0%" x2="50%" y2="100%">
                  <stop offset="0%" stopColor="var(--primary)" stopOpacity="0.11" />
                  <stop offset="65%" stopColor="var(--primary)" stopOpacity="0.025" />
                  <stop offset="100%" stopColor="var(--primary)" stopOpacity="0" />
                </linearGradient>
                <radialGradient id="nav-spot-floor" cx="50%" cy="50%" r="50%">
                  <stop offset="0%" stopColor="var(--primary)" stopOpacity="0.07" />
                  <stop offset="70%" stopColor="var(--primary)" stopOpacity="0.02" />
                  <stop offset="100%" stopColor="var(--primary)" stopOpacity="0" />
                </radialGradient>
              </defs>

              <polygon points="40,2 60,2 96,62 4,62" fill="url(#nav-spot-cone)" />
              <polygon points="44,2 50,2 34,62 18,62" fill="url(#nav-spot-ray)" />
              <polygon points="48,2 52,2 58,62 42,62" fill="url(#nav-spot-ray)" />
              <polygon points="50,2 56,2 82,62 66,62" fill="url(#nav-spot-ray)" />
              <ellipse cx="50" cy="61" rx="44" ry="3.5" fill="url(#nav-spot-floor)" />
              <ellipse
                cx="50"
                cy="2"
                rx="9.5"
                ry="1.7"
                fill="var(--primary)"
                opacity="0.78"
              />
              <ellipse
                cx="50"
                cy="1.8"
                rx="6.5"
                ry="0.9"
                fill="#fff"
                opacity="0.7"
              />
            </svg>
          </div>
        )}

        {tabs.map((tab, idx) => {
          const Icon = tab.icon;
          const isActive = idx === activeIndex;

          return (
            <Link
              key={tab.href}
              href={tab.href}
              prefetch={true}
              onPointerDown={() => {
                if (!pagerActive) {
                  router.prefetch(tab.href);
                }
              }}
              onClick={(e) => {
                if (
                  e.metaKey ||
                  e.ctrlKey ||
                  e.shiftKey ||
                  e.altKey ||
                  e.button !== 0
                ) {
                  return;
                }
                if (tab.href === pathname) {
                  e.preventDefault();
                  return;
                }
                if (pagerActive) {
                  e.preventDefault();
                  switchMobileTabInstant(tab.href);
                }
              }}
              className={cn(
                "relative z-10 flex flex-col items-center justify-center pt-2 pb-1.5 transition-colors duration-200 select-none active:scale-95",
                isActive
                  ? "text-primary font-semibold"
                  : "text-muted-foreground hover:text-foreground font-medium"
              )}
            >
              <div
                className={cn(
                  "relative flex items-center justify-center transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)]",
                  isActive && "-translate-y-0.5 scale-105"
                )}
              >
                <Icon
                  className={cn(
                    "size-5 transition-all duration-200",
                    isActive ? "stroke-[2.15]" : "stroke-[1.6]"
                  )}
                />

                {tab.isCart && isMounted && totalItems > 0 && (
                  <span className="absolute -top-1.5 -right-2 flex min-w-4 h-4 px-1 items-center justify-center rounded-full bg-primary text-[10px] font-bold text-primary-foreground leading-none shadow-xs">
                    {totalItems > 99 ? "99+" : totalItems}
                  </span>
                )}

                {tab.authStatus && isMounted && isAuthenticated && (
                  <span
                    aria-hidden="true"
                    className="absolute -top-0.5 -right-1.5 size-2 rounded-full bg-[var(--matcha)] ring-2 ring-card"
                  />
                )}
              </div>

              <span
                className={cn(
                  "text-[11px] mt-1 tracking-tight leading-none transition-transform duration-200",
                  isActive ? "scale-[1.02]" : "scale-100"
                )}
              >
                {tab.label}
              </span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
