"use client";

import * as React from "react";
import {
  Calendar,
  Check,
  CheckCircle2,
  ChefHat,
  Clock,
  Copy,
  CreditCard,
  FileText,
  MapPin,
  Package,
  Phone,
  PhoneCall,
  RefreshCw,
  ShoppingBag,
  Truck,
  User,
  XCircle,
} from "lucide-react";
import { BankTransferQrBox } from "@/components/payment/bank-transfer-qr-box";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { formatPrice, type TrackOrderResponse } from "@/lib/api";
import {
  getPaymentMethodLabel,
  OrderStatusBadge,
} from "@/lib/order-display";
import { cn } from "@/lib/utils";

const ORDER_STEPS = [
  { key: "PENDING", label: "Tiếp nhận", desc: "Chờ xác nhận đơn", icon: Clock },
  {
    key: "CONFIRMED",
    label: "Đã nhận",
    desc: "Cửa hàng đã xác nhận",
    icon: CheckCircle2,
  },
  {
    key: "PREPARING",
    label: "Chế biến",
    desc: "Bếp đang thực hiện",
    icon: ChefHat,
  },
  {
    key: "READY_FOR_PICKUP",
    label: "Đóng gói",
    desc: "Hộp giữ nhiệt sẵn sàng",
    icon: Package,
  },
  {
    key: "DELIVERING",
    label: "Giao hàng",
    desc: "Shipper đang giao tới",
    icon: Truck,
  },
  {
    key: "COMPLETED",
    label: "Hoàn tất",
    desc: "Đã giao thành công",
    icon: CheckCircle2,
  },
];

function getStepIndex(status: string): number {
  switch (status) {
    case "PENDING":
      return 0;
    case "CONFIRMED":
      return 1;
    case "PREPARING":
      return 2;
    case "READY_FOR_PICKUP":
      return 3;
    case "DELIVERING":
      return 4;
    case "COMPLETED":
      return 5;
    default:
      return -1;
  }
}

export interface TrackOrderResultProps {
  order: TrackOrderResponse;
  copied: boolean;
  refreshing: boolean;
  contactPhone: string;
  contactPhoneTel: string;
  onCopyCode: (code: string) => void;
  onRefresh: () => void;
  onOpenCancelModal: () => void;
}

