/** Chuẩn hoá chữ tiếng Việt để so khớp (bỏ dấu, bỏ tiền tố hành chính). */

export function normalizeViText(value: string): string {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/đ/g, "d")
    .replace(/Đ/g, "D")
    .toLowerCase()
    .replace(/\b(phuong|xa|thi tran|quan|huyen|thanh pho|tp\.?)\b/g, " ")
    .replace(/[.,\-/]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}
