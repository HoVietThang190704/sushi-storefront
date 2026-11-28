"use client";

import * as React from "react";
import Link from "next/link";
import {
  User,
  Package,
  ShoppingBag,
  Phone,
  ChevronRight,
  Clock,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { useRecentOrders } from "@/lib/recent-orders";
import { useCartStore } from "@/lib/cart-store";
import { useStoreConfig } from "@/hooks/use-store-config";

const emptySubscribe = () => () => {};

function formatOrderTimestamp(isoString: string): string {
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return "";
  return date.toLocaleString("vi-VN", {
    hour: "2-digit",
    minute: "2-digit",
    day: "2-digit",
    month: "2-digit",
  });
}

export function AccountDropdown() {
  const [isOpen, setIsOpen] = React.useState(false);
  const menuRef = React.useRef<HTMLDivElement>(null);

  const isMounted = React.useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false
  );

  const recentOrders = useRecentOrders();
  const recentOrder = recentOrders.length > 0 ? recentOrders[0] : null;
  const totalCartItems = useCartStore((state) => state.totalItems());
  const { contactPhone, contactPhoneTel } = useStoreConfig();

  const displayCartCount = isMounted ? totalCartItems : 0;

  // Đóng popover khi click ra ngoài hoặc nhấn Escape
  React.useEffect(() => {
    if (!isOpen) return;

    const handleClickOutside = (event: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setIsOpen(false);
      }
    };

    document.addEventListener("mousedown", handleClickOutside);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [isOpen]);

  return (
    <div className="relative inline-flex" ref={menuRef}>
      <Button
        variant="ghost"
        size="icon"
        onClick={() => setIsOpen((prev) => !prev)}
        title="Tiện ích & Đơn hàng"
        aria-label="Tiện ích và đơn hàng"
        aria-expanded={isOpen}
        className={cn(
          "relative size-9 transition-colors",
          isOpen && "bg-accent text-foreground"
        )}
      >
        <User className="size-5" />
        {recentOrder && (
          <span className="absolute top-1.5 right-1.5 size-2 rounded-full bg-primary ring-2 ring-background" />
        )}
      </Button>

      {isOpen && (
        <div className="absolute right-0 top-full mt-2 w-72 sm:w-80 rounded-xl border border-border/80 bg-card p-3.5 shadow-xl dark:shadow-[0_12px_32px_rgba(0,0,0,0.45)] backdrop-blur-md z-50 animate-in fade-in zoom-in-95 duration-150 text-foreground">
          {/* Header tối giản */}
          <div className="px-1.5 pb-3 border-b border-border/70">
            <p className="text-sm font-semibold text-foreground tracking-tight">
              Khách đặt món trực tuyến
            </p>
            <p className="mt-0.5 text-[11px] text-muted-foreground">
              {recentOrders.length > 0
                ? `Đã lưu ${recentOrders.length} đơn trong phiên • Giao nhanh TP.HCM`
                : "Giao nhanh tận nơi • TP.HCM"}
            </p>
          </div>

          {/* Thẻ đơn hàng gần nhất (nếu có) */}
          {recentOrder && (
            <div className="mt-3 rounded-lg border border-border/70 bg-muted/25 p-3 space-y-2">
              <div className="flex items-center justify-between gap-2 text-[11px]">
                <span className="inline-flex items-center gap-1.5 font-medium text-foreground">
                  <Clock className="size-3.5 text-primary" />
                  <span>Đơn gần nhất</span>
                </span>
                <span className="font-mono font-bold text-primary">
                  {recentOrder.code}
                </span>
              </div>

              {formatOrderTimestamp(recentOrder.createdAt) && (
                <p className="text-[11px] text-muted-foreground">
                  Đặt lúc {formatOrderTimestamp(recentOrder.createdAt)}
                </p>
              )}

              <Link
                href={`/track-order?code=${encodeURIComponent(recentOrder.code)}${
                  recentOrder.token
                    ? `&token=${encodeURIComponent(recentOrder.token)}`
                    : ""
                }`}
                onClick={() => setIsOpen(false)}
                className="w-full py-1.5 px-2.5 rounded-md bg-background hover:bg-muted text-xs font-medium text-foreground flex items-center justify-between border border-border/80 transition-colors group"
              >
                <span>Theo dõi đơn hàng</span>
                <ChevronRight className="size-3.5 text-muted-foreground group-hover:text-primary transition-transform group-hover:translate-x-0.5" />
              </Link>
            </div>
          )}

          {/* Danh mục tiện ích thực tế (Icon đơn sắc tinh giản) */}
          <div className="mt-2.5 divide-y divide-border/50 text-xs">
            <Link
              href="/track-order"
              onClick={() => setIsOpen(false)}
              className="flex items-center justify-between gap-3 py-2.5 px-1.5 rounded-lg hover:bg-muted/50 transition-colors group"
            >
              <div className="flex items-center gap-3 min-w-0">
                <Package className="size-4 stroke-[1.75] text-muted-foreground group-hover:text-primary transition-colors shrink-0" />
                <div className="min-w-0">
                  <span className="block font-medium text-foreground">
                    Tra cứu &amp; Theo dõi đơn hàng
                  </span>
                  <span className="block text-[11px] text-muted-foreground truncate">
                    Kiểm tra tiến độ chế biến và giao nhận
                  </span>
                </div>
              </div>
              <div className="flex items-center gap-1.5 shrink-0">
                {recentOrders.length > 0 && (
                  <span className="rounded-full bg-muted px-1.5 py-0.5 font-mono text-[10px] font-semibold text-foreground tabular-nums">
                    {recentOrders.length}
                  </span>
                )}
                <ChevronRight className="size-4 text-muted-foreground group-hover:text-foreground transition-transform group-hover:translate-x-0.5" />
              </div>
            </Link>

            <Link
              href="/cart"
              onClick={() => setIsOpen(false)}
              className="flex items-center justify-between gap-3 py-2.5 px-1.5 rounded-lg hover:bg-muted/50 transition-colors group"
            >
              <div className="flex items-center gap-3 min-w-0">
                <ShoppingBag className="size-4 stroke-[1.75] text-muted-foreground group-hover:text-primary transition-colors shrink-0" />
                <div className="min-w-0">
                  <span className="block font-medium text-foreground">
                    Giỏ hàng hiện tại
                  </span>
                  <span className="block text-[11px] text-muted-foreground truncate">
                    Xem lại món đã chọn trước khi đặt
                  </span>
                </div>
              </div>
              <div className="flex items-center gap-1.5 shrink-0">
                {displayCartCount > 0 && (
                  <span className="rounded-full bg-muted px-1.5 py-0.5 font-mono text-[10px] font-semibold text-primary tabular-nums">
                    {displayCartCount} món
                  </span>
                )}
                <ChevronRight className="size-4 text-muted-foreground group-hover:text-foreground transition-transform group-hover:translate-x-0.5" />
              </div>
            </Link>

            <a
              href={`tel:${contactPhoneTel}`}
              onClick={() => setIsOpen(false)}
              className="flex items-center justify-between gap-3 py-2.5 px-1.5 rounded-lg hover:bg-muted/50 transition-colors group"
            >
              <div className="flex items-center gap-3 min-w-0">
                <Phone className="size-4 stroke-[1.75] text-muted-foreground group-hover:text-primary transition-colors shrink-0" />
                <div className="min-w-0">
                  <span className="block font-medium text-foreground">
                    Tổng đài hỗ trợ đơn hàng
                  </span>
                  <span className="block text-[11px] text-muted-foreground truncate">
                    Hotline <span className="font-mono font-semibold text-foreground/90">{contactPhone}</span> • Đồ tươi sống
                  </span>
                </div>
              </div>
              <ChevronRight className="size-4 text-muted-foreground group-hover:text-foreground transition-transform group-hover:translate-x-0.5 shrink-0" />
            </a>
          </div>
        </div>
      )}
    </div>
  );
}
