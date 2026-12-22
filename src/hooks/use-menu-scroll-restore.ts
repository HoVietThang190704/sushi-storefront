"use client";

import * as React from "react";
import {
  consumePendingMenuRestore,
  ensureMenuPopstateTracker,
  markLeavingMenuForDetail,
  peekPendingMenuRestore,
  updateMenuScrollPosition,
} from "@/lib/menu-scroll-memory";

export interface UseMenuScrollRestoreOptions {
  rootRef: React.RefObject<HTMLDivElement | null>;
  isMounted: boolean;
  /** Danh sách ảo đã gắn vào DOM với chiều cao thật (tránh cuộn sớm khi chiều cao còn 0px). */
  isReady?: boolean;
  isLoading: boolean;
  visibleCount: number;
  activeCategoryParam: string | null;
  searchQuery: string;
}

/**
 * Hook theo dõi vị trí cuộn của trang Thực đơn (cả trên Mobile ViewPager lẫn Desktop window)
 * và tự động khôi phục 0ms trước khi vẽ (useLayoutEffect) khi khách từ trang Chi tiết món quay lại.
 */
export function useMenuScrollRestore({
  rootRef,
  isMounted,
  isReady = true,
  isLoading,
  visibleCount,
  activeCategoryParam,
  searchQuery,
}: UseMenuScrollRestoreOptions) {
  const isRestoringScrollRef = React.useRef(false);

  const handleBeforeNavigateDetail = React.useCallback(() => {
    if (typeof window === "undefined") return;
    const pagerEl = rootRef.current?.closest<HTMLElement>("[data-pager-scroll]");
    const liveScrollTop = pagerEl ? pagerEl.scrollTop : window.scrollY;
    const currentHref = `${window.location.pathname}${window.location.search}`;

    markLeavingMenuForDetail({
      href: currentHref,
      categoryParam: activeCategoryParam,
      searchParam: searchQuery,
      scrollTop: liveScrollTop,
    });
  }, [rootRef, activeCategoryParam, searchQuery]);

  React.useEffect(() => {
    ensureMenuPopstateTracker();
  }, []);

  React.useEffect(() => {
    if (!isMounted || typeof window === "undefined") return;

    const pagerEl = rootRef.current?.closest<HTMLElement>("[data-pager-scroll]");
    const target: HTMLElement | Window = pagerEl ?? window;
    let rafId = 0;

    const saveNow = () => {
      rafId = 0;
      if (isRestoringScrollRef.current) return;
      if (peekPendingMenuRestore(activeCategoryParam, searchQuery)) {
        return;
      }
      const top = pagerEl ? pagerEl.scrollTop : window.scrollY;
      updateMenuScrollPosition({
        href: `${window.location.pathname}${window.location.search}`,
        categoryParam: activeCategoryParam,
        searchParam: searchQuery,
        scrollTop: top,
      });
    };

    const onScroll = () => {
      if (isRestoringScrollRef.current || rafId !== 0) return;
      rafId = window.requestAnimationFrame(saveNow);
    };

    target.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      target.removeEventListener("scroll", onScroll);
      if (rafId !== 0) window.cancelAnimationFrame(rafId);
    };
  }, [rootRef, isMounted, activeCategoryParam, searchQuery]);

  React.useLayoutEffect(() => {
    if (!isMounted || !isReady || isLoading || visibleCount === 0) return;

    const pending = peekPendingMenuRestore(activeCategoryParam, searchQuery);
    if (!pending) return;

    const targetTop = pending.scrollTop;
    isRestoringScrollRef.current = true;

    const applyScroll = () => {
      const pagerEl =
        rootRef.current?.closest<HTMLElement>("[data-pager-scroll]");
      if (pagerEl) {
        pagerEl.scrollTop = targetTop;
      } else {
        window.scrollTo({ top: targetTop, behavior: "instant" });
      }
    };

    applyScroll();
    let raf2 = 0;
    const raf1 = window.requestAnimationFrame(() => {
      applyScroll();
      // Chỉ xoá cờ chờ sau khi đã áp dụng vị trí cuộn trên danh sách thật (an toàn với Strict Mode)
      consumePendingMenuRestore();
      raf2 = window.requestAnimationFrame(() => {
        isRestoringScrollRef.current = false;
      });
    });

    return () => {
      window.cancelAnimationFrame(raf1);
      if (raf2 !== 0) window.cancelAnimationFrame(raf2);
      isRestoringScrollRef.current = false;
    };
  }, [
    rootRef,
    isMounted,
    isReady,
    isLoading,
    visibleCount,
    activeCategoryParam,
    searchQuery,
  ]);

  return { handleBeforeNavigateDetail };
}
