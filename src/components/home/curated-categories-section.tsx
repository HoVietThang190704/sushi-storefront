"use client";

import * as React from "react";
import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { SafeImage } from "@/components/ui/safe-image";
import { useScrollReveal } from "@/hooks/use-scroll-reveal";
import { useStoreConfig } from "@/hooks/use-store-config";
import { cn } from "@/lib/utils";

interface CategoryHighlight {
  id: string;
  title: string;
  japanese: string;
  desc: string;
  image: string;
  targetCategory?: string;
  delayClass: string;
}

const CATEGORIES: CategoryHighlight[] = [
  {
    id: "sashimi",
    title: "Sashimi",
    japanese: "刺身",
    desc: "Cá hồi Na Uy, cá ngừ đại dương và sò điệp tươi ngon chuẩn lát cắt tinh tế.",
    image:
      "https://images.unsplash.com/photo-1534482421-64566f976cfa?auto=format&fit=crop&w=800&q=80",
    targetCategory: "sashimi",
    delayClass: "delay-75",
  },
  {
    id: "sushi",
    title: "Sushi Nigiri",
    japanese: "握り寿司",
    desc: "Hạt cơm dẻo hòa quyện giấm ủ kết hợp tinh tế cùng hải sản tươi cao cấp.",
    image:
      "https://images.unsplash.com/photo-1579584425555-c3ce17fd4351?auto=format&fit=crop&w=800&q=80",
    targetCategory: "nigiri",
    delayClass: "delay-100",
  },
  {
    id: "combo",
    title: "Set Combo & Roll",
    japanese: "盛り合わせ",
    desc: "Hộp sushi cuộn Maki và Nigiri phong phú, lựa chọn trọn vẹn cho bữa ăn tiện lợi.",
    image:
      "https://images.unsplash.com/photo-1611143669185-af224c5e3252?auto=format&fit=crop&w=800&q=80",
    targetCategory: "roll",
    delayClass: "delay-150",
  },
  {
    id: "grilled",
    title: "Món nướng & Khai vị",
    japanese: "焼き物・前菜",
    desc: "Lươn nướng sốt Kabayaki óng ánh, cá hồi áp chảo cùng các món khai vị hấp dẫn.",
    image:
      "https://images.unsplash.com/photo-1519708227418-c8fd9a32b7a2?auto=format&fit=crop&w=800&q=80",
    targetCategory: "entrée",
    delayClass: "delay-200",
  },
  {
    id: "rice-noodle",
    title: "Cơm & Mì Nhật",
    japanese: "丼・麺類",
    desc: "Cơm bát Donburi ấm nóng, mì Udon cùng Ramen nước dùng hầm thanh ngọt tự nhiên.",
    image:
      "https://images.unsplash.com/photo-1569718212165-3a8278d5f624?auto=format&fit=crop&w=800&q=80",
    targetCategory: "cơm",
    delayClass: "delay-250",
  },
  {
    id: "dessert",
    title: "Đồ uống & Tráng miệng",
    japanese: "甘味・お飲み物",
    desc: "Trà xanh gạo rang Genmaicha, kem Matcha Hokkaido cùng bánh Mochi thanh ngọt.",
    image:
      "https://images.unsplash.com/photo-1563805042-7684c019e1cb?auto=format&fit=crop&w=800&q=80",
    targetCategory: "uống",
    delayClass: "delay-300",
  },
];

const DELAY_CLASSES = [
  "delay-75",
  "delay-100",
  "delay-150",
  "delay-200",
  "delay-250",
  "delay-300",
];

