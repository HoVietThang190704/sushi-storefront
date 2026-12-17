"use client";

import * as React from "react";
import { MapPin, Search, X } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { useShippingLocations } from "@/hooks/use-queries";
import { formatPrice } from "@/lib/api";
import { cn } from "@/lib/utils";
/**
 * 2. Màn hình tra cứu Khu vực & Phí giao hàng tại TP.HCM
 */
export function ShippingLookupPanel() {
  const { data: locations = [], isLoading } = useShippingLocations();
  const [query, setQuery] = React.useState("");

  const supportedLocations = React.useMemo(
    () => locations.filter((loc) => loc.isSupported),
    [locations]
  );

  const filtered = React.useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return supportedLocations.slice(0, 24);
    return supportedLocations
      .filter(
        (loc) =>
          loc.ward.toLowerCase().includes(q) ||
          loc.district.toLowerCase().includes(q) ||
          (loc.formerWards && loc.formerWards.toLowerCase().includes(q))
      )
      .slice(0, 30);
  }, [query, supportedLocations]);

  return (
    <div className="space-y-4">
      <section className="rounded-sm border border-border/80 bg-card p-5 soft-card space-y-4">
        <div>
          <h2 className="font-serif text-lg sm:text-xl font-semibold text-foreground">
            Tra cứu khu vực &amp; phí giao hàng
          </h2>
          <p className="mt-0.5 text-xs sm:text-sm text-muted-foreground">
            Nhập tên Phường / Xã tại TP. Hồ Chí Minh để kiểm tra nhanh chi nhánh
            phục vụ và phí giao tận nơi.
          </p>
        </div>

        <div className="relative">
          <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 size-4 text-muted-foreground" />
          <Input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Nhập tên phường, quận (ví dụ: Bến Nghé, Thảo Điền...)"
            className="h-10.5 rounded-sm pl-9 pr-9 text-sm bg-background"
          />
          {query && (
            <button
              type="button"
              onClick={() => setQuery("")}
              className="min-h-0 absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-muted-foreground hover:text-foreground"
              aria-label="Xóa từ khóa"
            >
              <X className="size-4" />
            </button>
          )}
        </div>

        {isLoading ? (
          <div className="space-y-2.5">
            {[1, 2, 3, 4].map((n) => (
              <Skeleton key={n} className="h-14 w-full rounded-sm" />
            ))}
          </div>
        ) : filtered.length === 0 ? (
          <div className="rounded-sm border border-dashed border-border py-8 px-4 text-center space-y-1.5">
            <MapPin className="mx-auto size-7 text-muted-foreground/60" />
            <p className="text-sm font-medium text-foreground">
              Không tìm thấy phường/xã khớp với &ldquo;{query}&rdquo;
            </p>
            <p className="text-xs text-muted-foreground">
              Bạn có thể thử tên phường khác hoặc gọi hotline nhà hàng để được hỗ
              trợ giao đơn ngoài vùng.
            </p>
          </div>
        ) : (
          <div className="divide-y divide-border/65 rounded-sm border border-border/75 bg-background/60 max-h-[380px] overflow-y-auto">
            {filtered.map((loc) => {
              const defaultBranch =
                loc.supportedBranches?.find((b) => b.isDefault) ||
                loc.supportedBranches?.[0];
              const fee = defaultBranch?.fee ?? 0;

              return (
                <div
                  key={`${loc.district}-${loc.ward}`}
                  className="px-3.5 py-2.5 flex items-center justify-between gap-3 text-sm"
                >
                  <div className="min-w-0">
                    <p className="font-medium text-foreground truncate">
                      {loc.ward}
                      {loc.district ? (
                        <span className="text-muted-foreground font-normal">
                          {" "}
                          — {loc.district}
                        </span>
                      ) : null}
                    </p>
                    <p className="text-xs text-muted-foreground truncate">
                      {defaultBranch
                        ? `Phục vụ từ: ${defaultBranch.name}`
                        : "Hỗ trợ giao tận nơi"}
                    </p>
                  </div>

                  <span
                    className={cn(
                      "shrink-0 text-xs sm:text-sm font-semibold tabular-nums",
                      fee === 0
                        ? "text-emerald-600 dark:text-emerald-400"
                        : "price text-primary"
                    )}
                  >
                    {fee === 0 ? "Miễn phí" : formatPrice(fee)}
                  </span>
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
