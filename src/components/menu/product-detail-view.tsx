"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ChevronLeft,
  ShoppingBag,
  Check,
  Phone,
} from "lucide-react";
import { PageBreadcrumbBar } from "@/components/layout/page-header";
import { RelatedProductsSection } from "@/components/menu/related-products-section";
import { useHydrated } from "@/hooks/use-hydrated";
import { useStoreConfig } from "@/hooks/use-store-config";
import { QuantityStepper } from "@/components/ui/quantity-stepper";
import { SafeImage } from "@/components/ui/safe-image";
import { Product, formatPrice, parsePrice } from "@/lib/api";
import { useProducts } from "@/hooks/use-queries";
import { useCartStore } from "@/lib/cart-store";
import {
  getMenuReturnTarget,
  markNavigatingToRelatedDetail,
  prepareExplicitReturnToMenu,
} from "@/lib/menu-scroll-memory";
import { Button, buttonVariants } from "@/components/ui/button";
import { toast } from "sonner";
import { cn } from "@/lib/utils";

interface ProductDetailViewProps {
  product: Product;
  relatedProducts: Product[];
}

export function ProductDetailView({
  product: initialProduct,
  relatedProducts,
}: ProductDetailViewProps) {
  const router = useRouter();
  const [quantity, setQuantity] = React.useState(1);
  const [isAdded, setIsAdded] = React.useState(false);
  const isMounted = useHydrated();

  const handleReturnToMenu = React.useCallback(
    (e?: React.MouseEvent) => {
      e?.preventDefault();
      const target = getMenuReturnTarget();
      if (target.hasSavedMenu) {
        prepareExplicitReturnToMenu();
        if (target.canUseHistoryBack) {
          router.back();
          return;
        }
        router.push(target.href, { scroll: false });
        return;
      }
      router.push("/menu");
    },
    [router]
  );

  // Tự động đồng bộ dữ liệu món ăn theo thời gian thực khi Admin chỉnh sửa (tên, giá, kèm theo, mô tả)
  const { data: allProducts } = useProducts();
  const product = React.useMemo(() => {
    const live = allProducts?.find((p) => p.id === initialProduct.id);
    if (!live) return initialProduct;
    return {
      ...initialProduct,
      ...live,
      comboItemsAsParent:
        live.comboItemsAsParent ?? initialProduct.comboItemsAsParent,
    };
  }, [allProducts, initialProduct]);

  const { customerOrderingEnabled, contactPhone, contactPhoneTel } =
    useStoreConfig();
  const addItem = useCartStore((state) => state.addItem);
  const totalCartItems = useCartStore((state) => state.totalItems());

  const unitPrice = parsePrice(product.sellingPrice);
  const totalPrice = unitPrice * quantity;

  const handleQuantityChange = (delta: number) => {
    setQuantity((prev) => Math.max(1, Math.min(99, prev + delta)));
  };

  const handleAddToCart = () => {
    addItem(
      {
        id: product.id,
        name: product.name,
        price: unitPrice,
        imageUrl: product.imageUrl || undefined,
      },
      quantity
    );

    setIsAdded(true);
    setTimeout(() => setIsAdded(false), 1500);

    toast.success(`Đã thêm ${quantity}x "${product.name}" vào giỏ hàng`, {
      description: `Tổng: ${formatPrice(totalPrice)} • Giao tận nơi TP.HCM`,
    });
  };

  return (
    <div className="min-h-screen bg-background store-surface text-foreground pb-32 lg:pb-24">
      {/* ==================== BREADCRUMB DÙNG CHUNG (DESKTOP) ==================== */}
      <PageBreadcrumbBar
        items={[
          { label: "Thực đơn", href: "/menu", onClick: handleReturnToMenu },
          ...(product.category
            ? [
                {
                  label: product.category.name,
                  href: `/menu?category=${product.category.id}`,
                },
              ]
            : []),
          { label: product.name },
        ]}
      />

      {/* ==================== APP-LIKE TOP BAR (MOBILE) ==================== */}
      <div className="sm:hidden border-b border-primary/20 bg-card/95 backdrop-blur-md px-3 h-14 sticky top-0 z-40 flex items-center justify-between gap-2">
        <button
          type="button"
          onClick={handleReturnToMenu}
          className="min-h-0 size-9 flex items-center justify-center text-foreground/80 hover:text-primary active:scale-90 transition-all rounded-sm border border-border/70 bg-background/70 shrink-0 cursor-pointer"
          aria-label="Quay lại thực đơn"
        >
          <ChevronLeft className="size-5 stroke-[2]" />
        </button>
        <p className="font-serif font-semibold text-[15px] text-foreground tracking-tight truncate select-none">
          {product.name}
        </p>
        <div className="size-9 flex items-center justify-center shrink-0">
          {customerOrderingEnabled && (
            <Link
              href="/cart"
              className="relative size-9 flex items-center justify-center text-foreground/80 hover:text-primary rounded-sm border border-border/70 bg-background/70 transition-colors"
              aria-label="Giỏ hàng"
            >
              <ShoppingBag className="size-[18px]" />
              {isMounted && totalCartItems > 0 && (
                <span className="absolute -top-1.5 -right-1.5 flex min-w-4 h-4 px-1 items-center justify-center rounded-full bg-primary text-primary-foreground text-[10px] font-bold">
                  {totalCartItems > 99 ? "99+" : totalCartItems}
                </span>
              )}
            </Link>
          )}
        </div>
      </div>

      {/* ==================== MAIN PRODUCT SECTION ==================== */}
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 pt-4 sm:pt-10">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-7 lg:gap-14">
          {/* CỘT TRÁI: KHUNG ẢNH MÓN ĂN */}
          <div className="lg:col-span-6">
            <div className="relative">
              {/* Khung viền lệch phía sau ảnh (như tờ giấy washi dán lên) */}
              <div
                aria-hidden="true"
                className="hidden sm:block pointer-events-none absolute -bottom-2.5 -right-2.5 top-2.5 left-2.5 rounded-sm border border-primary/30"
              />
              <div className="img-zoom relative z-10 aspect-[4/3] sm:aspect-square w-full overflow-hidden rounded-sm soft-card after:absolute after:inset-3 after:rounded-[2px] after:border after:border-amber-100/45 after:pointer-events-none after:content-['']">
                <SafeImage
                  src={product.imageUrl || "/images/placeholder-dish.svg"}
                  alt={product.name}
                  fill
                  priority
                  sizes="(max-width: 1024px) 100vw, 50vw"
                  className="object-cover transition-transform duration-700 ease-out hover:scale-105"
                  fallbackSrc="/images/placeholder-dish.svg"
                  fallbackText={product.name}
                />
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-x-0 bottom-0 h-1/4 bg-gradient-to-t from-black/35 to-transparent"
                />

                {product.category && (
                  <div className="absolute top-5 left-5 pointer-events-none z-10">
                    <span className="inline-block rounded-[2px] border border-amber-100/25 bg-black/60 px-2 py-0.5 text-[10px] sm:text-[11px] font-medium tracking-[0.08em] text-amber-100/90">
                      {product.category.name}
                    </span>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* CỘT PHẢI: THÔNG TIN CHI TIẾT & ĐẶT MÓN */}
          <div className="lg:col-span-6 flex flex-col justify-between">
            <div className="space-y-6">
              {/* Tên món & giá — bố cục như một dòng trên tấm thực đơn */}
              <div>
                <div className="flex items-center gap-3">
                  <span className="h-px w-8 bg-primary" aria-hidden="true" />
                  <span className="eyebrow !text-[11px] sm:!text-xs">
                    {product.category?.name ?? "Thực đơn"}
                  </span>
                </div>

                <h1 className="mt-3 text-[26px] sm:text-4xl font-semibold font-serif text-foreground tracking-tight leading-[1.2]">
                  {product.name}
                </h1>

                <div className="mt-5 flex items-baseline gap-3">
                  <span className="text-xs tracking-[0.18em] uppercase text-muted-foreground font-medium">
                    Giá
                  </span>
                  <span className="dot-leader" aria-hidden="true" />
                  <span className="price text-[28px] sm:text-4xl text-primary leading-none">
                    {formatPrice(unitPrice)}
                  </span>
                </div>
                {quantity > 1 && (
                  <p className="mt-2 text-right text-xs sm:text-sm text-muted-foreground">
                    Tạm tính {quantity} phần:{" "}
                    <strong className="text-foreground font-semibold font-serif">
                      {formatPrice(totalPrice)}
                    </strong>
                  </p>
                )}
              </div>

              {/* Giới thiệu hương vị & Gia vị ăn kèm (Cấu hình động từ Admin) */}
              <div className="space-y-3 text-sm sm:text-[15px] text-muted-foreground leading-relaxed">
                <p>
                  {product.description?.trim()
                    ? product.description
                    : "Món ăn được chế biến thủ công bởi các đầu bếp lành nghề tại Hanbi Sushi theo phong cách truyền thống Nhật Bản. Nguồn hải sản được kiểm định nghiêm ngặt về độ tươi ngon, kết hợp cùng giấm gạo đỏ ủ hạt cơm dẻo và wasabi tươi nguyên chất."}
                </p>
                {product.accompaniments && product.accompaniments.trim() !== "" && (
                  <div className="pt-3 border-t border-dashed border-border/80 flex flex-wrap items-center gap-1.5 sm:gap-2">
                    <span className="text-[11px] tracking-[0.16em] uppercase font-semibold text-muted-foreground mr-1">
                      Kèm theo
                    </span>
                    {product.accompaniments
                      .split(/[,;•]+/)
                      .map((raw) => raw.trim())
                      .filter(Boolean)
                      .map((item, idx) => {
                        const label =
                          item.charAt(0).toLocaleUpperCase("vi-VN") +
                          item.slice(1);
                        return (
                          <span
                            key={`${item}-${idx}`}
                            className="inline-flex items-center gap-1.5 rounded-sm border border-border/90 bg-card px-2.5 py-1 text-xs font-medium text-foreground shadow-[0_1px_2px_rgba(0,0,0,0.04)]"
                          >
                            <span
                              aria-hidden="true"
                              className="size-1.5 rotate-45 bg-primary/75 shrink-0"
                            />
                            <span>{label}</span>
                          </span>
                        );
                      })}
                  </div>
                )}
                <div className="rounded-sm border border-border/80 bg-card px-4 py-3 text-xs sm:text-[13px] text-foreground/85 flex items-start gap-3 shadow-[0_1px_0_rgba(0,0,0,0.03)]">
                  <span className="hanko !text-xs !px-1.5 !py-1 shrink-0 mt-0.5" aria-hidden="true">鮮</span>
                  <span>
                    <strong className="font-semibold text-foreground font-serif">Chuẩn thưởng thức</strong>
                    <span className="block mt-0.5">
                      Chế biến tươi ngay khi đặt, đóng hộp giữ lạnh kèm nước tương Nhật, gừng hồng muối và wasabi tươi.
                    </span>
                  </span>
                </div>
              </div>

              {/* Bộ chọn số lượng & Nút Thêm vào giỏ (Hiển thị trên Desktop) */}
              <div className="hidden lg:block pt-5 double-rule space-y-4">
                {customerOrderingEnabled ? (
                  <>
                    <div className="flex items-center gap-4 pt-3">
                      <span className="text-xs tracking-[0.18em] uppercase font-medium text-muted-foreground">Số lượng</span>
                      <QuantityStepper quantity={quantity} onChange={handleQuantityChange} />
                    </div>

                    <div className="flex flex-col sm:flex-row gap-3 pt-1">
                      <Button
                        onClick={handleAddToCart}
                        size="lg"
                        className="flex-1 gap-2.5 h-12 sm:h-13 rounded-sm text-base font-semibold tracking-wide shadow-md hover:shadow-lg transition-all"
                      >
                        {isAdded ? (
                          <>
                            <Check className="size-5" />
                            <span>Đã thêm vào giỏ!</span>
                          </>
                        ) : (
                          <>
                            <ShoppingBag className="size-5" />
                            <span>Thêm vào giỏ hàng</span>
                          </>
                        )}
                      </Button>
                      <Link
                        href="/menu"
                        scroll={false}
                        onClick={handleReturnToMenu}
                        className={cn(
                          buttonVariants({ variant: "outline", size: "lg" }),
                          "w-full sm:w-auto h-12 sm:h-13 rounded-sm text-sm font-medium border-foreground/25"
                        )}
                      >
                        Xem tiếp thực đơn
                      </Link>
                    </div>
                  </>
                ) : (
                  <div className="space-y-3 pt-3">
                    <div className="p-3.5 rounded-sm border border-primary/25 bg-primary/5 text-xs text-muted-foreground leading-relaxed">
                      Website hiện đang tạm ngưng đặt hàng trực tuyến. Quý khách vui lòng bấm nút bên dưới để gọi hotline nhà hàng đặt món giao tận nơi.
                    </div>
                    <div className="flex flex-col sm:flex-row gap-3">
                      <a
                        href={`tel:${contactPhoneTel}`}
                        className={cn(
                          buttonVariants({ variant: "default", size: "lg" }),
                          "flex-1 gap-2.5 h-12 sm:h-13 rounded-sm text-base font-semibold shadow-md hover:shadow-lg transition-all"
                        )}
                      >
                        <Phone className="size-5" />
                        <span>Gọi đặt món: {contactPhone}</span>
                      </a>
                      <Link
                        href="/menu"
                        scroll={false}
                        onClick={handleReturnToMenu}
                        className={cn(
                          buttonVariants({ variant: "outline", size: "lg" }),
                          "w-full sm:w-auto h-12 sm:h-13 rounded-sm text-sm font-medium border-foreground/25"
                        )}
                      >
                        Xem tiếp thực đơn
                      </Link>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* ==================== MÓN ĂN GỢI Ý LIÊN QUAN ==================== */}
        <RelatedProductsSection
          products={relatedProducts}
          onNavigateRelated={markNavigatingToRelatedDetail}
          onReturnToMenu={handleReturnToMenu}
        />
      </div>

      {/* ==================== MOBILE STICKY BOTTOM ACTION BAR ==================== */}
      <div className="lg:hidden fixed bottom-0 inset-x-0 z-40 bg-card/95 backdrop-blur-md border-t border-primary/25 shadow-[0_-4px_20px_rgba(0,0,0,0.08)] dark:shadow-[0_-4px_25px_rgba(0,0,0,0.45)] px-3.5 sm:px-4 py-3 pb-[calc(0.75rem+env(safe-area-inset-bottom,0px))]">
        <div className="mx-auto w-full max-w-lg flex items-center justify-between gap-2.5 sm:gap-3">
          {customerOrderingEnabled ? (
            <>
              <QuantityStepper quantity={quantity} onChange={handleQuantityChange} compact />

              <Button
                onClick={handleAddToCart}
                size="lg"
                className="flex-1 min-w-0 shrink gap-2 h-12 px-3 sm:px-5 rounded-sm text-[15px] sm:text-base font-bold tracking-normal shadow-md active:scale-98 transition-all overflow-hidden [&_svg]:size-[19px]"
              >
                {isAdded ? (
                  <>
                    <Check className="size-5 shrink-0 stroke-[2.25]" />
                    <span className="truncate">Đã thêm vào giỏ!</span>
                  </>
                ) : (
                  <>
                    <ShoppingBag className="size-[19px] shrink-0 stroke-[2.1]" />
                    <span className="truncate">
                      {totalPrice >= 10_000_000 ? (
                        <>
                          <span className="sm:hidden">Thêm</span>
                          <span className="hidden sm:inline">Thêm vào giỏ</span>
                        </>
                      ) : totalPrice >= 1_000_000 ? (
                        <>
                          <span className="sm:hidden">Thêm giỏ</span>
                          <span className="hidden sm:inline">Thêm vào giỏ</span>
                        </>
                      ) : (
                        "Thêm vào giỏ"
                      )}
                    </span>
                    <span aria-hidden="true" className="opacity-80 shrink-0">
                      ·
                    </span>
                    <span className="shrink-0 text-[15.5px] sm:text-[17px] font-bold tabular-nums tracking-tight">
                      {formatPrice(totalPrice)}
                    </span>
                  </>
                )}
              </Button>
            </>
          ) : (
            <a
              href={`tel:${contactPhoneTel}`}
              className={cn(
                buttonVariants({ variant: "default", size: "lg" }),
                "flex-1 min-w-0 shrink gap-2 h-12 px-4 rounded-sm text-[15px] sm:text-base font-bold shadow-md active:scale-98 transition-all overflow-hidden"
              )}
            >
              <Phone className="size-[19px] shrink-0 stroke-[2.1]" />
              <span className="truncate">Gọi hotline đặt món ({contactPhone})</span>
            </a>
          )}
        </div>
      </div>
    </div>
  );
}
