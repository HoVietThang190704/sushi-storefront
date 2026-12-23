"use client";

import * as React from "react";
import { useBranchesGeo } from "@/hooks/use-branches-geo";
import type { WardLocationItem } from "@/lib/api";
import { getCurrentBrowserPosition, isGeoPermissionDenied } from "@/lib/geo/browser-location";
import type { Coordinates } from "@/lib/geo/coords";
import { reverseGeocodeCoords } from "@/lib/geo/reverse-geocode";
import { matchWardFromGeocode } from "@/lib/geo/ward-matcher";

/**
 * Sai số GPS lớn hơn mức này (mét) thì KHÔNG tự chọn phường / tự điền đường: vị trí đoán theo
 * IP / WiFi (hay gặp trên máy tính) có thể lệch vài km -> điền sai còn tệ hơn để khách tự nhập.
 */
const AUTO_WARD_MAX_ACCURACY_M = 500;

interface UseBranchPickerOptions {
  locations: WardLocationItem[];
  /** Phường giao hàng hiện tại – GPS chỉ tự chọn khi CHƯA có phường (VD chưa chọn từ sổ địa chỉ). */
  currentWard: string;
  onWardDetected: (ward: string, district: string) => void;
  /** Ô "Số nhà, tên đường" hiện tại – chỉ tự điền khi ô đang trống. */
  currentStreet: string;
  /** Chỉ phần đứng TRƯỚC phường ("124 Man Thiện") – phường đã nằm ở ô riêng. */
  onStreetDetected: (street: string) => void;
}

/**
 * Trạng thái popup chọn chi nhánh + vị trí khách.
 *
 * Việc lấy GPS và dò phường chạy ở đây (không nằm trong popup) để khách bấm chọn cửa hàng
 * ngay – popup đóng – thì vị trí vẫn được lấy xong, km vẫn hiện và phường vẫn được chọn.
 * Ô "Số nhà, tên đường" chỉ điền phần trước phường ("124 Man Thiện"); OSM hay thiếu số nhà
 * nên nhiều khi chỉ có tên đường – khách gõ thêm số nhà.
 */
export function useBranchPicker({
  locations,
  currentWard,
  onWardDetected,
  currentStreet,
  onStreetDetected,
}: UseBranchPickerOptions) {
  const [isOpen, setIsOpen] = React.useState(false);
  const [userCoords, setUserCoords] = React.useState<Coordinates | null>(null);
  const [isLocating, setIsLocating] = React.useState(false);
  const [hasDeniedGps, setHasDeniedGps] = React.useState(false);

  const { branchesWithGeo } = useBranchesGeo(userCoords);

  // Luôn đọc giá trị mới nhất khi kết quả GPS trả về (có thể vài giây sau khi bấm)
  const latestRef = React.useRef({
    locations,
    currentWard,
    onWardDetected,
    currentStreet,
    onStreetDetected,
  });
  React.useEffect(() => {
    latestRef.current = {
      locations,
      currentWard,
      onWardDetected,
      currentStreet,
      onStreetDetected,
    };
  });

  const abortRef = React.useRef<AbortController | null>(null);
  React.useEffect(() => () => abortRef.current?.abort(), []);

  const requestLocation = React.useCallback(async () => {
    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;
    setIsLocating(true);
    setHasDeniedGps(false);

    try {
      const coords = await getCurrentBrowserPosition(controller.signal);
      if (controller.signal.aborted) return;
      setUserCoords(coords);
      setIsLocating(false);

      if ((coords.accuracy ?? 0) > AUTO_WARD_MAX_ACCURACY_M) return;
      // Đã có cả phường lẫn địa chỉ (VD chọn từ sổ địa chỉ) -> không đụng tới
      const before = latestRef.current;
      if (before.currentWard && before.currentStreet.trim()) return;

      const geo = await reverseGeocodeCoords(coords, controller.signal);
      if (controller.signal.aborted) return;

      // Đọc lại: khách có thể đã tự chọn / tự gõ trong lúc chờ
      const latest = latestRef.current;
      if (!latest.currentWard) {
        const matched = matchWardFromGeocode(geo, latest.locations);
        if (matched) latest.onWardDetected(matched.ward, matched.district);
      }
      if (!latest.currentStreet.trim() && geo.streetAddress) {
        latest.onStreetDetected(geo.streetAddress);
      }
    } catch (error) {
      if (controller.signal.aborted) return;
      // Từ chối quyền -> hiện hướng dẫn bật lại; GPS tắt / hết giờ -> im lặng, khách bấm thử lại
      if (isGeoPermissionDenied(error)) setHasDeniedGps(true);
    } finally {
      if (abortRef.current === controller) setIsLocating(false);
    }
  }, []);

  const openPicker = React.useCallback(() => {
    setIsOpen(true);
    if (!userCoords && !hasDeniedGps && !isLocating) {
      void requestLocation();
    }
  }, [userCoords, hasDeniedGps, isLocating, requestLocation]);

  const closePicker = React.useCallback(() => setIsOpen(false), []);

  return {
    isOpen,
    openPicker,
    closePicker,
    userCoords,
    isLocating,
    hasDeniedGps,
    requestLocation,
    branchesWithGeo,
  };
}

/** Chi nhánh có giao tới phường này không (phường không có trong danh sách -> coi như không). */
export function branchServesWard(
  locations: WardLocationItem[],
  ward: string,
  branchId: string
): boolean {
  const info = locations.find((loc) => loc.ward === ward);
  return Boolean(
    info?.isSupported && info.supportedBranches.some((b) => b.id === branchId)
  );
}
