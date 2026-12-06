"use client";

import * as React from "react";
import { createPortal } from "react-dom";

const emptySubscribe = () => () => {};

interface ModalPortalProps {
  isOpen: boolean;
  onClose: () => void;
  children: React.ReactNode;
  backdropClassName?: string;
}

/**
 * Render overlay/modal trực tiếp vào `document.body` để thoát khỏi stacking context
 * `relative z-10` của `<main>`, đồng thời khóa cuộn cả `<html>` và `<body>`.
 */
export function ModalPortal({
  isOpen,
  onClose,
  children,
  backdropClassName = "fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 bg-black/60 dark:bg-black/75 backdrop-blur-sm overscroll-none animate-in fade-in duration-200",
}: ModalPortalProps) {
  const isMounted = React.useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false
  );
  const onCloseRef = React.useRef(onClose);

  React.useEffect(() => {
    onCloseRef.current = onClose;
  }, [onClose]);

  React.useEffect(() => {
    if (!isOpen) return;

    const htmlEl = document.documentElement;
    const bodyEl = document.body;

    const previousHtmlOverflow = htmlEl.style.overflow;
    const previousHtmlOverscroll = htmlEl.style.overscrollBehavior;
    const previousBodyOverflow = bodyEl.style.overflow;
    const previousBodyOverscroll = bodyEl.style.overscrollBehavior;
    const previousBodyPaddingRight = bodyEl.style.paddingRight;

    const scrollbarWidth = window.innerWidth - htmlEl.clientWidth;

    htmlEl.style.overflow = "hidden";
    htmlEl.style.overscrollBehavior = "none";
    bodyEl.style.overflow = "hidden";
    bodyEl.style.overscrollBehavior = "none";
    if (scrollbarWidth > 0) {
      bodyEl.style.paddingRight = `${scrollbarWidth}px`;
    }

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        onCloseRef.current();
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => {
      htmlEl.style.overflow = previousHtmlOverflow;
      htmlEl.style.overscrollBehavior = previousHtmlOverscroll;
      bodyEl.style.overflow = previousBodyOverflow;
      bodyEl.style.overscrollBehavior = previousBodyOverscroll;
      bodyEl.style.paddingRight = previousBodyPaddingRight;
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [isOpen]);

  if (!isOpen || !isMounted || typeof document === "undefined") {
    return null;
  }

  return createPortal(
    <div className={backdropClassName} onClick={() => onCloseRef.current()}>
      {children}
    </div>,
    document.body
  );
}
