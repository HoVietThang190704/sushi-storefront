"use client";

import * as React from "react";
import { ChevronRight, Edit3, Loader2, MapPin, Store } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  formatPrice,
  type ShippingCalculationResult,
} from "@/lib/api";
import type { Coordinates } from "@/lib/geo/coords";
import { formatBranchDistance } from "@/lib/geo/distance";
import { getBranchDisplayAddress } from "@/lib/geo/google-maps";
import type { BranchWithGeo } from "@/lib/geo/types";

export interface DeliveryLocationCardProps {
  mode?: "checkout" | "address-book";
  calculatingFee?: boolean;
  shippingCalc?: ShippingCalculationResult | null;
  branchesWithGeo: BranchWithGeo[];
  selectedBranchId?: string | null;
  userCoords?: Coordinates | null;
  onOpenBranchPicker: () => void;
}

/**
 * Khối chọn Chi nhánh cửa hàng tối giản, tối ưu cho màn hình nhỏ (mobile):
 * - Chưa chọn: nút khung nét đứt "Chọn chi nhánh cửa hàng"
 * - Đã chọn: bố cục thoáng 2-3 hàng (Tên + Đổi / Địa chỉ full-width / Dải meta km + phí ship)
 */
export function DeliveryLocationCard({
  mode = "checkout",
  calculatingFee = false,
  shippingCalc = null,
  branchesWithGeo,
  selectedBranchId,
  userCoords,
  onOpenBranchPicker,
}: DeliveryLocationCardProps) {
  const activeBranch = React.useMemo(() => {
    const targetId = selectedBranchId || shippingCalc?.branch?.id;
    if (!targetId) return null;
    return branchesWithGeo.find((b) => b.id === targetId) || null;
  }, [selectedBranchId, shippingCalc?.branch?.id, branchesWithGeo]);

  const branchName = activeBranch?.name || shippingCalc?.branch?.name || "";
  const branchAddress = getBranchDisplayAddress(
    activeBranch?.address || shippingCalc?.branch?.address
  );
  const hasSelectedBranch = Boolean(branchName);

  const distanceText = formatBranchDistance(activeBranch, userCoords);

  const showMetaRow = Boolean(
    distanceText || (mode === "checkout" && (calculatingFee || shippingCalc))
  );

  return (
    <div className="space-y-1.5">
      <label className="text-xs font-semibold text-foreground flex items-center gap-1.5">
        <Store className="size-3.5 text-primary shrink-0" />
        <span>
          {mode === "address-book"
            ? "Chi nhánh phục vụ khu vực này"
            : "Chi nhánh cửa hàng"}
        </span>
        {mode === "checkout" ? (
          <span className="text-destructive">*</span>
        ) : (
          <span className="font-normal text-muted-foreground">
            (hỗ trợ định vị GPS)
          </span>
        )}
      </label>

      {!hasSelectedBranch ? (
        <button
          type="button"
          onClick={onOpenBranchPicker}
          className="w-full text-left p-3.5 sm:p-4 rounded-md border border-dashed border-primary/40 bg-primary/5 hover:bg-primary/10 active:scale-[0.99] transition-all flex items-center justify-between gap-3 group"
        >
          <div className="flex items-center gap-3 min-w-0">
            <div className="size-9 rounded-md bg-primary/10 text-primary flex items-center justify-center shrink-0">
              <Store className="size-4.5" />
            </div>
            <div className="min-w-0">
              <p className="text-sm font-semibold text-foreground group-hover:text-primary transition-colors">
                {mode === "address-book"
                  ? "Xem chi nhánh gần bạn & định vị nhanh"
                  : "Chọn chi nhánh cửa hàng"}
              </p>
              <p className="text-xs text-muted-foreground mt-0.5 truncate">
                {mode === "address-book"
                  ? "Bật GPS để tự điền địa chỉ hoặc kiểm tra cửa hàng phục vụ"
                  : "Chọn cửa hàng gần bạn nhất để giao hàng"}
              </p>
            </div>
          </div>
          <ChevronRight className="size-4 text-muted-foreground group-hover:text-primary transition-colors shrink-0" />
        </button>
      ) : (
        <div className="rounded-md border border-border/80 bg-muted/20 p-3 sm:p-3.5 space-y-2.5 transition-colors hover:border-primary/40">
          {/* Hàng 1: Icon + Tên chi nhánh + nút Đổi */}
          <div className="flex items-center justify-between gap-2.5">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="size-8 rounded-lg bg-primary/10 text-primary flex items-center justify-center shrink-0">
                <Store className="size-4" />
              </div>
              <p className="text-sm font-bold text-foreground leading-snug">
                {branchName}
              </p>
            </div>

            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={onOpenBranchPicker}
              className="min-h-0 h-7.5 px-2.5 text-xs font-semibold text-primary border-primary/30 hover:bg-primary/10 shrink-0 rounded-lg"
            >
              <Edit3 className="size-3 mr-1" />
              <span>Đổi</span>
            </Button>
          </div>

          {/* Hàng 2: Địa chỉ đầy đủ thoáng chiều ngang */}
          {branchAddress && (
            <p className="text-xs text-muted-foreground leading-relaxed">
              {branchAddress}
            </p>
          )}

          {/* Hàng 3: Khoảng cách & Phí ship (nếu có) */}
          {showMetaRow && (
            <div className="pt-2 border-t border-border/60 flex items-center justify-between gap-3 text-xs">
              <div>
                {distanceText && (
                  <span className="inline-flex items-center gap-1 font-semibold text-primary tabular-nums">
                    <MapPin className="size-3.5 shrink-0" />
                    <span>{distanceText}</span>
                  </span>
                )}
              </div>

              {mode === "checkout" && (
                <div className="shrink-0">
                  {calculatingFee ? (
                    <span className="inline-flex items-center gap-1.5 text-[11px] text-primary">
                      <Loader2 className="size-3 animate-spin" />
                      <span>Đang tính phí...</span>
                    </span>
                  ) : shippingCalc ? (
                    <span className="text-muted-foreground">
                      Phí ship:{" "}
                      <strong className="font-mono font-bold text-foreground tabular-nums">
                        {formatPrice(shippingCalc.fee)}
                      </strong>
                    </span>
                  ) : null}
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
