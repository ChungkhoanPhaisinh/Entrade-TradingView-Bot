import test from "node:test";
import assert from "node:assert/strict";
import { decryptJson, encryptJson, makeSession, randomKey, verifySession } from "../src/crypto.js";
import { handleAdmin } from "../src/admin.js";
import { handleTrade } from "../src/index.js";
import { getSettings, loadCreds } from "../src/settings.js";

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

const ADMIN = "admin-key-12345678";
const env = (extra = {}) => ({ ADMIN_KEY: ADMIN, STATE: makeKv(), ...extra });

const fakeClient = (over = {}) => {
  const calls = [];
  return {
    calls,
    demo: true,
    investorId: async () => 777,
    listLoans: async () => [{ id: 9, name: "Gói 9" }],
    resolveSymbol: async () => ({ symbol: "41I1G9000", type: "VN30F1M", marketPrice: 1600 }),
    loanFor: async () => ({ id: 9 }),
    listDeals: async () => [],
    listOrders: async () => [],
    placeOrder: async (o) => (calls.push(["place", o]), { id: 55 }),
    cancelOrder: async (id) => void calls.push(["cancel", id]),
    accountBalance: async () => ({ nav: 1000000, availableCash: 900000, totalSecure: 100000, receivable: 5, secretField: "x" }),
    recentOrders: async () => [{ id: 1, side: "NB", symbol: "41I1G9000", quantity: 1, orderStatus: "New", token: "khong-duoc-lo" }],
    recentDeals: async () => [{ id: 2, side: "NS", symbol: "41I1G9000", openQuantity: 1, state: "OPEN", positionUnrealizedProfit: 10 }],
    ...over,
  };
};

const call = (e, path, { method = "GET", body, cookie, headers = {}, deps } = {}) => {
  const h = { ...headers };
  if (method === "POST") h["x-requested-with"] = "admin";
  if (cookie) h.cookie = cookie;
  const req = new Request(`https://bot.example${path}`, { method, headers: h, body: body === undefined ? undefined : JSON.stringify(body) });
  return handleAdmin(req, e, { waitUntil() {} }, deps);
};

const login = async (e, password = ADMIN) => {
  const res = await call(e, "/admin/api/login", { method: "POST", body: { password } });
  const cookie = (res.headers.get("set-cookie") ?? "").split(";")[0];
  return { res, cookie };
};

test("crypto: mã hóa khứ hồi, sai khóa trả null, phiên hết hạn/bị sửa thì từ chối", async () => {
  const blob = await encryptJson("khoa-1", { user: "a", password: "b" });
  assert.ok(!blob.includes("password"));
  assert.deepEqual(await decryptJson("khoa-1", blob), { user: "a", password: "b" });
  assert.equal(await decryptJson("khoa-2", blob), null);
  const tok = await makeSession("k", 1000, 5000);
  assert.equal(await verifySession("k", tok, 2000), true);
  assert.equal(await verifySession("k", tok, 7000), false);
  assert.equal(await verifySession("khac", tok, 2000), false);
  assert.equal(await verifySession("k", tok.replace(/.$/, tok.endsWith("0") ? "1" : "0"), 2000), false);
  assert.match(randomKey(32), /^[A-Za-z0-9]{32}$/);
});

