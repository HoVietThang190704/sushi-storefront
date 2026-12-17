import * as React from "react";
import Link from "next/link";
import { ChevronRight, Home as HomeIcon } from "lucide-react";
import { cn } from "@/lib/utils";

export interface BreadcrumbItem {
  label: string;
  href?: string;
  /** Cho phép trang con tự xử lý khi bấm (ví dụ quay lại đúng trạng thái Thực đơn đã lưu) */
  onClick?: (e: React.MouseEvent<HTMLAnchorElement>) => void;
}

interface PageBreadcrumbProps {
  items: BreadcrumbItem[];
  className?: string;
}

/**
 * Thanh điều hướng phân cấp dùng chung toàn Storefront:
 * Luôn bắt đầu bằng "🏠 Trang chủ > ..." đồng nhất kiểu dáng & khoảng cách.
 */
export function PageBreadcrumb({ items, className }: PageBreadcrumbProps) {
  return (
    <nav
      aria-label="Breadcrumb"
      className={cn(
        "flex items-center gap-1.5 text-xs text-muted-foreground flex-wrap",
        className,
      )}
    >
      <Link
        href="/"
        className="inline-flex items-center gap-1 hover:text-foreground transition-colors"
      >
        <HomeIcon className="size-3.5" />
        <span>Trang chủ</span>
      </Link>
      {items.map((item, idx) => {
        const isLast = idx === items.length - 1;
        return (
          <React.Fragment key={`${item.label}-${idx}`}>
            <ChevronRight className="size-3 text-muted-foreground/50 shrink-0" />
            {item.href && !isLast ? (
              <Link
                href={item.href}
                onClick={item.onClick}
                className="hover:text-foreground transition-colors"
              >
                {item.label}
              </Link>
            ) : (
              <span className="font-medium text-foreground truncate max-w-[220px] sm:max-w-xs">
                {item.label}
              </span>
            )}
          </React.Fragment>
        );
      })}
    </nav>
  );
}

/**
 * Dải Breadcrumb mỏng trên Desktop dành cho các trang con (Chi tiết món, Thanh toán)
 * căn thẳng hàng trục max-w-7xl với Logo trên Header.
 */
export function PageBreadcrumbBar({
  items,
  className,
}: PageBreadcrumbProps) {
  return (
    <div
      className={cn(
        "hidden sm:block border-b border-border/70 bg-muted/20 py-3.5",
        className,
      )}
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <PageBreadcrumb items={items} />
      </div>
    </div>
  );
}

export interface PageHeaderProps {
  breadcrumbs: BreadcrumbItem[];
  eyebrow?: string;
  title: React.ReactNode;
  mobileTitle?: React.ReactNode;
  description?: React.ReactNode;
  showDescriptionOnMobile?: boolean;
  action?: React.ReactNode;
  className?: string;
}

/**
 * Khối Tiêu Đề Trang chuẩn của Storefront (Breadcrumb + Nhãn phụ song ngữ + Tiêu đề Serif + Mô tả + Action),
 * căn chuẩn max-w-7xl thẳng tắp với thanh Header & Footer.
 */
export function PageHeader({
  breadcrumbs,
  eyebrow,
  title,
  mobileTitle,
  description,
  showDescriptionOnMobile = false,
  action,
  className,
}: PageHeaderProps) {
  return (
    <div
      className={cn(
        "relative border-b border-border/70 bg-gradient-to-b from-muted/40 via-muted/20 to-transparent py-4 sm:py-10",
        className,
      )}
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <PageBreadcrumb
          items={breadcrumbs}
          className="hidden sm:flex mb-4"
        />

        <div className="flex flex-col md:flex-row md:items-end justify-between gap-3 sm:gap-6">
          <div>
            {eyebrow?.includes("•") && (
              <span
                className="sm:hidden jp-label text-[11px] block mb-0.5"
                aria-hidden="true"
              >
                {eyebrow.split("•").pop()?.trim()}
              </span>
            )}
            {eyebrow && (
              <div className="hidden sm:inline-flex items-center gap-2.5 eyebrow mb-1.5">
                <span className="h-px w-6 bg-primary" />
                <span>{eyebrow}</span>
              </div>
            )}

            <h1 className="font-serif text-2xl sm:text-4xl md:text-[44px] font-medium tracking-[0.01em] leading-[1.15] text-foreground">
              {mobileTitle ? (
                <>
                  <span className="sm:hidden">{mobileTitle}</span>
                  <span className="hidden sm:inline">{title}</span>
                </>
              ) : (
                title
              )}
            </h1>

            {description && (
              <p
                className={cn(
                  "mt-1.5 text-xs sm:text-sm text-muted-foreground max-w-2xl leading-relaxed",
                  !showDescriptionOnMobile && "hidden sm:block",
                )}
              >
                {description}
              </p>
            )}
          </div>

          {action && <div className="w-full md:w-auto shrink-0">{action}</div>}
        </div>
      </div>
    </div>
  );
}
