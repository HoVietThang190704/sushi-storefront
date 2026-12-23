"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Check, ChevronLeft, Phone, ShoppingBag } from "lucide-react";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { WardPickerModal } from "@/components/location/ward-picker-modal";
import { CheckoutDeliveryStep } from "@/components/checkout/checkout-delivery-step";
import {
  CheckoutDesktopSummary,
  CheckoutMobileSummary,
} from "@/components/checkout/checkout-order-summary";
import { CheckoutPaymentStep } from "@/components/checkout/checkout-payment-step";
import { BranchPickerModal } from "@/components/location/branch-picker-modal";
import { PageBreadcrumbBar } from "@/components/layout/page-header";
import { Button, buttonVariants } from "@/components/ui/button";
import { VIETNAM_PHONE_REGEX } from "@/config/site.config";
import { useAuth } from "@/hooks/use-auth";
import { branchServesWard, useBranchPicker } from "@/hooks/use-branch-picker";
import {
  queryKeys,
  useCustomerAddresses,
  usePaymentConfig,
  useShippingFee,
  useShippingLocations,
} from "@/hooks/use-queries";
import { useStoreConfig } from "@/hooks/use-store-config";
import {
  createOrder,
  type CustomerAddress,
  type WardLocationItem,
} from "@/lib/api";
import { useCartStore } from "@/lib/cart-store";
import { buildFullDeliveryAddress } from "@/lib/geo/address-format";
import { saveRecentOrder } from "@/lib/recent-orders";
import { cn } from "@/lib/utils";

const emptySubscribe = () => () => {};

const EMPTY_LOCATIONS: WardLocationItem[] = [];

