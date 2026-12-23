"use client";

import * as React from "react";
import { createPortal } from "react-dom";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ArrowRight, Phone, ShoppingBag } from "lucide-react";
import { formatPrice } from "@/lib/api";
import { useCartStore } from "@/lib/cart-store";
import { useMobilePagerStore } from "@/lib/mobile-tabs";
import { useHydrated } from "@/hooks/use-hydrated";
import { useScrollDirection } from "@/hooks/use-scroll-direction";
import { useStoreConfig } from "@/hooks/use-store-config";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export function MenuMobileCartBar() {
  const isMounted = useHydrated();
  const routerPathname = usePathname();
  const instantPath = useMobilePagerStore((s) => s.instantPath);
  const pathname = instantPath ?? routerPathname;
  const { customerOrderingEnabled, contactPhone, contactPhoneTel } =
    useStoreConfig();
  const isNavVisible = useScrollDirection();

  const items = useCartStore((state) => state.items);
  const activeItems = React.useMemo(
    () => (isMounted ? items : []),
    [isMounted, items]
  );

  if (
    !isMounted ||
    typeof document === "undefined" ||
    pathname !== "/menu" ||
    !customerOrderingEnabled ||
    activeItems.length === 0
  ) {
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

  return createPortal(
    <div
      role="region"
      aria-label="Tóm tắt giỏ hàng"
      className={cn(
        "lg:hidden fixed inset-x-0 md:inset-x-6 bottom-[var(--bottom-nav-h,58px)] md:bottom-4 z-40 animate-in fade-in slide-in-from-bottom-3 duration-200",
        "transition-transform duration-300 ease-in-out will-change-transform",
        !isNavVisible && "translate-y-[var(--bottom-nav-h,58px)] md:translate-y-0"
      )}
    >
      <div
        className={cn(
          "mx-auto max-w-2xl rounded-none md:rounded-sm border-0 border-t-2 border-t-primary/70 md:border md:border-border/80 bg-card/95 backdrop-blur-md shadow-[0_-4px_16px_rgba(0,0,0,0.08)] md:shadow-[0_8px_28px_rgba(0,0,0,0.14)] dark:shadow-[0_8px_28px_rgba(0,0,0,0.5)] px-3.5 py-2.5 flex items-center justify-between gap-2.5 transition-[padding] duration-300",
          !isNavVisible && "pb-[max(0.625rem,env(safe-area-inset-bottom,0px))] md:pb-2.5"
        )}
      >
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
    </div>,
    document.body
  );
}
