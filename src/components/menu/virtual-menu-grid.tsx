"use client";

import * as React from "react";
import {
  useVirtualizer,
  useWindowVirtualizer,
  type Virtualizer,
  type VirtualItem,
} from "@tanstack/react-virtual";
import type { Product } from "@/lib/api";
import {
  MenuVirtualRowView,
  type MenuRowRenderOptions,
} from "@/components/menu/menu-virtual-row";
import {
  buildMenuVirtualRows,
  estimateMenuRowSize,
  getMenuGridClass,
  type MenuVirtualRow,
} from "@/components/menu/menu-virtual-rows";
import { useMenuGridColumns } from "@/hooks/use-menu-grid-columns";

export interface VirtualMenuGridProps {
  products: Product[];
  shouldGroupByCategory: boolean;
  isMounted: boolean;
  /** Khung cuộn đã xác định từ container cha (`null` = cửa sổ, `undefined` = chưa gắn DOM). */
  scroller?: HTMLElement | null;
  customerOrderingEnabled: boolean;
  contactPhone: string;
  contactPhoneTel: string;
  onBeforeNavigateDetail: () => void;
}

/**
 * Chiều cao THẬT đã đo của các hàng, giữ lại khi rời menu (vào chi tiết món).
 * Quay lại -> danh sách có đúng chiều cao ngay từ đầu nên khôi phục vị trí cuộn chính xác,
 * không bị lệch do chiều cao ước tính.
 */
const measurementSnapshots = new Map<string, VirtualItem[]>();

interface VirtualListProps {
  rows: MenuVirtualRow[];
  columns: number;
  cacheKey: string;
  options: MenuRowRenderOptions;
}

/**
 * Khoảng cách từ đầu vùng cuộn tới danh sách (header, thanh danh mục... ở phía trên).
 * Theo dõi bằng ResizeObserver để vị trí các hàng không lệch khi phần phía trên đổi chiều cao
 * (banner / ảnh tải xong, thanh lọc mở rộng...).
 */
function useListScrollMargin(
  listRef: React.RefObject<HTMLDivElement | null>,
  scroller: HTMLElement | null
): number {
  const [margin, setMargin] = React.useState(0);

  React.useLayoutEffect(() => {
    const list = listRef.current;
    if (!list) return;

    const update = () => {
      const top = list.getBoundingClientRect().top;
      const next = scroller
        ? top - scroller.getBoundingClientRect().top + scroller.scrollTop
        : top + window.scrollY;
      setMargin((prev) => (Math.abs(prev - next) < 1 ? prev : Math.round(next)));
    };

    update();
    const observed = scroller?.firstElementChild ?? document.body;
    const ro = new ResizeObserver(update);
    ro.observe(observed);
    return () => ro.disconnect();
  }, [listRef, scroller]);

  return margin;
}

/** Lưu chiều cao đã đo khi danh sách bị gỡ (rời trang) để lần sau dùng lại. */
function useSaveMeasurements(
  virtualizer: Virtualizer<HTMLElement, Element> | Virtualizer<Window, Element>,
  cacheKey: string
) {
  React.useEffect(
    () => () => {
      measurementSnapshots.set(cacheKey, virtualizer.takeSnapshot());
    },
    [virtualizer, cacheKey]
  );
}

function VirtualRowsBody({
  listRef,
  virtualizer,
  rows,
  scrollMargin,
  options,
}: {
  listRef: React.RefObject<HTMLDivElement | null>;
  virtualizer: Virtualizer<HTMLElement, Element> | Virtualizer<Window, Element>;
  rows: MenuVirtualRow[];
  scrollMargin: number;
  options: MenuRowRenderOptions;
}) {
  return (
    <div
      ref={listRef}
      style={{
        height: `${virtualizer.getTotalSize()}px`,
        width: "100%",
        position: "relative",
      }}
    >
      {virtualizer.getVirtualItems().map((item) => {
        const row = rows[item.index];
        if (!row) return null;
        return (
          <div
            key={item.key}
            data-index={item.index}
            ref={virtualizer.measureElement}
            style={{
              position: "absolute",
              top: 0,
              left: 0,
              width: "100%",
              transform: `translate3d(0, ${item.start - scrollMargin}px, 0)`,
            }}
          >
            <MenuVirtualRowView row={row} options={options} />
          </div>
        );
      })}
    </div>
  );
}

