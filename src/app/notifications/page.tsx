import type { Metadata } from "next";
import { NotificationsView } from "@/components/notifications/notifications-view";

export const metadata: Metadata = {
  title: "Thông Báo | Hanbi Sushi",
  description: "Thông báo đơn hàng và ưu đãi từ Hanbi Sushi.",
};

export default function NotificationsPage() {
  return <NotificationsView />;
}
