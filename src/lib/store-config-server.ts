import type { Metadata } from "next";
import { cacheLife } from "next/cache";
import type { StoreConfig } from "@/types/api.types";

export async function fetchStoreConfigServer(): Promise<StoreConfig | null> {
  "use cache";
  cacheLife({ revalidate: 30 });

  const baseUrl = process.env.INTERNAL_API_URL || "http://localhost:3000";
  try {
    const res = await fetch(`${baseUrl}/api/orders/store-config`, {
      signal: AbortSignal.timeout(3000),
    });
    if (!res.ok) return null;
    const raw = (await res.json()) as {
      data?: StoreConfig | null;
    } & Partial<StoreConfig>;
    const payload =
      raw && typeof raw === "object" && "data" in raw && raw.data
        ? raw.data
        : (raw as StoreConfig);
    return payload ?? null;
  } catch {
    return null;
  }
}

export async function buildLegalMetadata(
  pageTitle: string,
  description: string
): Promise<Metadata> {
  const config = await fetchStoreConfigServer();
  const siteName =
    config?.brandingConfig?.siteName?.trim() ||
    config?.footerConfig?.businessName?.trim();

  return {
    title: siteName ? `${pageTitle} | ${siteName}` : pageTitle,
    description,
  };
}
