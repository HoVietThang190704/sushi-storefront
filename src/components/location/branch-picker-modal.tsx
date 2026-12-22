"use client";

import * as React from "react";
import {
  Crosshair,
  ExternalLink,
  Loader2,
  MapPinOff,
  Search,
  Store,
  X,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ModalPortal } from "@/components/ui/modal-portal";
import type { WardLocationItem } from "@/lib/api";
import type { Coordinates } from "@/lib/geo/coords";
import { formatBranchDistance } from "@/lib/geo/distance";
import {
  getBranchDisplayAddress,
  resolveBranchDirectionsUrl,
} from "@/lib/geo/google-maps";
import type { BranchWithGeo } from "@/lib/geo/types";
import { cn } from "@/lib/utils";

export interface BranchPickerModalProps {
  isOpen: boolean;
  onClose: () => void;
  locations: WardLocationItem[];
  branchesWithGeo: BranchWithGeo[];
  userCoords?: Coordinates | null;
  isLocating?: boolean;
  hasDeniedGps?: boolean;
  onRequestLocation?: () => void;
  selectedBranchId?: string | null;
  /** Phường giao hàng của khách – chi nhánh không giao tới phường này sẽ bị khoá. */
  customerWard?: string;
  onSelectBranch: (branchId: string) => void;
}

function LocationStatusBanner({
  isLocating,
  hasDeniedGps,
  onRequestLocation,
}: {
  isLocating: boolean;
  hasDeniedGps: boolean;
  onRequestLocation?: () => void;
}) {
  if (isLocating) {
    return (
      <div className="mx-3 mt-3 rounded-md border border-primary/25 bg-primary/5 p-2.5 flex items-center gap-2 text-2xs text-foreground">
        <Loader2 className="size-3.5 animate-spin text-primary shrink-0" />
        <span>Đang lấy vị trí của bạn để tính khoảng cách…</span>
      </div>
    );
  }

  return (
    <div
      className={cn(
        "mx-3 mt-3 rounded-md border p-2.5 flex items-center justify-between gap-2",
        hasDeniedGps
          ? "border-amber-500/30 bg-amber-500/10"
          : "border-primary/25 bg-primary/5"
      )}
    >
      <span className="text-2xs text-foreground leading-relaxed flex items-start gap-1.5">
        {hasDeniedGps && (
          <MapPinOff className="size-3.5 text-amber-600 dark:text-amber-400 shrink-0 mt-px" />
        )}
        {hasDeniedGps
          ? "Bạn đã chặn quyền vị trí nên chưa xem được khoảng cách. Hãy cho phép vị trí trong cài đặt trình duyệt rồi bấm Thử lại."
          : "Bật vị trí để xem mỗi cửa hàng cách bạn bao xa và tự điền địa chỉ."}
      </span>
      {onRequestLocation && (
        <Button
          type="button"
          size="sm"
          onClick={onRequestLocation}
          className="h-7 px-2.5 text-[11px] font-semibold shrink-0 gap-1"
        >
          <Crosshair className="size-3" />
          <span>{hasDeniedGps ? "Thử lại" : "Bật vị trí"}</span>
        </Button>
      )}
    </div>
  );
}

function BranchListItem({
  branch,
  userCoords,
  isSelected,
  unavailableReason,
  onChoose,
}: {
  branch: BranchWithGeo;
  userCoords?: Coordinates | null;
  isSelected: boolean;
  unavailableReason: string | null;
  onChoose: (branch: BranchWithGeo) => void;
}) {
  const isDisabled = unavailableReason !== null;
  const distText = formatBranchDistance(branch, userCoords);
  const mapUrl = userCoords
    ? resolveBranchDirectionsUrl(branch, userCoords)
    : null;
  const displayAddress = getBranchDisplayAddress(branch.address);

  const choose = () => {
    if (!isDisabled) onChoose(branch);
  };

  return (
    <div
      onClick={choose}
      role="button"
      tabIndex={isDisabled ? -1 : 0}
      aria-disabled={isDisabled}
      onKeyDown={(e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          choose();
        }
      }}
      className={cn(
        "w-full text-left px-3.5 py-3 rounded-md flex items-center justify-between gap-3 transition-colors",
        isDisabled
          ? "opacity-55 cursor-not-allowed"
          : "cursor-pointer",
        isSelected
          ? "bg-primary/10 border border-primary/35"
          : !isDisabled && "hover:bg-muted/40 active:bg-muted/60"
      )}
    >
      <div className="space-y-1 min-w-0 flex-1">
        <span
          className={cn(
            "block text-sm font-semibold truncate",
            isSelected ? "text-primary font-bold" : "text-foreground"
          )}
        >
          {branch.name}
        </span>
        <p className="text-xs text-muted-foreground line-clamp-2 leading-relaxed">
          {displayAddress}
        </p>
        {unavailableReason && (
          <p className="text-2xs font-medium text-amber-700 dark:text-amber-400">
            {unavailableReason}
          </p>
        )}
      </div>

      {/* Cột phải: số KM + mở Google Maps (chỉ khi đã có vị trí khách) */}
      {userCoords && (distText || mapUrl) && (
        <div className="shrink-0">
          {mapUrl ? (
            <a
              href={mapUrl}
              target="_blank"
              rel="noopener noreferrer"
              onClick={(e) => e.stopPropagation()}
              title={
                branch.distanceIsApprox
                  ? "Khoảng cách ước tính – xem đường đi chính xác trên Google Maps"
                  : "Xem vị trí cửa hàng và khoảng cách trên Google Maps"
              }
              className="inline-flex items-center gap-1 rounded-md border border-border/80 bg-background/90 px-2.5 py-1.5 text-xs font-bold text-primary hover:border-primary/50 hover:bg-background transition-colors whitespace-nowrap tabular-nums"
            >
              {distText && <span>{distText}</span>}
              <ExternalLink className="size-3.5 shrink-0 text-muted-foreground" />
            </a>
          ) : (
            <span className="text-xs font-bold text-primary whitespace-nowrap tabular-nums">
              {distText}
            </span>
          )}
        </div>
      )}
    </div>
  );
}

