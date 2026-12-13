/**
 * Các hàm tiện ích dùng chung cho chuẩn hóa văn bản tiếng Việt & định dạng tiền tệ.
 */

/** Chuẩn hóa chuỗi Unicode NFD -> NFC để tránh lỗi lệch dấu tiếng Việt (ví dụ: Rồ ng -> Rồng). */
export function normalizeUnicode(text: string): string {
  return text.normalize("NFC");
}

/** Chuẩn hóa đệ quy toàn bộ chuỗi trong object/array trả về từ API sang Unicode NFC. */
export function normalizeUnicodeDeep<T>(value: T): T {
  if (typeof value === "string") {
    return value.normalize("NFC") as T;
  }
  if (Array.isArray(value)) {
    return value.map((item) => normalizeUnicodeDeep(item)) as T;
  }
  if (value && typeof value === "object") {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
      out[k] = normalizeUnicodeDeep(v);
    }
    return out as T;
  }
  return value;
}

/** Chuyển giá trị giá tiền (number | string) sang số hợp lệ, mặc định 0. */
export function parsePrice(amount: number | string | null | undefined): number {
  if (typeof amount === "number") {
    return Number.isFinite(amount) ? amount : 0;
  }
  if (typeof amount === "string") {
    const parsed = parseFloat(amount);
    return Number.isFinite(parsed) ? parsed : 0;
  }
  return 0;
}

/** Định dạng tiền tệ Việt Nam (VND). */
export function formatPrice(amount: number | string): string {
  const num = parsePrice(amount);
  return new Intl.NumberFormat("vi-VN", {
    style: "currency",
    currency: "VND",
  }).format(num);
}
