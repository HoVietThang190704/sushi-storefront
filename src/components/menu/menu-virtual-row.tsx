"use client";

import * as React from "react";
import { MenuProductCard } from "@/components/menu/menu-product-card";
import type { MenuVirtualRow } from "@/components/menu/menu-virtual-rows";
import { cn } from "@/lib/utils";

export interface MenuRowRenderOptions {
  gridClass: string;
  shouldGroupByCategory: boolean;
  isMounted: boolean;
  customerOrderingEnabled: boolean;
  contactPhone: string;
  contactPhoneTel: string;
  onBeforeNavigateDetail: () => void;
}

/** Một hàng của lưới ảo: tiêu đề danh mục hoặc 1 dòng thẻ món. */
export const MenuVirtualRowView = React.memo(function MenuVirtualRowView({
  row,
  options,
}: {
  row: MenuVirtualRow;
  options: MenuRowRenderOptions;
}) {
  if (row.type === "header") {
    return (
      <div
        className={cn(
          "pb-4 sm:pb-5 flex items-baseline gap-3",
          !row.isFirstGroup && "pt-6 sm:pt-8"
        )}
      >
        {/* Tên dài -> xuống dòng (không cắt chữ, không đẩy số món ra ngoài màn hình) */}
        <h2 className="font-serif text-xl sm:text-3xl font-medium tracking-[0.01em] leading-snug text-foreground min-w-0 text-balance">
          {row.name}
        </h2>
        <span className="dot-leader" aria-hidden="true" />
        <span className="text-xs text-muted-foreground shrink-0">
          {row.count} món
        </span>
      </div>
    );
  }

  return (
    <div className={cn(options.gridClass, !row.isLastRow && "pb-2.5 sm:pb-4")}>
      {row.items.map((product, idx) => (
        <MenuProductCard
          key={product.id}
          product={product}
          priority={row.isFirstProductRow && idx === 0}
          showCategoryTag={!options.shouldGroupByCategory}
          isMounted={options.isMounted}
          customerOrderingEnabled={options.customerOrderingEnabled}
          contactPhone={options.contactPhone}
          contactPhoneTel={options.contactPhoneTel}
          onBeforeNavigateDetail={options.onBeforeNavigateDetail}
        />
      ))}
    </div>
  );
});
