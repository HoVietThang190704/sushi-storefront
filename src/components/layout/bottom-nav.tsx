"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import {
  Home,
  UtensilsCrossed,
  // Package,
  Bell,
  User,
} from "lucide-react";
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
}

const TABS: NavTab[] = [
  { label: "Trang chủ", href: "/", icon: Home },
  { label: "Thực đơn", href: "/menu", icon: UtensilsCrossed },
  // Tạm ẩn mục Tra cứu đơn theo yêu cầu:
  // { label: "Đơn mua", href: "/track-order", icon: Package },
  { label: "Thông báo", href: "/notifications", icon: Bell },
  { label: "Tài khoản", href: "/account", icon: User, authStatus: true },
];

export function BottomNav() {
  const routerPathname = usePathname();
  const router = useRouter();
  const searchParams = useSearchParams();
  const isScrollVisible = useScrollDirection({ threshold: 12 });
  const { isAuthenticated } = useAuth();
  const { customerOrderingEnabled } = useStoreConfig();

  const instantPath = useMobilePagerStore((s) => s.instantPath);
  const pagerActive = useMobilePagerStore((s) => s.pagerActive);
  const pathname = instantPath ?? routerPathname;
  const authModeParam =
    !instantPath || instantPath === routerPathname
      ? searchParams.get("mode")
      : null;

  const isMounted = React.useSyncExternalStore(
    () => () => {},
    () => true,
    () => false
  );

  const orderingEnabled = !isMounted || customerOrderingEnabled;
  const activeIndex = getMobileTabIndex(pathname, orderingEnabled);

  // Đo chiều cao thật của BottomNav để các thanh nổi (giỏ hàng) bám sát ngay phía trên
  const navRef = React.useRef<HTMLElement | null>(null);
  React.useEffect(() => {
    const el = navRef.current;
    const root = document.documentElement;
    if (!el) {
      root.style.removeProperty("--bottom-nav-h");
      return;
    }
    const update = () =>
      root.style.setProperty("--bottom-nav-h", `${el.offsetHeight}px`);
    update();
    const ro = new ResizeObserver(update);
    ro.observe(el);
    return () => {
      ro.disconnect();
      root.style.removeProperty("--bottom-nav-h");
    };
    // Nav mount/unmount phụ thuộc isMinimalFlow (xem bên dưới) nên liệt kê các đầu vào của nó.
  }, [pathname, isMounted, isAuthenticated, authModeParam]);

  const isMinimalFlow =
    pathname === "/cart" ||
    pathname === "/checkout" ||
    pathname === "/order-success" ||
    (pathname.startsWith("/menu/") && pathname !== "/menu") ||
    (isMounted &&
      !isAuthenticated &&
      (pathname === "/login" ||
        pathname === "/register" ||
        (pathname === "/account" && Boolean(authModeParam))));

  if (isMinimalFlow) {
    return null;
  }

  const slotWidthPercent = 100 / TABS.length;
  const isVisible = pagerActive || isScrollVisible;

  return (
    <nav
      ref={navRef}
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
      {/* Đổi từ grid-cols-5 sang grid-cols-4 khi tạm ẩn tab Đơn mua (/track-order) */}
      <div className="relative grid grid-cols-4 items-center max-w-md mx-auto">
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

        {TABS.map((tab, idx) => {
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
                "relative z-10 flex flex-col items-center justify-center pt-2.5 pb-2 transition-colors duration-200 select-none active:scale-95",
                isActive
                  ? "text-primary font-bold"
                  : "text-foreground/75 hover:text-foreground font-semibold"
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
                    "size-[22px] transition-all duration-200",
                    isActive ? "stroke-[2.25]" : "stroke-[1.75]"
                  )}
                />

                {tab.authStatus && isMounted && isAuthenticated && (
                  <span
                    aria-hidden="true"
                    className="absolute -top-0.5 -right-1.5 size-2 rounded-full bg-[var(--matcha)] ring-2 ring-card"
                  />
                )}
              </div>

              <span
                className={cn(
                  "text-xs mt-1 tracking-tight leading-none transition-transform duration-200",
                  isActive ? "scale-[1.03]" : "scale-100"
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
