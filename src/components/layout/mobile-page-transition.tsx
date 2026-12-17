"use client";

import * as React from "react";
import dynamic from "next/dynamic";
import { usePathname } from "next/navigation";
import { useQueryClient } from "@tanstack/react-query";
import { useStoreConfig } from "@/hooks/use-store-config";
import { queryKeys } from "@/hooks/use-queries";
import { fetchCategories, fetchProducts } from "@/lib/api";
import {
  getMobileTabIndex,
  getMobileTabRoutes,
  isTopLevelMobileTab,
  switchMobileTabInstant,
  useMobilePagerStore,
} from "@/lib/mobile-tabs";
import { HomeContent } from "@/components/home/home-content";
import { Footer } from "@/components/layout/footer";
import { MenuView } from "@/components/menu/menu-view";
import { cn } from "@/lib/utils";
import { Skeleton } from "@/components/ui/skeleton";

// Bộ nhớ vị trí cuộn của từng tab trong Mobile ViewPager khi tạm rời sang trang con (/menu/[slug], /cart...)
const mobilePagerScrollMemory = new Map<string, number>();

function TabSkeleton() {
  return (
    <div className="p-4 space-y-4">
      <Skeleton className="h-7 w-40 rounded-sm bg-secondary/80" />
      <Skeleton className="h-10 w-full rounded-sm bg-secondary/80" />
      <div className="grid grid-cols-2 gap-3 pt-2">
        <Skeleton className="aspect-[4/3] w-full rounded-md bg-secondary/80" />
        <Skeleton className="aspect-[4/3] w-full rounded-md bg-secondary/80" />
      </div>
    </div>
  );
}

// Tạm ẩn tab Tra cứu đơn trên Mobile ViewPager:
// const TrackOrderView = dynamic(
//   () =>
//     import("@/components/track-order/track-order-view").then(
//       (m) => m.TrackOrderView
//     ),
//   { loading: () => <TabSkeleton /> }
// );
const NotificationsView = dynamic(
  () =>
    import("@/components/notifications/notifications-view").then(
      (m) => m.NotificationsView
    ),
  { loading: () => <TabSkeleton /> }
);
const AccountView = dynamic(
  () => import("@/components/account/account-view").then((m) => m.AccountView),
  { loading: () => <TabSkeleton /> }
);

function hasHorizontalScrollableAncestor(
  target: EventTarget | null,
  stopAt: HTMLElement | null
): boolean {
  let el = target instanceof HTMLElement ? target : null;
  while (el && el !== stopAt && el !== document.body) {
    const tag = el.tagName;
    if (
      tag === "INPUT" ||
      tag === "TEXTAREA" ||
      tag === "SELECT" ||
      el.hasAttribute("data-no-swipe") ||
      el.getAttribute("role") === "dialog"
    ) {
      return true;
    }
    if (el.scrollWidth > el.clientWidth + 4) {
      const overflowX = window.getComputedStyle(el).overflowX;
      if (overflowX === "auto" || overflowX === "scroll") {
        return true;
      }
    }
    el = el.parentElement;
  }
  return false;
}

function subscribeMobileMedia(cb: () => void) {
  const mql = window.matchMedia("(max-width: 767px)");
  mql.addEventListener("change", cb);
  return () => mql.removeEventListener("change", cb);
}

function getIsMobileSnapshot(): boolean {
  return window.matchMedia("(max-width: 767px)").matches;
}

