import type { Coordinates } from "@/lib/geo/coords";
import { appendHcmcContext } from "@/lib/geo/hcmc";

export function getGoogleMapsDirectionsUrlByDestination(
  destination: string | Coordinates,
  origin?: Coordinates | null
): string {
  const destStr =
    typeof destination === "string"
      ? appendHcmcContext(destination)
      : `${destination.lat},${destination.lng}`;

  const params = new URLSearchParams({
    api: "1",
    destination: destStr,
  });
  if (origin) {
    params.set("origin", `${origin.lat},${origin.lng}`);
  }
  return `https://www.google.com/maps/dir/?${params.toString()}`;
}

export function isGoogleMapsUrl(value?: string | null): boolean {
  const clean = (value || "").trim().toLowerCase();
  if (!clean) return false;
  return (
    /^https?:\/\//.test(clean) &&
    (clean.includes("google.com/maps") ||
      clean.includes("maps.google.") ||
      clean.includes("maps.app.goo.gl") ||
      clean.includes("goo.gl/maps"))
  );
}

/** Địa chỉ chi nhánh để hiển thị – nếu admin dán link Google Maps vào ô địa chỉ thì không hiện link thô. */
export function getBranchDisplayAddress(address?: string | null): string {
  if (!address) return "";
  return isGoogleMapsUrl(address) ? "Xem vị trí trên Google Maps" : address;
}

export function parseCoordsFromGoogleMapsInput(
  raw?: string | null
): Coordinates | null {
  const input = (raw || "").trim();
  if (!input) return null;

  // Thứ tự quan trọng: `!3d..!4d..` là vị trí GHIM của địa điểm; `@lat,lng` chỉ là TÂM khung bản đồ
  // (có thể lệch vài trăm mét) nên để cuối cùng.
  const patterns = [
    /^(-?\d+(?:\.\d+)?)\s*,\s*(-?\d+(?:\.\d+)?)$/,
    /!3d(-?\d+(?:\.\d+)?)!4d(-?\d+(?:\.\d+)?)/,
    /[?&](?:q|ll|query|destination)=(-?\d+(?:\.\d+)?)(?:,|%2C)(-?\d+(?:\.\d+)?)/i,
    /@(-?\d+(?:\.\d+)?),(-?\d+(?:\.\d+)?)/,
  ];

  for (const regex of patterns) {
    const match = input.match(regex);
    if (!match) continue;
    const lat = Number(match[1]);
    const lng = Number(match[2]);
    if (
      Number.isFinite(lat) &&
      Number.isFinite(lng) &&
      lat >= -90 &&
      lat <= 90 &&
      lng >= -180 &&
      lng <= 180
    ) {
      return { lat, lng };
    }
  }

  return null;
}

export function resolveBranchDirectionsUrl(
  branch: {
    address?: string | null;
    mapUrl?: string | null;
    coords?: Coordinates | null;
    coordsPrecise?: boolean;
  },
  origin?: Coordinates | null
): string | null {
  // Toạ độ chính xác -> Google Maps chỉ đường tới đúng điểm đang dùng để tính km
  if (branch.coordsPrecise && branch.coords) {
    return getGoogleMapsDirectionsUrlByDestination(branch.coords, origin);
  }

  const mapSource =
    branch.mapUrl?.trim() ||
    (isGoogleMapsUrl(branch.address) ? branch.address?.trim() : "");

  if (mapSource) {
    const coordsFromUrl = parseCoordsFromGoogleMapsInput(mapSource);
    if (coordsFromUrl) {
      return getGoogleMapsDirectionsUrlByDestination(coordsFromUrl, origin);
    }
    return mapSource;
  }

  if (branch.address?.trim()) {
    return getGoogleMapsDirectionsUrlByDestination(branch.address.trim(), origin);
  }

  if (branch.coords) {
    return getGoogleMapsDirectionsUrlByDestination(branch.coords, origin);
  }

  return null;
}