test("admin: chưa có mật khẩu thì cho đặt ở lần vào đầu, đặt xong khóa lại, đổi mật khẩu không mất tài khoản Entrade", async () => {
  const e = env({ ADMIN_KEY: undefined });
  assert.equal((await call(e, "/admin")).status, 200);
  assert.equal((await (await call(e, "/admin/api/status")).json()).setupNeeded, true);
  assert.equal((await call(e, "/admin/api/state")).status, 401);
  assert.equal((await login(e, "bat-ky-mat-khau-dai")).res.status, 401);
  const post = (route, body, cookie) => call(e, "/admin/api/" + route, { method: "POST", body, cookie, deps: { client: fakeClient() } });
  assert.equal((await post("setup", { password: "ngan", confirm: "ngan" })).status, 400);
  assert.equal((await post("setup", { password: "mat-khau-dai-123", confirm: "khac-khac-khac-1" })).status, 400);
  const ok = await post("setup", { password: "mat-khau-dai-123", confirm: "mat-khau-dai-123" });
  assert.equal(ok.status, 200);
  const cookie = ok.headers.get("set-cookie").split(";")[0];
  assert.equal((await post("setup", { password: "ke-chiem-quyen-1", confirm: "ke-chiem-quyen-1" })).status, 409);
  assert.equal((await (await call(e, "/admin/api/status")).json()).setupNeeded, false);
  const st = await (await call(e, "/admin/api/state", { cookie })).json();
  assert.equal(st.canChangePassword, true);

  await post("creds", { user: "0900000000", password: "mk-entrade" }, cookie);
  assert.equal((await post("change-password", { current: "sai-mat-khau-12", password: "mat-khau-moi-456", confirm: "mat-khau-moi-456" }, cookie)).status, 401);
  assert.equal((await post("change-password", { current: "mat-khau-dai-123", password: "mat-khau-moi-456", confirm: "mat-khau-moi-456" }, cookie)).status, 200);
  assert.equal((await post("login", { password: "mat-khau-dai-123" })).status, 401);
  assert.equal((await post("login", { password: "mat-khau-moi-456" })).status, 200);
  assert.ok(await loadCreds(e.STATE, await (await import("../src/settings.js")).withAdminSecret(e.STATE, e)));
});

test("admin: ADMIN_KEY ngắn bị bỏ qua, và dùng ADMIN_KEY thì không đổi mật khẩu trên trang", async () => {
  const short = env({ ADMIN_KEY: "ngan" });
  assert.equal((await (await call(short, "/admin/api/status")).json()).setupNeeded, true);
  const e = env();
  assert.equal((await (await call(e, "/admin/api/status")).json()).setupNeeded, false);
  const { cookie } = await login(e);
  const r = await call(e, "/admin/api/change-password", { method: "POST", body: { current: ADMIN, password: "mat-khau-moi-456", confirm: "mat-khau-moi-456" }, cookie });
  assert.equal(r.status, 400);
});

test("admin: trang chính mở được, có CSP, và không cần đăng nhập để xem khung", async () => {
  const res = await call(env(), "/admin");
  assert.equal(res.status, 200);
  assert.match(res.headers.get("content-security-policy"), /default-src 'none'/);
  assert.match(await res.text(), /Bot Phái Sinh/);
});

test("admin: sai mật khẩu 401, quá 5 lần thì 429, đúng thì có cookie HttpOnly", async () => {
  const e = env();
  for (let i = 0; i < 5; i++) assert.equal((await login(e, "sai")).res.status, 401);
  assert.equal((await login(e, "sai")).res.status, 429);
  assert.equal((await login(e, ADMIN)).res.status, 429); // đang bị khóa, kể cả đúng
  const ok = await login(env());
  assert.equal(ok.res.status, 200);
  assert.match(ok.res.headers.get("set-cookie"), /HttpOnly/);
  assert.match(ok.res.headers.get("set-cookie"), /SameSite=Strict/);
});

test("admin: chưa đăng nhập thì 401; POST thiếu header X-Requested-With thì 403", async () => {
  const e = env();
  assert.equal((await call(e, "/admin/api/state")).status, 401);
  const noHeader = await handleAdmin(new Request("https://bot.example/admin/api/pause", { method: "POST", body: "{}" }), e, {});
  assert.equal(noHeader.status, 403);
  assert.equal((await call(e, "/admin/api/pause", { method: "POST", body: { paused: true }, cookie: "bot_session=gia" })).status, 401);
});

test("admin: state tự sinh khóa webhook và webhook dùng khóa đó; tạm dừng thì 423", async () => {
  const e = env();
  const { cookie } = await login(e);
  const st = await (await call(e, "/admin/api/state", { cookie })).json();
  assert.match(st.webhookKey, /^[A-Za-z0-9]{32}$/);
  assert.equal(st.mode, "demo");
  assert.equal(st.hasCreds, false);

  const client = fakeClient();
  const hook = (key) => new Request(`https://bot.example/trade/${key}?wait=1`, { method: "POST", body: JSON.stringify({ symbol: "VN30F1M", side: "buy", type: "MTL", volume: 1 }) });
  assert.equal((await handleTrade(hook("sai"), e, { waitUntil() {} }, { client })).status, 401);
  const good = await handleTrade(hook(st.webhookKey), e, { waitUntil() {} }, { client });
  assert.equal(good.status, 200);
  assert.equal(client.calls.length, 1);

  await call(e, "/admin/api/pause", { method: "POST", body: { paused: true }, cookie });
  const paused = await handleTrade(hook(st.webhookKey), e, { waitUntil() {} }, { client });
  assert.equal(paused.status, 423);
  assert.equal(client.calls.length, 1);

  const after = await (await call(e, "/admin/api/state", { cookie })).json();
  assert.equal(after.events.length, 1); // lịch sử ghi đúng một lệnh đã chạy
  assert.equal(after.events[0].ok, true);
});

