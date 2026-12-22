/** Toạ độ và phép tính khoảng cách cơ bản. */

export interface Coordinates {
  lat: number;
  lng: number;
  /** Bán kính sai số (mét) – chỉ có với vị trí lấy từ thiết bị. */
  accuracy?: number;
}

/** Khoá cache theo ô ~11m (4 chữ số thập phân). */
export function coordsKey(coords: Coordinates): string {
  return `${coords.lat.toFixed(4)},${coords.lng.toFixed(4)}`;
}

export function haversineDistanceKm(a: Coordinates, b: Coordinates): number {
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const R = 6371;
  const dLat = toRad(b.lat - a.lat);
  const dLng = toRad(b.lng - a.lng);
  const sinLat = Math.sin(dLat / 2);
  const sinLng = Math.sin(dLng / 2);
  const h =
    sinLat * sinLat +
    Math.cos(toRad(a.lat)) * Math.cos(toRad(b.lat)) * sinLng * sinLng;
  return 2 * R * Math.atan2(Math.sqrt(h), Math.sqrt(1 - h));
}
