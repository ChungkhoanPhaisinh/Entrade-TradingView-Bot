import test from "node:test";
import assert from "node:assert/strict";
import { tradingSession } from "../src/session.js";
import { handleTrade } from "../src/index.js";
import { saveSettings, getEvents } from "../src/settings.js";

// Giờ Việt Nam (UTC+7) -> mili-giây Unix. 2026-12-30 là thứ Tư, 2026-12-26 là thứ Bảy.
const vn = (date, hm) => Date.parse(`${date}T${hm}:00+07:00`);

test("nhận đúng phiên theo giờ Việt Nam", () => {
  assert.equal(tradingSession(vn("2026-12-30", "08:44")).continuous, false);
  assert.match(tradingSession(vn("2026-12-30", "08:50")).name, /ATO/);
  assert.equal(tradingSession(vn("2026-12-30", "09:00")).continuous, true);
  assert.equal(tradingSession(vn("2026-12-30", "14:29")).continuous, true);
  assert.match(tradingSession(vn("2026-12-30", "14:30")).name, /ATC/);
  assert.equal(tradingSession(vn("2026-12-30", "14:30")).continuous, false);
  assert.equal(tradingSession(vn("2026-12-30", "15:30")).continuous, false);
  assert.equal(tradingSession(vn("2026-12-26", "10:00")).continuous, false);
});

const makeKv = () => {
  const m = new Map();
  return { get: async (k, t) => (m.has(k) ? (t === "json" ? JSON.parse(m.get(k)) : m.get(k)) : null), put: async (k, v) => void m.set(k, v), delete: async (k) => void m.delete(k) };
};
const client = () => {
  const calls = [];
  return { calls, demo: true, resolveSymbol: async () => ({ symbol: "41I1G9000", type: "VN30F1M" }), loanFor: async () => ({ id: 9 }), investorId: async () => 1, placeOrder: async (o) => (calls.push(o), { id: 1 }), listDeals: async () => [{ id: 5, status: "OPEN", symbol: "41I1G9000", side: "NB" }], closeDeal: async () => {}, listOrders: async () => [] };
};
const req = (body) => new Request("https://bot.example/trade?wait=1", { method: "POST", body: JSON.stringify({ key: "k", symbol: "VN30F1M", ...body }) });
const ctx = () => ({ waitUntil() {} });

async function run(sessionOnly, time, body) {
  const env = { WEBHOOK_KEY: "k", MODE: "demo", ADMIN_KEY: "admin-key-12345678", STATE: makeKv() };
  if (sessionOnly) await saveSettings(env.STATE, { sessionOnly: true });
  const c = client();
  const res = await handleTrade(req(body), env, ctx(), { client: c, now: () => time });
  return { res, c, env };
}

test("bật 'chỉ phiên liên tục': lệnh đặt trong ATO bị chặn, ghi nhật ký, không gọi Entrade", async () => {
  const { res, c, env } = await run(true, vn("2026-12-30", "08:50"), { side: "buy", type: "MTL", volume: 1 });
  assert.equal(res.status, 422);
  assert.equal((await res.json()).blocked, true);
  assert.equal(c.calls.length, 0);
  const ev = (await getEvents(env.STATE))[0];
  assert.equal(ev.ok, false);
  assert.match(ev.error, /ATO/);
});

test("bật 'chỉ phiên liên tục': trong phiên liên tục vẫn đặt bình thường", async () => {
  const { res, c } = await run(true, vn("2026-12-30", "10:00"), { side: "buy", type: "MTL", volume: 1 });
  assert.equal(res.status, 200);
  assert.equal(c.calls.length, 1);
});

test("bật 'chỉ phiên liên tục': lệnh đóng vị thế vẫn chạy trong ATC", async () => {
  const { res } = await run(true, vn("2026-12-30", "14:35"), { action: "close", side: "*" });
  assert.equal(res.status, 200);
  assert.equal((await res.json()).closedDeals, 1);
});

test("tắt (mặc định): ATO vẫn đặt được như trước", async () => {
  const { res, c } = await run(false, vn("2026-12-30", "08:50"), { side: "buy", type: "ATO", volume: 1 });
  assert.equal(res.status, 200);
  assert.equal(c.calls.length, 1);
});
