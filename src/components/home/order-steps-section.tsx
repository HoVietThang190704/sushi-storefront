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
    <section className="double-rule bg-secondary/40 py-14 md:py-20">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        {/* Header gọn: Tiêu đề bên trái, CTA ngang hàng bên phải trên Desktop */}
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-6">
          <div>
            <div className="inline-flex items-center gap-2.5 eyebrow">
              <span className="h-px w-6 bg-primary" />
              <span>Quy Trình Phục Vụ • ご注文の流れ</span>
            </div>
            <h2 className="mt-2 font-serif text-3xl sm:text-4xl md:text-[42px] font-medium tracking-[0.01em] text-foreground">
              Đặt món giao tận nơi trong 3 bước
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

        {/* Băng chuyền kaiten: 3 bước nối bằng đường chấm, số bằng con dấu hanko */}
        <ol className="relative grid grid-cols-1 gap-10 md:grid-cols-3 md:gap-8 pt-4">
          <span aria-hidden className="hidden md:block absolute left-[8%] right-[8%] top-9 border-t-2 border-dotted border-foreground/25" />
          {PROCESS_STEPS.map((item, idx) => {
            const Icon = item.icon;
            return (
              <li key={item.step} className={"relative flex md:flex-col md:items-center md:text-center gap-5 "}>
                <span className="hanko !text-lg !px-3 !py-2.5 shrink-0 z-10 seal-pop" style={{ animationDelay: idx * 120 + "ms" }}>
                  {["壱", "弐", "参"][idx]}
                </span>
                <div>
                  <p className="text-xs text-muted-foreground tracking-wide">{item.duration}</p>
                  <h3 className="mt-1 flex md:justify-center items-center gap-2 font-serif text-xl sm:text-2xl font-medium text-foreground">
                    <Icon className="size-4 text-primary stroke-[1.75] shrink-0" />
                    {item.title}
                  </h3>
                  <p className="mt-2 max-w-xs text-sm leading-relaxed text-muted-foreground">{item.description}</p>
                </div>
              </li>
            );
          })}
        </ol>
      </div>
    </section>
  );
}



