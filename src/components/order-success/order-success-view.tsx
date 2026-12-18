"use client";

import * as React from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  Copy,
  Check,
  ArrowUpRight,
  ChevronDown,
  ChevronUp,
  Home as HomeIcon,
  Phone,
} from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { PageBreadcrumbBar } from "@/components/layout/page-header";
import { cn } from "@/lib/utils";
import { toast } from "sonner";
import { useOrderRealtime } from "@/hooks/use-order-realtime";
import { useTrackOrder } from "@/hooks/use-queries";
import { useStoreConfig } from "@/hooks/use-store-config";
import { formatPrice, parsePrice } from "@/lib/api";
import {
  formatOrderDateTime,
  getPaymentMethodLabel,
} from "@/lib/order-display";
import { BankTransferQrBox } from "@/components/payment/bank-transfer-qr-box";

function getDeliveryStep(status?: string): number {
  switch (status) {
    case "PENDING":
      return 0;
    case "CONFIRMED":
    case "PREPARING":
      return 1;
    case "READY_FOR_PICKUP":
      return 2;
    case "DELIVERING":
    case "COMPLETED":
      return 3;
    default:
      return 0;
  }
}

export function OrderSuccessView() {
  const searchParams = useSearchParams();
  const orderCode = searchParams.get("code") || "ORD-PENDING";
  const token = searchParams.get("token") || "";
  const [copied, setCopied] = React.useState(false);
  const [showAllItems, setShowAllItems] = React.useState(false);
  const { contactPhone, contactPhoneTel } = useStoreConfig();

  const {
    data: order = null,
    isLoading,
    refetch: refreshOrderDetail,
  } = useTrackOrder(orderCode, token);

  useOrderRealtime({
    orderCode,
    trackingTicket: order?.trackingTicket,
    status: order?.status,
    toastTitle: "Tiến trình đơn hàng vừa được cập nhật!",
    onOrderUpdated: () => {
      void refreshOrderDetail();
    },
  });

  const handleCopyCode = () => {
    navigator.clipboard.writeText(orderCode);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
    toast.success("Đã sao chép mã đơn hàng!");
  };

  const activeStep = getDeliveryStep(order?.status);
  const isCancelled = order?.status === "CANCELLED";
  const isCompleted = order?.status === "COMPLETED";
  const formattedCreatedAt = formatOrderDateTime(order?.createdAt) || null;

  const orderItems = order?.items;

  const totalItemCount = React.useMemo(() => {
    return (
      orderItems?.reduce((sum, item) => sum + (item.quantity || 1), 0) ||
      orderItems?.length ||
      0
    );
  }, [orderItems]);

  const itemsSubtotal = React.useMemo(() => {
    if (!orderItems?.length) return 0;
    return orderItems.reduce((sum, item) => sum + parsePrice(item.subtotal), 0);
  }, [orderItems]);

  const shippingFeeNum = parsePrice(order?.shippingFee);
  const isBankTransfer =
    order?.paymentMethod === "VIETQR" || order?.paymentMethod === "BANK_TRANSFER";

  const steps = [
    {
      index: "01",
      label: "Tiếp nhận",
      detail: activeStep === 0 ? "Chờ quầy xác nhận" : "Đã ghi nhận",
    },
    {
      index: "02",
      label: "Chế biến",
      detail: activeStep === 1 ? "Bếp đang làm món" : "Bếp Sushi",
    },
    {
      index: "03",
      label: "Đóng hộp",
      detail: activeStep === 2 ? "Sẵn sàng giao" : "Giữ lạnh chuyên dụng",
    },
    {
      index: "04",
      label: "Giao tận nơi",
      detail: isCompleted ? "Đã giao hoàn tất" : activeStep === 3 ? "Đang trên đường" : "TP. Hồ Chí Minh",
    },
  ] as const;

  const visibleItems =
    orderItems && !showAllItems ? orderItems.slice(0, 5) : orderItems || [];

  return (
    <div className="min-h-screen bg-background store-surface text-foreground pb-20 sm:pb-16">
      <PageBreadcrumbBar
        items={[
          { label: "Thực đơn", href: "/menu" },
          { label: "Phiếu xác nhận đơn hàng" },
        ]}
        className="bg-background/90 backdrop-blur-md"
      />

      {/* Mobile Top Bar */}
      <div className="sm:hidden border-b border-border bg-card/95 backdrop-blur-md px-3.5 h-13 sticky top-0 z-30 flex items-center justify-between">
        <Link
          href="/"
          className="size-9 flex items-center justify-center -ml-1 text-foreground/80 hover:text-foreground transition-colors"
          aria-label="Về trang chủ"
        >
          <HomeIcon className="size-4.5" />
        </Link>
        <span className="font-serif font-semibold text-sm text-foreground tracking-wide">
          Phiếu xác nhận đơn
        </span>
        <a
          href={`tel:${contactPhoneTel}`}
          className="size-9 flex items-center justify-center -mr-1 text-foreground/80 hover:text-primary transition-colors"
          aria-label={`Gọi ${contactPhone}`}
        >
          <Phone className="size-4" />
        </a>
      </div>

      {/*
        Architectural Denpyō Folio (伝票):
        Một tờ phiếu đặc duy nhất (bg-card) tách thành 2 cánh bằng đường kẻ 1px,
        đứng độc lập hoàn toàn với mọi hoa văn / ảnh nền động phía sau của Admin.
      */}
      <div className="mx-auto max-w-[840px] px-4 sm:px-6 pt-4 sm:pt-7 lg:pt-8">
        <article className="bg-card text-card-foreground border border-border shadow-xl shadow-black/8 dark:shadow-black/45 rounded-none sm:rounded-md overflow-hidden animate-in fade-in slide-in-from-bottom-2 duration-300">
          {/* ==================== PHẦN ĐẦU PHIẾU: TIÊU ĐỀ SERIF + MỘC HANKO + MÃ ĐƠN ==================== */}
          <header className="p-4 sm:p-6 lg:px-7 lg:py-5.5 border-b border-border">
            <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
              <div className="space-y-1.5 max-w-lg">
                <p className="font-mono text-3xs uppercase tracking-[0.18em] text-muted-foreground">
                  {isCancelled
                    ? "PHIẾU ĐÃ HỦY • ご注文取消"
                    : isCompleted
                      ? "HOÀN TẤT GIAO NHẬN • お届け完了"
                      : "PHIẾU BẾP ĐÃ NHẬN • ご注文承り票"}
                </p>
                <h1 className="font-serif text-xl sm:text-2xl font-bold tracking-tight text-foreground leading-snug">
                  {isCancelled ? "Đơn hàng đã ngưng phục vụ." : "Cảm ơn quý khách đã đặt món."}
                </h1>
                <p className="text-xs text-muted-foreground leading-relaxed">
                  {isCancelled
                    ? "Phiếu đặt món này đã được hủy. Nếu quý khách cần lên lại đơn mới hoặc hỗ trợ thanh toán, vui lòng liên hệ trực tiếp quầy."
                    : "Quầy Hanbi Sushi đã tiếp nhận đơn và chuyển xuống bếp chuẩn bị nguyên liệu tươi theo đúng thứ tự phục vụ."}
                </p>
              </div>

              {/* Con dấu Hanko (判子) vuông truyền thống Nhật Bản — điểm nhận diện đặc trưng */}
              <div className="flex sm:flex-col items-center sm:items-end justify-between sm:justify-start gap-2 shrink-0 pt-0.5 sm:pt-0">
                <div
                  aria-hidden="true"
                  className={cn(
                    "select-none size-12 sm:size-13 border-[1.5px] p-0.5 flex items-center justify-center -rotate-3 seal-pop",
                    isCancelled
                      ? "border-destructive/80 text-destructive/90"
                      : "border-primary text-primary"
                  )}
                >
                  <div
                    className={cn(
                      "w-full h-full border flex flex-col items-center justify-center leading-none font-serif font-bold",
                      isCancelled ? "border-destructive/50" : "border-primary/60"
                    )}
                  >
                    <span className="text-[11px] sm:text-xs tracking-widest">
                      {isCancelled ? "取消" : "受領"}
                    </span>
                    <span className="text-[7px] font-mono tracking-[0.1em] uppercase mt-0.5">
                      HANBI
                    </span>
                  </div>
                </div>
                {formattedCreatedAt && (
                  <span className="font-mono text-3xs text-muted-foreground tabular-nums">
                    {formattedCreatedAt}
                  </span>
                )}
              </div>
            </div>

            {/* Dải Mã Phiếu (Tabular Order Number Bar) */}
            <div className="mt-4 pt-3.5 border-t border-border/70 flex flex-wrap items-baseline justify-between gap-3">
              <div className="flex flex-wrap items-baseline gap-x-2.5 gap-y-1">
                <span className="font-mono text-3xs uppercase tracking-[0.16em] text-muted-foreground">
                  MÃ PHIẾU
                </span>
                <span className="font-mono text-base sm:text-lg font-bold tracking-tight text-foreground tabular-nums">
                  {orderCode}
                </span>
              </div>

              <button
                type="button"
                onClick={handleCopyCode}
                className="inline-flex items-center gap-1.5 font-mono text-2xs text-muted-foreground hover:text-foreground border-b border-transparent hover:border-foreground pb-0.5 transition-colors cursor-pointer"
              >
                {copied ? (
                  <>
                    <Check className="size-3 text-primary" />
                    <span className="text-foreground font-medium">Đã sao chép mã</span>
                  </>
                ) : (
                  <>
                    <Copy className="size-3" />
                    <span>Sao chép mã đơn</span>
                  </>
                )}
              </button>
            </div>
          </header>

          {/* ==================== THÂN PHIẾU: LƯỚI 2 CÁNH PHÂN CHIA BẰNG ĐƯỜNG KẺ 1PX ==================== */}
          <div className="grid grid-cols-1 lg:grid-cols-12 divide-y lg:divide-y-0 lg:divide-x divide-border">
            {/* CÁNH TRÁI (7 CỘT): TIẾN TRÌNH BẾP, THÔNG TIN GIAO NHẬN & ĐIỀU HƯỚNG */}
            <div className="lg:col-span-7 divide-y divide-border flex flex-col justify-between">
              {/* 1. Thanh tiến trình đánh số 01—04 */}
              {!isCancelled && (
                <section className="p-4 sm:p-5 lg:px-7 lg:py-5" aria-label="Tiến trình thực hiện">
                  <div className="flex items-center justify-between gap-2 mb-3.5">
                    <h2 className="font-mono text-3xs uppercase tracking-[0.18em] text-muted-foreground">
                      TRẠNG THÁI PHỤC VỤ
                    </h2>
                    <span className="inline-flex items-center gap-1.5 font-mono text-3xs text-foreground">
                      <span className="size-1.5 rounded-full bg-primary animate-pulse" />
                      <span>Đồng bộ trực tiếp từ bếp</span>
                    </span>
                  </div>

                  <ol className="grid grid-cols-2 sm:grid-cols-4 gap-y-3.5 gap-x-3">
                    {steps.map((stepItem, idx) => {
                      const isDone = idx < activeStep || isCompleted;
                      const isCurrent = idx === activeStep && !isCompleted;

                      return (
                        <li key={stepItem.index} className="space-y-1.5">
                          <div className="flex items-center gap-1.5">
                            <span
                              className={cn(
                                "font-mono text-2xs tabular-nums",
                                isCurrent
                                  ? "font-bold text-primary"
                                  : isDone
                                    ? "font-semibold text-foreground"
                                    : "text-muted-foreground/60"
                              )}
                            >
                              {stepItem.index}
                            </span>
                            <div className="h-[1.5px] flex-1 bg-border overflow-hidden">
                              <div
                                className={cn(
                                  "h-full transition-all duration-500",
                                  isCurrent
                                    ? "w-2/3 bg-primary"
                                    : isDone
                                      ? "w-full bg-foreground"
                                      : "w-0"
                                )}
                              />
                            </div>
                          </div>

                          <div>
                            <p
                              className={cn(
                                "text-xs leading-snug",
                                isCurrent
                                  ? "font-bold text-foreground"
                                  : isDone
                                    ? "font-medium text-foreground/90"
                                    : "text-muted-foreground"
                              )}
                            >
                              {stepItem.label}
                            </p>
                            <p
                              className={cn(
                                "text-3xs mt-0.5 leading-snug",
                                isCurrent ? "text-primary font-medium" : "text-muted-foreground"
                              )}
                            >
                              {stepItem.detail}
                            </p>
                          </div>
                        </li>
                      );
                    })}
                  </ol>
                </section>
              )}

              {/* 2. Khối VietQR (chỉ hiện khi khách chọn chuyển khoản) */}
              {order && isBankTransfer && (
                <section className="p-4 sm:p-5 lg:px-7">
                  <BankTransferQrBox
                    orderCode={order.code}
                    totalAmount={order.totalAmount}
                    paymentQrUrl={order.paymentQrUrl}
                    paymentBankInfo={order.paymentBankInfo}
                    isPaid={order.paymentStatus === "PAID"}
                    className="rounded-md border-border shadow-none"
                  />
                </section>
              )}

              {/* 3. Bảng thông tin người nhận & giao hàng kiểu biên bản (Definition Ledger) */}
              <section className="p-4 sm:p-5 lg:px-7 lg:py-5 space-y-3">
                <h2 className="font-mono text-3xs uppercase tracking-[0.18em] text-muted-foreground">
                  THÔNG TIN GIAO NHẬN
                </h2>

                {isLoading && !order ? (
                  <div className="space-y-2.5">
                    <Skeleton className="h-3.5 w-2/3" />
                    <Skeleton className="h-3.5 w-5/6" />
                    <Skeleton className="h-3.5 w-1/2" />
                  </div>
                ) : order ? (
                  <dl className="divide-y divide-border/60 text-xs">
                    <div className="py-2 first:pt-0 grid grid-cols-1 sm:grid-cols-12 gap-0.5 sm:gap-3">
                      <dt className="sm:col-span-4 text-muted-foreground">Người nhận</dt>
                      <dd className="sm:col-span-8 font-medium text-foreground sm:text-right">
                        {order.customerName}{" "}
                        <span className="font-mono text-muted-foreground">
                          ({order.customerPhone})
                        </span>
                      </dd>
                    </div>

                    {order.address && (
                      <div className="py-2 grid grid-cols-1 sm:grid-cols-12 gap-0.5 sm:gap-3">
                        <dt className="sm:col-span-4 text-muted-foreground">Địa chỉ giao</dt>
                        <dd className="sm:col-span-8 font-medium text-foreground sm:text-right leading-relaxed">
                          {order.address}
                        </dd>
                      </div>
                    )}

                    <div className="py-2 grid grid-cols-1 sm:grid-cols-12 gap-0.5 sm:gap-3">
                      <dt className="sm:col-span-4 text-muted-foreground">Thanh toán</dt>
                      <dd className="sm:col-span-8 font-medium text-foreground sm:text-right">
                        {getPaymentMethodLabel(order.paymentMethod)}
                      </dd>
                    </div>

                    {order.note && (
                      <div className="py-2 last:pb-0 grid grid-cols-1 sm:grid-cols-12 gap-0.5 sm:gap-3">
                        <dt className="sm:col-span-4 text-muted-foreground">Ghi chú bếp</dt>
                        <dd className="sm:col-span-8 italic text-foreground/90 sm:text-right leading-relaxed">
                          “{order.note}”
                        </dd>
                      </div>
                    )}
                  </dl>
                ) : (
                  <p className="text-xs text-muted-foreground leading-relaxed">
                    Shipper sẽ liên hệ số điện thoại nhận hàng ngay khi đến nơi. Cần thay đổi gấp thông tin giao nhận, vui lòng gọi quầy qua số{" "}
                    <a
                      href={`tel:${contactPhoneTel}`}
                      className="font-mono font-semibold text-foreground underline hover:text-primary"
                    >
                      {contactPhone}
                    </a>
                    .
                  </p>
                )}
              </section>

              {/* 4. Thanh hành động cuối cánh trái */}
              <footer className="p-4 sm:px-6 sm:py-4 lg:px-7 bg-muted/20 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                {/* Tạm ẩn nút chuyển sang trang Tra cứu đơn:
                <Link
                  href={`/track-order?code=${encodeURIComponent(orderCode)}${token ? `&token=${encodeURIComponent(token)}` : ""}`}
                  className={cn(
                    buttonVariants({ variant: "default", size: "default" }),
                    "h-9.5 rounded-sm px-4.5 text-xs font-semibold tracking-wide bg-primary hover:bg-primary/90 text-primary-foreground gap-1.5 justify-center"
                  )}
                >
                  <span>Theo dõi hành trình đơn</span>
                  <ArrowUpRight className="size-3.5" />
                </Link>
                */}
                <Link
                  href="/menu"
                  className={cn(
                    buttonVariants({ variant: "default", size: "default" }),
                    "h-9.5 rounded-sm px-4.5 text-xs font-semibold tracking-wide bg-primary hover:bg-primary/90 text-primary-foreground gap-1.5 justify-center"
                  )}
                >
                  <span>Tiếp tục xem thực đơn</span>
                  <ArrowUpRight className="size-3.5" />
                </Link>

                <div className="flex items-center justify-between sm:justify-end gap-4 text-xs font-medium pt-0.5 sm:pt-0">
                  <Link
                    href="/"
                    className="text-muted-foreground hover:text-foreground underline-offset-4 hover:underline transition-colors"
                  >
                    Về trang chủ
                  </Link>
                  <span className="text-border select-none" aria-hidden="true">
                    /
                  </span>
                  <a
                    href={`tel:${contactPhoneTel}`}
                    className="font-mono text-muted-foreground hover:text-foreground underline-offset-4 hover:underline transition-colors"
                  >
                    Quầy: {contactPhone}
                  </a>
                </div>
              </footer>
            </div>

            {/* CÁNH PHẢI (5 CỘT): THỰC ĐƠN ĐÃ ĐẶT / HÓA ĐƠN (お品書き) */}
            <aside className="lg:col-span-5 bg-muted/15 p-4 sm:p-5 lg:p-6 flex flex-col justify-between">
              <div>
                <div className="flex items-baseline justify-between gap-2 pb-3 border-b border-foreground/20">
                  <div>
                    <span className="font-mono text-[9px] uppercase tracking-[0.2em] text-muted-foreground block">
                      お品書き
                    </span>
                    <h2 className="font-serif text-base font-bold text-foreground mt-0.5">
                      Chi tiết phần ăn
                    </h2>
                  </div>
                  {totalItemCount > 0 && (
                    <span className="font-mono text-2xs text-muted-foreground tabular-nums">
                      {totalItemCount} phần
                    </span>
                  )}
                </div>

                {isLoading && !order ? (
                  <div className="py-4 space-y-3">
                    <Skeleton className="h-3.5 w-full" />
                    <Skeleton className="h-3.5 w-5/6" />
                    <Skeleton className="h-3.5 w-4/6" />
                  </div>
                ) : visibleItems.length > 0 ? (
                  <div className="py-3">
                    <ul className="divide-y divide-border/60">
                      {visibleItems.map((item) => (
                        <li
                          key={item.id}
                          className="py-2 first:pt-0 last:pb-0 flex items-baseline justify-between gap-2.5 text-xs"
                        >
                          <div className="flex items-baseline gap-2 min-w-0">
                            <span className="font-mono text-2xs text-muted-foreground tabular-nums shrink-0">
                              {String(item.quantity).padStart(2, "0")}×
                            </span>
                            <span className="font-medium text-foreground leading-snug">
                              {item.productName}
                            </span>
                          </div>
                          <span className="font-mono text-xs font-medium text-foreground tabular-nums shrink-0">
                            {formatPrice(item.subtotal)}
                          </span>
                        </li>
                      ))}
                    </ul>

                    {orderItems && orderItems.length > 5 && (
                      <button
                        type="button"
                        onClick={() => setShowAllItems((prev) => !prev)}
                        className="mt-2.5 inline-flex items-center gap-1 font-mono text-2xs text-muted-foreground hover:text-foreground transition-colors cursor-pointer"
                      >
                        <span>
                          {showAllItems
                            ? "Thu gọn danh sách"
                            : `+ Xem đầy đủ ${orderItems.length} món`}
                        </span>
                        {showAllItems ? (
                          <ChevronUp className="size-3.5" />
                        ) : (
                          <ChevronDown className="size-3.5" />
                        )}
                      </button>
                    )}
                  </div>
                ) : (
                  <p className="py-5 text-xs text-muted-foreground leading-relaxed">
                    Danh sách món ăn của phiếu <span className="font-mono text-foreground">{orderCode}</span> sẽ hiển thị đầy đủ tại trang theo dõi đơn hàng.
                  </p>
                )}
              </div>

              {/* Tổng kết hóa đơn kiểu sổ kế toán Nhật (Double-rule Ledger Total) */}
              {order && (
                <div className="pt-3.5 mt-3 border-t border-dashed border-border space-y-1.5 text-xs">
                  {itemsSubtotal > 0 && (
                    <div className="flex items-baseline justify-between text-muted-foreground">
                      <span>Tạm tính món</span>
                      <span className="font-mono tabular-nums text-foreground">
                        {formatPrice(itemsSubtotal)}
                      </span>
                    </div>
                  )}
                  <div className="flex items-baseline justify-between text-muted-foreground">
                    <span>Phí giao tận nơi</span>
                    <span className="font-mono tabular-nums text-foreground">
                      {shippingFeeNum > 0 ? formatPrice(shippingFeeNum) : "0 ₫"}
                    </span>
                  </div>

                  <div className="pt-2.5 mt-1.5 border-t-2 border-foreground/80 flex items-baseline justify-between gap-2">
                    <span className="font-serif font-bold text-sm text-foreground">
                      Tổng thanh toán
                    </span>
                    <span className="font-mono text-base sm:text-lg font-bold text-foreground tabular-nums tracking-tight">
                      {formatPrice(order.totalAmount)}
                    </span>
                  </div>

                  <p className="pt-1.5 text-3xs text-muted-foreground leading-relaxed">
                    Shipper sẽ gọi trước khi giao. Quý khách vui lòng giữ điện thoại để nhận hộp sushi giữ lạnh đúng hẹn.
                  </p>
                </div>
              )}
            </aside>
          </div>
        </article>
      </div>
    </div>
  );
}