test("admin: secret WEBHOOK_KEY thắng khóa tự sinh và không đổi được trên web", async () => {
  const e = env({ WEBHOOK_KEY: "khoa-secret-dai-dai" });
  const { cookie } = await login(e);
  const st = await (await call(e, "/admin/api/state", { cookie })).json();
  assert.equal(st.webhookKey, "khoa-secret-dai-dai");
  assert.equal(st.keyFromSecret, true);
  assert.equal((await call(e, "/admin/api/regen-key", { method: "POST", body: {}, cookie })).status, 400);
});

test("admin: lưu tài khoản chỉ khi đăng nhập thử thành công; lưu dạng mã hóa; không lộ mật khẩu", async () => {
  const e = env();
  const { cookie } = await login(e);
  const bad = fakeClient({ investorId: async () => { throw new Error("Đăng nhập Entrade lỗi (HTTP 401)"); } });
  const r1 = await call(e, "/admin/api/creds", { method: "POST", body: { user: "0900000000", password: "MatKhauBiMat" }, cookie, deps: { client: bad } });
  assert.equal(r1.status, 400);
  assert.equal(await loadCreds(e.STATE, e), null);

  const r2 = await call(e, "/admin/api/creds", { method: "POST", body: { user: "0900000000", password: "MatKhauBiMat" }, cookie, deps: { client: fakeClient() } });
  assert.equal(r2.status, 200);
  const stored = [...e.STATE.m.values()].join("|");
  assert.ok(!stored.includes("MatKhauBiMat"), "mật khẩu không được nằm dạng thường trong kho");
  assert.deepEqual(await loadCreds(e.STATE, e), { user: "0900000000", password: "MatKhauBiMat", source: "admin" });

  const st = await call(e, "/admin/api/state", { cookie });
  const text = await st.text();
  assert.ok(!text.includes("MatKhauBiMat"));
  assert.match(text, /"hasCreds":true/);
  assert.match(text, /"credsUser":"090/);
  assert.ok(!text.includes("0900000000"), "số điện thoại chỉ hiện dạng che");
});

test("admin: kiểm tra lại tài khoản trả danh sách gói vay", async () => {
  const e = env({ ENTRADE_USER: "0900000000", ENTRADE_PASSWORD: "x" });
  const { cookie } = await login(e);
  const res = await call(e, "/admin/api/test-login", { method: "POST", body: {}, cookie, deps: { client: fakeClient() } });
  assert.deepEqual((await res.json()).loans, ["Gói 9"]);
  // chưa có tài khoản nào thì báo rõ, không gọi Entrade
  const e2 = env();
  const none = await call(e2, "/admin/api/test-login", { method: "POST", body: {}, cookie: (await login(e2)).cookie, deps: { client: fakeClient() } });
  assert.equal(none.status, 400);
});

test("admin: lệnh thử ở demo đặt xa giá rồi hủy ngay; ở real thì từ chối", async () => {
  const e = env();
  const { cookie } = await login(e);
  const client = fakeClient();
  const r = await (await call(e, "/admin/api/test-order", { method: "POST", body: { side: "buy" }, cookie, deps: { client } })).json();
  assert.equal(r.ok, true);
  assert.equal(r.cancelled, true);
  assert.equal(r.price, 1520); // 1600 * 0.95
  assert.deepEqual(client.calls.map((c) => c[0]), ["place", "cancel"]);

  await call(e, "/admin/api/mode", { method: "POST", body: { mode: "real", confirm: "TIEN THAT", password: ADMIN }, cookie });
  const refused = await call(e, "/admin/api/test-order", { method: "POST", body: { side: "buy" }, cookie, deps: { client: fakeClient() } });
  assert.equal(refused.status, 400);
});

test("admin: chuyển sang tiền thật cần đúng chữ xác nhận và mật khẩu quản trị", async () => {
  const e = env();
  const { cookie } = await login(e);
  const go = (body) => call(e, "/admin/api/mode", { method: "POST", body, cookie });
  assert.equal((await go({ mode: "real" })).status, 400);
  assert.equal((await go({ mode: "real", confirm: "tien that", password: ADMIN })).status, 400);
  assert.equal((await go({ mode: "real", confirm: "TIEN THAT", password: "sai" })).status, 401);
  assert.equal((await getSettings(e.STATE)).mode, null);
  assert.equal((await go({ mode: "real", confirm: "TIEN THAT", password: ADMIN })).status, 200);
  assert.equal((await getSettings(e.STATE)).mode, "real");
  assert.equal((await go({ mode: "demo" })).status, 200); // về demo thì không cần xác nhận
  assert.equal((await getSettings(e.STATE)).mode, "demo");
});

test("admin: hủy lệnh thử lỗi (ATO) vẫn báo đặt thành công nhưng chưa hủy", async () => {
  const e = env();
  const { cookie } = await login(e);
  const client = fakeClient({ cancelOrder: async () => { throw new Error("Hủy lệnh lỗi (HTTP 400): ATO"); } });
  const r = await (await call(e, "/admin/api/test-order", { method: "POST", body: { side: "buy" }, cookie, deps: { client } })).json();
  assert.equal(r.ok, true);
  assert.equal(r.cancelled, false);
  assert.match(r.cancelError, /ATO/);
  assert.equal(r.orderId, 55);
});

test("admin: thử gọi mẫu webhook chạy như TradingView, chỉ ở demo và có ghi lịch sử", async () => {
  const e = env();
  const { cookie } = await login(e);
  const client = fakeClient();
  const payload = '{\n  "symbol": "VN30F1M",\n  "side": "buy",\n  "type": "MTL",\n  "volume": 1\n}';
  const r = await (await call(e, "/admin/api/test-payload", { method: "POST", body: { payload }, cookie, deps: { client } })).json();
  assert.equal(r.ok, true);
  assert.equal(r.side, "NB");
  assert.equal(client.calls[0][0], "place");
  const bad = await call(e, "/admin/api/test-payload", { method: "POST", body: { payload: "{hỏng" }, cookie, deps: { client } });
  assert.equal(bad.status, 400);
  const st = await (await call(e, "/admin/api/state", { cookie })).json();
  assert.equal(st.events.length, 1);

  await call(e, "/admin/api/mode", { method: "POST", body: { mode: "real", confirm: "TIEN THAT", password: ADMIN }, cookie });
  const refused = await call(e, "/admin/api/test-payload", { method: "POST", body: { payload }, cookie, deps: { client: fakeClient() } });
  assert.equal(refused.status, 400);
});

test("admin: theo dõi tài khoản trả tài sản, sổ lệnh, deal và chỉ giữ trường cần hiển thị", async () => {
  const e = env();
  const none = await call(e, "/admin/api/portfolio", { method: "POST", body: {}, deps: { client: fakeClient() } });
  assert.equal(none.status, 401);
  const { cookie } = await login(e);
  const r = await (await call(e, "/admin/api/portfolio", { method: "POST", body: {}, cookie, deps: { client: fakeClient() } })).json();
  assert.equal(r.ok, true);
  assert.equal(r.balance.nav, 1000000);
  assert.equal(r.balance.secretField, undefined);
  assert.equal(r.orders[0].token, undefined);
  assert.equal(r.orders[0].orderStatus, "New");
  assert.equal(r.deals[0].state, "OPEN");
  const bad = await (await call(e, "/admin/api/portfolio", { method: "POST", body: {}, cookie, deps: { client: fakeClient({ accountBalance: async () => { throw new Error("Lấy thông tin tài sản lỗi (HTTP 500)"); } }) } })).json();
  assert.equal(bad.ok, false);
});

test("admin: chỉnh trần khối lượng trên trang, có hiệu lực ngay và lệnh bị từ chối được ghi vào nhật ký", async () => {
  const e = env({ MAX_VOLUME: "10", WEBHOOK_KEY: "khoa-webhook-dai-1234567890" });
  const { cookie } = await login(e);
  const send = (volume) =>
    handleTrade(
      new Request("https://bot.example/trade/khoa-webhook-dai-1234567890?wait=1", { method: "POST", body: JSON.stringify({ symbol: "VN30F1M", side: "buy", type: "MTL", volume }) }),
      e,
      { waitUntil() {} },
      { client: fakeClient() }
    );
  assert.equal((await send(18)).status, 400);
  let st = await (await call(e, "/admin/api/state", { cookie })).json();
  assert.match(st.events[0].error, /vượt trần 10/);

  const bad = await call(e, "/admin/api/limits", { method: "POST", body: { maxVolume: 0 }, cookie });
  assert.equal(bad.status, 400);
  const ok = await (await call(e, "/admin/api/limits", { method: "POST", body: { maxVolume: 30, dedupeSeconds: 90 }, cookie })).json();
  assert.equal(ok.maxVolume, 30);
  assert.equal(ok.dedupeSeconds, 90);
  assert.equal((await send(18)).status, 200);
  st = await (await call(e, "/admin/api/state", { cookie })).json();
  assert.equal(st.maxVolume, 30);

  await call(e, "/admin/api/mode", { method: "POST", body: { mode: "real", confirm: "TIEN THAT", password: ADMIN }, cookie });
  const noPw = await call(e, "/admin/api/limits", { method: "POST", body: { maxVolume: 50 }, cookie });
  assert.equal(noPw.status, 401);
  const withPw = await call(e, "/admin/api/limits", { method: "POST", body: { maxVolume: 50, password: ADMIN }, cookie });
  assert.equal(withPw.status, 200);
});

test("admin: nhật ký lưu tối đa 200 mục, dọn theo số ngày hoặc xóa hết", async () => {
  const e = env();
  const { cookie } = await login(e);
  const { addEvent, MAX_EVENTS } = await import("../src/settings.js");
  assert.equal(MAX_EVENTS, 200);
  const day = 86400000;
  await addEvent(e.STATE, { t: new Date(Date.now() - 40 * day).toISOString(), ok: true, action: "order", symbol: "A" });
  await addEvent(e.STATE, { t: new Date(Date.now() - 10 * day).toISOString(), ok: false, action: "order", symbol: "B", error: "x" });
  await addEvent(e.STATE, { t: new Date().toISOString(), ok: true, action: "order", symbol: "C" });
  const bad = await call(e, "/admin/api/events-clear", { method: "POST", body: { olderThanDays: -3 }, cookie });
  assert.equal(bad.status, 400);
  const r30 = await (await call(e, "/admin/api/events-clear", { method: "POST", body: { olderThanDays: 30 }, cookie })).json();
  assert.equal(r30.removed, 1);
  assert.equal(r30.events.length, 2);
  const all = await (await call(e, "/admin/api/events-clear", { method: "POST", body: {}, cookie })).json();
  assert.equal(all.removed, 2);
  assert.equal(all.events.length, 0);
  for (let i = 0; i < 205; i++) await addEvent(e.STATE, { t: new Date().toISOString(), ok: true, action: "order", symbol: "S" + i });
  const st = await (await call(e, "/admin/api/state", { cookie })).json();
  assert.equal(st.events.length, 200);
  assert.equal(st.events[0].symbol, "S204");
  assert.equal(st.eventsMax, 200);
});

test("admin: báo có bản mới khi repo gốc có số cao hơn, nhớ kết quả, và tắt được", async () => {
  const e = env();
  const { cookie } = await login(e);
  let hits = 0;
  const fetchFn = async () => (hits++, { ok: true, text: async () => 'export const VERSION = "9.0.0";' });
  const get = async () => (await call(e, "/admin/api/version", { method: "POST", body: {}, cookie, deps: { fetch: fetchFn } })).json();
  const a = await get();
  assert.equal(a.newer, true);
  assert.equal(a.latest, "9.0.0");
  await get();
  assert.equal(hits, 1); // dùng bản đã nhớ, không gọi GitHub lại
  await call(e, "/admin/api/update-check", { method: "POST", body: { enabled: false }, cookie });
  const off = await get();
  assert.equal(off.latest, null);
  assert.equal(off.newer, false);
  const broken = env();
  const c2 = (await login(broken)).cookie;
  const r = await (await call(broken, "/admin/api/version", { method: "POST", body: {}, cookie: c2, deps: { fetch: async () => { throw new Error("x"); } } })).json();
  assert.equal(r.ok, true);
  assert.equal(r.latest, null);
  const { compareVersions } = await import("../src/version.js");
  assert.ok(compareVersions("1.10.0", "1.9.0") > 0);
  assert.equal(compareVersions("1.1.0", "1.1"), 0);
});
