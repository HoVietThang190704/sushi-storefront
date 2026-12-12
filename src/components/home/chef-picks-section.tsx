"use client";

import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { SafeImage } from "@/components/ui/safe-image";
import { formatPrice } from "@/lib/api";
import { useProducts } from "@/hooks/use-queries";

/** Món đặc trưng của đầu bếp: lấy 4 món có ảnh đầu tiên từ thực đơn, trình bày như trang menu giấy. */
export function ChefPicksSection() {
  const { data: products = [] } = useProducts();
  const picks = products.filter((p) => p.imageUrl).slice(0, 4);
  if (picks.length === 0) return null;

  return (
    <section className="py-14 md:py-24">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="text-center">
          <p className="eyebrow">Omakase · お任せ</p>
          <h2 className="mt-3 font-serif text-3xl sm:text-4xl md:text-5xl font-medium tracking-[0.01em]">Đầu bếp gợi ý hôm nay</h2>
          <hr className="brush-rule mx-auto mt-5 w-40" />
        </div>

        <div className="mt-10 grid gap-5 sm:gap-8 grid-cols-1 sm:grid-cols-2 lg:grid-cols-4">
          {picks.map((p, i) => (
            <Link
              key={p.id}
              href={`/menu/${p.slug || p.id}`}
              className={"img-zoom group block " + (i % 2 === 1 ? "lg:mt-10" : "")}
            >
              <div className="relative aspect-[4/5] overflow-hidden rounded-sm soft-card">
                <SafeImage
                  src={p.imageUrl!}
                  alt={p.name}
                  fill
                  sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 25vw"
                  className="object-cover"
                  fallbackSrc="/images/placeholder-dish.svg"
                  fallbackText={p.name}
                />
                <span className="hanko absolute left-3 top-3">{["一", "二", "三", "四"][i]}</span>
              </div>
              <div className="mt-4 flex items-baseline gap-2">
                <h3 className="font-serif text-xl font-medium group-hover:text-primary transition-colors line-clamp-1">{p.name}</h3>
                <span className="dot-leader" aria-hidden />
                <span className="price text-lg text-primary">{formatPrice(p.sellingPrice)}</span>
              </div>
            </Link>
          ))}
        </div>

        <div className="mt-10 text-center">
          <Link href="/menu" className="inline-flex items-center gap-2 border-b border-primary/60 pb-1 text-sm font-semibold hover:text-primary">
            Xem toàn bộ thực đơn <ArrowUpRight className="size-4 text-primary" />
          </Link>
        </div>
      </div>
    </section>
  );
}
