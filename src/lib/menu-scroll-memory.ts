// Lưu và khôi phục vị trí cuộn + số trang "Xem thêm món" khi người dùng vào chi tiết món rồi quay lại

const STORAGE_KEY = "hanbi:menu-scroll-v1";
const MAX_AGE_MS = 30 * 60 * 1000; // 30 phút

export interface MenuScrollSnapshot {
  href: string;
  categoryParam: string | null;
  searchParam: string;
  currentPage: number;
  scrollTop: number;
  pendingRestore: boolean;
  detailDepth: number;
  updatedAt: number;
}

let memorySnapshot: MenuScrollSnapshot | null = null;
let popstateInstalled = false;

function readStorage(): MenuScrollSnapshot | null {
  if (memorySnapshot) return memorySnapshot;
  if (typeof window === "undefined") return null;
  try {
    const raw = window.sessionStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as MenuScrollSnapshot;
    if (
      !parsed ||
      typeof parsed.scrollTop !== "number" ||
      typeof parsed.currentPage !== "number"
    ) {
      return null;
    }
    memorySnapshot = parsed;
    return parsed;
  } catch {
    return null;
  }
}

function writeStorage(next: MenuScrollSnapshot | null): void {
  memorySnapshot = next;
  if (typeof window === "undefined") return;
  try {
    if (!next) {
      window.sessionStorage.removeItem(STORAGE_KEY);
    } else {
      window.sessionStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    }
  } catch {
    // Bỏ qua nếu trình duyệt chặn sessionStorage
  }
}

export function ensureMenuPopstateTracker(): void {
  if (popstateInstalled || typeof window === "undefined") return;
  popstateInstalled = true;

  window.addEventListener("popstate", () => {
    if (window.location.pathname !== "/menu") return;
    const snap = readStorage();
    if (!snap) return;
    if (Date.now() - snap.updatedAt > MAX_AGE_MS) return;

    const params = new URLSearchParams(window.location.search);
    const urlCat = params.get("category");
    const urlQ = params.get("q") || "";

    if ((snap.categoryParam ?? null) === urlCat && snap.searchParam === urlQ) {
      writeStorage({
        ...snap,
        pendingRestore: true,
        detailDepth: 0,
      });
    }
  });
}

export function updateMenuScrollPosition(params: {
  href: string;
  categoryParam: string | null;
  searchParam: string;
  currentPage: number;
  scrollTop: number;
}): void {
  const prev = readStorage();
  writeStorage({
    href: params.href,
    categoryParam: params.categoryParam,
    searchParam: params.searchParam,
    currentPage: Math.max(1, params.currentPage),
    scrollTop: Math.max(0, Math.round(params.scrollTop)),
    pendingRestore: prev?.pendingRestore ?? false,
    detailDepth: prev?.detailDepth ?? 0,
    updatedAt: Date.now(),
  });
}

export function markLeavingMenuForDetail(params: {
  href: string;
  categoryParam: string | null;
  searchParam: string;
  currentPage: number;
  scrollTop: number;
}): void {
  writeStorage({
    href: params.href,
    categoryParam: params.categoryParam,
    searchParam: params.searchParam,
    currentPage: Math.max(1, params.currentPage),
    scrollTop: Math.max(0, Math.round(params.scrollTop)),
    pendingRestore: true,
    detailDepth: 1,
    updatedAt: Date.now(),
  });
}

export function markNavigatingToRelatedDetail(): void {
  const prev = readStorage();
  if (!prev) return;
  writeStorage({
    ...prev,
    pendingRestore: true,
    detailDepth: (prev.detailDepth || 1) + 1,
    updatedAt: Date.now(),
  });
}

export function getMenuReturnTarget(): {
  canUseHistoryBack: boolean;
  href: string;
  hasSavedMenu: boolean;
} {
  const snap = readStorage();
  if (!snap || Date.now() - snap.updatedAt > MAX_AGE_MS) {
    return { canUseHistoryBack: false, href: "/menu", hasSavedMenu: false };
  }
  return {
    canUseHistoryBack: snap.detailDepth === 1,
    href: snap.href || "/menu",
    hasSavedMenu: true,
  };
}

export function prepareExplicitReturnToMenu(): void {
  const snap = readStorage();
  if (!snap || Date.now() - snap.updatedAt > MAX_AGE_MS) return;
  writeStorage({
    ...snap,
    pendingRestore: true,
    updatedAt: Date.now(),
  });
}

export function peekPendingMenuRestore(
  categoryParam: string | null,
  searchParam: string
): MenuScrollSnapshot | null {
  const snap = readStorage();
  if (!snap || !snap.pendingRestore) return null;
  if (Date.now() - snap.updatedAt > MAX_AGE_MS) {
    writeStorage(null);
    return null;
  }
  if (
    (snap.categoryParam ?? null) !== (categoryParam ?? null) ||
    snap.searchParam !== (searchParam || "")
  ) {
    return null;
  }
  return snap;
}

export function consumePendingMenuRestore(): void {
  const snap = readStorage();
  if (!snap) return;
  writeStorage({
    ...snap,
    pendingRestore: false,
    detailDepth: 0,
  });
}

export function clearMenuScrollRestore(): void {
  writeStorage(null);
}
