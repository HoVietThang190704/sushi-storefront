import { create } from "zustand";

export interface MobileTabRoute {
  href: string;
  label: string;
}

export function getMobileTabRoutes(orderingEnabled: boolean): MobileTabRoute[] {
  const routes: MobileTabRoute[] = [
    { href: "/", label: "Trang chủ" },
    { href: "/menu", label: "Thực đơn" },
  ];
  if (orderingEnabled) {
    routes.push({ href: "/cart", label: "Giỏ hàng" });
  }
  routes.push(
    { href: "/track-order", label: "Đơn mua" },
    { href: "/account", label: "Tài khoản" }
  );
  return routes;
}

export function getMobileTabIndex(
  pathname: string,
  orderingEnabled: boolean
): number {
  const routes = getMobileTabRoutes(orderingEnabled);
  return routes.findIndex((tab) => {
    if (tab.href === "/") return pathname === "/";
    if (tab.href === "/account") {
      return (
        pathname.startsWith("/account") ||
        pathname.startsWith("/login") ||
        pathname.startsWith("/register")
      );
    }
    return pathname === tab.href || pathname.startsWith(`${tab.href}/`);
  });
}

export function isTopLevelMobileTab(
  pathname: string,
  orderingEnabled: boolean
): boolean {
  const routes = getMobileTabRoutes(orderingEnabled);
  return routes.some((tab) => tab.href === pathname);
}

interface MobilePagerState {
  /** Đường dẫn hiện tại khi người dùng đổi tab tức thì 0ms qua ViewPager */
  instantPath: string | null;
  /** Cờ bật khi đang ở chế độ Mobile Keep-Alive ViewPager */
  pagerActive: boolean;
  setInstantPath: (path: string | null) => void;
  setPagerActive: (active: boolean) => void;
}

export const useMobilePagerStore = create<MobilePagerState>((set) => ({
  instantPath: null,
  pagerActive: false,
  setInstantPath: (path) => set({ instantPath: path }),
  setPagerActive: (active) => set({ pagerActive: active }),
}));

/**
 * Đổi tab tức thì 0ms trong Mobile Keep-Alive ViewPager:
 * Cập nhật store đồng bộ + đổi URL trình duyệt qua history.pushState
 * (không kích hoạt tải lại RSC từ server).
 */
export function switchMobileTabInstant(targetHref: string): void {
  if (typeof window === "undefined") return;
  const current = window.location.pathname;
  useMobilePagerStore.getState().setInstantPath(targetHref);
  if (current !== targetHref) {
    window.history.pushState(null, "", targetHref);
  }
}
