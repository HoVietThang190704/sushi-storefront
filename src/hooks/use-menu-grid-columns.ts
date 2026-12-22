"use client";

import * as React from "react";

const LG_QUERY = "(min-width: 1024px)";
const MD_QUERY = "(min-width: 768px)";

function subscribe(callback: () => void) {
  if (typeof window === "undefined") return () => {};
  const lg = window.matchMedia(LG_QUERY);
  const md = window.matchMedia(MD_QUERY);
  lg.addEventListener("change", callback);
  md.addEventListener("change", callback);
  return () => {
    lg.removeEventListener("change", callback);
    md.removeEventListener("change", callback);
  };
}

function getColumns(customerOrderingEnabled: boolean): number {
  if (typeof window === "undefined") return 2;
  if (window.matchMedia(LG_QUERY).matches) {
    return customerOrderingEnabled ? 3 : 4;
  }
  if (window.matchMedia(MD_QUERY).matches) return 3;
  return 2;
}

/** Số cột của lưới món – khớp với class `grid-cols-*` trong `getMenuGridClass`. */
export function useMenuGridColumns(customerOrderingEnabled: boolean): number {
  return React.useSyncExternalStore(
    subscribe,
    () => getColumns(customerOrderingEnabled),
    () => 2
  );
}
