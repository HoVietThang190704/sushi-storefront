"use client";

import * as React from "react";
import { useQueryClient } from "@tanstack/react-query";
import {
  CheckCircle2,
  Loader2,
  MapPin,
  Pencil,
  Plus,
  RefreshCw,
  Trash2,
} from "lucide-react";
import { toast } from "sonner";
import { WardPickerModal } from "@/components/location/ward-picker-modal";
import { DeliveryLocationCard } from "@/components/location/delivery-location-card";
import { DeliveryWardField } from "@/components/location/delivery-ward-field";
import { BranchPickerModal } from "@/components/location/branch-picker-modal";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { VIETNAM_PHONE_REGEX } from "@/config/site.config";
import { branchServesWard, useBranchPicker } from "@/hooks/use-branch-picker";
import {
  queryKeys,
  useCustomerAddresses,
  useShippingLocations,
} from "@/hooks/use-queries";
import {
  createCustomerAddress,
  deleteCustomerAddress,
  updateCustomerAddress,
  type CustomerAddress,
  type CustomerProfile,
  type WardLocationItem,
} from "@/lib/api";
import { cn } from "@/lib/utils";

const ADDRESS_LABEL_PRESETS = ["Nhà riêng", "Văn phòng", "Khác"];
const EMPTY_LOCATIONS: WardLocationItem[] = [];

export interface AddressesTabProps {
  customer: CustomerProfile;
}

export function AddressesTab({ customer }: AddressesTabProps) {
  const queryClient = useQueryClient();
  const {
    data: addresses = [],
    isLoading,
    isError,
    refetch,
  } = useCustomerAddresses(true);
  const { data: locations = EMPTY_LOCATIONS } = useShippingLocations();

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

  const [isWardPickerOpen, setIsWardPickerOpen] = React.useState(false);
  const [selectedBranchId, setSelectedBranchId] = React.useState<string>("");
  const [confirmDeleteId, setConfirmDeleteId] = React.useState<string | null>(
    null,
  );
  const [pendingActionId, setPendingActionId] = React.useState<string | null>(
    null,
  );

  const effectiveBranchId = React.useMemo(() => {
    if (selectedBranchId) return selectedBranchId;
    if (!ward) return "";
    const matched = locations.find((l) => l.ward === ward);
    return (
      matched?.defaultBranch?.id || matched?.supportedBranches[0]?.id || ""
    );
  }, [selectedBranchId, ward, locations]);

  // Đổi phường -> bỏ chi nhánh đã chọn nếu chi nhánh đó không giao tới phường mới
  const applyWard = React.useCallback(
    (nextWard: string, nextDistrict: string) => {
      setWard(nextWard);
      setDistrict(nextDistrict);
      setSelectedBranchId((prev) =>
        prev && !branchServesWard(locations, nextWard, prev) ? "" : prev,
      );
    },
    [locations],
  );

  const branchPicker = useBranchPicker({
    locations,
    currentWard: ward,
    onWardDetected: applyWard,
    currentStreet: streetAddress,
    onStreetDetected: setStreetAddress,
  });

  const currentWardInfo = React.useMemo(
    () => (ward ? locations.find((l) => l.ward === ward) : undefined),
    [locations, ward],
  );

  const openCreateForm = () => {
    setEditingId(null);
    setLabel("Nhà riêng");
    setRecipientName(customer.fullName || "");
    setRecipientPhone(customer.phone || "");
    setStreetAddress("");
    setWard("");
    setDistrict("");
    setSelectedBranchId("");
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
    setSelectedBranchId("");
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

            {/* Chọn Chi nhánh cửa hàng */}
            <DeliveryLocationCard
              mode="address-book"
              branchesWithGeo={branchPicker.branchesWithGeo}
              selectedBranchId={effectiveBranchId}
              userCoords={branchPicker.userCoords}
              onOpenBranchPicker={branchPicker.openPicker}
            />

            <DeliveryWardField
              ward={ward}
              district={district}
              isSupported={currentWardInfo?.isSupported}
              disabled={isSaving}
              onOpenWardPicker={() => setIsWardPickerOpen(true)}
            />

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
                aria-describedby="addr-street-hint"
                className="h-10.5 rounded-lg"
              />
              <p id="addr-street-hint" className="text-xs text-muted-foreground leading-relaxed">
                Vui lòng ghi rõ số nhà, hẻm, tên đường, tòa nhà / căn hộ để shipper giao đúng chỗ.
              </p>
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
                          className="shrink-0 bg-primary/10 text-primary border border-primary/20 text-xs"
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

      <BranchPickerModal
        isOpen={branchPicker.isOpen}
        onClose={branchPicker.closePicker}
        locations={locations}
        branchesWithGeo={branchPicker.branchesWithGeo}
        userCoords={branchPicker.userCoords}
        isLocating={branchPicker.isLocating}
        hasDeniedGps={branchPicker.hasDeniedGps}
        onRequestLocation={branchPicker.requestLocation}
        selectedBranchId={effectiveBranchId}
        customerWard={ward}
        onSelectBranch={setSelectedBranchId}
      />

      <WardPickerModal
        isOpen={isWardPickerOpen}
        onClose={() => setIsWardPickerOpen(false)}
        locations={locations}
        selectedWard={ward}
        onSelectWard={applyWard}
      />
    </div>
  );
}

