import type { Product } from "@/lib/api";

export type MenuVirtualRow =
  | {
      type: "header";
      id: string;
      name: string;
      count: number;
      isFirstGroup: boolean;
    }
  | {
      type: "products";
      id: string;
      items: Product[];
      isFirstProductRow: boolean;
      isLastRow: boolean;
    };

/** Lưới món dùng chung cho danh sách thật và skeleton lúc tải. */
export function getMenuGridClass(customerOrderingEnabled: boolean): string {
  return customerOrderingEnabled
    ? "-mx-2 sm:mx-0 grid grid-cols-2 md:grid-cols-3 lg:grid-cols-3 gap-2.5 sm:gap-4"
    : "-mx-2 sm:mx-0 grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-2.5 sm:gap-4";
}

/** Chiều cao ước tính (px) trước khi đo thật – càng sát thì danh sách càng ít nhảy. */
export function estimateMenuRowSize(
  row: MenuVirtualRow | undefined,
  columns: number
): number {
  const isMobile = columns <= 2;
  if (!row) return isMobile ? 280 : 340;
  if (row.type === "header") {
    if (row.isFirstGroup) return isMobile ? 46 : 58;
    return isMobile ? 78 : 96;
  }
  return isMobile ? 275 : 335;
}

interface ProductGroup {
  id: string;
  name: string;
  items: Product[];
}

function groupByCategory(products: Product[]): ProductGroup[] {
  const groups: ProductGroup[] = [];
  const byId = new Map<string, ProductGroup>();
  for (const product of products) {
    const id = product.categoryId || "other";
    let group = byId.get(id);
    if (!group) {
      group = { id, name: product.category?.name || "Món đặc sắc khác", items: [] };
      byId.set(id, group);
      groups.push(group);
    }
    group.items.push(product);
  }
  return groups;
}

/** Chia món thành các hàng (mỗi hàng = 1 dòng lưới `columns` món, kèm hàng tiêu đề danh mục). */
export function buildMenuVirtualRows(
  products: Product[],
  shouldGroupByCategory: boolean,
  columns: number
): MenuVirtualRow[] {
  const rows: MenuVirtualRow[] = [];
  const cols = Math.max(1, columns);
  let hasFirstProductRow = false;

  const pushProductRows = (items: Product[], idPrefix: string) => {
    for (let i = 0; i < items.length; i += cols) {
      rows.push({
        type: "products",
        id: `${idPrefix}-${i}`,
        items: items.slice(i, i + cols),
        isFirstProductRow: !hasFirstProductRow,
        isLastRow: false,
      });
      hasFirstProductRow = true;
    }
  };

  if (shouldGroupByCategory) {
    groupByCategory(products).forEach((group, groupIndex) => {
      rows.push({
        type: "header",
        id: `header-${group.id}`,
        name: group.name,
        count: group.items.length,
        isFirstGroup: groupIndex === 0,
      });
      pushProductRows(group.items, `row-${group.id}`);
    });
  } else {
    pushProductRows(products, "row-flat");
  }

  const last = rows[rows.length - 1];
  if (last?.type === "products") last.isLastRow = true;

  return rows;
}
