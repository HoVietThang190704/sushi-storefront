"use client";

import * as React from "react";
import { AlertCircle, RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { ModalPortal } from "@/components/ui/modal-portal";

export interface CancelOrderModalProps {
  isOpen: boolean;
  orderCode?: string;
  cancelReason: string;
  onChangeCancelReason: (value: string) => void;
  isCancelling: boolean;
  onClose: () => void;
  onConfirm: () => void;
}

export function CancelOrderModal({
  isOpen,
  orderCode,
  cancelReason,
  onChangeCancelReason,
  isCancelling,
  onClose,
  onConfirm,
}: CancelOrderModalProps) {
  return (
    <ModalPortal
      isOpen={isOpen}
      onClose={() => {
        if (!isCancelling) onClose();
      }}
      backdropClassName="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 dark:bg-black/75 backdrop-blur-sm overscroll-none animate-in fade-in-50"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="bg-card border border-border rounded-2xl max-w-md w-full p-6 shadow-xl space-y-4"
        role="dialog"
        aria-modal="true"
      >
        <div className="flex items-center gap-3 text-destructive">
          <AlertCircle className="size-6 shrink-0" />
          <h3 className="text-base font-bold text-foreground">
            Xác nhận hủy đơn hàng
          </h3>
        </div>

        <p className="text-xs text-muted-foreground leading-relaxed">
          Bạn có chắc chắn muốn hủy đơn hàng{" "}
          <strong className="font-mono text-foreground">{orderCode}</strong>{" "}
          không? Hành động này không thể hoàn tác.
        </p>

        <div>
          <Label
            htmlFor="cancelReason"
            className="text-xs font-medium block mb-1"
          >
            Lý do hủy (không bắt buộc):
          </Label>
          <Input
            id="cancelReason"
            placeholder="Ví dụ: Đổi ý, muốn đặt món khác..."
            value={cancelReason}
            onChange={(e) => onChangeCancelReason(e.target.value)}
            className="text-xs"
          />
        </div>

        <div className="flex items-center justify-end gap-2 pt-2">
          <Button
            variant="outline"
            size="sm"
            disabled={isCancelling}
            onClick={onClose}
            className="rounded-xl text-xs"
          >
            Giữ lại đơn
          </Button>
          <Button
            variant="destructive"
            size="sm"
            disabled={isCancelling}
            onClick={onConfirm}
            className="rounded-xl text-xs gap-1.5"
          >
            {isCancelling ? (
              <>
                <RefreshCw className="size-3.5 animate-spin" />
                <span>Đang hủy...</span>
              </>
            ) : (
              <span>Xác nhận hủy đơn</span>
            )}
          </Button>
        </div>
      </div>
    </ModalPortal>
  );
}