export function TrackOrderResult({
  order,
  copied,
  refreshing,
  contactPhone,
  contactPhoneTel,
  onCopyCode,
  onRefresh,
  onOpenCancelModal,
}: TrackOrderResultProps) {
  const currentStep = getStepIndex(order.status);
  const isCancelled = order.status === "CANCELLED";
  const isBankTransfer =
    order.paymentMethod === "VIETQR" || order.paymentMethod === "BANK_TRANSFER";

  return (
    <div className="space-y-6 sm:space-y-8 animate-in fade-in-50 duration-300">
      {/* THÔNG TIN CHUNG & TIMELINE */}
      <div className="rounded-2xl border border-border/80 bg-card p-4 sm:p-7 shadow-xs">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 sm:gap-4 pb-4 sm:pb-6 border-b border-border/80">
          <div className="space-y-1.5 min-w-0">
            <div className="flex items-center justify-between sm:justify-start gap-2.5 flex-wrap">
              <div className="flex items-center gap-2 min-w-0">
                <span className="text-lg sm:text-2xl font-bold font-mono tracking-wide text-foreground whitespace-nowrap">
                  {order.code}
                </span>
                <button
                  type="button"
                  onClick={() => onCopyCode(order.code)}
                  className="p-1.5 rounded-lg border border-border/70 hover:bg-muted text-muted-foreground hover:text-foreground transition-colors shrink-0"
                  title="Sao chép mã đơn"
                >
                  {copied ? (
                    <Check className="size-3.5 text-primary" />
                  ) : (
                    <Copy className="size-3.5" />
                  )}
                </button>
              </div>
              <OrderStatusBadge status={order.status} />
            </div>

            <p className="text-2xs sm:text-xs text-muted-foreground flex items-center gap-1.5">
              <Calendar className="size-3.5 shrink-0" />
              <span>
                Đặt lúc: {new Date(order.createdAt).toLocaleString("vi-VN")}
              </span>
            </p>
          </div>

          <div className="flex items-center gap-2 pt-1 sm:pt-0 shrink-0">
            <Button
              variant="outline"
              size="sm"
              disabled={refreshing}
              onClick={onRefresh}
              className="gap-1.5 rounded-xl text-xs h-9 bg-secondary/30 hover:bg-secondary/60"
            >
              <RefreshCw
                className={cn("size-3.5", refreshing && "animate-spin")}
              />
              <span>Làm mới</span>
            </Button>

            {order.canCancel && (
              <Button
                variant="destructive"
                size="sm"
                onClick={onOpenCancelModal}
                className="gap-1.5 rounded-xl text-xs h-9"
              >
                <XCircle className="size-3.5" />
                <span>Hủy đơn</span>
              </Button>
            )}
          </div>
        </div>

        {/* TIMELINE TIẾN ĐỘ */}
        <div className="pt-6 sm:pt-8 pb-3">
          {isCancelled ? (
            <div className="p-4 rounded-xl bg-destructive/10 border border-destructive/20 flex items-start gap-3">
              <XCircle className="size-5 text-destructive shrink-0 mt-0.5" />
              <div>
                <h4 className="text-sm font-semibold text-destructive">
                  Đơn hàng này đã bị hủy
                </h4>
                <p className="text-xs text-muted-foreground mt-0.5">
                  Đơn đã dừng chế biến. Mọi thắc mắc xin vui lòng liên hệ quầy
                  thu ngân hoặc hotline hỗ trợ.
                </p>
              </div>
            </div>
          ) : (
            <div>
              <h3 className="text-2xs sm:text-xs font-bold uppercase tracking-wider text-muted-foreground mb-5 sm:mb-6">
                Tiến độ thực hiện món ăn
              </h3>

              {/* Desktop Step Bar */}
              <div className="hidden sm:grid grid-cols-6 gap-2 text-center relative">
                <div aria-hidden="true" className="absolute left-[8.3%] right-[8.3%] top-5 h-[2px] bg-border/80 z-0">
                  <div className="h-full bg-primary transition-all duration-500" style={{ width: `${Math.max(0, Math.min(100, (currentStep / (ORDER_STEPS.length - 1)) * 100))}%` }} />
                </div>
                {ORDER_STEPS.map((step, idx) => {
                  const isDone = currentStep >= idx;
                  const isCurrent = currentStep === idx;
                  const Icon = step.icon;

                  return (
                    <div key={step.key} className="relative z-10 space-y-2">
                      <div
                        className={cn(
                          "size-10 rounded-full flex items-center justify-center mx-auto transition-all duration-300",
                          isCurrent &&
                            "bg-primary text-primary-foreground ring-4 ring-primary/20 scale-105 shadow-sm",
                          isDone &&
                            !isCurrent &&
                            "bg-primary text-primary-foreground",
                          !isDone &&
                            "bg-muted text-muted-foreground border border-border",
                        )}
                      >
                        <Icon className="size-4.5" />
                      </div>
                      <div>
                        <span
                          className={cn(
                            "text-xs font-semibold block leading-tight",
                            isCurrent
                              ? "text-primary font-bold"
                              : isDone
                                ? "text-foreground"
                                : "text-muted-foreground",
                          )}
                        >
                          {step.label}
                        </span>
                        <span className="text-[10px] text-muted-foreground leading-tight block mt-0.5">
                          {step.desc}
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Mobile Step List */}
              <div className="sm:hidden relative space-y-4 before:absolute before:left-[15px] before:top-3 before:bottom-3 before:w-[2px] before:bg-border/70 before:content-['']">
                {ORDER_STEPS.map((step, idx) => {
                  const isDone = currentStep >= idx;
                  const isCurrent = currentStep === idx;
                  const Icon = step.icon;

                  return (
                    <div
                      key={step.key}
                      className="flex items-start gap-3 relative"
                    >
                      {idx < ORDER_STEPS.length - 1 && (
                        <div
                          className={cn(
                            "absolute left-4 top-8 w-0.5 h-6 -ml-[1px]",
                            currentStep > idx ? "bg-primary" : "bg-border",
                          )}
                        />
                      )}
                      <div
                        className={cn(
                          "size-8 rounded-full flex items-center justify-center shrink-0 z-10 transition-colors",
                          isCurrent &&
                            "bg-primary text-primary-foreground ring-4 ring-primary/20 shadow-sm",
                          isDone &&
                            !isCurrent &&
                            "bg-primary text-primary-foreground",
                          !isDone &&
                            "bg-muted text-muted-foreground border border-border",
                        )}
                      >
                        <Icon className="size-4" />
                      </div>
                      <div className="space-y-0.5 pt-0.5 min-w-0">
                        <span
                          className={cn(
                            "text-xs font-bold block",
                            isCurrent
                              ? "text-primary"
                              : isDone
                                ? "text-foreground"
                                : "text-muted-foreground",
                          )}
                        >
                          {step.label}
                        </span>
                        <span className="text-2xs text-muted-foreground block">
                          {step.desc}
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>

        {/* THÔNG BÁO KHI ĐANG CHẾ BIẾN */}
        {order.status === "PREPARING" && (
          <div className="mt-6 p-4 rounded-xl bg-orange-500/10 border border-orange-500/20 flex items-start gap-3">
            <ChefHat className="size-5 text-orange-600 dark:text-orange-400 shrink-0 mt-0.5" />
            <div className="text-xs text-muted-foreground space-y-1">
              <p className="font-semibold text-foreground">
                Đầu bếp đang thực hiện các phần sushi tươi ngon cho bạn!
              </p>
              <p>
                Đơn hàng đã bắt đầu chế biến nên không thể tự hủy trên web. Nếu
                cần thay đổi gấp, vui lòng gọi hotline{" "}
                <a
                  href={`tel:${contactPhoneTel}`}
                  className="text-primary font-bold hover:underline font-mono"
                >
                  {contactPhone}
                </a>{" "}
                để nhân viên hỗ trợ trực tiếp.
              </p>
            </div>
          </div>
        )}
      </div>

      {/* KHỐI VIETQR */}
      {isBankTransfer && (
        <BankTransferQrBox
          orderCode={order.code}
          totalAmount={order.totalAmount}
          paymentQrUrl={order.paymentQrUrl}
          paymentBankInfo={order.paymentBankInfo}
          isPaid={order.paymentStatus === "PAID"}
        />
      )}

      {/* CHI TIẾT MÓN ĂN & THÔNG TIN KHÁCH */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 sm:gap-6">
        <div className="md:col-span-2 rounded-2xl border border-border/80 bg-card p-4 sm:p-6 shadow-xs space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-border/70">
            <h3 className="text-xs sm:text-sm font-semibold text-foreground flex items-center gap-2">
              <ShoppingBag className="size-4 text-primary" />
              <span>Món đã đặt ({order.items?.length || 0})</span>
            </h3>
            <span className="text-2xs sm:text-xs text-muted-foreground font-medium px-2.5 py-0.5 rounded-full bg-secondary">
              Giao tận nơi
            </span>
          </div>

          <div className="divide-y divide-border/60">
            {order.items?.map((item) => (
              <div
                key={item.id}
                className="py-2.5 sm:py-3 flex items-center justify-between gap-3 text-xs sm:text-sm"
              >
                <div className="space-y-0.5 min-w-0">
                  <span className="font-medium text-foreground block truncate">
                    {item.productName}
                  </span>
                  <span className="text-2xs text-muted-foreground font-mono">
                    {formatPrice(item.unitPrice)} × {item.quantity}
                  </span>
                </div>
                <span className="font-semibold text-foreground font-mono shrink-0">
                  {formatPrice(item.subtotal)}
                </span>
              </div>
            ))}
          </div>

          {order.shippingFee !== undefined && Number(order.shippingFee) > 0 && (
            <div className="pt-2.5 border-t border-border/60 flex items-center justify-between text-2xs sm:text-xs text-muted-foreground">
              <span className="flex items-center gap-1.5">
                <Truck className="size-3.5 text-muted-foreground" />
                <span>Phí giao hàng:</span>
              </span>
              <span className="font-mono font-medium text-foreground">
                {formatPrice(order.shippingFee)}
              </span>
            </div>
          )}

          <div className="pt-3 border-t border-border/80 flex items-center justify-between">
            <span className="text-xs sm:text-sm font-semibold text-foreground">
              Tổng thanh toán:
            </span>
            <span className="text-base sm:text-xl font-bold font-mono text-primary">
              {formatPrice(order.totalAmount)}
            </span>
          </div>
        </div>

        {/* THÔNG TIN NHẬN MÓN */}
        <div className="rounded-2xl border border-border/80 bg-card p-4 sm:p-6 shadow-xs space-y-4 self-start">
          <h3 className="text-xs sm:text-sm font-semibold text-foreground pb-3 border-b border-border/70 flex items-center gap-2">
            <MapPin className="size-4 text-primary" />
            <span>Thông tin giao hàng</span>
          </h3>

          <div className="space-y-3 text-xs">
            <div className="flex items-start gap-2.5">
              <User className="size-3.5 text-muted-foreground shrink-0 mt-0.5" />
              <div className="min-w-0 flex-1 flex items-baseline justify-between gap-1 flex-wrap">
                <span className="text-muted-foreground text-2xs">
                  Người nhận:
                </span>
                <span className="font-semibold text-foreground">
                  {order.customerName}
                </span>
              </div>
            </div>

            <div className="flex items-start gap-2.5">
              <Phone className="size-3.5 text-muted-foreground shrink-0 mt-0.5" />
              <div className="min-w-0 flex-1 flex items-baseline justify-between gap-1 flex-wrap">
                <span className="text-muted-foreground text-2xs">
                  Số điện thoại:
                </span>
                <span className="font-semibold text-foreground font-mono">
                  {order.customerPhone}
                </span>
              </div>
            </div>

            {order.address && (
              <div className="flex items-start gap-2.5">
                <MapPin className="size-3.5 text-muted-foreground shrink-0 mt-0.5" />
                <div className="min-w-0 flex-1">
                  <span className="text-muted-foreground text-2xs block">
                    Địa chỉ nhận hàng:
                  </span>
                  <span className="font-semibold text-foreground leading-relaxed block mt-0.5">
                    {order.address}
                  </span>
                </div>
              </div>
            )}

            <div className="flex items-start gap-2.5 pt-1">
              <CreditCard className="size-3.5 text-muted-foreground shrink-0 mt-0.5" />
              <div className="min-w-0 flex-1">
                <span className="text-muted-foreground text-2xs block">
                  Hình thức thanh toán:
                </span>
                <span className="font-semibold text-foreground block mt-0.5">
                  {getPaymentMethodLabel(order.paymentMethod)}
                </span>
                <div className="mt-1">
                  {order.paymentStatus === "PAID" ? (
                    <Badge
                      variant="outline"
                      className="bg-emerald-500/10 text-emerald-600 border-emerald-500/30 text-3xs"
                    >
                      Đã thanh toán
                    </Badge>
                  ) : (
                    <Badge
                      variant="outline"
                      className="bg-amber-500/10 text-amber-600 border-amber-500/30 text-3xs"
                    >
                      {isBankTransfer
                        ? "Chờ chuyển khoản"
                        : "Chờ thanh toán (COD)"}
                    </Badge>
                  )}
                </div>
              </div>
            </div>

            {order.note && (
              <div className="flex items-start gap-2.5 pt-2 border-t border-border/60">
                <FileText className="size-3.5 text-muted-foreground shrink-0 mt-0.5" />
                <div className="min-w-0 flex-1">
                  <span className="text-muted-foreground text-2xs block">
                    Ghi chú:
                  </span>
                  <p className="italic text-foreground mt-0.5 leading-relaxed">
                    {order.note}
                  </p>
                </div>
              </div>
            )}
          </div>

          <a
            href={`tel:${contactPhoneTel}`}
            className="pt-3 border-t border-border/60 text-xs flex items-center justify-between text-muted-foreground hover:text-foreground transition-colors"
          >
            <span className="flex items-center gap-2">
              <PhoneCall className="size-3.5 text-primary shrink-0" />
              <span>Hotline hỗ trợ</span>
            </span>
            <span className="font-mono font-semibold text-foreground">
              {contactPhone}
            </span>
          </a>
        </div>
      </div>
    </div>
  );
}

