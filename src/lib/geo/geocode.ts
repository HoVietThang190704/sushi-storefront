/**
 * Dò toạ độ từ địa chỉ chữ (Photon, dự phòng Nominatim) – dùng cho chi nhánh chưa có toạ độ.
 */
import type { Coordinates } from "@/lib/geo/coords";
import { appendHcmcContext, HCMC_CENTER, isInHcmcBounds } from "@/lib/geo/hcmc";
import { normalizeViText } from "@/lib/geo/text";
import type { GeocodedAddress } from "@/lib/geo/types";

// v4: lưu thêm cờ `exact`, bỏ các toạ độ dò sai đã lưu ở phiên bản trước
const GEOCODE_CACHE_KEY = "hanbi_address_geocode_v4";

const memoryGeocodeCache = new Map<string, GeocodedAddress>();

/** Cache localStorage: chỉ đọc + parse 1 lần, sau đó dùng bản trong bộ nhớ. */
let storedGeocodeCache: Record<string, GeocodedAddress> | null = null;

function readAddressGeocodeCache(): Record<string, GeocodedAddress> {
  if (storedGeocodeCache) return storedGeocodeCache;
  if (typeof window === "undefined") return {};
  try {
    const raw = window.localStorage.getItem(GEOCODE_CACHE_KEY);
    const parsed: unknown = raw ? JSON.parse(raw) : {};
    storedGeocodeCache =
      parsed && typeof parsed === "object"
        ? (parsed as Record<string, GeocodedAddress>)
        : {};
  } catch {
    storedGeocodeCache = {};
  }
  return storedGeocodeCache;
}

function writeAddressGeocodeCache(
  address: string,
  coords: GeocodedAddress
): void {
  if (typeof window === "undefined") return;
  const cache = readAddressGeocodeCache();
  cache[address] = coords;
  try {
    window.localStorage.setItem(GEOCODE_CACHE_KEY, JSON.stringify(cache));
  } catch {
    // Ignore storage quota errors
  }
}

interface PlaceSearchResult {
  displayName: string;
  streetAddress: string;
  lat: number;
  lng: number;
}

/**
 * Tách "Số 120/5A Man Thiện, ..." -> { houseNumber: "120/5a", street: "Man Thiện" }.
 * Chỉ xét đoạn đầu tiên (trước dấu phẩy).
 */
function parseHouseAndStreet(rawAddress: string): {
  houseNumber: string;
  street: string;
} {
  const first = (rawAddress.split(",")[0] ?? "")
    .trim()
    .replace(/^\s*s[oố]\s+/i, "");
  const match = first.match(/^(\d+[A-Za-z]?\d*(?:\/\d+[A-Za-z]?\d*)*)\s+(.+)$/);
  return match
    ? { houseNumber: match[1].toLowerCase(), street: match[2].trim() }
    : { houseNumber: "", street: first };
}

function normalizeHouseNumber(value?: string | null): string {
  return (value || "").toLowerCase().replace(/\s+/g, "");
}

function buildAddressGeocodeCandidates(rawAddress: string): string[] {
  const cleaned = rawAddress
    .trim()
    .replace(/^\s*s[oố]\s+/i, "")
    .replace(/\b(tp\.?\s*hcm|tphcm|tp\.?\s*hồ chí minh)\b/gi, "Hồ Chí Minh")
    .replace(/\s+/g, " ");

  // Bỏ mã bưu chính và quốc gia ("Hồ Chí Minh 70000, Việt Nam") – làm kết quả tìm kiếm kém đi
  const parts = cleaned
    .split(",")
    .map((p) => p.trim().replace(/\s+\d{5,6}$/, ""))
    .filter((p) => Boolean(p) && !/^(việt nam|vietnam|viet nam)$/i.test(p));

  const candidates: string[] = [];
  const seen = new Set<string>();
  const pushCandidate = (value: string) => {
    const full = appendHcmcContext(value);
    if (full.length >= 4 && !seen.has(full)) {
      seen.add(full);
      candidates.push(full);
    }
  };

  const { houseNumber, street } = parseHouseAndStreet(cleaned);

  // 1. Dạng gọn nhất "số nhà + tên đường, Hồ Chí Minh" – dễ khớp đúng căn nhà trên OSM nhất
  if (houseNumber && street.length >= 3) {
    pushCandidate(`${houseNumber} ${street}`);
  }

  // 2. Bỏ phần Phường/Xã ở giữa (tên phường cũ hay làm geocode lệch sang ranh phường khác)
  if (parts.length >= 3) {
    const withoutWard = parts
      .filter((part, idx) => idx === 0 || !/^(phường|p\.?|xã)\s+/i.test(part))
      .join(", ");
    if (withoutWard) pushCandidate(withoutWard);
  }

  // 3. Tên đường + khu vực (bỏ số nhà) – dự phòng mức con đường
  if (parts.length >= 2 && street.length >= 3) {
    const rest = parts
      .slice(1)
      .filter((part) => !/^(phường|p\.?|xã)\s+/i.test(part));
    pushCandidate([street, ...rest].join(", "));
  }

  // 4. Địa chỉ đầy đủ làm phương án cuối
  pushCandidate(parts.join(", "));

  return candidates;
}

