import Link from "next/link";
import { ShoppingBag, MapPin, Truck, ArrowRight } from "lucide-react";

const PROCESS_STEPS = [
  {
    step: "STEP 01",
    duration: "~1 phút",
    icon: ShoppingBag,
    title: "Chọn Món Trực Tuyến",
    description:
      "Duyệt Nigiri, Sashimi, Roll hoặc Combo yêu thích và thêm nhanh vào giỏ hàng.",
  },
  {
    step: "STEP 02",
    duration: "Tự động định tuyến",
    icon: MapPin,
    title: "Chọn Khu Vực Giao Hàng",
    description:
      "Nhập địa chỉ tại TP.HCM, hệ thống chọn chi nhánh gần nhất và báo phí ship minh bạch.",
  },
  {
    step: "STEP 03",
    duration: "30–45 phút",
    icon: Truck,
    title: "Giao Nhanh Chuẩn Lạnh",
    description:
      "Đầu bếp chế biến tươi mới, đóng hộp giữ nhiệt kèm đá gel giao tận tay bạn.",
  },
];

export function OrderStepsSection() {
  return (
    <section className="border-t border-border/60 bg-muted/20 py-9 md:py-12">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        {/* Header gọn: Tiêu đề bên trái, CTA ngang hàng bên phải trên Desktop */}
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-6">
          <div>
            <div className="inline-flex items-center gap-2.5 text-[11px] font-semibold uppercase tracking-[0.2em] text-primary">
              <span className="h-px w-6 bg-primary" />
              <span>Quy Trình Phục Vụ • ご注文の流れ</span>
            </div>
            <h2 className="mt-2 font-serif text-2xl sm:text-3xl font-bold tracking-tight text-foreground">
              Đặt Món Giao Tận Nơi Trong 3 Bước
            </h2>
          </div>

          <Link
            href="/menu"
            className="group inline-flex items-center gap-2 text-sm font-semibold text-foreground hover:text-primary border-b border-primary/50 hover:border-primary pb-1 transition-colors self-start sm:self-auto shrink-0"
          >
            <span>Xem thực đơn &amp; Đặt món</span>
            <ArrowRight className="size-4 text-primary transition-transform duration-300 group-hover:translate-x-1" />
          </Link>
        </div>

        {/* Dải quy trình ngang 3 bước liền mạch */}
        <div className="grid grid-cols-1 md:grid-cols-3 border-y border-border/70 divide-y md:divide-y-0 md:divide-x divide-border/70">
          {PROCESS_STEPS.map((item) => {
            const Icon = item.icon;
            return (
              <div
                key={item.step}
                className="py-5 md:py-6 md:px-6 first:md:pl-0 last:md:pr-0 flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-center justify-between gap-2 text-[11px] font-mono">
                    <span className="font-semibold uppercase tracking-[0.18em] text-primary/85">
                      {item.step}
                    </span>
                    <span className="text-muted-foreground">
                      {item.duration}
                    </span>
                  </div>

                  <div className="mt-3 flex items-center gap-2.5">
                    <Icon className="size-4 text-primary stroke-[1.75] shrink-0" />
                    <h3 className="text-sm sm:text-base font-semibold text-foreground tracking-tight">
                      {item.title}
                    </h3>
                  </div>

                  <p className="mt-1.5 text-xs leading-relaxed text-muted-foreground">
                    {item.description}
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
