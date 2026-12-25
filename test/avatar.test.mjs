import test from "node:test";
import assert from "node:assert/strict";
import { handleAdmin } from "../src/admin.js";
import { createEntradeClient } from "../src/entrade.js";
import { getEvents } from "../src/settings.js";

const makeKv = () => {
  const m = new Map();
  return {
    m,
    get: async (k, type) => (m.has(k) ? (type === "json" ? JSON.parse(m.get(k)) : m.get(k)) : null),
    put: async (k, v) => void m.set(k, v),
    delete: async (k) => void m.delete(k),
  };
};
const ADMIN = "admin-key-12345678";
const mkEnv = (extra = {}) => ({ ADMIN_KEY: ADMIN, STATE: makeKv(), ENTRADE_USER: "0900000000", ENTRADE_PASSWORD: "x", ...extra });

const fake = (over = {}) => {
  const calls = [];
  return {
    calls, demo: true,
    investorId: async () => 1,
    masterAccountId: async () => 100,
    listBots: async () => [
      { id: "b1", env: "papertrade", status: "RUNNING", strategyName: "RSI", strategyId: "s1", strategyVersion: 1, investorAccountId: 201, lossLimit: 1000000, results: { profit: 5, numberOfSignals: 2 }, secret: "khong-lo" },
      { id: "b2", env: "production", status: "RUNNING", strategyName: "Thật", investorAccountId: 202 },
    ],
    getBot: async (id) => (calls.push(["getBot", id]), { id, env: id === "b2" ? "production" : "papertrade", investorAccountId: id === "b2" ? 202 : 201, strategyName: "RSI" }),
    listStrategies: async () => [{ id: "s1", name: "RSI", version: 2, botType: "LONG", symbol: "VN30F1M", resolution: "1H", description: { entry: "Mua khi RSI<30", exit: "Bán khi RSI>70" }, strategy: { big: 1 } }],
    startBot: async (x) => (calls.push(["start", x]), { id: "nb", env: "papertrade", status: "RUNNING", strategyName: "RSI", investorAccountId: 300 }),
    stopBot: async (id) => (calls.push(["stop", id]), { conflict: false, bot: { status: "PENDING_STOP" } }),
    accountDeals: async () => [{ id: 11, state: "OPEN" }, { id: 12, state: "CLOSED" }],
    closeDeal: async (id) => void calls.push(["close", id]),
    transfer: async (x) => void calls.push(["transfer", x]),
    ...over,
  };
};

const post = async (e, route, body, deps) => {
  const h = { "x-requested-with": "admin" };
  const lg = await handleAdmin(new Request("https://b/admin/api/login", { method: "POST", headers: h, body: JSON.stringify({ password: ADMIN }) }), e, {}, deps);
  const cookie = lg.headers.get("set-cookie").split(";")[0];
  return handleAdmin(new Request(`https://b/admin/api/${route}`, { method: "POST", headers: { ...h, cookie }, body: JSON.stringify(body ?? {}) }), e, {}, deps);
};

test("avatar: danh sách bot chỉ giữ trường cần hiển thị; chiến thuật có mô tả bằng lời", async () => {
  const e = mkEnv();
  const r = await (await post(e, "bots", {}, { client: fake() })).json();
  assert.equal(r.ok, true);
  assert.equal(r.masterAccountId, 100);
  assert.equal(r.bots[0].profit, 5);
  assert.ok(!JSON.stringify(r).includes("khong-lo"));
  const s = await (await post(e, "strategies", {}, { client: fake() })).json();
  assert.equal(s.strategies[0].entry, "Mua khi RSI<30");
  assert.ok(!JSON.stringify(s).includes("big"));
});

test("avatar: chạy bot ở demo rồi nạp tiền từ tiểu khoản chính; lỗi nạp tiền không làm mất bot vừa tạo", async () => {
  const e = mkEnv();
  const c = fake();
  const r = await (await post(e, "bot-start", { strategyId: "s1", strategyVersion: 2, lossLimit: 1000000, amount: 5000000 }, { client: c })).json();
  assert.equal(r.ok, true);
  assert.equal(r.transferred, 5000000);
  assert.deepEqual(c.calls.find((x) => x[0] === "transfer")[1], { fromAccountId: 100, toAccountId: 300, amount: 5000000 });
  const c2 = fake({ transfer: async () => { throw new Error("Chuyển tiền lỗi (HTTP 400)"); } });
  const r2 = await (await post(e, "bot-start", { strategyId: "s1", strategyVersion: 2, amount: 1 }, { client: c2 })).json();
  assert.equal(r2.ok, true);
  assert.match(r2.transferError, /Chuyển tiền lỗi/);
  const bad = await post(e, "bot-start", { strategyId: "", strategyVersion: 1 }, { client: fake() });
  assert.equal(bad.status, 400);
  assert.ok((await getEvents(e.STATE)).some((x) => x.action === "avatar"));
});

