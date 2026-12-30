import test from "node:test";
import assert from "node:assert/strict";
import { createEntradeClient, EntradeError } from "../src/entrade.js";
import { runPreLogin, CRON_KEY } from "../src/prelogin.js";

const makeKv = () => {
  const m = new Map();
  return { get: async (k, t) => (m.has(k) ? (t === "json" ? JSON.parse(m.get(k)) : m.get(k)) : null), put: async (k, v) => void m.set(k, v), delete: async (k) => void m.delete(k) };
};
const jwt = () => `a.${btoa(JSON.stringify({ exp: Math.floor(Date.now() / 1000) + 3600, investorId: 7 })).replace(/=/g, "")}.c`;
const resp = (status, data) => ({ status, ok: status < 400, json: async () => data });

function make(handler) {
  const calls = [];
  const fetch = async (url, init) => { calls.push({ url, method: init.method, hasSignal: !!init.signal }); return handler(url, init, calls.length); };
  const client = createEntradeClient({ fetch, kv: makeKv(), env: { MODE: "demo", ENTRADE_USER: "u", ENTRADE_PASSWORD: "p" } });
  return { client, calls };
}

test("mọi lời gọi tới Entrade đều có giới hạn thời gian", async () => {
  const { client, calls } = make(async (url) => (url.includes("/auth") ? resp(200, { token: jwt() }) : url.includes("_me") ? resp(200, { investorId: 7 }) : resp(200, [])));
  await client.listLoans().catch(() => {});
  assert.ok(calls.length > 0 && calls.every((c) => c.hasSignal));
});

test("lệnh đọc (GET) gặp lỗi mạng thì thử lại một lần", async () => {
  let gets = 0;
  const { client } = make(async (url, init) => {
    if (url.includes("/auth")) return resp(200, { token: jwt() });
    if (url.includes("_me")) return resp(200, { investorId: 7 });
    if (init.method === "GET" && ++gets === 1) throw new TypeError("network");
    return resp(200, []);
  });
  await client.listLoans();
  assert.equal(gets, 2);
});

test("lệnh đặt KHÔNG bao giờ tự thử lại và báo rõ chưa biết đã đặt chưa", async () => {
  let posts = 0;
  const { client } = make(async (url, init) => {
    if (url.includes("/auth")) return resp(200, { token: jwt() });
    if (url.includes("_me")) return resp(200, { investorId: 7 });
    if (url.endsWith("/derivative/orders")) { posts++; throw new TypeError("network"); }
    return resp(200, []);
  });
  await assert.rejects(client.placeOrder({ symbol: "X" }), (e) => e instanceof EntradeError && /Chưa rõ lệnh đã được đặt/.test(e.message));
  assert.equal(posts, 1);
});

test("lịch Cloudflare được ghi dấu lần gọi gần nhất kể cả khi tính năng tắt", async () => {
  const env = { ADMIN_KEY: "admin-key-12345678", STATE: makeKv() };
  await runPreLogin(env, { clientFor: () => ({ investorId: async () => {} }) });
  assert.ok(await env.STATE.get(CRON_KEY));
});

// ── nhớ dữ liệu ít đổi: mỗi cảnh báo chỉ tốn một lời gọi ──
function counting(extra = {}) {
  const calls = [];
  const fetch = async (url, init) => {
    const key = `${init.method} ${new URL(url).pathname}`;
    calls.push(key);
    if (extra[key]) return extra[key](init);
    if (key.includes("/auth")) return resp(200, { token: jwt() });
    if (key.endsWith("/investors/_me")) return resp(200, { investorId: 7 });
    if (key.endsWith("/entrade-api/derivatives")) return resp(200, { data: [{ symbol: "41I1G9000", type: "VN30F1M" }] });
    if (key.endsWith("derivative_margin_portfolios")) return resp(200, { data: [{ id: 5, portfolio: [{ symbol: "VN30F1M" }] }] });
    if (key.endsWith("/derivative/orders")) return resp(200, { id: 1 });
    return resp(200, { data: [] });
  };
  const kv = makeKv();
  const mk = () => createEntradeClient({ fetch, kv, env: { MODE: "demo", ENTRADE_USER: "u", ENTRADE_PASSWORD: "p" } });
  return { calls, kv, mk };
}
const order = async (c) => {
  const { symbol, type } = await c.resolveSymbol("VN30F1M");
  const loan = await c.loanFor([type, symbol]);
  return c.placeOrder({ symbol, bankMarginPortfolioId: loan.id });
};

test("lệnh thứ hai chỉ tốn đúng 1 lời gọi (đặt lệnh), không đăng nhập/tra mã/gói vay lại", async () => {
  const { calls, mk } = counting();
  await order(mk());
  const before = calls.length;
  await order(mk());
  assert.equal(calls.length - before, 1);
  assert.match(calls.at(-1), /POST .*derivative\/orders/);
});

test("Entrade từ chối lệnh (4xx) thì xóa dữ liệu đã nhớ để lệnh sau lấy mới, không tự đặt lại", async () => {
  const { calls, mk } = counting({ "POST /papertrade-entrade-api/derivative/orders": () => resp(400, { message: "sai" }) });
  await assert.rejects(order(mk()));
  const posts = calls.filter((c) => c.endsWith("derivative/orders")).length;
  assert.equal(posts, 1);
  const before = calls.length;
  await assert.rejects(order(mk()));
  assert.ok(calls.slice(before).some((c) => c.endsWith("/entrade-api/derivatives")), "phải lấy lại danh sách hợp đồng");
  assert.ok(calls.slice(before).some((c) => c.endsWith("derivative_margin_portfolios")), "phải lấy lại gói vay");
});

test("nạp sẵn: lấy danh sách hợp đồng một lần cho cả nhóm, gói vay cho từng tài khoản", async () => {
  const { calls, mk } = counting();
  await mk().warm({ contracts: true });
  await mk().warm({ contracts: false });
  assert.equal(calls.filter((c) => c.endsWith("/entrade-api/derivatives")).length, 1);
});
