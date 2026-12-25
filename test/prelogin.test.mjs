import test from "node:test";
import assert from "node:assert/strict";
import { runPreLogin } from "../src/prelogin.js";
import { saveSettings, getEvents } from "../src/settings.js";

const makeKv = () => {
  const m = new Map();
  return { get: async (k, t) => (m.has(k) ? (t === "json" ? JSON.parse(m.get(k)) : m.get(k)) : null), put: async (k, v) => void m.set(k, v), delete: async (k) => void m.delete(k) };
};
const mk = () => ({ ADMIN_KEY: "admin-key-12345678", STATE: makeKv(), ENTRADE_USER: "0900000000", ENTRADE_PASSWORD: "x" });

test("đăng nhập sẵn: tắt thì không làm gì", async () => {
  const env = mk();
  let n = 0;
  const r = await runPreLogin(env, { clientFor: () => ({ investorId: async () => void n++ }) });
  assert.equal(r.skipped, "off");
  assert.equal(n, 0);
  assert.equal((await getEvents(env.STATE)).length, 0);
});

test("đăng nhập sẵn: bật thì đăng nhập từng tài khoản và ghi nhật ký; tạm dừng thì bỏ qua", async () => {
  const env = mk();
  await saveSettings(env.STATE, { preLogin: true });
  let n = 0;
  const r = await runPreLogin(env, { clientFor: () => ({ investorId: async () => void n++ }) });
  assert.equal(r.ok, 1);
  assert.equal(n, 1);
  const ev = (await getEvents(env.STATE))[0];
  assert.equal(ev.ok, true);
  assert.match(ev.symbol, /1\/1/);
  await saveSettings(env.STATE, { paused: true });
  assert.equal((await runPreLogin(env, { clientFor: () => ({ investorId: async () => void n++ }) })).skipped, "paused");
  assert.equal(n, 1);
});

test("đăng nhập sẵn: tài khoản lỗi được ghi lại, không làm hỏng việc khác", async () => {
  const env = mk();
  await saveSettings(env.STATE, { preLogin: true });
  const r = await runPreLogin(env, { clientFor: () => ({ investorId: async () => { throw new Error("Đăng nhập Entrade lỗi (HTTP 401)"); } }) });
  assert.equal(r.failed, 1);
  const ev = (await getEvents(env.STATE))[0];
  assert.equal(ev.ok, false);
  assert.match(ev.error, /401/);
});
