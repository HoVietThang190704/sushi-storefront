/** Đổi toạ độ ra địa chỉ (Nominatim, dự phòng Photon). */
import { formatFullVietnameseAddress } from "@/lib/geo/address-format";
import { coordsKey, type Coordinates } from "@/lib/geo/coords";
import type { ReverseGeocodeResult } from "@/lib/geo/types";

/** Cache reverse geocode theo ô ~11m để mở lại popup không gọi lại Nominatim. */
const reverseGeocodeCache = new Map<string, ReverseGeocodeResult>();

async function reverseWithPhoton(
  coords: Coordinates,
  signal?: AbortSignal
): Promise<ReverseGeocodeResult | null> {
  try {
    const params = new URLSearchParams({
      lat: String(coords.lat),
      lon: String(coords.lng),
    });
    const res = await fetch(
      `https://photon.komoot.io/reverse?${params.toString()}`,
      { signal, headers: { Accept: "application/json" } }
    );
    if (!res.ok) return null;
    const data = (await res.json()) as {
      features?: Array<{
        properties?: {
          name?: string;
          housenumber?: string;
          street?: string;
          osm_key?: string;
          district?: string;
          locality?: string;
          city?: string;
        };
      }>;
    };
    const props = data.features?.[0]?.properties;
    if (!props) return null;

    // Không có trường `street` -> chỉ dùng `name` khi bản thân địa điểm là CON ĐƯỜNG;
    // không lấy tên trường học / cửa hàng / toà nhà gần đó điền vào ô "Số nhà, tên đường".
    const roadName =
      props.street?.trim() ||
      (props.osm_key === "highway" ? props.name?.trim() : "") ||
      "";
    // Không có tên đường thì bỏ luôn số nhà (một mình "124" không dùng được)
    const shortStreet = roadName
      ? [props.housenumber?.trim(), roadName].filter(Boolean).join(" ")
      : "";
    const ward = props.locality?.trim() || "";
    const district = props.district?.trim() || "";
    const fullAddress = formatFullVietnameseAddress([
      shortStreet,
      ward,
      district,
      props.city,
    ]);

    if (!fullAddress) return null;
    return {
      displayName: fullAddress,
      streetAddress: shortStreet,
      ward,
      district,
      coords,
    };
  } catch {
    return null;
  }
}

export async function reverseGeocodeCoords(
  coords: Coordinates,
  signal?: AbortSignal
): Promise<ReverseGeocodeResult> {
  const cacheKey = coordsKey(coords);
  const cached = reverseGeocodeCache.get(cacheKey);
  if (cached) return { ...cached, coords };

  const result = await reverseGeocodeCoordsUncached(coords, signal);
  // Chỉ cache khi đọc được địa chỉ thật (không cache chuỗi toạ độ dự phòng)
  if (result.streetAddress || result.ward || result.district) {
    reverseGeocodeCache.set(cacheKey, result);
  }
  return result;
}

async function reverseGeocodeCoordsUncached(
  coords: Coordinates,
  signal?: AbortSignal
): Promise<ReverseGeocodeResult> {
  const params = new URLSearchParams({
    format: "jsonv2",
    lat: String(coords.lat),
    lon: String(coords.lng),
    zoom: "18",
    addressdetails: "1",
    "accept-language": "vi",
  });

  try {
    const res = await fetch(
      `https://nominatim.openstreetmap.org/reverse?${params.toString()}`,
      {
        signal,
        headers: { Accept: "application/json" },
      }
    );
    if (!res.ok) {
      throw new Error("Reverse geocode failed");
    }
    const data = (await res.json()) as {
      display_name?: string;
      address?: {
        house_number?: string;
        road?: string;
        quarter?: string;
        suburb?: string;
        neighbourhood?: string;
        village?: string;
        town?: string;
        city_district?: string;
        district?: string;
        county?: string;
        city?: string;
        state?: string;
      };
    };

    const addr = data.address || {};
    // Chỉ "số nhà + tên đường"; không có tên đường thì bỏ luôn số nhà
    const shortStreet = addr.road
      ? [addr.house_number, addr.road].filter(Boolean).join(" ").trim()
      : "";
    const ward =
      addr.suburb ||
      addr.quarter ||
      addr.neighbourhood ||
      addr.village ||
      addr.town ||
      "";
    const district =
      addr.city_district || addr.district || addr.county || "";
    const city = addr.city || addr.state || "";

    const fullAddress = formatFullVietnameseAddress(
      [shortStreet, ward, district, city],
      data.display_name
    );

    if (fullAddress) {
      return {
        displayName: fullAddress,
        streetAddress: shortStreet,
        ward,
        district,
        coords,
      };
    }
  } catch {
    if (signal?.aborted) {
      return {
        displayName: `${coords.lat.toFixed(5)}, ${coords.lng.toFixed(5)}`,
        streetAddress: "",
        ward: "",
        district: "",
        coords,
      };
    }
  }

  const photonResult = await reverseWithPhoton(coords, signal);
  if (photonResult) {
    return photonResult;
  }

  return {
    displayName: `${coords.lat.toFixed(5)}, ${coords.lng.toFixed(5)}`,
    streetAddress: "",
    ward: "",
    district: "",
    coords,
  };
}
