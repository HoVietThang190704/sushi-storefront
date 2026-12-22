"use client";

import * as React from "react";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { cn } from "@/lib/utils";
import { useScrollReveal } from "@/hooks/use-scroll-reveal";
import { useStoreConfig } from "@/hooks/use-store-config";
import { SafeImage } from "@/components/ui/safe-image";

interface ValuePillar {
  index: number;
  title: string;
  description: string;
}

const VALUE_PILLARS: ValuePillar[] = [
  {
    index: 1,
    title: "Nguyên vật liệu hải sản tươi sống cao cấp",
    description:
      "Cá hồi Na Uy, cá ngừ đại dương nhập mới hàng ngày, gạo Nhật dẻo thơm hòa quyện cùng giấm ủ truyền thống.",
  },
  {
    index: 2,
    title: "Bảo quản chuẩn nhiệt độ cho đơn Take Away",
    description:
      "Quy trình giữ lạnh chuyên dụng và khay hộp chuyên biệt bảo vệ cấu trúc hạt cơm cùng độ béo ngọt của cá.",
  },
  {
    index: 3,
    title: "Trải nghiệm vị giác hài hòa theo triết lý Nhật",
    description:
      "Mỗi hộp sushi bài trí cân đối theo triết lý ngũ sắc, đem lại bữa ăn tinh tế, dinh dưỡng và ngon miệng.",
  },
];

interface CraftTile {
  src: string;
  alt: string;
  caption: string;
}

const CRAFT_TILES: CraftTile[] = [
  {
    src: "https://images.unsplash.com/photo-1553621042-f6e147245754?auto=format&fit=crop&w=800&q=80",
    alt: "Khay sushi cuộn Maki Roll tổng hợp tươi ngon",
    caption: "Khay Maki Roll tổng hợp",
  },
  {
    src: "https://images.unsplash.com/photo-1617196034796-73dfa7b1fd56?auto=format&fit=crop&w=800&q=80",
    alt: "Đĩa sushi nigiri hải sản tươi trên đá đen",
    caption: "Set Nigiri hải sản đá đen",
  },
];

const emptySubscribe = () => () => {};

