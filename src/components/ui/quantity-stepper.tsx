"use client";

import { Minus, Plus } from "lucide-react";
import { cn } from "@/lib/utils";

export interface QuantityStepperProps {
  quantity: number;
  onChange: (delta: number) => void;
  compact?: boolean;
  min?: number;
  max?: number;
}

/** Bộ chọn số lượng vuông vức, viền mảnh kiểu phiếu order nhà hàng */
export function QuantityStepper({
  quantity,
  onChange,
  compact = false,
  min = 1,
  max = 99,
}: QuantityStepperProps) {
  return (
    <div
      className={cn(
        "inline-flex items-stretch overflow-hidden rounded-sm border border-foreground/25 bg-card shrink-0",
        compact ? "h-12" : "h-11"
      )}
    >
      <button
        type="button"
        onClick={() => onChange(-1)}
        disabled={quantity <= min}
        className={cn(
          "min-h-0 flex items-center justify-center text-foreground/80 hover:text-primary hover:bg-primary/5 active:bg-primary/10 disabled:opacity-35 disabled:cursor-not-allowed transition-colors cursor-pointer",
          compact ? "w-9.5" : "w-11"
        )}
        aria-label="Giảm số lượng"
      >
        <Minus className="size-4 stroke-[2.1]" />
      </button>
      <span
        className={cn(
          "flex items-center justify-center border-x border-border/85 text-center font-serif font-semibold text-foreground tabular-nums select-none",
          compact ? "min-w-8.5 px-1.5 text-base" : "min-w-12 px-2 text-base"
        )}
      >
        {quantity}
      </span>
      <button
        type="button"
        onClick={() => onChange(1)}
        disabled={quantity >= max}
        className={cn(
          "min-h-0 flex items-center justify-center text-foreground/80 hover:text-primary hover:bg-primary/5 active:bg-primary/10 disabled:opacity-35 disabled:cursor-not-allowed transition-colors cursor-pointer",
          compact ? "w-9.5" : "w-11"
        )}
        aria-label="Tăng số lượng"
      >
        <Plus className="size-4 stroke-[2.1]" />
      </button>
    </div>
  );
}
