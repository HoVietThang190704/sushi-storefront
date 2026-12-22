"use client";

import * as React from "react";
import { useBranches } from "@/hooks/use-queries";
import { haversineDistanceKm, type Coordinates } from "@/lib/geo/coords";
import { fetchRoadDistancesKm } from "@/lib/geo/distance";
import { geocodeAddressDetailed } from "@/lib/geo/geocode";
import { isGoogleMapsUrl, parseCoordsFromGoogleMapsInput } from "@/lib/geo/google-maps";
import type { BranchWithGeo, GeocodedAddress } from "@/lib/geo/types";
import type { StoreBranch } from "@/types/api.types";

/** GPS sai số lớn hơn mức này (mét) thì số km chỉ là ước tính. */
const COARSE_GPS_ACCURACY_M = 1000;

/** Mảng rỗng cố định: tránh tạo mảng mới mỗi lần render khi đang tải (làm memo/effect chạy lại). */
const EMPTY_BRANCHES: StoreBranch[] = [];

/**
 * Toạ độ CHÍNH XÁC của chi nhánh – lấy hoàn toàn từ API (admin nhập), theo thứ tự ưu tiên:
 * 1. `latitude`/`longitude` (nếu backend có)
 * 2. Link Google Maps trong `mapUrl` hoặc dán vào `address`
 * Không có -> tự dò từ địa chỉ chữ (số km hiện kèm "~").
 */
function getPreciseBranchCoords(branch: StoreBranch): Coordinates | null {
  if (
    typeof branch.latitude === "number" &&
    typeof branch.longitude === "number" &&
    Number.isFinite(branch.latitude) &&
    Number.isFinite(branch.longitude)
  ) {
    return { lat: branch.latitude, lng: branch.longitude };
  }

  return (
    parseCoordsFromGoogleMapsInput(branch.mapUrl) ??
    parseCoordsFromGoogleMapsInput(branch.address)
  );
}

function pointKey(c: Coordinates): string {
  return `${c.lat.toFixed(5)},${c.lng.toFixed(5)}`;
}

/**
 * Danh sách chi nhánh kèm toạ độ và khoảng cách đường bộ (chi nhánh -> khách).
 * - Chưa có kết quả đường bộ: `distancePending` (không hiện số chim bay rồi nhảy số).
 * - Đo đường bộ thất bại: dùng đường chim bay, đánh dấu `distanceIsApprox`.
 */
export function useBranchesGeo(referenceCoords?: Coordinates | null) {
  const { data: branches = EMPTY_BRANCHES, isLoading } = useBranches();
  const [geocodedMap, setGeocodedMap] = React.useState<
    Record<string, GeocodedAddress>
  >({});
  // giá trị null = đã đo nhưng thất bại
  const [roadDistanceMap, setRoadDistanceMap] = React.useState<
    Record<string, number | null>
  >({});

  // Tự dò toạ độ từ địa chỉ chữ cho chi nhánh chưa có toạ độ (khớp số nhà = chính xác)
  React.useEffect(() => {
    const missing = branches.filter(
      (b) =>
        !getPreciseBranchCoords(b) &&
        Boolean(b.address?.trim()) &&
        !isGoogleMapsUrl(b.address)
    );
    if (missing.length === 0) return;

    const controller = new AbortController();
    Promise.all(
      missing.map(async (branch) => {
        const result = await geocodeAddressDetailed(
          branch.address,
          controller.signal
        );
        return [branch.id, result] as const;
      })
    ).then((entries) => {
      if (controller.signal.aborted) return;
      const valid = entries.filter(
        (entry): entry is readonly [string, GeocodedAddress] => entry[1] !== null
      );
      if (valid.length > 0) {
        setGeocodedMap((prev) => ({
          ...prev,
          ...Object.fromEntries(valid),
        }));
      }
    });

    return () => controller.abort();
  }, [branches]);

  const resolvedCoordsList = React.useMemo(() => {
    return branches.map((branch) => {
      const precise = getPreciseBranchCoords(branch);
      const geocoded = geocodedMap[branch.id];
      return {
        branch,
        coords:
          precise ??
          (geocoded ? { lat: geocoded.lat, lng: geocoded.lng } : null),
        // Khớp đúng số nhà trên bản đồ cũng được coi là chính xác (không hiện "~")
        coordsPrecise: precise !== null || geocoded?.exact === true,
      };
    });
  }, [branches, geocodedMap]);

  const distanceKeyOf = React.useCallback(
    (branchCoords: Coordinates) =>
      referenceCoords
        ? `${pointKey(branchCoords)}->${pointKey(referenceCoords)}`
        : "",
    [referenceCoords]
  );

  // Đo đường bộ (1 request OSRM cho tất cả chi nhánh chưa đo)
  React.useEffect(() => {
    if (!referenceCoords) return;
    const toMeasure = resolvedCoordsList.filter(
      (item): item is (typeof resolvedCoordsList)[number] & { coords: Coordinates } =>
        item.coords !== null && !(distanceKeyOf(item.coords) in roadDistanceMap)
    );
    if (toMeasure.length === 0) return;

    const controller = new AbortController();
    fetchRoadDistancesKm(
      referenceCoords,
      toMeasure.map((item) => item.coords),
      controller.signal
    ).then((distances) => {
      if (controller.signal.aborted) return;
      setRoadDistanceMap((prev) => {
        const next = { ...prev };
        toMeasure.forEach((item, idx) => {
          next[distanceKeyOf(item.coords)] = distances[idx];
        });
        return next;
      });
    });

    return () => controller.abort();
  }, [referenceCoords, resolvedCoordsList, roadDistanceMap, distanceKeyOf]);

  const branchesWithGeo = React.useMemo<BranchWithGeo[]>(() => {
    const isCoarseGps =
      (referenceCoords?.accuracy ?? 0) > COARSE_GPS_ACCURACY_M;

    const mapped = resolvedCoordsList.map(
      ({ branch, coords, coordsPrecise }): BranchWithGeo => {
        if (!referenceCoords || !coords) {
          return {
            ...branch,
            coords,
            coordsPrecise,
            distanceKm: null,
            distanceIsApprox: false,
            distancePending: false,
          };
        }

        const key = distanceKeyOf(coords);
        const measured = key in roadDistanceMap;
        const roadKm = roadDistanceMap[key];
        const roadFailed = measured && roadKm === null;

        return {
          ...branch,
          coords,
          coordsPrecise,
          distanceKm: !measured
            ? null
            : roadKm ?? haversineDistanceKm(referenceCoords, coords),
          distanceIsApprox: !coordsPrecise || isCoarseGps || roadFailed,
          distancePending: !measured,
        };
      }
    );

    // Chỉ sắp xếp khi MỌI chi nhánh đã đo xong – tránh danh sách nhảy thứ tự lúc khách đang bấm
    if (referenceCoords && !mapped.some((b) => b.distancePending)) {
      return [...mapped].sort((a, b) => {
        const distA = a.distanceKm ?? Number.POSITIVE_INFINITY;
        const distB = b.distanceKm ?? Number.POSITIVE_INFINITY;
        return distA - distB;
      });
    }

    return mapped;
  }, [resolvedCoordsList, roadDistanceMap, referenceCoords, distanceKeyOf]);

  const nearestBranch = React.useMemo(() => {
    if (!referenceCoords) return null;
    return (
      branchesWithGeo.find((b) => b.coords !== null && b.distanceKm !== null) ||
      null
    );
  }, [referenceCoords, branchesWithGeo]);

  return {
    branchesWithGeo,
    nearestBranch,
    isLoading,
  };
}
