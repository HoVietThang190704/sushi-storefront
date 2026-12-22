"use client";

import * as React from "react";
import { Search, X, MapPin } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { ModalPortal } from "@/components/ui/modal-portal";
import type { WardLocationItem } from "@/lib/api";
import { normalizeViText } from "@/lib/geo/text";
import { cn } from "@/lib/utils";

interface WardPickerModalProps {
  isOpen: boolean;
  onClose: () => void;
  locations: WardLocationItem[];
  selectedWard: string;
  onSelectWard: (ward: string, district: string) => void;
}


const byWardOrder = (a: WardLocationItem, b: WardLocationItem) => {
  if (a.isSupported !== b.isSupported) return a.isSupported ? -1 : 1;
  return a.ward.localeCompare(b.ward, "vi");
};

export function WardPickerModal({
  isOpen,
  onClose,
  locations,
  selectedWard,
  onSelectWard,
}: WardPickerModalProps) {
  const [searchWardQuery, setSearchWardQuery] = React.useState("");
  const [wardFilterTab, setWardFilterTab] = React.useState<"all" | "supported">("all");

  const supportedWardsCount = React.useMemo(() => {
    return locations.filter((l) => l.isSupported).length;
  }, [locations]);

  const filteredWards = React.useMemo(() => {
    let list = locations;
    if (wardFilterTab === "supported") {
      list = list.filter((l) => l.isSupported);
    }

    // Không phân biệt dấu / hoa thường: gõ không dấu vẫn tìm ra
    const q = normalizeViText(searchWardQuery);
    if (!q) return list.slice().sort(byWardOrder);

    return list
      .filter((loc) =>
        normalizeViText(
          `${loc.ward} ${loc.formerWards ?? ""} ${loc.district ?? ""}`
        ).includes(q)
      )
      .sort(byWardOrder);
  }, [locations, searchWardQuery, wardFilterTab]);

  return (
    <ModalPortal isOpen={isOpen} onClose={onClose}>
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-lg bg-card border border-border/80 shadow-2xl rounded-t-3xl sm:rounded-lg flex flex-col max-h-[85vh] sm:max-h-[78vh] overflow-hidden animate-in slide-in-from-bottom duration-250"
        role="dialog"
        aria-modal="true"
        aria-labelledby="modal-address-title"
      >
        {/* Thanh kéo vuốt trên mobile */}
        <div className="w-12 h-1.5 rounded-full bg-muted-foreground/25 mx-auto my-2.5 shrink-0 sm:hidden" />

        {/* Header Modal */}
        <div className="px-4 py-3 border-b border-border/60 flex items-center justify-between shrink-0 bg-muted/20">
          <div className="flex items-center gap-2">
            <div className="size-7 rounded-lg bg-primary/10 text-primary flex items-center justify-center">
              <MapPin className="size-4" />
            </div>
            <div>
              <h3 id="modal-address-title" className="font-bold text-sm sm:text-base text-foreground">
                Chọn Phường / Xã TP.HCM
              </h3>
              <p className="text-3xs text-muted-foreground">
                {locations.length} phường / xã · tra cứu được cả tên cũ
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

        {/* Ô tìm kiếm thông minh & Tabs lọc */}
        <div className="p-3 sm:p-3.5 border-b border-border/60 shrink-0 bg-card space-y-2">
          <div className="relative">
            <Search className="size-4 text-muted-foreground absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <Input
              type="text"
              autoFocus
              placeholder="Tìm theo tên phường mới hoặc tên cũ..."
              value={searchWardQuery}
              onChange={(e) => setSearchWardQuery(e.target.value)}
              className="pl-9.5 pr-8 h-10.5 rounded-md text-sm bg-muted/30 focus-visible:bg-background"
            />
            {searchWardQuery && (
              <button
                type="button"
                onClick={() => setSearchWardQuery("")}
                className="size-6 absolute right-2.5 top-1/2 -translate-y-1/2 flex items-center justify-center text-muted-foreground hover:text-foreground"
                aria-label="Xóa tìm kiếm"
              >
                <X className="size-3.5" />
              </button>
            )}
          </div>

          {/* Lọc: Tất cả / Có giao hàng (số lượng lấy từ API) */}
          <div className="flex items-center gap-1.5 text-2xs">
            <button
              type="button"
              onClick={() => setWardFilterTab("all")}
              className={cn(
                "min-h-0 h-7 px-2.5 rounded-md font-semibold shrink-0 transition-colors border",
                wardFilterTab === "all"
                  ? "bg-primary text-primary-foreground border-primary"
                  : "bg-muted/40 text-muted-foreground border-border/40 hover:text-foreground"
              )}
            >
              Tất cả ({locations.length})
            </button>
            <button
              type="button"
              onClick={() => setWardFilterTab("supported")}
              className={cn(
                "min-h-0 h-7 px-2.5 rounded-md font-semibold shrink-0 transition-colors border flex items-center gap-1",
                wardFilterTab === "supported"
                  ? "bg-primary text-primary-foreground border-primary"
                  : "bg-muted/40 text-muted-foreground border-border/40 hover:text-foreground"
              )}
            >
              <span className="size-1.5 rounded-full bg-emerald-500" />
              <span>Có giao hàng ({supportedWardsCount})</span>
            </button>
          </div>

        </div>

        {/* Danh sách Phường / Xã */}
        <div className="flex-1 overflow-y-auto overscroll-contain divide-y divide-border/40 p-1.5">
          {filteredWards.length === 0 ? (
            <div className="py-12 text-center text-muted-foreground space-y-2">
              <MapPin className="size-8 mx-auto text-muted-foreground/40" />
              <p className="text-sm font-medium">Không tìm thấy phường/xã nào phù hợp</p>
              <p className="text-xs">Hãy thử tìm theo tên phường mới hoặc tên phường/quận cũ</p>
              {wardFilterTab === "supported" && (
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => setWardFilterTab("all")}
                  className="mt-2 text-xs"
                >
                  Xem tất cả {locations.length} phường / xã
                </Button>
              )}
            </div>
          ) : (
            filteredWards.map((w) => {
              const isSelected = selectedWard === w.ward;
              return (
                <button
                  key={w.wardCode || w.ward}
                  type="button"
                  onClick={() => {
                    onSelectWard(w.ward, w.district);
                    onClose();
                  }}
                  className={cn(
                    "w-full text-left px-3.5 py-3 rounded-md flex items-center justify-between gap-3 transition-colors",
                    isSelected
                      ? "bg-primary/10 border border-primary/35"
                      : "hover:bg-muted/40 active:bg-muted/60"
                  )}
                >
                  <div className="space-y-1 min-w-0 flex-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span
                        className={cn(
                          "text-sm font-semibold truncate",
                          isSelected ? "text-primary font-bold" : "text-foreground"
                        )}
                      >
                        {w.ward}
                      </span>
                      {w.isSupported ? (
                        <span className="text-3xs px-2 py-0.5 rounded-full font-medium bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border border-emerald-500/20 shrink-0">
                          Có giao hàng
                        </span>
                      ) : (
                        <span className="text-3xs px-2 py-0.5 rounded-full font-medium bg-muted text-muted-foreground shrink-0">
                          Chưa hỗ trợ
                        </span>
                      )}
                    </div>

                    <p className="text-xs text-muted-foreground line-clamp-2 leading-relaxed">
                      {w.district}
                      {w.formerWards && (
                        <span className="text-muted-foreground/80"> • Trước đây: {w.formerWards}</span>
                      )}
                    </p>
                  </div>

                </button>
              );
            })
          )}
        </div>

        {/* Footer Modal */}
        <div className="p-3 border-t border-border/60 shrink-0 bg-muted/20 flex items-center justify-between text-2xs text-muted-foreground px-4">
          <span>Đang hiển thị {filteredWards.length} kết quả</span>
          <span>Bấm vào để chọn</span>
        </div>
      </div>
    </ModalPortal>
  );
}

