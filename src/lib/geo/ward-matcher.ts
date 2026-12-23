import type { ReverseGeocodeResult } from "@/lib/geo/types";
import type { WardLocationItem } from "@/types/api.types";

const ADMIN_PREFIX =
  /^(phuong|xa|thi tran|thi xa|quan|huyen|thanh pho|tp|dac khu|khu vuc|p|q)\s+/;

/**
 * Chuẩn hoá tên đơn vị hành chính để so khớp CHÍNH XÁC:
 * "Phường 4" -> "4", "P. Bến Nghé" -> "ben nghe", "Quận 3 cũ" -> "3", "Thành phố Thủ Đức" -> "thu duc".
 */
function normalizeAdminName(value: string): string {
  let out = value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/đ/g, "d")
    .replace(/Đ/g, "D")
    .toLowerCase()
    .replace(/[.,\-/()]+/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .replace(/\bcu$/, "")
    .trim();
  for (let i = 0; i < 3; i += 1) {
    const next = out.replace(ADMIN_PREFIX, "");
    if (next === out) break;
    out = next;
  }
  return out.trim();
}

interface WardIndexEntry {
  location: WardLocationItem;
  name: string;
  formerNames: string[];
  /** Quận/huyện cũ đã chuẩn hoá: "3", "binh thanh", "hoc mon"... */
  oldDistrict: string;
}

const wardIndexCache = new WeakMap<WardLocationItem[], WardIndexEntry[]>();

/**
 * Dữ liệu backend: district = "Khu vực 3 (Quận 3 cũ)" | "Khu vực Hóc Môn (cũ)",
 * formerWards = "Phường 1, 2, 3, 5 (Quận 3)" | "Phường Bến Nghé, Nguyễn Thái Bình".
 */
function getWardIndex(locations: WardLocationItem[]): WardIndexEntry[] {
  const cached = wardIndexCache.get(locations);
  if (cached) return cached;

  const paren = (value: string) => value.match(/\(([^)]*)\)/)?.[1] ?? "";
  const index = locations.map((location) => {
    const former = location.formerWards ?? "";
    return {
      location,
      name: normalizeAdminName(location.ward),
      formerNames: former
        .replace(/\([^)]*\)/g, "")
        .split(",")
        .map(normalizeAdminName)
        .filter(Boolean),
      oldDistrict:
        normalizeAdminName(paren(former)) ||
        normalizeAdminName(paren(location.district)) ||
        normalizeAdminName(location.district.replace(/\([^)]*\)/g, "")),
    };
  });
  wardIndexCache.set(locations, index);
  return index;
}

function pickUniqueWard(
  matches: WardIndexEntry[],
  district: string,
  requireDistrict: boolean
): WardLocationItem | null {
  if (matches.length === 0) return null;
  if (district) {
    const inDistrict = matches.filter((m) => m.oldDistrict === district);
    if (inDistrict.length === 1) return inDistrict[0].location;
    if (inDistrict.length > 1) return null;
  }
  if (requireDistrict) return null;
  return matches.length === 1 ? matches[0].location : null;
}

/**
 * Khớp kết quả reverse geocode với danh sách phường/xã từ API (hỗ trợ cả tên mới & tên cũ).
 * So khớp chính xác từng tên (không dùng `includes`) để "Phường 1" không khớp nhầm "Phường 10";
 * phường đánh số bắt buộc khớp thêm quận cũ. Không chắc chắn -> trả về null (không đoán bừa).
 */
export function matchWardFromGeocode(
  geo: ReverseGeocodeResult,
  locations: WardLocationItem[]
): WardLocationItem | null {
  if (!locations.length) return null;
  const index = getWardIndex(locations);
  const district = normalizeAdminName(geo.district);

  // Ứng viên theo thứ tự tin cậy: trường ward, rồi các đoạn địa chỉ hiển thị (bỏ đoạn đầu = tên đường)
  const candidates = Array.from(
    new Set(
      [geo.ward, ...geo.displayName.split(",").slice(1)]
        .map(normalizeAdminName)
        .filter((name) => name.length > 0 && name !== district)
    )
  );

  for (const name of candidates) {
    const numeric = /^\d+[a-z]?$/.test(name);
    const hit =
      pickUniqueWard(index.filter((e) => e.name === name), district, numeric) ??
      pickUniqueWard(
        index.filter((e) => e.formerNames.includes(name)),
        district,
        numeric
      );
    if (hit) return hit;
  }

  return null;
}
