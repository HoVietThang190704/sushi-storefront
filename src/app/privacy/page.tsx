import type { Metadata } from "next";
import { LegalPageShell } from "@/components/legal/legal-page-shell";
import {
  buildLegalMetadata,
  fetchStoreConfigServer,
} from "@/lib/store-config-server";

export async function generateMetadata(): Promise<Metadata> {
  return buildLegalMetadata(
    "Chính Sách Bảo Vệ Dữ Liệu Cá Nhân",
    "Thông tin minh bạch về việc thu thập, xử lý, lưu trữ và bảo vệ dữ liệu cá nhân của khách hàng theo Luật Bảo vệ dữ liệu cá nhân Việt Nam."
  );
}

export default async function PrivacyPolicyPage() {
  const initialStoreConfig = await fetchStoreConfigServer();

  return (
    <LegalPageShell
      activePath="/privacy"
      eyebrow="Tuân thủ Luật Bảo vệ Dữ liệu Cá nhân (Luật số 91/2025/QH15)"
      title="Chính Sách Bảo Vệ Dữ Liệu Cá Nhân"
      subtitle="Có hiệu lực áp dụng từ ngày 01/01/2026 đối với mọi giao dịch đặt món và tài khoản khách hàng trên hệ thống."
      initialStoreConfig={initialStoreConfig}
    />
  );
}
