"use client";

import * as React from "react";
import Link from "next/link";
import { useSearchParams, useRouter } from "next/navigation";
import { SafeImage } from "@/components/ui/safe-image";
import { Product, formatPrice, parsePrice } from "@/lib/api";
import { useCategories, useProducts } from "@/hooks/use-queries";
import { useCartStore } from "@/lib/cart-store";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { SushiEmptyState } from "@/components/ui/sushi-empty-state";
import { toast } from "sonner";
import {
  ChevronLeft,
  ChevronRight,
  Minus,
  Phone,
  Plus,
  RotateCw,
  SlidersHorizontal,
  UtensilsCrossed,
  X,
} from "lucide-react";
import { useStoreConfig } from "@/hooks/use-store-config";
import { useDraggableScroll } from "@/hooks/use-draggable-scroll";
import {
  MenuCartSidebar,
  MenuMobileCartBar,
} from "@/components/menu/menu-cart-sidebar";
import { cn } from "@/lib/utils";

const ITEMS_PER_PAGE = 12;
const emptySubscribe = () => () => {};

export function MenuView() {
  const searchParams = useSearchParams();
  const router = useRouter();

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
  const [currentPage, setCurrentPage] = React.useState(1);
  const isMounted = React.useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false
  );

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

  const cartItems = useCartStore((state) => state.items);
  const addItem = useCartStore((state) => state.addItem);
  const updateQuantity = useCartStore((state) => state.updateQuantity);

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

  const cartQuantityMap = React.useMemo(() => {
    const map = new Map<string, number>();
    if (!isMounted) return map;
    for (const item of cartItems) {
      map.set(item.id, item.quantity);
    }
    return map;
  }, [cartItems, isMounted]);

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

  const itemsPerPage = customerOrderingEnabled ? ITEMS_PER_PAGE : 16;
  const totalItems = filteredProducts.length;
  const totalPages = Math.max(1, Math.ceil(totalItems / itemsPerPage));
  const safeCurrentPage = Math.min(Math.max(1, currentPage), totalPages);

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

  const handleAddToCart = (product: Product) => {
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

  const handleCategorySelect = (catId: string | null) => {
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

  const handleClearFilters = () => {
    setInternalCategoryId(null);
    setInternalSearchQuery("");
    setCurrentPage(1);
    router.replace("/menu", { scroll: false });
  };

  const gridClass = customerOrderingEnabled
    ? "-mx-2 sm:mx-0 grid grid-cols-2 md:grid-cols-3 lg:grid-cols-3 gap-2.5 sm:gap-4"
    : "-mx-2 sm:mx-0 grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-2.5 sm:gap-4";

  const renderProductCard = (product: Product, index: number) => {
    const inCartQty = cartQuantityMap.get(product.id) || 0;
    const hasImage = Boolean(product.imageUrl);

    return (
      <div
        key={product.id}
        className="group img-zoom relative flex flex-col justify-end aspect-[3/4] sm:aspect-[4/5] overflow-hidden rounded-md bg-[#161310] shadow-md shadow-black/15 transition-all duration-500 ease-out hover:-translate-y-0.5 hover:shadow-xl hover:shadow-black/25"
      >
        {/* Full-bleed Photo / Fallback */}
        <Link
          href={`/menu/${product.slug || product.id}`}
          aria-label={`Xem chi tiết ${product.name}`}
          className="absolute inset-0 z-0 focus:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-primary"
        >
          {hasImage ? (
            <SafeImage
              src={product.imageUrl!}
              alt={product.name}
              fill
              priority={index === 0}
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
          className="pointer-events-none absolute inset-2 sm:inset-2.5 z-10 rounded-[3px] border border-amber-100/30 transition-colors duration-500 group-hover:border-amber-200/55"
        />

        {/* Category tag (top-left inside frame, when filtering) */}
        {product.category?.name && !shouldGroupByCategory && (
          <div className="pointer-events-none absolute left-4 top-4 sm:left-4.5 sm:top-4.5 z-20">
            <Badge
              variant="secondary"
              className="rounded-[2px] border border-amber-100/25 bg-black/60 px-2 py-0.5 text-[10px] font-medium tracking-[0.06em] text-amber-100/90"
            >
              {product.category.name}
            </Badge>
          </div>
        )}

        {/* Bottom Caption cleanly padded inside the inner frame: Full-width Title, then Price + Hanko + Button */}
        <div className="relative z-20 px-4 pb-4 pt-6 sm:px-5 sm:pb-5 space-y-2 pointer-events-none">
          <Link
            href={`/menu/${product.slug || product.id}`}
            className="pointer-events-auto block focus:outline-none"
          >
            <h3 className="font-serif text-[14.5px] sm:text-[17px] font-semibold leading-[1.32] text-stone-50 line-clamp-2 drop-shadow-[0_1px_2px_rgba(0,0,0,0.65)] transition-colors group-hover:text-amber-100">
              {product.name}
            </h3>
          </Link>

          <div className="flex items-center justify-between gap-2 pointer-events-auto">
            <span className="font-serif text-[14.5px] sm:text-[16px] font-medium tracking-[0.01em] text-[#f5ce69] tabular-nums whitespace-nowrap">
              {formatPrice(product.sellingPrice)}
            </span>

            {customerOrderingEnabled ? (
              inCartQty > 0 ? (
                <div className="inline-flex items-center rounded-[4px] border border-amber-100/70 bg-primary p-0.5 shadow-[0_4px_12px_rgba(0,0,0,0.4)] shrink-0">
                  <button
                    type="button"
                    onClick={() => updateQuantity(product.id, inCartQty - 1)}
                    className="size-6 sm:size-6.5 min-h-0 rounded-[2px] flex items-center justify-center text-primary-foreground/90 hover:bg-black/15 active:scale-90 transition-all cursor-pointer"
                    aria-label={`Giảm số lượng ${product.name}`}
                  >
                    <Minus className="size-3 stroke-[2.25]" />
                  </button>
                  <span className="min-w-4.5 text-center text-xs font-semibold font-sans text-primary-foreground px-0.5 tabular-nums">
                    {inCartQty}
                  </span>
                  <button
                    type="button"
                    onClick={() => handleAddToCart(product)}
                    className="size-6 sm:size-6.5 min-h-0 rounded-[2px] flex items-center justify-center text-primary-foreground hover:bg-black/15 active:scale-90 transition-all cursor-pointer"
                    aria-label={`Thêm ${product.name}`}
                  >
                    <Plus className="size-3 stroke-[2.25]" />
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => handleAddToCart(product)}
                  className="flex size-8 sm:size-9 min-h-0 items-center justify-center rounded-[4px] border border-amber-100/75 bg-primary/95 text-primary-foreground shadow-[0_4px_12px_rgba(0,0,0,0.4)] transition-all hover:bg-primary hover:scale-[1.03] active:scale-90 cursor-pointer shrink-0"
                  aria-label={`Thêm ${product.name} vào giỏ hàng`}
                  title={`Thêm ${product.name}`}
                >
                  <Plus className="size-4 stroke-[2]" />
                </button>
              )
            ) : (
              <a
                href={`tel:${contactPhoneTel}`}
                title={`Gọi đặt ${product.name}: ${contactPhone}`}
                aria-label={`Gọi đặt ${product.name}`}
                className="flex size-8 sm:size-9 min-h-0 items-center justify-center rounded-[4px] border border-amber-100/75 bg-primary/95 text-primary-foreground shadow-[0_4px_12px_rgba(0,0,0,0.4)] transition-all hover:bg-primary hover:scale-[1.03] active:scale-90 shrink-0"
              >
                <Phone className="size-3.5 stroke-[2]" />
              </a>
            )}
          </div>
        </div>
      </div>
    );
  };

  return (
    <div className="min-h-screen bg-background store-surface text-foreground pb-36 md:pb-24 lg:pb-20">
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
                    onClick={() => handleCategorySelect(null)}
                    data-category-id="all"
                    className={cn(
                      "relative shrink-0 px-3 sm:px-4 py-2.5 text-xs sm:text-sm transition-colors cursor-pointer pointer-events-auto whitespace-nowrap",
                      selectedCategoryId === null
                        ? "text-primary font-semibold after:absolute after:inset-x-2 after:bottom-0 after:h-[2px] after:bg-primary after:content-['']"
                        : "text-muted-foreground hover:text-foreground font-medium"
                    )}
                  >
                    <span>Tất cả món</span>
                    {!isLoading && (
                      <sup className="ml-1 font-mono text-[10px] opacity-75">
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
                        onClick={() => handleCategorySelect(cat.id)}
                        data-category-id={cat.id}
                        className={cn(
                          "relative shrink-0 px-3 sm:px-4 py-2.5 text-xs sm:text-sm transition-colors cursor-pointer pointer-events-auto whitespace-nowrap",
                          isSelected
                            ? "text-primary font-semibold after:absolute after:inset-x-2 after:bottom-0 after:h-[2px] after:bg-primary after:content-['']"
                            : "text-muted-foreground hover:text-foreground font-medium"
                        )}
                      >
                        <span>{cat.name}</span>
                        {count > 0 && (
                          <sup className="ml-1 font-mono text-[10px] opacity-75">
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
                    Hiển thị <strong>{filteredProducts.length}</strong> món phù
                    hợp
                    {searchQuery.trim() && ` cho "${searchQuery}"`}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={handleClearFilters}
                  className="text-primary hover:underline font-medium text-xs flex items-center gap-1 min-h-0 cursor-pointer"
                >
                  <span>Xóa bộ lọc</span>
                  <X className="size-3" />
                </button>
              </div>
            )}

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
                          {group.items.map((product, idx) =>
                            renderProductCard(
                              product,
                              groupIdx === 0 ? idx : idx + 1
                            )
                          )}
                        </div>
                      </section>
                    ))}
                  </div>
                ) : (
                  <div className={gridClass}>
                    {visibleProducts.map((product, index) =>
                      renderProductCard(product, index)
                    )}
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


