"use client";

import * as React from "react";
import { ChevronDown, Loader2, ShoppingBag, Truck } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { SafeImage } from "@/components/ui/safe-image";
import {
  formatPrice,
  type ShippingCalculationResult,
  type WardLocationItem,
} from "@/lib/api";
import type { CartItem } from "@/lib/cart-store";
import { cn } from "@/lib/utils";

interface ShippingFeeStatusProps {
  calculatingFee: boolean;
  selectedWard: string;
  currentWardInfo?: WardLocationItem | null;
  currentShippingFee: number;
  compact?: boolean;
}

function ShippingFeeStatus({
  calculatingFee,
  selectedWard,
  currentWardInfo,
  currentShippingFee,
  compact = false,
}: ShippingFeeStatusProps) {
  if (calculatingFee) {
    return (
      <Loader2
        className={cn("animate-spin inline", compact ? "size-3" : "size-3.5")}
      />
    );
  }
  if (!selectedWard) {
    return (
      <span
        className={cn(
          "text-muted-foreground font-sans",
          compact ? "text-2xs" : "text-xs",
        )}
      >
        Chọn phường/xã
      </span>
    );
  }
  if (currentWardInfo && !currentWardInfo.isSupported) {
    return (
      <span
        className={cn(
          "text-destructive font-sans font-medium",
          compact ? "text-2xs" : "text-xs",
        )}
      >
        Chưa hỗ trợ
      </span>
    );
  }
  return <>{formatPrice(currentShippingFee)}</>;
}

export interface CheckoutOrderSummarySharedProps {
  items: CartItem[];
  subtotalPrice: number;
  currentShippingFee: number;
  calculatedTotal: number;
  calculatingFee: boolean;
  selectedWard: string;
  currentWardInfo?: WardLocationItem | null;
  shippingCalc: ShippingCalculationResult | null;
}

export interface CheckoutMobileSummaryProps
  extends CheckoutOrderSummarySharedProps {
  isOpen: boolean;
  onToggle: () => void;
}

