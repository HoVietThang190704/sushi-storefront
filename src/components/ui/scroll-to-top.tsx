"use client";

import * as React from "react";
import { ArrowUp } from "lucide-react";
import { usePathname } from "next/navigation";
import { useCartStore } from "@/lib/cart-store";
import { useMobilePagerStore } from "@/lib/mobile-tabs";
import { cn } from "@/lib/utils";

function subscribeReducedMotion(callback: () => void) {
  if (typeof window === "undefined" || !window.matchMedia) {
    return () => {};
  }
  const mql = window.matchMedia("(prefers-reduced-motion: reduce)");
  mql.addEventListener("change", callback);
  return () => mql.removeEventListener("change", callback);
}

function getReducedMotionSnapshot() {
  if (typeof window === "undefined" || !window.matchMedia) {
    return false;
  }
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

function getServerSnapshot() {
  return false;
}

export function ScrollToTopButton() {
  const routerPathname = usePathname();
  const instantPath = useMobilePagerStore((s) => s.instantPath);
  const pagerActive = useMobilePagerStore((s) => s.pagerActive);
  const pathname = instantPath ?? routerPathname;
  const isMinimalMobile =
    pathname === "/cart" ||
    pathname === "/checkout" ||
    pathname === "/order-success";
  const isHydrated = React.useSyncExternalStore(
    () => () => {},
    () => true,
    () => false
  );
  const hasCartItems = useCartStore((state) => state.items.length > 0);
  const hasMenuCartBar = pathname === "/menu" && isHydrated && hasCartItems;
  const [isVisible, setIsVisible] = React.useState(false);

  const prefersReducedMotion = React.useSyncExternalStore(
    subscribeReducedMotion,
    getReducedMotionSnapshot,
    getServerSnapshot
  );

  const getActivePagerContainer = React.useCallback((): HTMLElement | null => {
    if (typeof document === "undefined" || !pagerActive) return null;
    return document.querySelector<HTMLElement>(
      '[data-mobile-tab-scroll="active"]'
    );
  }, [pagerActive]);

  React.useEffect(() => {
    let ticking = false;

    const updateVisibility = () => {
      const pagerEl = getActivePagerContainer();
      const scrollTop = pagerEl ? pagerEl.scrollTop : window.scrollY;
      setIsVisible(scrollTop > 400);
    };

    const handleScroll = () => {
      if (!ticking) {
        window.requestAnimationFrame(() => {
          updateVisibility();
          ticking = false;
        });
        ticking = true;
      }
    };

    // Kiểm tra vị trí hiện tại ngay khi mount hoặc đổi tab
    updateVisibility();

    window.addEventListener("scroll", handleScroll, { passive: true });
    document.addEventListener("scroll", handleScroll, {
      passive: true,
      capture: true,
    });
    return () => {
      window.removeEventListener("scroll", handleScroll);
      document.removeEventListener("scroll", handleScroll, { capture: true });
    };
  }, [getActivePagerContainer, pathname]);

  const scrollToTop = () => {
    const behavior = prefersReducedMotion ? "instant" : "smooth";
    const pagerEl = getActivePagerContainer();
    if (pagerEl) {
      pagerEl.scrollTo({ top: 0, behavior });
      return;
    }
    window.scrollTo({ top: 0, behavior });
  };

  return (
    <button
      type="button"
      onClick={scrollToTop}
      aria-label="Cuộn về đầu trang"
      tabIndex={isVisible ? 0 : -1}
      className={cn(
        "fixed z-40 flex items-center justify-center rounded-full transition-all duration-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 active:scale-95",
        "bottom-[calc(var(--bottom-nav-h,58px)+1rem)] right-4 sm:bottom-8 sm:right-8 size-10 sm:size-12",
        hasMenuCartBar &&
          "bottom-[calc(var(--bottom-nav-h,58px)+4.75rem)] sm:bottom-[calc(var(--bottom-nav-h,58px)+4.75rem)] md:bottom-22 lg:bottom-8",
        "bg-card/75 sm:bg-card/90 text-foreground backdrop-blur-md border border-border/80 shadow-lg shadow-black/10 dark:shadow-black/40 hover:bg-primary hover:text-primary-foreground hover:border-primary/50 dark:hover:bg-primary dark:hover:text-primary-foreground",
        isMinimalMobile && "bottom-6 right-6 hidden sm:flex",
        isVisible
          ? "opacity-100 translate-y-0 pointer-events-auto"
          : "opacity-0 translate-y-4 pointer-events-none"
      )}
    >
      <ArrowUp className="size-5 sm:size-5.5 stroke-[2.25]" />
    </button>
  );
}
