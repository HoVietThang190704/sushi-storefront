"use client";

import * as React from "react";
import { createPortal } from "react-dom";
import { useHydrated } from "@/hooks/use-hydrated";
import {
  acquireModalLayer,
  ensureOutsideFocusTracker,
  getFocusableElements,
  getLastOutsideFocusedElement,
  hasActiveModals,
  isTopmostModal,
  releaseModalLayer,
} from "@/lib/modal-layer-manager";

export interface ModalPortalProps {
  isOpen: boolean;
  onClose: () => void;
  children: React.ReactNode;
  backdropClassName?: string;
}

/**
 * Render overlay/modal trực tiếp vào `document.body` để thoát khỏi stacking context
 * `relative z-10` của `<main>`, dùng bộ đếm khóa cuộn chung (chống kẹt cuộn khi mở chồng modal),
 * đồng thời giữ vòng lặp phím `Tab` (focus trap) và khôi phục focus khi đóng.
 */
export function ModalPortal({
  isOpen,
  onClose,
  children,
  backdropClassName = "fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 bg-black/60 dark:bg-black/75 backdrop-blur-sm overscroll-none animate-in fade-in duration-200",
}: ModalPortalProps) {
  const isMounted = useHydrated();
  const portalRef = React.useRef<HTMLDivElement | null>(null);
  const modalIdRef = React.useRef<symbol | null>(null);
  const onCloseRef = React.useRef(onClose);

  React.useEffect(() => {
    ensureOutsideFocusTracker();
  }, []);

  React.useEffect(() => {
    onCloseRef.current = onClose;
  }, [onClose]);

  React.useEffect(() => {
    if (!isOpen || !isMounted) return;

    if (!modalIdRef.current) {
      modalIdRef.current = Symbol("modal-portal");
    }
    const modalId = modalIdRef.current;
    const portalEl = portalRef.current;

    const activeEl =
      document.activeElement instanceof HTMLElement
        ? document.activeElement
        : null;
    const restoreTarget =
      activeEl && (!portalEl || !portalEl.contains(activeEl))
        ? activeEl
        : getLastOutsideFocusedElement();

    acquireModalLayer(modalId);

    if (portalEl && (!activeEl || !portalEl.contains(activeEl))) {
      const focusables = getFocusableElements(portalEl);
      if (focusables.length > 0) {
        focusables[0].focus({ preventScroll: true });
      } else {
        portalEl.focus({ preventScroll: true });
      }
    }

    const handleKeyDown = (event: KeyboardEvent) => {
      if (!isTopmostModal(modalId)) return;

      if (event.key === "Escape") {
        event.preventDefault();
        onCloseRef.current();
        return;
      }

      if (event.key === "Tab") {
        const container = portalRef.current;
        if (!container) return;

        const focusables = getFocusableElements(container);
        if (focusables.length === 0) {
          event.preventDefault();
          container.focus({ preventScroll: true });
          return;
        }

        const first = focusables[0];
        const last = focusables[focusables.length - 1];
        const current = document.activeElement as HTMLElement | null;
        const isInside = current ? container.contains(current) : false;

        if (event.shiftKey) {
          if (!isInside || current === first) {
            event.preventDefault();
            last.focus();
          }
        } else if (!isInside || current === last) {
          event.preventDefault();
          first.focus();
        }
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => {
      window.removeEventListener("keydown", handleKeyDown);
      releaseModalLayer(modalId);

      if (
        restoreTarget &&
        restoreTarget.isConnected &&
        (!hasActiveModals() || restoreTarget.closest("[data-modal-portal]"))
      ) {
        restoreTarget.focus({ preventScroll: true });
      }
    };
  }, [isOpen, isMounted]);

  if (!isOpen || !isMounted || typeof document === "undefined") {
    return null;
  }

  return createPortal(
    <div
      ref={portalRef}
      data-modal-portal=""
      tabIndex={-1}
      className={backdropClassName}
      onClick={() => onCloseRef.current()}
    >
      {children}
    </div>,
    document.body
  );
}
