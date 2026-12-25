import test from "node:test";
import assert from "node:assert/strict";
import { handleTrade } from "../src/index.js";
import { getEvents } from "../src/settings.js";

const makeKv = () => {
  const m = new Map();
  return { get: async (k, t) => (m.has(k) ? (t === "json" ? JSON.parse(m.get(k)) : m.get(k)) : null), put: async (k, v) => void m.set(k, v), delete: async (k) => void m.delete(k) };
};
const client = () => ({
  demo: true, investorId: async () => 1,
  resolveSymbol: async () => ({ symbol: "41I1G9000", type: "VN30F1M", marketPrice: 1600 }),
  loanFor: async () => ({ id: 9 }),
  listDeals: async () => [{ id: 1, symbol: "41I1G9000", side: "NS", status: "OPEN", openQuantity: 1 }],
  listOrders: async () => [],
  closeDeal: async () => {}, placeOrder: async () => ({ id: 77 }), cancelOrder: async () => {},
});

test("nhật ký ghi đủ chi tiết lệnh: loại lệnh, mã cảnh báo, đóng ngược chiều", async () => {
  const env = { ADMIN_KEY: "admin-key-12345678", WEBHOOK_KEY: "K", STATE: makeKv(), ENTRADE_USER: "0900000000", ENTRADE_PASSWORD: "x" };
  const body = { key: "K", symbol: "VN30F1M", side: "buy", type: "MTL", volume: 2, id: "abc-1", close_opposite: true };
  const r = await handleTrade(new Request("https://b/trade?wait=1", { method: "POST", body: JSON.stringify(body) }), env, { waitUntil() {} }, { client: client() });
  assert.equal(r.status, 200);
  const ev = (await getEvents(env.STATE))[0];
  assert.equal(ev.orderType, "MTL");
  assert.equal(ev.alertId, "abc-1");
  assert.equal(ev.closeOpposite, true);
  assert.equal(ev.orderId, 77);
  assert.equal(ev.volume, 2);
});
