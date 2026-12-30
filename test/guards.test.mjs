import test from "node:test";
import assert from "node:assert/strict";
import { handleTrade } from "../src/index.js";
import { handleAdmin } from "../src/admin.js";
import { saveSettings, getEvents, getArchive, addEvent, vnDay } from "../src/settings.js";
import { saveTelegram, describeRun, validToken, validChat } from "../src/notify.js";
import { getRunStats, recordRun } from "../src/stats.js";
import { ipAllowed, TRADINGVIEW_IPS, isIp } from "../src/ipcheck.js";

const makeKv = () => {
  const m = new Map();
  return { get: async (k, t) => (m.has(k) ? (t === "json" ? JSON.parse(m.get(k)) : m.get(k)) : null), put: async (k, v) => void m.set(k, v), delete: async (k) => void m.delete(k) };
};
const KEY = "admin-key-12345678";
const TOKEN = "123456789:AAHdqTcvCH1vGWJxfSeofSAs0K5PALDsaw0";
const mkEnv = () => ({ WEBHOOK_KEY: "k", MODE: "demo", ADMIN_KEY: KEY, STATE: makeKv() });
const okClient = () => ({ demo: true, calls: [], resolveSymbol: async () => ({ symbol: "41I1G9000", type: "VN30F1M" }), loanFor: async () => ({ id: 9 }), investorId: async () => 1, placeOrder: async function (o) { this.calls.push(o); return { id: 77 }; }, listDeals: async () => [{ status: "OPEN", side: "NB", symbol: "41I1G9000", openQuantity: 2, averageCostPrice: 1670 }], closeDeal: async () => {}, listOrders: async () => [] });
const req = (body, ip) => new Request("https://bot.example/trade?wait=1", { method: "POST", headers: ip ? { "cf-connecting-ip": ip } : {}, body: JSON.stringify({ key: "k", symbol: "VN30F1M", side: "buy", type: "MTL", volume: 1, ...body }) });
const ctx = () => ({ waitUntil() {} });
const tgFetch = () => { const sent = []; const f = async (url, init) => { sent.push({ url, body: JSON.parse(init.body) }); return { status: 200, ok: true, json: async () => ({ ok: true }) }; }; f.sent = sent; return f; };

test("địa chỉ IP: chỉ chấp nhận IP của TradingView hoặc IP khách thêm", () => {
  assert.equal(TRADINGVIEW_IPS.length, 4);
  assert.ok(ipAllowed("52.89.214.238"));
  assert.ok(!ipAllowed("1.2.3.4"));
  assert.ok(ipAllowed("1.2.3.4", ["1.2.3.4"]));
  assert.ok(!ipAllowed(""));
  assert.ok(isIp("203.0.113.5") && !isIp("999.1.1.1") && !isIp("abc"));
});

test("bật chặn IP: IP lạ bị 403 và ghi nhật ký, IP TradingView đi qua; sai khóa vẫn 401 không ghi nhật ký", async () => {
  const env = mkEnv(); await saveSettings(env.STATE, { ipFilter: true });
  let c = okClient();
  const bad = await handleTrade(req({}, "1.2.3.4"), env, ctx(), { client: c, fetch: tgFetch() });
  assert.equal(bad.status, 403); assert.equal(c.calls.length, 0);
  assert.match((await getEvents(env.STATE))[0].error, /1\.2\.3\.4/);
  const wrongKey = await handleTrade(req({ key: "sai" }, "1.2.3.4"), env, ctx(), { client: c });
  assert.equal(wrongKey.status, 401); assert.equal((await getEvents(env.STATE)).length, 1);
  const good = await handleTrade(req({}, "52.89.214.238"), env, ctx(), { client: c, fetch: tgFetch() });
  assert.equal(good.status, 200); assert.equal(c.calls.length, 1);
});

test("ngày nghỉ khách cài: chặn lệnh đặt, vẫn cho đóng vị thế", async () => {
  const env = mkEnv(); await saveSettings(env.STATE, { blockedDates: ["2027-02-08"] });
  const now = () => Date.parse("2027-02-08T10:00:00+07:00");
  const c = okClient();
  const blocked = await handleTrade(req({}), env, ctx(), { client: c, now, fetch: tgFetch() });
  assert.equal(blocked.status, 422); assert.equal(c.calls.length, 0);
  const close = await handleTrade(req({ action: "close", side: "*" }), env, ctx(), { client: c, now, fetch: tgFetch() });
  assert.equal(close.status, 200);
  const other = await handleTrade(req({}), env, ctx(), { client: c, now: () => Date.parse("2027-02-09T10:00:00+07:00"), fetch: tgFetch() });
  assert.equal(other.status, 200);
});

