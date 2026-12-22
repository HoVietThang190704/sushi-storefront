import { coordsKey, type Coordinates } from "@/lib/geo/coords";
import type { BranchWithGeo } from "@/lib/geo/types";

const roadDistanceCache = new Map<string, number>();

export function formatDistanceKm(km: number | null | undefined): string {
  if (km === null || km === undefined || Number.isNaN(km)) return "";
  if (km < 1) {
    return `${Math.max(50, Math.round((km * 1000) / 10) * 10)} m`;
  }
  return `${km.toFixed(1).replace(".", ",")} km`;
}

/**
 * Chuỗi khoảng cách hiển thị cho 1 chi nhánh: "~" = số ước tính, "…" = đang đo đường bộ,
 * rỗng = chưa có vị trí khách / không đo được.
 */
export function formatBranchDistance(
  branch: Pick<BranchWithGeo, "distanceKm" | "distanceIsApprox" | "distancePending"> | null | undefined,
  userCoords: Coordinates | null | undefined
): string {
  if (!userCoords || !branch) return "";
  if (branch.distancePending) return "…";
  if (branch.distanceKm === null) return "";
  return `${branch.distanceIsApprox ? "~" : ""}${formatDistanceKm(branch.distanceKm)}`;
}

const OSRM_TIMEOUT_MS = 6000;

/**
 * Đo khoảng cách đường bộ thực tế (km) TỪ các chi nhánh TỚI khách (đúng chiều shipper đi,
 * vì đường một chiều làm 2 chiều chênh nhau đáng kể) qua OSRM `table` – 1 request cho tất cả.
 * Trả về mảng cùng thứ tự `branches`; null nếu không đo được (mất mạng, quá 6 giây...).
 */
export async function fetchRoadDistancesKm(
  customer: Coordinates,
  branches: Coordinates[],
  signal?: AbortSignal
): Promise<Array<number | null>> {
  const pairKey = (branch: Coordinates) =>
    `${coordsKey(branch)}->${coordsKey(customer)}`;
  const results: Array<number | null> = branches.map(
    (b) => roadDistanceCache.get(pairKey(b)) ?? null
  );

  const missingIdx = branches
    .map((_, idx) => idx)
    .filter((idx) => results[idx] === null);
  if (missingIdx.length === 0) return results;

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), OSRM_TIMEOUT_MS);
  const onOuterAbort = () => controller.abort();
  signal?.addEventListener("abort", onOuterAbort);

  try {
    // Điểm 0 = khách (đích), điểm 1..n = chi nhánh (xuất phát)
    const points = [customer, ...missingIdx.map((idx) => branches[idx])]
      .map((c) => `${c.lng},${c.lat}`)
      .join(";");
    const sources = missingIdx.map((_, i) => i + 1).join(";");
    const url = `https://router.project-osrm.org/table/v1/driving/${points}?sources=${sources}&destinations=0&annotations=distance`;
    const res = await fetch(url, {
      signal: controller.signal,
      headers: { Accept: "application/json" },
    });
    if (!res.ok) return results;
    const data = (await res.json()) as { distances?: Array<Array<number | null>> };
    const rows = data.distances;
    if (!Array.isArray(rows)) return results;

    missingIdx.forEach((branchIdx, i) => {
      const meters = rows[i]?.[0];
      if (typeof meters === "number" && Number.isFinite(meters) && meters > 0) {
        const km = meters / 1000;
        roadDistanceCache.set(pairKey(branches[branchIdx]), km);
        results[branchIdx] = km;
      }
    });
  } catch {
    // Mất mạng / quá thời gian / bị huỷ -> phía gọi dùng đường chim bay (đánh dấu ước tính)
  } finally {
    clearTimeout(timer);
    signal?.removeEventListener("abort", onOuterAbort);
  }
  return results;
}
