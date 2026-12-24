import test from "node:test";
import assert from "node:assert/strict";
import { collectFields, parseRequest } from "../src/params.js";
import { fingerprint, keysMatch, seenRecently } from "../src/security.js";
import { createEntradeClient, jwtExpiry, pickLoan, apiBase } from "../src/entrade.js";
import { executeRequest } from "../src/trade.js";
import { handleTrade } from "../src/index.js";

// ── Bộ giả lập ────────────────────────────────────────────────────────────────
const makeKv = () => {
  const m = new Map();
  return {
    m,
    get: async (k, type) => {
      const v = m.get(k);
      if (v === undefined) return null;
      return type === "json" ? JSON.parse(v) : v;
    },
    put: async (k, v) => void m.set(k, v),
    delete: async (k) => void m.delete(k),
  };
};
const b64 = (o) => Buffer.from(JSON.stringify(o)).toString("base64url");
const jwt = (exp) => `${b64({ alg: "none" })}.${b64({ exp })}.sig`;
const reply = (status, data) => ({ status, ok: status >= 200 && status < 300, json: async () => data });

/** fetch giả: ghi lại các lời gọi, trả lời theo đường dẫn. */
const makeFetch = (overrides = {}) => {
  const calls = [];
  const exp = Math.floor(Date.now() / 1000) + 8 * 3600;
  const routes = {
    "POST /entrade-api/v2/auth": () => reply(200, { token: jwt(exp) }),
    "GET /papertrade-entrade-api/investors/_me": () => reply(200, { investorId: 777 }),
    "GET /entrade-api/derivatives": () =>
      reply(200, { data: [{ symbol: "41i1g9000", type: "VN30F1M" }, { symbol: "41I1G6000", type: "VN30F2M" }] }),
    "GET /papertrade-entrade-api/investors/777/derivative_margin_portfolios": () =>
      reply(200, { data: [{ id: 5, portfolio: [{ symbol: "VN30F2M" }] }, { id: 9, portfolio: [{ symbol: "VN30F1M" }] }] }),
    "POST /papertrade-entrade-api/derivative/orders": () => reply(200, { id: 1234 }),
    "GET /papertrade-entrade-api/derivative/orders": () => reply(200, { data: [] }),
    "GET /papertrade-entrade-api/derivative/deals": () => reply(200, { data: [] }),
    ...overrides,
  };
  const fn = async (url, init = {}) => {
    const u = new URL(url);
    const key = `${init.method ?? "GET"} ${u.pathname}`;
    calls.push({ key, url, init, body: init.body ? JSON.parse(init.body) : undefined });
    const h = routes[key];
    if (!h) throw new Error(`Không có route giả cho ${key}`);
    return h(init);
  };
  fn.calls = calls;
  return fn;
};
const env = (extra = {}) => ({ ENTRADE_USER: "0900000000", ENTRADE_PASSWORD: "x", WEBHOOK_KEY: "khoa-dung", MODE: "demo", STATE: makeKv(), ...extra });

// ── params ────────────────────────────────────────────────────────────────────
test("collectFields đọc JSON, dạng a=b và query; nội dung thắng query", () => {
  assert.deepEqual(collectFields("https://x/trade?symbol=A&side=buy", '{"side":"sell","volume":2}').fields, { symbol: "A", side: "sell", volume: "2" });
  assert.equal(collectFields("https://x/trade", "symbol=VN30F1M&side=NB").fields.side, "NB");
  assert.ok(collectFields("https://x/trade", "{hỏng").error);
});

test("parseRequest: lệnh hợp lệ", () => {
  const r = parseRequest({ symbol: "vn30f1m", side: "buy", type: "lo", price: "1300.5", volume: "2", close_opposite: "true" });
  assert.deepEqual(r.value, { action: "order", symbol: "VN30F1M", side: "NB", orderType: "LO", price: 1300.5, volume: 2, closeOpposite: true, id: "" });
});

