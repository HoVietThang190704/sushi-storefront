"use client";

import { AlertCircle, ChevronRight, MapPin } from "lucide-react";
import { cn } from "@/lib/utils";

export interface DeliveryWardFieldProps {
  ward: string;
  district: string;
  /** undefined = chưa biết (chưa có danh sách phường). */
  isSupported?: boolean;
  disabled?: boolean;
  onOpenWardPicker: () => void;
}

/**
 * Phường / xã NƠI KHÁCH NHẬN HÀNG – dùng để tính phí ship.
 * GPS tự chọn khi khách bật vị trí; khách vẫn bấm để đổi được.
 * Phường không có giao hàng -> hiện thêm cảnh báo bên dưới.
 */
export function DeliveryWardField({
  ward,
  district,
  isSupported,
  disabled = false,
  onOpenWardPicker,
}: DeliveryWardFieldProps) {
  const isUnsupported = Boolean(ward) && isSupported === false;

  return (
    <div className="space-y-1.5">
      <span className="text-xs font-semibold text-foreground flex items-center gap-1.5">
        <MapPin className="size-3.5 text-primary shrink-0" />
        <span>Phường / Xã nhận hàng (TP. Hồ Chí Minh)</span>
        <span className="text-destructive">*</span>
      </span>

      <button
        type="button"
        onClick={onOpenWardPicker}
        disabled={disabled}
        className={cn(
          "flex min-h-11 w-full items-center justify-between gap-2 rounded-md border bg-background px-3.5 py-2 text-left text-sm transition-colors hover:border-primary/50",
          isUnsupported ? "border-amber-500/50" : "border-input"
        )}
      >
        <span
          className={cn(
            "truncate",
            ward ? "font-medium text-foreground" : "text-muted-foreground"
          )}
        >
          {ward
            ? `${ward}${district ? ` — ${district}` : ""}`
            : "Chọn phường / xã nơi nhận hàng"}
        </span>
        <ChevronRight className="size-4 shrink-0 text-muted-foreground" />
      </button>

      {isUnsupported && (
        <p
          role="alert"
          className="flex items-start gap-1.5 text-xs font-medium text-amber-700 dark:text-amber-400"
        >
          <AlertCircle className="size-3.5 shrink-0 mt-px" />
          <span>
            Chưa hỗ trợ giao hàng tới vị trí của bạn. Vui lòng chọn khu vực khác.
          </span>
        </p>
      )}
    </div>
  );
}
