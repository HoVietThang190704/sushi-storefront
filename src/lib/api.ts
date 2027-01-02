import type {
  Category,
  Product,
  ApiResponse,
  CreateOrderPayload,
  WardLocationItem,
  StoreBranch,
  ShippingCalculationResult,
  CreatedOrderResponse,
  TrackOrderResponse,
  StorePaymentConfig,
  StoreConfig,
  CustomerProfile,
  CustomerAuthResponse,
  LoginCustomerPayload,
  RegisterCustomerPayload,
  UpdateCustomerProfilePayload,
  ChangeCustomerPasswordPayload,
  CustomerAddress,
  CustomerAddressPayload,
  CustomerOrderItem,
} from "@/types/api.types";
import {
  normalizeUnicode,
  normalizeUnicodeDeep,
  parsePrice,
  formatPrice,
} from "@/lib/format";

export type * from "@/types/api.types";
export { normalizeUnicode, normalizeUnicodeDeep, parsePrice, formatPrice };

function getBaseUrl(): string {
  if (typeof window !== "undefined") {
    return "";
  }
  return process.env.INTERNAL_API_URL || "http://localhost:3000";
}

export function getRealtimeSocketUrl(): string {
  const rawUrl =
    process.env.NEXT_PUBLIC_SOCKET_URL ||
    process.env.NEXT_PUBLIC_API_URL ||
    (typeof window !== "undefined"
      ? window.location.port === "3005" || window.location.port === "3006"
        ? `${window.location.protocol}//${window.location.hostname}:3000`
        : window.location.origin
      : "http://localhost:3000");
  return rawUrl.replace(/\/+$/, "");
}

interface RawApiPayload {
  success?: boolean;
  data?: unknown;
  message?: string | string[];
  error?: {
    code?: string;
    message?: string | string[];
  };
}

function extractApiErrorMessage(payload: unknown, fallback: string): string {
  if (!payload || typeof payload !== "object") {
    return fallback;
  }
  const obj = payload as RawApiPayload;
  const errMsg = obj.error?.message;
  if (Array.isArray(errMsg) && errMsg.length > 0) {
    return errMsg.join("; ");
  }
  if (typeof errMsg === "string" && errMsg.trim()) {
    return errMsg;
  }
  if (Array.isArray(obj.message) && obj.message.length > 0) {
    return obj.message.join("; ");
  }
  if (typeof obj.message === "string" && obj.message.trim()) {
    return obj.message;
  }
  return fallback;
}

function unwrapApiData<T>(payload: unknown): T {
  if (
    payload &&
    typeof payload === "object" &&
    "success" in payload &&
    "data" in payload
  ) {
    return (payload as { data: T }).data;
  }
  return payload as T;
}

let isRefreshingSession = false;
let refreshWaitQueue: Array<{
  resolve: () => void;
  reject: (err: unknown) => void;
}> = [];

function flushRefreshQueue(err: unknown = null) {
  refreshWaitQueue.forEach((entry) => {
    if (err) {
      entry.reject(err);
    } else {
      entry.resolve();
    }
  });
  refreshWaitQueue = [];
}

