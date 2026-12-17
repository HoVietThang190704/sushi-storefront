"use client";

import * as React from "react";
import Link from "next/link";
import { ChevronRight } from "lucide-react";
import { cn } from "@/lib/utils";

export interface HubRowProps {
  icon: React.ComponentType<{ className?: string }>;
  label: string;
  hint?: string;
  badge?: string | number;
  valueLabel?: string;
  href?: string;
  onClick?: () => void;
  danger?: boolean;
  disabled?: boolean;
}

/** Một dòng thao tác trong danh sách Tài khoản (dạng app mobile: icon – nhãn – gợi ý – badge – mũi tên) */
export function HubRow({
  icon: Icon,
  label,
  hint,
  badge,
  valueLabel,
  href,
  onClick,
  danger,
  disabled,
}: HubRowProps) {
  const content = (
    <>
      <span
        className={cn(
          "flex size-9 shrink-0 items-center justify-center rounded-sm border",
          danger
            ? "border-destructive/25 bg-destructive/8 text-destructive"
            : "border-border/75 bg-secondary/55 text-primary"
        )}
      >
        <Icon className={cn("size-[18px]", danger && disabled && "animate-spin")} />
      </span>

      <span className="min-w-0 flex-1 text-left">
        <span
          className={cn(
            "block truncate text-[14.5px] font-medium leading-tight",
            danger ? "text-destructive" : "text-foreground"
          )}
        >
          {label}
        </span>
        {hint && (
          <span className="mt-0.5 block truncate text-xs text-muted-foreground">
            {hint}
          </span>
        )}
      </span>

      {valueLabel && (
        <span className="shrink-0 rounded-sm border border-border/80 bg-secondary/50 px-2 py-0.5 text-[11px] font-medium text-muted-foreground">
          {valueLabel}
        </span>
      )}

      {badge !== undefined && badge !== 0 && badge !== "0" && (
        <span className="flex min-w-5 h-5 items-center justify-center rounded-full bg-primary px-1.5 text-[11px] font-bold leading-none text-primary-foreground tabular-nums shrink-0">
          {badge}
        </span>
      )}

      {!danger && (
        <ChevronRight className="size-4 shrink-0 text-muted-foreground/65" />
      )}
    </>
  );

  const className =
    "flex w-full min-h-[54px] items-center gap-3 px-3.5 py-2.5 text-left transition-colors active:bg-secondary/70 hover:bg-secondary/40 disabled:opacity-60 cursor-pointer";

  if (href) {
    if (href.startsWith("tel:")) {
      return (
        <a href={href} className={className}>
          {content}
        </a>
      );
    }
    return (
      <Link href={href} className={className}>
        {content}
      </Link>
    );
  }

  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      className={className}
    >
      {content}
    </button>
  );
}

/** Nhóm các HubRow có tiêu đề nhỏ phía trên, viền khung kiểu thẻ giấy */
export function HubGroup({
  title,
  children,
}: {
  title?: string;
  children: React.ReactNode;
}) {
  return (
    <section>
      {title && (
        <h2 className="mb-1.5 px-1 text-[11px] font-semibold uppercase tracking-[0.16em] text-muted-foreground">
          {title}
        </h2>
      )}
      <div className="overflow-hidden rounded-sm border border-border/80 bg-card divide-y divide-border/60 soft-card">
        {children}
      </div>
    </section>
  );
}
