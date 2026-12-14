"use client";

import * as React from "react";
import { ArrowUp } from "lucide-react";
import { usePathname } from "next/navigation";
import { useCartStore } from "@/lib/cart-store";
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

function pagerEl(): HTMLElement | null {
  if (document.documentElement.dataset.mobilePager !== "active") return null;
  const tabs = document.querySelectorAll<HTMLElement>("[data-pager-scroll]");
  for (const t of tabs) {
    if (t.getAttribute("aria-hidden") !== "true") return t;
  }
  return null;
}

export function ScrollToTopButton() {
  const pathname = usePathname();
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

  React.useEffect(() => {
    let ticking = false;

    const handleScroll = () => {
      if (!ticking) {
        window.requestAnimationFrame(() => {
          const el = pagerEl();
          setIsVisible((el ? el.scrollTop : window.scrollY) > 400);
          ticking = false;
        });
        ticking = true;
      }
    };

    // Kiểm tra vị trí hiện tại ngay khi mount
    handleScroll();

    window.addEventListener("scroll", handleScroll, { passive: true });
    // Scroll không nổi bọt: bắt ở capture để nhận cuộn của các tab ViewPager mobile
    document.addEventListener("scroll", handleScroll, { passive: true, capture: true });
    return () => {
      window.removeEventListener("scroll", handleScroll);
      document.removeEventListener("scroll", handleScroll, true);
    };
  }, []);

  const scrollToTop = () => {
    const behavior = prefersReducedMotion ? "instant" : "smooth";
    const el = pagerEl();
    if (el) {
      el.scrollTo({ top: 0, behavior });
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
        "bottom-20 right-4 sm:bottom-8 sm:right-8 size-10 sm:size-12",
        hasMenuCartBar && "bottom-34 sm:bottom-34 md:bottom-22 lg:bottom-8",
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