async function fetchAuthApi<T>(
  path: string,
  init: RequestInit = {},
  isRetry = false
): Promise<T> {
  const baseUrl = getBaseUrl();
  const url = `${baseUrl}${path.startsWith("/") ? path : `/${path}`}`;

  const headers = new Headers(init.headers);
  if (!headers.has("Content-Type") && init.body !== undefined) {
    headers.set("Content-Type", "application/json");
  }

  const res = await fetch(url, {
    ...init,
    credentials: "include",
    headers,
    cache: init.cache ?? "no-store",
  });

  if (
    res.status === 401 &&
    !isRetry &&
    !path.includes("/api/auth/login") &&
    !path.includes("/api/auth/register") &&
    !path.includes("/api/auth/refresh") &&
    !path.includes("/api/auth/logout")
  ) {
    if (isRefreshingSession) {
      await new Promise<void>((resolve, reject) => {
        refreshWaitQueue.push({ resolve, reject });
      });
      return fetchAuthApi<T>(path, init, true);
    }

    isRefreshingSession = true;
    try {
      const refreshRes = await fetch(`${baseUrl}/api/auth/refresh`, {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
      });

      if (refreshRes.ok) {
        flushRefreshQueue(null);
        return fetchAuthApi<T>(path, init, true);
      }

      const expiredError = new Error("Phiên đăng nhập đã hết hạn");
      flushRefreshQueue(expiredError);
      throw expiredError;
    } catch (err) {
      flushRefreshQueue(err);
      throw err;
    } finally {
      isRefreshingSession = false;
    }
  }

  const payload = await res.json().catch(() => null);
  if (!res.ok) {
    throw new Error(
      extractApiErrorMessage(payload, `Yêu cầu thất bại (${res.status})`)
    );
  }

  return unwrapApiData<T>(payload);
}

interface RawCustomerAddress {
  id: string;
  label?: string | null;
  recipientName?: string | null;
  fullName?: string | null;
  recipientPhone?: string | null;
  phone?: string | null;
  address?: string | null;
  streetAddress?: string | null;
  ward?: string | null;
  district?: string | null;
  province?: string | null;
  isDefault?: boolean | null;
  createdAt?: string;
}

function normalizeCustomerAddress(raw: RawCustomerAddress): CustomerAddress {
  return {
    id: raw.id,
    label: raw.label?.trim() || "Địa chỉ giao hàng",
    recipientName: raw.recipientName?.trim() || raw.fullName?.trim() || "",
    recipientPhone: raw.recipientPhone?.trim() || raw.phone?.trim() || "",
    address: raw.address?.trim() || raw.streetAddress?.trim() || "",
    ward: raw.ward?.trim() || "",
    district: raw.district?.trim() || "",
    province: raw.province?.trim() || "TP. Hồ Chí Minh",
    isDefault: Boolean(raw.isDefault),
    createdAt: raw.createdAt,
  };
}

// =============================================================================
// AUTHENTICATION & CUSTOMER ACCOUNT APIs
// =============================================================================

