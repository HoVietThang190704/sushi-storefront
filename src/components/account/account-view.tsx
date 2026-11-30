"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useQueryClient } from "@tanstack/react-query";
import {
  MapPin,
  LogOut,
  Plus,
  Pencil,
  Trash2,
  CheckCircle2,
  Loader2,
  Eye,
  EyeOff,
  ChevronRight,
  Package,
  RefreshCw,
  ShoppingBag,
  User,
  Mail,
  Phone,
  Lock,
} from "lucide-react";
import { toast } from "sonner";
import { AuthFormPanel } from "@/components/auth/auth-form-panel";
import { AddressSelectionModal } from "@/components/checkout/address-selection-modal";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { SafeImage } from "@/components/ui/safe-image";
import { Skeleton } from "@/components/ui/skeleton";
import { VIETNAM_PHONE_REGEX } from "@/config/site.config";
import { useAuth } from "@/hooks/use-auth";
import {
  queryKeys,
  useCustomerAddresses,
  useMyOrders,
  useShippingLocations,
} from "@/hooks/use-queries";
import { useStoreConfig } from "@/hooks/use-store-config";
import {
  changeCustomerPassword,
  createCustomerAddress,
  deleteCustomerAddress,
  formatPrice,
  updateCustomerAddress,
  updateCustomerProfile,
  type CustomerAddress,
  type CustomerOrderItem,
  type CustomerProfile,
} from "@/lib/api";
import {
  resolveSafeRedirectPath,
  type AuthMode,
} from "@/lib/auth-store";
import { cn } from "@/lib/utils";

type AccountTab = "profile" | "addresses" | "orders";

const ADDRESS_LABEL_PRESETS = ["Nhà riêng", "Văn phòng", "Khác"];

