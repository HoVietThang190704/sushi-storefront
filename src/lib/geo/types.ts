import type { StoreBranch } from "@/types/api.types";
import type { Coordinates } from "@/lib/geo/coords";

export interface BranchWithGeo extends StoreBranch {
  coords: Coordinates | null;
  /** true nếu toạ độ chính xác (config / API / link Google Maps); false nếu tự dò từ địa chỉ chữ. */
  coordsPrecise: boolean;
  /** Km đường bộ từ chi nhánh tới khách (dự phòng: đường chim bay). */
  distanceKm: number | null;
  /** Số km chỉ là ước tính (toạ độ dò gần đúng, GPS kém, hoặc đo đường bộ thất bại). */
  distanceIsApprox: boolean;
  /** Đang chờ kết quả đo đường bộ. */
  distancePending: boolean;
}

export interface ReverseGeocodeResult {
  /** Địa chỉ đầy đủ (đường, phường, quận, thành phố) – chỉ để hiển thị / dò phường. */
  displayName: string;
  /** Chỉ "số nhà + tên đường" – dùng để điền ô địa chỉ chi tiết. Rỗng nếu không đọc được. */
  streetAddress: string;
  ward: string;
  district: string;
  coords: Coordinates;
}

/** Kết quả dò toạ độ từ địa chỉ chữ. `exact` = khớp đúng SỐ NHÀ (chính xác tới căn nhà). */
export interface GeocodedAddress extends Coordinates {
  exact: boolean;
}