export async function loginCustomer(
  payload: LoginCustomerPayload
): Promise<CustomerAuthResponse> {
  return fetchAuthApi<CustomerAuthResponse>("/api/auth/login", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export async function registerCustomer(
  payload: RegisterCustomerPayload
): Promise<CustomerProfile | CustomerAuthResponse> {
  return fetchAuthApi<CustomerProfile | CustomerAuthResponse>(
    "/api/auth/register",
    {
      method: "POST",
      body: JSON.stringify(payload),
    }
  );
}

export async function logoutCustomer(): Promise<{ message: string }> {
  return fetchAuthApi<{ message: string }>("/api/auth/logout", {
    method: "POST",
  });
}

export async function fetchCurrentCustomer(): Promise<CustomerProfile | null> {
  try {
    const profile = await fetchAuthApi<CustomerProfile>("/api/auth/me");
    return profile ?? null;
  } catch {
    return null;
  }
}

export async function updateCustomerProfile(
  payload: UpdateCustomerProfilePayload
): Promise<CustomerProfile> {
  return fetchAuthApi<CustomerProfile>("/api/auth/profile", {
    method: "PATCH",
    body: JSON.stringify(payload),
  });
}

export async function changeCustomerPassword(
  payload: ChangeCustomerPasswordPayload
): Promise<CustomerAuthResponse> {
  return fetchAuthApi<CustomerAuthResponse>("/api/auth/change-password", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export async function deleteCustomerAccount(
  password: string
): Promise<{ message: string }> {
  return fetchAuthApi<{ message: string }>("/api/auth/account", {
    method: "DELETE",
    body: JSON.stringify({ password }),
  });
}

export async function fetchCustomerAddresses(): Promise<CustomerAddress[]> {
  const data = await fetchAuthApi<
    RawCustomerAddress[] | { addresses?: RawCustomerAddress[]; items?: RawCustomerAddress[] }
  >("/api/auth/addresses");

  const list = Array.isArray(data)
    ? data
    : Array.isArray(data?.addresses)
      ? data.addresses
      : Array.isArray(data?.items)
        ? data.items
        : [];

  return list.map(normalizeCustomerAddress);
}

export async function createCustomerAddress(
  payload: CustomerAddressPayload
): Promise<CustomerAddress> {
  const created = await fetchAuthApi<RawCustomerAddress>("/api/auth/addresses", {
    method: "POST",
    body: JSON.stringify(payload),
  });
  return normalizeCustomerAddress(created);
}

export async function updateCustomerAddress(
  id: string,
  payload: Partial<CustomerAddressPayload>
): Promise<CustomerAddress> {
  const updated = await fetchAuthApi<RawCustomerAddress>(
    `/api/auth/addresses/${encodeURIComponent(id)}`,
    {
      method: "PATCH",
      body: JSON.stringify(payload),
    }
  );
  return normalizeCustomerAddress(updated);
}

export async function deleteCustomerAddress(id: string): Promise<void> {
  await fetchAuthApi<unknown>(`/api/auth/addresses/${encodeURIComponent(id)}`, {
    method: "DELETE",
  });
}

export async function fetchMyOrders(): Promise<CustomerOrderItem[]> {
  const data = await fetchAuthApi<
    CustomerOrderItem[] | { orders?: CustomerOrderItem[]; items?: CustomerOrderItem[] }
  >("/api/orders/my-orders");

  if (Array.isArray(data)) {
    return data;
  }
  if (Array.isArray(data?.orders)) {
    return data.orders;
  }
  if (Array.isArray(data?.items)) {
    return data.items;
  }
  return [];
}

// =============================================================================
// CATALOG, SHIPPING & ORDERING APIs
// =============================================================================

export async function fetchCategories(): Promise<Category[]> {
  const baseUrl = getBaseUrl();
  const res = await fetch(`${baseUrl}/api/catalog/categories`, {
    cache: "no-store",
  });
  if (!res.ok) {
    throw new Error(`Failed to fetch categories: ${res.statusText}`);
  }
  const json: ApiResponse<Category[]> = await res.json();
  return normalizeUnicodeDeep(json.data || []);
}

export async function fetchProducts(categoryId?: string): Promise<Product[]> {
  const baseUrl = getBaseUrl();
  const path = categoryId
    ? `/api/catalog/products?categoryId=${encodeURIComponent(categoryId)}`
    : "/api/catalog/products";
  const res = await fetch(`${baseUrl}${path}`, {
    cache: "no-store",
  });
  if (!res.ok) {
    throw new Error(`Failed to fetch products: ${res.statusText}`);
  }
  const json: ApiResponse<Product[]> = await res.json();
  return normalizeUnicodeDeep(json.data || []);
}

export async function fetchProductBySlug(slug: string): Promise<Product | null> {
  const baseUrl = getBaseUrl();
  const res = await fetch(`${baseUrl}/api/catalog/products/${encodeURIComponent(slug)}`, {
    cache: "no-store",
  });
  if (!res.ok) {
    if (res.status === 404) return null;
    throw new Error(`Failed to fetch product: ${res.statusText}`);
  }
  const json: ApiResponse<Product> = await res.json();
  return json.data ? normalizeUnicodeDeep(json.data) : null;
}

export async function fetchShippingLocations(): Promise<WardLocationItem[]> {
  const baseUrl = getBaseUrl();
  const res = await fetch(`${baseUrl}/api/shipping/locations`, {
    next: { revalidate: 60 },
  });
  if (!res.ok) {
    throw new Error(`Failed to fetch shipping locations: ${res.statusText}`);
  }
  const json: ApiResponse<WardLocationItem[]> = await res.json();
  return json.data || [];
}

export async function fetchBranches(): Promise<StoreBranch[]> {
  const baseUrl = getBaseUrl();
  const res = await fetch(`${baseUrl}/api/shipping/branches`, {
    next: { revalidate: 60 },
  });
  if (!res.ok) {
    throw new Error(`Failed to fetch branches: ${res.statusText}`);
  }
  const json: unknown = await res.json();
  const list = unwrapApiData<StoreBranch[]>(json);
  return Array.isArray(list) ? normalizeUnicodeDeep(list) : [];
}

export async function calculateShippingFee(params: {
  district?: string;
  ward: string;
  branchId?: string;
}): Promise<ShippingCalculationResult> {
  const baseUrl = getBaseUrl();
  const search = new URLSearchParams({
    ward: params.ward,
  });
  if (params.district) search.set("district", params.district);
  if (params.branchId) search.set("branchId", params.branchId);

  const res = await fetch(`${baseUrl}/api/shipping/calculate?${search.toString()}`);
  const json: unknown = await res.json().catch(() => null);
  if (!res.ok) {
    throw new Error(
      extractApiErrorMessage(json, "Không thể tính phí vận chuyển cho khu vực này")
    );
  }
  return unwrapApiData<ShippingCalculationResult>(json);
}

export async function createOrder(
  payload: CreateOrderPayload
): Promise<CreatedOrderResponse> {
  const baseUrl = getBaseUrl();
  const res = await fetch(`${baseUrl}/api/orders`, {
    method: "POST",
    credentials: "include",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify(payload),
  });

  const json: unknown = await res.json().catch(() => null);
  if (!res.ok) {
    throw new Error(
      extractApiErrorMessage(json, "Không thể tạo đơn hàng. Vui lòng thử lại.")
    );
  }
  return unwrapApiData<CreatedOrderResponse>(json);
}

export async function trackOrder(
  code: string,
  token?: string,
  phone?: string
): Promise<TrackOrderResponse> {
  const baseUrl = getBaseUrl();
  const searchParams = new URLSearchParams({ code });
  if (token) searchParams.set("token", token);
  if (phone) searchParams.set("phone", phone);

  const res = await fetch(
    `${baseUrl}/api/orders/track?${searchParams.toString()}`,
    {
      cache: "no-store",
      credentials: "include",
    }
  );
  const json: unknown = await res.json().catch(() => null);
  if (!res.ok) {
    throw new Error(
      extractApiErrorMessage(json, "Không tìm thấy thông tin đơn hàng.")
    );
  }
  return unwrapApiData<TrackOrderResponse>(json);
}

export async function cancelGuestOrder(
  code: string,
  token: string,
  reason?: string
): Promise<{ success: boolean; message?: string }> {
  const baseUrl = getBaseUrl();
  const res = await fetch(`${baseUrl}/api/orders/${encodeURIComponent(code)}/cancel`, {
    method: "POST",
    credentials: "include",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ token, reason }),
  });

  const json: unknown = await res.json().catch(() => null);
  if (!res.ok) {
    throw new Error(extractApiErrorMessage(json, "Không thể hủy đơn hàng."));
  }
  return { success: true };
}

export async function fetchPaymentConfig(): Promise<StorePaymentConfig | null> {
  try {
    const baseUrl = getBaseUrl();
    const res = await fetch(`${baseUrl}/api/orders/payment-config`, {
      cache: "no-store",
    });
    if (!res.ok) return null;
    const json: ApiResponse<StorePaymentConfig> = await res.json();
    return json.data || null;
  } catch {
    return null;
  }
}

export async function fetchStoreConfig(): Promise<StoreConfig> {
  const baseUrl = getBaseUrl();
  const res = await fetch(`${baseUrl}/api/orders/store-config`, {
    cache: "no-store",
  });
  if (!res.ok) {
    throw new Error(`Failed to fetch store config: HTTP ${res.status}`);
  }
  const json: ApiResponse<StoreConfig> = await res.json();
  if (!json?.data) {
    throw new Error("Invalid store config response structure");
  }
  return normalizeUnicodeDeep(json.data);
}
