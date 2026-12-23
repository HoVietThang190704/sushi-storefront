import type { Coordinates } from "@/lib/geo/coords";

export const HCMC_CENTER: Coordinates = { lat: 10.7769, lng: 106.7009 };

export function appendHcmcContext(address: string): string {
  const clean = address.trim();
  if (!clean) return "";
  return /ho chi minh|hcm|tp\.?hcm|sai gon/i.test(clean)
    ? clean
    : `${clean}, TP. Hồ Chí Minh`;
}

export function isInHcmcBounds(coords: Coordinates): boolean {
  return (
    coords.lat >= 10.3 &&
    coords.lat <= 11.2 &&
    coords.lng >= 106.3 &&
    coords.lng <= 107.1
  );
}
