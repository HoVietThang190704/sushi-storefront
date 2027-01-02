import type { Metadata } from "next";
import { LegalPageShell } from "@/components/legal/legal-page-shell";
import {
  buildLegalMetadata,
  fetchStoreConfigServer,
} from "@/lib/store-config-server";

export async function generateMetadata(): Promise<Metadata> {
  return buildLegalMetadata(
    "Điều Kiện Giao Dịch Chung",
    "Quy chế hoạt động, điều kiện giao kết đơn hàng trực tuyến và quyền nghĩa vụ của các bên."
  );
}

export default async function TermsPage() {
  const initialStoreConfig = await fetchStoreConfigServer();

  return (
    <LegalPageShell
      activePath="/terms"
      eyebrow="Tuân thủ Luật Thương mại điện tử 2025 (Luật số 122/2025/QH15)"
      title="Điều Kiện Giao Dịch Chung"
      subtitle="Áp dụng cho mọi giao dịch đặt món trực tuyến trên nền tảng thương mại điện tử kinh doanh trực tiếp."
      initialStoreConfig={initialStoreConfig}
    />
  );
}
