import { Bell } from "lucide-react";
import { SushiEmptyState } from "@/components/ui/sushi-empty-state";

export function NotificationsView() {
  return (
    <div className="min-h-[70vh] bg-background store-surface text-foreground">
      <header className="relative border-b border-border/70 bg-gradient-to-b from-muted/35 via-muted/10 to-transparent py-3.5 sm:py-6">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 flex items-end justify-between gap-4">
          <div className="min-w-0">
            <h1 className="flex items-center gap-2 font-serif text-2xl sm:text-4xl font-semibold text-foreground">
              <Bell className="size-5 sm:size-7 text-primary shrink-0" aria-hidden="true" />
              <span>Thông báo</span>
            </h1>
            <p className="mt-1 text-xs sm:text-sm text-muted-foreground">
              Cập nhật trạng thái đơn hàng và ưu đãi từ Hanbi Sushi.
            </p>
          </div>

          <span
            aria-hidden="true"
            className="shrink-0 select-none border-l border-primary/35 pl-2.5 font-jp text-xs sm:text-sm tracking-[0.32em] text-primary/80"
            style={{ writingMode: "vertical-rl" }}
          >
            お知らせ
          </span>
        </div>
      </header>

      <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 sm:py-16 lg:px-8">
        <SushiEmptyState
          kanji="開"
          title="Tính năng đang phát triển"
          description="Thông báo về đơn hàng và ưu đãi của Hanbi Sushi sẽ sớm có mặt tại đây. Cảm ơn bạn đã kiên nhẫn chờ đợi!"
        />
      </div>
    </div>
  );
}