function formatDateTime(value?: string): string {
  if (!value) return "";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  return new Intl.DateTimeFormat("vi-VN", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(date);
}

function getOrderStatusBadge(status: string) {
  switch (status) {
    case "PENDING":
      return (
        <Badge
          variant="outline"
          className="bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/30 whitespace-nowrap"
        >
          Chờ tiếp nhận
        </Badge>
      );
    case "CONFIRMED":
      return (
        <Badge
          variant="outline"
          className="bg-blue-500/10 text-blue-600 dark:text-blue-400 border-blue-500/30 whitespace-nowrap"
        >
          Đã xác nhận
        </Badge>
      );
    case "PREPARING":
      return (
        <Badge
          variant="outline"
          className="bg-orange-500/10 text-orange-600 dark:text-orange-400 border-orange-500/30 whitespace-nowrap"
        >
          Đang chế biến
        </Badge>
      );
    case "READY_FOR_PICKUP":
      return (
        <Badge
          variant="outline"
          className="bg-purple-500/10 text-purple-600 dark:text-purple-400 border-purple-500/30 whitespace-nowrap"
        >
          Chờ giao hàng
        </Badge>
      );
    case "DELIVERING":
      return (
        <Badge
          variant="outline"
          className="bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 border-indigo-500/30 whitespace-nowrap"
        >
          Đang giao hàng
        </Badge>
      );
    case "COMPLETED":
      return (
        <Badge
          variant="outline"
          className="bg-emerald-600 text-white border-transparent whitespace-nowrap"
        >
          Đã giao thành công
        </Badge>
      );
    case "CANCELLED":
      return (
        <Badge
          variant="outline"
          className="bg-rose-500/10 text-rose-600 dark:text-rose-400 border-rose-500/30 whitespace-nowrap"
        >
          Đã hủy
        </Badge>
      );
    default:
      return (
        <Badge variant="outline" className="whitespace-nowrap">
          {status}
        </Badge>
      );
  }
}

function getPaymentStatusLabel(paymentStatus?: string): string {
  switch (paymentStatus) {
    case "PAID":
      return "Đã thanh toán";
    case "REFUNDED":
      return "Đã hoàn tiền";
    case "FAILED":
      return "Thanh toán thất bại";
    default:
      return "Chưa thanh toán";
  }
}

function buildTrackOrderHref(
  order: CustomerOrderItem,
  fallbackPhone?: string | null,
): string {
  const code = order.orderCode || order.code;
  const params = new URLSearchParams({ code });
  if (order.trackingToken) {
    params.set("token", order.trackingToken);
  } else if (order.customerPhone || fallbackPhone) {
    params.set("phone", order.customerPhone || fallbackPhone || "");
  }
  return `/track-order?${params.toString()}`;
}

interface ProfileTabProps {
  customer: CustomerProfile;
  onProfileUpdated: (profile: CustomerProfile) => void;
}

function ProfileTab({ customer, onProfileUpdated }: ProfileTabProps) {
  const [draftFullName, setDraftFullName] = React.useState<string | null>(null);
  const [draftPhone, setDraftPhone] = React.useState<string | null>(null);
  const [profileError, setProfileError] = React.useState<string | null>(null);
  const [isSavingProfile, setIsSavingProfile] = React.useState(false);

  const [currentPassword, setCurrentPassword] = React.useState("");
  const [newPassword, setNewPassword] = React.useState("");
  const [confirmPassword, setConfirmPassword] = React.useState("");
  const [showPasswords, setShowPasswords] = React.useState(false);
  const [passwordError, setPasswordError] = React.useState<string | null>(null);
  const [isChangingPassword, setIsChangingPassword] = React.useState(false);

  const fullNameValue = draftFullName ?? customer.fullName ?? "";
  const phoneValue = draftPhone ?? customer.phone ?? "";

  const handleSaveProfile = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setProfileError(null);

    const trimmedName = fullNameValue.trim();
    const cleanedPhone = phoneValue.trim().replace(/\s+/g, "");

    if (trimmedName.length < 2) {
      setProfileError("Họ và tên cần có ít nhất 2 ký tự.");
      return;
    }
    if (!VIETNAM_PHONE_REGEX.test(cleanedPhone)) {
      setProfileError(
        "Số điện thoại không hợp lệ (ví dụ: 0901234567 hoặc +84901234567).",
      );
      return;
    }

    setIsSavingProfile(true);
    try {
      const updated = await updateCustomerProfile({
        fullName: trimmedName,
        phone: cleanedPhone,
      });
      onProfileUpdated({
        ...customer,
        ...updated,
        fullName: updated.fullName || trimmedName,
        phone: updated.phone ?? cleanedPhone,
      });
      setDraftFullName(null);
      setDraftPhone(null);
      toast.success("Đã cập nhật hồ sơ cá nhân.");
    } catch (error) {
      setProfileError(
        error instanceof Error && error.message
          ? error.message
          : "Không thể cập nhật thông tin cá nhân.",
      );
    } finally {
      setIsSavingProfile(false);
    }
  };

  const handleChangePassword = async (
    event: React.FormEvent<HTMLFormElement>,
  ) => {
    event.preventDefault();
    setPasswordError(null);

    if (!currentPassword) {
      setPasswordError("Vui lòng nhập mật khẩu hiện tại.");
      return;
    }
    if (newPassword.length < 8) {
      setPasswordError("Mật khẩu mới cần có ít nhất 8 ký tự.");
      return;
    }
    if (newPassword === currentPassword) {
      setPasswordError("Mật khẩu mới cần khác với mật khẩu hiện tại.");
      return;
    }
    if (newPassword !== confirmPassword) {
      setPasswordError("Xác nhận mật khẩu mới chưa trùng khớp.");
      return;
    }

    setIsChangingPassword(true);
    try {
      await changeCustomerPassword({
        currentPassword,
        newPassword,
      });
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
      toast.success("Đổi mật khẩu thành công.");
    } catch (error) {
      setPasswordError(
        error instanceof Error && error.message
          ? error.message
          : "Đổi mật khẩu thất bại. Vui lòng kiểm tra mật khẩu hiện tại.",
      );
    } finally {
      setIsChangingPassword(false);
    }
  };

  return (
    <div className="grid gap-4 sm:gap-6 lg:grid-cols-2">
      {/* Personal Information Card */}
      <section className="rounded-2xl border border-border/75 bg-card p-5 sm:p-6 shadow-xs">
        <div className="mb-4">
          <h2 className="font-serif text-lg sm:text-xl font-bold tracking-tight text-foreground">
            Thông tin cá nhân
          </h2>
          <p className="mt-0.5 text-xs sm:text-sm text-muted-foreground">
            Tự động điền thông tin người nhận khi bạn đặt món trên Hanbi Sushi.
          </p>
        </div>

        {profileError && (
          <div
            role="alert"
            className="mb-4 rounded-xl border border-destructive/30 bg-destructive/10 px-3.5 py-2.5 text-xs sm:text-sm text-destructive"
          >
            {profileError}
          </div>
        )}

        <form onSubmit={handleSaveProfile} className="space-y-3.5" noValidate>
          <div className="space-y-1.5">
            <label
              htmlFor="account-email"
              className="block text-xs font-medium text-muted-foreground"
            >
              Email đăng nhập
            </label>
            <div className="relative">
              <Mail className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 size-4 text-muted-foreground/70" />
              <Input
                id="account-email"
                type="email"
                value={customer.email}
                readOnly
                disabled
                className="h-11 rounded-xl bg-muted/40 pl-10 pr-3.5 text-sm"
              />
            </div>
          </div>

          <div className="grid gap-3.5 sm:grid-cols-2">
            <div className="space-y-1.5">
              <label
                htmlFor="account-fullname"
                className="block text-xs font-medium text-muted-foreground"
              >
                Họ và tên <span className="text-destructive">*</span>
              </label>
              <div className="relative">
                <User className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 size-4 text-muted-foreground" />
                <Input
                  id="account-fullname"
                  type="text"
                  value={fullNameValue}
                  onChange={(e) => setDraftFullName(e.target.value)}
                  disabled={isSavingProfile}
                  placeholder="Nguyễn Văn An"
                  className="h-11 rounded-xl border-border/80 bg-background pl-10 pr-3.5 text-sm"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="account-phone"
                className="block text-xs font-medium text-muted-foreground"
              >
                Số điện thoại <span className="text-destructive">*</span>
              </label>
              <div className="relative">
                <Phone className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 size-4 text-muted-foreground" />
                <Input
                  id="account-phone"
                  type="tel"
                  value={phoneValue}
                  onChange={(e) => setDraftPhone(e.target.value)}
                  disabled={isSavingProfile}
                  placeholder="0901234567"
                  className="h-11 rounded-xl border-border/80 bg-background pl-10 pr-3.5 text-sm"
                />
              </div>
            </div>
          </div>

          <div className="pt-1">
            <Button
              type="submit"
              disabled={isSavingProfile}
              className="h-11 w-full rounded-full font-semibold shadow-sm shadow-primary/15 sm:w-auto sm:px-6"
            >
              {isSavingProfile ? (
                <>
                  <Loader2 className="mr-2 size-4 animate-spin" />
                  Đang lưu...
                </>
              ) : (
                "Lưu thay đổi"
              )}
            </Button>
          </div>
        </form>
      </section>

      {/* Change Password Card */}
      <section className="rounded-2xl border border-border/75 bg-card p-5 sm:p-6 shadow-xs">
        <div className="mb-4 flex items-start justify-between gap-3">
          <div>
            <h2 className="font-serif text-lg sm:text-xl font-bold tracking-tight text-foreground">
              Bảo mật &amp; Mật khẩu
            </h2>
            <p className="mt-0.5 text-xs sm:text-sm text-muted-foreground">
              Sử dụng mật khẩu tối thiểu 8 ký tự để bảo vệ tài khoản.
            </p>
          </div>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={() => setShowPasswords((prev) => !prev)}
            className="h-8 rounded-full px-3 text-xs text-muted-foreground"
          >
            {showPasswords ? (
              <>
                <EyeOff className="mr-1.5 size-3.5" />
                Ẩn
              </>
            ) : (
              <>
                <Eye className="mr-1.5 size-3.5" />
                Hiện
              </>
            )}
          </Button>
        </div>

        {passwordError && (
          <div
            role="alert"
            className="mb-4 rounded-xl border border-destructive/30 bg-destructive/10 px-3.5 py-2.5 text-xs sm:text-sm text-destructive"
          >
            {passwordError}
          </div>
        )}

        <form onSubmit={handleChangePassword} className="space-y-3.5" noValidate>
          <div className="space-y-1.5">
            <label
              htmlFor="account-current-pw"
              className="block text-xs font-medium text-muted-foreground"
            >
              Mật khẩu hiện tại
            </label>
            <div className="relative">
              <Lock className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 size-4 text-muted-foreground" />
              <Input
                id="account-current-pw"
                type={showPasswords ? "text" : "password"}
                autoComplete="current-password"
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
                disabled={isChangingPassword}
                placeholder="Nhập mật khẩu hiện tại"
                className="h-11 rounded-xl border-border/80 bg-background pl-10 pr-3.5 text-sm"
              />
            </div>
          </div>

          <div className="grid gap-3.5 sm:grid-cols-2">
            <div className="space-y-1.5">
              <label
                htmlFor="account-new-pw"
                className="block text-xs font-medium text-muted-foreground"
              >
                Mật khẩu mới
              </label>
              <div className="relative">
                <Lock className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 size-4 text-muted-foreground" />
                <Input
                  id="account-new-pw"
                  type={showPasswords ? "text" : "password"}
                  autoComplete="new-password"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  disabled={isChangingPassword}
                  placeholder="Tối thiểu 8 ký tự"
                  className="h-11 rounded-xl border-border/80 bg-background pl-10 pr-3.5 text-sm"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="account-confirm-pw"
                className="block text-xs font-medium text-muted-foreground"
              >
                Xác nhận mật khẩu mới
              </label>
              <div className="relative">
                <Lock className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 size-4 text-muted-foreground" />
                <Input
                  id="account-confirm-pw"
                  type={showPasswords ? "text" : "password"}
                  autoComplete="new-password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  disabled={isChangingPassword}
                  placeholder="Nhập lại mật khẩu mới"
                  className="h-11 rounded-xl border-border/80 bg-background pl-10 pr-3.5 text-sm"
                />
              </div>
            </div>
          </div>

          <div className="pt-1">
            <Button
              type="submit"
              variant="outline"
              disabled={isChangingPassword}
              className="h-11 w-full rounded-full font-semibold sm:w-auto sm:px-6"
            >
              {isChangingPassword ? (
                <>
                  <Loader2 className="mr-2 size-4 animate-spin" />
                  Đang cập nhật...
                </>
              ) : (
                "Đổi mật khẩu"
              )}
            </Button>
          </div>
        </form>
      </section>
    </div>
  );
}

