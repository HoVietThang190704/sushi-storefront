"use client";

import * as React from "react";
import Link from "next/link";
import {
  ChevronLeft,
  Trash2,
  Plus,
  ArrowRight,
  UtensilsCrossed,
  PackageCheck,
  Phone,
  AlertCircle,
  HelpCircle,
  X,
} from "lucide-react";
import { CartItemRow } from "@/components/cart/cart-item-row";
import { PageHeader } from "@/components/layout/page-header";
import { useCartStore } from "@/lib/cart-store";
import { useHydrated } from "@/hooks/use-hydrated";
import { useStoreConfig } from "@/hooks/use-store-config";
import { formatPrice } from "@/lib/api";
import { SushiEmptyState } from "@/components/ui/sushi-empty-state";
import { Button, buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { toast } from "sonner";

export function CartView() {
  const isMounted = useHydrated();
  const { customerOrderingEnabled, contactPhone, contactPhoneTel } =
    useStoreConfig();
  const { items, updateQuantity, removeItem, clearCart, totalPrice } =
    useCartStore();
  const [swipedItemId, setSwipedItemId] = React.useState<string | null>(null);
  const [showCartTips, setShowCartTips] = React.useState(false);

  const handleRemoveSingleItem = React.useCallback(
    (id: string, name: string) => {
      removeItem(id);
      setSwipedItemId((prev) => (prev === id ? null : prev));
      toast.success(`Đã xóa "${name}" khỏi giỏ hàng`);
    },
    [removeItem]
  );

  if (!isMounted) {
    return (
      <div className="min-h-[60vh] flex items-center justify-center">
        <div className="size-8 rounded-full border-2 border-primary border-t-transparent animate-spin" />
      </div>
    );
  }

  const calculatedTotal = totalPrice();
  const isEmpty = items.length === 0;
  const totalPortions = items.reduce((sum, item) => sum + item.quantity, 0);

  const handleClearAll = () => {
    clearCart();
    setSwipedItemId(null);
    toast.success("Đã làm trống giỏ hàng");
  };

  return (
    <>
      <div
        className={cn(
          "min-h-screen bg-background store-surface text-foreground sm:pb-24",
          isEmpty ? "pb-24" : "pb-4"
        )}
      >
        {/* ==================== BREADCRUMB & BANNER TIÊU ĐỀ DÙNG CHUNG (DESKTOP) ==================== */}
        <PageHeader
          className="hidden sm:block"
          breadcrumbs={[{ label: "Giỏ hàng đặt món" }]}
          eyebrow="GIAO HÀNG TẬN NƠI • ご注文確認"
          title="Giỏ Hàng Của Bạn"
          action={
            customerOrderingEnabled && !isEmpty ? (
              <Button
                variant="ghost"
                size="sm"
                onClick={handleClearAll}
                className="text-xs text-destructive hover:text-destructive hover:bg-destructive/10 gap-1.5"
              >
                <Trash2 className="size-3.5" />
                <span>Xóa toàn bộ</span>
              </Button>
            ) : undefined
          }
        />

        {/* ==================== APP-LIKE TOP BAR (MOBILE - BỎ ICON THÙNG RÁC) ==================== */}
        <div className="sm:hidden border-b border-primary/20 bg-card/95 backdrop-blur-md px-3 h-14 sticky top-0 z-40 flex items-center justify-between">
          <Link
            href="/menu"
            className="size-9 flex items-center justify-center text-foreground/80 hover:text-primary active:scale-90 transition-all rounded-sm border border-border/70 bg-background/70 shrink-0"
            aria-label="Quay lại thực đơn"
          >
            <ChevronLeft className="size-5 stroke-[2]" />
          </Link>
          <h1 className="font-serif font-semibold text-base text-foreground tracking-tight select-none">
            Giỏ hàng của bạn
          </h1>
          <div className="min-w-9 flex items-center justify-end shrink-0">
            {customerOrderingEnabled && items.length > 1 && (
              <button
                type="button"
                onClick={handleClearAll}
                className="min-h-0 px-1.5 py-1 text-xs font-medium text-muted-foreground hover:text-destructive active:text-destructive transition-colors"
              >
                Xóa hết
              </button>
            )}
          </div>
        </div>

        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 pt-4 sm:pt-8">
          {/* ==================== NỘI DUNG GIỎ HÀNG ==================== */}
          {!customerOrderingEnabled ? (
            <div className="py-16 sm:py-20 text-center max-w-md mx-auto">
              <div className="size-20 sm:size-24 rounded-sm rotate-[-3deg] bg-amber-500/10 border border-amber-500/40 flex items-center justify-center mx-auto text-amber-600 mb-6">
                <Phone className="size-9 sm:size-11 stroke-[1.75]" />
              </div>
              <h2 className="text-xl sm:text-2xl font-semibold text-foreground font-serif">
                Tạm ngưng đặt hàng trực tuyến
              </h2>
              <p className="mt-4 text-sm text-muted-foreground leading-relaxed">
                Hiện tại giỏ hàng trực tuyến đang tạm đóng. Quý khách vui lòng
                xem thực đơn và gọi trực tiếp Hotline để nhân viên lên đơn giao
                tận nơi nhanh chóng!
              </p>
              <div className="mt-7 flex flex-col sm:flex-row items-center justify-center gap-3">
                <a
                  href={`tel:${contactPhoneTel}`}
                  className={cn(
                    buttonVariants({ variant: "default", size: "lg" }),
                    "w-full sm:w-auto gap-2 rounded-sm text-sm font-semibold shadow-md"
                  )}
                >
                  <Phone className="size-4" />
                  <span>Gọi đặt món: {contactPhone}</span>
                </a>
                <Link
                  href="/menu"
                  className={cn(
                    buttonVariants({ variant: "outline", size: "lg" }),
                    "w-full sm:w-auto gap-2 rounded-sm text-sm font-semibold border-foreground/25"
                  )}
                >
                  <UtensilsCrossed className="size-4" />
                  <span>Xem Thực đơn</span>
                </Link>
              </div>
            </div>
          ) : isEmpty ? (
            /* TRẠNG THÁI GIỎ HÀNG TRỐNG */
            <div className="py-12 sm:py-16">
              <SushiEmptyState
                kanji="籠"
                title="Giỏ hàng của bạn đang trống"
                description="Bạn chưa chọn món ăn nào. Hãy dạo qua thực đơn sushi & sashimi tươi ngon chuẩn vị Nhật Bản của Hanbi Sushi nhé!"
                action={
                  <Link
                    href="/menu"
                    className={cn(
                      buttonVariants({ variant: "default", size: "lg" }),
                      "gap-2 text-sm font-semibold"
                    )}
                  >
                    <UtensilsCrossed className="size-4" />
                    <span>Khám phá Thực đơn ngay</span>
                  </Link>
                }
              />
            </div>
          ) : (
            /* DANH SÁCH MÓN & TỔNG KẾT */
            <div className="mt-2 sm:mt-8 space-y-6">
              {!customerOrderingEnabled && (
                <div className="rounded-sm border border-amber-500/30 bg-amber-500/10 p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-amber-800 dark:text-amber-300">
                  <div className="flex items-start sm:items-center gap-3">
                    <AlertCircle className="size-5 shrink-0 mt-0.5 sm:mt-0 text-amber-600 dark:text-amber-400" />
                    <div className="text-xs sm:text-sm">
                      <strong>
                        Website hiện đang tạm ngưng nhận đặt món trực tuyến.
                      </strong>{" "}
                      Quý khách vui lòng bấm nút gọi hotline để nhân viên hỗ trợ
                      giao tận nơi!
                    </div>
                  </div>
                  <a
                    href={`tel:${contactPhoneTel}`}
                    className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-sm bg-amber-600 hover:bg-amber-700 text-white font-semibold text-xs shrink-0 transition-colors shadow-sm"
                  >
                    <Phone className="size-4" />
                    <span>Gọi {contactPhone}</span>
                  </a>
                </div>
              )}

              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-10">
                {/* CỘT TRÁI: DANH SÁCH MÓN ĂN */}
                <div className="lg:col-span-8 space-y-3">
                  {/* Tiêu đề phiếu order (mobile) */}
                  <div className="sm:hidden flex items-center justify-between px-0.5">
                    <div className="flex items-center gap-1.5">
                      <span className="font-serif text-lg font-semibold text-foreground leading-tight">
                        Món đã chọn
                      </span>
                      <button
                        type="button"
                        onClick={() => setShowCartTips((prev) => !prev)}
                        aria-label="Mẹo thao tác giỏ hàng"
                        aria-expanded={showCartTips}
                        className={cn(
                          "min-h-0 size-6 inline-flex items-center justify-center rounded-full border transition-colors",
                          showCartTips
                            ? "border-primary bg-primary text-primary-foreground"
                            : "border-border/80 bg-card text-muted-foreground hover:text-primary hover:border-primary/50"
                        )}
                      >
                        <HelpCircle className="size-3.5" />
                      </button>
                    </div>
                    <span className="text-xs text-muted-foreground">
                      {totalPortions} phần
                    </span>
                  </div>

                  {showCartTips && (
                    <div
                      role="note"
                      className="sm:hidden rounded-sm border border-primary/25 bg-primary/5 p-3 text-xs text-foreground/90 space-y-1.5 animate-in fade-in slide-in-from-top-1 duration-200"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-semibold text-primary">
                          Mẹo thao tác nhanh trên giỏ hàng
                        </span>
                        <button
                          type="button"
                          onClick={() => setShowCartTips(false)}
                          aria-label="Đóng mẹo giỏ hàng"
                          className="min-h-0 size-5 inline-flex items-center justify-center rounded-full text-muted-foreground hover:text-foreground"
                        >
                          <X className="size-3.5" />
                        </button>
                      </div>
                      <ul className="space-y-1 text-muted-foreground list-disc pl-4 leading-relaxed">
                        <li>
                          <strong className="text-foreground">Vuốt từ phải sang trái</strong>{" "}
                          trên món ăn để hiện nút xóa, hoặc vuốt mạnh hết cỡ sang trái để xóa ngay.
                        </li>
                        <li>
                          Chạm dấu <strong className="text-foreground">+</strong> /{" "}
                          <strong className="text-foreground">−</strong> để tăng giảm số lượng phần ăn.
                        </li>
                        <li>
                          Chạm <strong className="text-foreground">Xóa hết</strong> ở góc trên bên phải để làm trống giỏ hàng.
                        </li>
                      </ul>
                    </div>
                  )}

                  <div className="rounded-sm border border-border/80 bg-card divide-y divide-dashed divide-border overflow-hidden soft-card">
                    {items.map((item) => (
                      <CartItemRow
                        key={item.id}
                        item={item}
                        isOpen={swipedItemId === item.id}
                        onOpenChange={setSwipedItemId}
                        onUpdateQuantity={updateQuantity}
                        onRemove={handleRemoveSingleItem}
                      />
                    ))}
                  </div>

                  <div>
                    <Link
                      href="/menu"
                      className="w-full py-2.5 px-4 rounded-sm border border-dashed border-foreground/25 hover:border-primary/60 bg-card/60 hover:bg-card flex items-center justify-center gap-2 text-xs sm:text-sm font-medium text-foreground transition-all active:scale-[0.99]"
                    >
                      <Plus className="size-4 text-primary" />
                      <span>Chọn thêm món khác từ Thực đơn</span>
                    </Link>
                  </div>
                </div>

                {/* CỘT PHẢI: PHIẾU TÍNH TIỀN (Ẩn trên mobile vì đã có thanh cố định ở đáy) */}
                <div className="hidden sm:block lg:col-span-4">
                  <div className="sticky top-24 drop-shadow-[0_14px_24px_rgba(60,40,20,0.14)]">
                    <div className="order-slip border-t-2 border-primary px-6 pt-6 pb-7 space-y-6">
                      <div className="pb-4 border-b border-dashed border-border">
                        <h3 className="font-semibold text-xl font-serif text-foreground leading-tight">
                          Tóm Tắt Đơn Hàng
                        </h3>
                      </div>

                      <div className="space-y-3 text-sm">
                        <div className="flex items-baseline gap-2 text-muted-foreground">
                          <span>Số lượng món</span>
                          <span className="dot-leader" aria-hidden="true" />
                          <span className="font-medium text-foreground">
                            {totalPortions} phần
                          </span>
                        </div>

                        <div className="flex items-baseline gap-2 text-muted-foreground">
                          <span>Tạm tính</span>
                          <span className="dot-leader" aria-hidden="true" />
                          <span className="font-serif font-semibold text-foreground tabular-nums">
                            {formatPrice(calculatedTotal)}
                          </span>
                        </div>

                        <div className="flex items-baseline gap-2 text-muted-foreground">
                          <div>
                            <span>Bao bì &amp; đá gel giữ lạnh</span>
                            <span className="block text-[11px] text-muted-foreground/75">
                              Hộp giữ nhiệt chuyên dụng
                            </span>
                          </div>
                          <span className="dot-leader" aria-hidden="true" />
                          <span className="font-medium text-emerald-700 dark:text-emerald-400 shrink-0">
                            Miễn phí
                          </span>
                        </div>

                        <div className="pt-4 border-t-2 border-double border-foreground/25 flex justify-between items-baseline">
                          <span className="font-semibold text-base font-serif text-foreground">
                            Tổng tiền món
                          </span>
                          <span className="price text-[28px] text-primary tracking-tight">
                            {formatPrice(calculatedTotal)}
                          </span>
                        </div>
                      </div>

                      <div className="hidden sm:block space-y-2">
                        {customerOrderingEnabled ? (
                          <Link
                            href="/checkout"
                            className={cn(
                              buttonVariants({ variant: "default", size: "lg" }),
                              "w-full h-12 rounded-sm text-base font-semibold tracking-wide gap-2 shadow-md hover:shadow-lg transition-all"
                            )}
                          >
                            <span>Tiến hành Giao hàng</span>
                            <ArrowRight className="size-4" />
                          </Link>
                        ) : (
                          <a
                            href={`tel:${contactPhoneTel}`}
                            className={cn(
                              buttonVariants({ variant: "default", size: "lg" }),
                              "w-full h-12 rounded-sm text-base font-semibold gap-2 shadow-md hover:shadow-lg transition-all bg-amber-600 hover:bg-amber-700 text-white"
                            )}
                          >
                            <Phone className="size-4" />
                            <span>Gọi đặt đơn này ({contactPhone})</span>
                          </a>
                        )}
                      </div>

                      <div className="p-3.5 rounded-sm bg-secondary/50 border-l-2 border-primary/60 text-xs text-muted-foreground space-y-1.5">
                        <div className="flex items-center gap-1.5 font-medium text-foreground">
                          <PackageCheck className="size-4 text-primary shrink-0" />
                          <span>Giao Hàng Tận Nơi Nhanh Chóng</span>
                        </div>
                        <p>
                          Đơn hàng được chế biến và đóng hộp giữ lạnh chuyên
                          dụng, giao tận nơi trong khu vực TP.HCM.
                        </p>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* ==================== STICKY BOTTOM BAR (MOBILE THUMB ZONE) ==================== */}
      {!isEmpty && (
        <div className="pager-sticky-bar fixed bottom-0 left-0 right-0 z-40 bg-card/95 backdrop-blur-md border-t-2 border-primary/70 p-3 sm:hidden shadow-[0_-4px_16px_rgba(0,0,0,0.08)] pb-[max(12px,env(safe-area-inset-bottom))]">
          <div className="flex items-center justify-between gap-3 max-w-md mx-auto">
            <div className="min-w-0 flex-1">
              <span className="text-[11px] tracking-[0.12em] uppercase text-muted-foreground block truncate">
                Tổng cộng · {totalPortions} phần
              </span>
              <span className="price text-xl text-primary truncate block leading-tight">
                {formatPrice(calculatedTotal)}
              </span>
            </div>

            {customerOrderingEnabled ? (
              <Link
                href="/checkout"
                className={cn(
                  buttonVariants({ variant: "default", size: "default" }),
                  "h-11 px-5 rounded-sm font-semibold tracking-wide gap-1.5 shadow-md shrink-0 text-sm active:scale-95 transition-transform"
                )}
              >
                <span>Thanh toán</span>
                <ArrowRight className="size-4" />
              </Link>
            ) : (
              <a
                href={`tel:${contactPhoneTel}`}
                className={cn(
                  buttonVariants({ variant: "default", size: "default" }),
                  "h-11 px-4 rounded-sm font-semibold gap-1.5 shadow-md bg-amber-600 hover:bg-amber-700 text-white shrink-0 text-sm active:scale-95 transition-transform"
                )}
              >
                <Phone className="size-4" />
                <span>Gọi đặt món</span>
              </a>
            )}
          </div>
        </div>
      )}
    </>
  );
}