test("Telegram: lỗi đặt lệnh được báo; thành công im lặng ở chế độ 'chỉ lỗi', báo ở chế độ 'mọi lệnh'", async () => {
  const env = mkEnv(); await saveTelegram(env.STATE, KEY, TOKEN, "5551234");
  const f = tgFetch();
  const bad = okClient(); bad.placeOrder = async () => { throw new Error("Không đủ sức mua"); };
  await handleTrade(req({}), env, ctx(), { client: bad, fetch: f });
  assert.equal(f.sent.length, 1);
  assert.match(f.sent[0].body.text, /LỖI.*\n.*Không đủ sức mua/s);
  assert.equal(f.sent[0].body.chat_id, "5551234");
  await handleTrade(req({}), env, ctx(), { client: okClient(), fetch: f });
  assert.equal(f.sent.length, 1);
  await saveSettings(env.STATE, { tgMode: "all", tgPositions: true });
  await handleTrade(req({}), env, ctx(), { client: okClient(), fetch: f });
  assert.equal(f.sent.length, 2);
  assert.match(f.sent[1].body.text, /mã lệnh 77/); assert.match(f.sent[1].body.text, /Vị thế: Mua 2 41I1G9000/);
  await saveSettings(env.STATE, { tgMode: "off" });
  await handleTrade(req({ side: "x" }), env, ctx(), { client: okClient(), fetch: f });
  assert.equal(f.sent.length, 2);
});

test("Telegram: đóng ngược chiều xong mà đặt lệnh lỗi thì cảnh báo to rõ", async () => {
  const env = mkEnv(); await saveTelegram(env.STATE, KEY, TOKEN, "5551234");
  const f = tgFetch(); const c = okClient();
  c.listDeals = async () => [{ id: 1, status: "OPEN", side: "NS", symbol: "41I1G9000", openQuantity: 1 }];
  c.placeOrder = async () => { throw new Error("Không đủ sức mua"); };
  await handleTrade(req({ close_opposite: "true" }), env, ctx(), { client: c, fetch: f });
  assert.match(f.sent[0].body.text, /Đã đóng 1 vị thế ngược chiều.*CHƯA đặt được lệnh mới/s);
});

test("tín hiệu bị chặn/sai cũng báo Telegram; token không lọt vào nhật ký", async () => {
  const env = mkEnv(); await saveTelegram(env.STATE, KEY, TOKEN, "5551234"); await saveSettings(env.STATE, { sessionOnly: true });
  const f = tgFetch();
  await handleTrade(req({}), env, ctx(), { client: okClient(), fetch: f, now: () => Date.parse("2026-12-30T08:50:00+07:00") });
  assert.match(f.sent[0].body.text, /bị từ chối.*ATO/s);
  assert.ok(!JSON.stringify(await getEvents(env.STATE)).includes(TOKEN));
});

test("bộ đếm lời gọi: ghi nhận số lời gọi Entrade + Telegram của lần chạy", async () => {
  const env = mkEnv(); await saveTelegram(env.STATE, KEY, TOKEN, "5551234");
  const f = tgFetch();
  const bad = okClient(); bad.placeOrder = async () => { throw new Error("x"); };
  // client giả không đi qua fetch đếm, nên chỉ Telegram (1 lời gọi) được tính
  await handleTrade(req({}), env, ctx(), { client: bad, fetch: f });
  const s = await getRunStats(env.STATE);
  assert.equal(s.last.calls, 1); assert.equal(s.dayMax.calls, 1); assert.equal(s.limit, 50);
  await recordRun(env.STATE, { kind: "webhook", calls: 30, accounts: 5 });
  await recordRun(env.STATE, { kind: "webhook", calls: 12, accounts: 2 });
  const s2 = await getRunStats(env.STATE);
  assert.equal(s2.last.calls, 12); assert.equal(s2.dayMax.calls, 30); assert.equal(s2.allMax.calls, 30);
});