test("parseRequest: từ chối đầu vào sai", () => {
  const bad = (f) => parseRequest({ symbol: "VN30F1M", side: "NB", type: "LO", price: "1300", volume: "1", ...f });
  assert.equal(bad({ symbol: "" }).ok, false);
  assert.equal(bad({ side: "xx" }).ok, false);
  assert.equal(bad({ type: "ZZ" }).ok, false);
  assert.equal(bad({ volume: "0" }).ok, false);
  assert.equal(bad({ volume: "1.5" }).ok, false);
  assert.equal(bad({ volume: "11" }).ok, false); // vượt trần mặc định 10
  assert.equal(bad({ price: "ceiling" }).ok, false);
  assert.equal(bad({ price: "0" }).ok, false); // LO cần giá
  assert.equal(bad({ price: "-1" }).ok, false);
  assert.equal(bad({ action: "xoa" }).ok, false);
});

test("parseRequest: lệnh thị trường không cần giá; đóng vị thế mặc định cả hai chiều", () => {
  assert.equal(parseRequest({ symbol: "VN30F1M", side: "NS", type: "MTL", volume: "1" }).value.price, 0);
  assert.deepEqual(parseRequest({ action: "close", symbol: "VN30F1M" }).value, { action: "close", symbol: "VN30F1M", side: "*", id: "" });
  assert.equal(parseRequest({ action: "close", symbol: "VN30F1M", side: "zz" }).ok, false);
});

// ── security ──────────────────────────────────────────────────────────────────
test("keysMatch: đúng/sai/rỗng", async () => {
  assert.equal(await keysMatch("abc", "abc"), true);
  assert.equal(await keysMatch("abd", "abc"), false);
  assert.equal(await keysMatch("", "abc"), false);
  assert.equal(await keysMatch("abc", ""), false); // chưa đặt khóa thì không ai vào được
});

test("seenRecently: lần đầu false, lần hai true; id giống nhau cùng dấu vân tay", async () => {
  const kv = makeKv();
  const fp = await fingerprint({ action: "order", id: "alert-1", volume: 1 });
  assert.equal(await fingerprint({ action: "order", id: "alert-1", volume: 9 }), fp);
  assert.equal(await seenRecently(kv, fp), false);
  assert.equal(await seenRecently(kv, fp), true);
  assert.notEqual(await fingerprint({ action: "order", id: "", volume: 1 }), await fingerprint({ action: "order", id: "", volume: 2 }));
});

// ── entrade ───────────────────────────────────────────────────────────────────
test("jwtExpiry, pickLoan, apiBase", () => {
  assert.equal(jwtExpiry(jwt(1234)), 1234);
  assert.equal(jwtExpiry("rac"), null);
  const loans = [{ id: 5, portfolio: [{ symbol: "VN30F2M" }] }, { id: 9, portfolio: [{ symbol: "VN30F1M" }] }];
  assert.equal(pickLoan(loans, ["VN30F1M"]).id, 9);
  assert.equal(pickLoan(loans, ["VN30F1M"], "5").id, 5);
  assert.equal(pickLoan(loans, ["KHAC"]), null);
  assert.ok(apiBase(true).includes("papertrade"));
  assert.ok(!apiBase(false).includes("papertrade"));
});

test("đăng nhập một lần, phiên được nhớ trong KV; mọi lời gọi có User-Agent", async () => {
  const f = makeFetch();
  const e = env();
  const c = createEntradeClient({ fetch: f, kv: e.STATE, env: e });
  await c.investorId();
  await c.investorId();
  assert.equal(f.calls.filter((x) => x.key === "POST /entrade-api/v2/auth").length, 1);
  assert.ok(f.calls.every((x) => x.init.headers["User-Agent"]));
  assert.deepEqual(f.calls[0].body, { username: "0900000000", password: "x" });
});

test("bị 401 thì đăng nhập lại đúng một lần rồi thử lại", async () => {
  let first = true;
  const f = makeFetch({
    "GET /papertrade-entrade-api/derivative/deals": () => {
      if (first) { first = false; return reply(401, { message: "het han" }); }
      return reply(200, { data: [] });
    },
  });
  const e = env();
  const c = createEntradeClient({ fetch: f, kv: e.STATE, env: e });
  await c.listDeals();
  assert.equal(f.calls.filter((x) => x.key === "POST /entrade-api/v2/auth").length, 2);
});

