import { normalizeViText } from "@/lib/geo/text";

const CITY_SEGMENT = /^(ho chi minh|hcm|tphcm|sai gon)$/;

/**
 * Ghép địa chỉ giao hàng: "số nhà, tên đường" + phường + quận + TP. Hồ Chí Minh.
 * Bỏ qua phần nào đã có sẵn trong ô địa chỉ (VD địa chỉ cũ lưu kèm phường/thành phố) để không bị lặp.
 * So khớp theo TỪNG ĐOẠN (tách bởi dấu phẩy) để "Phường 1" không bị coi là trùng với "120/1 ...".
 */
export function buildFullDeliveryAddress(
  street: string,
  ward: string,
  district: string
): string {
  // Bỏ đoạn thành phố có sẵn để luôn đặt "TP. Hồ Chí Minh" ở cuối (sau phường, quận)
  const parts = street
    .split(",")
    .map((segment) => segment.trim())
    .filter((segment) => segment && !CITY_SEGMENT.test(normalizeViText(segment)));
  const existing = new Set(parts.map((segment) => normalizeViText(segment)));

  for (const part of [ward, district]) {
    const clean = part.trim();
    if (clean && !existing.has(normalizeViText(clean))) parts.push(clean);
  }
  parts.push("TP. Hồ Chí Minh");
  return parts.join(", ");
}

/** Ghép các phần địa chỉ (bỏ trùng); dự phòng bằng `display_name` của bản đồ. */
export function formatFullVietnameseAddress(
  parts: Array<string | undefined | null>,
  fallbackDisplayName?: string
): string {
  const deduped: string[] = [];
  const seen = new Set<string>();

  for (const raw of parts) {
    const clean = (raw || "").trim();
    if (!clean) continue;
    const key = clean.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    deduped.push(clean);
  }

  if (deduped.length >= 2) {
    return deduped.join(", ");
  }

  if (fallbackDisplayName) {
    const stripped = fallbackDisplayName
      .split(",")
      .map((s) => s.trim())
      .filter(
        (s) =>
          Boolean(s) &&
          !/^\d{5,6}$/.test(s) &&
          !/^(việt nam|vietnam)$/i.test(s)
      );
    if (stripped.length > 0) {
      return stripped.join(", ");
    }
  }

  return deduped.join(", ");
}