function BranchPickerDialog({
  onClose,
  locations,
  branchesWithGeo,
  userCoords,
  isLocating = false,
  hasDeniedGps = false,
  onRequestLocation,
  selectedBranchId,
  customerWard,
  onSelectBranch,
}: Omit<BranchPickerModalProps, "isOpen">) {
  const [searchQuery, setSearchQuery] = React.useState("");

  const filteredBranches = React.useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return branchesWithGeo;
    return branchesWithGeo.filter(
      (b) =>
        b.name.toLowerCase().includes(q) ||
        b.address.toLowerCase().includes(q)
    );
  }, [branchesWithGeo, searchQuery]);

  // Chỉ khoá chi nhánh khi biết chắc phường của khách đang được hỗ trợ
  const servingBranchIds = React.useMemo(() => {
    if (!customerWard) return null;
    const info = locations.find((loc) => loc.ward === customerWard);
    if (!info?.isSupported) return null;
    return new Set(info.supportedBranches.map((b) => b.id));
  }, [locations, customerWard]);

  const handleChoose = (branch: BranchWithGeo) => {
    onSelectBranch(branch.id);
    onClose();
  };

  return (
    <div
      onClick={(e) => e.stopPropagation()}
      className="w-full max-w-lg bg-card border border-border/80 shadow-2xl rounded-t-3xl sm:rounded-lg flex flex-col max-h-[85vh] sm:max-h-[78vh] overflow-hidden animate-in slide-in-from-bottom duration-250"
      role="dialog"
      aria-modal="true"
      aria-labelledby="modal-store-branch-title"
    >
      {/* Thanh kéo vuốt trên mobile */}
      <div className="w-12 h-1.5 rounded-full bg-muted-foreground/25 mx-auto my-2.5 shrink-0 sm:hidden" />

      {/* Header Modal */}
      <div className="px-4 py-3 border-b border-border/60 flex items-center justify-between shrink-0 bg-muted/20">
        <div className="flex items-center gap-2">
          <div className="size-7 rounded-lg bg-primary/10 text-primary flex items-center justify-center">
            <Store className="size-4" />
          </div>
          <div>
            <h3
              id="modal-store-branch-title"
              className="font-bold text-sm sm:text-base text-foreground"
            >
              Chọn chi nhánh cửa hàng
            </h3>
            <p className="text-3xs text-muted-foreground">
              {userCoords
                ? "Đã sắp xếp theo khoảng cách gần vị trí của bạn"
                : "Chọn cửa hàng phục vụ giao hàng cho bạn"}
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={onClose}
          className="size-8 rounded-full flex items-center justify-center text-muted-foreground hover:text-foreground hover:bg-muted/60 transition-colors"
          aria-label="Đóng"
        >
          <X className="size-4.5" />
        </button>
      </div>

      {!userCoords && (
        <LocationStatusBanner
          isLocating={isLocating}
          hasDeniedGps={hasDeniedGps}
          onRequestLocation={onRequestLocation}
        />
      )}

      {/* Ô tìm kiếm */}
      <div className="p-3 sm:p-3.5 border-b border-border/60 shrink-0 bg-card">
        <div className="relative">
          <Search className="size-4 text-muted-foreground absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <Input
            type="text"
            placeholder="Tìm tên cửa hàng hoặc địa chỉ..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-9.5 pr-8 h-10.5 rounded-md text-sm bg-muted/30 focus-visible:bg-background"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery("")}
              className="size-6 absolute right-2.5 top-1/2 -translate-y-1/2 flex items-center justify-center text-muted-foreground hover:text-foreground"
              aria-label="Xóa tìm kiếm"
            >
              <X className="size-3.5" />
            </button>
          )}
        </div>
      </div>

      {/* Danh sách cửa hàng */}
      <div className="flex-1 overflow-y-auto overscroll-contain divide-y divide-border/40 p-1.5">
        {filteredBranches.length === 0 ? (
          <div className="py-12 text-center text-muted-foreground space-y-2">
            <Store className="size-8 mx-auto text-muted-foreground/40" />
            <p className="text-sm font-medium">
              Không tìm thấy cửa hàng nào phù hợp
            </p>
          </div>
        ) : (
          filteredBranches.map((branch) => (
            <BranchListItem
              key={branch.id}
              branch={branch}
              userCoords={userCoords}
              isSelected={selectedBranchId === branch.id}
              unavailableReason={
                servingBranchIds && !servingBranchIds.has(branch.id)
                  ? `Chưa giao tới ${customerWard}`
                  : null
              }
              onChoose={handleChoose}
            />
          ))
        )}
      </div>

      {/* Footer Modal */}
      <div className="p-3 border-t border-border/60 shrink-0 bg-muted/20 flex items-center justify-between text-2xs text-muted-foreground px-4">
        <span>Đang hiển thị {filteredBranches.length} chi nhánh</span>
        <span>Bấm vào để chọn</span>
      </div>
    </div>
  );
}

export function BranchPickerModal({
  isOpen,
  onClose,
  ...rest
}: BranchPickerModalProps) {
  return (
    <ModalPortal isOpen={isOpen} onClose={onClose}>
      {isOpen ? <BranchPickerDialog onClose={onClose} {...rest} /> : null}
    </ModalPortal>
  );
}
