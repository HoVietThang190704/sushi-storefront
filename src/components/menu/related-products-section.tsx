"use client";

import Link from "next/link";
import { ChevronRight } from "lucide-react";
import { SafeImage } from "@/components/ui/safe-image";
import { formatPrice, parsePrice, type Product } from "@/lib/api";

export interface RelatedProductsSectionProps {
  products: Product[];
  onNavigateRelated?: () => void;
  onReturnToMenu?: (e: React.MouseEvent) => void;
}

export function RelatedProductsSection({
  products,
  onNavigateRelated,
  onReturnToMenu,
}: RelatedProductsSectionProps) {
  if (products.length === 0) return null;

  return (
    <div className="mt-7 sm:mt-12 pt-5 sm:pt-7 double-rule">
      <div className="flex items-end justify-between gap-4 mb-4 sm:mb-6">
        <h2 className="text-xl sm:text-3xl font-semibold font-serif text-foreground">
          Món cùng danh mục
        </h2>
        <Link
          href="/menu"
          scroll={false}
          onClick={onReturnToMenu}
          className="text-xs sm:text-sm font-medium text-primary hover:underline underline-offset-4 inline-flex items-center gap-1 shrink-0"
        >
          <span>Xem tất cả</span>
          <ChevronRight className="size-3.5" />
        </Link>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-2 md:grid-cols-4 gap-3 sm:gap-5">
        {products.slice(0, 4).map((rel) => {
          const relPrice = parsePrice(rel.sellingPrice);
          const relSlug = rel.slug || rel.id;

          return (
            <Link
              key={rel.id}
              href={`/menu/${relSlug}`}
              onClick={onNavigateRelated}
              className="group img-zoom flex flex-col justify-between overflow-hidden rounded-sm soft-card hover:border-primary/40 hover:-translate-y-0.5 transition-all duration-300"
            >
              <div>
                <div className="relative aspect-[4/3] w-full overflow-hidden bg-muted/30">
                  <SafeImage
                    src={rel.imageUrl || "/images/placeholder-dish.svg"}
                    alt={rel.name}
                    fill
                    sizes="(max-width: 640px) 50vw, 25vw"
                    className="object-cover transition-transform duration-500 ease-out group-hover:scale-105"
                    fallbackSrc="/images/placeholder-dish.svg"
                    fallbackText={rel.name}
                  />
                </div>
                <div className="p-3 sm:p-4 pb-2">
                  <h3 className="font-serif font-semibold text-sm sm:text-base text-foreground line-clamp-2 group-hover:text-primary transition-colors">
                    {rel.name}
                  </h3>
                </div>
              </div>
              <div className="px-3 sm:px-4 pb-3 sm:pb-4 pt-1 flex items-baseline gap-2">
                <span className="text-xs text-muted-foreground shrink-0">
                  Giá
                </span>
                <span className="dot-leader" aria-hidden="true" />
                <span className="price text-sm sm:text-base text-primary shrink-0">
                  {formatPrice(relPrice)}
                </span>
              </div>
            </Link>
          );
        })}
      </div>
    </div>
  );
}
