"use client";

import type { Coordinates } from "@/lib/geo/coords";

export type GeoErrorCode = "unsupported" | "denied" | "timeout" | "unavailable";

function geoError(code: GeoErrorCode, message: string): Error & { code: GeoErrorCode } {
  return Object.assign(new Error(message), { code });
}

/** Chỉ đúng khi người dùng thật sự từ chối quyền vị trí (không tính hết giờ / tắt GPS). */
export function isGeoPermissionDenied(error: unknown): boolean {
  return (
    typeof error === "object" &&
    error !== null &&
    (error as { code?: unknown }).code === "denied"
  );
}

const GPS_GOOD_ACCURACY_M = 100;
const GPS_REFINE_MS = 6000;
const GPS_TIMEOUT_MS = 12000;

/**
 * Lấy vị trí hiện tại. Lần định vị đầu thường thô (theo trạm/WiFi, sai số vài trăm mét – vài km),
 * nên theo dõi thêm tối đa 6 giây để lấy điểm chính xác nhất (dừng sớm khi sai số ≤ 100m).
 * Kết quả có `accuracy` (mét) để giao diện biết số km chỉ là ước tính khi GPS kém.
 */
export function getCurrentBrowserPosition(
  signal?: AbortSignal
): Promise<Coordinates> {
  return new Promise((resolve, reject) => {
    if (typeof window === "undefined" || !("geolocation" in navigator)) {
      reject(
        geoError("unsupported", "Trình duyệt của bạn không hỗ trợ định vị vị trí GPS.")
      );
      return;
    }

    if (signal?.aborted) {
      reject(new DOMException("Aborted", "AbortError"));
      return;
    }

    let best: Coordinates | null = null;
    let settled = false;
    const handles: {
      watchId?: number;
      refineTimer?: ReturnType<typeof setTimeout>;
      timeoutTimer?: ReturnType<typeof setTimeout>;
    } = {};

    const onAbort = () => {
      best = null;
      finish(new DOMException("Aborted", "AbortError"));
    };

    const finish = (error?: Error) => {
      if (settled) return;
      settled = true;
      if (handles.watchId !== undefined) {
        navigator.geolocation.clearWatch(handles.watchId);
      }
      clearTimeout(handles.refineTimer);
      clearTimeout(handles.timeoutTimer);
      signal?.removeEventListener("abort", onAbort);
      if (best) resolve(best);
      else
        reject(
          error ??
            geoError(
              "timeout",
              "Không lấy được tín hiệu GPS kịp lúc. Vui lòng thử lại hoặc xem bản đồ cửa hàng."
            )
        );
    };

    signal?.addEventListener("abort", onAbort, { once: true });

    handles.watchId = navigator.geolocation.watchPosition(
      (pos) => {
        const next: Coordinates = {
          lat: pos.coords.latitude,
          lng: pos.coords.longitude,
          accuracy: pos.coords.accuracy,
        };
        if (!best || (next.accuracy ?? Infinity) <= (best.accuracy ?? Infinity)) {
          best = next;
        }
        if ((best.accuracy ?? Infinity) <= GPS_GOOD_ACCURACY_M) {
          finish();
          return;
        }
        // Đã có điểm đầu tiên -> chờ thêm một chút để GPS chính xác hơn
        handles.refineTimer ??= setTimeout(() => finish(), GPS_REFINE_MS);
      },
      (err) => {
        if (err.code === err.PERMISSION_DENIED) {
          best = null;
          finish(
            geoError(
              "denied",
              "Bạn đã từ chối quyền truy cập vị trí. Vui lòng bật quyền vị trí trong cài đặt trình duyệt."
            )
          );
          return;
        }
        if (best) return; // đã có điểm dùng được, bỏ qua lỗi tạm thời
        if (err.code !== err.TIMEOUT) {
          finish(
            geoError(
              "unavailable",
              "Không thể xác định vị trí hiện tại. Vui lòng bật định vị thiết bị và thử lại."
            )
          );
        }
      },
      { enableHighAccuracy: true, timeout: GPS_TIMEOUT_MS, maximumAge: 0 }
    );

    if (settled) {
      navigator.geolocation.clearWatch(handles.watchId);
      return;
    }

    handles.timeoutTimer = setTimeout(() => finish(), GPS_TIMEOUT_MS);
  });
}
