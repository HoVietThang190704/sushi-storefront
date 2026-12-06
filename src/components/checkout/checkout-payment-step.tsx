"use client";

import * as React from "react";
import {
  ArrowLeft,
  Banknote,
  Edit3,
  Loader2,
  MapPin,
  PackageCheck,
  QrCode,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { SafeImage } from "@/components/ui/safe-image";
import {
  formatPrice,
  type ShippingCalculationResult,
  type StorePaymentConfig,
  type WardLocationItem,
} from "@/lib/api";

export interface CheckoutPaymentStepProps {
  customerName: string;
  customerPhone: string;
  streetAddress: string;
  selectedWard: string;
  selectedDistrict: string;
  currentWardInfo?: WardLocationItem | null;
  shippingCalc: ShippingCalculationResult | null;
  currentShippingFee: number;
  calculatedTotal: number;
  note: string;
  paymentMethod: "CASH" | "VIETQR";
  onChangePaymentMethod: (method: "CASH" | "VIETQR") => void;
  paymentConfig: StorePaymentConfig | null;
  isSubmitting: boolean;
  calculatingFee: boolean;
  onBackToStep1: () => void;
  onSubmit: (e: React.FormEvent) => void;
}

export function CheckoutPaymentStep({
  customerName,
  customerPhone,
  streetAddress,
  selectedWard,
  selectedDistrict,
  currentWardInfo,
  shippingCalc,
  currentShippingFee,
  calculatedTotal,
  note,
  paymentMethod,
  onChangePaymentMethod,
  paymentConfig,
  isSubmitting,
  calculatingFee,
  onBackToStep1,
  onSubmit,
}: CheckoutPaymentStepProps) {
  return (
    <form onSubmit={onSubmit} className="space-y-4 sm:space-y-6">
      {/* Tóm tắt thông tin nhận hàng */}
      <div className="rounded-xl sm:rounded-2xl border border-primary/20 bg-primary/5 p-3.5 sm:p-5 flex items-start justify-between gap-3 shadow-xs">
        <div className="space-y-1">
          <span className="text-[10px] sm:text-[11px] font-semibold text-primary uppercase tracking-wider block">
            Địa chỉ nhận hàng (Đã xác nhận)
          </span>
          <h3 className="font-bold text-sm sm:text-base text-foreground">
            {customerName} • {customerPhone}
          </h3>
          <p className="text-xs text-foreground/90 font-medium flex items-center gap-1.5">
            <MapPin className="size-3.5 text-primary shrink-0" />
            <span>
              {streetAddress}, {selectedWard},{" "}
              {selectedDistrict || currentWardInfo?.district}, TP.HCM
            </span>
          </p>
          {shippingCalc?.branch && (
            <p className="text-[11px] text-muted-foreground">
              Chi nhánh giao: <strong>{shippingCalc.branch.name}</strong> • Phí
              ship:{" "}
              <strong className="text-primary font-mono">
                {formatPrice(currentShippingFee)}
              </strong>
            </p>
          )}
          {note && (
            <p className="text-xs text-foreground/80 italic pt-0.5">
              Ghi chú: &ldquo;{note}&rdquo;
            </p>
          )}
        </div>

        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={onBackToStep1}
          className="gap-1.5 rounded-xl text-xs h-7.5 sm:h-8 shrink-0 border-primary/30 text-primary hover:bg-primary/10"
        >
          <Edit3 className="size-3.5" />
          <span>Sửa</span>
        </Button>
      </div>

      {/* Chọn phương thức thanh toán */}
      <div className="rounded-2xl border border-border/80 bg-card p-4 sm:p-7 shadow-xs space-y-4 sm:space-y-5">
        <div className="pb-3 sm:pb-4 border-b border-border/60">
          <h2 className="font-bold text-base sm:text-lg font-serif text-foreground">
            Phương Thức Thanh Toán
          </h2>
          <p className="text-xs text-muted-foreground mt-0.5">
            Lựa chọn hình thức thanh toán thuận tiện nhất cho đơn giao hàng của
            bạn
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-3.5">
          {/* COD */}
          <label
            className={`flex flex-col justify-between p-4 rounded-xl border cursor-pointer transition-all ${
              paymentMethod === "CASH"
                ? "border-primary bg-primary/5 shadow-xs"
                : "border-border/70 hover:bg-muted/20"
            }`}
          >
            <div className="flex items-start justify-between">
              <div className="size-9 rounded-lg bg-emerald-500/10 text-emerald-600 flex items-center justify-center mb-2">
                <Banknote className="size-5" />
              </div>
              <input
                type="radio"
                name="paymentMethod"
                checked={paymentMethod === "CASH"}
                onChange={() => onChangePaymentMethod("CASH")}
                className="size-4 text-primary accent-primary"
              />
            </div>
            <div>
              <span className="font-bold text-sm text-foreground block">
                Thanh toán khi nhận hàng (COD)
              </span>
              <span className="text-xs text-muted-foreground mt-0.5 block">
                Trả tiền mặt trực tiếp cho shipper khi nhận được sushi tươi ngon
              </span>
            </div>
          </label>

          {/* VietQR */}
          <label
            className={`flex flex-col justify-between p-4 rounded-xl border cursor-pointer transition-all ${
              paymentMethod === "VIETQR"
                ? "border-primary bg-primary/5 shadow-xs"
                : "border-border/70 hover:bg-muted/20"
            }`}
          >
            <div className="flex items-start justify-between">
              <div className="size-9 rounded-lg bg-primary/10 text-primary flex items-center justify-center mb-2">
                <QrCode className="size-5" />
              </div>
              <input
                type="radio"
                name="paymentMethod"
                checked={paymentMethod === "VIETQR"}
                onChange={() => onChangePaymentMethod("VIETQR")}
                className="size-4 text-primary accent-primary"
              />
            </div>
            <div>
              <span className="font-bold text-sm text-foreground block">
                Chuyển khoản VietQR
              </span>
              <span className="text-xs text-muted-foreground mt-0.5 block">
                Quét mã QR tự động điền số tài khoản, số tiền và nội dung
              </span>
            </div>
          </label>
        </div>

        {/* Thông tin chuyển khoản VietQR */}
        {paymentMethod === "VIETQR" && (
          <div className="p-4 rounded-xl bg-muted/40 border border-border/80 space-y-3">
            <div className="flex items-center gap-2 text-xs font-semibold text-primary">
              <QrCode className="size-4" />
              <span>Thông tin tài khoản nhận chuyển khoản của quán:</span>
            </div>

            <div className="flex flex-col sm:flex-row gap-3 items-center bg-card p-3 rounded-lg border border-border/60">
              {paymentConfig?.qrImageUrl && (
                <div className="relative size-24 rounded-lg overflow-hidden border bg-white p-1 shrink-0 flex items-center justify-center">
                  <SafeImage
                    src={paymentConfig.qrImageUrl}
                    alt="Mã QR"
                    fill
                    sizes="96px"
                    className="object-contain p-1"
                    fallbackSrc="/images/placeholder-dish.svg"
                    fallbackText="QR"
                  />
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs text-muted-foreground flex-1 w-full">
                <div>
                  <span>Ngân hàng:</span>
                  <p className="font-semibold text-foreground">
                    {paymentConfig?.bankName || "—"}
                  </p>
                </div>
                <div>
                  <span>Chủ tài khoản:</span>
                  <p className="font-semibold text-foreground uppercase">
                    {paymentConfig?.accountHolder || "—"}
                  </p>
                </div>
                <div>
                  <span>Số tài khoản:</span>
                  <p className="font-mono font-bold text-primary text-sm sm:text-xs">
                    {paymentConfig?.accountNumber || "—"}
                  </p>
                </div>
                <div>
                  <span>Số tiền thanh toán:</span>
                  <p className="font-mono font-bold text-foreground text-sm sm:text-xs">
                    {formatPrice(calculatedTotal)}
                  </p>
                </div>
              </div>
            </div>

            <p className="text-[11px] text-muted-foreground italic leading-relaxed">
              * Sau khi xác nhận đặt hàng, màn hình sẽ hiển thị mã QR kích thước
              đầy đủ cùng nội dung chuyển khoản theo mã đơn để bạn quét nhanh
              bằng ứng dụng ngân hàng.
            </p>
          </div>
        )}
      </div>

      {/* Các nút điều hướng Bước 2 */}
      <div className="space-y-3 pt-2">
        <div className="flex flex-col sm:flex-row gap-3">
          <Button
            type="button"
            variant="outline"
            onClick={onBackToStep1}
            disabled={isSubmitting}
            className="hidden sm:inline-flex h-12.5 rounded-xl px-5 text-sm font-medium border-border/80 hover:bg-muted/40 transition-colors"
          >
            <ArrowLeft className="size-4 mr-1.5" />
            <span>Quay lại địa chỉ</span>
          </Button>

          <Button
            type="submit"
            size="lg"
            disabled={isSubmitting || calculatingFee || !shippingCalc}
            className="w-full sm:flex-1 h-12.5 rounded-xl text-sm sm:text-base font-semibold shadow-md shadow-primary/20 hover:shadow-lg hover:shadow-primary/30 active:scale-[0.99] transition-all flex items-center justify-center gap-2"
          >
            {isSubmitting ? (
              <>
                <Loader2 className="size-5 animate-spin" />
                <span>Đang xử lý đơn hàng...</span>
              </>
            ) : (
              <>
                <PackageCheck className="size-4.5 stroke-[2.2]" />
                <span>Xác nhận Đặt hàng</span>
                <span className="h-4 w-px bg-primary-foreground/30 mx-0.5" />
                <span className="font-mono font-bold tracking-tight">
                  {formatPrice(calculatedTotal)}
                </span>
              </>
            )}
          </Button>
        </div>

        <button
          type="button"
          onClick={onBackToStep1}
          disabled={isSubmitting}
          className="sm:hidden w-full py-2.5 flex items-center justify-center gap-1.5 text-xs font-medium text-muted-foreground hover:text-foreground active:text-primary transition-colors"
        >
          <ArrowLeft className="size-3.5" />
          <span>Quay lại chỉnh sửa địa chỉ</span>
        </button>
      </div>
    </form>
  );
}