function matchesExpectedStreet(
  expectedStreetNorm: string,
  props?: { name?: string; street?: string }
): boolean {
  if (!expectedStreetNorm || expectedStreetNorm.length < 3) return true;
  const candidateNorm = normalizeViText(
    `${props?.name || ""} ${props?.street || ""}`
  );
  if (!candidateNorm) return false;
  return (
    candidateNorm.includes(expectedStreetNorm) ||
    expectedStreetNorm.includes(candidateNorm)
  );
}

interface PhotonStreetHit {
  coords: Coordinates;
  houseNumber: string;
}

interface PhotonMatch {
  /** Kết quả khớp đúng số nhà + tên đường. */
  exact: Coordinates | null;
  /** Các kết quả nằm trên đúng con đường (dự phòng). */
  streetHits: PhotonStreetHit[];
}

/**
 * Địa điểm có nằm trên con đường cần tìm không. Nếu địa điểm có trường `street` thì CHỈ so
 * tên đường (tránh "Trường THPT Lê Thánh Tôn" nằm trên Đường số 17 bị coi là đường Lê Thánh Tôn);
 * tên địa điểm chỉ dùng khi bản thân nó là một con đường.
 */
function isOnExpectedStreet(
  expectedStreetNorm: string,
  props?: { name?: string; street?: string; osm_key?: string }
): boolean {
  if (!expectedStreetNorm || expectedStreetNorm.length < 3) return true;
  const sameStreet = (value?: string) => {
    const norm = normalizeViText((value || "").replace(/^\s*đường\s+/i, ""));
    return norm.length > 0 && norm === expectedStreetNorm;
  };
  if (props?.street) return sameStreet(props.street);
  return props?.osm_key === "highway" && sameStreet(props?.name);
}

/** Phần số đầu tiên của số nhà: "136/1" -> 136, "29A" -> 29. */
function leadingHouseNumber(value: string): number | null {
  const n = parseInt(value, 10);
  return Number.isFinite(n) ? n : null;
}

async function geocodeWithPhoton(
  query: string,
  expectedStreetNorm: string,
  houseNumber: string,
  signal?: AbortSignal
): Promise<PhotonMatch> {
  const params = new URLSearchParams({
    q: query,
    limit: "10",
    lat: String(HCMC_CENTER.lat),
    lon: String(HCMC_CENTER.lng),
  });
  const res = await fetch(`https://photon.komoot.io/api/?${params.toString()}`, {
    signal,
    headers: { Accept: "application/json" },
  });
  const result: PhotonMatch = { exact: null, streetHits: [] };
  if (!res.ok) return result;
  const data = (await res.json()) as {
    features?: Array<{
      geometry?: { coordinates?: [number, number] };
      properties?: {
        name?: string;
        street?: string;
        housenumber?: string;
        osm_key?: string;
      };
    }>;
  };
  const features = Array.isArray(data?.features) ? data.features : [];
  for (const feature of features) {
    const rawCoords = feature.geometry?.coordinates;
    if (!Array.isArray(rawCoords) || rawCoords.length < 2) continue;
    const coords = { lat: Number(rawCoords[1]), lng: Number(rawCoords[0]) };
    if (
      !Number.isFinite(coords.lat) ||
      !Number.isFinite(coords.lng) ||
      !isInHcmcBounds(coords) ||
      !isOnExpectedStreet(expectedStreetNorm, feature.properties)
    ) {
      continue;
    }
    const hn = normalizeHouseNumber(feature.properties?.housenumber);
    if (houseNumber && hn === houseNumber) {
      result.exact = coords;
      return result;
    }
    result.streetHits.push({ coords, houseNumber: hn });
  }
  return result;
}

/** Không có đúng số nhà -> chọn điểm trên cùng con đường có số nhà gần nhất. */
function pickClosestStreetHit(
  hits: PhotonStreetHit[],
  houseNumber: string
): Coordinates | null {
  if (hits.length === 0) return null;
  const target = leadingHouseNumber(houseNumber);
  if (target === null) return hits[0].coords;
  let best = hits[0];
  let bestGap = Number.POSITIVE_INFINITY;
  for (const hit of hits) {
    const n = leadingHouseNumber(hit.houseNumber);
    const gap = n === null ? Number.POSITIVE_INFINITY : Math.abs(n - target);
    if (gap < bestGap) {
      best = hit;
      bestGap = gap;
    }
  }
  return best.coords;
}

