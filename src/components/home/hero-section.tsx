"use client";

import * as React from "react";
import Image from "next/image";
import { ChevronDown } from "lucide-react";
import { cn } from "@/lib/utils";
import { useStoreConfig } from "@/hooks/use-store-config";

interface HeroSlide {
  id: string;
  image: string;
  alt: string;
  leadTitle: string;
  highlightTitle: string;
  description: string;
  kanjiWatermark: string[];
}

const DEFAULT_HERO_SLIDES: HeroSlide[] = [
  {
    id: "authentic-sushi",
    image:
      "https://images.unsplash.com/photo-1579871494447-9811cf80d66c?auto=format&fit=crop&w=1600&q=85",
    alt: "Authentic Japanese Sushi",
    leadTitle: "Hương vị tinh tế của",
    highlightTitle: "Ẩm thực Sushi Nhật Bản",
    description:
      "Thưởng thức nghệ thuật sushi tươi ngon từ nguồn hải sản cao cấp nhập khẩu chính gốc. Chế biến mới mỗi khi đặt, giữ trọn tinh hoa ẩm thực xứ Phù Tang.",
    kanjiWatermark: ["伝統", "江戸", "寿司"],
  },
  {
    id: "premium-sashimi",
    image:
      "https://images.unsplash.com/photo-1534482421-64566f976cfa?auto=format&fit=crop&w=1600&q=85",
    alt: "Fresh Premium Sashimi Platter",
    leadTitle: "Tuyệt tác tươi ngon từ",
    highlightTitle: "Sashimi Hải Sản Thượng Hạng",
    description:
      "Cá hồi Na Uy béo ngậy, cá ngừ đại dương và sò điệp Hokkaido được tuyển chọn mới mỗi sáng, cắt lát chuẩn kỹ thuật giữ trọn vị ngọt nguyên bản.",
    kanjiWatermark: ["新鮮", "極上", "刺身"],
  },
  {
    id: "artisan-nigiri",
    image:
      "https://images.unsplash.com/photo-1579584425555-c3ce17fd4351?auto=format&fit=crop&w=1600&q=85",
    alt: "Handcrafted Nigiri Sushi",
    leadTitle: "Tâm huyết nghệ nhân trong",
    highlightTitle: "Từng Tuyệt Phẩm Nigiri",
    description:
      "Sự hòa quyện giữa hạt gạo Nhật dẻo thơm trộn giấm ủ truyền thống cùng kỹ nghệ nắm sushi chuẩn mực của đội ngũ bếp lành nghề.",
    kanjiWatermark: ["職人", "匠技", "握り"],
  },
  {
    id: "signature-combo",
    image:
      "https://images.unsplash.com/photo-1611143669185-af224c5e3252?auto=format&fit=crop&w=1600&q=85",
    alt: "Japanese Sushi Combo Box",
    leadTitle: "Trọn vẹn bữa tiệc cùng",
    highlightTitle: "Khay Combo Tươi Lạnh Tận Nơi",
    description:
      "Bài trí cân đối theo triết lý ngũ sắc Nhật Bản, đóng hộp giữ nhiệt kèm đá gel chuyên dụng giúp món giao đến tay luôn tươi như tại quầy.",
    kanjiWatermark: ["彩り", "特選", "盛合"],
  },
];

const SLIDE_INTERVAL_MS = 8000;

function isNextImageDomainWhitelisted(url: string): boolean {
  if (url.startsWith("/")) return true;
  try {
    const parsed = new URL(url);
    return (
      parsed.hostname === "res.cloudinary.com" ||
      parsed.hostname === "images.unsplash.com"
    );
  } catch {
    return false;
  }
}

