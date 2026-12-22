"use client";

import * as React from "react";
import { usePathname } from "next/navigation";
import { useMobilePagerStore } from "@/lib/mobile-tabs";

/** Cuộn ít hơn mức này (px) thì bỏ qua – tránh thanh điều hướng giật khi tay rung nhẹ. */
const SCROLL_THRESHOLD = 12;
/** Ở sát đầu trang luôn hiện thanh điều hướng. */
const TOP_ZONE = 25;
const ACTIVE_TAB_SELECTOR = '[data-mobile-tab-scroll="active"]';

/*
 * Store dùng chung cho mọi component cần biết hướng cuộn (BottomNav, thanh giỏ hàng...):
 * chỉ gắn MỘT bộ listener cuộn dù có nhiều nơi dùng, gỡ khi không còn ai dùng.
 * Lưu route đang bị ẩn (thay vì boolean) để chuyển tab / route là tự hiện lại.
 */
let hiddenOnRoute: string | null = null;
let currentRoute = "";
let lastScrollY = 0;
let activeScroller: HTMLElement | null = null;
let ticking = false;
let detach: (() => void) | null = null;
const listeners = new Set<() => void>();

function setHiddenOnRoute(next: string | null) {
  if (next === hiddenOnRoute) return;
  hiddenOnRoute = next;
  listeners.forEach((listener) => listener());
}

/** Lấy lại khung cuộn đang hoạt động (tab hiện tại trong ViewPager, hoặc cửa sổ). */
function resetBaseline() {
  activeScroller = document.querySelector<HTMLElement>(ACTIVE_TAB_SELECTOR);
  lastScrollY = activeScroller ? activeScroller.scrollTop : window.scrollY;
}

function processScrollTop(scrollY: number) {
  ticking = false;
  if (scrollY <= TOP_ZONE) {
    setHiddenOnRoute(null);
    lastScrollY = scrollY;
    return;
  }
  const diff = scrollY - lastScrollY;
  if (Math.abs(diff) < SCROLL_THRESHOLD) return;
  setHiddenOnRoute(diff > 0 ? currentRoute : null);
  lastScrollY = scrollY;
}

function scheduleUpdate(scrollY: number) {
  if (ticking) return;
  ticking = true;
  window.requestAnimationFrame(() => processScrollTop(scrollY));
}

function attachListeners(): () => void {
  resetBaseline();

  const onWindowScroll = () => {
    if (document.documentElement.dataset.mobilePager === "active") return;
    scheduleUpdate(window.scrollY);
  };

  // Scroll không nổi bọt -> bắt ở pha capture để nghe được khung cuộn của từng tab
  const onCaptureScroll = (e: Event) => {
    const target = e.target;
    if (!(target instanceof HTMLElement)) return;
    if (target.getAttribute("data-mobile-tab-scroll") !== "active") return;

    if (activeScroller !== target) {
      // Vừa chuyển sang tab khác -> lấy mốc mới và hiện lại thanh điều hướng
      activeScroller = target;
      lastScrollY = target.scrollTop;
      setHiddenOnRoute(null);
      return;
    }
    scheduleUpdate(target.scrollTop);
  };

  window.addEventListener("scroll", onWindowScroll, { passive: true });
  document.addEventListener("scroll", onCaptureScroll, {
    passive: true,
    capture: true,
  });
  return () => {
    window.removeEventListener("scroll", onWindowScroll);
    document.removeEventListener("scroll", onCaptureScroll, true);
  };
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  detach ??= attachListeners();
  return () => {
    listeners.delete(listener);
    if (listeners.size === 0 && detach) {
      detach();
      detach = null;
    }
  };
}

function setRoute(route: string) {
  if (route === currentRoute) return;
  currentRoute = route;
  resetBaseline();
}

/**
 * Hướng cuộn để tự ẩn / hiện thanh điều hướng & thanh giỏ hàng:
 * cuộn xuống -> false (ẩn); cuộn lên hoặc ở sát đầu trang -> true (hiện).
 * Hỗ trợ cả cuộn cửa sổ (desktop / trang con) và cuộn trong tab của Mobile ViewPager.
 */
export function useScrollDirection(): boolean {
  const routerPathname = usePathname();
  const instantPath = useMobilePagerStore((s) => s.instantPath);
  const activeRoute = instantPath ?? routerPathname;

  React.useEffect(() => {
    setRoute(activeRoute);
  }, [activeRoute]);

  const hidden = React.useSyncExternalStore(
    subscribe,
    () => hiddenOnRoute,
    () => null
  );
  return hidden !== activeRoute;
}
