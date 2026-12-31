"use client";

import { useEffect, useRef } from "react";
import { usePathname } from "next/navigation";

type DeviceType = "mobile" | "desktop" | "tablet";
type EventType = "pageview" | "click";

function detectDeviceType(): DeviceType {
  if (typeof window === "undefined") return "desktop";
  const ua = navigator.userAgent || "";
  const isIpadOs =
    navigator.maxTouchPoints > 1 && /macintosh/i.test(ua);
  const isTabletUa =
    /ipad|tablet|playbook|silk|(android(?!.*mobile))/i.test(ua);

  if (isIpadOs || isTabletUa) {
    return "tablet";
  }

  const isMobileUa =
    /mobi|iphone|ipod|android.*mobile|windows phone/i.test(ua);
  if (isMobileUa || window.innerWidth < 768) {
    return "mobile";
  }

  return "desktop";
}

function sendTrafficEvent(deviceType: DeviceType, eventType: EventType) {
  const endpoint = "/api/orders/traffic/track";
  const payload = JSON.stringify({ deviceType, eventType });

  try {
    if (typeof navigator !== "undefined" && typeof navigator.sendBeacon === "function") {
      const blob = new Blob([payload], { type: "application/json" });
      const sent = navigator.sendBeacon(endpoint, blob);
      if (sent) return;
    }

    void fetch(endpoint, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: payload,
      keepalive: true,
    }).catch(() => undefined);
  } catch {
    // Never interrupt storefront UX if analytics fails
  }
}

export function TrafficTracker() {
  const pathname = usePathname();
  const lastTrackedPathRef = useRef<string | null>(null);
  const lastClickAtRef = useRef<number>(0);

  useEffect(() => {
    if (!pathname || lastTrackedPathRef.current === pathname) return;
    lastTrackedPathRef.current = pathname;
    sendTrafficEvent(detectDeviceType(), "pageview");
  }, [pathname]);

  useEffect(() => {
    const handleClick = (event: MouseEvent) => {
      const target = event.target as HTMLElement | null;
      if (!target) return;
      const interactive = target.closest('a, button, [role="button"]');
      if (!interactive) return;

      const now = Date.now();
      if (now - lastClickAtRef.current < 300) return;
      lastClickAtRef.current = now;

      sendTrafficEvent(detectDeviceType(), "click");
    };

    document.addEventListener("click", handleClick, { passive: true });
    return () => {
      document.removeEventListener("click", handleClick);
    };
  }, []);

  return null;
}
