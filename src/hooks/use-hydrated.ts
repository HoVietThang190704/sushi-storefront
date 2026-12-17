"use client";

import * as React from "react";

const emptySubscribe = () => () => {};

/**
 * Trả về `false` khi SSR / bước hydrate đầu tiên và `true` sau khi đã mount trên client,
 * giúp tránh lỗi hydration mismatch mà không cần `useEffect` + `setState`.
 */
export function useHydrated(): boolean {
  return React.useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false
  );
}
