"use client";

import * as React from "react";
import {
  ArrowRight,
  FileText,
  HomeIcon,
  Mail,
  Phone,
  Truck,
  User,
} from "lucide-react";
import { CheckoutAccountBanner } from "@/components/checkout/checkout-account-banner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { DeliveryLocationCard } from "@/components/location/delivery-location-card";
import { DeliveryWardField } from "@/components/location/delivery-ward-field";
import {
  type CustomerAddress,
  type CustomerProfile,
  type ShippingCalculationResult,
} from "@/lib/api";
import type { Coordinates } from "@/lib/geo/coords";
import type { BranchWithGeo } from "@/lib/geo/types";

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
  calculatingFee: boolean;
  shippingCalc: ShippingCalculationResult | null;
  branchesWithGeo: BranchWithGeo[];
  selectedBranchId?: string;
  userCoords?: Coordinates | null;
  onOpenBranchPicker: () => void;
  selectedWard: string;
  selectedDistrict: string;
  wardSupported?: boolean;
  onOpenWardPicker: () => void;
  onSubmit: (e: React.FormEvent) => void;
}

function StepBadge({ step }: { step: string }) {
  return (
    <span className="font-mono text-xs font-bold text-primary bg-primary/10 px-2 py-0.5 rounded shrink-0">
      {step}
    </span>
  );
}

function SectionHeading({
  step,
  title,
  description,
}: {
  step: string;
  title: string;
  description?: string;
}) {
  return (
    <div className="flex items-center gap-2.5 min-w-0">
      <StepBadge step={step} />
      <div className="min-w-0">
        <h2 className="font-bold text-base sm:text-lg font-serif text-foreground truncate">
          {title}
        </h2>
        {description && (
          <p className="text-xs text-muted-foreground">{description}</p>
        )}
      </div>
    </div>
  );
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
  calculatingFee,
  shippingCalc,
  branchesWithGeo,
  selectedBranchId,
  userCoords,
  onOpenBranchPicker,
  selectedWard,
  selectedDistrict,
  wardSupported,
  onOpenWardPicker,
  onSubmit,
}: CheckoutDeliveryStepProps) {
  return (
    <form onSubmit={onSubmit} className="space-y-4 sm:space-y-5">
      <CheckoutAccountBanner
        isAuthenticated={isAuthenticated}
        hasInitialized={hasInitialized}
        customer={customer}
        savedAddresses={savedAddresses}
        activeSavedAddress={activeSavedAddress}
        isAddressBookPickerOpen={isAddressBookPickerOpen}
        onToggleAddressBookPicker={onToggleAddressBookPicker}
        onSelectSavedAddress={onSelectSavedAddress}
      />

      {/* SECTION 01: THÔNG TIN NGƯỜI NHẬN */}
      <section className="rounded-lg border border-border/80 bg-card p-4 sm:p-6 shadow-xs space-y-4">
        <div className="pb-3 border-b border-border/60 flex items-center justify-between gap-3">
          <SectionHeading step="01" title="Thông tin người nhận" />
          <Badge
            variant="outline"
            className="bg-primary/5 text-primary border-primary/20 shrink-0 text-3xs sm:text-xs gap-1 font-medium"
          >
            <Truck className="size-3" />
            <span>Giao tận nơi</span>
          </Badge>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 sm:gap-4">
          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-foreground flex items-center gap-1.5">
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
              className="rounded-md h-11 text-base sm:text-sm"
            />
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-foreground flex items-center gap-1.5">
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
              className="rounded-md h-11 text-base sm:text-sm"
            />
          </div>
        </div>

        <div className="space-y-1.5">
          <label className="text-xs font-semibold text-foreground flex items-center gap-1.5">
            <Mail className="size-3.5 text-muted-foreground" />
            <span>Email (Tùy chọn, để nhận hóa đơn điện tử)</span>
          </label>
          <Input
            type="email"
            placeholder="email@example.com"
            value={customerEmail}
            onChange={(e) => onChangeCustomerEmail(e.target.value)}
            className="rounded-md h-11 text-base sm:text-sm"
          />
        </div>
      </section>

      {/* SECTION 02: CHI NHÁNH CỬA HÀNG & ĐỊA CHỈ NHẬN */}
      <section className="rounded-lg border border-border/80 bg-card p-4 sm:p-6 shadow-xs space-y-4">
        <div className="pb-3 border-b border-border/60">
          <SectionHeading
            step="02"
            title="Chi nhánh cửa hàng & Địa chỉ nhận"
            description="Chọn chi nhánh cửa hàng và nhập địa chỉ nhận món"
          />
        </div>

        <DeliveryLocationCard
          mode="checkout"
          calculatingFee={calculatingFee}
          shippingCalc={shippingCalc}
          branchesWithGeo={branchesWithGeo}
          selectedBranchId={selectedBranchId}
          userCoords={userCoords}
          onOpenBranchPicker={onOpenBranchPicker}
        />

        <DeliveryWardField
          ward={selectedWard}
          district={selectedDistrict}
          isSupported={wardSupported}
          onOpenWardPicker={onOpenWardPicker}
        />

        <div className="space-y-1.5 pt-1">
          <label className="text-xs font-semibold text-foreground flex items-center gap-1.5">
            <HomeIcon className="size-3.5 text-muted-foreground" />
            <span>Số nhà, tên đường, tòa nhà / căn hộ</span>
            <span className="text-destructive">*</span>
          </label>
          <Input
            type="text"
            required
            placeholder="Ví dụ: 123/4 Nguyễn Trãi, Chung cư Flora, Tầng 5"
            value={streetAddress}
            onChange={(e) => onChangeStreetAddress(e.target.value)}
            aria-describedby="checkout-street-hint"
            className="rounded-md h-11 text-base sm:text-sm"
          />
          <p id="checkout-street-hint" className="text-2xs text-muted-foreground leading-relaxed">
            Vui lòng ghi rõ số nhà, hẻm, tên đường, tòa nhà / căn hộ để shipper giao đúng chỗ.
          </p>
        </div>
      </section>

      {/* SECTION 03: GHI CHÚ GIAO HÀNG */}
      <section className="rounded-lg border border-border/80 bg-card p-4 sm:p-6 shadow-xs space-y-3">
        <div className="flex items-center gap-2.5">
          <StepBadge step="03" />
          <label
            htmlFor="checkout-delivery-note"
            className="font-bold text-sm sm:text-base font-serif text-foreground flex items-center gap-1.5"
          >
            <FileText className="size-4 text-muted-foreground" />
            <span>Ghi chú giao hàng &amp; bảo quản món</span>
          </label>
        </div>
        <Textarea
          id="checkout-delivery-note"
          placeholder="Ví dụ: Giao lên tầng 3, gọi trước khi đến, đóng gói gừng riêng..."
          value={note}
          onChange={(e) => onChangeNote(e.target.value)}
          rows={2}
          className="rounded-md resize-none text-base sm:text-sm"
        />
      </section>

      <Button
        type="submit"
        size="lg"
        disabled={!shippingCalc || calculatingFee}
        className="w-full h-12.5 rounded-md text-sm sm:text-base font-semibold gap-2 shadow-md shadow-primary/20 hover:shadow-lg hover:shadow-primary/30 active:scale-[0.99] transition-all"
      >
        <span>Tiếp tục chọn thanh toán</span>
        <ArrowRight className="size-4" />
      </Button>
    </form>
  );
}