export function CheckoutView() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const isMounted = React.useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false,
  );
  const { items, clearCart, totalPrice } = useCartStore();
  const { customerOrderingEnabled, contactPhone, contactPhoneTel } =
    useStoreConfig();
  const { customer, isAuthenticated, hasInitialized } = useAuth();
  const { data: savedAddresses = [] } = useCustomerAddresses(isAuthenticated);

  const [step, setStep] = React.useState<1 | 2>(1);
  const [showMobileSummary, setShowMobileSummary] = React.useState(false);

  const [selectedSavedAddressId, setSelectedSavedAddressId] = React.useState<
    string | null
  >(null);
  const [isAddressBookPickerOpen, setIsAddressBookPickerOpen] =
    React.useState(false);

  const [draftCustomerName, setDraftCustomerName] = React.useState<
    string | null
  >(null);
  const [draftCustomerPhone, setDraftCustomerPhone] = React.useState<
    string | null
  >(null);
  const [draftCustomerEmail, setDraftCustomerEmail] = React.useState<
    string | null
  >(null);
  const [draftStreetAddress, setDraftStreetAddress] = React.useState<
    string | null
  >(null);
  const [draftDistrict, setDraftDistrict] = React.useState<string | null>(null);
  const [draftWard, setDraftWard] = React.useState<string | null>(null);
  const [selectedBranchId, setSelectedBranchId] = React.useState<string>("");
  const [note, setNote] = React.useState("");
  const [paymentMethod, setPaymentMethod] = React.useState<"CASH" | "VIETQR">(
    "CASH",
  );
  const [isSubmitting, setIsSubmitting] = React.useState(false);

  const defaultSavedAddress = React.useMemo(() => {
    if (!savedAddresses.length) return null;
    return savedAddresses.find((addr) => addr.isDefault) || savedAddresses[0];
  }, [savedAddresses]);

  const activeSavedAddress = React.useMemo(() => {
    if (!savedAddresses.length) return null;
    if (selectedSavedAddressId) {
      return (
        savedAddresses.find((addr) => addr.id === selectedSavedAddressId) ||
        defaultSavedAddress
      );
    }
    return defaultSavedAddress;
  }, [savedAddresses, selectedSavedAddressId, defaultSavedAddress]);

  const customerName =
    draftCustomerName ??
    activeSavedAddress?.recipientName ??
    customer?.fullName ??
    "";
  const customerPhone =
    draftCustomerPhone ??
    activeSavedAddress?.recipientPhone ??
    customer?.phone ??
    "";
  const customerEmail = draftCustomerEmail ?? customer?.email ?? "";
  const streetAddress = draftStreetAddress ?? activeSavedAddress?.address ?? "";
  const selectedWard = draftWard ?? activeSavedAddress?.ward ?? "";
  const selectedDistrict = draftDistrict ?? activeSavedAddress?.district ?? "";

  const handleSelectSavedAddress = (addr: CustomerAddress) => {
    setSelectedSavedAddressId(addr.id);
    setDraftCustomerName(addr.recipientName);
    setDraftCustomerPhone(addr.recipientPhone);
    setDraftStreetAddress(addr.address);
    setDraftWard(addr.ward);
    setDraftDistrict(addr.district);
    setSelectedBranchId("");
    setIsAddressBookPickerOpen(false);
    toast.success(`Đã áp dụng địa chỉ "${addr.label}".`);
  };

  const { data: paymentConfig = null } = usePaymentConfig();
  const [isWardPickerOpen, setIsWardPickerOpen] = React.useState(false);

  const { data: locations = EMPTY_LOCATIONS } = useShippingLocations();

  // Đổi phường -> bỏ chi nhánh đã chọn nếu chi nhánh đó không giao tới phường mới
  // (hệ thống sẽ tự chọn chi nhánh mặc định của phường).
  const applyWard = React.useCallback(
    (ward: string, district: string) => {
      setDraftWard(ward);
      setDraftDistrict(district);
      setSelectedBranchId((prev) =>
        prev && !branchServesWard(locations, ward, prev) ? "" : prev,
      );
    },
    [locations],
  );

  const branchPicker = useBranchPicker({
    locations,
    currentWard: selectedWard,
    onWardDetected: applyWard,
    currentStreet: streetAddress,
    onStreetDetected: setDraftStreetAddress,
  });

  const currentWardInfo = React.useMemo(() => {
    if (!selectedWard) return null;
    return locations.find((loc) => loc.ward === selectedWard);
  }, [locations, selectedWard]);

  const validBranchIdForWard = React.useMemo(() => {
    if (!selectedBranchId || !currentWardInfo?.supportedBranches) {
      return undefined;
    }
    const isValid = currentWardInfo.supportedBranches.some(
      (b) => b.id === selectedBranchId,
    );
    return isValid ? selectedBranchId : undefined;
  }, [selectedBranchId, currentWardInfo]);

  const shouldCalculateShipping = Boolean(
    selectedWard && (!currentWardInfo || currentWardInfo.isSupported),
  );

  const { data: rawShippingCalc = null, isFetching: calculatingFee } =
    useShippingFee({
      district: selectedDistrict || currentWardInfo?.district,
      ward: selectedWard,
      branchId: validBranchIdForWard,
      enabled: shouldCalculateShipping,
    });

  const shippingCalc = React.useMemo(() => {
    if (!shouldCalculateShipping) return null;
    if (rawShippingCalc && rawShippingCalc.ward !== selectedWard) return null;
    return rawShippingCalc;
  }, [shouldCalculateShipping, selectedWard, rawShippingCalc]);

  if (!isMounted) {
    return (
      <div className="min-h-[60vh] flex items-center justify-center">
        <div className="size-8 rounded-full border-2 border-primary border-t-transparent animate-spin" />
      </div>
    );
  }

  if (!customerOrderingEnabled) {
    return (
      <div className="min-h-[70vh] flex flex-col items-center justify-center p-4 text-center max-w-md mx-auto">
        <div className="size-16 rounded-full bg-amber-500/10 text-amber-600 dark:text-amber-400 flex items-center justify-center mb-4 border border-amber-500/20">
          <Phone className="size-8" />
        </div>
        <h2 className="text-xl font-bold font-serif text-foreground">
          Tạm ngưng đặt món trực tuyến
        </h2>
        <p className="mt-2 text-sm text-muted-foreground leading-relaxed">
          Cửa hàng hiện đang tạm ngưng nhận đơn hàng trực tuyến qua website. Quý
          khách vui lòng gọi hotline bên dưới để nhân viên phục vụ đặt món giao
          tận nơi!
        </p>
        <div className="mt-6 flex flex-col sm:flex-row items-center gap-3 w-full">
          <a
            href={`tel:${contactPhoneTel}`}
            className={cn(
              buttonVariants({ variant: "default", size: "lg" }),
              "w-full rounded-md font-semibold gap-2 bg-primary text-primary-foreground",
            )}
          >
            <Phone className="size-4" />
            <span>Gọi hotline: {contactPhone}</span>
          </a>
          <Link href="/menu" className="w-full sm:w-auto">
            <Button variant="outline" size="lg" className="w-full rounded-md">
              Xem thực đơn
            </Button>
          </Link>
        </div>
      </div>
    );
  }

  if (items.length === 0) {
    return (
      <div className="min-h-[70vh] flex flex-col items-center justify-center p-4 text-center">
        <ShoppingBag className="size-16 text-muted-foreground/50 mb-4 stroke-[1.5]" />
        <h2 className="text-xl font-bold font-serif text-foreground">
          Giỏ hàng của bạn đang trống
        </h2>
        <p className="mt-1 text-sm text-muted-foreground">
          Vui lòng chọn món ăn trước khi thực hiện thanh toán.
        </p>
        <Link href="/menu" className="mt-6">
          <Button size="lg" className="rounded-md font-semibold">
            Quay lại Thực đơn
          </Button>
        </Link>
      </div>
    );
  }

  const subtotalPrice = totalPrice();
  const currentShippingFee = shippingCalc?.fee || 0;
  const calculatedTotal =
    subtotalPrice + (shippingCalc ? currentShippingFee : 0);

  const goBackToStep1 = () => {
    setStep(1);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleProceedToPayment = (e: React.FormEvent) => {
    e.preventDefault();

    const nameClean = customerName.trim();
    const phoneClean = customerPhone.trim();
    const addressClean = streetAddress.trim();

    if (!nameClean) {
      toast.error("Vui lòng nhập họ và tên người nhận");
      return;
    }
    if (!VIETNAM_PHONE_REGEX.test(phoneClean)) {
      toast.error(
        "Số điện thoại không hợp lệ (cần 10 chữ số chuẩn Việt Nam)",
      );
      return;
    }
    if (!selectedWard) {
      toast.error("Vui lòng chọn phường / xã nhận hàng");
      return;
    }
    if (currentWardInfo && !currentWardInfo.isSupported) {
      toast.error(
        "Khu vực này hiện chưa được hỗ trợ giao hàng tận nơi. Vui lòng chọn địa chỉ khác.",
      );
      return;
    }
    if (!addressClean) {
      toast.error("Vui lòng nhập số nhà, tên đường chi tiết");
      return;
    }
    if (calculatingFee) {
      toast.info(
        "Đang tính phí giao hàng cho khu vực của bạn, vui lòng đợi trong giây lát...",
      );
      return;
    }
    if (!shippingCalc) {
      toast.error("Chưa tính được phí giao hàng cho khu vực này");
      return;
    }

    setStep(2);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleFinalSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (calculatingFee) {
      toast.info(
        "Đang cập nhật phí giao hàng, vui lòng đợi trong giây lát...",
      );
      return;
    }
    if (!shippingCalc) {
      toast.error("Khu vực giao hàng không hợp lệ!");
      return;
    }

    setIsSubmitting(true);

    try {
      const districtName = selectedDistrict || currentWardInfo?.district || "";
      // Luôn ghép từ các phần riêng để phường trên đơn = phường dùng tính phí ship
      const fullAddress = buildFullDeliveryAddress(
        streetAddress,
        selectedWard,
        districtName,
      );

      const res = await createOrder({
        customerName: customerName.trim(),
        customerPhone: customerPhone.trim(),
        customerEmail: customerEmail.trim() || undefined,
        address: fullAddress,
        province: "TP. Hồ Chí Minh",
        district: districtName,
        ward: selectedWard,
        branchId: validBranchIdForWard ?? shippingCalc.branch?.id,
        paymentMethod,
        note: note.trim() || undefined,
        items: items.map((i) => ({
          productId: i.id,
          quantity: i.quantity,
        })),
      });

      clearCart();
      if (isAuthenticated) {
        void queryClient.invalidateQueries({ queryKey: queryKeys.myOrders });
      }
      toast.success("Đặt hàng giao tận nơi thành công!");

      const orderCode =
        res.order.code || res.order.orderCode || "ORD-SUCCESS";

      saveRecentOrder({
        code: orderCode,
        token: res.trackingToken || "",
        totalAmount: res.order.totalAmount,
        createdAt: new Date().toISOString(),
      });

      const params = new URLSearchParams({
        code: orderCode,
        ...(res.trackingToken ? { token: res.trackingToken } : {}),
      });

      router.push(`/order-success?${params.toString()}`);
    } catch (error: unknown) {
      console.error("Order error:", error);
      const errorMsg =
        error instanceof Error
          ? error.message
          : "Đặt món thất bại. Vui lòng thử lại!";
      toast.error(errorMsg);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-background store-surface text-foreground pb-24">
      <PageBreadcrumbBar
        items={[
          { label: "Giỏ hàng", href: "/cart" },
          { label: "Giao Hàng Tận Nơi TP.HCM" },
        ]}
      />

      {/* Mobile Top Bar */}
      <div className="sm:hidden border-b border-border/70 bg-card/95 backdrop-blur-md px-3 h-14 sticky top-0 z-30 flex items-center justify-between">
        <button
          type="button"
          onClick={() => {
            if (step === 2) {
              goBackToStep1();
            } else {
              router.push("/cart");
            }
          }}
          className="size-9 flex items-center justify-center text-foreground/80 hover:text-foreground active:scale-95 transition-all rounded-full bg-muted/40"
          aria-label={step === 2 ? "Quay lại bước 1" : "Quay lại giỏ hàng"}
        >
          <ChevronLeft className="size-5 stroke-[2.2]" />
        </button>
        <div className="text-center px-2">
          <h1 className="font-bold text-sm text-foreground tracking-tight leading-tight">
            {step === 1 ? "Giao hàng tận nơi" : "Thanh toán đơn hàng"}
          </h1>
          <p className="text-xs text-muted-foreground font-medium">
            {step === 1 ? "TP. Hồ Chí Minh" : "Xác nhận & Hoàn tất"}
          </p>
        </div>
        <div className="size-9 flex items-center justify-center">
          <span className="text-xs font-bold text-primary bg-primary/10 px-2.5 py-0.5 rounded-full font-mono">
            {step}/2
          </span>
        </div>
      </div>

      <div className="mx-auto max-w-7xl px-3 sm:px-6 lg:px-8 pt-3 sm:pt-8">
        <CheckoutMobileSummary
          items={items}
          subtotalPrice={subtotalPrice}
          currentShippingFee={currentShippingFee}
          calculatedTotal={calculatedTotal}
          calculatingFee={calculatingFee}
          selectedWard={selectedWard}
          currentWardInfo={currentWardInfo}
          shippingCalc={shippingCalc}
          isOpen={showMobileSummary}
          onToggle={() => setShowMobileSummary((prev) => !prev)}
        />

        {/* Mobile Stepper */}
        <div className="sm:hidden mb-4 px-1">
          <div className="flex items-center justify-between text-2xs font-semibold text-muted-foreground mb-1.5">
            <span
              className={
                step === 1 ? "text-primary font-bold" : "text-muted-foreground"
              }
            >
              1. Địa chỉ nhận
            </span>
            <span
              className={
                step === 2 ? "text-primary font-bold" : "text-muted-foreground"
              }
            >
              2. Thanh toán
            </span>
          </div>
          <div className="h-1.5 w-full bg-muted rounded-full overflow-hidden flex">
            <div
              className="bg-primary h-full transition-all duration-300 rounded-full"
              style={{ width: step === 1 ? "50%" : "100%" }}
            />
          </div>
        </div>

        {/* Desktop Stepper */}
        <div className="hidden sm:flex items-center justify-center gap-6 pb-6 mb-8 border-b border-border/70">
          <button
            type="button"
            onClick={() => setStep(1)}
            className={`flex items-center gap-2 text-xs sm:text-sm font-semibold transition-colors shrink-0 ${
              step === 1
                ? "text-primary"
                : "text-muted-foreground hover:text-foreground"
            }`}
          >
            <div
              className={`size-7 sm:size-8 rounded-full flex items-center justify-center font-bold text-xs transition-all ${
                step === 1
                  ? "bg-primary text-primary-foreground shadow-sm"
                  : "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400"
              }`}
            >
              {step === 2 ? <Check className="size-4 stroke-[3]" /> : "1"}
            </div>
            <span>1. Địa chỉ nhận hàng</span>
          </button>

          <div className="h-px w-12 sm:w-16 bg-border shrink-0" />

          <div
            className={`flex items-center gap-2 text-xs sm:text-sm font-semibold transition-colors shrink-0 ${
              step === 2 ? "text-primary" : "text-muted-foreground"
            }`}
          >
            <div
              className={`size-7 sm:size-8 rounded-full flex items-center justify-center font-bold text-xs transition-all ${
                step === 2
                  ? "bg-primary text-primary-foreground shadow-sm"
                  : "bg-muted text-muted-foreground border border-border/70"
              }`}
            >
              2
            </div>
            <span>2. Thanh toán &amp; Xác nhận</span>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-14">
          <div className="lg:col-span-7">
            {step === 1 && (
              <CheckoutDeliveryStep
                isAuthenticated={isAuthenticated}
                hasInitialized={hasInitialized}
                customer={customer}
                savedAddresses={savedAddresses}
                activeSavedAddress={activeSavedAddress}
                isAddressBookPickerOpen={isAddressBookPickerOpen}
                onToggleAddressBookPicker={() =>
                  setIsAddressBookPickerOpen((prev) => !prev)
                }
                onSelectSavedAddress={handleSelectSavedAddress}
                customerName={customerName}
                onChangeCustomerName={setDraftCustomerName}
                customerPhone={customerPhone}
                onChangeCustomerPhone={setDraftCustomerPhone}
                customerEmail={customerEmail}
                onChangeCustomerEmail={setDraftCustomerEmail}
                streetAddress={streetAddress}
                onChangeStreetAddress={setDraftStreetAddress}
                note={note}
                onChangeNote={setNote}
                calculatingFee={calculatingFee}
                shippingCalc={shippingCalc}
                branchesWithGeo={branchPicker.branchesWithGeo}
                selectedBranchId={selectedBranchId}
                userCoords={branchPicker.userCoords}
                onOpenBranchPicker={branchPicker.openPicker}
                selectedWard={selectedWard}
                selectedDistrict={selectedDistrict || currentWardInfo?.district || ""}
                wardSupported={currentWardInfo?.isSupported}
                onOpenWardPicker={() => setIsWardPickerOpen(true)}
                onSubmit={handleProceedToPayment}
              />
            )}

            {step === 2 && (
              <CheckoutPaymentStep
                customerName={customerName}
                customerPhone={customerPhone}
                streetAddress={streetAddress}
                selectedWard={selectedWard}
                selectedDistrict={selectedDistrict}
                currentWardInfo={currentWardInfo}
                shippingCalc={shippingCalc}
                currentShippingFee={currentShippingFee}
                calculatedTotal={calculatedTotal}
                note={note}
                paymentMethod={paymentMethod}
                onChangePaymentMethod={setPaymentMethod}
                paymentConfig={paymentConfig}
                isSubmitting={isSubmitting}
                calculatingFee={calculatingFee}
                onBackToStep1={goBackToStep1}
                onSubmit={handleFinalSubmit}
              />
            )}
          </div>

          <CheckoutDesktopSummary
            items={items}
            subtotalPrice={subtotalPrice}
            currentShippingFee={currentShippingFee}
            calculatedTotal={calculatedTotal}
            calculatingFee={calculatingFee}
            selectedWard={selectedWard}
            currentWardInfo={currentWardInfo}
            shippingCalc={shippingCalc}
          />
        </div>
      </div>

      <BranchPickerModal
        isOpen={branchPicker.isOpen}
        onClose={branchPicker.closePicker}
        locations={locations}
        branchesWithGeo={branchPicker.branchesWithGeo}
        userCoords={branchPicker.userCoords}
        isLocating={branchPicker.isLocating}
        hasDeniedGps={branchPicker.hasDeniedGps}
        onRequestLocation={branchPicker.requestLocation}
        selectedBranchId={selectedBranchId || shippingCalc?.branch?.id}
        customerWard={selectedWard}
        onSelectBranch={setSelectedBranchId}
      />

      <WardPickerModal
        isOpen={isWardPickerOpen}
        onClose={() => setIsWardPickerOpen(false)}
        locations={locations}
        selectedWard={selectedWard}
        onSelectWard={applyWard}
      />
    </div>
  );
}