test("thiếu secret đăng nhập thì báo lỗi rõ, không gọi mạng", async () => {
  const f = makeFetch();
  const e = env({ ENTRADE_PASSWORD: undefined });
  const c = createEntradeClient({ fetch: f, kv: e.STATE, env: e });
  await assert.rejects(c.investorId(), /ENTRADE_PASSWORD/);
  assert.equal(f.calls.length, 0);
});

// ── trade ─────────────────────────────────────────────────────────────────────
test("đặt lệnh: đổi VN30F1M thành mã thật, chọn đúng gói vay, body đúng", async () => {
  const f = makeFetch();
  const e = env();
  const c = createEntradeClient({ fetch: f, kv: e.STATE, env: e });
  const req = parseRequest({ symbol: "VN30F1M", side: "buy", type: "LO", price: "1300", volume: "2" }).value;
  const out = await executeRequest(c, req);
  const post = f.calls.find((x) => x.key === "POST /papertrade-entrade-api/derivative/orders");
  assert.deepEqual(post.body, { orderType: "LO", symbol: "41I1G9000", side: "NB", price: 1300, quantity: 2, bankMarginPortfolioId: 9, investorId: 777 });
  assert.equal(out.orderId, 1234);
  assert.equal(out.mode, "demo");
});

test("close_opposite: đóng vị thế và hủy lệnh chờ NGƯỢC chiều, giữ nguyên cùng chiều", async () => {
  const f = makeFetch({
    "GET /papertrade-entrade-api/derivative/deals": () =>
      reply(200, { data: [{ id: 11, status: "OPEN", symbol: "41I1G9000", side: "NS" }, { id: 12, status: "OPEN", symbol: "41I1G9000", side: "NB" }, { id: 13, status: "CLOSED", symbol: "41I1G9000", side: "NS" }] }),
    "GET /papertrade-entrade-api/derivative/orders": () =>
      reply(200, { data: [{ id: 21, orderStatus: "pending", symbol: "41I1G9000", side: "NS" }, { id: 22, orderStatus: "pending", symbol: "41I1G9000", side: "NB" }] }),
    "POST /papertrade-entrade-api/derivative/deals/11/_close_deal": () => reply(200, {}),
    "DELETE /papertrade-entrade-api/derivative/orders/21": () => reply(200, {}),
  });
  const e = env();
  const c = createEntradeClient({ fetch: f, kv: e.STATE, env: e });
  const req = parseRequest({ symbol: "VN30F1M", side: "NB", type: "LO", price: "1300", volume: "1", close_opposite: "1" }).value;
  const out = await executeRequest(c, req);
  assert.equal(out.closedDeals, 1);
  assert.equal(out.cancelledOrders, 1);
  const keys = f.calls.map((x) => x.key);
  assert.ok(!keys.some((k) => k.includes("/deals/12/") || k.includes("/deals/13/") || k.includes("/orders/22")));
  assert.ok(keys.indexOf("POST /papertrade-entrade-api/derivative/deals/11/_close_deal") < keys.indexOf("POST /papertrade-entrade-api/derivative/orders"));
});

test("action=close đóng đúng vị thế theo chiều", async () => {
  const f = makeFetch({
    "GET /papertrade-entrade-api/derivative/deals": () => reply(200, { data: [{ id: 31, status: "OPEN", symbol: "41I1G9000", side: "NB" }, { id: 32, status: "OPEN", symbol: "41I1G9000", side: "NS" }] }),
    "POST /papertrade-entrade-api/derivative/deals/31/_close_deal": () => reply(200, {}),
  });
  const e = env();
  const c = createEntradeClient({ fetch: f, kv: e.STATE, env: e });
  const out = await executeRequest(c, parseRequest({ action: "close", symbol: "VN30F1M", side: "NB" }).value);
  assert.equal(out.closedDeals, 1);
});

test("lỗi từ Entrade được báo rõ, không đặt lệnh khi mã sai", async () => {
  const f = makeFetch();
  const e = env();
  const c = createEntradeClient({ fetch: f, kv: e.STATE, env: e });
  await assert.rejects(executeRequest(c, parseRequest({ symbol: "ABC", side: "NB", type: "MTL", volume: "1" }).value), /không có trong danh sách/);
  assert.ok(!f.calls.some((x) => x.key.endsWith("derivative/orders") && x.key.startsWith("POST")));
});

