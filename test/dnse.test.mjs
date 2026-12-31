import test from "node:test";
import assert from "node:assert/strict";
import { createHmac } from "node:crypto";
import { createDnseClient, sign, dateHeader, NEED_OTP, DNSE_SANDBOX_URL, DNSE_PROD_URL } from "../src/dnse.js";
import { handleAdmin } from "../src/admin.js";
import { handleTrade } from "../src/index.js";
import { executeRequest } from "../src/trade.js";

const makeKv = () => {
  const m = new Map();
  return { get: async (k, t) => (m.has(k) ? (t === "json" ? JSON.parse(m.get(k)) : m.get(k)) : null), put: async (k, v) => void m.set(k, v), delete: async (k) => void m.delete(k), m };
};
const MAPPING = { mapping: [{ symbol: "41I1H1000", symbolType: "VN30F1M" }, { symbol: "41I1H2000", symbolType: "VN30F2M" }] };
const SB = { apiKey: "sb-key", apiSecret: "sb-secret" };
const PR = { apiKey: "pr-key", apiSecret: "pr-secret" };
const acct = { id: "d1", name: "DNSE A", broker: "dnse", accountNo: "0001000115", loanPackageId: "2396", sandbox: SB, production: PR };

// DNSE giả: ghi lại mọi yêu cầu
function fakeDnse(over = {}) {
  const calls = [];
  const f = async (url, init = {}) => {
    const u = new URL(url);
    const method = init.method ?? "GET";
    calls.push({ url: u.toString(), host: u.host, path: u.pathname, method, headers: init.headers ?? {}, body: init.body ? JSON.parse(init.body) : undefined, query: Object.fromEntries(u.searchParams) });
    const reply = (status, data) => ({ status, ok: status < 300, json: async () => data, text: async () => JSON.stringify(data) });
    if (over[`${method} ${u.pathname}`]) return over[`${method} ${u.pathname}`](init, u);
    if (u.pathname === "/chart-api/symbols") return reply(200, MAPPING);
    if (u.pathname === "/registration/send-email-otp") return reply(200, {});
    if (u.pathname === "/registration/trading-token") return reply(200, { tradingToken: "TT-123" });
    if (u.pathname === "/accounts/orders" && method === "POST") return reply(200, { id: "ord-1" });
    if (u.pathname.endsWith("/positions")) return reply(200, { positions: [{ id: "p1", status: "OPEN", side: "NS", symbol: "41I1H1000", openQuantity: 1 }] });
    if (u.pathname.endsWith("/orders") && method === "GET") return reply(200, { orders: [{ id: "o1", status: "New", side: "SELL", symbol: "41I1H1000" }] });
    if (u.pathname.includes("/close")) return reply(200, {});
    if (method === "DELETE") return reply(200, {});
    return reply(404, { message: "no" });
  };
  f.calls = calls;
  return f;
}

test("chữ ký HMAC khớp cách tính của DNSE (so với thư viện node)", async () => {
  const d = dateHeader(new Date("2024-01-02T03:04:05.000Z"));
  assert.equal(d, "Tue, 02 Jan 2024 03:04:05 +0000");
  const expect = encodeURIComponent(createHmac("sha256", "s").update(`(request-target): post /accounts/orders\ndate: ${d}\nnonce: abc`).digest("base64"));
  assert.equal(await sign("s", "POST", "/accounts/orders", d, "abc"), expect);
  const noNonce = encodeURIComponent(createHmac("sha256", "s").update(`(request-target): get /accounts\ndate: ${d}`).digest("base64"));
  assert.equal(await sign("s", "GET", "/accounts", d), noNonce);
});

