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
  isLoading: boolean;
  visibleCount: number;
  activeCategoryParam: string | null;
  searchQuery: string;
  safeCurrentPage: number;
}

/**
 * Hook theo dõi vị trí cuộn của trang Thực đơn (cả trên Mobile ViewPager lẫn Desktop window)
 * và tự động khôi phục 0ms trước khi vẽ (useLayoutEffect) khi khách từ trang Chi tiết món quay lại.
 */
export function useMenuScrollRestore({
  rootRef,
  isMounted,
  isLoading,
  visibleCount,
  activeCategoryParam,
  searchQuery,
  safeCurrentPage,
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
      currentPage: safeCurrentPage,
      scrollTop: liveScrollTop,
    });
  }, [rootRef, activeCategoryParam, searchQuery, safeCurrentPage]);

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
        currentPage: safeCurrentPage,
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
  }, [rootRef, isMounted, activeCategoryParam, searchQuery, safeCurrentPage]);

  React.useLayoutEffect(() => {
    if (!isMounted || isLoading || visibleCount === 0) return;

    const pending = peekPendingMenuRestore(activeCategoryParam, searchQuery);
    if (!pending) return;

    const targetTop = pending.scrollTop;
    isRestoringScrollRef.current = true;
    consumePendingMenuRestore();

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
    const raf1 = window.requestAnimationFrame(() => {
      applyScroll();
      window.requestAnimationFrame(() => {
        isRestoringScrollRef.current = false;
      });
    });

    return () => {
      window.cancelAnimationFrame(raf1);
      isRestoringScrollRef.current = false;
    };
  }, [rootRef, isMounted, isLoading, visibleCount, activeCategoryParam, searchQuery]);

  return { handleBeforeNavigateDetail };
}