interface AddressesTabProps {
  customer: CustomerProfile;
}

function AddressesTab({ customer }: AddressesTabProps) {
  const queryClient = useQueryClient();
  const {
    data: addresses = [],
    isLoading,
    isError,
    refetch,
  } = useCustomerAddresses(true);
  const { data: locations = [] } = useShippingLocations();

  const [isFormOpen, setIsFormOpen] = React.useState(false);
  const [editingId, setEditingId] = React.useState<string | null>(null);
  const [label, setLabel] = React.useState("Nhà riêng");
  const [recipientName, setRecipientName] = React.useState(
    customer.fullName || "",
  );
  const [recipientPhone, setRecipientPhone] = React.useState(
    customer.phone || "",
  );
  const [streetAddress, setStreetAddress] = React.useState("");
  const [ward, setWard] = React.useState("");
  const [district, setDistrict] = React.useState("");
  const [isDefault, setIsDefault] = React.useState(false);
  const [formError, setFormError] = React.useState<string | null>(null);
  const [isSaving, setIsSaving] = React.useState(false);

  const [isWardModalOpen, setIsWardModalOpen] = React.useState(false);
  const [confirmDeleteId, setConfirmDeleteId] = React.useState<string | null>(
    null,
  );
  const [pendingActionId, setPendingActionId] = React.useState<string | null>(
    null,
  );

  const openCreateForm = () => {
    setEditingId(null);
    setLabel("Nhà riêng");
    setRecipientName(customer.fullName || "");
    setRecipientPhone(customer.phone || "");
    setStreetAddress("");
    setWard("");
    setDistrict("");
    setIsDefault(addresses.length === 0);
    setFormError(null);
    setIsFormOpen(true);
  };

  const openEditForm = (addr: CustomerAddress) => {
    setEditingId(addr.id);
    setLabel(addr.label || "Nhà riêng");
    setRecipientName(addr.recipientName || customer.fullName || "");
    setRecipientPhone(addr.recipientPhone || customer.phone || "");
    setStreetAddress(addr.address || "");
    setWard(addr.ward || "");
    setDistrict(addr.district || "");
    setIsDefault(addr.isDefault);
    setFormError(null);
    setIsFormOpen(true);
  };

  const closeForm = () => {
    if (isSaving) return;
    setIsFormOpen(false);
    setEditingId(null);
    setFormError(null);
  };

  const handleSaveAddress = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setFormError(null);

    const cleanLabel = label.trim() || "Nhà riêng";
    const cleanName = recipientName.trim();
    const cleanPhone = recipientPhone.trim().replace(/\s+/g, "");
    const cleanStreet = streetAddress.trim();

    if (cleanName.length < 2) {
      setFormError("Vui lòng nhập tên người nhận (tối thiểu 2 ký tự).");
      return;
    }
    if (!VIETNAM_PHONE_REGEX.test(cleanPhone)) {
      setFormError(
        "Số điện thoại người nhận không hợp lệ (ví dụ: 0901234567).",
      );
      return;
    }
    if (!ward.trim() || !district.trim()) {
      setFormError("Vui lòng chọn Phường / Xã (TP. Hồ Chí Minh).");
      return;
    }
    if (cleanStreet.length < 3) {
      setFormError("Vui lòng nhập số nhà, tên đường cụ thể.");
      return;
    }

    const payload = {
      label: cleanLabel,
      recipientName: cleanName,
      recipientPhone: cleanPhone,
      address: cleanStreet,
      ward: ward.trim(),
      district: district.trim(),
      province: "TP. Hồ Chí Minh",
      isDefault,
    };

    setIsSaving(true);
    try {
      if (editingId) {
        await updateCustomerAddress(editingId, payload);
        toast.success("Đã cập nhật địa chỉ giao hàng.");
      } else {
        await createCustomerAddress(payload);
        toast.success("Đã thêm địa chỉ giao hàng mới.");
      }
      await queryClient.invalidateQueries({
        queryKey: queryKeys.customerAddresses,
      });
      setIsFormOpen(false);
      setEditingId(null);
    } catch (error) {
      setFormError(
        error instanceof Error && error.message
          ? error.message
          : "Không thể lưu địa chỉ. Vui lòng thử lại.",
      );
    } finally {
      setIsSaving(false);
    }
  };

  const handleSetDefault = async (addr: CustomerAddress) => {
    setPendingActionId(addr.id);
    try {
      await updateCustomerAddress(addr.id, {
        label: addr.label,
        recipientName: addr.recipientName,
        recipientPhone: addr.recipientPhone,
        address: addr.address,
        ward: addr.ward,
        district: addr.district,
        province: addr.province || "TP. Hồ Chí Minh",
        isDefault: true,
      });
      await queryClient.invalidateQueries({
        queryKey: queryKeys.customerAddresses,
      });
      toast.success(`Đã đặt "${addr.label}" làm địa chỉ mặc định.`);
    } catch (error) {
      toast.error(
        error instanceof Error && error.message
          ? error.message
          : "Không thể cập nhật địa chỉ mặc định.",
      );
    } finally {
      setPendingActionId(null);
    }
  };

  const handleDeleteAddress = async (id: string) => {
    setPendingActionId(id);
    try {
      await deleteCustomerAddress(id);
      await queryClient.invalidateQueries({
        queryKey: queryKeys.customerAddresses,
      });
      setConfirmDeleteId(null);
      toast.success("Đã xóa địa chỉ giao hàng.");
    } catch (error) {
      toast.error(
        error instanceof Error && error.message
          ? error.message
          : "Không thể xóa địa chỉ này.",
      );
    } finally {
      setPendingActionId(null);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="font-serif text-xl font-semibold text-foreground">
            Sổ địa chỉ giao hàng
          </h2>
          <p className="mt-0.5 text-sm text-muted-foreground">
            Lưu sẵn địa chỉ tại TP.HCM để tự động điền và tính phí ship khi
            thanh toán.
          </p>
        </div>

        {!isFormOpen && (
          <Button
            type="button"
            onClick={openCreateForm}
            className="h-10 rounded-lg font-semibold shadow-none self-start sm:self-auto"
          >
            <Plus className="mr-1.5 size-4" />
            Thêm địa chỉ mới
          </Button>
        )}
      </div>

      {/* Add / Edit Address Form */}
      {isFormOpen && (
        <section className="rounded-lg border border-primary/25 bg-card p-6 shadow-xs">
          <div className="mb-4 flex items-center justify-between gap-3">
            <h3 className="font-serif text-lg font-semibold text-foreground">
              {editingId
                ? "Chỉnh sửa địa chỉ giao hàng"
                : "Thêm địa chỉ giao hàng mới"}
            </h3>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={closeForm}
              disabled={isSaving}
            >
              Đóng
            </Button>
          </div>

          {formError && (
            <div
              role="alert"
              className="mb-4 rounded-lg border border-destructive/30 border-l-2 border-l-destructive bg-destructive/8 px-3.5 py-2.5 text-sm text-destructive"
            >
              {formError}
            </div>
          )}

          <form onSubmit={handleSaveAddress} className="space-y-4" noValidate>
            {/* Quick Label Chips */}
            <div className="space-y-1.5">
              <label
                htmlFor="addr-label"
                className="text-sm font-medium text-foreground"
              >
                Nhãn gợi nhớ
              </label>
              <div className="flex flex-wrap items-center gap-2">
                {ADDRESS_LABEL_PRESETS.map((preset) => (
                  <button
                    key={preset}
                    type="button"
                    onClick={() => setLabel(preset)}
                    className={cn(
                      "rounded-full border px-3 py-1 text-xs font-medium transition-colors",
                      label === preset
                        ? "border-primary bg-primary text-primary-foreground"
                        : "border-border bg-muted/40 text-foreground hover:bg-muted",
                    )}
                  >
                    {preset}
                  </button>
                ))}
                <Input
                  id="addr-label"
                  type="text"
                  value={label}
                  onChange={(e) => setLabel(e.target.value)}
                  disabled={isSaving}
                  placeholder="Hoặc nhập tên nhãn..."
                  className="h-8 w-full sm:w-48 rounded-lg text-xs"
                />
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <label
                  htmlFor="addr-recipient-name"
                  className="text-sm font-medium text-foreground"
                >
                  Tên người nhận <span className="text-destructive">*</span>
                </label>
                <Input
                  id="addr-recipient-name"
                  type="text"
                  value={recipientName}
                  onChange={(e) => setRecipientName(e.target.value)}
                  disabled={isSaving}
                  placeholder="Nguyễn Văn An"
                  className="h-10.5 rounded-lg"
                />
              </div>

              <div className="space-y-1.5">
                <label
                  htmlFor="addr-recipient-phone"
                  className="text-sm font-medium text-foreground"
                >
                  Số điện thoại nhận hàng{" "}
                  <span className="text-destructive">*</span>
                </label>
                <Input
                  id="addr-recipient-phone"
                  type="tel"
                  value={recipientPhone}
                  onChange={(e) => setRecipientPhone(e.target.value)}
                  disabled={isSaving}
                  placeholder="0901234567"
                  className="h-10.5 rounded-lg"
                />
              </div>
            </div>

            {/* Ward / District Selector */}
            <div className="space-y-1.5">
              <span className="block text-sm font-medium text-foreground">
                Khu vực giao hàng (TP. Hồ Chí Minh){" "}
                <span className="text-destructive">*</span>
              </span>
              <button
                type="button"
                onClick={() => setIsWardModalOpen(true)}
                disabled={isSaving}
                className="flex h-11 w-full items-center justify-between rounded-lg border border-input bg-background px-3.5 text-left text-sm transition-colors hover:border-primary/50"
              >
                <span
                  className={cn(
                    "truncate",
                    ward
                      ? "font-medium text-foreground"
                      : "text-muted-foreground",
                  )}
                >
                  {ward
                    ? `${ward}${district ? ` — ${district}` : ""}`
                    : "Chọn Phường / Xã (TP. Hồ Chí Minh)"}
                </span>
                <ChevronRight className="size-4 shrink-0 text-muted-foreground" />
              </button>
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="addr-street"
                className="text-sm font-medium text-foreground"
              >
                Số nhà, tên đường, tòa nhà{" "}
                <span className="text-destructive">*</span>
              </label>
              <Input
                id="addr-street"
                type="text"
                value={streetAddress}
                onChange={(e) => setStreetAddress(e.target.value)}
                disabled={isSaving}
                placeholder="Ví dụ: 123 Nguyễn Huệ, Lầu 3"
                className="h-10.5 rounded-lg"
              />
            </div>

            <label className="flex cursor-pointer items-center gap-2.5 select-none">
              <input
                type="checkbox"
                checked={isDefault}
                onChange={(e) => setIsDefault(e.target.checked)}
                disabled={isSaving}
                className="size-4 rounded border-border accent-primary"
              />
              <span className="text-sm text-foreground">
                Đặt làm địa chỉ giao hàng mặc định
              </span>
            </label>

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <Button
                type="submit"
                disabled={isSaving}
                className="h-10 rounded-lg px-5 font-semibold shadow-none"
              >
                {isSaving ? (
                  <>
                    <Loader2 className="mr-2 size-4 animate-spin" />
                    Đang lưu...
                  </>
                ) : editingId ? (
                  "Cập nhật địa chỉ"
                ) : (
                  "Lưu địa chỉ"
                )}
              </Button>
              <Button
                type="button"
                variant="outline"
                onClick={closeForm}
                disabled={isSaving}
                className="h-10 rounded-lg px-4"
              >
                Hủy
              </Button>
            </div>
          </form>
        </section>
      )}

      {/* Address List */}
      {isLoading ? (
        <div className="grid gap-4 sm:grid-cols-2">
          {[1, 2].map((idx) => (
            <div
              key={idx}
              className="rounded-lg border border-border bg-card p-5 space-y-3"
            >
              <Skeleton className="h-5 w-32" />
              <Skeleton className="h-4 w-48" />
              <Skeleton className="h-4 w-full" />
            </div>
          ))}
        </div>
      ) : isError ? (
        <div className="rounded-lg border border-border bg-card p-8 text-center space-y-3">
          <p className="text-sm text-muted-foreground">
            Không thể tải sổ địa chỉ lúc này.
          </p>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => void refetch()}
          >
            <RefreshCw className="mr-1.5 size-3.5" />
            Thử lại
          </Button>
        </div>
      ) : addresses.length === 0 ? (
        <div className="rounded-lg border border-dashed border-border bg-card/60 p-10 text-center space-y-3">
          <MapPin className="mx-auto size-9 text-muted-foreground/60" />
          <div className="space-y-1">
            <p className="font-medium text-foreground">
              Bạn chưa lưu địa chỉ giao hàng nào
            </p>
            <p className="text-sm text-muted-foreground">
              Thêm địa chỉ quen thuộc để đặt món nhanh chóng chỉ với một lần
              chọn.
            </p>
          </div>
          {!isFormOpen && (
            <Button
              type="button"
              variant="outline"
              onClick={openCreateForm}
              className="rounded-lg"
            >
              <Plus className="mr-1.5 size-4" />
              Thêm địa chỉ đầu tiên
            </Button>
          )}
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2">
          {addresses.map((addr) => {
            const isBusy = pendingActionId === addr.id;
            const isConfirmingDelete = confirmDeleteId === addr.id;

            return (
              <article
                key={addr.id}
                className={cn(
                  "flex flex-col justify-between rounded-lg border bg-card p-5 transition-colors",
                  addr.isDefault
                    ? "border-primary/40 bg-primary/[0.02]"
                    : "border-border",
                )}
              >
                <div className="space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2 min-w-0">
                      <span className="inline-flex items-center gap-1.5 font-semibold text-foreground truncate">
                        <MapPin className="size-4 shrink-0 text-primary" />
                        <span className="truncate">{addr.label}</span>
                      </span>
                      {addr.isDefault && (
                        <Badge
                          variant="secondary"
                          className="shrink-0 bg-primary/10 text-primary border border-primary/20 text-[10px]"
                        >
                          Mặc định
                        </Badge>
                      )}
                    </div>
                  </div>

                  <p className="text-sm font-medium text-foreground">
                    {addr.recipientName} •{" "}
                    <span className="font-mono text-muted-foreground">
                      {addr.recipientPhone}
                    </span>
                  </p>

                  <p className="text-sm leading-relaxed text-muted-foreground">
                    {[
                      addr.address,
                      addr.ward,
                      addr.district,
                      addr.province || "TP. Hồ Chí Minh",
                    ]
                      .filter(Boolean)
                      .join(", ")}
                  </p>
                </div>

                <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-border/60 pt-3">
                  <div className="flex items-center gap-1.5">
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      disabled={isBusy}
                      onClick={() => openEditForm(addr)}
                      className="h-8 px-2.5 text-xs"
                    >
                      <Pencil className="mr-1 size-3.5" />
                      Sửa
                    </Button>

                    {isConfirmingDelete ? (
                      <div className="inline-flex items-center gap-1">
                        <Button
                          type="button"
                          variant="destructive"
                          size="sm"
                          disabled={isBusy}
                          onClick={() => void handleDeleteAddress(addr.id)}
                          className="h-8 px-2.5 text-xs"
                        >
                          {isBusy ? (
                            <Loader2 className="size-3.5 animate-spin" />
                          ) : (
                            "Xác nhận xóa"
                          )}
                        </Button>
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          disabled={isBusy}
                          onClick={() => setConfirmDeleteId(null)}
                          className="h-8 px-2 text-xs"
                        >
                          Hủy
                        </Button>
                      </div>
                    ) : (
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        disabled={isBusy}
                        onClick={() => setConfirmDeleteId(addr.id)}
                        className="h-8 px-2.5 text-xs text-muted-foreground hover:text-destructive"
                      >
                        <Trash2 className="mr-1 size-3.5" />
                        Xóa
                      </Button>
                    )}
                  </div>

                  {!addr.isDefault && (
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      disabled={isBusy}
                      onClick={() => void handleSetDefault(addr)}
                      className="h-8 rounded-lg px-2.5 text-xs"
                    >
                      {isBusy ? (
                        <Loader2 className="mr-1 size-3.5 animate-spin" />
                      ) : (
                        <CheckCircle2 className="mr-1 size-3.5 text-primary" />
                      )}
                      Đặt mặc định
                    </Button>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}

      <AddressSelectionModal
        isOpen={isWardModalOpen}
        onClose={() => setIsWardModalOpen(false)}
        locations={locations}
        selectedWard={ward}
        onSelectWard={(selectedWard, selectedDistrict) => {
          setWard(selectedWard);
          setDistrict(selectedDistrict);
        }}
      />
    </div>
  );
}

interface OrdersTabProps {
  customerPhone?: string | null;
}

function OrdersTab({ customerPhone }: OrdersTabProps) {
  const {
    data: orders = [],
    isLoading,
    isError,
    refetch,
  } = useMyOrders(true);

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="font-serif text-xl font-semibold text-foreground">
            Lịch sử đơn hàng của tôi
          </h2>
          <p className="mt-0.5 text-sm text-muted-foreground">
            Theo dõi trạng thái chế biến, giao nhận và xem lại các món đã đặt.
          </p>
        </div>

        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={() => void refetch()}
          className="h-9 rounded-lg self-start sm:self-auto"
        >
          <RefreshCw className="mr-1.5 size-3.5" />
          Làm mới
        </Button>
      </div>

      {isLoading ? (
        <div className="space-y-4">
          {[1, 2, 3].map((idx) => (
            <div
              key={idx}
              className="rounded-lg border border-border bg-card p-5 space-y-3"
            >
              <div className="flex justify-between">
                <Skeleton className="h-5 w-36" />
                <Skeleton className="h-5 w-24" />
              </div>
              <Skeleton className="h-4 w-2/3" />
              <Skeleton className="h-4 w-1/3" />
            </div>
          ))}
        </div>
      ) : isError ? (
        <div className="rounded-lg border border-border bg-card p-8 text-center space-y-3">
          <p className="text-sm text-muted-foreground">
            Không thể tải lịch sử đơn hàng lúc này.
          </p>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => void refetch()}
          >
            <RefreshCw className="mr-1.5 size-3.5" />
            Thử lại
          </Button>
        </div>
      ) : orders.length === 0 ? (
        <div className="rounded-lg border border-dashed border-border bg-card/60 p-10 text-center space-y-4">
          <Package className="mx-auto size-10 text-muted-foreground/60" />
          <div className="space-y-1">
            <p className="font-medium text-foreground">
              Bạn chưa có đơn hàng nào được liên kết tài khoản
            </p>
            <p className="text-sm text-muted-foreground">
              Khám phá thực đơn sushi tươi sống chế biến trong ngày của Hanbi
              Sushi nhé!
            </p>
          </div>
          <Button asChild className="rounded-lg">
            <Link href="/menu">
              <ShoppingBag className="mr-2 size-4" />
              Khám phá thực đơn
            </Link>
          </Button>
        </div>
      ) : (
        <div className="space-y-4">
          {orders.map((order) => {
            const orderCode = order.orderCode || order.code;
            const totalNumeric = Number(order.totalAmount || 0);
            const fullAddress = [order.address, order.ward, order.district]
              .filter(Boolean)
              .join(", ");

            return (
              <article
                key={order.id}
                className="rounded-lg border border-border bg-card p-5 transition-colors hover:border-border/90"
              >
                <div className="flex flex-wrap items-start justify-between gap-3 border-b border-border/60 pb-3.5">
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2.5">
                      <span className="font-mono text-base font-bold text-primary">
                        #{orderCode}
                      </span>
                      {getOrderStatusBadge(order.status)}
                    </div>
                    <p className="text-xs text-muted-foreground">
                      Đặt lúc {formatDateTime(order.createdAt)} •{" "}
                      {getPaymentStatusLabel(order.paymentStatus)}
                    </p>
                  </div>

                  <div className="text-left sm:text-right">
                    <p className="text-xs text-muted-foreground">Tổng thanh toán</p>
                    <p className="font-mono text-lg font-bold text-foreground">
                      {formatPrice(totalNumeric)}
                    </p>
                  </div>
                </div>

                {order.items && order.items.length > 0 && (
                  <div className="mt-3 space-y-1.5">
                    {order.items.slice(0, 3).map((item) => (
                      <div
                        key={item.id}
                        className="flex items-center justify-between gap-3 text-sm"
                      >
                        <span className="text-foreground truncate">
                          <span className="font-mono font-semibold text-primary mr-1.5">
                            {item.quantity}x
                          </span>
                          {item.productName}
                        </span>
                        <span className="font-mono text-xs text-muted-foreground shrink-0">
                          {formatPrice(Number(item.subtotal || 0))}
                        </span>
                      </div>
                    ))}
                    {order.items.length > 3 && (
                      <p className="text-xs text-muted-foreground">
                        + {order.items.length - 3} món khác
                      </p>
                    )}
                  </div>
                )}

                <div className="mt-4 flex flex-col gap-3 border-t border-border/60 pt-3.5 sm:flex-row sm:items-center sm:justify-between">
                  <p className="text-xs text-muted-foreground truncate">
                    {fullAddress
                      ? `Giao tới: ${fullAddress}`
                      : "Nhận tại chi nhánh Hanbi Sushi"}
                  </p>

                  <Button
                    asChild
                    variant="outline"
                    size="sm"
                    className="h-9 rounded-lg font-medium self-start sm:self-auto shrink-0"
                  >
                    <Link href={buildTrackOrderHref(order, customerPhone)}>
                      <span>Theo dõi đơn hàng</span>
                      <ChevronRight className="ml-1 size-4" />
                    </Link>
                  </Button>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}

interface AccountDashboardProps {
  customer: CustomerProfile;
  activeTab: AccountTab;
  onSelectTab: (tab: AccountTab) => void;
  onProfileUpdated: (profile: CustomerProfile) => void;
  onLogout: () => Promise<void>;
}

function AccountDashboard({
  customer,
  activeTab,
  onSelectTab,
  onProfileUpdated,
  onLogout,
}: AccountDashboardProps) {
  const [isLoggingOut, setIsLoggingOut] = React.useState(false);

  const handleLogoutClick = async () => {
    setIsLoggingOut(true);
    try {
      await onLogout();
    } finally {
      setIsLoggingOut(false);
    }
  };

  const tabs: Array<{
    id: AccountTab;
    label: string;
    mobileLabel: string;
    icon: React.ComponentType<{ className?: string }>;
  }> = [
    {
      id: "profile",
      label: "Hồ sơ cá nhân",
      mobileLabel: "Hồ sơ",
      icon: User,
    },
    {
      id: "addresses",
      label: "Sổ địa chỉ",
      mobileLabel: "Địa chỉ",
      icon: MapPin,
    },
    {
      id: "orders",
      label: "Lịch sử đơn hàng",
      mobileLabel: "Đơn hàng",
      icon: Package,
    },
  ];

  const initialChar =
    customer.fullName?.trim().charAt(0).toUpperCase() || "和";

  return (
    <div className="mx-auto w-full max-w-6xl px-3.5 py-4 pb-24 sm:px-6 sm:py-8 md:pb-12 lg:px-8 lg:py-10 space-y-4 sm:space-y-6">
      {/* Compact Member Header Card + Segmented Pill Navigation */}
      <header className="rounded-2xl border border-border/75 bg-card p-4 sm:p-6 shadow-xs">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 sm:gap-4 min-w-0">
            <div className="relative flex size-11 sm:size-13 shrink-0 items-center justify-center rounded-2xl border border-primary/30 bg-primary/10 font-serif text-lg sm:text-xl font-bold text-primary select-none">
              <span>{initialChar}</span>
              <span
                aria-hidden="true"
                className="absolute -bottom-0.5 -right-0.5 size-2.5 sm:size-3 rounded-full bg-emerald-500 ring-2 ring-card"
              />
            </div>

            <div className="min-w-0">
              <div className="inline-flex items-center gap-1.5 text-[10px] font-mono font-semibold uppercase tracking-[0.18em] text-primary">
                <span>THÀNH VIÊN • 会員</span>
              </div>
              <h1 className="font-serif text-lg sm:text-2xl font-bold tracking-tight text-foreground truncate leading-snug">
                {customer.fullName}
              </h1>
              <p className="text-xs text-muted-foreground truncate">
                {customer.email}
                {customer.phone ? (
                  <>
                    {" "}
                    • <span className="font-mono">{customer.phone}</span>
                  </>
                ) : null}
              </p>
            </div>
          </div>

          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => void handleLogoutClick()}
            disabled={isLoggingOut}
            aria-label="Đăng xuất"
            className="h-9 shrink-0 rounded-full border-border/80 bg-muted/35 px-3 sm:px-3.5 text-xs font-medium text-muted-foreground hover:border-destructive/35 hover:bg-destructive/10 hover:text-destructive"
          >
            <LogOut className="size-3.5 sm:mr-1.5" />
            <span className="hidden sm:inline">
              {isLoggingOut ? "Đang xuất..." : "Đăng xuất"}
            </span>
            <span className="sm:hidden ml-1">
              {isLoggingOut ? "..." : "Thoát"}
            </span>
          </Button>
        </div>

        {/* 3-Column Segmented Pill Tabs — Không tràn ngang, không thanh cuộn */}
        <nav
          aria-label="Quản lý tài khoản"
          className="mt-4 grid grid-cols-3 gap-1 rounded-xl sm:rounded-full border border-border/60 bg-muted/45 dark:bg-background/50 p-1"
        >
          {tabs.map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => onSelectTab(tab.id)}
                className={cn(
                  "flex items-center justify-center gap-1.5 rounded-lg sm:rounded-full py-2 px-2 text-xs sm:text-sm transition-all cursor-pointer select-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/30",
                  isActive
                    ? "bg-primary text-primary-foreground font-semibold shadow-xs"
                    : "text-muted-foreground hover:text-foreground font-medium",
                )}
              >
                <Icon className="size-3.5 shrink-0" />
                <span className="sm:hidden truncate">{tab.mobileLabel}</span>
                <span className="hidden sm:inline truncate">{tab.label}</span>
              </button>
            );
          })}
        </nav>
      </header>

      {/* Active Section */}
      {activeTab === "profile" && (
        <ProfileTab customer={customer} onProfileUpdated={onProfileUpdated} />
      )}
      {activeTab === "addresses" && <AddressesTab customer={customer} />}
      {activeTab === "orders" && <OrdersTab customerPhone={customer.phone} />}
    </div>
  );
}

const DEFAULT_EDITORIAL_DISH_IMAGE =
  "https://images.unsplash.com/photo-1579871494447-9811cf80d66c?auto=format&fit=crop&w=1200&q=85";

const DESKTOP_AUTH_HIGHLIGHTS = [
  "Sổ địa chỉ 1 chạm",
  "Theo dõi bếp thời gian thực",
  "Đóng hộp giữ lạnh chuẩn Nhật",
];

const emptySubscribe = () => () => { };

interface AccountAuthSplitViewProps {
  activeMode: AuthMode;
  redirectTarget: string | null;
  onModeChange: (mode: AuthMode) => void;
  onBackClick: () => void;
  onAuthSuccess: () => void;
}

function AccountAuthSplitView({
  activeMode,
  redirectTarget,
  onModeChange,
  onBackClick,
  onAuthSuccess,
}: AccountAuthSplitViewProps) {
  const { brandStory } = useStoreConfig();
  const isMounted = React.useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false,
  );

  const configuredHeroTile = React.useMemo(() => {
    if (!isMounted || !Array.isArray(brandStory?.craftTiles)) return null;
    const candidate = brandStory.craftTiles.find(
      (tile) =>
        tile.imageUrl?.trim() &&
        (tile.imageUrl.trim().startsWith("/") ||
          tile.imageUrl.trim().startsWith("http://") ||
          tile.imageUrl.trim().startsWith("https://")),
    );
    return candidate
      ? {
        src: candidate.imageUrl.trim(),
        caption:
          candidate.caption?.trim() ||
          "Nghệ thuật Sushi & Sashimi tươi sống mỗi ngày",
      }
      : null;
  }, [isMounted, brandStory]);

  const dishImageSrc = configuredHeroTile?.src || DEFAULT_EDITORIAL_DISH_IMAGE;
  const dishCaption =
    configuredHeroTile?.caption ||
    "Nghệ thuật Sushi & Sashimi tươi sống mỗi ngày";

  return (
    <div className="mx-auto w-full max-w-6xl flex-1 px-4 py-4 sm:px-6 sm:py-6 lg:px-8 lg:py-4 min-h-[calc(100dvh-4rem)] md:min-h-dvh flex items-center justify-center">
      {/* Unified Split-Screen Card trên Desktop (lg:) / Standalone Card trên Mobile */}
      <div className="w-full lg:max-w-[1040px] lg:rounded-[32px] lg:border lg:border-border/75 lg:bg-muted/30 lg:dark:bg-card/90 lg:p-3 lg:shadow-2xl lg:shadow-black/8 lg:dark:shadow-black/50 grid grid-cols-1 lg:grid-cols-12 items-stretch">
        {/* ==================== CỘT TRÁI (CHỈ DESKTOP lg:): INSET FRAMED VISUAL PANEL ==================== */}
        <div className="hidden lg:flex lg:col-span-6">
          <div className="group relative w-full min-h-[510px] rounded-[24px] overflow-hidden bg-neutral-950 p-7 xl:p-8 flex flex-col justify-between text-white border border-white/10">
            <SafeImage
              src={dishImageSrc}
              alt="Khay sushi nghệ nhân Hanbi Sushi"
              fill
              sizes="45vw"
              className="object-cover object-center transition-transform duration-700 ease-out group-hover:scale-105 motion-reduce:transition-none motion-reduce:transform-none"
              fallbackSrc="/images/placeholder-dish.svg"
              fallbackText={dishCaption}
            />

            {/* Lớp phủ Gradient điện ảnh giúp nổi bật chữ và tạo chiều sâu */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/90 via-black/35 to-black/35"
            />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_top_right,rgba(220,38,38,0.18),transparent_55%)]"
            />

            {/* Thanh đỉnh trong khung ảnh: Brand Link & Trạng thái giao hàng */}
            <div className="relative z-10 flex items-center justify-between gap-3">
              <Link
                href="/"
                className="inline-flex items-center gap-2.5 rounded-full border border-white/15 bg-black/40 px-3.5 py-1.5 backdrop-blur-md transition-colors hover:bg-black/60 hover:border-white/30"
              >
                <span
                  aria-hidden="true"
                  className="flex size-5 items-center justify-center rounded-full bg-primary text-[11px] font-serif font-bold text-primary-foreground"
                >
                  和
                </span>
                <span className="font-mono text-[11px] font-semibold uppercase tracking-[0.16em] text-white">
                  HANBI SUSHI
                </span>
              </Link>

              <span className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-black/40 px-3 py-1 text-[11px] font-medium text-white/90 backdrop-blur-md">
                <span className="size-1.5 rounded-full bg-emerald-400 animate-pulse" />
                <span>Fresh Take-Away • TP.HCM</span>
              </span>
            </div>

            {/* Nội dung điểm nhấn phía dưới khung ảnh */}
            <div className="relative z-10 mt-auto pt-8 space-y-3.5">
              <div className="inline-flex items-center gap-2.5 text-[10px] font-mono uppercase tracking-[0.22em] text-white/75">
                <span className="h-px w-6 bg-primary" />
                <span>OMOTENASHI • 旬の寿司</span>
              </div>

              <blockquote className="font-serif text-xl xl:text-2xl font-bold leading-snug tracking-tight text-white">
                “Tinh hoa sushi tươi sống, chế biến riêng ngay khi bạn đặt món.”
              </blockquote>

              <p className="text-xs leading-relaxed text-white/75 max-w-md">
                Đồng bộ sổ địa chỉ giao nhanh tại TP.HCM, theo dõi tiến độ bếp
                trực tiếp và lưu lại những thực đơn yêu thích của riêng bạn.
              </p>

              {/* Các tag tiện ích dạng Glass Pill gọn gàng */}
              <div className="flex flex-wrap items-center gap-2 pt-0.5">
                {DESKTOP_AUTH_HIGHLIGHTS.map((label) => (
                  <span
                    key={label}
                    className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/10 px-2.5 py-1 text-[11px] font-medium text-white/95 backdrop-blur-md"
                  >
                    <CheckCircle2 className="size-3 text-primary shrink-0" />
                    <span>{label}</span>
                  </span>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* ==================== CỘT PHẢI (100% TRÊN MOBILE & DESKTOP): SOFT PILL AUTH FORM ==================== */}
        <section className="lg:col-span-6 flex items-center justify-center w-full">
          <div className="w-full max-w-[440px] mx-auto rounded-[28px] sm:rounded-[32px] border border-border/70 bg-muted/35 dark:bg-card/90 p-6 sm:p-8 shadow-sm lg:max-w-[470px] lg:rounded-none lg:border-0 lg:bg-transparent lg:dark:bg-transparent lg:px-6 lg:py-4 xl:px-8 lg:shadow-none">
            <AuthFormPanel
              activeMode={activeMode}
              redirectTarget={redirectTarget}
              onModeChange={onModeChange}
              onBackClick={onBackClick}
              onSuccess={onAuthSuccess}
              idPrefix="auth-page"
            />
          </div>
        </section>
      </div>
    </div>
  );
}

export function AccountView() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const queryClient = useQueryClient();

  const {
    customer,
    isAuthenticated,
    isLoading,
    hasInitialized,
    setCustomer,
    logout,
  } = useAuth();

  const [redirectingTarget, setRedirectingTarget] = React.useState<
    string | null
  >(null);

  const rawTab = searchParams.get("tab");
  const activeTab: AccountTab =
    rawTab === "addresses" || rawTab === "orders" ? rawTab : "profile";

  const rawMode = searchParams.get("mode");
  const activeAuthMode: AuthMode =
    rawMode === "register"
      ? "register"
      : rawMode === "forgot"
        ? "forgot"
        : "login";

  const safeRedirect = resolveSafeRedirectPath(searchParams.get("redirect"));

  const handleSelectTab = (tab: AccountTab) => {
    router.replace(`/account?tab=${tab}`, { scroll: false });
  };

  const handleAuthModeChange = (mode: AuthMode) => {
    const params = new URLSearchParams({ mode });
    if (safeRedirect) {
      params.set("redirect", safeRedirect);
    }
    router.replace(`/account?${params.toString()}`, { scroll: false });
  };

  const handleBackClick = () => {
    if (activeAuthMode === "forgot") {
      handleAuthModeChange("login");
      return;
    }
    router.push(safeRedirect || "/");
  };

  const handleAuthSuccess = () => {
    if (safeRedirect) {
      setRedirectingTarget(safeRedirect);
      router.push(safeRedirect);
    }
  };

  const handleLogout = async () => {
    await logout();
    queryClient.removeQueries({ queryKey: queryKeys.customerAddresses });
    queryClient.removeQueries({ queryKey: queryKeys.myOrders });
    toast.success("Đã đăng xuất tài khoản.");
  };

  if (redirectingTarget) {
    return (
      <div className="min-h-[60vh] flex flex-col items-center justify-center px-4 text-center gap-3">
        <Loader2 className="size-6 animate-spin text-primary" />
        <p className="text-sm font-medium text-foreground">
          Đang chuyển hướng quay lại trang của bạn...
        </p>
      </div>
    );
  }

  if (!hasInitialized || (isLoading && !customer)) {
    return (
      <div className="mx-auto w-full max-w-6xl flex-1 px-4 py-4 sm:px-6 sm:py-6 lg:px-8 lg:py-4 min-h-[calc(100dvh-4rem)] md:min-h-dvh flex items-center justify-center">
        <div className="w-full lg:max-w-[1040px] lg:rounded-[32px] lg:border lg:border-border/75 lg:bg-muted/30 lg:dark:bg-card/90 lg:p-3 grid grid-cols-1 lg:grid-cols-12 items-stretch">
          <div className="hidden lg:flex lg:col-span-6">
            <Skeleton className="w-full min-h-[510px] rounded-[24px]" />
          </div>
          <div className="lg:col-span-6 flex items-center justify-center w-full">
            <div className="w-full max-w-[440px] rounded-[28px] sm:rounded-[32px] border border-border/70 bg-muted/35 p-6 sm:p-8 space-y-4 lg:max-w-[470px] lg:rounded-none lg:border-0 lg:bg-transparent lg:px-6 lg:py-4">
              <div className="flex justify-between items-center">
                <Skeleton className="size-9 rounded-full" />
                <Skeleton className="h-3 w-24" />
              </div>
              <div className="space-y-2 text-center pt-1">
                <Skeleton className="size-9 mx-auto rounded-lg" />
                <Skeleton className="h-7 w-40 mx-auto" />
                <Skeleton className="h-4 w-56 mx-auto" />
              </div>
              <Skeleton className="h-11 w-full rounded-full" />
              <Skeleton className="h-11 w-full rounded-full" />
              <Skeleton className="h-11 w-full rounded-full" />
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (!isAuthenticated || !customer) {
    return (
      <AccountAuthSplitView
        activeMode={activeAuthMode}
        redirectTarget={safeRedirect}
        onModeChange={handleAuthModeChange}
        onBackClick={handleBackClick}
        onAuthSuccess={handleAuthSuccess}
      />
    );
  }

  return (
    <AccountDashboard
      key={customer.id}
      customer={customer}
      activeTab={activeTab}
      onSelectTab={handleSelectTab}
      onProfileUpdated={(updated) => setCustomer(updated)}
      onLogout={handleLogout}
    />
  );
}