test("avatar: dừng bot đóng deal đang mở trước rồi mới dừng; 409 báo đang chờ dừng", async () => {
  const e = mkEnv();
  const c = fake();
  const r = await (await post(e, "bot-stop", { id: "b1" }, { client: c })).json();
  assert.equal(r.ok, true);
  assert.equal(r.closedDeals, 1);
  assert.deepEqual(c.calls.map((x) => x[0]), ["getBot", "close", "stop"]);
  const c2 = fake({ stopBot: async () => ({ conflict: true }) });
  const r2 = await (await post(e, "bot-stop", { id: "b1" }, { client: c2 })).json();
  assert.equal(r2.pending, true);
  assert.match(r2.message, /8h đến 16h/);
});

test("avatar: bot khác môi trường bị từ chối, không đóng deal hay dừng", async () => {
  const e = mkEnv();
  const c = fake();
  const r = await post(e, "bot-stop", { id: "b2" }, { client: c });
  assert.equal(r.status, 400);
  assert.deepEqual(c.calls.map((x) => x[0]), ["getBot"]);
});

test("avatar: nạp/rút chỉ với tiểu khoản của bot của chính khách", async () => {
  const e = mkEnv();
  const c = fake();
  assert.equal((await post(e, "bot-transfer", { botAccountId: 201, direction: "in", amount: 1000 }, { client: c })).status, 200);
  assert.deepEqual(c.calls.at(-1)[1], { fromAccountId: 100, toAccountId: 201, amount: 1000 });
  assert.equal((await post(e, "bot-transfer", { botAccountId: 201, direction: "out", amount: 500 }, { client: c })).status, 200);
  assert.deepEqual(c.calls.at(-1)[1], { fromAccountId: 201, toAccountId: 100, amount: 500 });
  assert.equal((await post(e, "bot-transfer", { botAccountId: 999, direction: "in", amount: 1 }, { client: c })).status, 404);
  assert.equal((await post(e, "bot-transfer", { botAccountId: 201, direction: "in", amount: -5 }, { client: c })).status, 400);
});

test("avatar: tiền thật bắt buộc nhập lại mật khẩu quản trị (và chữ TIEN THAT khi chạy bot)", async () => {
  const e = mkEnv();
  const real = () => fake({ demo: false, listBots: async () => [{ id: "b2", env: "production", investorAccountId: 202 }], getBot: async () => ({ id: "b2", env: "production", investorAccountId: 202 }) });
  for (const [route, body] of [
    ["bot-start", { strategyId: "s1", strategyVersion: 1, confirm: "TIEN THAT" }],
    ["bot-stop", { id: "b2" }],
    ["bot-transfer", { botAccountId: 202, direction: "in", amount: 1000 }],
  ]) {
    const c = real();
    assert.equal((await post(e, route, body, { client: c })).status, 401, route);
    assert.equal(c.calls.length, 0, `${route} không được gọi Entrade khi chưa có mật khẩu`);
  }
  const c = real();
  assert.equal((await post(e, "bot-start", { strategyId: "s1", strategyVersion: 1, adminPassword: ADMIN }, { client: c })).status, 400);
  assert.equal((await post(e, "bot-start", { strategyId: "s1", strategyVersion: 1, adminPassword: ADMIN, confirm: "TIEN THAT" }, { client: c })).status, 200);
});

test("avatar: client gọi đúng địa chỉ demo/thật, bắt lỗi HTTP 200 kèm status 400, xử lý 409", async () => {
  const seen = [];
  const mk = (demo, responder) => createEntradeClient({
    kv: makeKv(), env: { MODE: demo ? "demo" : "real", ENTRADE_USER: "u", ENTRADE_PASSWORD: "p" },
    fetch: async (url, init) => {
      seen.push([init.method, String(url), init.body]);
      const u = String(url);
      const res = u.includes("/auth") ? { token: `h.${btoa(JSON.stringify({ exp: 9999999999 }))}.s` } : u.includes("_me") ? { investorId: 7 } : responder(u, init);
      const status = res?.__status ?? 200;
      return { ok: status < 400, status, json: async () => res };
    },
  });
  const d = mk(true, (u) => (u.includes("/bots/") ? { status: 400, message: "Bot not found" } : { id: "nb", investorAccountId: 5 }));
  await d.startBot({ strategyId: "s", strategyVersion: 1, lossLimit: 10 });
  const start = seen.find((x) => x[0] === "POST" && x[1].includes("/bots"));
  assert.match(start[1], /papertrade-bot-api\/bots$/);
  assert.deepEqual(JSON.parse(start[2]), { env: "papertrade", investorId: 7, strategyId: "s", strategyVersion: 1, lossLimit: 10 });
  await assert.rejects(d.stopBot("zzz"), /Dừng bot lỗi/);
  const r = mk(false, () => ({ __status: 409, message: "Failed to close" }));
  assert.equal((await r.stopBot("x")).conflict, true);
  assert.ok(seen.some((x) => x[0] === "DELETE" && /services\.entrade\.com\.vn\/bot-api\/bots\/x$/.test(x[1])));
  await d.transfer({ fromAccountId: 1, toAccountId: 2, amount: 3 });
  const tr = JSON.parse(seen.findLast((x) => x[1].includes("papertrade-entrade-api/transactions"))[2]);
  assert.equal(tr.transactionType, "CASH_SUB_TRANSFER_SENT");
  assert.equal(tr.data.toInvestorAccountId, 2);
});