test("describeRun cảnh báo khi gần giới hạn lời gọi", () => {
  const t = describeRun({ mode: "demo", results: [{ ok: true, account: "A", orderId: 1 }], v: { action: "order", side: "NB", volume: 1, symbol: "VN30F1M" }, calls: 45, limit: 50 });
  assert.match(t, /45\/50/);
  assert.ok(validToken(TOKEN) && !validToken("abc") && validChat("-100123456") && validChat("@kenh_abc") && !validChat("xx"));
});

test("nhật ký lưu trữ theo ngày: giữ cả mục đã bị đẩy khỏi danh sách xem nhanh", async () => {
  const kv = makeKv();
  const t = (d, h) => new Date(Date.parse(`${d}T${h}:00:00+07:00`)).toISOString();
  for (let i = 0; i < 205; i++) await addEvent(kv, { t: t("2026-12-29", "10"), ok: true, symbol: "S" + i });
  await addEvent(kv, { t: t("2026-12-30", "09"), ok: false, symbol: "NEW" });
  assert.equal((await getEvents(kv)).length, 200);
  const r = await getArchive(kv, "2026-12-29", "2026-12-30");
  assert.equal(r.events.length, 206);
  assert.equal(r.events[0].symbol, "NEW");
  assert.equal(vnDay("2026-12-29T18:00:00Z"), "2026-12-30");
  assert.ok((await getArchive(kv, "2026-01-01", "2026-12-30")).error);
  assert.ok((await getArchive(kv, "bad", "2026-12-30")).error);
});

// ── các route quản trị ──
async function admin(env, route, body, cookie) {
  const res = await handleAdmin(new Request(`http://x/admin/api/${route}`, { method: "POST", headers: { "x-requested-with": "admin", ...(cookie ? { cookie } : {}) }, body: JSON.stringify(body ?? {}) }), env, {}, { fetch: tgFetch() });
  return { res, data: await res.json().catch(() => ({})) };
}
async function loggedIn() {
  const env = { STATE: makeKv(), MODE: "demo" };
  await admin(env, "setup", { password: "mat-khau-thu-123456", confirm: "mat-khau-thu-123456" });
  const { res } = await admin(env, "login", { password: "mat-khau-thu-123456" });
  return { env, ck: res.headers.get("set-cookie").split(";")[0] };
}

test("route Telegram: lưu sau khi gửi thử, không trả token ra trình duyệt, gỡ được", async () => {
  const { env, ck } = await loggedIn();
  assert.equal((await admin(env, "telegram-save", { token: "sai", chatId: "1" }, ck)).res.status, 400);
  const ok = await admin(env, "telegram-save", { token: TOKEN, chatId: "5551234" }, ck);
  assert.equal(ok.data.ok, true);
  const st = await handleAdmin(new Request("http://x/admin/api/state", { headers: { cookie: ck } }), env, {}, {});
  const txt = await st.text();
  assert.ok(!txt.includes(TOKEN) && !txt.includes("AAHdqT"));
  const s = JSON.parse(txt);
  assert.equal(s.telegram.configured, true); assert.equal(s.telegram.chat, "…234");
  assert.equal(s.tradingviewIps.length, 4); assert.ok(s.runStats.limit === 50);
  await admin(env, "telegram-clear", {}, ck);
  assert.equal(JSON.parse(await (await handleAdmin(new Request("http://x/admin/api/state", { headers: { cookie: ck } }), env, {}, {})).text()).telegram.configured, false);
});

test("route chốt chặn: kiểm tra IP và ngày; lưu được", async () => {
  const { env, ck } = await loggedIn();
  assert.equal((await admin(env, "guards", { ipFilter: true, extraIps: ["xyz"] }, ck)).res.status, 400);
  assert.equal((await admin(env, "guards", { blockedDates: ["2027-02-30"] }, ck)).res.status, 400);
  const ok = await admin(env, "guards", { ipFilter: true, extraIps: ["203.0.113.5"], blockedDates: ["2027-02-09", "2027-02-08"] }, ck);
  assert.equal(ok.data.ok, true);
  const s = JSON.parse(await (await handleAdmin(new Request("http://x/admin/api/state", { headers: { cookie: ck } }), env, {}, {})).text());
  assert.equal(s.ipFilter, true); assert.deepEqual(s.blockedDates, ["2027-02-08", "2027-02-09"]);
  const arc = await admin(env, "log-archive", { from: "2026-12-01", to: "2026-12-30" }, ck);
  assert.equal(arc.data.ok, true);
});
