"use client";

import * as React from "react";
import Link from "next/link";
import {
  ChevronLeft,
  Trash2,
  Plus,
  Minus,
  ArrowRight,
  UtensilsCrossed,
  PackageCheck,
  Phone,
  AlertCircle,
} from "lucide-react";
import { PageHeader } from "@/components/layout/page-header";
import { useCartStore, type CartItem } from "@/lib/cart-store";
import { useStoreConfig } from "@/hooks/use-store-config";
import { formatPrice } from "@/lib/api";
import { SafeImage } from "@/components/ui/safe-image";
import { SushiEmptyState } from "@/components/ui/sushi-empty-state";
import { Button, buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { toast } from "sonner";

const SWIPE_ACTION_WIDTH = 80;
const ARM_THRESHOLD_DX = -56;
const FULL_SWIPE_DELETE_DX = -136;

interface CartItemRowProps {
  item: CartItem;
  isOpen: boolean;
  onOpenChange: (id: string | null) => void;
  onUpdateQuantity: (id: string, quantity: number) => void;
  onRemove: (id: string, name: string) => void;
}

function CartItemRow({
  item,
  isOpen,
  onOpenChange,
  onUpdateQuantity,
  onRemove,
}: CartItemRowProps) {
  const contentRef = React.useRef<HTMLDivElement | null>(null);
  const actionBgRef = React.useRef<HTMLDivElement | null>(null);
  const rippleRef = React.useRef<HTMLSpanElement | null>(null);
  const iconWrapRef = React.useRef<HTMLSpanElement | null>(null);
  const lidRef = React.useRef<SVGGElement | null>(null);
  const popTimerRef = React.useRef<number | null>(null);

  const [isRemoving, setIsRemoving] = React.useState(false);
  const [isCollapsing, setIsCollapsing] = React.useState(false);

  const dragRef = React.useRef<{
    startX: number;
    startY: number;
    startTime: number;
    baseOffset: number;
    lastDx: number;
    visualOffset: number;
    armed: boolean;
    lock: "none" | "horizontal" | "vertical";
  } | null>(null);

  React.useEffect(() => {
    return () => {
      if (popTimerRef.current) window.clearTimeout(popTimerRef.current);
    };
  }, []);

  // Cập nhật trực tiếp hiệu ứng Google Android One (vòng tròn đỏ lan tỏa + nắp thùng rác bật mở) không gây re-render
  const syncTrashVisual = React.useCallback(
    (opts: {
      armed: boolean;
      scale: number;
      lidDeg: number;
      shiftX?: number;
      bounce?: boolean;
    }) => {
      const ripple = rippleRef.current;
      const iconWrap = iconWrapRef.current;
      const lid = lidRef.current;

      if (ripple) {
        ripple.style.transform = opts.armed ? "scale(13)" : "scale(0)";
      }
      if (iconWrap) {
        iconWrap.style.color = opts.armed ? "#ffffff" : "";
        const s = opts.bounce ? Math.max(opts.scale, 1.24) : opts.scale;
        iconWrap.style.transform = `translate3d(${opts.shiftX ?? 0}px, 0, 0) scale(${s})`;

        if (opts.bounce) {
          if (popTimerRef.current) window.clearTimeout(popTimerRef.current);
          popTimerRef.current = window.setTimeout(() => {
            if (iconWrapRef.current) {
              iconWrapRef.current.style.transform = `translate3d(${opts.shiftX ?? 0}px, 0, 0) scale(1.06)`;
            }
          }, 150);
        }
      }
      if (lid) {
        const liftY = opts.lidDeg > 0 ? -1.4 : 0;
        lid.style.transform = `translateY(${liftY}px) rotate(${opts.lidDeg}deg)`;
      }
    },
    []
  );

  // Đồng bộ vị trí đóng/mở khi hàng khác được vuốt mở
  React.useEffect(() => {
    if (isRemoving) return;
    const el = contentRef.current;
    const bg = actionBgRef.current;
    if (!el) return;
    el.style.transition = "transform 260ms cubic-bezier(0.2, 0, 0, 1)";
    el.style.transform = isOpen
      ? `translate3d(-${SWIPE_ACTION_WIDTH}px, 0, 0)`
      : "translate3d(0, 0, 0)";
    if (bg) {
      bg.style.opacity = isOpen ? "1" : "0";
    }
    syncTrashVisual({
      armed: isOpen,
      scale: isOpen ? 1.05 : 0.65,
      lidDeg: isOpen ? 13 : 0,
      shiftX: 0,
    });
  }, [isOpen, isRemoving, syncTrashVisual]);

  const triggerSmoothDelete = React.useCallback(() => {
    if (isRemoving) return;
    setIsRemoving(true);
    if (typeof navigator !== "undefined" && "vibrate" in navigator) {
      try {
        navigator.vibrate(12);
      } catch {}
    }

    const el = contentRef.current;
    const bg = actionBgRef.current;
    if (bg) bg.style.opacity = "1";
    syncTrashVisual({
      armed: true,
      scale: 1.15,
      lidDeg: 24,
      shiftX: -12,
    });

    if (el) {
      el.style.transition = "transform 190ms cubic-bezier(0.4, 0, 0.2, 1)";
      el.style.transform = "translate3d(-105%, 0, 0)";
    }

    // Thu gọn chiều cao mượt kiểu Material Design để các món bên dưới trôi lên êm ái
    window.setTimeout(() => {
      setIsCollapsing(true);
    }, 130);

    window.setTimeout(() => {
      onRemove(item.id, item.name);
    }, 310);
  }, [isRemoving, item.id, item.name, onRemove, syncTrashVisual]);

  const handleTouchStart = (e: React.TouchEvent<HTMLDivElement>) => {
    if (isRemoving || e.touches.length !== 1) return;
    const touch = e.touches[0];
    dragRef.current = {
      startX: touch.clientX,
      startY: touch.clientY,
      startTime: Date.now(),
      baseOffset: isOpen ? -SWIPE_ACTION_WIDTH : 0,
      lastDx: 0,
      visualOffset: isOpen ? -SWIPE_ACTION_WIDTH : 0,
      armed: isOpen,
      lock: "none",
    };
  };

  const handleTouchMove = (e: React.TouchEvent<HTMLDivElement>) => {
    const st = dragRef.current;
    const el = contentRef.current;
    if (!st || !el || isRemoving || e.touches.length !== 1) return;

    const touch = e.touches[0];
    const dx = touch.clientX - st.startX;
    const dy = touch.clientY - st.startY;

    if (st.lock === "none") {
      if (Math.abs(dx) < 7 && Math.abs(dy) < 7) return;
      if (Math.abs(dx) > Math.abs(dy) * 1.15) {
        st.lock = "horizontal";
        el.style.transition = "none";
        if (!isOpen) {
          onOpenChange(null);
        }
      } else {
        st.lock = "vertical";
        return;
      }
    }

    if (st.lock !== "horizontal") return;

    st.lastDx = dx;
    const raw = st.baseOffset + dx;
    let next = raw;
    if (next > 0) {
      next = 0;
    } else if (next < -SWIPE_ACTION_WIDTH) {
      next = -SWIPE_ACTION_WIDTH + (next + SWIPE_ACTION_WIDTH) * 0.58;
    }

    st.visualOffset = next;
    el.style.transform = `translate3d(${next}px, 0, 0)`;
    if (actionBgRef.current) {
      actionBgRef.current.style.opacity = next < -1 ? "1" : "0";
    }

    // Tiến độ kéo mở và điểm kích hoạt ripple tròn kiểu Google Android One
    const progress = Math.min(1, Math.max(0, Math.abs(next) / SWIPE_ACTION_WIDTH));
    const nowArmed = next <= ARM_THRESHOLD_DX;
    const justArmed = nowArmed && !st.armed;

    if (nowArmed !== st.armed) {
      st.armed = nowArmed;
      if (typeof navigator !== "undefined" && "vibrate" in navigator) {
        try {
          navigator.vibrate(nowArmed ? 10 : 5);
        } catch {}
      }
    }

    // Khi kéo vượt quá khung 80px, icon thùng rác trôi nhẹ theo ngón tay và mở rộng nắp hơn
    const overPull = Math.max(0, Math.abs(next) - SWIPE_ACTION_WIDTH);
    const shiftX = overPull > 0 ? -Math.min(28, overPull * 0.38) : 0;
    const isReadyFullDelete = raw <= FULL_SWIPE_DELETE_DX;
    const scale = nowArmed
      ? isReadyFullDelete
        ? 1.18
        : 1.05
      : 0.58 + progress * 0.42;
    const lidDeg = isReadyFullDelete ? 25 : nowArmed ? 15 : progress * 5;

    syncTrashVisual({
      armed: nowArmed,
      scale,
      lidDeg,
      shiftX,
      bounce: justArmed,
    });
  };

  const handleTouchEnd = () => {
    const st = dragRef.current;
    const el = contentRef.current;
    dragRef.current = null;

    if (!st || !el || isRemoving || st.lock !== "horizontal") return;

    const dt = Math.max(1, Date.now() - st.startTime);
    const velocityX = st.lastDx / dt; // px/ms (âm là vuốt từ phải sang trái)
    const rawTarget = st.baseOffset + st.lastDx;

    // Vuốt dứt khoát hoặc kéo sâu từ phải sang trái kiểu Gmail / Android One -> Xóa luôn
    if (
      rawTarget <= FULL_SWIPE_DELETE_DX ||
      (!isOpen && st.lastDx < -68 && velocityX < -0.65)
    ) {
      triggerSmoothDelete();
      return;
    }

    el.style.transition = "transform 260ms cubic-bezier(0.2, 0, 0, 1)";

    const shouldOpen = isOpen
      ? !(st.lastDx > 24 || velocityX > 0.3)
      : st.visualOffset <= ARM_THRESHOLD_DX ||
        (st.lastDx < -22 && velocityX < -0.35);

    if (shouldOpen) {
      el.style.transform = `translate3d(-${SWIPE_ACTION_WIDTH}px, 0, 0)`;
      if (actionBgRef.current) actionBgRef.current.style.opacity = "1";
      syncTrashVisual({ armed: true, scale: 1.05, lidDeg: 13, shiftX: 0 });
      onOpenChange(item.id);
    } else {
      el.style.transform = "translate3d(0, 0, 0)";
      syncTrashVisual({ armed: false, scale: 0.65, lidDeg: 0, shiftX: 0 });
      if (actionBgRef.current) actionBgRef.current.style.opacity = "0";
      if (isOpen) onOpenChange(null);
    }
  };

  const lineTotal = item.price * item.quantity;

  return (
    <div
      data-no-swipe
      className={cn(
        "grid transition-[grid-template-rows,opacity] duration-200 ease-[cubic-bezier(0.4,0,0.2,1)]",
        isCollapsing
          ? "grid-rows-[0fr] opacity-0 !border-t-0"
          : "grid-rows-[1fr] opacity-100"
      )}
    >
      <div className="min-h-0 relative overflow-hidden select-none sm:select-auto">
        {/* Khay vuốt kiểu Google Android One: nền xám trung tính chuyển ripple tròn đỏ + nắp thùng rác bật mở */}
        <div
          ref={actionBgRef}
          style={{ opacity: isOpen ? 1 : 0 }}
          className="sm:hidden absolute inset-0 bg-stone-200/90 dark:bg-stone-800/90 flex items-center justify-end overflow-hidden transition-opacity duration-150"
        >
          <button
            type="button"
            tabIndex={isOpen ? 0 : -1}
            onClick={triggerSmoothDelete}
            style={{ width: `${SWIPE_ACTION_WIDTH}px` }}
            className="min-h-0 relative h-full flex items-center justify-center shrink-0"
            aria-label={`Xóa ${item.name}`}
          >
            {/* Vòng tròn đỏ Material Ripple bung ra từ đúng tâm icon thùng rác */}
            <span
              ref={rippleRef}
              aria-hidden="true"
              style={{ transform: isOpen ? "scale(13)" : "scale(0)" }}
              className="pointer-events-none absolute size-10 rounded-full bg-destructive transition-transform duration-300 ease-[cubic-bezier(0.2,0,0,1)] will-change-transform"
            />

            {/* Icon Thùng rác 2 phần (Nắp rời bật mở + Thân thùng) chuẩn Material Google */}
            <span
              ref={iconWrapRef}
              className="relative z-10 flex items-center justify-center text-stone-600 dark:text-stone-300 transition-[transform,color] duration-180 ease-[cubic-bezier(0.2,0,0,1)] will-change-transform"
            >
              <svg
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                className="size-[22px] overflow-visible"
                aria-hidden="true"
              >
                {/* Nắp thùng rác có bản lề nghiêng mở khi kéo tới ngưỡng xóa */}
                <g
                  ref={lidRef}
                  style={{ transformOrigin: "19px 6px" }}
                  className="transition-transform duration-200 ease-[cubic-bezier(0.2,0,0,1)]"
                >
                  <path d="M4 6h16" />
                  <path d="M9 6V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2" />
                </g>
                {/* Thân thùng rác */}
                <path d="M18 8.5l-.7 10.6a2 2 0 0 1-2 1.9H8.7a2 2 0 0 1-2-1.9L6 8.5" />
                <line x1="10" y1="11.5" x2="10" y2="17" />
                <line x1="14" y1="11.5" x2="14" y2="17" />
              </svg>
            </span>
          </button>
        </div>

        {/* Bề mặt Card trượt mượt 120fps trên Mobile */}
        <div
          ref={contentRef}
          onTouchStart={handleTouchStart}
          onTouchMove={handleTouchMove}
          onTouchEnd={handleTouchEnd}
          onTouchCancel={handleTouchEnd}
          onClickCapture={(e) => {
            if (isOpen) {
              e.preventDefault();
              e.stopPropagation();
              onOpenChange(null);
            }
          }}
          className="relative z-10 bg-card p-3 sm:p-4 flex items-center gap-3 sm:gap-4 sm:hover:bg-secondary/25 transition-colors will-change-transform"
        >
        {/* Ảnh món (khung vuông gọn khít chiều cao nội dung) */}
        <div className="relative size-[72px] sm:size-20 rounded-sm overflow-hidden bg-muted/30 shrink-0 border border-border/70 after:absolute after:inset-1 after:rounded-[1px] after:border after:border-white/30 after:pointer-events-none after:content-['']">
          <SafeImage
            src={item.imageUrl || "/images/placeholder-dish.svg"}
            alt={item.name}
            fill
            sizes="(max-width: 640px) 72px, 80px"
            className="object-cover"
            fallbackSrc="/images/placeholder-dish.svg"
            fallbackText={item.name}
          />
        </div>

        {/* Thông tin món + Hàng đáy Mobile (Giá bên trái — Bộ đếm [- số +] bên phải, không có icon thùng rác) */}
        <div className="flex-1 min-w-0 flex flex-col justify-between min-h-[72px] sm:min-h-0 sm:gap-1">
          <h3 className="font-serif font-semibold text-[14.5px] sm:text-[17px] text-foreground line-clamp-2 leading-[1.3]">
            {item.name}
          </h3>

          {/* Đơn giá phụ trên Desktop */}
          <p className="hidden sm:block text-xs text-muted-foreground">
            {formatPrice(item.price)} / phần
          </p>

          {/* Hàng đáy Mobile: Giá & Bộ đếm [- 1 +] sạch đẹp */}
          <div className="mt-1.5 flex items-end justify-between gap-2 sm:hidden">
            <div className="min-w-0">
              <span className="price text-[15px] text-primary block leading-none">
                {formatPrice(lineTotal)}
              </span>
              {item.quantity > 1 && (
                <span className="block mt-0.5 text-[11px] text-muted-foreground truncate">
                  {formatPrice(item.price)}/phần
                </span>
              )}
            </div>

            <div className="inline-flex items-center h-8 rounded-sm border border-border bg-background/80 divide-x divide-border/80 shrink-0">
              <button
                type="button"
                disabled={item.quantity <= 1}
                onClick={() => onUpdateQuantity(item.id, item.quantity - 1)}
                className="min-h-0 w-8 h-full flex items-center justify-center text-muted-foreground hover:text-primary active:bg-primary/10 disabled:opacity-30 disabled:pointer-events-none transition-colors"
                aria-label="Giảm số lượng"
              >
                <Minus className="size-3.5" />
              </button>
              <span className="w-8 h-full flex items-center justify-center text-[13px] font-serif font-semibold text-foreground select-none tabular-nums">
                {item.quantity}
              </span>
              <button
                type="button"
                onClick={() => onUpdateQuantity(item.id, item.quantity + 1)}
                className="min-h-0 w-8 h-full flex items-center justify-center text-muted-foreground hover:text-primary active:bg-primary/10 transition-colors"
                aria-label="Tăng số lượng"
              >
                <Plus className="size-3.5" />
              </button>
            </div>
          </div>
        </div>

        {/* Bộ chọn số lượng & Giá thành tiền (Desktop giữ nguyên) */}
        <div className="hidden sm:flex items-center gap-4 shrink-0">
          <div className="inline-flex items-center h-9 rounded-sm border border-border bg-background/80 divide-x divide-border/80">
            <button
              type="button"
              onClick={() => {
                if (item.quantity === 1) {
                  onRemove(item.id, item.name);
                } else {
                  onUpdateQuantity(item.id, item.quantity - 1);
                }
              }}
              className="min-h-0 w-9 h-full flex items-center justify-center text-muted-foreground hover:text-primary hover:bg-primary/5 transition-colors"
              aria-label={item.quantity === 1 ? "Xóa món" : "Giảm số lượng"}
            >
              {item.quantity === 1 ? (
                <Trash2 className="size-3.5 text-destructive/80" />
              ) : (
                <Minus className="size-3.5" />
              )}
            </button>
            <span className="w-9 h-full flex items-center justify-center text-sm font-serif font-semibold text-foreground tabular-nums select-none">
              {item.quantity}
            </span>
            <button
              type="button"
              onClick={() => onUpdateQuantity(item.id, item.quantity + 1)}
              className="min-h-0 w-9 h-full flex items-center justify-center text-muted-foreground hover:text-primary hover:bg-primary/5 transition-colors"
              aria-label="Tăng số lượng"
            >
              <Plus className="size-3.5" />
            </button>
          </div>

          <span className="price text-base lg:text-lg text-primary min-w-24 text-right">
            {formatPrice(lineTotal)}
          </span>

          <button
            type="button"
            onClick={() => onRemove(item.id, item.name)}
            className="min-h-0 size-8 flex items-center justify-center rounded-sm text-muted-foreground/60 hover:text-destructive hover:bg-destructive/10 transition-colors"
            title="Xóa món"
            aria-label={`Xóa ${item.name}`}
          >
            <Trash2 className="size-4" />
          </button>
        </div>
      </div>
      </div>
    </div>
  );
}

export function CartView() {
  const isMounted = React.useSyncExternalStore(
    () => () => {},
    () => true,
    () => false
  );
  const { customerOrderingEnabled, contactPhone, contactPhoneTel } =
    useStoreConfig();
  const { items, updateQuantity, removeItem, clearCart, totalPrice } =
    useCartStore();
  const [swipedItemId, setSwipedItemId] = React.useState<string | null>(null);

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
                  <div className="sm:hidden flex items-end justify-between px-0.5">
                    <span className="font-serif text-lg font-semibold text-foreground leading-tight">
                      Món đã chọn
                    </span>
                    <span className="text-xs text-muted-foreground pb-0.5">
                      {totalPortions} phần
                    </span>
                  </div>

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
