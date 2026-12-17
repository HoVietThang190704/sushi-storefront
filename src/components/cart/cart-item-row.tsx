"use client";

import * as React from "react";
import { Minus, Plus, Trash2 } from "lucide-react";
import type { CartItem } from "@/lib/cart-store";
import { formatPrice } from "@/lib/api";
import { SafeImage } from "@/components/ui/safe-image";
import { cn } from "@/lib/utils";

const SWIPE_ACTION_WIDTH = 80;
const ARM_THRESHOLD_DX = -56;
const FULL_SWIPE_DELETE_DX = -136;

export interface CartItemRowProps {
  item: CartItem;
  isOpen: boolean;
  onOpenChange: (id: string | null) => void;
  onUpdateQuantity: (id: string, quantity: number) => void;
  onRemove: (id: string, name: string) => void;
}

export function CartItemRow({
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
    const velocityX = st.lastDx / dt;
    const rawTarget = st.baseOffset + st.lastDx;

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
            <span
              ref={rippleRef}
              aria-hidden="true"
              style={{ transform: isOpen ? "scale(13)" : "scale(0)" }}
              className="pointer-events-none absolute size-10 rounded-full bg-destructive transition-transform duration-300 ease-[cubic-bezier(0.2,0,0,1)] will-change-transform"
            />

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
                <g
                  ref={lidRef}
                  style={{ transformOrigin: "19px 6px" }}
                  className="transition-transform duration-200 ease-[cubic-bezier(0.2,0,0,1)]"
                >
                  <path d="M4 6h16" />
                  <path d="M9 6V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2" />
                </g>
                <path d="M18 8.5l-.7 10.6a2 2 0 0 1-2 1.9H8.7a2 2 0 0 1-2-1.9L6 8.5" />
                <line x1="10" y1="11.5" x2="10" y2="17" />
                <line x1="14" y1="11.5" x2="14" y2="17" />
              </svg>
            </span>
          </button>
        </div>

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

          <div className="flex-1 min-w-0 flex flex-col justify-between min-h-[72px] sm:min-h-0 sm:gap-1">
            <h3 className="font-serif font-semibold text-[14.5px] sm:text-[17px] text-foreground line-clamp-2 leading-[1.3]">
              {item.name}
            </h3>

            <p className="hidden sm:block text-xs text-muted-foreground">
              {formatPrice(item.price)} / phần
            </p>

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