async function searchPlacesInHcmc(
  query: string,
  signal?: AbortSignal
): Promise<PlaceSearchResult[]> {
  const trimmed = query.trim();
  if (trimmed.length < 2) return [];

  const q = appendHcmcContext(trimmed);

  const params = new URLSearchParams({
    format: "jsonv2",
    q,
    countrycodes: "vn",
    viewbox: "106.35,11.16,107.03,10.35",
    bounded: "1",
    limit: "5",
    addressdetails: "1",
    "accept-language": "vi",
  });

  const res = await fetch(
    `https://nominatim.openstreetmap.org/search?${params.toString()}`,
    {
      signal,
      headers: { Accept: "application/json" },
    }
  );
  if (!res.ok) return [];

  const items = (await res.json()) as Array<{
    display_name?: string;
    lat?: string;
    lon?: string;
    address?: {
      house_number?: string;
      road?: string;
    };
  }>;

  if (!Array.isArray(items)) return [];

  return items
    .map((item) => {
      const lat = Number(item.lat);
      const lng = Number(item.lon);
      if (!Number.isFinite(lat) || !Number.isFinite(lng)) return null;
      const parts = [item.address?.house_number, item.address?.road].filter(
        Boolean
      );
      const streetAddress =
        parts.join(" ").trim() ||
        item.display_name?.split(",")[0]?.trim() ||
        trimmed;
      return {
        displayName: item.display_name || streetAddress,
        streetAddress,
        lat,
        lng,
      };
    })
    .filter((item): item is PlaceSearchResult => item !== null);
}

/**
 * Dò toạ độ từ địa chỉ chữ (VD: "120 Man Thiện, Tăng Nhơn Phú, Hồ Chí Minh 70000, Việt Nam").
 * - Ưu tiên căn nhà khớp ĐÚNG SỐ NHÀ trên OpenStreetMap -> `exact: true` (chính xác tới căn nhà).
 * - Không có số nhà trên OSM -> điểm trên con đường đó -> `exact: false` (ước tính, có thể lệch 0,5–2 km).
 */
export async function geocodeAddressDetailed(
  address: string,
  signal?: AbortSignal
): Promise<GeocodedAddress | null> {
  const clean = address.trim();
  if (clean.length < 4) return null;

  const memCached = memoryGeocodeCache.get(clean);
  if (memCached) return memCached;

  const stored = readAddressGeocodeCache()[clean];
  if (
    stored &&
    typeof stored.lat === "number" &&
    typeof stored.lng === "number"
  ) {
    const value = { lat: stored.lat, lng: stored.lng, exact: stored.exact === true };
    memoryGeocodeCache.set(clean, value);
    return value;
  }

  const save = (coords: Coordinates, exact: boolean): GeocodedAddress => {
    const value = { lat: coords.lat, lng: coords.lng, exact };
    memoryGeocodeCache.set(clean, value);
    writeAddressGeocodeCache(clean, value);
    return value;
  };

  const candidates = buildAddressGeocodeCandidates(clean);
  const { houseNumber, street } = parseHouseAndStreet(clean);
  const expectedStreetNorm = normalizeViText(street.replace(/^\s*đường\s+/i, ""));
  const streetHits: PhotonStreetHit[] = [];

  // 1. Photon (hỗ trợ CORS): dừng ngay khi khớp đúng số nhà
  for (const query of candidates) {
    if (signal?.aborted) return null;
    try {
      const match = await geocodeWithPhoton(
        query,
        expectedStreetNorm,
        houseNumber,
        signal
      );
      if (match.exact) return save(match.exact, true);
      streetHits.push(...match.streetHits);
    } catch {
      if (signal?.aborted) return null;
    }
  }

  const streetFallback = pickClosestStreetHit(streetHits, houseNumber);
  if (streetFallback) return save(streetFallback, false);

  // 2. Dự phòng Nominatim nếu Photon không ra kết quả nào
  for (const query of candidates) {
    if (signal?.aborted) return null;
    try {
      const results = await searchPlacesInHcmc(query, signal);
      const matched = results.find((item) =>
        matchesExpectedStreet(expectedStreetNorm, {
          name: item.displayName,
          street: item.streetAddress,
        })
      );
      if (matched) return save({ lat: matched.lat, lng: matched.lng }, false);
    } catch {
      if (signal?.aborted) return null;
    }
  }

  return null;
}
