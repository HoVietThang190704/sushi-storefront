"use client";

import * as React from "react";
import { useSearchParams, useRouter } from "next/navigation";
import { Phone, RotateCw } from "lucide-react";
import type { Product } from "@/lib/api";
import { useCategories, useProducts } from "@/hooks/use-queries";
import { useHydrated } from "@/hooks/use-hydrated";
import { useMenuScrollRestore } from "@/hooks/use-menu-scroll-restore";
import { useStoreConfig } from "@/hooks/use-store-config";
import { useCartStore } from "@/lib/cart-store";
import {
  clearMenuScrollRestore,
  peekPendingMenuRestore,
} from "@/lib/menu-scroll-memory";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { SushiEmptyState } from "@/components/ui/sushi-empty-state";
import { MenuCategoryBar } from "@/components/menu/menu-category-bar";
import { MenuProductCard } from "@/components/menu/menu-product-card";
import { MenuCartSidebar } from "@/components/menu/menu-cart-sidebar";
import { MenuMobileCartBar } from "@/components/menu/menu-mobile-cart-bar";
import { cn } from "@/lib/utils";

const ITEMS_PER_PAGE = 12;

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
  const [currentPage, setCurrentPage] = React.useState(() => {
    const pending = peekPendingMenuRestore(
      urlCategoryParam,
      urlSearchParam || ""
    );
    return pending ? Math.max(1, pending.currentPage) : 1;
  });

  const rootRef = React.useRef<HTMLDivElement | null>(null);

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

  const pendingSnap = isMounted
    ? peekPendingMenuRestore(activeCategoryParam ?? null, searchQuery)
    : null;
  const effectivePage = pendingSnap
    ? Math.max(currentPage, pendingSnap.currentPage)
    : currentPage;

  const itemsPerPage = customerOrderingEnabled ? ITEMS_PER_PAGE : 16;
  const totalItems = filteredProducts.length;
  const totalPages = Math.max(1, Math.ceil(totalItems / itemsPerPage));
  const safeCurrentPage = Math.min(Math.max(1, effectivePage), totalPages);

  const visibleProducts = React.useMemo(() => {
    return filteredProducts.slice(0, safeCurrentPage * itemsPerPage);
  }, [filteredProducts, safeCurrentPage, itemsPerPage]);

  const shouldGroupByCategory =
    selectedCategoryId === null &&
    searchQuery.trim() === "" &&
    categories.length > 0;

  const groupedSections = React.useMemo(() => {
    if (!shouldGroupByCategory) return [];
    const groups: { id: string; name: string; items: Product[] }[] = [];
    const map = new Map<string, { id: string; name: string; items: Product[] }>();

    for (const prod of visibleProducts) {
      const gid = prod.categoryId || "other";
      const gname = prod.category?.name || "Món đặc sắc khác";
      let group = map.get(gid);
      if (!group) {
        group = { id: gid, name: gname, items: [] };
        map.set(gid, group);
        groups.push(group);
      }
      group.items.push(prod);
    }
    return groups;
  }, [shouldGroupByCategory, visibleProducts]);

  const handleCategorySelect = (catId: string | null) => {
    clearMenuScrollRestore();
    setInternalCategoryId(catId);
    setCurrentPage(1);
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
    setCurrentPage(1);
    router.replace("/menu", { scroll: false });
  };

  const { handleBeforeNavigateDetail } = useMenuScrollRestore({
    rootRef,
    isMounted,
    isLoading,
    visibleCount: visibleProducts.length,
    activeCategoryParam: activeCategoryParam ?? null,
    searchQuery,
    safeCurrentPage,
  });

  const gridClass = customerOrderingEnabled
    ? "-mx-2 sm:mx-0 grid grid-cols-2 md:grid-cols-3 lg:grid-cols-3 gap-2.5 sm:gap-4"
    : "-mx-2 sm:mx-0 grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-2.5 sm:gap-4";

  const hasMobileCartBar =
    isMounted && customerOrderingEnabled && hasCartItems;

  return (
    <div
      ref={rootRef}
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
                {shouldGroupByCategory && groupedSections.length > 0 ? (
                  <div className="space-y-10 sm:space-y-12">
                    {groupedSections.map((group, groupIdx) => (
                      <section key={group.id} aria-label={group.name}>
                        <div className="mb-4 sm:mb-5 flex items-baseline gap-3">
                          <span className="font-serif italic text-base sm:text-lg text-primary/75 tabular-nums">
                            {String(groupIdx + 1).padStart(2, "0")}
                          </span>
                          <h2 className="font-serif text-2xl sm:text-3xl font-medium tracking-[0.01em] text-foreground shrink-0">
                            {group.name}
                          </h2>
                          <span className="dot-leader" aria-hidden="true" />
                          <span className="text-xs text-muted-foreground shrink-0">
                            {group.items.length} món
                          </span>
                        </div>
                        <div className={gridClass}>
                          {group.items.map((product, idx) => (
                            <MenuProductCard
                              key={product.id}
                              product={product}
                              priority={groupIdx === 0 && idx === 0}
                              showCategoryTag={!shouldGroupByCategory}
                              isMounted={isMounted}
                              customerOrderingEnabled={customerOrderingEnabled}
                              contactPhone={contactPhone}
                              contactPhoneTel={contactPhoneTel}
                              onBeforeNavigateDetail={handleBeforeNavigateDetail}
                            />
                          ))}
                        </div>
                      </section>
                    ))}
                  </div>
                ) : (
                  <div className={gridClass}>
                    {visibleProducts.map((product, index) => (
                      <MenuProductCard
                        key={product.id}
                        product={product}
                        priority={index === 0}
                        showCategoryTag={!shouldGroupByCategory}
                        isMounted={isMounted}
                        customerOrderingEnabled={customerOrderingEnabled}
                        contactPhone={contactPhone}
                        contactPhoneTel={contactPhoneTel}
                        onBeforeNavigateDetail={handleBeforeNavigateDetail}
                      />
                    ))}
                  </div>
                )}

                {safeCurrentPage < totalPages && (
                  <div className="mt-10 sm:mt-14 flex flex-col items-center gap-3">
                    <span className="jp-label text-sm">もっと見る</span>
                    <p className="text-sm text-muted-foreground">
                      Đang hiển thị{" "}
                      <strong className="text-foreground">
                        {visibleProducts.length}
                      </strong>{" "}
                      / {totalItems} món
                    </p>
                    <Button
                      variant="outline"
                      size="lg"
                      className="min-w-52 h-11 rounded-sm font-medium tracking-[0.03em]"
                      onClick={() => setCurrentPage(safeCurrentPage + 1)}
                    >
                      Xem thêm món
                    </Button>
                  </div>
                )}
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