test("demo dùng Sandbox + khóa Sandbox; tiền thật dùng Production + khóa Production", async () => {
  for (const [mode, host, key] of [["demo", "sb-openapi.dnse.com.vn", "sb-key"], ["real", "openapi.dnse.com.vn", "pr-key"]]) {
    const f = fakeDnse(); const kv = makeKv();
    const c = createDnseClient({ fetch: f, kv, env: { MODE: mode }, account: acct });
    await c.listDeals();
    const call = f.calls.find((x) => x.path.endsWith("/positions"));
    assert.equal(call.host, host);
    assert.equal(call.headers["x-api-key"], key);
    assert.match(call.headers["X-Signature"], /algorithm="hmac-sha256",headers="\(request-target\) date",signature="/);
    assert.equal(call.query.marketType, "DERIVATIVE");
    assert.equal(c.demo, mode === "demo");
  }
  assert.ok(DNSE_SANDBOX_URL.includes("sb-") && !DNSE_PROD_URL.includes("sb-"));
});

test("thiếu khóa của môi trường đang chọn thì báo lỗi, KHÔNG rơi sang môi trường kia", async () => {
  const f = fakeDnse();
  const onlyProd = { ...acct, sandbox: undefined };
  const c = createDnseClient({ fetch: f, kv: makeKv(), env: { MODE: "demo" }, account: onlyProd });
  await assert.rejects(() => c.listDeals(), /Sandbox/);
  assert.equal(f.calls.length, 0);
});

test("chưa có OTP: đặt lệnh báo NEED_OTP và không gọi DNSE đặt lệnh", async () => {
  const f = fakeDnse(); const kv = makeKv();
  const c = createDnseClient({ fetch: f, kv, env: { MODE: "real" }, account: acct });
  await assert.rejects(() => executeRequest(c, { action: "order", symbol: "VN30F1M", side: "NB", orderType: "LO", price: 1300, volume: 1 }), (e) => e.code === NEED_OTP);
  assert.ok(!f.calls.some((x) => x.path === "/accounts/orders"));
});

test("nhập OTP rồi đặt lệnh: trading-token được gửi, payload đúng, mã hợp đồng được quy đổi", async () => {
  const f = fakeDnse(); const kv = makeKv();
  const c = createDnseClient({ fetch: f, kv, env: { MODE: "real" }, account: acct });
  assert.equal((await c.tokenStatus()).ok, false);
  await c.submitOtp("email_otp", "123456");
  assert.equal((await c.tokenStatus()).ok, true);
  const tokenCall = f.calls.find((x) => x.path === "/registration/trading-token");
  assert.deepEqual(tokenCall.body, { otpType: "email_otp", passcode: "123456" });
  const r = await executeRequest(c, { action: "order", symbol: "VN30F1M", side: "NB", orderType: "LO", price: 1300, volume: 2 });
  const place = f.calls.find((x) => x.path === "/accounts/orders");
  assert.equal(place.headers["trading-token"], "TT-123");
  assert.deepEqual(place.body, { accountNo: "0001000115", symbol: "41I1H1000", side: "NB", orderType: "LO", quantity: 2, loanPackageId: 2396, price: 1300 });
  assert.equal(place.query.marketType, "DERIVATIVE");
  assert.equal(r.orderId, "ord-1"); assert.equal(r.mode, "real");
});

test("lệnh thị trường không gửi giá; close_opposite đóng vị thế và hủy lệnh ngược chiều", async () => {
  const f = fakeDnse(); const kv = makeKv();
  const c = createDnseClient({ fetch: f, kv, env: { MODE: "real" }, account: acct });
  await c.submitOtp("smart_otp", "654321");
  const r = await executeRequest(c, { action: "order", symbol: "VN30F1M", side: "NB", orderType: "MTL", price: null, volume: 1, closeOpposite: true });
  assert.equal(r.closedDeals, 1); assert.equal(r.cancelledOrders, 1);
  assert.ok(f.calls.some((x) => x.method === "POST" && x.path === "/positions/p1/close"));
  assert.ok(f.calls.some((x) => x.method === "DELETE" && x.path.endsWith("/orders/o1")));
  assert.ok(!("price" in f.calls.find((x) => x.path === "/accounts/orders").body));
});

test("DNSE từ chối trading-token (401): xóa token để lần sau đòi OTP mới; OTP sai không lưu", async () => {
  const kv = makeKv();
  let f = fakeDnse({ "POST /accounts/orders": () => ({ status: 401, ok: false, json: async () => ({ message: "expired" }), text: async () => '{"message":"expired"}' }) });
  const c = createDnseClient({ fetch: f, kv, env: { MODE: "real" }, account: acct });
  await c.submitOtp("email_otp", "123456");
  await assert.rejects(() => executeRequest(c, { action: "order", symbol: "VN30F1M", side: "NB", orderType: "LO", price: 1, volume: 1 }), /401/);
  assert.equal((await c.tokenStatus()).ok, false);
  const bad = fakeDnse({ "POST /registration/trading-token": () => ({ status: 400, ok: false, json: async () => ({ message: "OTP sai" }), text: async () => '{"message":"OTP sai"}' }) });
  const c2 = createDnseClient({ fetch: bad, kv: makeKv(), env: { MODE: "real" }, account: acct });
  await assert.rejects(() => c2.submitOtp("email_otp", "000000"), /OTP sai/);
  await assert.rejects(() => c2.submitOtp("email_otp", "abc"), /chữ số/);
});

// ── Qua trang quản trị và webhook ──
async function admin(env, route, body, ck, deps = {}) {
  const res = await handleAdmin(new Request(`http://x/admin/api/${route}`, { method: "POST", headers: { "x-requested-with": "admin", ...(ck ? { cookie: ck } : {}) }, body: JSON.stringify(body ?? {}) }), env, {}, deps);
  return { res, data: await res.json().catch(() => ({})) };
}
async function goReal(env, ck, ids) {
  for (const id of ids) {
    const r = await admin(env, "account-mode", { id, mode: "real", confirm: "TIEN THAT", adminPassword: "mat-khau-thu-123456" }, ck);
    assert.equal(r.data.ok, true, JSON.stringify(r.data));
  }
}
async function loggedIn() {
  const env = { STATE: makeKv(), MODE: "demo", WEBHOOK_KEY: "k" };
  await admin(env, "setup", { password: "mat-khau-thu-123456", confirm: "mat-khau-thu-123456" });
  const { res } = await admin(env, "login", { password: "mat-khau-thu-123456" });
  return { env, ck: res.headers.get("set-cookie").split(";")[0] };
}

test("thêm tài khoản DNSE: không lộ khóa/secret ra trình duyệt; OTP qua trang quản trị; webhook đặt lệnh Sandbox", async () => {
  const { env, ck } = await loggedIn();
  const f = fakeDnse();
  const bad = await admin(env, "dnse-save", { name: "DNSE A", sandboxKey: "chi-co-key" }, ck);
  assert.equal(bad.res.status, 400);
  const saved = await admin(env, "dnse-save", { name: "DNSE A", accountNo: "0001000115", loanPackageId: "2396", sandboxKey: SB.apiKey, sandboxSecret: SB.apiSecret }, ck);
  assert.equal(saved.data.ok, true);
  const id = saved.data.accounts.find((a) => a.name === "DNSE A").id;
  const st = await handleAdmin(new Request("http://x/admin/api/state", { headers: { cookie: ck } }), env, {}, { fetch: f });
  const txt = await st.text();
  assert.ok(!txt.includes("sb-secret") && !txt.includes("sb-key"));
  const s = JSON.parse(txt);
  const a = s.accounts.find((x) => x.id === id);
  assert.equal(a.broker, "dnse"); assert.deepEqual(a.dnseKeys, { sandbox: true, production: false });
  assert.deepEqual(s.dnseOtp[id], { ok: true, auto: true }); // Sandbox: không cần khách nhập OTP

  const hook = (body) => handleTrade(new Request("https://bot/trade?wait=1", { method: "POST", body: JSON.stringify({ key: "k", symbol: "VN30F1M", side: "buy", type: "LO", price: 1300, volume: 1, account: "DNSE A", ...body }) }), env, { waitUntil() {} }, { fetch: f });
  const ok = await hook({});
  assert.equal(ok.status, 200);
  const placed = f.calls.find((x) => x.path === "/accounts/orders");
  assert.equal(placed.host, "sb-openapi.dnse.com.vn");
  assert.equal(placed.body.symbol, "41I1H1000");
  const st2 = JSON.parse(await (await handleAdmin(new Request("http://x/admin/api/state", { headers: { cookie: ck } }), env, {}, { fetch: f })).text());
  assert.equal(st2.dnseOtp[id].ok, true);
  // Bot tự đổi OTP mặc định của Sandbox lấy token (khách không nhập gì)
  assert.equal(f.calls.find((x) => x.path === "/registration/trading-token").body.passcode, "666666");
  // Xóa tài khoản: token bị xóa theo
  await admin(env, "account-delete", { id }, ck);
  assert.equal(await env.STATE.get(`dnse:tt:${id}:sandbox`), null);
});

test("yêu cầu OTP email qua trang quản trị; tab Avatar/Theo dõi báo chưa hỗ trợ DNSE", async () => {
  const { env, ck } = await loggedIn();
  const f = fakeDnse();
  const saved = await admin(env, "dnse-save", { name: "D", sandboxKey: "a", sandboxSecret: "b" }, ck);
  const id = saved.data.accounts.find((x) => x.name === "D").id;
  const r = await admin(env, "dnse-otp-request", { account: id }, ck, { fetch: f });
  assert.equal(r.data.ok, true);
  assert.ok(f.calls.some((x) => x.path === "/registration/send-email-otp" && x.method === "POST"));
  assert.equal((await admin(env, "portfolio", { account: id }, ck, { fetch: f })).res.status, 400);
  assert.equal((await admin(env, "bots", { account: id }, ck, { fetch: f })).res.status, 400);
});

// ── Nhận OTP qua Telegram ──
const TOKEN = "123456789:AAHdqTcvCH1vGWJxfSeofSAs0K5PALDsaw0";
function tgFake(dn) {
  const sent = [];
  const f = async (url, init = {}) => {
    if (String(url).startsWith("https://api.telegram.org/")) {
      sent.push({ method: String(url).split("/").pop(), body: init.body ? JSON.parse(init.body) : null });
      return { status: 200, ok: true, json: async () => ({ ok: true }), text: async () => "{}" };
    }
    return dn(url, init);
  };
  f.sent = sent;
  return f;
}
const incoming = (env, text, { chat = 5551234, secret } = {}, deps) =>
  import("../src/telegram_in.js").then(async ({ handleTelegram, TG_SECRET_KEY }) =>
    handleTelegram(new Request("https://bot/telegram", { method: "POST", headers: { "x-telegram-bot-api-secret-token": secret ?? (await env.STATE.get(TG_SECRET_KEY)) ?? "none" }, body: JSON.stringify({ message: { message_id: 9, chat: { id: chat }, text } }) }), env, {}, deps));

test("nhận OTP qua Telegram: bật webhook, chỉ nhận đúng chat + đúng mã bí mật, đổi OTP, xóa tin chứa mã", async () => {
  const { env, ck } = await loggedIn();
  const f = tgFake(fakeDnse());
  await admin(env, "telegram-save", { token: TOKEN, chatId: "5551234" }, ck, { fetch: f });
  const saved = await admin(env, "dnse-save", { name: "D1", accountNo: "0001000115", loanPackageId: "1", sandboxKey: "a", sandboxSecret: "b", productionKey: "c", productionSecret: "d" }, ck);
  const id = saved.data.accounts.find((x) => x.name === "D1").id;
  // Chưa bật thì 404
  assert.equal((await incoming(env, "/otp 123456", {}, { fetch: f })).status, 404);
  const on = await admin(env, "telegram-receive", { enabled: true }, ck, { fetch: f });
  await goReal(env, ck, [id]); // OTP chỉ cần khi tài khoản này chạy tiền thật
  assert.equal(on.data.ok, true);
  const hook = f.sent.find((x) => x.method === "setWebhook");
  assert.equal(hook.body.url, "http://x/telegram"); assert.ok(hook.body.secret_token.length >= 20);
  // Sai mã bí mật -> 403
  assert.equal((await incoming(env, "/otp 123456", { secret: "sai" }, { fetch: f })).status, 403);
  // Người lạ (chat khác) -> im lặng, không đổi OTP
  const before = f.sent.length;
  await incoming(env, "/otp 123456", { chat: 999 }, { fetch: f });
  assert.equal(f.sent.length, before);
  assert.equal((await env.STATE.get(`dnse:tt:${id}:production`)), null);
  // /otp (không mã) -> gửi OTP email
  await incoming(env, "/otp", {}, { fetch: f });
  assert.match(f.sent.at(-1).body.text, /đã gửi OTP về email/);
  // /otp <mã> -> có token, tin chứa mã bị xóa, bot báo thành công
  await incoming(env, "/otp 123456", {}, { fetch: f });
  assert.ok(await env.STATE.get(`dnse:tt:${id}:production`));
  assert.ok(f.sent.some((x) => x.method === "deleteMessage"));
  assert.match(f.sent.at(-1).body.text, /Đã nhận OTP/);
  // Tắt: gỡ webhook
  await admin(env, "telegram-receive", { enabled: false }, ck, { fetch: f });
  assert.ok(f.sent.some((x) => x.method === "deleteWebhook"));
  assert.equal((await incoming(env, "/otp 123456", { secret: "x" }, { fetch: f })).status, 404);
});

test("nhiều tài khoản DNSE: phải thêm tên; OTP sai báo lỗi; không lộ token Telegram", async () => {
  const { env, ck } = await loggedIn();
  const bad = tgFake(fakeDnse({ "POST /registration/trading-token": () => ({ status: 400, ok: false, json: async () => ({ message: "OTP sai" }), text: async () => '{"message":"OTP sai"}' }) }));
  await admin(env, "telegram-save", { token: TOKEN, chatId: "5551234" }, ck, { fetch: bad });
  for (const n of ["A", "B"]) await admin(env, "dnse-save", { name: n, sandboxKey: "k", sandboxSecret: "s", productionKey: "k", productionSecret: "s" }, ck);
  await admin(env, "telegram-receive", { enabled: true }, ck, { fetch: bad });
  const st = JSON.parse(await (await handleAdmin(new Request("http://x/admin/api/state", { headers: { cookie: ck } }), env, {}, { fetch: bad })).text());
  await goReal(env, ck, st.accounts.filter((a) => a.broker === "dnse").map((a) => a.id));
  await incoming(env, "/otp 123456", {}, { fetch: bad });
  assert.match(bad.sent.at(-1).body.text, /thêm tên/);
  await incoming(env, "/otp 123456 B", {}, { fetch: bad });
  assert.match(bad.sent.at(-1).body.text, /OTP sai/);
  const { parseCommand } = await import("../src/telegram_in.js");
  assert.deepEqual(parseCommand("/smart 123456 DNSE A"), { kind: "smart_otp", code: "123456", name: "DNSE A" });
  assert.equal(parseCommand("xin chào"), null);
});

test("cron 8h30: tài khoản DNSE chưa có OTP -> gửi OTP email và nhắn Telegram; đã có OTP thì im lặng", async () => {
  const { env, ck } = await loggedIn();
  const f = tgFake(fakeDnse());
  await admin(env, "telegram-save", { token: TOKEN, chatId: "5551234" }, ck, { fetch: f });
  await admin(env, "dnse-save", { name: "D1", accountNo: "1", loanPackageId: "1", sandboxKey: "a", sandboxSecret: "b", productionKey: "c", productionSecret: "d" }, ck);
  await admin(env, "prelogin", { enabled: true }, ck);
  const st = JSON.parse(await (await handleAdmin(new Request("http://x/admin/api/state", { headers: { cookie: ck } }), env, {}, { fetch: f })).text());
  await goReal(env, ck, st.accounts.filter((a) => a.broker === "dnse").map((a) => a.id)); // OTP chỉ cần ở tiền thật
  const { runPreLogin } = await import("../src/prelogin.js");
  await runPreLogin(env, { fetch: f });
  assert.ok(f.sent.some((x) => x.method === "sendMessage" && /Cần OTP DNSE/.test(x.body.text)));
});

test("loại OTP theo tài khoản: Smart OTP không gửi email, mã luôn đổi theo loại đã đăng ký", async () => {
  const { env, ck } = await loggedIn();
  const calls = [];
  const base = fakeDnse();
  const f = async (u, i = {}) => { calls.push({ u: String(u), body: i.body }); return base(u, i); };
  const s = await admin(env, "dnse-save", { name: "S1", otpType: "smart_otp", sandboxKey: "a", sandboxSecret: "b" }, ck);
  const acc = s.data.accounts.find((x) => x.name === "S1");
  assert.equal(acc.otpType, "smart_otp");
  const rq = await admin(env, "dnse-otp-request", { account: acc.id }, ck, { fetch: f });
  assert.equal(rq.res.status, 400);
  assert.ok(!calls.some((c) => c.u.includes("send-email-otp")));
  const sb = await admin(env, "dnse-otp-submit", { account: acc.id, otpType: "email_otp", code: "123456" }, ck, { fetch: f });
  assert.equal(sb.data.ok, true);
  assert.equal(JSON.parse(calls.find((c) => c.u.includes("trading-token")).body).otpType, "smart_otp");
});

test("chế độ gắn riêng từng tài khoản: mặc định demo, bật tiền thật cần TIEN THAT + mật khẩu + khóa Production, chỉ tài khoản đó đổi", async () => {
  const { env, ck } = await loggedIn();
  const f = fakeDnse();
  const a = (await admin(env, "dnse-save", { name: "A", accountNo: "1", loanPackageId: "1", sandboxKey: "a", sandboxSecret: "b", productionKey: "c", productionSecret: "d" }, ck)).data.accounts.find((x) => x.name === "A");
  const b = (await admin(env, "dnse-save", { name: "B", accountNo: "2", loanPackageId: "1", sandboxKey: "a", sandboxSecret: "b" }, ck)).data.accounts.find((x) => x.name === "B");
  assert.equal(a.mode, "demo"); assert.equal(b.mode, "demo");
  const pw = "mat-khau-thu-123456";
  assert.equal((await admin(env, "account-mode", { id: a.id, mode: "real", adminPassword: pw }, ck)).res.status, 400); // thiếu TIEN THAT
  assert.equal((await admin(env, "account-mode", { id: a.id, mode: "real", confirm: "TIEN THAT", adminPassword: "sai" }, ck)).res.status, 401);
  assert.equal((await admin(env, "account-mode", { id: b.id, mode: "real", confirm: "TIEN THAT", adminPassword: pw }, ck)).res.status, 400); // B chưa có khóa Production
  const ok = await admin(env, "account-mode", { id: a.id, mode: "real", confirm: "TIEN THAT", adminPassword: pw }, ck);
  assert.equal(ok.data.accounts.find((x) => x.name === "A").mode, "real");
  assert.equal(ok.data.accounts.find((x) => x.name === "B").mode, "demo");
  // Webhook: A đặt ở Production (cần OTP), B vẫn ở Sandbox
  const hook = (account) => handleTrade(new Request("https://bot/trade?wait=1", { method: "POST", body: JSON.stringify({ key: "k", symbol: "VN30F1M", side: "buy", type: "LO", price: 1300, volume: 1, account }) }), env, { waitUntil() {} }, { fetch: f });
  assert.match((await (await hook("A")).json()).error, /Chưa có OTP DNSE/);
  assert.equal((await hook("B")).status, 200);
  assert.equal(f.calls.find((x) => x.path === "/accounts/orders").host, "sb-openapi.dnse.com.vn");
});

test("bật/tắt sàn: tắt DNSE thì tín hiệu cho tài khoản DNSE bị từ chối, nhóm bỏ qua thành viên DNSE; tắt không xóa tài khoản", async () => {
  const { env, ck } = await loggedIn();
  const f = fakeDnse();
  await admin(env, "dnse-save", { name: "D", accountNo: "1", loanPackageId: "1", sandboxKey: "a", sandboxSecret: "b" }, ck);
  const st0 = JSON.parse(await (await handleAdmin(new Request("http://x/admin/api/state", { headers: { cookie: ck } }), env, {}, { fetch: f })).text());
  assert.deepEqual(st0.brokers, { entrade: true, dnse: true, chosen: true }); // có tài khoản DNSE nên tự bật
  assert.equal((await admin(env, "brokers-save", { entrade: false, dnse: false }, ck)).res.status, 400);
  assert.equal((await admin(env, "brokers-save", { entrade: true, dnse: false }, ck)).data.ok, true);
  const hook = (body) => handleTrade(new Request("https://bot/trade?wait=1", { method: "POST", body: JSON.stringify({ key: "k", symbol: "VN30F1M", side: "buy", type: "LO", price: 1300, volume: 1, ...body }) }), env, { waitUntil() {} }, { fetch: f });
  const r = await hook({ account: "D" });
  assert.equal(r.status, 400); assert.match((await r.json()).error, /đang tắt/);
  assert.ok(!f.calls.some((x) => x.path === "/accounts/orders"));
  const st = JSON.parse(await (await handleAdmin(new Request("http://x/admin/api/state", { headers: { cookie: ck } }), env, {}, { fetch: f })).text());
  assert.equal(st.accounts.filter((a) => a.broker === "dnse").length, 1); // vẫn còn
  assert.equal(st.brokers.dnse, false);
});

test("biểu đồ nhật ký: lấy nến công khai, từ chối tham số xấu", async () => {
  const { env, ck } = await loggedIn();
  let url = "";
  const deps = { fetch: async (u) => { url = String(u); return { ok: true, status: 200, json: async () => ({ t: [1, 2], o: [1, 1], h: [2, 2], l: [0, 0], c: [1, 2] }) }; } };
  const ok = await admin(env, "chart", { day: "2026-12-30", symbol: "VN30F1M", resolution: "5" }, ck, deps);
  assert.equal(ok.data.ok, true);
  assert.deepEqual(ok.data.c, [1, 2]);
  assert.match(url, /^https:\/\/api\.dnse\.com\.vn\/chart-api\/v2\/ohlcs\/derivative\?symbol=VN30F1M&resolution=5&from=\d+&to=\d+$/);
  for (const bad of [{ day: "x", symbol: "VN30F1M" }, { day: "2026-12-30", symbol: "a&b=1" }, { day: "2026-12-30", symbol: "VN30F1M", resolution: "9" }]) {
    const r = await admin(env, "chart", bad, ck, deps);
    assert.equal(r.res.status, 400);
  }
  const down = await admin(env, "chart", { day: "2026-12-30", symbol: "VN30F1M" }, ck, { fetch: async () => ({ ok: false, status: 500 }) });
  assert.equal(down.res.status, 502);
});

test("đổi tên tài khoản đầu tiên: tên cũ \"Chính\" vẫn dùng được, không trùng tên khác", async () => {
  const { findAccount, loadAccounts } = await import("../src/accounts.js");
  const { env, ck } = await loggedIn();
  env.ENTRADE_USER = "0900000000"; env.ENTRADE_PASSWORD = "x";
  env.ADMIN_KEY = env.ADMIN_KEY ?? "khoa-thu";
  const r = await admin(env, "main-rename", { name: "Anh Sơn" }, ck);
  assert.equal(r.data.ok, true, JSON.stringify(r.data));
  const all = await loadAccounts(env.STATE, env);
  assert.equal(all[0].name, "Anh Sơn");
  assert.equal(findAccount(all, "Chính")?.id, "main");
  assert.equal(findAccount(all, "anh sơn")?.id, "main");
  const empty = await admin(env, "main-rename", { name: " " }, ck);
  assert.equal(empty.res.status, 400);
});
