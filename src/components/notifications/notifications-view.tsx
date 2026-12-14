import { Bell } from "lucide-react";
import { SushiEmptyState } from "@/components/ui/sushi-empty-state";

export function NotificationsView() {
  return (
    <div className="min-h-[70vh] bg-background store-surface text-foreground">
      <div className="border-b border-border/70 bg-gradient-to-b from-muted/35 via-muted/10 to-transparent px-4 py-4 sm:py-8">
        <div className="mx-auto max-w-7xl sm:px-6 lg:px-8">
          <span className="jp-label text-[11px] block" aria-hidden="true">お知らせ</span>
          <h1 className="mt-0.5 flex items-center gap-2 font-serif text-2xl sm:text-4xl font-semibold text-foreground">
            <Bell className="size-5 sm:size-7 text-primary" aria-hidden="true" />
            Thông báo
          </h1>
        </div>
      </div>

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
