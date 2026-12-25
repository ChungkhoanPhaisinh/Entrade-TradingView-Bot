import test from "node:test";
import assert from "node:assert/strict";
import { handleAdmin } from "../src/admin.js";
import { handleTrade } from "../src/index.js";
import { loadAccounts } from "../src/accounts.js";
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
const env = (extra = {}) => ({ ADMIN_KEY: ADMIN, STATE: makeKv(), ENTRADE_USER: "0900000000", ENTRADE_PASSWORD: "MatKhauChinh", ...extra });

const fakeClient = (tag, over = {}) => {
  const calls = [];
  return {
    tag, calls, demo: true,
    investorId: async () => 1,
    listLoans: async () => [{ id: 9, name: "Gói 9" }],
    resolveSymbol: async () => ({ symbol: "41I1G9000", type: "VN30F1M", marketPrice: 1600 }),
    loanFor: async () => ({ id: 9 }),
    listDeals: async () => [], listOrders: async () => [],
    placeOrder: async (o) => (calls.push(o), { id: 5 }),
    cancelOrder: async () => {},
    ...over,
  };
};

const admin = async (e, path, body, deps) => {
  const h = { "x-requested-with": "admin" };
  const lg = await handleAdmin(new Request("https://b/admin/api/login", { method: "POST", headers: h, body: JSON.stringify({ password: ADMIN }) }), e, {}, deps);
  const cookie = lg.headers.get("set-cookie").split(";")[0];
  return handleAdmin(new Request(`https://b/admin/api${path}`, { method: "POST", headers: { ...h, cookie }, body: JSON.stringify(body ?? {}) }), e, {}, deps);
};
const adminState = async (e) => {
  const lg = await handleAdmin(new Request("https://b/admin/api/login", { method: "POST", headers: { "x-requested-with": "admin" }, body: JSON.stringify({ password: ADMIN }) }), e, {});
  const cookie = lg.headers.get("set-cookie").split(";")[0];
  return (await handleAdmin(new Request("https://b/admin/api/state", { headers: { cookie } }), e, {})).json();
};

const hook = (e, payload, deps) =>
  handleTrade(new Request("https://b/trade?wait=1", { method: "POST", body: JSON.stringify({ key: "K", symbol: "VN30F1M", side: "buy", type: "MTL", volume: 1, ...payload }) }), e, { waitUntil() {} }, deps);

const setup = async () => {
  const e = env({ WEBHOOK_KEY: "K" });
  const d = { client: fakeClient("x") };
  for (const [name, user] of [["Vợ", "0911111111"], ["Con", "0922222222"]]) {
    const r = await admin(e, "/account-save", { name, user, password: `Mat-${name}-Khau` }, d);
    assert.equal(r.status, 200, await r.clone().text());
  }
  const accs = await loadAccounts(e.STATE, e);
  return { e, accs, byName: Object.fromEntries(accs.map((a) => [a.name, a])) };
};

test("tài khoản phụ: lưu mã hóa, không lộ mật khẩu/số điện thoại đầy đủ, tên trùng bị từ chối", async () => {
  const { e } = await setup();
  const stored = [...e.STATE.m.values()].join("|");
  assert.ok(!stored.includes("Mat-Vợ-Khau") && !stored.includes("0911111111"));
  const st = JSON.stringify(await adminState(e));
  assert.ok(!st.includes("Mat-Vợ-Khau") && !st.includes("0911111111"));
  assert.match(st, /"name":"Vợ"/);
  const dup = await admin(e, "/account-save", { name: "vợ", user: "0933333333", password: "abcdefgh" }, { client: fakeClient("x") });
  assert.equal(dup.status, 400);
  const bad = await admin(e, "/account-save", { name: "Sai", user: "0944444444", password: "x" }, { client: fakeClient("x", { investorId: async () => { throw new Error("Đăng nhập Entrade lỗi (HTTP 401)"); } }) });
  assert.equal(bad.status, 400);
  assert.equal((await loadAccounts(e.STATE, e)).length, 3); // chính + 2 phụ
});

test("webhook: không có account/group thì dùng tài khoản chính; account chỉ định đúng một tài khoản", async () => {
  const { e, byName } = await setup();
  const used = [];
  const deps = { clientFor: (a) => (used.push(a.name), fakeClient(a.name)) };
  assert.equal((await hook(e, {}, deps)).status, 200);
  assert.equal((await hook(e, { account: "vợ" }, deps)).status, 200);
  assert.equal((await hook(e, { account: byName["Con"].id }, deps)).status, 200);
  assert.deepEqual(used, ["Chính", "Vợ", "Con"]);
  const ev = await getEvents(e.STATE);
  assert.deepEqual(ev.map((x) => x.account).reverse(), ["Chính", "Vợ", "Con"]);
});