export function CuratedCategoriesSection() {
  const [sectionRef, isSectionRevealed] = useScrollReveal(0.1);
  const { curatedCategories } = useStoreConfig();

  const isMounted = React.useSyncExternalStore(
    () => () => {},
    () => true,
    () => false
  );

  const displayCategories = React.useMemo<CategoryHighlight[]>(() => {
    if (
      !isMounted ||
      !Array.isArray(curatedCategories) ||
      curatedCategories.length === 0
    ) {
      return CATEGORIES;
    }

    const activeItems = curatedCategories
      .filter(
        (item) =>
          item.isActive !== false &&
          item.title?.trim() &&
          item.imageUrl?.trim() &&
          (item.imageUrl.trim().startsWith("/") ||
            item.imageUrl.trim().startsWith("http://") ||
            item.imageUrl.trim().startsWith("https://"))
      )
      .map((item, idx) => ({
        id: item.id || `cat-${idx}`,
        title: item.title.trim(),
        japanese: item.japanese?.trim() || "",
        desc: item.desc?.trim() || "",
        image: item.imageUrl.trim(),
        targetCategory: item.targetCategory?.trim() || "",
        delayClass: DELAY_CLASSES[idx % DELAY_CLASSES.length],
      }));

    return activeItems.length > 0 ? activeItems : CATEGORIES;
  }, [curatedCategories, isMounted]);

  return (
    <section
      ref={sectionRef}
      className="relative overflow-hidden py-14 md:py-20 bg-background store-surface text-foreground border-b border-border/70 dark:bg-[#0a0b0d] dark:text-stone-100 dark:border-stone-800/80"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        {/* Section Header */}
        <div
          className={cn(
            "flex flex-col items-start justify-between gap-4 md:flex-row md:items-end border-b border-border/60 dark:border-stone-800/70 pb-6",
            "transition-all duration-700 ease-out motion-reduce:transition-none motion-reduce:transform-none motion-reduce:opacity-100",
            isSectionRevealed
              ? "opacity-100 translate-y-0"
              : "opacity-0 translate-y-6"
          )}
        >
          <div>
            <div className="inline-flex items-center gap-2 eyebrow">
              <span className="h-0.5 w-6 bg-primary dark:bg-red-500" />
              <span>厳選メニュー • MENU HIGHLIGHTS</span>
            </div>
            <h2 className="mt-2 font-serif text-3xl font-medium tracking-[0.01em] text-foreground dark:text-white sm:text-4xl md:text-5xl">
              Thực đơn đặc sắc
            </h2>
            <p className="mt-1.5 text-xs sm:text-sm text-muted-foreground dark:text-stone-400 max-w-xl">
              Lựa chọn danh mục yêu thích để chuyển đến trang thực đơn và đặt món trực tuyến mang về.
            </p>
          </div>

          <Link
            href="/menu"
            className="inline-flex items-center gap-1.5 border-b border-primary/50 pb-0.5 text-sm font-medium text-foreground hover:border-primary hover:text-primary dark:text-stone-200 dark:hover:text-white transition-colors group shrink-0"
          >
            <span>Xem toàn bộ menu</span>
            <ArrowUpRight className="size-4 text-primary dark:text-red-400 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
          </Link>
        </div>

        {/* Category Tiles Grid (2 cols mobile, 2 cols tablet, 3 cols desktop) */}
        <div className="mt-6 sm:mt-10 grid grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-5">
          {displayCategories.map((item, itemIdx) => (
            <Link
              key={item.id}
              href={`/menu?category=${encodeURIComponent(item.targetCategory || "")}`}
              className={cn(
                itemIdx === 0
                  ? "col-span-2 aspect-[16/10] sm:aspect-[16/9] lg:col-span-2 lg:row-span-2 lg:aspect-auto lg:min-h-[440px]"
                  : "aspect-[4/5] sm:aspect-[4/3]",
                "img-zoom group relative flex flex-col justify-end overflow-hidden rounded-sm border border-border/50 bg-[#151210] shadow-md transition-all duration-500 ease-out hover:-translate-y-0.5 hover:border-amber-300/50 hover:shadow-xl hover:shadow-black/20 dark:border-stone-800/80 dark:hover:border-amber-300/40",
                "motion-reduce:transition-none motion-reduce:transform-none motion-reduce:opacity-100",
                item.delayClass,
                isSectionRevealed
                  ? "opacity-100 translate-y-0"
                  : "opacity-0 translate-y-8"
              )}
            >
              {/* Full-bleed Food Image */}
              <SafeImage
                src={item.image}
                alt={item.title}
                fill
                sizes={
                  itemIdx === 0
                    ? "(max-width: 1024px) 100vw, 66vw"
                    : "(max-width: 1024px) 50vw, 33vw"
                }
                className="object-cover object-center transition-transform duration-700 ease-out group-hover:scale-105"
                fallbackSrc="/images/placeholder-dish.svg"
                fallbackText={item.title}
              />

              {/* Subtle moody gradient for legibility */}
              <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#120f0d]/92 via-[#120f0d]/35 to-black/15 transition-opacity duration-500 group-hover:from-[#120f0d]/95" />

              {/* Inner hairline frame on hover */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-2 sm:inset-2.5 rounded-[2px] border border-white/10 transition-colors duration-500 group-hover:border-amber-200/35"
              />

              {/* Vertical Japanese Label (Top Right) */}
              {item.japanese && (
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute top-3 right-3 sm:top-4 sm:right-4 z-10 rounded-[2px] border border-amber-200/25 bg-black/65 px-1.5 py-2 text-[11px] sm:text-xs tracking-[0.22em] text-amber-100/90 font-jp"
                  style={{ writingMode: "vertical-rl" }}
                >
                  {item.japanese}
                </span>
              )}

              {/* Bottom Editorial Caption */}
              <div className="relative z-10 p-3.5 sm:p-5 lg:p-6">
                <div className="flex items-center gap-2 text-[11px] text-amber-200/80">
                  <span className="font-serif italic tabular-nums">
                    {String(itemIdx + 1).padStart(2, "0")}
                  </span>
                  <span className="h-px w-5 bg-amber-200/40 transition-all duration-300 group-hover:w-8 group-hover:bg-primary" />
                </div>

                <div className="mt-1.5 flex items-end justify-between gap-2">
                  <h3
                    className={cn(
                      "font-serif font-medium tracking-[0.01em] text-stone-50 leading-snug transition-colors group-hover:text-amber-100",
                      itemIdx === 0
                        ? "text-2xl sm:text-3xl lg:text-4xl"
                        : "text-lg sm:text-xl lg:text-2xl"
                    )}
                  >
                    {item.title}
                  </h3>
                  <ArrowUpRight className="mb-0.5 size-4 shrink-0 text-amber-200/75 transition-transform duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-amber-100" />
                </div>

                {item.desc && (
                  <p
                    className={cn(
                      "mt-1.5 text-xs sm:text-[13px] leading-relaxed text-stone-200/80 line-clamp-2",
                      itemIdx === 0 ? "block max-w-md" : "hidden sm:block"
                    )}
                  >
                    {item.desc}
                  </p>
                )}
              </div>
            </Link>
          ))}
        </div>
      </div>
    </section>
  );
}



