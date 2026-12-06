"use client";

import * as React from "react";
import Link from "next/link";
import {
  AlertCircle,
  ArrowRight,
  BookMarked,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  Edit3,
  FileText,
  HomeIcon,
  Loader2,
  LogIn,
  Mail,
  MapPin,
  Phone,
  Sparkles,
  Store,
  Truck,
  User,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  formatPrice,
  type CustomerAddress,
  type CustomerProfile,
  type ShippingCalculationResult,
  type WardLocationItem,
} from "@/lib/api";
import { cn } from "@/lib/utils";

export interface CheckoutDeliveryStepProps {
  isAuthenticated: boolean;
  hasInitialized: boolean;
  customer: CustomerProfile | null;
  savedAddresses: CustomerAddress[];
  activeSavedAddress: CustomerAddress | null;
  isAddressBookPickerOpen: boolean;
  onToggleAddressBookPicker: () => void;
  onSelectSavedAddress: (addr: CustomerAddress) => void;
  customerName: string;
  onChangeCustomerName: (value: string) => void;
  customerPhone: string;
  onChangeCustomerPhone: (value: string) => void;
  customerEmail: string;
  onChangeCustomerEmail: (value: string) => void;
  streetAddress: string;
  onChangeStreetAddress: (value: string) => void;
  note: string;
  onChangeNote: (value: string) => void;
  selectedWard: string;
  currentWardInfo?: WardLocationItem | null;
  calculatingFee: boolean;
  shippingCalc: ShippingCalculationResult | null;
  onOpenAddressModal: () => void;
  onOpenBranchModal: () => void;
  onSubmit: (e: React.FormEvent) => void;
}