export function CheckoutMobileSummary({
  items,
  subtotalPrice,
  currentShippingFee,
  calculatedTotal,
  calculatingFee,
  selectedWard,
  currentWardInfo,
  shippingCalc,
  isOpen,
  onToggle,
}: CheckoutMobileSummaryProps) {
  return (
    <div className="lg:hidden mb-3 rounded-xl border border-border/70 bg-card overflow-hidden shadow-2xs">
      <button
        type="button"
        onClick={onToggle}
        className="w-full px-3.5 py-2.5 flex items-center justify-between text-xs font-semibold bg-muted/25 hover:bg-muted/35 active:bg-muted/40 transition-colors"
      >
        <div className="flex items-center gap-1.5 text-primary font-medium">
          <ShoppingBag className="size-3.5" />
          <span>Xem đơn hàng ({items.length} món)</span>
          <ChevronDown
            className={cn(
              "size-3 text-muted-foreground transition-transform duration-200",
              isOpen && "rotate-180",
            )}
          />
        </div>
        <span className="font-mono text-sm font-bold text-foreground">
          {shippingCalc
            ? formatPrice(calculatedTotal)
            : `${formatPrice(subtotalPrice)} + ship`}
        </span>
      </button>

      {isOpen && (
        <div className="p-3.5 pt-2 border-t border-border/60 space-y-2.5">
          <div className="max-h-56 overflow-y-auto divide-y divide-border/40 pr-1 space-y-2">
            {items.map((item) => (
              <div
                key={item.id}
                className="pt-2 first:pt-0 flex items-center gap-2.5"
              >
                <div className="relative size-10 rounded-lg overflow-hidden bg-muted/30 shrink-0 border border-border/50">
                  <SafeImage
                    src={item.imageUrl || "/images/placeholder-dish.svg"}
                    alt={item.name}
                    fill
                    sizes="40px"
                    className="object-cover"
                    fallbackSrc="/images/placeholder-dish.svg"
                    fallbackText={item.name}
                  />
                </div>
                <div className="flex-1 min-w-0">
                  <h4 className="text-xs font-semibold text-foreground truncate">
                    {item.name}
                  </h4>
                  <p className="text-[11px] text-muted-foreground">
                    {item.quantity} x {formatPrice(item.price)}
                  </p>
                </div>
                <span className="font-mono font-bold text-xs text-foreground">
                  {formatPrice(item.price * item.quantity)}
                </span>
              </div>
            ))}
          </div>

          <div className="pt-2 border-t border-border/60 space-y-1.5 text-xs">
            <div className="flex justify-between items-baseline">
              <span className="text-muted-foreground">Tiền món:</span>
              <span className="font-mono font-medium">
                {formatPrice(subtotalPrice)}
              </span>
            </div>
            <div className="flex justify-between items-baseline">
              <span className="text-muted-foreground flex items-center gap-1">
                <Truck className="size-3 text-primary" />
                <span>Phí giao hàng:</span>
              </span>
              <span className="font-mono font-semibold text-primary">
                <ShippingFeeStatus
                  calculatingFee={calculatingFee}
                  selectedWard={selectedWard}
                  currentWardInfo={currentWardInfo}
                  currentShippingFee={currentShippingFee}
                  compact
                />
              </span>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export function CheckoutDesktopSummary({
  items,
  subtotalPrice,
  currentShippingFee,
  calculatedTotal,
  calculatingFee,
  selectedWard,
  currentWardInfo,
}: CheckoutOrderSummarySharedProps) {
  return (
    <div className="hidden lg:block lg:col-span-5">
      <div className="rounded-2xl border border-border/80 bg-card p-6 shadow-sm space-y-6 sticky top-24">
        <div className="flex items-center justify-between pb-4 border-b border-border/70">
          <h3 className="font-bold text-lg font-serif text-foreground">
            Đơn Hàng Giao Tận Nơi
          </h3>
          <Badge variant="secondary" className="font-mono text-xs">
            {items.length} món
          </Badge>
        </div>

        <div className="max-h-80 overflow-y-auto divide-y divide-border/40 pr-1 space-y-2">
          {items.map((item) => (
            <div key={item.id} className="pt-2 flex items-center gap-3">
              <div className="relative size-12 rounded-lg overflow-hidden bg-muted/30 shrink-0 border border-border/50">
                <SafeImage
                  src={item.imageUrl || "/images/placeholder-dish.svg"}
                  alt={item.name}
                  fill
                  sizes="48px"
                  className="object-cover"
                  fallbackSrc="/images/placeholder-dish.svg"
                  fallbackText={item.name}
                />
              </div>
              <div className="flex-1 min-w-0">
                <h4 className="text-xs font-semibold text-foreground truncate">
                  {item.name}
                </h4>
                <p className="text-[11px] text-muted-foreground">
                  {item.quantity} x {formatPrice(item.price)}
                </p>
              </div>
              <span className="font-mono font-bold text-xs text-foreground">
                {formatPrice(item.price * item.quantity)}
              </span>
            </div>
          ))}
        </div>

        <div className="pt-4 border-t border-border/70 space-y-2.5 text-sm">
          <div className="flex justify-between text-muted-foreground">
            <span>Tiền món ăn</span>
            <span className="font-mono font-medium text-foreground">
              {formatPrice(subtotalPrice)}
            </span>
          </div>
          <div className="flex justify-between text-muted-foreground items-baseline">
            <span className="flex items-center gap-1.5">
              <Truck className="size-4 text-primary" />
              <span>Phí giao hàng:</span>
            </span>
            <span className="font-mono font-medium text-foreground">
              <ShippingFeeStatus
                calculatingFee={calculatingFee}
                selectedWard={selectedWard}
                currentWardInfo={currentWardInfo}
                currentShippingFee={currentShippingFee}
              />
            </span>
          </div>
          <div className="flex justify-between text-muted-foreground">
            <span>Hộp giữ lạnh &amp; Đá gel</span>
            <span className="font-medium text-emerald-600 dark:text-emerald-400">
              Miễn phí
            </span>
          </div>
          <div className="pt-3 border-t border-border/70 flex justify-between items-baseline">
            <span className="font-bold text-base text-foreground">
              Tổng thanh toán
            </span>
            <span className="text-2xl font-extrabold text-primary font-mono tracking-tight">
              {formatPrice(calculatedTotal)}
            </span>
          </div>
        </div>

        <div className="p-3.5 rounded-xl bg-muted/30 border border-border/50 text-xs text-muted-foreground space-y-1.5">
          <div className="flex items-center gap-1.5 font-medium text-foreground">
            <Truck className="size-4 text-primary shrink-0" />
            <span>Cam kết giao hàng tươi ngon</span>
          </div>
          <p className="leading-relaxed">
            Món ăn được chế biến ngay sau khi xác nhận đơn và vận chuyển bằng
            túi giữ nhiệt chuyên dụng để giữ trọn vẹn hương vị Nhật Bản.
          </p>
        </div>
      </div>
    </div>
  );
}
