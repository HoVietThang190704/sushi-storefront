import test from "node:test";
import assert from "node:assert/strict";
import http from "node:http";

function fetchHtml(url: string): Promise<string> {
  return new Promise((resolve, reject) => {
    http.get(url, (res) => {
      let data = "";
      res.on("data", (chunk) => (data += chunk));
      res.on("end", () => resolve(data));
      res.on("error", reject);
    });
  });
}

test("E2E DOM Verification - Split-View Layout http://localhost:3006/menu", async (t) => {
  const html = await fetchHtml("http://localhost:3006/menu");

  await t.test("Trang menu phản hồi thành công và chứa khung Split-View", () => {
    assert.ok(html.includes("lg:grid lg:grid-cols-12 lg:gap-8 items-start"), "Thiếu container 12 cột cho Split-View");
  });

  await t.test("Cột trái dành cho thực đơn (lg:col-span-8)", () => {
    assert.ok(html.includes("lg:col-span-8 min-w-0"), "Thiếu cấu hình lg:col-span-8 cho Thực đơn bên trái");
  });

  await t.test("Cột phải dành cho Giỏ hàng cố định Desktop (lg:col-span-4 & sticky top-28)", () => {
    assert.ok(html.includes("hidden lg:block lg:col-span-4 sticky top-28"), "Thiếu cấu hình lg:col-span-4 sticky top-28 cho MenuCartSidebar");
    assert.ok(html.includes('aria-label="Giỏ hàng của bạn"'), "Thiếu aria-label='Giỏ hàng của bạn' cho aside");
  });

  await t.test("Trạng thái giỏ hàng ban đầu (Empty State)", () => {
    assert.ok(html.includes("Chưa có món nào trong giỏ"), "Thiếu tiêu đề trạng thái trống");
    assert.ok(html.includes("+ Chọn món"), "Thiếu hướng dẫn chọn món khi giỏ trống");
  });

  await t.test("Mobile Cart Bar không hiển thị khi giỏ trống", () => {
    // MenuMobileCartBar returns null when items.length === 0
    assert.ok(!html.includes('aria-label="Tóm tắt giỏ hàng"'), "Thanh mobile cart bar không được render khi giỏ trống");
  });
});
