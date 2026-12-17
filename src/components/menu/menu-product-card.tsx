"use client";

import * as React from "react";
import Link from "next/link";
import { Minus, Phone, Plus, UtensilsCrossed } from "lucide-react";
import { toast } from "sonner";
import { SafeImage } from "@/components/ui/safe-image";
import { Badge } from "@/components/ui/badge";
import { formatPrice, parsePrice, type Product } from "@/lib/api";
import { useCartStore } from "@/lib/cart-store";

export interface MenuProductCardProps {
  product: Product;
  priority: boolean;
  showCategoryTag: boolean;
  isMounted: boolean;
  customerOrderingEnabled: boolean;
  contactPhone: string;
  contactPhoneTel: string;
  onBeforeNavigateDetail?: () => void;
}

export const MenuProductCard = React.memo(function MenuProductCard({
  product,
  priority,
  showCategoryTag,
  isMounted,
  customerOrderingEnabled,
  contactPhone,
  contactPhoneTel,
  onBeforeNavigateDetail,
}: MenuProductCardProps) {
  const rawQty = useCartStore(
    (state) =>
      state.items.find((item) => item.id === product.id)?.quantity ?? 0
  );
  const addItem = useCartStore((state) => state.addItem);
  const updateQuantity = useCartStore((state) => state.updateQuantity);

  const inCartQty = isMounted ? rawQty : 0;
  const hasImage = Boolean(product.imageUrl);

  const handleAddToCart = () => {
    const priceNum = parsePrice(product.sellingPrice);

    addItem({
      id: product.id,
      name: product.name,
      price: priceNum,
      imageUrl: product.imageUrl || undefined,
    });

    toast.success(`Đã thêm "${product.name}" vào giỏ hàng`, {
      description: `${formatPrice(product.sellingPrice)} • Giao tận nơi TP.HCM`,
    });
  };

  return (
    <div className="group img-zoom relative flex flex-col justify-end aspect-[3/4] sm:aspect-[4/5] overflow-hidden rounded-md bg-[#161310] shadow-md shadow-black/15 transition-all duration-500 ease-out hover:-translate-y-0.5 hover:shadow-xl hover:shadow-black/25">
      {/* Full-bleed Photo / Fallback */}
      <Link
        href={`/menu/${product.slug || product.id}`}
        onClick={onBeforeNavigateDetail}
        aria-label={`Xem chi tiết ${product.name}`}
        className="absolute inset-0 z-0 focus:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-primary"
      >
        {hasImage ? (
          <SafeImage
            src={product.imageUrl!}
            alt={product.name}
            fill
            priority={priority}
            sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 24vw"
            className="object-cover object-center transition-transform duration-700 ease-out group-hover:scale-105"
            fallbackSrc="/images/placeholder-dish.svg"
            fallbackText={product.name}
          />
        ) : (
          <div className="flex size-full flex-col items-center justify-center bg-gradient-to-br from-[#2b241e] via-[#1c1714] to-[#120f0d] pb-16">
            <div className="flex size-11 sm:size-13 items-center justify-center rounded-[4px] border border-amber-200/20 bg-white/5 text-amber-200/75 transition-transform duration-300 group-hover:scale-105">
              <UtensilsCrossed className="size-5 stroke-[1.5]" />
            </div>
          </div>
        )}
      </Link>

      {/* Smooth dark lacquer bottom scrim */}
      <div className="pointer-events-none absolute inset-x-0 bottom-0 h-[64%] z-1 bg-gradient-to-t from-[#100d0b]/96 via-[#100d0b]/68 to-transparent" />

      {/* Thin Japanese frame border inset cleanly around the whole card */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-1.5 min-[360px]:inset-2 sm:inset-2.5 z-10 rounded-[3px] border border-amber-100/30 transition-colors duration-500 group-hover:border-amber-200/55"
      />

      {/* Category tag (top-left inside frame, when filtering) */}
      {product.category?.name && showCategoryTag && (
        <div className="pointer-events-none absolute left-3 top-3 min-[360px]:left-3.5 min-[360px]:top-3.5 sm:left-4.5 sm:top-4.5 z-20">
          <Badge
            variant="secondary"
            className="rounded-[2px] border border-amber-100/25 bg-black/60 px-2 py-0.5 text-[10px] font-medium tracking-[0.06em] text-amber-100/90"
          >
            {product.category.name}
          </Badge>
        </div>
      )}

      {/* Bottom Caption cleanly padded inside the inner frame */}
      <div className="relative z-20 px-2.5 pb-2.5 pt-5 min-[360px]:px-3 min-[360px]:pb-3 min-[390px]:px-3.5 min-[390px]:pb-3.5 sm:px-5 sm:pb-5 space-y-1.5 sm:space-y-2 pointer-events-none">
        <Link
          href={`/menu/${product.slug || product.id}`}
          onClick={onBeforeNavigateDetail}
          className="pointer-events-auto block focus:outline-none"
        >
          <h3 className="font-serif text-[14px] min-[360px]:text-[14.5px] min-[390px]:text-[15.5px] sm:text-[18px] font-semibold leading-[1.3] text-stone-50 line-clamp-2 drop-shadow-[0_1px_2px_rgba(0,0,0,0.75)] transition-colors group-hover:text-amber-100">
            {product.name}
          </h3>
        </Link>

        <div className="flex items-center justify-between gap-1 min-[360px]:gap-1.5 sm:gap-2 pointer-events-auto min-w-0">
          <span className="min-w-0 truncate font-serif text-[13px] min-[360px]:text-[14px] min-[390px]:text-[15.5px] sm:text-[17px] font-semibold tracking-[0.01em] text-[#f5ce69] tabular-nums">
            {formatPrice(product.sellingPrice)}
          </span>

          {customerOrderingEnabled ? (
            inCartQty > 0 ? (
              <div className="inline-flex h-6.5 min-[360px]:h-7 min-[390px]:h-7.5 sm:h-8.5 items-center rounded-[4px] border border-amber-100/70 bg-primary px-0.5 shadow-[0_4px_12px_rgba(0,0,0,0.4)] shrink-0">
                <button
                  type="button"
                  onClick={() => updateQuantity(product.id, inCartQty - 1)}
                  className="w-5 h-5.5 min-[360px]:w-5.5 min-[360px]:h-6 min-[390px]:size-6 sm:size-7 min-h-0 rounded-[2px] flex items-center justify-center text-primary-foreground/95 hover:bg-black/15 active:scale-90 transition-all cursor-pointer"
                  aria-label={`Giảm số lượng ${product.name}`}
                >
                  <Minus className="size-2.75 min-[360px]:size-3 stroke-[2.3]" />
                </button>
                <span className="min-w-3.5 min-[360px]:min-w-4 sm:min-w-5 text-center text-[11px] min-[360px]:text-[11.5px] sm:text-xs font-bold font-sans text-primary-foreground px-0.5 tabular-nums select-none">
                  {inCartQty}
                </span>
                <button
                  type="button"
                  onClick={handleAddToCart}
                  className="w-5 h-5.5 min-[360px]:w-5.5 min-[360px]:h-6 min-[390px]:size-6 sm:size-7 min-h-0 rounded-[2px] flex items-center justify-center text-primary-foreground hover:bg-black/15 active:scale-90 transition-all cursor-pointer"
                  aria-label={`Thêm ${product.name}`}
                >
                  <Plus className="size-2.75 min-[360px]:size-3 stroke-[2.3]" />
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={handleAddToCart}
                className="flex size-7 min-[360px]:size-7.5 min-[390px]:size-8 sm:size-9 min-h-0 items-center justify-center rounded-[4px] border border-amber-100/75 bg-primary/95 text-primary-foreground shadow-[0_4px_12px_rgba(0,0,0,0.4)] transition-all hover:bg-primary hover:scale-[1.03] active:scale-90 cursor-pointer shrink-0"
                aria-label={`Thêm ${product.name} vào giỏ hàng`}
                title={`Thêm ${product.name}`}
              >
                <Plus className="size-3.5 min-[390px]:size-4 stroke-[2.1]" />
              </button>
            )
          ) : (
            <a
              href={`tel:${contactPhoneTel}`}
              title={`Gọi đặt ${product.name}: ${contactPhone}`}
              aria-label={`Gọi đặt ${product.name}`}
              className="flex size-7 min-[360px]:size-7.5 min-[390px]:size-8 sm:size-9 min-h-0 items-center justify-center rounded-[4px] border border-amber-100/75 bg-primary/95 text-primary-foreground shadow-[0_4px_12px_rgba(0,0,0,0.4)] transition-all hover:bg-primary hover:scale-[1.03] active:scale-90 shrink-0"
            >
              <Phone className="size-3.5 stroke-[2]" />
            </a>
          )}
        </div>
      </div>
    </div>
  );
});