// ── điểm vào webhook ──────────────────────────────────────────────────────────
const ctx = () => ({ jobs: [], waitUntil(p) { this.jobs.push(p); } });
const post = (path, body) => new Request(`https://bot.example${path}`, { method: "POST", body: typeof body === "string" ? body : JSON.stringify(body) });
const fakeClient = () => {
  const calls = [];
  return { calls, demo: true, resolveSymbol: async () => ({ symbol: "41I1G9000", type: "VN30F1M" }), loanFor: async () => ({ id: 9 }), investorId: async () => 777, placeOrder: async (o) => (calls.push(o), { id: 1 }), listDeals: async () => [], listOrders: async () => [] };
};
const good = { key: "khoa-dung", symbol: "VN30F1M", side: "buy", type: "MTL", volume: 1 };

test("webhook: sai khóa -> 401 và KHÔNG làm gì", async () => {
  const client = fakeClient();
  const res = await handleTrade(post("/trade", { ...good, key: "sai" }), env(), ctx(), { client });
  assert.equal(res.status, 401);
  assert.equal(client.calls.length, 0);
});

test("webhook: chưa đặt WEBHOOK_KEY thì không ai vào được", async () => {
  const res = await handleTrade(post("/trade", good), env({ WEBHOOK_KEY: undefined }), ctx(), { client: fakeClient() });
  assert.equal(res.status, 401);
});

test("webhook: khóa trong đường dẫn /trade/<khóa> hoạt động; ?wait=1 trả kết quả", async () => {
  const client = fakeClient();
  const res = await handleTrade(post("/trade/khoa-dung?wait=1", { symbol: "VN30F1M", side: "buy", type: "MTL", volume: 1 }), env(), ctx(), { client });
  assert.equal(res.status, 200);
  const body = await res.json();
  assert.equal(body.ok, true);
  assert.equal(client.calls.length, 1);
});

test("webhook: mặc định trả 202 ngay và đặt lệnh ở nền", async () => {
  const client = fakeClient();
  const c = ctx();
  const res = await handleTrade(post("/trade", good), env(), c, { client });
  assert.equal(res.status, 202);
  await Promise.all(c.jobs);
  assert.equal(client.calls.length, 1);
});

test("webhook: gửi trùng (cùng id) chỉ đặt một lệnh", async () => {
  const client = fakeClient();
  const e = env();
  const c = ctx();
  await handleTrade(post("/trade", { ...good, id: "a1" }), e, c, { client });
  const second = await handleTrade(post("/trade", { ...good, id: "a1" }), e, c, { client });
  assert.equal((await second.json()).duplicate, true);
  await Promise.all(c.jobs);
  assert.equal(client.calls.length, 1);
});

test("webhook: không có id thì không chống trùng (hai lệnh giống hệt vẫn chạy cả hai)", async () => {
  const client = fakeClient();
  const e = env();
  const c = ctx();
  const body = { ...good };
  const first = await handleTrade(post("/trade", body), e, c, { client });
  const second = await handleTrade(post("/trade", body), e, c, { client });
  assert.equal((await first.json()).duplicate, undefined);
  assert.equal((await second.json()).duplicate, undefined);
  await Promise.all(c.jobs);
  assert.equal(client.calls.length, 2);
});

test("webhook: tham số sai -> 400, không đặt lệnh", async () => {
  const client = fakeClient();
  const res = await handleTrade(post("/trade", { ...good, volume: 999 }), env(), ctx(), { client });
  assert.equal(res.status, 400);
  assert.equal(client.calls.length, 0);
});

test("webhook: lỗi Entrade -> 502 kèm thông báo, không lộ mật khẩu", async () => {
  const client = { ...fakeClient(), placeOrder: async () => { throw new Error("Đặt lệnh lỗi (HTTP 400): thiếu tiền"); } };
  const res = await handleTrade(post("/trade?wait=1", good), env(), ctx(), { client });
  assert.equal(res.status, 502);
  const text = JSON.stringify(await res.json());
  assert.ok(text.includes("thiếu tiền"));
  assert.ok(!text.includes("khoa-dung") && !text.includes("ENTRADE_PASSWORD"));
});
