"use client";

import * as React from "react";
import { useRouter, useSearchParams } from "next/navigation";
import {
  ChevronDown,
  ChevronRight,
  ChevronUp,
  RefreshCw,
  Search,
} from "lucide-react";
import { toast } from "sonner";
import { PageHeader } from "@/components/layout/page-header";
import { CancelOrderModal } from "@/components/track-order/cancel-order-modal";
import { TrackOrderResult } from "@/components/track-order/track-order-result";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useOrderRealtime } from "@/hooks/use-order-realtime";
import { useStoreConfig } from "@/hooks/use-store-config";
import {
  cancelGuestOrder,
  formatPrice,
  trackOrder,
  type TrackOrderResponse,
} from "@/lib/api";
import {
  getRecentOrderToken,
  removeRecentOrder,
  useRecentOrders,
  type RecentOrderLocal,
} from "@/lib/recent-orders";

export function TrackOrderView() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const { contactPhone, contactPhoneTel } = useStoreConfig();

  const queryCode = searchParams.get("code") || "";
  const queryToken = searchParams.get("token") || "";
  const queryPhone = searchParams.get("phone") || "";

  const [inputCode, setInputCode] = React.useState(queryCode);
  const [inputPhone, setInputPhone] = React.useState(queryPhone);

  const [order, setOrder] = React.useState<TrackOrderResponse | null>(null);
  const [activeToken, setActiveToken] = React.useState<string>(queryToken);
  const [loading, setLoading] = React.useState(false);
  const [refreshing, setRefreshing] = React.useState(false);
  const [copied, setCopied] = React.useState(false);
  const [showSearchForm, setShowSearchForm] = React.useState(false);

  const recentOrders = useRecentOrders();

  const [showCancelModal, setShowCancelModal] = React.useState(false);
  const [cancelReason, setCancelReason] = React.useState("");
  const [isCancelling, setIsCancelling] = React.useState(false);

  const executeTrack = React.useCallback(
    async (
      codeToTrack: string,
      tokenToTrack?: string,
      phoneToTrack?: string,
      isSilent = false,
    ) => {
      const cleanCode = codeToTrack.trim();
      if (!cleanCode) {
        if (!isSilent) toast.error("Vui lòng nhập mã đơn hàng");
        return;
      }

      const token = tokenToTrack?.trim() || getRecentOrderToken(cleanCode);
      const phone = phoneToTrack?.trim();

      if (!token && !phone) {
        if (!isSilent) {
          toast.error(
            "Vui lòng nhập Số điện thoại đã đặt hàng để xác thực đơn",
          );
        }
        return;
      }

      if (isSilent) {
        setRefreshing(true);
      } else {
        setLoading(true);
      }

      try {
        const data = await trackOrder(
          cleanCode,
          token || undefined,
          phone || undefined,
        );
        setOrder(data);
        setShowSearchForm(false);
        setActiveToken(token || "");
        if (!isSilent) {
          toast.success("Đã tìm thấy thông tin đơn hàng!");
        }
      } catch (err) {
        const msg =
          err instanceof Error
            ? err.message
            : "Không tìm thấy thông tin đơn hàng";
        if (token) {
          removeRecentOrder(cleanCode);
        }
        if (!isSilent) toast.error(msg);
        setOrder(null);
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [],
  );

  // Tự động tra cứu nếu URL có sẵn code và token/phone
  React.useEffect(() => {
    if (!queryCode || (!queryToken && !queryPhone)) return;
    let active = true;

    async function autoTrack() {
      const token = queryToken?.trim() || getRecentOrderToken(queryCode);

      try {
        const data = await trackOrder(
          queryCode.trim(),
          token,
          queryPhone?.trim(),
        );
        if (active) {
          setOrder(data);
          setShowSearchForm(false);
          setInputCode(data.code);
          if (data.customerPhone) {
            setInputPhone(data.customerPhone);
          }
          setActiveToken(token || "");
        }
      } catch {
        if (active) {
          if (token) {
            removeRecentOrder(queryCode.trim());
          }
          setOrder(null);
        }
      }
    }

    void autoTrack();
    return () => {
      active = false;
    };
  }, [queryCode, queryToken, queryPhone]);

  useOrderRealtime({
    orderCode: order?.code,
    trackingTicket: order?.trackingTicket,
    status: order?.status,
    onOrderUpdated: () => {
      if (!order?.code) return;
      void executeTrack(
        order.code,
        activeToken || undefined,
        inputPhone || queryPhone || undefined,
        true,
      );
    },
  });

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const params = new URLSearchParams();
    if (inputCode.trim()) params.set("code", inputCode.trim());
    if (inputPhone.trim()) params.set("phone", inputPhone.trim());

    router.replace(`/track-order?${params.toString()}`);
    void executeTrack(inputCode, undefined, inputPhone, false);
  };

  const handleSelectRecentOrder = (recent: RecentOrderLocal) => {
    setInputCode(recent.code);
    setInputPhone("");
    const params = new URLSearchParams({ code: recent.code });
    if (recent.token) {
      params.set("token", recent.token);
    }
    router.replace(`/track-order?${params.toString()}`);
    void executeTrack(recent.code, recent.token, undefined, false);
  };

  const handleCopyCode = async (code: string) => {
    try {
      await navigator.clipboard.writeText(code);
    } catch {
      toast.error("Không thể sao chép. Vui lòng sao chép thủ công.");
      return;
    }
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
    toast.success("Đã sao chép mã đơn hàng!");
  };

  const handleCancelOrder = async () => {
    if (!order) return;
    if (!activeToken) {
      toast.error(
        `Bạn đang tra cứu bằng số điện thoại. Để hủy đơn, vui lòng mở lại thiết bị hoặc liên hệ hotline ${contactPhone}.`,
      );
      return;
    }

    setIsCancelling(true);
    try {
      await cancelGuestOrder(
        order.code,
        activeToken,
        cancelReason.trim() || "Khách hàng tự hủy trên web",
      );
      toast.success("Đã hủy đơn hàng thành công");
      setShowCancelModal(false);
      void executeTrack(order.code, activeToken, undefined, true);
    } catch (err) {
      console.error("Cancel order error:", err);
      const msg =
        err instanceof Error ? err.message : "Không thể hủy đơn hàng";
      toast.error(msg);
    } finally {
      setIsCancelling(false);
    }
  };

  return (
    <div className="min-h-screen bg-background store-surface text-foreground pb-32 sm:pb-24">
      <PageHeader
        breadcrumbs={[{ label: "Tra cứu đơn hàng" }]}
        eyebrow="THEO DÕI ĐƠN HÀNG • ご注文状況"
        mobileTitle="Tra cứu đơn hàng"
        title="Tra Cứu & Theo Dõi Đơn Hàng"
        description={
          order
            ? "Theo dõi trạng thái chế biến tại bếp và hành trình giao hàng theo thời gian thực."
            : "Chọn đơn vừa đặt bên dưới hoặc nhập mã đơn kèm số điện thoại nhận hàng để kiểm tra."
        }
        showDescriptionOnMobile
      />

      <div className="mx-auto max-w-xl px-4 sm:px-6 pt-6 sm:pt-10">
        {/* ĐƠN HÀNG GẦN ĐÂY */}
        {recentOrders.length > 0 && !order && (
          <div className="mb-6 rounded-sm border border-border/80 bg-card overflow-hidden soft-card">
            <div className="px-4 py-2.5 border-b border-dashed border-border bg-secondary/40 flex items-center justify-between">
              <span className="font-serif text-sm font-semibold text-foreground">
                Đơn đặt gần đây
              </span>
              <span className="text-xs text-muted-foreground">
                {recentOrders.length} đơn
              </span>
            </div>
            <div className="divide-y divide-dashed divide-border">
              {recentOrders.map((ro) => (
                <button
                  key={ro.code}
                  type="button"
                  onClick={() => handleSelectRecentOrder(ro)}
                  className="w-full px-4 py-3 hover:bg-secondary/40 text-left transition-colors flex items-center justify-between gap-3 group cursor-pointer"
                >
                  <div className="min-w-0">
                    <span className="font-mono text-xs sm:text-sm font-semibold text-foreground group-hover:text-primary transition-colors block truncate">
                      {ro.code}
                    </span>
                    {ro.createdAt && (
                      <span className="text-xs text-muted-foreground block mt-0.5">
                        {new Date(ro.createdAt).toLocaleString("vi-VN", {
                          hour: "2-digit",
                          minute: "2-digit",
                          day: "2-digit",
                          month: "2-digit",
                        })}
                      </span>
                    )}
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    {ro.totalAmount && (
                      <span className="text-xs sm:text-sm font-semibold text-foreground">
                        {formatPrice(ro.totalAmount)}
                      </span>
                    )}
                    <ChevronRight className="size-4 text-muted-foreground group-hover:text-foreground group-hover:translate-x-0.5 transition-all" />
                  </div>
                </button>
              ))}
            </div>
          </div>
        )}

        {/* THANH TRA CỨU ĐƠN KHÁC KHI ĐANG XEM ĐƠN */}
        {order && (
          <div className="mb-4 px-4 py-2.5 rounded-sm border border-border/80 border-l-2 border-l-primary bg-card flex items-center justify-between text-xs">
            <div className="flex items-center gap-2 min-w-0">
              <span className="size-2 rounded-full bg-primary shrink-0" />
              <span className="text-muted-foreground truncate">
                Mã đơn:{" "}
                <strong className="font-mono text-foreground font-semibold">
                  {order.code}
                </strong>
              </span>
            </div>
            <button
              type="button"
              onClick={() => setShowSearchForm((prev) => !prev)}
              className="text-xs font-medium text-primary hover:underline flex items-center gap-1 shrink-0 cursor-pointer"
            >
              <span>{showSearchForm ? "Đóng" : "Tra cứu đơn khác"}</span>
              {showSearchForm ? (
                <ChevronUp className="size-3.5" />
              ) : (
                <ChevronDown className="size-3.5" />
              )}
            </button>
          </div>
        )}

        {/* FORM TRA CỨU */}
        {(!order || showSearchForm) && (
          <div className="rounded-sm border border-border/80 bg-card p-4 sm:p-6 mb-8 soft-card">
            <div className="flex items-center pb-3.5 mb-4 border-b border-dashed border-border">
              <h2 className="font-serif text-base sm:text-lg font-semibold text-foreground">
                Nhập thông tin đơn hàng
              </h2>
            </div>
            <form onSubmit={handleSearchSubmit} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div className="space-y-1.5">
                  <Label
                    htmlFor="orderCode"
                    className="text-xs font-medium text-foreground"
                  >
                    Mã đơn hàng
                  </Label>
                  <Input
                    id="orderCode"
                    placeholder="ORD-2026..."
                    value={inputCode}
                    onChange={(e) => setInputCode(e.target.value)}
                    className="h-10 font-mono uppercase rounded-sm text-xs sm:text-sm"
                    required
                  />
                </div>

                <div className="space-y-1.5">
                  <Label
                    htmlFor="customerPhone"
                    className="text-xs font-medium text-foreground"
                  >
                    Số điện thoại nhận hàng
                  </Label>
                  <Input
                    id="customerPhone"
                    type="tel"
                    placeholder="0901 234 567"
                    value={inputPhone}
                    onChange={(e) => setInputPhone(e.target.value)}
                    className="h-10 rounded-sm text-xs sm:text-sm"
                  />
                </div>
              </div>

              <Button
                type="submit"
                disabled={loading}
                className="w-full h-11 rounded-sm text-sm font-semibold tracking-wide gap-2 shadow-md"
              >
                {loading ? (
                  <>
                    <RefreshCw className="size-4 animate-spin" />
                    <span>Đang kiểm tra...</span>
                  </>
                ) : (
                  <>
                    <Search className="size-4" />
                    <span>Kiểm tra đơn hàng</span>
                  </>
                )}
              </Button>
            </form>
          </div>
        )}

        {/* KẾT QUẢ ĐƠN HÀNG */}
        {order && (
          <TrackOrderResult
            order={order}
            copied={copied}
            refreshing={refreshing}
            contactPhone={contactPhone}
            contactPhoneTel={contactPhoneTel}
            onCopyCode={handleCopyCode}
            onRefresh={() =>
              void executeTrack(
                order.code,
                activeToken || undefined,
                inputPhone || queryPhone || undefined,
                true,
              )
            }
            onOpenCancelModal={() => setShowCancelModal(true)}
          />
        )}
      </div>

      <CancelOrderModal
        isOpen={showCancelModal}
        orderCode={order?.code}
        cancelReason={cancelReason}
        onChangeCancelReason={setCancelReason}
        isCancelling={isCancelling}
        onClose={() => setShowCancelModal(false)}
        onConfirm={() => void handleCancelOrder()}
      />
    </div>
  );
}

