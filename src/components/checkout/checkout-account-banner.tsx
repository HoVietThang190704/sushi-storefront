"use client";

import Link from "next/link";
import {
  BookMarked,
  CheckCircle2,
  ChevronDown,
  LogIn,
  Sparkles,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import type { CustomerAddress, CustomerProfile } from "@/lib/api";
import { cn } from "@/lib/utils";

export interface CheckoutAccountBannerProps {
  isAuthenticated: boolean;
  hasInitialized: boolean;
  customer: CustomerProfile | null;
  savedAddresses: CustomerAddress[];
  activeSavedAddress: CustomerAddress | null;
  isAddressBookPickerOpen: boolean;
  onToggleAddressBookPicker: () => void;
  onSelectSavedAddress: (addr: CustomerAddress) => void;
}

/** Thành viên: chọn nhanh từ sổ địa chỉ. Khách vãng lai: gợi ý đăng nhập / tạo tài khoản. */
export function CheckoutAccountBanner({
  isAuthenticated,
  hasInitialized,
  customer,
  savedAddresses,
  activeSavedAddress,
  isAddressBookPickerOpen,
  onToggleAddressBookPicker,
  onSelectSavedAddress,
}: CheckoutAccountBannerProps) {
  if (isAuthenticated && customer) {
    return (
      <div className="rounded-lg border border-primary/25 bg-primary/[0.04] p-3.5 sm:p-4 space-y-2.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <Sparkles className="size-4 text-primary shrink-0" />
            <p className="text-xs sm:text-sm text-foreground truncate">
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
              className="h-8 px-3 text-xs font-semibold border-primary/30 text-primary hover:bg-primary/10 rounded-md gap-1.5"
            >
              <BookMarked className="size-3.5" />
              <span>Sổ địa chỉ ({savedAddresses.length})</span>
              <ChevronDown
                className={cn(
                  "size-3.5 transition-transform",
                  isAddressBookPickerOpen && "rotate-180"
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
          <div className="space-y-1.5 pt-2 border-t border-primary/15">
            {savedAddresses.map((addr) => {
              const isSelected = activeSavedAddress?.id === addr.id;
              return (
                <button
                  key={addr.id}
                  type="button"
                  onClick={() => onSelectSavedAddress(addr)}
                  className={cn(
                    "w-full text-left rounded-md border p-2.5 transition-colors flex items-start justify-between gap-2.5",
                    isSelected
                      ? "border-primary bg-background shadow-2xs"
                      : "border-border/70 bg-background/80 hover:border-primary/40 hover:bg-background"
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
                    <p className="text-xs font-medium text-foreground/90">
                      {addr.recipientName} • {addr.recipientPhone}
                    </p>
                    <p className="text-xs text-muted-foreground truncate">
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
    );
  }

  if (!hasInitialized) return null;

  return (
    <div className="rounded-lg border border-border/80 border-l-2 border-l-primary/70 bg-card px-3.5 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 shadow-2xs">
      <p className="text-xs text-muted-foreground leading-relaxed">
        Bạn có tài khoản thành viên? Đăng nhập để chọn nhanh sổ địa chỉ —
        hoặc đặt như{" "}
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
  );
}
