"use client";

import * as React from "react";
import { useSearchParams, useRouter } from "next/navigation";
import { Phone, RotateCw } from "lucide-react";
import { useCategories, useProducts } from "@/hooks/use-queries";
import { useHydrated } from "@/hooks/use-hydrated";
import { useMenuScrollRestore } from "@/hooks/use-menu-scroll-restore";
import { useStoreConfig } from "@/hooks/use-store-config";
import { useCartStore } from "@/lib/cart-store";
import { clearMenuScrollRestore } from "@/lib/menu-scroll-memory";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { SushiEmptyState } from "@/components/ui/sushi-empty-state";
import { MenuCategoryBar } from "@/components/menu/menu-category-bar";
import { MenuCartSidebar } from "@/components/menu/menu-cart-sidebar";
import { MenuMobileCartBar } from "@/components/menu/menu-mobile-cart-bar";
import { getMenuGridClass } from "@/components/menu/menu-virtual-rows";
import { VirtualMenuGrid } from "@/components/menu/virtual-menu-grid";
import { cn } from "@/lib/utils";

export function MenuView() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const isMounted = useHydrated();

  const urlCategoryParam = searchParams.get("category");
  const urlSearchParam = searchParams.get("q");

  const {
    data: categories = [],
    isLoading: loadingCategories,
    error: catError,
    refetch: refetchCategories,
  } = useCategories();

  const {
    data: products = [],
    isLoading: loadingProducts,
    error: prodError,
    refetch: refetchProducts,
  } = useProducts();

  const isLoading = loadingCategories || loadingProducts;
  const error = catError || prodError ? "Không thể kết nối đến máy chủ" : null;

  const { customerOrderingEnabled, contactPhone, contactPhoneTel } =
    useStoreConfig();

  const [internalCategoryId, setInternalCategoryId] = React.useState<
    string | null | undefined
  >(undefined);
  const [internalSearchQuery, setInternalSearchQuery] = React.useState<
    string | null
  >(null);

  const rootRef = React.useRef<HTMLDivElement | null>(null);
  const [rootEl, setRootEl] = React.useState<HTMLDivElement | null>(null);
  const handleRootRef = React.useCallback((node: HTMLDivElement | null) => {
    rootRef.current = node;
    setRootEl(node);
  }, []);

  const scroller: HTMLElement | null | undefined =
    isMounted && rootEl
      ? (rootEl.closest<HTMLElement>("[data-pager-scroll]") ?? null)
      : undefined;

  const selectedCategoryId = React.useMemo(() => {
    if (internalCategoryId !== undefined) {
      return internalCategoryId;
    }
    if (!urlCategoryParam || categories.length === 0) {
      return null;
    }
    const target = urlCategoryParam.toLowerCase();
    const matched = categories.find((c) => {
      const cname = c.name.toLowerCase();
      return (
        cname === target ||
        cname.includes(target) ||
        target.includes(cname) ||
        c.id === urlCategoryParam
      );
    });
    return matched ? matched.id : null;
  }, [internalCategoryId, urlCategoryParam, categories]);

  const searchQuery =
    internalSearchQuery !== null ? internalSearchQuery : urlSearchParam || "";

  const hasCartItems = useCartStore((state) => state.items.length > 0);

  const categoryOrderMap = React.useMemo(() => {
    const map = new Map<string, number>();
    categories.forEach((cat, idx) => {
      map.set(cat.id, cat.sortOrder ?? idx);
    });
    return map;
  }, [categories]);

  const handleRetry = () => {
    refetchCategories();
    refetchProducts();
  };

  const filteredProducts = React.useMemo(() => {
    const filtered = products.filter((p) => {
      if (selectedCategoryId && p.categoryId !== selectedCategoryId) {
        return false;
      }
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase().trim();
        const matchName = p.name.toLowerCase().includes(q);
        const matchSku = p.sku.toLowerCase().includes(q);
        const matchCat = p.category?.name.toLowerCase().includes(q);
        return matchName || matchSku || matchCat;
      }
      return true;
    });

    if (!selectedCategoryId && categoryOrderMap.size > 0) {
      return [...filtered].sort((a, b) => {
        const orderA = a.categoryId
          ? (categoryOrderMap.get(a.categoryId) ?? 9999)
          : 9999;
        const orderB = b.categoryId
          ? (categoryOrderMap.get(b.categoryId) ?? 9999)
          : 9999;
        return orderA - orderB;
      });
    }

    return filtered;
  }, [products, selectedCategoryId, searchQuery, categoryOrderMap]);

  const activeCategoryParam =
    internalCategoryId !== undefined ? internalCategoryId : urlCategoryParam;

  const shouldGroupByCategory =
    selectedCategoryId === null &&
    searchQuery.trim() === "" &&
    categories.length > 0;

  const handleCategorySelect = (catId: string | null) => {
    clearMenuScrollRestore();
    setInternalCategoryId(catId);
    const params = new URLSearchParams(window.location.search);
    if (catId) {
      params.set("category", catId);
    } else {
      params.delete("category");
    }
    const newQuery = params.toString();
    router.replace(`/menu${newQuery ? `?${newQuery}` : ""}`, { scroll: false });
  };

  const handleClearFilters = () => {
    clearMenuScrollRestore();
    setInternalCategoryId(null);
    setInternalSearchQuery("");
    router.replace("/menu", { scroll: false });
  };

  const { handleBeforeNavigateDetail } = useMenuScrollRestore({
    rootRef,
    isMounted,
    isReady: scroller !== undefined,
    isLoading,
    visibleCount: filteredProducts.length,
    activeCategoryParam: activeCategoryParam ?? null,
    searchQuery,
  });

  const gridClass = getMenuGridClass(customerOrderingEnabled);

  const hasMobileCartBar =
    isMounted && customerOrderingEnabled && hasCartItems;

  return (
    <div
      ref={handleRootRef}
      className={cn(
        "min-h-screen bg-background store-surface text-foreground md:pb-24 lg:pb-20",
        hasMobileCartBar
          ? "pb-[calc(var(--bottom-nav-h,58px)+5.25rem)]"
          : "pb-[calc(var(--bottom-nav-h,58px)+2rem)]"
      )}
    >
      {/* Minimalist Asymmetric Japanese Menu Header */}
      <header className="relative border-b border-border/60 bg-gradient-to-b from-muted/35 via-muted/10 to-transparent py-3.5 sm:py-6">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 flex items-end justify-between gap-4">
          <div className="min-w-0">
            <h1 className="font-serif text-3xl sm:text-5xl font-medium tracking-[0.01em] leading-[1.12] text-foreground">
              Thực đơn Hanbi
            </h1>
            <p className="mt-1 text-xs sm:text-sm text-muted-foreground max-w-lg leading-relaxed">
              {customerOrderingEnabled
                ? "Chất lượng từ sự tươi mới – Hương vị dành riêng cho bạn."
                : `Chất lượng từ sự tươi mới – Hương vị dành riêng cho bạn · Hotline ${contactPhone}`}
            </p>
          </div>

          <span
            aria-hidden="true"
            className="shrink-0 select-none border-l border-primary/35 pl-2.5 font-jp text-xs sm:text-sm tracking-[0.32em] text-primary/80"
            style={{ writingMode: "vertical-rl" }}
          >
            お品書き
          </span>
        </div>
      </header>

      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 pt-0 sm:pt-3">
        <div className="lg:grid lg:grid-cols-12 lg:gap-8 items-start">
          <div
            className={
              customerOrderingEnabled
                ? "lg:col-span-8 min-w-0"
                : "lg:col-span-12 min-w-0"
            }
          >
            <MenuCategoryBar
              categories={categories}
              products={products}
              isLoading={isLoading}
              selectedCategoryId={selectedCategoryId}
              searchQuery={searchQuery}
              filteredCount={filteredProducts.length}
              onSelectCategory={handleCategorySelect}
              onClearFilters={handleClearFilters}
            />

            {isLoading && (
              <div className={cn("mt-6 sm:mt-8", gridClass)}>
                {Array.from({ length: 9 }).map((_, i) => (
                  <Skeleton
                    key={i}
                    className="aspect-[3/4] sm:aspect-[4/5] w-full rounded-md bg-secondary/80"
                  />
                ))}
              </div>
            )}

            {!isLoading && error && (
              <div className="mt-10">
                <SushiEmptyState
                  variant="error"
                  kanji="停"
                  title={error}
                  description="Bếp trực tuyến tạm thời chưa nhận được danh sách món từ máy chủ. Quý khách vui lòng thử tải lại hoặc gọi hotline nhà hàng."
                  action={
                    <div className="flex flex-wrap items-center justify-center gap-2.5">
                      <Button
                        onClick={handleRetry}
                        variant="outline"
                        size="sm"
                        className="h-10 gap-2 px-4"
                      >
                        <RotateCw className="size-4" />
                        <span>Thử tải lại</span>
                      </Button>
                      <Button asChild size="sm" className="h-10 gap-2 px-4">
                        <a href={`tel:${contactPhoneTel}`}>
                          <Phone className="size-3.5" />
                          <span>Gọi {contactPhone}</span>
                        </a>
                      </Button>
                    </div>
                  }
                />
              </div>
            )}

            {!isLoading && !error && filteredProducts.length > 0 && (
              <div id="menu-product-grid" className="mt-6 sm:mt-8 scroll-mt-24">
                <VirtualMenuGrid
                  products={filteredProducts}
                  shouldGroupByCategory={shouldGroupByCategory}
                  isMounted={isMounted}
                  scroller={scroller}
                  customerOrderingEnabled={customerOrderingEnabled}
                  contactPhone={contactPhone}
                  contactPhoneTel={contactPhoneTel}
                  onBeforeNavigateDetail={handleBeforeNavigateDetail}
                />
              </div>
            )}

            {!isLoading && !error && filteredProducts.length === 0 && (
              <div className="mt-10">
                <SushiEmptyState
                  kanji="空"
                  title="Không tìm thấy món ăn phù hợp"
                  description={
                    searchQuery
                      ? `Chưa tìm thấy món nào cho "${searchQuery}". Quý khách có thể thử từ khóa khác hoặc xem lại toàn bộ thực đơn.`
                      : "Danh mục này hiện chưa có món ăn khả dụng."
                  }
                  action={
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={handleClearFilters}
                    >
                      Xem tất cả món
                    </Button>
                  }
                />
              </div>
            )}
          </div>

          {customerOrderingEnabled && <MenuCartSidebar />}
        </div>
      </div>

      {customerOrderingEnabled && <MenuMobileCartBar />}
    </div>
  );
}
