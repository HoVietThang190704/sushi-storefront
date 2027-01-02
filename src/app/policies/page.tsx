import type { Metadata } from "next";
import { LegalPageShell } from "@/components/legal/legal-page-shell";
import {
  buildLegalMetadata,
  fetchStoreConfigServer,
} from "@/lib/store-config-server";

export async function generateMetadata(): Promise<Metadata> {
  return buildLegalMetadata(
    "Chính Sách Vận Chuyển, Thanh Toán & Đổi Trả",
    "Thông tin chi tiết về giao hàng, phương thức thanh toán, hủy đơn và xử lý khiếu nại chất lượng món ăn."
  );
}

export default async function PoliciesPage() {
  const initialStoreConfig = await fetchStoreConfigServer();

  return (
    <LegalPageShell
      activePath="/policies"
      eyebrow="Chính sách bán hàng & Hậu mãi"
      title="Chính Sách Vận Chuyển, Thanh Toán & Đổi Trả"
      subtitle="Cam kết minh bạch chi phí giao nhận, thanh toán và quyền lợi kiểm tra món ăn cho khách hàng."
      initialStoreConfig={initialStoreConfig}
    />
  );
}
