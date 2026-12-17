"use client";

import * as React from "react";
import { ChevronLeft, ChevronRight, SlidersHorizontal, X } from "lucide-react";
import type { Category, Product } from "@/lib/api";
import { useDraggableScroll } from "@/hooks/use-draggable-scroll";
import { cn } from "@/lib/utils";

export interface MenuCategoryBarProps {
  categories: Category[];
  products: Product[];
  isLoading: boolean;
  selectedCategoryId: string | null;
  searchQuery: string;
  filteredCount: number;
  onSelectCategory: (categoryId: string | null) => void;
  onClearFilters: () => void;
}

export function MenuCategoryBar({
  categories,
  products,
  isLoading,
  selectedCategoryId,
  searchQuery,
  filteredCount,
  onSelectCategory,
  onClearFilters,
}: MenuCategoryBarProps) {
  const {
    ref: categoryScrollRef,
    isDragging: isDraggingCategories,
    canScrollLeft: canScrollCategoriesLeft,
    canScrollRight: canScrollCategoriesRight,
    scrollBy: scrollCategoriesBy,
    onMouseDown: onCategoryMouseDown,
    onMouseMove: onCategoryMouseMove,
    onMouseUp: onCategoryMouseUp,
    onClickCapture: onCategoryClickCapture,
    checkScrollability: checkCategoryScrollability,
  } = useDraggableScroll<HTMLDivElement>({ enableWheel: true, wheelFactor: 1 });

  React.useEffect(() => {
    checkCategoryScrollability();
  }, [categories, products, checkCategoryScrollability]);

  const handleTabClick = (catId: string | null) => {
    onSelectCategory(catId);
    if (categoryScrollRef.current) {
      const activeBtn = categoryScrollRef.current.querySelector(
        `[data-category-id="${catId ?? "all"}"]`
      ) as HTMLElement | null;
      if (activeBtn) {
        activeBtn.scrollIntoView({
          behavior: "smooth",
          inline: "nearest",
          block: "nearest",
        });
      }
    }
  };

  return (
    <>
      <div className="sticky top-0 md:top-16 z-30 -mx-4 px-4 sm:mx-0 sm:px-0 bg-background/95 backdrop-blur-md border-b border-border/70">
        <div className="relative group">
          {canScrollCategoriesLeft && (
            <div className="hidden sm:flex absolute left-0 top-0 bottom-0 z-20 items-center bg-gradient-to-r from-background via-background/95 to-transparent pr-4 pointer-events-none">
              <button
                type="button"
                onClick={() => scrollCategoriesBy(-240)}
                className="size-7 min-h-0 flex items-center justify-center rounded-sm bg-card text-foreground hover:bg-primary hover:text-primary-foreground shadow-sm border border-border/70 transition-all cursor-pointer pointer-events-auto"
                aria-label="Cuộn sang trái"
              >
                <ChevronLeft className="size-4" />
              </button>
            </div>
          )}

          <div
            ref={categoryScrollRef}
            onMouseDown={onCategoryMouseDown}
            onMouseMove={onCategoryMouseMove}
            onMouseUp={onCategoryMouseUp}
            onClickCapture={onCategoryClickCapture}
            className={cn(
              "flex items-center gap-1 sm:gap-2 overflow-x-auto no-scrollbar select-none",
              canScrollCategoriesRight &&
                "max-sm:[mask-image:linear-gradient(to_right,#000_calc(100%-2.5rem),transparent)]",
              isDraggingCategories ? "cursor-grabbing" : "cursor-grab"
            )}
          >
            <button
              type="button"
              onClick={() => handleTabClick(null)}
              data-category-id="all"
              className={cn(
                "relative shrink-0 px-3.5 sm:px-5 py-3 text-sm sm:text-base transition-colors cursor-pointer pointer-events-auto whitespace-nowrap",
                selectedCategoryId === null
                  ? "text-primary font-bold after:absolute after:inset-x-2.5 after:bottom-0 after:h-[2.5px] after:rounded-full after:bg-primary after:content-['']"
                  : "text-foreground/80 hover:text-foreground font-semibold"
              )}
            >
              <span>Tất cả món</span>
              {!isLoading && (
                <sup className="ml-1 font-mono text-[11px] font-semibold opacity-80">
                  {products.length}
                </sup>
              )}
            </button>

            {categories.map((cat) => {
              const isSelected = selectedCategoryId === cat.id;
              const count = products.filter(
                (p) => p.categoryId === cat.id
              ).length;
              return (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => handleTabClick(cat.id)}
                  data-category-id={cat.id}
                  className={cn(
                    "relative shrink-0 px-3.5 sm:px-5 py-3 text-sm sm:text-base transition-colors cursor-pointer pointer-events-auto whitespace-nowrap",
                    isSelected
                      ? "text-primary font-bold after:absolute after:inset-x-2.5 after:bottom-0 after:h-[2.5px] after:rounded-full after:bg-primary after:content-['']"
                      : "text-foreground/80 hover:text-foreground font-semibold"
                  )}
                >
                  <span>{cat.name}</span>
                  {count > 0 && (
                    <sup className="ml-1 font-mono text-[11px] font-semibold opacity-80">
                      {count}
                    </sup>
                  )}
                </button>
              );
            })}
          </div>

          {canScrollCategoriesRight && (
            <div className="hidden sm:flex absolute right-0 top-0 bottom-0 z-20 items-center bg-gradient-to-l from-background via-background/95 to-transparent pl-4 pointer-events-none">
              <button
                type="button"
                onClick={() => scrollCategoriesBy(240)}
                className="size-7 min-h-0 flex items-center justify-center rounded-sm bg-card text-foreground hover:bg-primary hover:text-primary-foreground shadow-sm border border-border/70 transition-all cursor-pointer pointer-events-auto"
                aria-label="Cuộn sang phải"
              >
                <ChevronRight className="size-4" />
              </button>
            </div>
          )}
        </div>
      </div>

      {(selectedCategoryId !== null || searchQuery.trim() !== "") && (
        <div className="mt-4 flex flex-wrap items-center justify-between gap-2 text-xs text-muted-foreground bg-secondary/50 border border-border/60 px-3.5 py-2 rounded-sm">
          <div className="flex items-center gap-2">
            <SlidersHorizontal className="size-3.5 text-primary" />
            <span>
              Hiển thị <strong>{filteredCount}</strong> món phù hợp
              {searchQuery.trim() && ` cho "${searchQuery}"`}
            </span>
          </div>
          <button
            type="button"
            onClick={onClearFilters}
            className="text-primary hover:underline font-medium text-xs flex items-center gap-1 min-h-0 cursor-pointer"
          >
            <span>Xóa bộ lọc</span>
            <X className="size-3" />
          </button>
        </div>
      )}
    </>
  );
}