export function BrandStorySection() {
  const [sectionRef, isRevealed] = useScrollReveal(0.08);
  const { brandStory } = useStoreConfig();

  const isMounted = React.useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false
  );

  const activeStory = isMounted && brandStory ? brandStory : null;

  const cardBadge =
    activeStory?.cardBadge?.trim() || "TRIẾT LÝ • 料理哲学";
  const cardTitle =
    activeStory?.cardTitle?.trim() ||
    "Hương vị chuẩn Nhật từ nguyên liệu tươi sống chọn lọc";
  const cardQuote =
    activeStory?.cardQuote?.trim() ||
    "“Trải nghiệm trọn vẹn chất lượng Nhật Bản cùng Hanbi Sushi.”";
  const cardSignature =
    activeStory?.cardSignature?.trim() || "HANBI SUSHI • ARTISAN CRAFT";
  const cardKanji = activeStory?.cardKanji?.trim() || "匠";

  const storyLabel =
    activeStory?.storyLabel?.trim() || "CHUYỆN NGHỀ & TÂM HUYẾT";
  const storyHeading =
    activeStory?.storyHeading?.trim() ||
    "Gìn giữ trọn vẹn tinh hoa ẩm thực truyền thống Nhật Bản";
  const storyParagraph1 =
    activeStory?.storyParagraph1?.trim() ||
    "Với mong muốn mang văn hoá sushi đích thực đến gần hơn với thực khách Việt, Hanbi Sushi chăm chút từ những hạt cơm dẻo vị giấm lên men thanh tao đến từng lát cá hồi, cá ngừ tươi được sơ chế chuẩn kỹ thuật sashimi mỗi ngày.";
  const storyParagraph2 =
    activeStory?.storyParagraph2?.trim() ||
    "Mỗi phần sushi mang về (Take Away) đều tuân theo quy trình đóng hộp lạnh khép kín, giữ trọn độ tươi ngon và kết cấu chuẩn vị như thưởng thức tại quầy nghệ nhân.";

  const displayPillars = React.useMemo<ValuePillar[]>(() => {
    if (
      !activeStory ||
      !Array.isArray(activeStory.pillars) ||
      activeStory.pillars.length === 0
    ) {
      return VALUE_PILLARS;
    }
    const valid = activeStory.pillars
      .filter((p) => p.title?.trim() && p.description?.trim())
      .map((p, idx) => ({
        index: idx + 1,
        title: p.title.trim(),
        description: p.description.trim(),
      }));
    return valid.length > 0 ? valid : VALUE_PILLARS;
  }, [activeStory]);

  const displayTiles = React.useMemo<CraftTile[]>(() => {
    if (
      !activeStory ||
      !Array.isArray(activeStory.craftTiles) ||
      activeStory.craftTiles.length === 0
    ) {
      return CRAFT_TILES;
    }
    const valid = activeStory.craftTiles
      .filter(
        (t) =>
          t.imageUrl?.trim() &&
          (t.imageUrl.trim().startsWith("/") ||
            t.imageUrl.trim().startsWith("http://") ||
            t.imageUrl.trim().startsWith("https://"))
      )
      .map((t, idx) => ({
        src: t.imageUrl.trim(),
        alt: t.caption?.trim() || `Món ăn nghệ thuật ${idx + 1}`,
        caption: t.caption?.trim() || `Tuyệt phẩm ẩm thực #${idx + 1}`,
      }));
    return valid.length > 0 ? valid : CRAFT_TILES;
  }, [activeStory]);

  const primaryTile = displayTiles[0];
  const secondaryTile = displayTiles[1];

  return (
    <section
      id="brand-story"
      className="relative overflow-hidden pt-8 pb-14 sm:pt-12 sm:pb-18 lg:pt-16 lg:pb-24 bg-background store-surface border-b border-border/60 scroll-mt-20"
    >
      <div
        ref={sectionRef}
        className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8"
      >
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 items-start">
          {/* ===================== CỘT TRÁI: EDITORIAL VISUAL COMPOSITION ===================== */}
          <div
            className={cn(
              "lg:col-span-6 relative",
              "transition-all duration-700 ease-out motion-reduce:transition-none motion-reduce:transform-none motion-reduce:opacity-100",
              isRevealed
                ? "opacity-100 translate-y-0"
                : "opacity-0 translate-y-6"
            )}
          >
            {/* Ảnh chính khổ lớn */}
            <figure className={cn("group", secondaryTile && "sm:w-[88%]")}>
              <div className="relative aspect-[5/4] w-full overflow-hidden rounded-sm border border-border/60 bg-muted/30">
                <SafeImage
                  src={primaryTile.src}
                  alt={primaryTile.alt}
                  fill
                  sizes="(max-width: 1024px) 100vw, 45vw"
                  className="object-cover object-center transition-transform duration-700 ease-out group-hover:scale-[1.03]"
                  fallbackSrc="/images/placeholder-dish.svg"
                  fallbackText={primaryTile.caption}
                />
              </div>
            </figure>

            {/* Ảnh thứ 2 đặt lệch góc bất đối xứng + Con dấu Kanji thanh lịch */}
            <div
              className={cn(
                "mt-5 sm:mt-0 grid grid-cols-1 sm:grid-cols-12 items-end gap-5",
                secondaryTile ? "sm:-mt-12" : "sm:mt-4"
              )}
            >
              {/* Floating Stamp / Tag Kanji nền tinh giản */}
              <div
                className={cn(
                  "relative z-20 rounded-sm border border-border/70 bg-card/95 p-4 shadow-sm",
                  secondaryTile
                    ? "sm:col-span-6 sm:mb-4 order-2 sm:order-1"
                    : "sm:col-span-10"
                )}
              >
                <div className="flex items-start gap-3">
                  <div
                    className="flex size-10 shrink-0 items-center justify-center rounded-sm border border-primary/40 bg-primary/8 font-jp text-xl font-medium text-primary select-none"
                    aria-hidden="true"
                  >
                    {cardKanji}
                  </div>
                  <div className="min-w-0">
                    <p className="text-[11px] uppercase tracking-[0.2em] text-muted-foreground truncate">
                      {cardBadge}
                    </p>
                    <p className="mt-1 font-serif text-base font-medium leading-snug text-foreground line-clamp-2">
                      {cardTitle}
                    </p>
                  </div>
                </div>
                <div className="mt-3 pt-2.5 border-t border-border/50">
                  <p className="font-serif italic text-sm text-muted-foreground leading-relaxed line-clamp-2">
                    {cardQuote}
                  </p>
                  <p className="mt-1 text-[10px] uppercase tracking-[0.22em] text-muted-foreground/75">
                    {cardSignature}
                  </p>
                </div>
              </div>

              {/* Ảnh phụ đặt lệch góc phải */}
              {secondaryTile && (
                <figure className="sm:col-span-6 relative z-10 group order-1 sm:order-2">
                  <div className="relative aspect-[4/3] w-full overflow-hidden rounded-sm border border-border/70 ring-4 ring-background shadow-sm bg-muted/30">
                    <SafeImage
                      src={secondaryTile.src}
                      alt={secondaryTile.alt}
                      fill
                      sizes="(max-width: 1024px) 100vw, 24vw"
                      className="object-cover object-center transition-transform duration-700 ease-out group-hover:scale-[1.04]"
                      fallbackSrc="/images/placeholder-dish.svg"
                      fallbackText={secondaryTile.caption}
                    />
                  </div>
                  <figcaption className="mt-2 text-right text-xs text-muted-foreground/80 truncate">
                    {secondaryTile.caption}
                  </figcaption>
                </figure>
              )}
            </div>
          </div>

          {/* ===================== CỘT PHẢI: CHUYỆN NGHỀ & EDITORIAL SPEC LIST ===================== */}
          <div
            className={cn(
              "lg:col-span-6 flex flex-col justify-center",
              "transition-all duration-700 delay-150 ease-out motion-reduce:transition-none motion-reduce:transform-none motion-reduce:opacity-100",
              isRevealed
                ? "opacity-100 translate-y-0"
                : "opacity-0 translate-y-6"
            )}
          >
            <div className="inline-flex items-center gap-3 text-xs font-semibold uppercase tracking-[0.22em] text-primary">
              <span className="h-px w-8 bg-primary" />
              <span>{storyLabel}</span>
            </div>

            <h2 className="mt-4 font-serif text-3xl sm:text-4xl lg:text-[42px] font-medium leading-[1.15] tracking-[0.01em] text-foreground text-balance">
              {storyHeading}
            </h2>

            <div className="mt-5 space-y-3.5 text-sm sm:text-[15px] leading-relaxed text-muted-foreground">
              <p>{storyParagraph1}</p>
              <p className="text-xs sm:text-sm text-muted-foreground/90">
                {storyParagraph2}
              </p>
            </div>

            {/* 3 Cam kết chuẩn mực — Tối giản */}
            <ol className="mt-8 border-y border-border/50 divide-y divide-border/40">
              {displayPillars.map((pillar) => (
                <li
                  key={pillar.index}
                  className="py-3.5 flex items-baseline gap-4"
                >
                  <span className="font-serif italic text-lg text-primary/75 leading-none tabular-nums shrink-0">
                    {String(pillar.index).padStart(2, "0")}
                  </span>
                  <div className="min-w-0">
                    <h3 className="text-sm font-medium text-foreground">
                      {pillar.title}
                    </h3>
                    <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
                      {pillar.description}
                    </p>
                  </div>
                </li>
              ))}
            </ol>

            {/* Link CTA tinh tế */}
            <div className="mt-7">
              <Link
                href="/menu"
                className="group inline-flex items-center gap-2.5 text-sm font-semibold text-foreground hover:text-primary transition-colors"
              >
                <span className="border-b border-primary/50 pb-0.5 transition-colors group-hover:border-primary">
                  Khám phá thực đơn đặc trưng
                </span>
                <ArrowRight className="size-4 text-primary transition-transform duration-300 group-hover:translate-x-1" />
              </Link>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}