export function CheckoutDeliveryStep({
  isAuthenticated,
  hasInitialized,
  customer,
  savedAddresses,
  activeSavedAddress,
  isAddressBookPickerOpen,
  onToggleAddressBookPicker,
  onSelectSavedAddress,
  customerName,
  onChangeCustomerName,
  customerPhone,
  onChangeCustomerPhone,
  customerEmail,
  onChangeCustomerEmail,
  streetAddress,
  onChangeStreetAddress,
  note,
  onChangeNote,
  selectedWard,
  currentWardInfo,
  calculatingFee,
  shippingCalc,
  onOpenAddressModal,
  onOpenBranchModal,
  onSubmit,
}: CheckoutDeliveryStepProps) {
  return (
    <form onSubmit={onSubmit} className="space-y-4 sm:space-y-6">
      <div className="rounded-2xl border border-border/80 bg-card p-4 sm:p-7 shadow-xs space-y-4 sm:space-y-5">
        <div className="pb-3 sm:pb-4 border-b border-border/60 flex items-center justify-between gap-3">
          <div>
            <h2 className="font-bold text-base sm:text-lg font-serif text-foreground">
              Thông tin người nhận
            </h2>
            <p className="text-xs text-muted-foreground mt-0.5 hidden sm:block">
              Phục vụ giao hàng nhanh trong phạm vi khu vực TP. Hồ Chí Minh
            </p>
          </div>
          <Badge
            variant="outline"
            className="bg-primary/5 text-primary border-primary/20 shrink-0 text-3xs sm:text-[11px] gap-1 font-medium"
          >
            <Truck className="size-3" />
            <span>Giao tận nơi</span>
          </Badge>
        </div>

        {/* Sổ địa chỉ thành viên hoặc gợi ý đăng nhập */}
        {isAuthenticated && customer ? (
          <div className="rounded-xl border border-primary/20 bg-primary/5 p-3 sm:p-3.5 space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2 min-w-0">
                <Sparkles className="size-4 text-primary shrink-0" />
                <p className="text-xs text-foreground truncate">
                  Thành viên:{" "}
                  <strong className="font-semibold">{customer.fullName}</strong>
                </p>
              </div>
              {savedAddresses.length > 0 ? (
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={onToggleAddressBookPicker}
                  className="h-7.5 px-2.5 text-xs font-semibold border-primary/30 text-primary hover:bg-primary/10 rounded-lg gap-1.5"
                >
                  <BookMarked className="size-3.5" />
                  <span>Sổ địa chỉ của tôi ({savedAddresses.length})</span>
                  <ChevronDown
                    className={cn(
                      "size-3.5 transition-transform",
                      isAddressBookPickerOpen && "rotate-180",
                    )}
                  />
                </Button>
              ) : (
                <Link
                  href="/account?tab=addresses"
                  className="text-xs font-medium text-primary hover:underline underline-offset-4"
                >
                  + Lưu vào sổ địa chỉ
                </Link>
              )}
            </div>

            {isAddressBookPickerOpen && savedAddresses.length > 0 && (
              <div className="space-y-1.5 pt-1 border-t border-primary/15">
                {savedAddresses.map((addr) => {
                  const isSelected = activeSavedAddress?.id === addr.id;
                  return (
                    <button
                      key={addr.id}
                      type="button"
                      onClick={() => onSelectSavedAddress(addr)}
                      className={cn(
                        "w-full text-left rounded-lg border p-2.5 transition-colors flex items-start justify-between gap-2.5",
                        isSelected
                          ? "border-primary bg-background shadow-2xs"
                          : "border-border/70 bg-background/80 hover:border-primary/40 hover:bg-background",
                      )}
                    >
                      <div className="min-w-0 space-y-0.5">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="text-xs font-semibold text-foreground">
                            {addr.label}
                          </span>
                          {addr.isDefault && (
                            <Badge
                              variant="secondary"
                              className="bg-primary/10 text-primary border border-primary/20 text-[10px] px-1.5 py-0"
                            >
                              Mặc định
                            </Badge>
                          )}
                        </div>
                        <p className="text-[11px] font-medium text-foreground/90">
                          {addr.recipientName} • {addr.recipientPhone}
                        </p>
                        <p className="text-[11px] text-muted-foreground truncate">
                          {[addr.address, addr.ward, addr.district]
                            .filter(Boolean)
                            .join(", ")}
                        </p>
                      </div>
                      {isSelected && (
                        <CheckCircle2 className="size-4 text-primary shrink-0 mt-0.5" />
                      )}
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        ) : hasInitialized ? (
          <div className="rounded-lg border border-border/80 border-l-2 border-l-primary/70 bg-muted/25 px-3.5 py-2.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
            <p className="text-xs text-muted-foreground leading-relaxed">
              Bạn có tài khoản thành viên? Đăng nhập để chọn nhanh sổ địa chỉ —
              hoặc điền trực tiếp bên dưới như{" "}
              <span className="font-semibold text-foreground">
                Khách vãng lai
              </span>
              .{" "}
              <Link
                href="/account?mode=register&redirect=/checkout"
                className="font-medium text-primary underline-offset-4 hover:underline"
              >
                Tạo tài khoản
              </Link>
            </p>
            <Button
              asChild
              variant="outline"
              size="sm"
              className="h-8 px-3.5 text-xs font-semibold rounded-full border-primary/30 text-primary hover:bg-primary/10 shrink-0 self-start sm:self-auto"
            >
              <Link href="/account?mode=login&redirect=/checkout">
                <LogIn className="mr-1.5 size-3.5" />
                <span>Đăng nhập</span>
              </Link>
            </Button>
          </div>
        ) : null}

        {/* Họ tên và SĐT */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 sm:gap-4">
          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-foreground flex items-center gap-1">
              <User className="size-3.5 text-muted-foreground" />
              <span>Họ và tên người nhận</span>
              <span className="text-destructive">*</span>
            </label>
            <Input
              type="text"
              required
              placeholder="Nguyễn Văn A"
              value={customerName}
              onChange={(e) => onChangeCustomerName(e.target.value)}
              className="rounded-xl h-11 text-base sm:text-sm"
            />
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-foreground flex items-center gap-1">
              <Phone className="size-3.5 text-muted-foreground" />
              <span>Số điện thoại nhận hàng</span>
              <span className="text-destructive">*</span>
            </label>
            <Input
              type="tel"
              required
              placeholder="0912 345 678"
              value={customerPhone}
              onChange={(e) => onChangeCustomerPhone(e.target.value)}
              className="rounded-xl h-11 text-base sm:text-sm"
            />
          </div>
        </div>

        {/* Chọn Phường/Xã */}
        <div className="space-y-1.5 pt-1">
          <label className="text-xs font-semibold text-foreground flex items-center gap-1">
            <MapPin className="size-3.5 text-primary" />
            <span>Khu vực giao hàng (Phường / Xã TP.HCM)</span>
            <span className="text-destructive">*</span>
          </label>

          {!selectedWard ? (
            <button
              type="button"
              onClick={onOpenAddressModal}
              className="w-full text-left p-3.5 sm:p-4 rounded-xl border border-dashed border-primary/40 bg-primary/5 hover:bg-primary/10 active:scale-[0.99] transition-all flex items-center justify-between group"
            >
              <div className="flex items-center gap-3">
                <div className="size-9 rounded-xl bg-primary/10 text-primary flex items-center justify-center shrink-0">
                  <MapPin className="size-4.5" />
                </div>
                <div>
                  <p className="text-sm font-semibold text-foreground group-hover:text-primary transition-colors">
                    Chọn Phường / Xã nhận hàng
                  </p>
                  <p className="text-xs text-muted-foreground mt-0.5">
                    Tìm theo tên mới hoặc tên phường/quận cũ
                  </p>
                </div>
              </div>
              <ChevronRight className="size-4 text-muted-foreground group-hover:text-primary transition-colors shrink-0" />
            </button>
          ) : (
            <div className="p-3 sm:p-3.5 rounded-xl border border-border/80 bg-muted/20 flex items-center justify-between gap-3 transition-colors hover:border-primary/40">
              <div className="flex items-start gap-2.5 min-w-0">
                <div className="size-8 rounded-lg bg-primary/10 text-primary flex items-center justify-center shrink-0 mt-0.5">
                  <MapPin className="size-4" />
                </div>
                <div className="min-w-0 space-y-0.5">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="text-sm font-bold text-foreground">
                      {selectedWard}
                    </span>
                    {currentWardInfo?.isSupported ? (
                      <Badge
                        variant="secondary"
                        className="bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 text-3xs font-semibold border-emerald-500/20"
                      >
                        Có giao hàng
                      </Badge>
                    ) : (
                      <Badge variant="destructive" className="text-3xs font-semibold">
                        Chưa hỗ trợ
                      </Badge>
                    )}
                  </div>
                  {currentWardInfo?.district && (
                    <p className="text-xs text-muted-foreground truncate">
                      {currentWardInfo.district}
                      {currentWardInfo.formerWards && (
                        <span className="text-muted-foreground/75 font-normal">
                          {" "}
                          • Cũ: {currentWardInfo.formerWards}
                        </span>
                      )}
                    </p>
                  )}
                </div>
              </div>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={onOpenAddressModal}
                className="h-8 text-xs font-semibold text-primary border-primary/30 hover:bg-primary/10 px-2.5 shrink-0 rounded-lg"
              >
                <Edit3 className="size-3 mr-1" />
                <span>Đổi</span>
              </Button>
            </div>
          )}
        </div>

        {/* Chi nhánh phục vụ & Phí ship */}
        {selectedWard && (
          <div className="transition-all">
            {calculatingFee ? (
              <div className="flex items-center gap-2 text-muted-foreground py-2 text-xs">
                <Loader2 className="size-4 animate-spin text-primary" />
                <span>
                  Đang kiểm tra chi nhánh phục vụ và tính phí giao hàng...
                </span>
              </div>
            ) : currentWardInfo && !currentWardInfo.isSupported ? (
              <div className="rounded-xl bg-amber-500/10 border border-amber-500/25 p-3 sm:p-3.5 space-y-1 text-xs">
                <div className="flex items-center gap-2 text-amber-800 dark:text-amber-300 font-semibold">
                  <AlertCircle className="size-4 shrink-0" />
                  <span>Khu vực này hiện chưa được hỗ trợ giao tận nơi</span>
                </div>
                <p className="text-2xs text-muted-foreground leading-relaxed pl-6">
                  <strong>{selectedWard}</strong> nằm ngoài bán kính phục vụ của
                  Hanbi Sushi. Quý khách vui lòng chọn địa chỉ lân cận hoặc đặt
                  nhận tại quầy (Take Away).
                </p>
              </div>
            ) : shippingCalc ? (
              <div className="rounded-xl bg-primary/5 border border-primary/20 p-3 sm:p-3.5 space-y-2 text-xs">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5 font-medium text-foreground min-w-0">
                    <Store className="size-3.5 text-primary shrink-0" />
                    <span className="shrink-0">Chi nhánh giao:</span>
                    <span
                      className="font-semibold text-primary truncate"
                      title={shippingCalc.branch?.name}
                    >
                      {shippingCalc.branch?.name}
                    </span>
                  </div>
                  <div className="flex items-center gap-1 font-mono font-bold text-primary text-sm shrink-0">
                    <span>{formatPrice(shippingCalc.fee)}</span>
                  </div>
                </div>

                {currentWardInfo &&
                  currentWardInfo.supportedBranches.length > 1 && (
                    <div className="pt-2 border-t border-primary/10 flex items-center justify-between gap-2 text-2xs">
                      <span className="text-muted-foreground shrink-0">
                        {currentWardInfo.supportedBranches.length} chi nhánh có
                        thể giao tới đây:
                      </span>
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={onOpenBranchModal}
                        className="h-7 px-2.5 text-2xs font-semibold text-primary border-primary/30 hover:bg-primary/10 rounded-lg shrink-0 gap-1 active:scale-95 transition-all"
                      >
                        <span>Đổi chi nhánh</span>
                        <ChevronRight className="size-3" />
                      </Button>
                    </div>
                  )}
              </div>
            ) : (
              <div className="flex items-center gap-2 text-destructive font-medium py-1 text-xs">
                <AlertCircle className="size-4 shrink-0" />
                <span>Không tìm thấy thông tin phục vụ cho khu vực này.</span>
              </div>
            )}
          </div>
        )}

        {/* Địa chỉ chi tiết */}
        <div className="space-y-1.5">
          <label className="text-xs font-semibold text-foreground flex items-center gap-1">
            <HomeIcon className="size-3.5 text-muted-foreground" />
            <span>Số nhà, tên đường, tòa nhà/căn hộ</span>
            <span className="text-destructive">*</span>
          </label>
          <Input
            type="text"
            required
            placeholder="Ví dụ: 123/4 Nguyễn Trãi, Chung cư Flora, Tầng 5"
            value={streetAddress}
            onChange={(e) => onChangeStreetAddress(e.target.value)}
            className="rounded-xl h-11 text-base sm:text-sm"
          />
        </div>

        <div className="space-y-1.5">
          <label className="text-xs font-semibold text-foreground flex items-center gap-1">
            <Mail className="size-3.5 text-muted-foreground" />
            <span>Email (Tùy chọn, để nhận hóa đơn điện tử)</span>
          </label>
          <Input
            type="email"
            placeholder="email@example.com"
            value={customerEmail}
            onChange={(e) => onChangeCustomerEmail(e.target.value)}
            className="rounded-xl h-11 text-base sm:text-sm"
          />
        </div>

        <div className="space-y-1.5 pt-1">
          <label className="text-xs font-semibold text-foreground flex items-center gap-1">
            <FileText className="size-3.5 text-muted-foreground" />
            <span>Ghi chú giao hàng &amp; bảo quản món</span>
          </label>
          <Textarea
            placeholder="Ví dụ: Giao lên tầng 3, gọi trước khi đến, đóng gói gừng riêng..."
            value={note}
            onChange={(e) => onChangeNote(e.target.value)}
            rows={2}
            className="rounded-xl resize-none text-base sm:text-sm"
          />
        </div>
      </div>

      <Button
        type="submit"
        size="lg"
        disabled={
          !shippingCalc ||
          calculatingFee ||
          (currentWardInfo ? !currentWardInfo.isSupported : false)
        }
        className="w-full h-12.5 rounded-xl text-sm sm:text-base font-semibold gap-2 shadow-md shadow-primary/20 hover:shadow-lg hover:shadow-primary/30 active:scale-[0.99] transition-all"
      >
        {currentWardInfo && !currentWardInfo.isSupported ? (
          <span>Khu vực chưa hỗ trợ giao hàng</span>
        ) : (
          <>
            <span>Tiếp tục chọn thanh toán</span>
            <ArrowRight className="size-4" />
          </>
        )}
      </Button>
    </form>
  );
}
