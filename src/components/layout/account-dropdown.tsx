"use client";

import * as React from "react";
import Link from "next/link";
import {
  User,
  UserCheck,
  // Package,
  ShoppingBag,
  Phone,
  ChevronRight,
  Clock,
  LogIn,
  LogOut,
  MapPin,
  ClipboardList,
} from "lucide-react";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { useRecentOrders } from "@/lib/recent-orders";
import { useCartStore } from "@/lib/cart-store";
import { useStoreConfig } from "@/hooks/use-store-config";
import { useAuth } from "@/hooks/use-auth";
import { queryKeys } from "@/hooks/use-queries";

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

  const queryClient = useQueryClient();
  const { customer, isAuthenticated, logout } = useAuth();
  const [isLoggingOut, setIsLoggingOut] = React.useState(false);

  const recentOrders = useRecentOrders();
  const recentOrder = recentOrders.length > 0 ? recentOrders[0] : null;
  const totalCartItems = useCartStore((state) => state.totalItems());
  const { contactPhone, contactPhoneTel } = useStoreConfig();

  const displayCartCount = isMounted ? totalCartItems : 0;

  const handleLogout = async () => {
    setIsLoggingOut(true);
    try {
      await logout();
      queryClient.removeQueries({ queryKey: queryKeys.customerAddresses });
      queryClient.removeQueries({ queryKey: queryKeys.myOrders });
      setIsOpen(false);
      toast.success("Đã đăng xuất tài khoản.");
    } finally {
      setIsLoggingOut(false);
    }
  };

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
        title={
          isAuthenticated && customer
            ? `Tài khoản: ${customer.fullName}`
            : "Tài khoản & Tiện ích đơn hàng"
        }
        aria-label={
          isAuthenticated && customer
            ? `Tài khoản ${customer.fullName}`
            : "Tài khoản và tiện ích đơn hàng"
        }
        aria-expanded={isOpen}
        className={cn(
          "relative size-10 transition-colors",
          isAuthenticated && "text-primary",
          isOpen && "bg-accent text-foreground"
        )}
      >
        {isAuthenticated && customer ? (
          <UserCheck className="size-[21px]" />
        ) : (
          <User className="size-[21px]" />
        )}
        {(isAuthenticated || recentOrder) && (
          <span className="absolute top-1.5 right-1.5 size-2 rounded-full bg-primary ring-2 ring-background" />
        )}
      </Button>

      {isOpen && (
        <div className="absolute right-0 top-full mt-2 w-72 sm:w-80 rounded-lg border border-border/80 bg-card p-3.5 shadow-lg dark:shadow-[0_12px_32px_rgba(0,0,0,0.45)] backdrop-blur-md z-50 animate-in fade-in zoom-in-95 duration-150 text-foreground">
          {isAuthenticated && customer ? (
            <>
              {/* Header thành viên */}
              <div className="px-1.5 pb-3 border-b border-border/70">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-sm font-semibold text-foreground tracking-tight truncate">
                    {customer.fullName}
                  </p>
                  <Badge
                    variant="secondary"
                    className="shrink-0 bg-primary/10 text-primary border border-primary/20 text-xs px-2 py-0.5 font-semibold"
                  >
                    Thành viên
                  </Badge>
                </div>
                <p className="mt-0.5 text-xs text-muted-foreground truncate">
                  {customer.email}
                  {customer.phone ? ` • ${customer.phone}` : ""}
                </p>
              </div>

              {/* Liên kết nhanh cho khách hàng đã đăng nhập */}
              <div className="mt-2 divide-y divide-border/50 text-xs">
                <Link
                  href="/account"
                  onClick={() => setIsOpen(false)}
                  className="flex items-center justify-between gap-3 py-2.5 px-1.5 rounded-lg hover:bg-muted/50 transition-colors group"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <MapPin className="size-4 stroke-[1.75] text-muted-foreground group-hover:text-primary transition-colors shrink-0" />
                    <div className="min-w-0">
                      <span className="block font-medium text-foreground">
                        Tài khoản &amp; Sổ địa chỉ
                      </span>
                      <span className="block text-xs text-muted-foreground truncate">
                        Hồ sơ cá nhân, mật khẩu &amp; địa chỉ giao hàng
                      </span>
                    </div>
                  </div>
                  <ChevronRight className="size-4 text-muted-foreground group-hover:text-foreground transition-transform group-hover:translate-x-0.5 shrink-0" />
                </Link>

                <Link
                  href="/account?tab=orders"
                  onClick={() => setIsOpen(false)}
                  className="flex items-center justify-between gap-3 py-2.5 px-1.5 rounded-lg hover:bg-muted/50 transition-colors group"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <ClipboardList className="size-4 stroke-[1.75] text-muted-foreground group-hover:text-primary transition-colors shrink-0" />
                    <div className="min-w-0">
                      <span className="block font-medium text-foreground">
                        Lịch sử đơn hàng của tôi
                      </span>
                      <span className="block text-xs text-muted-foreground truncate">
                        Xem toàn bộ đơn đã đặt &amp; đặt lại nhanh
                      </span>
                    </div>
                  </div>
                  <ChevronRight className="size-4 text-muted-foreground group-hover:text-foreground transition-transform group-hover:translate-x-0.5 shrink-0" />
                </Link>

                {/* Tạm ẩn mục Tra cứu đơn hàng:
                <Link
                  href="/track-order"
                  onClick={() => setIsOpen(false)}
                  className="flex items-center justify-between gap-3 py-2.5 px-1.5 rounded-lg hover:bg-muted/50 transition-colors group"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <Package className="size-4 stroke-[1.75] text-muted-foreground group-hover:text-primary transition-colors shrink-0" />
                    <div className="min-w-0">
                      <span className="block font-medium text-foreground">
                        Tra cứu đơn hàng
                      </span>
                      <span className="block text-xs text-muted-foreground truncate">
                        Kiểm tra tiến độ bằng mã đơn &amp; SĐT
                      </span>
                    </div>
                  </div>
                  <ChevronRight className="size-4 text-muted-foreground group-hover:text-foreground transition-transform group-hover:translate-x-0.5 shrink-0" />
                </Link>
                */}

                {displayCartCount > 0 && (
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
                        <span className="block text-xs text-muted-foreground truncate">
                          Xem lại món đã chọn trước khi đặt
                        </span>
                      </div>
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <span className="rounded-full bg-muted px-1.5 py-0.5 font-mono text-xs font-semibold text-primary tabular-nums">
                        {displayCartCount} món
                      </span>
                      <ChevronRight className="size-4 text-muted-foreground group-hover:text-foreground transition-transform group-hover:translate-x-0.5" />
                    </div>
                  </Link>
                )}
              </div>

              {/* Đăng xuất */}
              <div className="mt-2.5 pt-2.5 border-t border-border/70 flex items-center justify-between gap-2">
                <a
                  href={`tel:${contactPhoneTel}`}
                  onClick={() => setIsOpen(false)}
                  className="inline-flex items-center gap-1.5 px-2 py-1.5 rounded-lg text-xs text-muted-foreground hover:text-foreground hover:bg-muted/50 transition-colors"
                >
                  <Phone className="size-3.5" />
                  <span className="font-mono font-medium">{contactPhone}</span>
                </a>
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={handleLogout}
                  disabled={isLoggingOut}
                  className="h-8 px-2.5 text-xs text-destructive hover:bg-destructive/10 hover:text-destructive"
                >
                  <LogOut className="mr-1.5 size-3.5" />
                  {isLoggingOut ? "Đang thoát..." : "Đăng xuất"}
                </Button>
              </div>
            </>
          ) : (
            <>
              {/* Header tối giản cho Khách */}
              <div className="px-1.5 pb-3 border-b border-border/70">
                <p className="text-sm font-semibold text-foreground tracking-tight">
                  Khách đặt món trực tuyến
                </p>
                <p className="mt-0.5 text-xs text-muted-foreground">
                  {recentOrders.length > 0
                    ? `Đã lưu ${recentOrders.length} đơn trong phiên • Giao nhanh TP.HCM`
                    : "Giao nhanh tận nơi • TP.HCM"}
                </p>
              </div>

              {/* CTA Đăng nhập / Tạo tài khoản dẫn thẳng sang trang /account */}
              <div className="mt-3 rounded-lg border border-border/80 bg-muted/25 p-3 space-y-2.5">
                <p className="text-xs leading-relaxed text-muted-foreground">
                  Đăng nhập để lưu <span className="font-medium text-foreground">sổ địa chỉ</span> và xem lại <span className="font-medium text-foreground">lịch sử đơn hàng</span>.
                </p>
                <Button
                  asChild
                  size="sm"
                  className="w-full h-9 rounded-full text-xs font-semibold shadow-none"
                >
                  <Link href="/account?mode=login" onClick={() => setIsOpen(false)}>
                    <LogIn className="mr-1.5 size-3.5" />
                    <span>Đăng nhập / Tạo tài khoản</span>
                  </Link>
                </Button>
                <p className="text-center text-xs text-muted-foreground">
                  Chưa có tài khoản?{" "}
                  <Link
                    href="/account?mode=register"
                    onClick={() => setIsOpen(false)}
                    className="font-medium text-primary underline-offset-4 hover:underline"
                  >
                    Đăng ký ngay
                  </Link>
                </p>
              </div>

              {/* Thẻ đơn hàng gần nhất (nếu có) */}
              {recentOrder && (
                <div className="mt-3 rounded-lg border border-border/70 bg-muted/25 p-3 space-y-2">
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className="inline-flex items-center gap-1.5 font-medium text-foreground">
                      <Clock className="size-3.5 text-primary" />
                      <span>Đơn gần nhất</span>
                    </span>
                    <span className="font-mono font-bold text-primary">
                      {recentOrder.code}
                    </span>
                  </div>

                  {formatOrderTimestamp(recentOrder.createdAt) && (
                    <p className="text-xs text-muted-foreground">
                      Đặt lúc {formatOrderTimestamp(recentOrder.createdAt)}
                    </p>
                  )}

                  <Link
                    href={`/order-success?code=${encodeURIComponent(recentOrder.code)}${
                      recentOrder.token
                        ? `&token=${encodeURIComponent(recentOrder.token)}`
                        : ""
                    }`}
                    onClick={() => setIsOpen(false)}
                    className="w-full py-1.5 px-2.5 rounded-md bg-background hover:bg-muted text-xs font-medium text-foreground flex items-center justify-between border border-border/80 transition-colors group"
                  >
                    <span>Xem chi tiết đơn vừa đặt</span>
                    <ChevronRight className="size-3.5 text-muted-foreground group-hover:text-primary transition-transform group-hover:translate-x-0.5" />
                  </Link>
                </div>
              )}

              {/* Danh mục tiện ích thực tế (Icon đơn sắc tinh giản) */}
              <div className="mt-2.5 divide-y divide-border/50 text-xs">
                {/* Tạm ẩn mục Tra cứu & Theo dõi đơn hàng:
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
                      <span className="block text-xs text-muted-foreground truncate">
                        Kiểm tra tiến độ chế biến và giao nhận
                      </span>
                    </div>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    {recentOrders.length > 0 && (
                      <span className="rounded-full bg-muted px-1.5 py-0.5 font-mono text-xs font-semibold text-foreground tabular-nums">
                        {recentOrders.length}
                      </span>
                    )}
                    <ChevronRight className="size-4 text-muted-foreground group-hover:text-foreground transition-transform group-hover:translate-x-0.5" />
                  </div>
                </Link>
                */}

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
                      <span className="block text-xs text-muted-foreground truncate">
                        Xem lại món đã chọn trước khi đặt
                      </span>
                    </div>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    {displayCartCount > 0 && (
                      <span className="rounded-full bg-muted px-1.5 py-0.5 font-mono text-xs font-semibold text-primary tabular-nums">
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
                      <span className="block text-xs text-muted-foreground truncate">
                        Hotline <span className="font-mono font-semibold text-foreground/90">{contactPhone}</span> • Đồ tươi sống
                      </span>
                    </div>
                  </div>
                  <ChevronRight className="size-4 text-muted-foreground group-hover:text-foreground transition-transform group-hover:translate-x-0.5 shrink-0" />
                </a>
              </div>
            </>
          )}
        </div>
      )}
    </div>
  );
}

