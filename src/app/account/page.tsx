import { Suspense } from "react";
import type { Metadata } from "next";
import { Loader2 } from "lucide-react";
import { AccountView } from "@/components/account/account-view";

export const metadata: Metadata = {
  title: "Tài Khoản Thành Viên | Hanbi Sushi",
  description:
    "Quản lý thông tin cá nhân, sổ địa chỉ giao hàng và lịch sử đơn hàng tại Hanbi Sushi.",
};

export default function AccountPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-[70vh] flex items-center justify-center bg-background text-muted-foreground gap-2.5">
          <Loader2 className="size-5 animate-spin text-primary" />
          <span className="text-sm">Đang tải thông tin tài khoản...</span>
        </div>
      }
    >
      <AccountView />
    </Suspense>
  );
}
