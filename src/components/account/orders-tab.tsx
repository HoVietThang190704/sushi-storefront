"use client";

import * as React from "react";
import Link from "next/link";
import { ChevronRight, Package, RefreshCw, ShoppingBag } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { useMyOrders } from "@/hooks/use-queries";
import { formatPrice, type CustomerOrderItem } from "@/lib/api";
import {
  formatOrderDateTime,
  getPaymentStatusLabel,
  OrderStatusBadge,
} from "@/lib/order-display";

function buildTrackOrderHref(
  order: CustomerOrderItem,
  fallbackPhone?: string | null,
): string {
  const code = order.orderCode || order.code;
  const params = new URLSearchParams({ code });
  if (order.trackingToken) {
    params.set("token", order.trackingToken);
  } else if (order.customerPhone || fallbackPhone) {
    params.set("phone", order.customerPhone || fallbackPhone || "");
  }
  return `/track-order?${params.toString()}`;
}

export interface OrdersTabProps {
  customerPhone?: string | null;
}

export function OrdersTab({ customerPhone }: OrdersTabProps) {
  const {
    data: orders = [],
    isLoading,
    isError,
    refetch,
  } = useMyOrders(true);

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="font-serif text-xl font-semibold text-foreground">
            Lịch sử đơn hàng của tôi
          </h2>
          <p className="mt-0.5 text-sm text-muted-foreground">
            Theo dõi trạng thái chế biến, giao nhận và xem lại các món đã đặt.
          </p>
        </div>

        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={() => void refetch()}
          className="h-9 rounded-lg self-start sm:self-auto"
        >
          <RefreshCw className="mr-1.5 size-3.5" />
          Làm mới
        </Button>
      </div>

      {isLoading ? (
        <div className="space-y-4">
          {[1, 2, 3].map((idx) => (
            <div
              key={idx}
              className="rounded-lg border border-border bg-card p-5 space-y-3"
            >
              <div className="flex justify-between">
                <Skeleton className="h-5 w-36" />
                <Skeleton className="h-5 w-24" />
              </div>
              <Skeleton className="h-4 w-2/3" />
              <Skeleton className="h-4 w-1/3" />
            </div>
          ))}
        </div>
      ) : isError ? (
        <div className="rounded-lg border border-border bg-card p-8 text-center space-y-3">
          <p className="text-sm text-muted-foreground">
            Không thể tải lịch sử đơn hàng lúc này.
          </p>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => void refetch()}
          >
            <RefreshCw className="mr-1.5 size-3.5" />
            Thử lại
          </Button>
        </div>
      ) : orders.length === 0 ? (
        <div className="rounded-lg border border-dashed border-border bg-card/60 p-10 text-center space-y-4">
          <Package className="mx-auto size-10 text-muted-foreground/60" />
          <div className="space-y-1">
            <p className="font-medium text-foreground">
              Bạn chưa có đơn hàng nào được liên kết tài khoản
            </p>
            <p className="text-sm text-muted-foreground">
              Khám phá thực đơn sushi tươi sống chế biến trong ngày của Hanbi
              Sushi nhé!
            </p>
          </div>
          <Button asChild className="rounded-lg">
            <Link href="/menu">
              <ShoppingBag className="mr-2 size-4" />
              Khám phá thực đơn
            </Link>
          </Button>
        </div>
      ) : (
        <div className="space-y-4">
          {orders.map((order) => {
            const orderCode = order.orderCode || order.code;
            const totalNumeric = Number(order.totalAmount || 0);
            const rawAddress = order.address?.trim() || "";
            const fullAddress = rawAddress
              ? rawAddress
              : [order.ward, order.district].filter(Boolean).join(", ");

            return (
              <article
                key={order.id}
                className="rounded-lg border border-border bg-card p-5 transition-colors hover:border-border/90"
              >
                <div className="flex flex-wrap items-start justify-between gap-3 border-b border-border/60 pb-3.5">
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2.5">
                      <span className="font-mono text-base font-bold text-primary">
                        #{orderCode}
                      </span>
                      <OrderStatusBadge status={order.status} />
                    </div>
                    <p className="text-xs text-muted-foreground">
                      Đặt lúc {formatOrderDateTime(order.createdAt)} •{" "}
                      {getPaymentStatusLabel(order.paymentStatus)}
                    </p>
                  </div>

                  <div className="text-left sm:text-right">
                    <p className="text-xs text-muted-foreground">Tổng thanh toán</p>
                    <p className="font-mono text-lg font-bold text-foreground">
                      {formatPrice(totalNumeric)}
                    </p>
                  </div>
                </div>

                {order.items && order.items.length > 0 && (
                  <div className="mt-3 space-y-1.5">
                    {order.items.slice(0, 3).map((item) => (
                      <div
                        key={item.id}
                        className="flex items-center justify-between gap-3 text-sm"
                      >
                        <span className="text-foreground truncate">
                          <span className="font-mono font-semibold text-primary mr-1.5">
                            {item.quantity}x
                          </span>
                          {item.productName}
                        </span>
                        <span className="font-mono text-xs text-muted-foreground shrink-0">
                          {formatPrice(Number(item.subtotal || 0))}
                        </span>
                      </div>
                    ))}
                    {order.items.length > 3 && (
                      <p className="text-xs text-muted-foreground">
                        + {order.items.length - 3} món khác
                      </p>
                    )}
                  </div>
                )}

                <div className="mt-4 flex flex-col gap-3 border-t border-border/60 pt-3.5 sm:flex-row sm:items-center sm:justify-between">
                  <p className="text-xs text-muted-foreground truncate">
                    {fullAddress
                      ? `Giao tới: ${fullAddress}`
                      : "Nhận tại chi nhánh Hanbi Sushi"}
                  </p>

                  <Button
                    asChild
                    variant="outline"
                    size="sm"
                    className="h-9 rounded-lg font-medium self-start sm:self-auto shrink-0"
                  >
                    <Link href={buildTrackOrderHref(order, customerPhone)}>
                      <span>Theo dõi đơn hàng</span>
                      <ChevronRight className="ml-1 size-4" />
                    </Link>
                  </Button>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
