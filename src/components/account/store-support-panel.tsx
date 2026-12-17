"use client";

import Link from "next/link";
import {
  Clock,
  MapPin,
  PackageCheck,
  Phone,
  Snowflake,
  UtensilsCrossed,
} from "lucide-react";
import { Button, buttonVariants } from "@/components/ui/button";
import { useStoreConfig } from "@/hooks/use-store-config";
import { cn } from "@/lib/utils";
/**
 * 3. Màn hình Thông tin nhà hàng, Giờ mở cửa & Liên hệ hỗ trợ
 */
export function StoreSupportPanel() {
  const {
    contactPhone,
    contactPhoneTel,
    customerOrderingEnabled,
    footerConfig,
  } = useStoreConfig();

  const openingDays = footerConfig?.openingDays?.trim() || "Thứ Hai – Chủ Nhật";
  const openingHours =
    footerConfig?.openingHours?.trim() || "10:00 – 22:00 hàng ngày";
  const closingNote =
    footerConfig?.closingNote?.trim() || "(Nhận đơn giao hàng đến 21:30)";
  const addressNote =
    footerConfig?.addressNote?.trim() ||
    "Giao hàng tận nơi tại các chi nhánh khu vực TP. Hồ Chí Minh";

  return (
    <div className="space-y-4">
      <section className="rounded-sm border border-border/80 bg-card p-5 soft-card space-y-5">
        <div>
          <h2 className="font-serif text-lg sm:text-xl font-semibold text-foreground">
            Thông tin nhà hàng &amp; Hỗ trợ
          </h2>
          <p className="mt-0.5 text-xs sm:text-sm text-muted-foreground">
            Khung giờ hoạt động, quy chuẩn bảo quản lạnh và tổng đài hỗ trợ đơn
            hàng trực tiếp của Hanbi Sushi.
          </p>
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          <div className="rounded-sm border border-border/75 bg-background/60 p-4 space-y-1.5">
            <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-primary">
              <Clock className="size-4 shrink-0" />
              <span>Giờ phục vụ</span>
            </div>
            <p className="text-sm font-semibold text-foreground">
              {openingDays}: {openingHours}
            </p>
            <p className="text-xs text-muted-foreground">{closingNote}</p>
          </div>

          <div className="rounded-sm border border-border/75 bg-background/60 p-4 space-y-1.5">
            <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-primary">
              <MapPin className="size-4 shrink-0" />
              <span>Phạm vi phục vụ</span>
            </div>
            <p className="text-sm font-semibold text-foreground">
              {customerOrderingEnabled
                ? "Đang nhận đặt trực tuyến"
                : "Đặt món qua Hotline"}
            </p>
            <p className="text-xs text-muted-foreground leading-relaxed">
              {addressNote}
            </p>
          </div>

          <div className="rounded-sm border border-border/75 bg-background/60 p-4 space-y-1.5">
            <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-primary">
              <Snowflake className="size-4 shrink-0" />
              <span>Quy chuẩn đóng hộp lạnh</span>
            </div>
            <p className="text-xs text-muted-foreground leading-relaxed">
              Mọi phần sushi &amp; sashimi đều chế biến tươi ngay khi lên đơn,
              đóng khay chuyên biệt kèm đá gel giữ lạnh miễn phí.
            </p>
          </div>

          <div className="rounded-sm border border-border/75 bg-background/60 p-4 space-y-1.5">
            <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-primary">
              <PackageCheck className="size-4 shrink-0" />
              <span>Gia vị dùng kèm</span>
            </div>
            <p className="text-xs text-muted-foreground leading-relaxed">
              Đính kèm đầy đủ nước tương Nhật, wasabi tươi, gừng hồng muối và bộ
              đũa khăn giấy sạch cho từng phần ăn.
            </p>
          </div>
        </div>

        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5 pt-1">
          <a
            href={`tel:${contactPhoneTel}`}
            className={cn(
              buttonVariants({ variant: "default" }),
              "h-11 rounded-sm gap-2 font-semibold px-5"
            )}
          >
            <Phone className="size-4" />
            <span>Gọi Hotline: {contactPhone}</span>
          </a>

          <Button asChild variant="outline" className="h-11 rounded-sm px-5">
            <Link href="/menu">
              <UtensilsCrossed className="mr-2 size-4 text-primary" />
              <span>Xem Thực đơn</span>
            </Link>
          </Button>
        </div>
      </section>
    </div>
  );
}
