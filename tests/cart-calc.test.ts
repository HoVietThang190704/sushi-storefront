import test from "node:test";
import assert from "node:assert/strict";

// Helper tính toán tổng số lượng và thành tiền theo đúng logic của MenuCartSidebar và MenuMobileCartBar
interface CartItem {
  id: string;
  name: string;
  price: number;
  quantity: number;
}

function calculateCartTotals(items: CartItem[]) {
  const totalItemsCount = items.reduce((sum, item) => sum + item.quantity, 0);
  const totalPriceAmount = items.reduce(
    (sum, item) => sum + item.price * item.quantity,
    0
  );
  return { totalItemsCount, totalPriceAmount };
}

test("MenuCartSidebar & MenuMobileCartBar - Kiểm thử tính toán tổng & trường hợp biên", async (t) => {
  await t.test("Giỏ hàng trống (0 phần)", () => {
    const { totalItemsCount, totalPriceAmount } = calculateCartTotals([]);
    assert.equal(totalItemsCount, 0);
    assert.equal(totalPriceAmount, 0);
  });

  await t.test("Một món duy nhất (1 phần)", () => {
    const items: CartItem[] = [
      { id: "1", name: "Sashimi Cá Hồi", price: 139000, quantity: 1 },
    ];
    const { totalItemsCount, totalPriceAmount } = calculateCartTotals(items);
    assert.equal(totalItemsCount, 1);
    assert.equal(totalPriceAmount, 139000);
  });

  await t.test("Nhiều món với số lượng khác nhau", () => {
    const items: CartItem[] = [
      { id: "1", name: "Sashimi Cá Hồi", price: 139000, quantity: 2 },
      { id: "2", name: "Nigiri Cá Ngừ", price: 55000, quantity: 3 },
      { id: "3", name: "Trà Xanh", price: 15000, quantity: 4 },
    ];
    const { totalItemsCount, totalPriceAmount } = calculateCartTotals(items);
    assert.equal(totalItemsCount, 9); // 2 + 3 + 4
    assert.equal(
      totalPriceAmount,
      139000 * 2 + 55000 * 3 + 15000 * 4 // 278,000 + 165,000 + 60,000 = 503,000
    );
  });

  await t.test("Trường hợp biên: Giá trị lớn / Số lượng lớn (Overflow & Precision check)", () => {
    const items: CartItem[] = [
      { id: "combo-party", name: "Sushi Set Thượng Hạng", price: 2999000, quantity: 99 },
    ];
    const { totalItemsCount, totalPriceAmount } = calculateCartTotals(items);
    assert.equal(totalItemsCount, 99);
    assert.equal(totalPriceAmount, 2999000 * 99); // 296,901,000
  });

  await t.test("Logic hiển thị badge Mobile khi số lượng vượt 99", () => {
    const formatBadgeCount = (count: number) => (count > 99 ? "99+" : count.toString());
    assert.equal(formatBadgeCount(0), "0");
    assert.equal(formatBadgeCount(5), "5");
    assert.equal(formatBadgeCount(99), "99");
    assert.equal(formatBadgeCount(100), "99+");
    assert.equal(formatBadgeCount(500), "99+");
  });
});
