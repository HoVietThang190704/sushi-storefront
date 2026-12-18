"use client";

import * as React from "react";
import Link from "next/link";
import { Calendar, ArrowUpRight } from "lucide-react";
import { SafeImage } from "@/components/ui/safe-image";
import { useStoreConfig } from "@/hooks/use-store-config";

interface NewsItem {
  id: string;
  title: string;
  date: string;
  tag: string;
  image: string;
  summary: string;
}

const NEWS_LIST: NewsItem[] = [
  {
    id: "1",
    title: "Bí mật vị Umami: Chìa khoá tạo nên hương vị sushi trọn vẹn",
    date: "16.10.2026",
    tag: "Văn hoá ẩm thực",
    image:
      "https://images.unsplash.com/photo-1579584425555-c3ce17fd4351?auto=format&fit=crop&w=1200&q=85",
    summary:
      "Khám phá sự phối hợp tinh tế giữa tảo bẹ Kombu, cá ngừ bào Katsuobushi và nước tương lên men truyền thống.",
  },
  {
    id: "2",
    title: "Sanma & Cá thu dao Nhật Bản: Tinh hoa hải sản mùa thu",
    date: "17.09.2026",
    tag: "Mùa nguyên liệu",
    image:
      "https://images.unsplash.com/photo-1563245372-f21724e3856d?auto=format&fit=crop&w=800&q=80",
    summary:
      "Mùa cá béo nhất trong năm được tuyển chọn trực tiếp và phục vụ trong các set sashimi đặc biệt của tháng.",
  },
  {
    id: "3",
    title: "Ưu đãi đặt trước Take Away: Tiết kiệm 15% cho đơn hàng online",
    date: "14.08.2026",
    tag: "Khuyến mãi",
    image:
      "https://images.unsplash.com/photo-1557872943-16a5ac26437e?auto=format&fit=crop&w=800&q=80",
    summary:
      "Đặt trước tiện lợi trên website, không chờ đợi tại quầy và nhận ngay ưu đãi đặc quyền cho thành viên.",
  },
];

export function CulinaryNewsSection() {
  const { culinaryNews } = useStoreConfig();

  const isMounted = React.useSyncExternalStore(
    () => () => {},
    () => true,
    () => false
  );

  const displayNews = React.useMemo<NewsItem[]>(() => {
    if (
      !isMounted ||
      !Array.isArray(culinaryNews) ||
      culinaryNews.length === 0
    ) {
      return NEWS_LIST;
    }

    const activePosts = culinaryNews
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
        id: item.id || `news-${idx}`,
        title: item.title.trim(),
        date: item.date?.trim() || "",
        tag: item.tag?.trim() || "Tin tức",
        image: item.imageUrl.trim(),
        summary: item.summary?.trim() || "",
      }));

    return activePosts.length > 0 ? activePosts : NEWS_LIST;
  }, [culinaryNews, isMounted]);

  return (
    <section className="py-14 md:py-20 bg-background store-surface double-rule">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        {/* Header */}
        <div className="flex flex-col items-start justify-between gap-4 md:flex-row md:items-end border-b border-border/60 pb-6">
          <div>
            <div className="eyebrow inline-flex items-center gap-2">
              <span className="h-0.5 w-6 bg-primary" />
              <span>CÂU CHUYỆN & CẬP NHẬT</span>
            </div>
            <h2 className="mt-2 font-serif text-3xl font-medium tracking-[0.01em] text-foreground sm:text-4xl md:text-5xl">
              Tin tức &amp; Khuyến mãi
            </h2>
            <p className="mt-1.5 text-xs sm:text-sm text-muted-foreground">
              Chia sẻ câu chuyện văn hóa ẩm thực Nhật Bản và các chương trình ưu đãi mới nhất.
            </p>
          </div>

          <Link
            href="/menu"
            className="group inline-flex items-center gap-1.5 border-b border-primary/50 pb-0.5 text-sm font-medium text-foreground hover:border-primary hover:text-primary transition-colors shrink-0"
          >
            <span>Khám phá thực đơn</span>
            <ArrowUpRight className="size-4 text-primary transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
          </Link>
        </div>

        {/* Articles Grid */}
        <div className="mt-8 grid grid-cols-1 md:grid-cols-3 gap-6 lg:gap-8">
          {displayNews.map((post, postIdx) => (
            <article
              key={post.id}
              className={"img-zoom soft-card group flex flex-col overflow-hidden rounded-sm transition-all hover:border-primary/40 " + (postIdx === 0 ? "md:col-span-2 md:row-span-2" : "")}
            >
              {/* Image Frame */}
              <div className={"relative w-full overflow-hidden bg-muted " + (postIdx === 0 ? "aspect-[16/10] md:aspect-auto md:flex-1 md:min-h-[320px]" : "aspect-[16/10]")}>
                <SafeImage
                  src={post.image}
                  alt={post.title}
                  fill
                  sizes="(max-width: 768px) 100vw, 33vw"
                  className="object-cover object-center transition-transform duration-500 group-hover:scale-105"
                  fallbackSrc="/images/placeholder-dish.svg"
                  fallbackText="Hình ảnh bài viết đang cập nhật"
                />
                <span className="absolute top-3 left-3 rounded-sm bg-background/95 px-2.5 py-1 text-xs font-medium text-foreground shadow-xs z-10">
                  {post.tag}
                </span>
              </div>

              {/* Text Body */}
              <div className={"flex flex-col justify-between p-5 " + (postIdx === 0 ? "flex-none" : "flex-1")}>
                <div>
                  <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
                    <Calendar className="size-3.5" />
                    <span>{post.date}</span>
                  </div>
                  <h3 className="mt-2 font-serif text-xl sm:text-2xl font-medium text-foreground leading-snug group-hover:text-primary transition-colors">
                    {post.title}
                  </h3>
                  <p className="mt-2 text-sm text-muted-foreground leading-relaxed line-clamp-3">
                    {post.summary}
                  </p>
                </div>
              </div>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}



