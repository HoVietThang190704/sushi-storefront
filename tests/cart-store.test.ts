import test from "node:test";
import assert from "node:assert/strict";

// Mock localStorage cho zustand/persist trước khi nạp module
class LocalStorageMock {
  private store: Record<string, string> = {};
  getItem(key: string): string | null {
    return this.store[key] ?? null;
  }
  setItem(key: string, value: string): void {
    this.store[key] = String(value);
  }
  removeItem(key: string): void {
    delete this.store[key];
  }
  clear(): void {
    this.store = {};
  }
}

// Gắn mock vào globalThis
(globalThis as unknown as { localStorage: LocalStorageMock }).localStorage = new LocalStorageMock();

// Import store
import { useCartStore } from "../src/lib/cart-store";

test("useCartStore - Luồng giỏ hàng Split-View và các trường hợp biên", async (t) => {
  // Reset store trước khi test
  useCartStore.getState().clearCart();

  await t.test("Khởi tạo giỏ hàng trống", () => {
    const state = useCartStore.getState();
    assert.deepEqual(state.items, []);
    assert.equal(state.totalItems(), 0);
    assert.equal(state.totalPrice(), 0);
  });

  await t.test("addItem: Thêm món mới vào giỏ hàng", () => {
    useCartStore.getState().addItem({
      id: "dish-sashimi-ca-hoi",
      name: "Sashimi Cá Hồi Tươi",
      price: 139000,
      imageUrl: "/images/salmon.jpg",
    });

    const state = useCartStore.getState();
    assert.equal(state.items.length, 1);
    assert.equal(state.items[0]?.id, "dish-sashimi-ca-hoi");
    assert.equal(state.items[0]?.quantity, 1);
    assert.equal(state.items[0]?.price, 139000);
    assert.equal(state.totalItems(), 1);
    assert.equal(state.totalPrice(), 139000);
  });

  await t.test("addItem: Thêm trùng món -> Cộng dồn số lượng chính xác", () => {
    useCartStore.getState().addItem(
      {
        id: "dish-sashimi-ca-hoi",
        name: "Sashimi Cá Hồi Tươi",
        price: 139000,
      },
      2
    );

    const state = useCartStore.getState();
    assert.equal(state.items.length, 1);
    assert.equal(state.items[0]?.quantity, 3); // 1 + 2 = 3
    assert.equal(state.totalItems(), 3);
    assert.equal(state.totalPrice(), 139000 * 3); // 417,000
  });

  await t.test("addItem: Thêm món thứ hai khác loại", () => {
    useCartStore.getState().addItem({
      id: "dish-sushi-luon-nhat",
      name: "Sushi Lươn Nhật Unagi",
      price: 68000,
    });

    const state = useCartStore.getState();
    assert.equal(state.items.length, 2);
    assert.equal(state.totalItems(), 4); // 3 + 1
    assert.equal(state.totalPrice(), 139000 * 3 + 68000); // 485,000
  });

  await t.test("updateQuantity: Tăng số lượng món cụ thể", () => {
    useCartStore.getState().updateQuantity("dish-sushi-luon-nhat", 3);

    const state = useCartStore.getState();
    const item = state.items.find((i) => i.id === "dish-sushi-luon-nhat");
    assert.equal(item?.quantity, 3);
    assert.equal(state.totalItems(), 6); // 3 + 3
    assert.equal(state.totalPrice(), 139000 * 3 + 68000 * 3); // 621,000
  });

  await t.test("updateQuantity: Giảm số lượng về 0 -> Tự động xóa khỏi giỏ", () => {
    useCartStore.getState().updateQuantity("dish-sushi-luon-nhat", 0);

    const state = useCartStore.getState();
    assert.equal(state.items.length, 1);
    assert.equal(state.items.find((i) => i.id === "dish-sushi-luon-nhat"), undefined);
    assert.equal(state.totalItems(), 3);
    assert.equal(state.totalPrice(), 139000 * 3);
  });

  await t.test("updateQuantity: Số lượng âm (đầu vào sai/biên) -> Tự động xóa khỏi giỏ", () => {
    // Thêm lại món tạm
    useCartStore.getState().addItem({
      id: "dish-temp",
      name: "Món thử nghiệm",
      price: 25000,
    });
    assert.equal(useCartStore.getState().items.length, 2);

    // Cập nhật số lượng âm
    useCartStore.getState().updateQuantity("dish-temp", -5);
    const state = useCartStore.getState();
    assert.equal(state.items.length, 1);
    assert.equal(state.items.find((i) => i.id === "dish-temp"), undefined);
  });

  await t.test("removeItem: Xóa từng món cụ thể khỏi giỏ", () => {
    useCartStore.getState().addItem({
      id: "dish-tra-xanh",
      name: "Trà Xanh Nhật Bản",
      price: 15000,
    });
    assert.equal(useCartStore.getState().items.length, 2);

    useCartStore.getState().removeItem("dish-tra-xanh");
    const state = useCartStore.getState();
    assert.equal(state.items.length, 1);
    assert.equal(state.items.find((i) => i.id === "dish-tra-xanh"), undefined);
  });

  await t.test("clearCart: Xóa toàn bộ giỏ hàng", () => {
    useCartStore.getState().clearCart();
    const state = useCartStore.getState();
    assert.deepEqual(state.items, []);
    assert.equal(state.totalItems(), 0);
    assert.equal(state.totalPrice(), 0);
  });

  await t.test("Trường hợp biên: Thao tác trên ID không tồn tại không làm hỏng store", () => {
    // updateQuantity trên id lạ
    useCartStore.getState().updateQuantity("non-existent-id", 5);
    // removeItem trên id lạ
    useCartStore.getState().removeItem("non-existent-id");

    const state = useCartStore.getState();
    assert.deepEqual(state.items, []);
    assert.equal(state.totalItems(), 0);
    assert.equal(state.totalPrice(), 0);
  });
});
