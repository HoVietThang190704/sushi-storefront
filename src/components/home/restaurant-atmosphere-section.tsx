"use client";

import * as React from "react";
import Link from "next/link";
import { Snowflake, ChefHat, Fish, Clock, Phone, MapPin, ArrowUpRight } from "lucide-react";
import { useStoreConfig } from "@/hooks/use-store-config";
import { SafeImage } from "@/components/ui/safe-image";

const KITCHEN_STANDARDS = [
  {
    kanji: "鮮",
    icon: Fish,
    title: "Hải sản nhập mới mỗi sáng",
    detail:
      "Cá hồi Na Uy tươi nguyên con, cá ngừ đại dương và sò điệp Nhật được lọc phi-lê trực tiếp tại bếp lạnh trước giờ mở cửa.",
  },
  {
    kanji: "匠",
    icon: ChefHat,
    title: "Bếp mở chuẩn kỹ thuật Edomae",
    detail:
      "Cơm dẻo hạt Nhật trộn giấm ủ ở nhiệt độ ấm vừa tay, chỉ bắt đầu nắm nigiri và cắt sashimi ngay khi phiếu bếp xác nhận.",
  },
  {
    kanji: "冷",
    icon: Snowflake,
    title: "Chuỗi lạnh Take-Away khép kín",
    detail:
      "Khay hộp chuyên dụng tách tầng nước tương, gừng hồng, wasabi tươi kèm đá gel giữ chuẩn 4–8°C suốt hành trình giao hàng.",
  },
] as const;

export function RestaurantAtmosphereSection() {
  const { contactPhone, contactPhoneTel, footerConfig } = useStoreConfig();
  const isMounted = React.useSyncExternalStore(
    () => () => {},
    () => true,
    () => false
  );

  const openingHours =
    (isMounted && footerConfig?.openingHours?.trim()) || "10:00 – 22:00 hàng ngày";
  const addressNote =
    (isMounted && footerConfig?.addressNote?.trim()) ||
    "Hệ thống bếp giao nhanh tại TP. Hồ Chí Minh";
  const phone = (isMounted && contactPhone) || "1900 6868";
  const phoneTel = (isMounted && contactPhoneTel) || "19006868";

  return (
    <section className="relative overflow-hidden bg-[#181412] text-stone-100 py-14 sm:py-20 border-y border-amber-500/20">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_15%_20%,rgba(212,168,83,0.10),transparent_45%),radial-gradient(circle_at_85%_80%,rgba(190,55,35,0.12),transparent_45%)]"
      />

      <div className="relative z-10 mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
          <div className="lg:col-span-7 space-y-6">
            <div>
              <p className="eyebrow !text-amber-300/90 flex items-center gap-2.5">
                <span className="h-px w-6 bg-amber-300/70" />
                <span>KHÔNG GIAN BẾP &amp; CHUẨN MỰC · 職人のこだわり</span>
              </p>
              <h2 className="mt-3 font-serif text-3xl sm:text-4xl lg:text-[42px] font-medium tracking-[0.01em] text-stone-50 leading-[1.15]">
                Tinh thần Omotenashi từ quầy bếp đến bàn ăn tại nhà
              </h2>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 sm:gap-5 pt-2">
              {KITCHEN_STANDARDS.map((item) => {
                const Icon = item.icon;
                return (
                  <div
                    key={item.title}
                    className="rounded-sm border border-white/12 bg-white/[0.03] p-4 sm:p-5 flex flex-col justify-between hover:border-amber-300/35 transition-colors"
                  >
                    <div>
                      <div className="flex items-center justify-between">
                        <span className="hanko !text-sm">{item.kanji}</span>
                        <Icon className="size-4 text-amber-300/80" />
                      </div>
                      <h3 className="mt-4 font-serif text-lg font-medium text-stone-50 leading-snug">
                        {item.title}
                      </h3>
                      <p className="mt-2 text-xs sm:text-[13px] leading-relaxed text-stone-300/90">
                        {item.detail}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="lg:col-span-5">
            <div className="overflow-hidden rounded-sm border border-amber-300/20 bg-[#201b18] shadow-2xl shadow-black/40">
              <div className="relative aspect-[16/10] w-full overflow-hidden">
                <SafeImage
                  src="https://images.unsplash.com/photo-1583623025817-d180a2221d0a?auto=format&fit=crop&w=1000&q=85"
                  alt="Nghệ nhân chế biến sushi tươi tại bếp Hanbi Sushi"
                  fill
                  sizes="(max-width: 1024px) 100vw, 40vw"
                  className="object-cover"
                  fallbackSrc="/images/placeholder-dish.svg"
                  fallbackText="Bếp mở Hanbi Sushi"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[#201b18] via-transparent to-black/25" />
                <span className="absolute top-3 right-3 rounded-sm border border-white/20 bg-black/70 px-2.5 py-1 text-xs font-medium text-amber-100">
                  Bếp lạnh 4°C · Made to Order
                </span>
              </div>

              <div className="p-5 sm:p-6 space-y-3.5 text-sm">
                <div className="flex items-center justify-between gap-2 pb-3 border-b border-white/10">
                  <span className="font-serif text-base font-semibold text-stone-50">
                    Thông tin phục vụ trực tuyến
                  </span>
                  <span className="jp-label text-xs text-amber-300/80">営業案内</span>
                </div>

                <div className="space-y-2.5 text-xs sm:text-sm text-stone-300">
                  <div className="flex items-start gap-2.5">
                    <Clock className="size-4 text-amber-300 shrink-0 mt-0.5" />
                    <span suppressHydrationWarning>{openingHours}</span>
                  </div>
                  <div className="flex items-start gap-2.5">
                    <MapPin className="size-4 text-amber-300 shrink-0 mt-0.5" />
                    <span suppressHydrationWarning>{addressNote}</span>
                  </div>
                  <div className="flex items-center justify-between gap-2 pt-2">
                    <a
                      suppressHydrationWarning
                      href={`tel:${phoneTel}`}
                      className="inline-flex items-center gap-2 font-mono font-semibold text-amber-200 hover:text-white transition-colors"
                    >
                      <Phone className="size-4 text-primary" />
                      <span>{phone}</span>
                    </a>
                    <Link
                      href="/menu"
                      className="inline-flex items-center gap-1 text-xs font-semibold text-stone-100 border-b border-primary pb-0.5 hover:text-amber-200 transition-colors"
                    >
                      <span>Đặt món ngay</span>
                      <ArrowUpRight className="size-3.5 text-primary" />
                    </Link>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
