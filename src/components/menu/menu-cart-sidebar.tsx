"use client";

import * as React from "react";
import Link from "next/link";
import {
  ArrowRight,
  Minus,
  Phone,
  Plus,
  ShoppingBag,
  Trash2,
  UtensilsCrossed,
} from "lucide-react";
import { toast } from "sonner";
import { formatPrice } from "@/lib/api";
import { useCartStore } from "@/lib/cart-store";
import { useStoreConfig } from "@/hooks/use-store-config";
import { SafeImage } from "@/components/ui/safe-image";
import { Badge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";

const emptySubscribe = () => () => {};

function useHydrated(): boolean {
  return React.useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false
  );
}

export function MenuCartSidebar() {
  const isMounted = useHydrated();
  const { customerOrderingEnabled, contactPhone, contactPhoneTel } =
    useStoreConfig();

  const items = useCartStore((state) => state.items);
  const updateQuantity = useCartStore((state) => state.updateQuantity);
  const removeItem = useCartStore((state) => state.removeItem);
  const clearCart = useCartStore((state) => state.clearCart);

  const activeItems = React.useMemo(
    () => (isMounted ? items : []),
    [isMounted, items]
  );

  const totalItemsCount = React.useMemo(
    () => activeItems.reduce((sum, item) => sum + item.quantity, 0),
    [activeItems]
  );

  const totalPriceAmount = React.useMemo(
    () =>
      activeItems.reduce((sum, item) => sum + item.price * item.quantity, 0),
    [activeItems]
  );

  const handleClearAll = () => {
    clearCart();
    toast.success("Đã làm trống giỏ hàng");
  };

  if (!customerOrderingEnabled) {
    return null;
  }

  return (
    <aside
      aria-label="Giỏ hàng của bạn"
      className="hidden lg:block lg:col-span-4 sticky top-28"
    >
      <div className="order-slip soft-card text-card-foreground overflow-hidden rounded-t-sm">
        {/* ==================== HEADER GIỎ HÀNG ==================== */}
        <div className="flex items-center justify-between gap-2 px-5 py-4 border-b border-border/70 bg-muted/20 dark:bg-muted/10">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="flex size-8 items-center justify-center rounded-sm bg-primary/10 text-primary shrink-0">
              <ShoppingBag className="size-4.5" />
            </div>
            <div className="flex items-center gap-2 min-w-0">
              <h2 className="font-serif text-lg font-medium text-foreground tracking-[0.01em] truncate">
                Giỏ hàng của bạn
              </h2>
              <Badge
                variant="secondary"
                className="rounded-sm text-xs font-medium px-2 py-0.5 tabular-nums shrink-0"
              >
                {totalItemsCount} phần
              </Badge>
            </div>
          </div>

          {activeItems.length > 0 && (
            <Button
              type="button"
              variant="ghost"
              size="xs"
              onClick={handleClearAll}
              className="text-muted-foreground hover:text-destructive hover:bg-destructive/10 gap-1 shrink-0 cursor-pointer"
              aria-label="Xóa tất cả món trong giỏ"
            >
              <Trash2 className="size-3.5" />
              <span>Xóa tất cả</span>
            </Button>
          )}
        </div>

        {/* ==================== NỘI DUNG GIỎ HÀNG ==================== */}
        {activeItems.length === 0 ? (
          <div className="px-6 py-12 text-center">
            <div className="relative mx-auto flex size-16 items-center justify-center rounded-full bg-gradient-to-br from-amber-500/10 via-primary/10 to-orange-500/10 border border-border/70 text-primary">
              <ShoppingBag className="size-7 stroke-[1.5]" />
              <span className="absolute -bottom-1 -right-1 flex size-6 items-center justify-center rounded-full bg-card border border-border shadow-2xs text-primary">
                <UtensilsCrossed className="size-3" />
              </span>
            </div>
            <h3 className="mt-4 text-lg font-medium font-serif text-foreground">
              Chưa có món nào trong giỏ
            </h3>
            <p className="mt-1.5 text-xs text-muted-foreground leading-relaxed max-w-[260px] mx-auto">
              Hãy bấm nút &apos;+ Chọn món&apos; ở thực đơn bên trái để thêm món
              yêu thích vào giỏ hàng.
            </p>
          </div>
        ) : (
          <>
            {/* Danh sách món đã chọn */}
            <div className="max-h-[calc(100vh-380px)] min-h-28 overflow-y-auto pr-1 divide-y divide-border/50">
              {activeItems.map((item) => {
                const lineTotal = item.price * item.quantity;

                return (
                  <div
                    key={item.id}
                    className="px-4 py-3 flex items-start gap-3 hover:bg-muted/20 transition-colors"
                  >
                    <div className="relative size-14 rounded-sm overflow-hidden bg-muted/30 shrink-0 border border-border/50">
                      <SafeImage
                        src={item.imageUrl || "/images/placeholder-dish.svg"}
                        alt={item.name}
                        fill
                        sizes="56px"
                        className="object-cover"
                        fallbackSrc="/images/placeholder-dish.svg"
                        fallbackText={item.name}
                      />
                    </div>

                    <div className="flex-1 min-w-0">
                      <div className="flex items-start justify-between gap-2">
                        <h3 className="font-serif font-medium text-base text-foreground line-clamp-1 leading-snug">
                          {item.name}
                        </h3>
                        <button
                          type="button"
                          onClick={() => removeItem(item.id)}
                          className="min-h-0 text-muted-foreground/60 hover:text-destructive p-0.5 rounded-sm transition-colors cursor-pointer shrink-0"
                          title="Xóa món"
                          aria-label={`Xóa ${item.name}`}
                        >
                          <Trash2 className="size-3.5" />
                        </button>
                      </div>

                      <p className="mt-0.5 text-xs text-muted-foreground">
                        {formatPrice(item.price)} / phần
                      </p>

                      <div className="mt-2 flex items-center justify-between gap-2">
                        <div className="inline-flex items-center h-7 rounded-sm border border-border bg-background/70 dark:bg-muted/30 divide-x divide-border/75 shadow-2xs">
                          <button
                            type="button"
                            onClick={() => {
                              if (item.quantity <= 1) {
                                removeItem(item.id);
                              } else {
                                updateQuantity(item.id, item.quantity - 1);
                              }
                            }}
                            className="min-h-0 w-7 h-full flex items-center justify-center text-muted-foreground hover:text-foreground transition-colors cursor-pointer"
                            aria-label={
                              item.quantity <= 1
                                ? `Xóa ${item.name}`
                                : `Giảm số lượng ${item.name}`
                            }
                          >
                            {item.quantity <= 1 ? (
                              <Trash2 className="size-3 text-destructive/80" />
                            ) : (
                              <Minus className="size-3" />
                            )}
                          </button>
                          <span className="w-7 h-full flex items-center justify-center text-xs font-medium font-mono text-foreground tabular-nums select-none">
                            {item.quantity}
                          </span>
                          <button
                            type="button"
                            onClick={() =>
                              updateQuantity(item.id, item.quantity + 1)
                            }
                            className="min-h-0 w-7 h-full flex items-center justify-center text-muted-foreground hover:text-foreground transition-colors cursor-pointer"
                            aria-label={`Tăng số lượng ${item.name}`}
                          >
                            <Plus className="size-3" />
                          </button>
                        </div>

                        <span className="price text-base text-primary">
                          {formatPrice(lineTotal)}
                        </span>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Footer tổng kết đơn hàng */}
            <div className="border-t border-border/70 bg-muted/20 dark:bg-muted/10 p-4 space-y-3.5">
              <div className="space-y-2 text-xs sm:text-sm">
                <div className="flex items-center justify-between gap-2 text-muted-foreground">
                  <span>Bao bì &amp; đá gel giữ lạnh</span>
                  <span className="font-semibold text-emerald-600 dark:text-emerald-400 shrink-0">
                    Miễn phí
                  </span>
                </div>

                <div className="flex items-baseline justify-between gap-2 pt-2 border-t border-border/60">
                  <span className="font-medium text-foreground">
                    Tạm tính ({totalItemsCount} phần)
                  </span>
                  <span className="price text-xl sm:text-2xl text-primary">
                    {formatPrice(totalPriceAmount)}
                  </span>
                </div>
              </div>

              {customerOrderingEnabled ? (
                <div className="space-y-2">
                  <Link
                    href="/checkout"
                    className={cn(
                      buttonVariants({ variant: "default", size: "lg" }),
                      "w-full h-11 rounded-sm text-sm font-semibold gap-2 shadow-sm hover:shadow-md transition-all"
                    )}
                  >
                    <span>Tiến hành đặt hàng</span>
                    <ArrowRight className="size-4" />
                  </Link>
                  <Link
                    href="/cart"
                    className="block w-full text-center text-xs font-medium text-muted-foreground hover:text-primary transition-colors py-1"
                  >
                    Xem chi tiết giỏ hàng
                  </Link>
                </div>
              ) : (
                <div className="space-y-2.5">
                  <p className="rounded-sm border border-amber-500/30 bg-amber-500/10 p-2.5 text-xs text-amber-800 dark:text-amber-300 leading-relaxed">
                    Website tạm ngưng nhận đặt trực tuyến. Quý khách vui lòng gọi
                    hotline để đặt đơn ngay.
                  </p>
                  <a
                    href={`tel:${contactPhoneTel}`}
                    className={cn(
                      buttonVariants({ variant: "default", size: "lg" }),
                      "w-full h-11 rounded-sm text-sm font-semibold gap-2 bg-amber-600 hover:bg-amber-700 text-white shadow-sm"
                    )}
                  >
                    <Phone className="size-4" />
                    <span>Gọi đặt món ({contactPhone})</span>
                  </a>
                </div>
              )}
            </div>
          </>
        )}
      </div>
    </aside>
  );
}

export function MenuMobileCartBar() {
  const isMounted = useHydrated();
  const { customerOrderingEnabled, contactPhone, contactPhoneTel } =
    useStoreConfig();

  const items = useCartStore((state) => state.items);
  const activeItems = React.useMemo(
    () => (isMounted ? items : []),
    [isMounted, items]
  );

  if (!customerOrderingEnabled || activeItems.length === 0) {
    return null;
  }

  const totalItemsCount = activeItems.reduce(
    (sum, item) => sum + item.quantity,
    0
  );
  const totalPriceAmount = activeItems.reduce(
    (sum, item) => sum + item.price * item.quantity,
    0
  );

  return (
    <div
      role="region"
      aria-label="Tóm tắt giỏ hàng"
      className="pager-sticky-bar pager-sticky-bar-above-nav lg:hidden fixed inset-x-0 md:inset-x-6 bottom-[var(--bottom-nav-h,56px)] md:bottom-4 z-30 animate-in fade-in slide-in-from-bottom-3 duration-200"
    >
      <div className="mx-auto max-w-2xl rounded-none md:rounded-sm border-0 border-t-2 border-t-primary/70 md:border md:border-border/80 bg-card/95 backdrop-blur-md shadow-[0_-4px_16px_rgba(0,0,0,0.08)] md:shadow-[0_8px_28px_rgba(0,0,0,0.14)] dark:shadow-[0_8px_28px_rgba(0,0,0,0.5)] px-3.5 py-2.5 flex items-center justify-between gap-2.5">
        <Link
          href="/cart"
          className="flex items-center gap-2.5 min-w-0 flex-1 group"
        >
          <div className="relative flex size-9 items-center justify-center rounded-sm bg-primary/10 text-primary shrink-0">
            <ShoppingBag className="size-4.5" />
            <span className="absolute -top-1 -right-1 flex size-4.5 items-center justify-center rounded-full bg-primary text-primary-foreground text-xs font-bold px-1 tabular-nums">
              {totalItemsCount > 99 ? "99+" : totalItemsCount}
            </span>
          </div>

          <div className="min-w-0">
            <span className="text-xs text-muted-foreground block truncate group-hover:text-foreground transition-colors">
              Giỏ hàng ({totalItemsCount} phần)
            </span>
            <span className="price text-base sm:text-lg text-primary truncate block leading-tight">
              {formatPrice(totalPriceAmount)}
            </span>
          </div>
        </Link>

        {customerOrderingEnabled ? (
          <div className="flex items-center gap-1.5 shrink-0">
            <Link
              href="/cart"
              className={cn(
                buttonVariants({ variant: "outline", size: "sm" }),
                "h-9 px-2.5 sm:px-3 rounded-sm text-xs font-semibold"
              )}
            >
              Xem giỏ
            </Link>
            <Link
              href="/checkout"
              className={cn(
                buttonVariants({ variant: "default", size: "sm" }),
                "h-9 px-3 sm:px-4 rounded-sm text-xs font-semibold gap-1 shadow-xs"
              )}
            >
              <span>Đặt hàng</span>
              <ArrowRight className="size-3.5" />
            </Link>
          </div>
        ) : (
          <a
            href={`tel:${contactPhoneTel}`}
            className={cn(
              buttonVariants({ variant: "default", size: "sm" }),
              "h-9 px-3.5 rounded-sm text-xs font-semibold gap-1.5 bg-amber-600 hover:bg-amber-700 text-white shrink-0"
            )}
          >
            <Phone className="size-3.5" />
            <span>Gọi {contactPhone}</span>
          </a>
        )}
      </div>
    </div>
  );
}


