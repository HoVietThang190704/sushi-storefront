import * as React from "react";
import { cn } from "@/lib/utils";

interface SushiEmptyStateProps {
  title: string;
  description?: string;
  kanji?: string;
  variant?: "empty" | "error";
  action?: React.ReactNode;
  className?: string;
}

/** Minh họa đĩa sushi & đôi đũa vẽ nét mảnh phong cách Nhật Bản cho trạng thái rỗng / lỗi */
export function SushiEmptyState({
  title,
  description,
  kanji = "空",
  variant = "empty",
  action,
  className,
}: SushiEmptyStateProps) {
  return (
    <div
      className={cn(
        "mx-auto max-w-md rounded-md border px-6 py-10 sm:px-8 sm:py-12 text-center soft-card",
        variant === "error"
          ? "border-destructive/35 bg-destructive/[0.04]"
          : "border-border/70",
        className
      )}
    >
      <div className="relative mx-auto flex size-20 items-center justify-center">
        <svg
          viewBox="0 0 96 96"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          className={cn(
            "size-20",
            variant === "error" ? "text-destructive/80" : "text-foreground/75"
          )}
          aria-hidden="true"
        >
          <rect
            x="12"
            y="34"
            width="72"
            height="36"
            rx="4"
            stroke="currentColor"
            strokeWidth="1.6"
          />
          <rect
            x="17"
            y="39"
            width="62"
            height="26"
            rx="2"
            stroke="currentColor"
            strokeWidth="1"
            strokeDasharray="3 3"
            opacity="0.45"
          />
          <path
            d="M35 55 C35 46, 61 46, 61 55 C61 59, 35 59, 35 55 Z"
            stroke="currentColor"
            strokeWidth="1.5"
          />
          <path
            d="M37 51 C42 47, 54 47, 59 51"
            stroke="var(--primary)"
            strokeWidth="1.8"
            strokeLinecap="round"
          />
          <line
            x1="20"
            y1="23"
            x2="78"
            y2="18"
            stroke="currentColor"
            strokeWidth="1.5"
            strokeLinecap="round"
          />
          <line
            x1="20"
            y1="28"
            x2="78"
            y2="25"
            stroke="currentColor"
            strokeWidth="1.5"
            strokeLinecap="round"
          />
          <rect
            x="64"
            y="24"
            width="8"
            height="4"
            rx="1"
            fill="var(--primary)"
            opacity="0.75"
          />
        </svg>
        <span
          aria-hidden="true"
          className="hanko absolute -right-1 bottom-1 !text-[10px] !px-1.5 !py-1"
        >
          {kanji}
        </span>
      </div>

      <h3
        className={cn(
          "mt-4 font-serif text-lg sm:text-xl font-semibold",
          variant === "error" ? "text-destructive" : "text-foreground"
        )}
      >
        {title}
      </h3>
      {description && (
        <p className="mt-2 text-xs sm:text-sm leading-relaxed text-muted-foreground">
          {description}
        </p>
      )}
      {action && <div className="mt-5 flex justify-center">{action}</div>}
    </div>
  );
}
