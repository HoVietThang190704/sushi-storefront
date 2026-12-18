// Quản lý ngăn xếp khóa cuộn (scroll lock) dùng chung & truy vết focus cho hệ thống Modal

const FOCUSABLE_SELECTOR = [
  "a[href]",
  "button:not(:disabled)",
  "input:not(:disabled):not([type='hidden'])",
  "select:not(:disabled)",
  "textarea:not(:disabled)",
  "[tabindex]:not([tabindex='-1'])",
].join(", ");

interface SavedScrollStyles {
  htmlOverflow: string;
  htmlOverscroll: string;
  bodyOverflow: string;
  bodyOverscroll: string;
  bodyPaddingRight: string;
  hadScrollLockedAttr: boolean;
}

const activeModalStack: symbol[] = [];
let savedScrollStyles: SavedScrollStyles | null = null;
let lastOutsideFocusedElement: HTMLElement | null = null;
let focusTrackerInitialized = false;

export function ensureOutsideFocusTracker(): void {
  if (focusTrackerInitialized || typeof document === "undefined") return;
  focusTrackerInitialized = true;

  document.addEventListener(
    "focusin",
    (event) => {
      const target = event.target;
      if (
        target instanceof HTMLElement &&
        !target.closest("[data-modal-portal]")
      ) {
        lastOutsideFocusedElement = target;
      }
    },
    true
  );
}

export function getLastOutsideFocusedElement(): HTMLElement | null {
  return lastOutsideFocusedElement;
}

export function hasActiveModals(): boolean {
  return activeModalStack.length > 0;
}

export function acquireModalLayer(id: symbol): void {
  if (typeof document === "undefined" || typeof window === "undefined") return;

  if (activeModalStack.length === 0) {
    const htmlEl = document.documentElement;
    const bodyEl = document.body;
    const scrollbarWidth = window.innerWidth - htmlEl.clientWidth;

    savedScrollStyles = {
      htmlOverflow: htmlEl.style.overflow,
      htmlOverscroll: htmlEl.style.overscrollBehavior,
      bodyOverflow: bodyEl.style.overflow,
      bodyOverscroll: bodyEl.style.overscrollBehavior,
      bodyPaddingRight: bodyEl.style.paddingRight,
      hadScrollLockedAttr: bodyEl.hasAttribute("data-scroll-locked"),
    };

    htmlEl.style.overflow = "hidden";
    htmlEl.style.overscrollBehavior = "none";
    bodyEl.style.overflow = "hidden";
    bodyEl.style.overscrollBehavior = "none";
    bodyEl.setAttribute("data-scroll-locked", "true");
    if (scrollbarWidth > 0) {
      bodyEl.style.paddingRight = `${scrollbarWidth}px`;
    }
  }

  if (!activeModalStack.includes(id)) {
    activeModalStack.push(id);
  }
}

export function releaseModalLayer(id: symbol): void {
  const index = activeModalStack.indexOf(id);
  if (index !== -1) {
    activeModalStack.splice(index, 1);
  }

  if (
    activeModalStack.length === 0 &&
    savedScrollStyles &&
    typeof document !== "undefined"
  ) {
    const htmlEl = document.documentElement;
    const bodyEl = document.body;

    htmlEl.style.overflow = savedScrollStyles.htmlOverflow;
    htmlEl.style.overscrollBehavior = savedScrollStyles.htmlOverscroll;
    bodyEl.style.overflow = savedScrollStyles.bodyOverflow;
    bodyEl.style.overscrollBehavior = savedScrollStyles.bodyOverscroll;
    bodyEl.style.paddingRight = savedScrollStyles.bodyPaddingRight;
    if (!savedScrollStyles.hadScrollLockedAttr) {
      bodyEl.removeAttribute("data-scroll-locked");
    }
    savedScrollStyles = null;
  }
}

export function isTopmostModal(id: symbol): boolean {
  return (
    activeModalStack.length > 0 &&
    activeModalStack[activeModalStack.length - 1] === id
  );
}

export function getFocusableElements(root: HTMLElement): HTMLElement[] {
  return Array.from(root.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR)).filter(
    (el) =>
      !el.hasAttribute("disabled") &&
      el.getAttribute("aria-hidden") !== "true" &&
      el.getClientRects().length > 0
  );
}