test("webhook: tên tài khoản/nhóm sai -> 400 và ghi nhật ký, không đặt lệnh", async () => {
  const { e } = await setup();
  const deps = { clientFor: () => assert.fail("không được đặt lệnh") };
  for (const p of [{ account: "Không có" }, { group: "Không có" }, { account: "Vợ", group: "G" }]) {
    assert.equal((await hook(e, p, deps)).status, 400);
  }
  assert.equal((await getEvents(e.STATE)).length, 3);
});

test("nhóm: lưu trên admin, webhook đặt cho cả nhóm, một tài khoản lỗi không chặn tài khoản khác", async () => {
  const { e, byName } = await setup();
  const g = await admin(e, "/groups-save", { groups: [{ name: "Gia đình", members: [byName["Vợ"].id, byName["Con"].id] }] });
  assert.equal(g.status, 200);
  const clients = {
    Vợ: fakeClient("Vợ", { placeOrder: async () => { throw new Error("Đặt lệnh lỗi (HTTP 400): thiếu tiền"); } }),
    Con: fakeClient("Con"),
  };
  const res = await hook(e, { group: "gia đình" }, { clientFor: (a) => clients[a.name] });
  const data = await res.json();
  assert.equal(res.status, 502);
  assert.equal(data.ok, false);
  assert.equal(data.results.length, 2);
  assert.equal(data.results.find((r) => r.account === "Con").ok, true);
  assert.equal(clients.Con.calls.length, 1);
  assert.match(data.results.find((r) => r.account === "Vợ").error, /thiếu tiền/);
  const ev = await getEvents(e.STATE);
  assert.equal(ev.length, 2);
});

test("nhóm: vượt trần số tài khoản bị từ chối; xóa tài khoản thì rút khỏi nhóm", async () => {
  const { e, byName } = await setup();
  await admin(e, "/limits", { maxGroup: 1 });
  const over = await admin(e, "/groups-save", { groups: [{ name: "G", members: [byName["Vợ"].id, byName["Con"].id] }] });
  assert.equal(over.status, 400);
  await admin(e, "/limits", { maxGroup: 5 });
  assert.equal((await admin(e, "/groups-save", { groups: [{ name: "G", members: [byName["Vợ"].id, byName["Con"].id] }] })).status, 200);
  const del = await admin(e, "/account-delete", { id: byName["Vợ"].id });
  assert.deepEqual((await del.json()).groups[0].members, [byName["Con"].id]);
  assert.equal((await admin(e, "/groups-save", { groups: [{ name: "X", members: ["khong-co"] }] })).status, 400);
});

test("chống trùng theo id tính riêng từng tài khoản", async () => {
  const { e, byName } = await setup();
  const deps = { clientFor: (a) => fakeClient(a.name) };
  assert.equal((await (await hook(e, { id: "t1", account: "Vợ" }, deps)).json()).ok, true);
  assert.equal((await (await hook(e, { id: "t1", account: "Vợ" }, deps)).json()).duplicate, true);
  assert.equal((await (await hook(e, { id: "t1", account: "Con" }, deps)).json()).duplicate, undefined);
  void byName;
});

test("phiên đăng nhập lưu riêng từng tài khoản (khóa khác nhau)", async () => {
  const kv = makeKv();
  const token = (n) => `h.${btoa(JSON.stringify({ exp: Math.floor(Date.now() / 1000) + 3600 })).replace(/=/g, "")}.${n}`;
  const mk = (extra) => createEntradeClient({
    kv, env: { MODE: "demo", ENTRADE_USER: "u", ENTRADE_PASSWORD: "p", ...extra },
    fetch: async (url) => ({ ok: true, status: 200, json: async () => (String(url).includes("/auth") ? { token: token("t") } : { investorId: 1 }) }),
  });
  await mk({}).investorId();
  await mk({ ACCOUNT_ID: "abc" }).investorId();
  assert.deepEqual([...kv.m.keys()].sort(), ["session:abc:demo", "session:demo"]);
});

test("admin: thử đăng nhập/đặt lệnh thử cho tài khoản chỉ định; tài khoản lạ -> 400", async () => {
  const { e } = await setup();
  const r = await admin(e, "/test-login", { account: "Vợ" }, { client: fakeClient("v") });
  assert.equal(r.status, 200);
  assert.equal((await admin(e, "/test-login", { account: "Lạ" }, { client: fakeClient("v") })).status, 400);
  assert.equal((await admin(e, "/portfolio", { account: "Lạ" }, { client: fakeClient("v") })).status, 400);
});
