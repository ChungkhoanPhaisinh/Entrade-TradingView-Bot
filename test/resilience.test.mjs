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
