"use client";

import * as React from "react";
import { Check, Monitor, Moon, Sun } from "lucide-react";
import { useTheme } from "next-themes";
import { cn } from "@/lib/utils";
/**
 * 1. Màn hình tùy chọn Giao diện Sáng / Tối / Tự động theo thiết bị
 */
export function AppearancePanel() {
  const { theme, setTheme, resolvedTheme } = useTheme();
  const isMounted = React.useSyncExternalStore(
    () => () => {},
    () => true,
    () => false
  );

  const selectedTheme = isMounted ? (theme ?? "system") : "system";
  const effectiveTheme = isMounted ? (resolvedTheme ?? "light") : "light";

  const modes: Array<{
    id: "light" | "dark" | "system";
    title: string;
    description: string;
    icon: React.ComponentType<{ className?: string }>;
    previewBg: string;
    previewCard: string;
    previewLine: string;
    previewAccent: string;
  }> = [
    {
      id: "light",
      title: "Chế độ Sáng (Giấy Washi)",
      description: "Nền giấy kem ấm dịu mắt, rõ nét khi xem thực đơn ban ngày.",
      icon: Sun,
      previewBg: "bg-[#f8f4ec] border-[#dfd6c7]",
      previewCard: "bg-[#fdfbf7] border-[#e5ddd0]",
      previewLine: "bg-[#433931]/70",
      previewAccent: "bg-[#b92b27]",
    },
    {
      id: "dark",
      title: "Chế độ Tối (Mực than trầm)",
      description: "Tông nền tối sang trọng, giảm mỏi mắt khi đặt món buổi tối.",
      icon: Moon,
      previewBg: "bg-[#151210] border-[#2e2723]",
      previewCard: "bg-[#1f1b18] border-[#342c27]",
      previewLine: "bg-[#e8e0d5]/75",
      previewAccent: "bg-[#d9463e]",
    },
    {
      id: "system",
      title: "Tự động theo thiết bị",
      description: "Tự đồng bộ giao diện Sáng hoặc Tối theo cài đặt máy của bạn.",
      icon: Monitor,
      previewBg:
        "bg-gradient-to-r from-[#f8f4ec] from-50% to-[#151210] to-50% border-border",
      previewCard: "bg-card/90 border-border",
      previewLine: "bg-foreground/70",
      previewAccent: "bg-primary",
    },
  ];

  return (
    <div className="space-y-4">
      <div className="rounded-sm border border-border/80 bg-card p-5 soft-card">
        <div className="mb-4">
          <h2 className="font-serif text-lg sm:text-xl font-semibold text-foreground">
            Giao diện hiển thị
          </h2>
          <p className="mt-0.5 text-xs sm:text-sm text-muted-foreground">
            Chọn tông màu hiển thị phù hợp nhất với thói quen sử dụng của bạn.
            {isMounted && (
              <>
                {" "}
                Hiện đang hiển thị tông{" "}
                <strong className="font-medium text-foreground">
                  {effectiveTheme === "dark" ? "Tối" : "Sáng"}
                </strong>
                .
              </>
            )}
          </p>
        </div>

        <div className="grid gap-3 sm:grid-cols-3">
          {modes.map((mode) => {
            const Icon = mode.icon;
            const isSelected = selectedTheme === mode.id;

            return (
              <button
                key={mode.id}
                type="button"
                onClick={() => setTheme(mode.id)}
                aria-pressed={isSelected}
                className={cn(
                  "group relative flex flex-col justify-between rounded-sm border p-3.5 text-left transition-all cursor-pointer",
                  isSelected
                    ? "border-primary bg-primary/[0.04] ring-1 ring-primary/35"
                    : "border-border/80 bg-background/60 hover:border-primary/40 hover:bg-secondary/35"
                )}
              >
                {/* Khung mô phỏng mini */}
                <div
                  aria-hidden="true"
                  className={cn(
                    "mb-3 h-16 w-full rounded-[3px] border p-2.5 flex flex-col justify-between",
                    mode.previewBg
                  )}
                >
                  <div className="flex items-center justify-between">
                    <span
                      className={cn("h-2 w-10 rounded-xs", mode.previewAccent)}
                    />
                    <span className="size-2.5 rounded-full bg-amber-400/80" />
                  </div>
                  <div
                    className={cn(
                      "rounded-[2px] border px-2 py-1.5 space-y-1",
                      mode.previewCard
                    )}
                  >
                    <span
                      className={cn("block h-1.5 w-3/4 rounded-xs", mode.previewLine)}
                    />
                  </div>
                </div>

                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 text-sm font-semibold text-foreground">
                      <Icon className="size-4 text-primary shrink-0" />
                      <span>{mode.title}</span>
                    </span>
                    {isSelected && (
                      <span className="flex size-5 shrink-0 items-center justify-center rounded-full bg-primary text-primary-foreground">
                        <Check className="size-3 stroke-[2.5]" />
                      </span>
                    )}
                  </div>
                  <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
                    {mode.description}
                  </p>
                </div>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
