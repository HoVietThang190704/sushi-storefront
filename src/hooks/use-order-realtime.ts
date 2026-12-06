"use client";

import * as React from "react";
import { io, type Socket } from "socket.io-client";
import { toast } from "sonner";
import { getRealtimeSocketUrl } from "@/lib/api";

interface UseOrderRealtimeOptions {
  orderCode?: string | null;
  trackingTicket?: string | null;
  status?: string | null;
  onOrderUpdated: () => void;
  toastTitle?: string;
}

/**
 * Hook kết nối WebSocket `/realtime` dùng chung cho `/order-success` và `/track-order`.
 * Tự động ngắt kết nối khi đơn đã `COMPLETED` hoặc `CANCELLED`, và tự đồng bộ lại khi mạng reconnect.
 */
export function useOrderRealtime({
  orderCode,
  trackingTicket,
  status,
  onOrderUpdated,
  toastTitle = "Trạng thái đơn hàng vừa được cập nhật!",
}: UseOrderRealtimeOptions) {
  const onOrderUpdatedRef = React.useRef(onOrderUpdated);

  React.useEffect(() => {
    onOrderUpdatedRef.current = onOrderUpdated;
  }, [onOrderUpdated]);

  React.useEffect(() => {
    if (!orderCode || orderCode === "ORD-PENDING" || !trackingTicket) {
      return;
    }
    if (status === "COMPLETED" || status === "CANCELLED") {
      return;
    }

    const socketUrl = getRealtimeSocketUrl();
    const socket: Socket = io(`${socketUrl}/realtime`, {
      auth: { token: trackingTicket },
      withCredentials: false,
      transports: ["websocket", "polling"],
      reconnectionAttempts: 10,
      reconnectionDelay: 2000,
    });

    socket.on("connect_error", (err) => {
      console.warn("Realtime order tracking socket warning:", err.message);
    });

    socket.on("order:updated", (data: { orderCode?: string; status?: string }) => {
      if (data?.orderCode === orderCode) {
        toast.info(toastTitle, {
          description: `Đơn ${orderCode} có cập nhật mới từ quầy.`,
        });
        onOrderUpdatedRef.current();
      }
    });

    socket.io.on("reconnect", () => {
      onOrderUpdatedRef.current();
    });

    return () => {
      socket.disconnect();
    };
  }, [orderCode, trackingTicket, status, toastTitle]);
}
