import * as React from "react";
import { Badge } from "@/components/ui/badge";

export function formatOrderDateTime(value?: string | null): string {
  if (!value) return "";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  return new Intl.DateTimeFormat("vi-VN", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(date);
}

export function getPaymentMethodLabel(method?: string | null): string {
  switch (method) {
    case "VIETQR":
    case "BANK_TRANSFER":
      return "Chuyển khoản VietQR";
    case "CASH":
    default:
      return "Tiền mặt khi nhận hàng (COD)";
  }
}

export function getPaymentStatusLabel(paymentStatus?: string | null): string {
  switch (paymentStatus) {
    case "PAID":
      return "Đã thanh toán";
    case "REFUNDED":
      return "Đã hoàn tiền";
    case "FAILED":
      return "Thanh toán thất bại";
    default:
      return "Chưa thanh toán";
  }
}

export function OrderStatusBadge({ status }: { status: string }) {
  switch (status) {
    case "PENDING":
      return (
        <Badge
          variant="outline"
          className="bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/30 whitespace-nowrap"
        >
          Chờ tiếp nhận
        </Badge>
      );
    case "CONFIRMED":
      return (
        <Badge
          variant="outline"
          className="bg-blue-500/10 text-blue-600 dark:text-blue-400 border-blue-500/30 whitespace-nowrap"
        >
          Đã xác nhận
        </Badge>
      );
    case "PREPARING":
      return (
        <Badge
          variant="outline"
          className="bg-orange-500/10 text-orange-600 dark:text-orange-400 border-orange-500/30 whitespace-nowrap"
        >
          Đang chế biến
        </Badge>
      );
    case "READY_FOR_PICKUP":
      return (
        <Badge
          variant="outline"
          className="bg-purple-500/10 text-purple-600 dark:text-purple-400 border-purple-500/30 whitespace-nowrap"
        >
          Chờ giao hàng
        </Badge>
      );
    case "DELIVERING":
      return (
        <Badge
          variant="outline"
          className="bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 border-indigo-500/30 whitespace-nowrap"
        >
          Đang giao hàng
        </Badge>
      );
    case "COMPLETED":
      return (
        <Badge
          variant="outline"
          className="bg-emerald-600 text-white border-transparent whitespace-nowrap"
        >
          Đã giao thành công
        </Badge>
      );
    case "CANCELLED":
      return (
        <Badge
          variant="outline"
          className="bg-rose-500/10 text-rose-600 dark:text-rose-400 border-rose-500/30 whitespace-nowrap"
        >
          Đã hủy
        </Badge>
      );
    default:
      return (
        <Badge variant="outline" className="whitespace-nowrap">
          {status}
        </Badge>
      );
  }
}