export function HeroSection() {
  const { heroBanners } = useStoreConfig();
  const [activeIndex, setActiveIndex] = React.useState(0);

  const isMounted = React.useSyncExternalStore(
    () => () => {},
    () => true,
    () => false
  );

  const slides = React.useMemo<HeroSlide[]>(() => {
    if (!isMounted || !Array.isArray(heroBanners) || heroBanners.length === 0) {
      return DEFAULT_HERO_SLIDES;
    }

    const activeAdminSlides = heroBanners
      .filter(
        (item) =>
          item.isActive !== false &&
          item.imageUrl?.trim() &&
          (item.imageUrl.trim().startsWith("/") ||
            item.imageUrl.trim().startsWith("http://") ||
            item.imageUrl.trim().startsWith("https://"))
      )
      .map((item, idx) => {
        const kanjiTokens = (item.kanjiWatermark || "")
          .trim()
          .split(/\s+/)
          .filter(Boolean);

        return {
          id: item.id || `admin-banner-${idx}`,
          image: item.imageUrl.trim(),
          alt:
            item.highlightTitle?.trim() ||
            item.leadTitle?.trim() ||
            `Hanbi Sushi Banner ${idx + 1}`,
          leadTitle: item.leadTitle?.trim() || "",
          highlightTitle: item.highlightTitle?.trim() || "",
          description: item.description?.trim() || "",
          kanjiWatermark: kanjiTokens,
        };
      });

    return activeAdminSlides.length > 0 ? activeAdminSlides : DEFAULT_HERO_SLIDES;
  }, [heroBanners, isMounted]);

  const safeActiveIndex = slides.length > 0 ? activeIndex % slides.length : 0;

  // Chỉ tải ảnh cho slide hiện tại lúc mở trang, sau đó tải sẵn slide kế tiếp khi rảnh
  const [renderedSlideIndices, setRenderedSlideIndices] = React.useState<number[]>([0]);
  if (!renderedSlideIndices.includes(safeActiveIndex)) {
    setRenderedSlideIndices((prev) =>
      prev.includes(safeActiveIndex) ? prev : [...prev, safeActiveIndex]
    );
  }

  React.useEffect(() => {
    if (slides.length <= 1) return;
    const nextIdx = (safeActiveIndex + 1) % slides.length;
    const timer = setTimeout(() => {
      setRenderedSlideIndices((prev) =>
        prev.includes(nextIdx) ? prev : [...prev, nextIdx]
      );
    }, 1500);
    return () => clearTimeout(timer);
  }, [safeActiveIndex, slides.length]);

  const scrollToNextSection = React.useCallback(() => {
    const targetElement = document.getElementById("brand-story");
    if (!targetElement) return;
    const prefersReducedMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches;
    const behavior = prefersReducedMotion ? "auto" : "smooth";
    const scroller = targetElement.closest<HTMLElement>("[data-pager-scroll]");
    if (scroller) {
      // Trong ViewPager mobile: chỉ cuộn khung của tab, tránh scrollIntoView làm lệch layout
      const top =
        targetElement.getBoundingClientRect().top -
        scroller.getBoundingClientRect().top +
        scroller.scrollTop;
      scroller.scrollTo({ top, behavior });
      return;
    }
    targetElement.scrollIntoView({ behavior });
  }, []);

  React.useEffect(() => {
    if (slides.length <= 1) return;

    const prefersReducedMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches;
    if (prefersReducedMotion) return;

    const timer = setInterval(() => {
      if (document.visibilityState === "visible") {
        setActiveIndex((prev) => (prev + 1) % slides.length);
      }
    }, SLIDE_INTERVAL_MS);

    return () => clearInterval(timer);
  }, [safeActiveIndex, slides.length]);


  return (
    <section className="relative overflow-hidden border-b border-amber-500/20 bg-[#151210] text-stone-100">
      <div className="pointer-events-none absolute inset-0 z-0 overflow-hidden" aria-hidden="true">
        {slides.map((slide, index) => {
          const isActive = index === safeActiveIndex;
          if (!renderedSlideIndices.includes(index) && !isActive) return null;
          const isWhitelisted = isNextImageDomainWhitelisted(slide.image);
          return (
            <div
              key={`bg-${slide.id}`}
              className={cn(
                "absolute inset-0 transition-opacity duration-1000 ease-in-out",
                isActive ? "opacity-55" : "opacity-0"
              )}
            >
              <Image
                src={slide.image}
                alt=""
                fill
                quality={60}
                priority={index === 0}
                unoptimized={!isWhitelisted}
                sizes="100vw"
                className="object-cover object-center scale-105 blur-[3px] brightness-90 saturate-105"
              />
            </div>
          );
        })}
        <div className="absolute inset-0 bg-gradient-to-r from-[#120f0d]/84 via-[#120f0d]/56 to-[#120f0d]/30" />
        <div className="absolute inset-0 bg-gradient-to-t from-[#120f0d]/82 via-transparent to-[#120f0d]/38" />
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_75%_35%,rgba(195,60,38,0.16),transparent_60%)]" />
      </div>

      <div className="relative z-10 mx-auto w-full max-w-7xl px-4 pt-5 pb-6 sm:px-6 sm:pt-8 sm:pb-8 lg:px-8 lg:pt-8 lg:pb-6">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
          <div className="lg:col-span-7 order-2 lg:order-1">

            <div className="grid grid-cols-1 grid-rows-1 max-w-3xl">
              {slides.map((slide, index) => {
                const isActive = index === safeActiveIndex;
                const hasText =
                  Boolean(slide.leadTitle) ||
                  Boolean(slide.highlightTitle) ||
                  Boolean(slide.description);

                return (
                  <div
                    key={slide.id}
                    aria-hidden={!isActive}
                    className={cn(
                      "col-start-1 row-start-1 will-change-[opacity,transform] transform-gpu transition-all duration-700 ease-out motion-reduce:transition-none",
                      isActive
                        ? "opacity-100 translate-y-0 pointer-events-auto"
                        : "opacity-0 translate-y-2 pointer-events-none select-none"
                    )}
                  >
                    {hasText && (
                      <>
                        {(slide.leadTitle || slide.highlightTitle) && (
                          <h1 className="font-serif text-3xl sm:text-4xl md:text-5xl lg:text-[60px] xl:text-[66px] font-medium tracking-[0.01em] text-stone-50 leading-[1.15]">
                            {slide.leadTitle && (
                              <>
                                {slide.leadTitle}{" "}
                                {slide.highlightTitle && (
                                  <br className="hidden sm:inline" />
                                )}
                              </>
                            )}
                            {slide.highlightTitle && (
                              <span className="italic font-normal text-amber-100">
                                {slide.highlightTitle}
                              </span>
                            )}
                          </h1>
                        )}

                        {slide.description && (
                          <p className="mt-5 max-w-xl text-sm sm:text-base leading-relaxed text-stone-300/90">
                            {slide.description}
                          </p>
                        )}
                      </>
                    )}
                  </div>
                );
              })}
            </div>


            {slides.length > 1 && (
              <div className="mt-7 sm:mt-9 flex items-center gap-4">
                <span className="font-mono text-xs lg:text-sm tracking-widest text-amber-200/85 tabular-nums">
                  {String(safeActiveIndex + 1).padStart(2, "0")} /{" "}
                  {String(slides.length).padStart(2, "0")}
                </span>
                <div
                  className="flex items-center gap-2"
                  role="tablist"
                  aria-label="Chọn slide giới thiệu"
                >
                  {slides.map((slide, index) => {
                    const isActive = index === safeActiveIndex;
                    return (
                      <button
                        key={slide.id}
                        type="button"
                        role="tab"
                        aria-selected={isActive}
                        aria-label={`Chuyển đến slide ${index + 1}: ${slide.highlightTitle || slide.alt}`}
                        onClick={() => setActiveIndex(index)}
                        className={cn(
                          "h-1.5 rounded-full transition-all duration-500 cursor-pointer min-h-0",
                          isActive
                            ? "w-10 bg-primary shadow-sm shadow-primary/50"
                            : "w-3 bg-stone-500/50 hover:bg-stone-300/80"
                        )}
                      />
                    );
                  })}
                </div>
              </div>
            )}
          </div>

          <div className="lg:col-span-5 order-1 lg:order-2 relative">
            <div className="relative mx-auto max-w-xl lg:max-w-none">
              <div
                aria-hidden="true"
                className="hidden sm:block pointer-events-none absolute -top-3 -right-3 bottom-4 left-4 rounded-sm border border-amber-200/25"
              />

              <div className="relative aspect-[16/9] sm:aspect-[16/10] lg:aspect-[10/11] lg:max-h-[490px] w-full overflow-hidden rounded-sm border border-white/15 bg-stone-900 shadow-2xl shadow-black/50">
                {slides.map((slide, index) => {
                  const isActive = index === safeActiveIndex;
                  if (!renderedSlideIndices.includes(index) && !isActive) return null;
                  const isWhitelisted = isNextImageDomainWhitelisted(slide.image);
                  return (
                    <div
                      key={`frame-${slide.id}`}
                      aria-hidden={!isActive}
                      className={cn(
                        "absolute inset-0 transition-opacity duration-1000 ease-in-out",
                        isActive ? "opacity-100 z-1" : "opacity-0 z-0 pointer-events-none"
                      )}
                    >
                      <Image
                        src={slide.image}
                        alt={slide.alt}
                        fill
                        priority={index === 0}
                        decoding="async"
                        unoptimized={!isWhitelisted}
                        sizes="(max-width: 1024px) 100vw, 42vw"
                        className={cn(
                          "object-cover object-center transform-gpu transition-transform duration-[7000ms] ease-out motion-reduce:transition-none",
                          isActive ? "scale-[1.03]" : "scale-100"
                        )}
                      />
                    </div>
                  );
                })}
          
              </div>

              <div
                className="pointer-events-none hidden xl:grid grid-cols-1 grid-rows-1 absolute right-3 top-4 z-20 select-none"
                aria-hidden="true"
              >
                {slides.map((slide, index) => {
                  const isActive = index === safeActiveIndex;
                  return (
                    <div
                      key={`kanji-${slide.id}`}
                      className={cn(
                        "col-start-1 row-start-1 flex flex-col items-center gap-1.5 rounded-sm bg-black/65 border border-amber-200/20 px-2.5 py-3 text-amber-100/90 font-jp text-base tracking-[0.2em] transition-opacity duration-700",
                        isActive && slide.kanjiWatermark.length > 0
                          ? "opacity-100"
                          : "opacity-0"
                      )}
                    >
                      {slide.kanjiWatermark.map((kanji, kIdx) => (
                        <span key={`${slide.id}-k-${kIdx}`}>{kanji}</span>
                      ))}
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </div>

        <div className="mt-5 sm:mt-7 flex items-center justify-center text-xs sm:text-sm text-stone-200">
          
          <button
            type="button"
            onClick={scrollToNextSection}
            className="inline-flex flex-col items-center gap-1 text-xs font-medium tracking-[0.24em] uppercase text-stone-200/90 hover:text-amber-200 transition-colors cursor-pointer shrink-0 min-h-0"
            aria-label="Cuộn xuống xem câu chuyện và thực đơn"
          >
            <span>Khám phá</span>
            <ChevronDown className="size-4 animate-bounce text-amber-200/80" />
          </button>
        </div>
      </div>
    </section>
  );
}