/** Mobile ViewPager: cuộn trong khung của tab (`[data-pager-scroll]`). */
function ContainerVirtualList({
  scroller,
  rows,
  columns,
  cacheKey,
  options,
}: VirtualListProps & { scroller: HTMLElement }) {
  const listRef = React.useRef<HTMLDivElement | null>(null);
  const scrollMargin = useListScrollMargin(listRef, scroller);
  const estimateSize = React.useCallback(
    (index: number) => estimateMenuRowSize(rows[index], columns),
    [rows, columns]
  );

  // eslint-disable-next-line react-hooks/incompatible-library
  const virtualizer = useVirtualizer({
    count: rows.length,
    getScrollElement: () => scroller,
    estimateSize,
    overscan: 4,
    scrollMargin,
    getItemKey: (index) => rows[index]?.id ?? index,
    initialMeasurementsCache: measurementSnapshots.get(cacheKey),
  });
  useSaveMeasurements(virtualizer, cacheKey);

  return (
    <VirtualRowsBody
      listRef={listRef}
      virtualizer={virtualizer}
      rows={rows}
      scrollMargin={scrollMargin}
      options={options}
    />
  );
}

/** Desktop / trang thường: cuộn theo cửa sổ. */
function WindowVirtualList({ rows, columns, cacheKey, options }: VirtualListProps) {
  const listRef = React.useRef<HTMLDivElement | null>(null);
  const scrollMargin = useListScrollMargin(listRef, null);
  const estimateSize = React.useCallback(
    (index: number) => estimateMenuRowSize(rows[index], columns),
    [rows, columns]
  );

  const virtualizer = useWindowVirtualizer({
    count: rows.length,
    estimateSize,
    overscan: 4,
    scrollMargin,
    getItemKey: (index) => rows[index]?.id ?? index,
    initialMeasurementsCache: measurementSnapshots.get(cacheKey),
  });
  useSaveMeasurements(virtualizer, cacheKey);

  return (
    <VirtualRowsBody
      listRef={listRef}
      virtualizer={virtualizer}
      rows={rows}
      scrollMargin={scrollMargin}
      options={options}
    />
  );
}

export function VirtualMenuGrid({
  products,
  shouldGroupByCategory,
  isMounted,
  scroller: externalScroller,
  customerOrderingEnabled,
  contactPhone,
  contactPhoneTel,
  onBeforeNavigateDetail,
}: VirtualMenuGridProps) {
  const columns = useMenuGridColumns(customerOrderingEnabled);
  const [wrapperEl, setWrapperEl] = React.useState<HTMLDivElement | null>(null);

  // undefined = chưa gắn vào DOM, chưa biết cuộn theo khung tab hay cửa sổ -> chưa vẽ danh sách
  // (trước đây vẽ tạm kiểu cửa sổ rồi đổi sang khung tab => dựng danh sách 2 lần, nháy / nhảy cuộn).
  const scroller: HTMLElement | null | undefined =
    externalScroller !== undefined
      ? externalScroller
      : isMounted && wrapperEl
        ? (wrapperEl.closest<HTMLElement>("[data-pager-scroll]") ?? null)
        : undefined;

  const rows = React.useMemo(
    () => buildMenuVirtualRows(products, shouldGroupByCategory, columns),
    [products, shouldGroupByCategory, columns]
  );

  const options = React.useMemo<MenuRowRenderOptions>(
    () => ({
      gridClass: getMenuGridClass(customerOrderingEnabled),
      shouldGroupByCategory,
      isMounted,
      customerOrderingEnabled,
      contactPhone,
      contactPhoneTel,
      onBeforeNavigateDetail,
    }),
    [
      customerOrderingEnabled,
      shouldGroupByCategory,
      isMounted,
      contactPhone,
      contactPhoneTel,
      onBeforeNavigateDetail,
    ]
  );

  const cacheKey = [
    scroller ? "pager" : "window",
    columns,
    shouldGroupByCategory ? "grouped" : "flat",
    rows.length,
    rows[0]?.id ?? "",
    rows[rows.length - 1]?.id ?? "",
  ].join("|");

  const listProps: VirtualListProps = { rows, columns, cacheKey, options };

  return (
    <div ref={setWrapperEl}>
      {scroller === undefined ? null : scroller ? (
        <ContainerVirtualList key={cacheKey} scroller={scroller} {...listProps} />
      ) : (
        <WindowVirtualList key={cacheKey} {...listProps} />
      )}

      {products.length > 0 && (
        <div className="mt-8 sm:mt-10 flex flex-col items-center gap-1.5 text-center">
          <span className="jp-label text-xs">以上</span>
          <p className="text-xs text-muted-foreground">
            Đang hiển thị{" "}
            <strong className="text-foreground">{products.length}</strong> món
          </p>
        </div>
      )}
    </div>
  );
}
