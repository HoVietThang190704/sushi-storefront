"use client";

import * as React from "react";
import Link from "next/link";
import {
  ArrowLeft,
  Banknote,
  Edit3,
  Loader2,
  MapPin,
  PackageCheck,
  QrCode,
  Store,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { SafeImage } from "@/components/ui/safe-image";
import {
  formatPrice,
  type ShippingCalculationResult,
  type StorePaymentConfig,
  type WardLocationItem,
} from "@/lib/api";
import { buildFullDeliveryAddress } from "@/lib/geo/address-format";
import { cn } from "@/lib/utils";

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
  const [acceptedTerms, setAcceptedTerms] = React.useState(false);
  const [termsError, setTermsError] = React.useState(false);

  const fullAddress = buildFullDeliveryAddress(
    streetAddress,
    selectedWard,
    selectedDistrict || currentWardInfo?.district || ""
  );

  const handleFormSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!acceptedTerms) {
      setTermsError(true);
      return;
    }
    setTermsError(false);
    onSubmit(e);
  };

  return (
    <form onSubmit={handleFormSubmit} className="space-y-4">
      {/* Tóm tắt thông tin nhận hàng */}
      <section className="rounded-lg border border-border/80 bg-card p-3.5 sm:p-5 shadow-xs space-y-2.5">
        <div className="flex items-center justify-between gap-2 pb-2.5 border-b border-border/60">
          <div className="flex items-center gap-2 min-w-0">
            <MapPin className="size-4 text-primary shrink-0" />
            <h2 className="text-sm font-semibold text-foreground truncate">
              Thông tin nhận hàng
            </h2>
          </div>

          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={onBackToStep1}
            className="min-h-0 h-7 px-2.5 gap-1 rounded-md text-xs shrink-0 border-primary/30 text-primary hover:bg-primary/10"
          >
            <Edit3 className="size-3" />
            <span>Sửa</span>
          </Button>
        </div>

        <div className="space-y-1 text-xs sm:text-sm">
          <p className="font-semibold text-foreground">
            {customerName}
            <span className="text-muted-foreground font-normal mx-1.5">•</span>
            <span className="font-mono font-medium text-foreground/90">
              {customerPhone}
            </span>
          </p>
          <p className="text-xs text-muted-foreground leading-relaxed">
            {fullAddress}
          </p>
        </div>

        {note && (
          <p className="rounded bg-muted/40 px-2.5 py-1.5 text-xs text-foreground/80">
            <span className="font-medium text-muted-foreground">Ghi chú:</span>{" "}
            {note}
          </p>
        )}

        {shippingCalc?.branch && (
          <div className="pt-2 border-t border-border/60 flex items-center justify-between gap-2 text-xs">
            <span className="inline-flex items-center gap-1.5 text-muted-foreground min-w-0">
              <Store className="size-3.5 text-primary shrink-0" />
              <span className="truncate font-medium text-foreground">
                {shippingCalc.branch.name}
              </span>
            </span>
            <span className="text-muted-foreground shrink-0 whitespace-nowrap">
              Phí ship:{" "}
              <strong className="font-mono font-bold text-primary">
                {formatPrice(currentShippingFee)}
              </strong>
            </span>
          </div>
        )}
      </section>

      {/* Chọn phương thức thanh toán */}
      <section className="rounded-lg border border-border/80 bg-card p-3.5 sm:p-5 shadow-xs space-y-3.5">
        <div className="flex items-center gap-2.5 pb-2.5 border-b border-border/60">
          <span className="font-mono text-xs font-bold text-primary bg-primary/10 px-2 py-0.5 rounded">
            02
          </span>
          <h2 className="font-bold text-base sm:text-lg font-serif text-foreground">
            Phương thức thanh toán
          </h2>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 sm:gap-3">
          {/* COD */}
          <label
            className={cn(
              "flex items-center gap-3 p-3.5 rounded-md border cursor-pointer transition-all",
              paymentMethod === "CASH"
                ? "border-primary bg-primary/[0.04] ring-1 ring-primary/20"
                : "border-border/75 hover:bg-muted/25"
            )}
          >
            <div className="size-10 rounded-lg bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shrink-0">
              <Banknote className="size-5" />
            </div>
            <div className="flex-1 min-w-0">
              <span className="font-semibold text-sm text-foreground block leading-snug">
                Tiền mặt khi nhận (COD)
              </span>
              <span className="text-xs text-muted-foreground block truncate mt-0.5">
                Trả trực tiếp cho shipper
              </span>
            </div>
            <input
              type="radio"
              name="paymentMethod"
              checked={paymentMethod === "CASH"}
              onChange={() => onChangePaymentMethod("CASH")}
              className="size-4 shrink-0 accent-primary"
            />
          </label>

          {/* VietQR */}
          <label
            className={cn(
              "flex items-center gap-3 p-3.5 rounded-md border cursor-pointer transition-all",
              paymentMethod === "VIETQR"
                ? "border-primary bg-primary/[0.04] ring-1 ring-primary/20"
                : "border-border/75 hover:bg-muted/25"
            )}
          >
            <div className="size-10 rounded-lg bg-primary/10 text-primary flex items-center justify-center shrink-0">
              <QrCode className="size-5" />
            </div>
            <div className="flex-1 min-w-0">
              <span className="font-semibold text-sm text-foreground block leading-snug">
                Chuyển khoản VietQR
              </span>
              <span className="text-xs text-muted-foreground block truncate mt-0.5">
                Quét mã QR tự điền số tiền
              </span>
            </div>
            <input
              type="radio"
              name="paymentMethod"
              checked={paymentMethod === "VIETQR"}
              onChange={() => onChangePaymentMethod("VIETQR")}
              className="size-4 shrink-0 accent-primary"
            />
          </label>
        </div>

        {/* Thông tin chuyển khoản VietQR */}
        {paymentMethod === "VIETQR" && (
          <div className="p-3 sm:p-4 rounded-md bg-muted/35 border border-border/80 space-y-2.5">
            <div className="flex items-center gap-2 text-xs font-semibold text-primary">
              <QrCode className="size-4 shrink-0" />
              <span>Thông tin tài khoản nhận chuyển khoản</span>
            </div>

            <div className="flex flex-col sm:flex-row gap-3 items-center bg-card p-3 rounded-md border border-border/60">
              {paymentConfig?.qrImageUrl && (
                <div className="relative size-22 rounded-md overflow-hidden border bg-white p-1 shrink-0 flex items-center justify-center">
                  <SafeImage
                    src={paymentConfig.qrImageUrl}
                    alt="Mã QR"
                    fill
                    sizes="88px"
                    className="object-contain p-1"
                    fallbackSrc="/images/placeholder-dish.svg"
                    fallbackText="QR"
                  />
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-4 gap-y-2 text-xs text-muted-foreground flex-1 w-full">
                <div>
                  <span>Ngân hàng</span>
                  <p className="font-semibold text-foreground">
                    {paymentConfig?.bankName || "—"}
                  </p>
                </div>
                <div>
                  <span>Chủ tài khoản</span>
                  <p className="font-semibold text-foreground uppercase">
                    {paymentConfig?.accountHolder || "—"}
                  </p>
                </div>
                <div>
                  <span>Số tài khoản</span>
                  <p className="font-mono font-bold text-primary">
                    {paymentConfig?.accountNumber || "—"}
                  </p>
                </div>
                <div>
                  <span>Số tiền thanh toán</span>
                  <p className="font-mono font-bold text-foreground">
                    {formatPrice(calculatedTotal)}
                  </p>
                </div>
              </div>
            </div>

            <p className="text-[11px] text-muted-foreground leading-relaxed">
              Sau khi xác nhận đặt hàng, mã QR kích thước lớn kèm nội dung chuyển
              khoản theo mã đơn sẽ hiển thị để bạn quét nhanh.
            </p>
          </div>
        )}
      </section>

      {/* Đồng ý điều khoản giao dịch & bảo vệ dữ liệu cá nhân (Luật 2026) */}
      <div
        className={cn(
          "rounded-md border p-3.5 text-xs leading-relaxed transition-colors",
          termsError && !acceptedTerms
            ? "border-destructive/60 bg-destructive/5 text-foreground"
            : "border-border/75 bg-card text-muted-foreground"
        )}
      >
        <label className="flex items-start gap-2.5 cursor-pointer select-none">
          <input
            type="checkbox"
            checked={acceptedTerms}
            onChange={(e) => {
              setAcceptedTerms(e.target.checked);
              if (e.target.checked) setTermsError(false);
            }}
            disabled={isSubmitting}
            className="mt-0.5 size-4 shrink-0 rounded border-border accent-primary cursor-pointer"
          />
          <span>
            Tôi xác nhận đã đọc và đồng ý với{" "}
            <Link
              href="/terms"
              target="_blank"
              className="font-semibold text-primary hover:underline"
            >
              Điều kiện giao dịch chung
            </Link>
            ,{" "}
            <Link
              href="/policies"
              target="_blank"
              className="font-semibold text-primary hover:underline"
            >
              Chính sách vận chuyển &amp; đổi trả
            </Link>{" "}
            và cho phép xử lý dữ liệu đặt hàng theo{" "}
            <Link
              href="/privacy"
              target="_blank"
              className="font-semibold text-primary hover:underline"
            >
              Chính sách bảo vệ dữ liệu cá nhân
            </Link>
            .
          </span>
        </label>
        {termsError && !acceptedTerms && (
          <p className="mt-1.5 pl-6.5 text-[11px] font-medium text-destructive">
            Vui lòng tích chọn đồng ý trước khi xác nhận đặt hàng.
          </p>
        )}
      </div>

      {/* Các nút điều hướng Bước 2 */}
      <div className="pt-1">
        <div className="flex flex-col sm:flex-row gap-3">
          <Button
            type="button"
            variant="outline"
            onClick={onBackToStep1}
            disabled={isSubmitting}
            className="hidden sm:inline-flex h-12 rounded-md px-5 text-sm font-medium border-border/80 hover:bg-muted/40 transition-colors"
          >
            <ArrowLeft className="size-4 mr-1.5" />
            <span>Quay lại</span>
          </Button>

          <Button
            type="submit"
            size="lg"
            disabled={isSubmitting || calculatingFee || !shippingCalc}
            className="w-full sm:flex-1 h-12 rounded-md text-sm sm:text-base font-semibold shadow-md shadow-primary/20 hover:shadow-lg hover:shadow-primary/30 active:scale-[0.99] transition-all flex items-center justify-center gap-2"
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
      </div>
    </form>
  );
}