export function MobilePageTransition({
  children,
}: {
  children: React.ReactNode;
}) {
  const routerPathname = usePathname();
  const queryClient = useQueryClient();
  const { customerOrderingEnabled } = useStoreConfig();

  const isMobile = React.useSyncExternalStore(
    subscribeMobileMedia,
    getIsMobileSnapshot,
    () => false
  );

  const isMounted = React.useSyncExternalStore(
    () => () => {},
    () => true,
    () => false
  );

  const orderingEnabled = !isMounted || customerOrderingEnabled;
  const instantPath = useMobilePagerStore((s) => s.instantPath);
  const setInstantPath = useMobilePagerStore((s) => s.setInstantPath);
  const setPagerActive = useMobilePagerStore((s) => s.setPagerActive);

  // Đồng bộ instantPath khi Next.js router đổi sang route khác (ví dụ bấm link con hoặc back)
  React.useEffect(() => {
    setInstantPath(null);
  }, [routerPathname, setInstantPath]);

  // Đồng bộ khi người dùng bấm nút Back / Forward của trình duyệt trên Mobile
  React.useEffect(() => {
    const onPopState = () => {
      const next = window.location.pathname;
      if (isTopLevelMobileTab(next, orderingEnabled)) {
        setInstantPath(next);
      } else {
        setInstantPath(null);
      }
    };
    window.addEventListener("popstate", onPopState);
    return () => window.removeEventListener("popstate", onPopState);
  }, [orderingEnabled, setInstantPath]);

  const effectivePath = instantPath ?? routerPathname;
  const isTopTab = isTopLevelMobileTab(effectivePath, orderingEnabled);
  const isPagerMode = isMounted && isMobile && isTopTab;

  const tabs = React.useMemo(
    () => getMobileTabRoutes(orderingEnabled),
    [orderingEnabled]
  );

  const activeIndex = Math.max(
    0,
    getMobileTabIndex(effectivePath, orderingEnabled)
  );

  // Thông báo trạng thái ViewPager ra store & document để khóa cuộn nền và ẩn Footer ngoài
  React.useEffect(() => {
    setPagerActive(isPagerMode);
    if (isPagerMode) {
      document.documentElement.dataset.mobilePager = "active";
    } else {
      delete document.documentElement.dataset.mobilePager;
    }
    return () => {
      setPagerActive(false);
      delete document.documentElement.dataset.mobilePager;
    };
  }, [isPagerMode, setPagerActive]);

  // Keep-Alive: Chỉ mount tab khi người dùng truy cập (tránh mount đồng loạt cả 5 trang lúc mới vào)
  const [mountedTabs, setMountedTabs] = React.useState<Record<string, boolean>>(
    () => ({ [effectivePath]: true })
  );

  const currentTabHref = tabs[activeIndex]?.href;
  if (currentTabHref && !mountedTabs[currentTabHref]) {
    setMountedTabs((prev) =>
      prev[currentTabHref] ? prev : { ...prev, [currentTabHref]: true }
    );
  }

  // Chỉ làm ấm nhẹ cache dữ liệu thực đơn khi trình duyệt rảnh (không mount 4 DOM tab ẩn)
  const hasWarmedRef = React.useRef(false);
  React.useEffect(() => {
    if (!isPagerMode || hasWarmedRef.current) return;
    hasWarmedRef.current = true;

    const warmQueries = () => {
      void queryClient
        .prefetchQuery({
          queryKey: queryKeys.categories,
          queryFn: fetchCategories,
          staleTime: 60_000,
          retry: false,
        })
        .catch(() => {});
      void queryClient
        .prefetchQuery({
          queryKey: queryKeys.products(),
          queryFn: () => fetchProducts(),
          staleTime: 60_000,
          retry: false,
        })
        .catch(() => {});
    };

    if ("requestIdleCallback" in window) {
      const id = window.requestIdleCallback(warmQueries, { timeout: 1500 });
      return () => window.cancelIdleCallback(id);
    }
    const timer = setTimeout(warmQueries, 600);
    return () => clearTimeout(timer);
  }, [isPagerMode, queryClient]);

  // Ref thanh trượt & trạng thái kéo tay trực tiếp 120fps (không gây re-render khi đang vuốt)
  const trackRef = React.useRef<HTMLDivElement | null>(null);
  const dragStateRef = React.useRef<{
    startX: number;
    startY: number;
    startTime: number;
    lastDx: number;
    lock: "none" | "horizontal" | "vertical";
    blocked: boolean;
    width: number;
  } | null>(null);

  const setSpotlightDragOffset = React.useCallback((ratio: number | null) => {
    if (ratio === null) {
      document.documentElement.style.removeProperty("--pager-drag-ratio");
    } else {
      document.documentElement.style.setProperty(
        "--pager-drag-ratio",
        String(ratio)
      );
    }
  }, []);

  const handleTouchStart = React.useCallback(
    (e: React.TouchEvent<HTMLDivElement>) => {
      if (!isPagerMode || e.touches.length !== 1) return;
      if (
        document.body.style.overflow === "hidden" ||
        document.body.hasAttribute("data-scroll-locked")
      ) {
        return;
      }

      const touch = e.touches[0];
      dragStateRef.current = {
        startX: touch.clientX,
        startY: touch.clientY,
        startTime: Date.now(),
        lastDx: 0,
        lock: "none",
        blocked: hasHorizontalScrollableAncestor(e.target, trackRef.current),
        width: window.innerWidth || 390,
      };
    },
    [isPagerMode]
  );

  const handleTouchMove = React.useCallback(
    (e: React.TouchEvent<HTMLDivElement>) => {
      const st = dragStateRef.current;
      const track = trackRef.current;
      if (!st || st.blocked || !track || e.touches.length !== 1) return;

      const touch = e.touches[0];
      const dx = touch.clientX - st.startX;
      const dy = touch.clientY - st.startY;

      if (st.lock === "none") {
        if (Math.abs(dx) < 8 && Math.abs(dy) < 8) return;
        if (Math.abs(dx) > Math.abs(dy) * 1.15) {
          st.lock = "horizontal";
          track.style.transition = "none";
        } else {
          st.lock = "vertical";
          return;
        }
      }

      if (st.lock !== "horizontal") return;

      // Hiệu ứng đàn hồi nhẹ khi kéo vượt biên tab đầu / cuối
      const atLeftEdge = activeIndex === 0 && dx > 0;
      const atRightEdge = activeIndex === tabs.length - 1 && dx < 0;
      const effectiveDx = atLeftEdge || atRightEdge ? dx * 0.24 : dx;
      st.lastDx = effectiveDx;

      const basePercent = -(activeIndex * 100);
      track.style.transform = `translate3d(calc(${basePercent}% + ${effectiveDx}px), 0, 0)`;

      // Đèn spotlight trên BottomNav trượt theo đúng ngón tay
      const ratio = -effectiveDx / st.width;
      setSpotlightDragOffset(ratio);
    },
    [activeIndex, tabs.length, setSpotlightDragOffset]
  );

  const handleTouchEnd = React.useCallback(() => {
    const st = dragStateRef.current;
    const track = trackRef.current;
    dragStateRef.current = null;
    setSpotlightDragOffset(null);

    if (!st || !track || st.lock !== "horizontal") return;

    const dt = Math.max(1, Date.now() - st.startTime);
    const velocity = Math.abs(st.lastDx) / dt;
    const shouldSwitch =
      Math.abs(st.lastDx) > st.width * 0.24 ||
      (velocity > 0.35 && Math.abs(st.lastDx) > 34);

    // Khôi phục transition mượt để thả tay ra trang tự lướt về đích
    track.style.transition =
      "transform 320ms cubic-bezier(0.22, 1, 0.36, 1)";

    let targetIdx = activeIndex;
    if (shouldSwitch) {
      if (st.lastDx < 0 && activeIndex < tabs.length - 1) {
        targetIdx = activeIndex + 1;
      } else if (st.lastDx > 0 && activeIndex > 0) {
        targetIdx = activeIndex - 1;
      }
    }

    track.style.transform = `translate3d(-${targetIdx * 100}%, 0, 0)`;

    if (targetIdx !== activeIndex) {
      switchMobileTabInstant(tabs[targetIdx].href);
    }
  }, [activeIndex, tabs, setSpotlightDragOffset]);

  // Khôi phục vị trí cuộn cho các tab (ngoài /menu đã tự khôi phục kèm phân trang) khi quay lại ViewPager
  React.useLayoutEffect(() => {
    if (!isPagerMode || !currentTabHref || currentTabHref === "/menu") return;
    const savedTop = mobilePagerScrollMemory.get(currentTabHref);
    if (!savedTop || savedTop <= 0) return;

    const track = trackRef.current;
    const activeScrollEl = track?.querySelector<HTMLElement>(
      '[data-mobile-tab-scroll="active"]'
    );
    if (activeScrollEl) {
      activeScrollEl.scrollTop = savedTop;
    }
  }, [isPagerMode, currentTabHref]);

  // Desktop hoặc trang chi tiết con (/menu/[slug], /checkout, /order-success): giữ nguyên Next.js Router
  if (!isPagerMode) {
    return <div className="flex flex-1 flex-col">{children}</div>;
  }

  const renderTabContent = (href: string) => {
    if (!mountedTabs[href] && href !== currentTabHref) {
      return <TabSkeleton />;
    }
    switch (href) {
      case "/":
        return (
          <>
            <HomeContent />
            <Footer forceVisibleInPager />
          </>
        );
      case "/menu":
        return (
          <React.Suspense fallback={<TabSkeleton />}>
            <MenuView />
          </React.Suspense>
        );
      // case "/track-order":
      //   return (
      //     <React.Suspense fallback={<TabSkeleton />}>
      //       <TrackOrderView />
      //     </React.Suspense>
      //   );
      case "/notifications":
        return <NotificationsView />;
      case "/account":
        return (
          <React.Suspense fallback={<TabSkeleton />}>
            <AccountView />
          </React.Suspense>
        );
      default:
        return null;
    }
  };

  return (
    <div
      className="relative flex-1 min-h-0 w-full overflow-hidden"
      onTouchStart={handleTouchStart}
      onTouchMove={handleTouchMove}
      onTouchEnd={handleTouchEnd}
      onTouchCancel={handleTouchEnd}
    >
      <div
        ref={trackRef}
        className="absolute inset-0 flex will-change-transform transition-transform duration-320 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none"
        style={{
          transform: `translate3d(-${activeIndex * 100}%, 0, 0)`,
        }}
      >
        {tabs.map((tab, idx) => {
          const isCurrent = idx === activeIndex;
          return (
            <div
              key={tab.href}
              aria-hidden={!isCurrent}
              inert={!isCurrent}
              data-pager-scroll
              data-mobile-tab-scroll={isCurrent ? "active" : "inactive"}
              onScroll={(e) => {
                if (tab.href !== "/menu") {
                  mobilePagerScrollMemory.set(
                    tab.href,
                    e.currentTarget.scrollTop
                  );
                }
              }}
              className={cn(
                "min-h-0 w-full shrink-0 overflow-y-auto overflow-x-hidden overscroll-y-contain touch-pan-y [-webkit-overflow-scrolling:touch]",
                tab.href !== "/" && tab.href !== "/cart" && tab.href !== "/menu" && "pb-[calc(4.5rem+env(safe-area-inset-bottom,0px))]"
              )}
            >
              {renderTabContent(tab.href)}
            </div>
          );
        })}
      </div>
    </div>
  );
}

