// Định nghĩa các mục (section) của trang Tài khoản & hàm tiện ích dùng chung

export type AccountSection =
  | "profile"
  | "addresses"
  | "orders"
  | "password"
  | "appearance"
  | "shipping"
  | "store";

export const SECTION_TITLES: Record<AccountSection, string> = {
  profile: "Hồ sơ cá nhân",
  addresses: "Sổ địa chỉ giao hàng",
  orders: "Lịch sử đơn hàng",
  password: "Đổi mật khẩu",
  appearance: "Giao diện hiển thị",
  shipping: "Khu vực & phí giao hàng",
  store: "Thông tin nhà hàng",
};

/** Các mục chỉ dành cho thành viên đã đăng nhập */
export const MEMBER_ONLY_SECTIONS: ReadonlySet<AccountSection> = new Set([
  "profile",
  "addresses",
  "orders",
  "password",
]);

export function isValidSection(raw: string | null): raw is AccountSection {
  return (
    raw === "profile" ||
    raw === "addresses" ||
    raw === "orders" ||
    raw === "password" ||
    raw === "appearance" ||
    raw === "shipping" ||
    raw === "store"
  );
}
