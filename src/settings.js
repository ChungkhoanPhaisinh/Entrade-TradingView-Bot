// Cài đặt do trang admin lưu trong KV: tạm dừng, chế độ, khóa webhook, tài khoản Entrade (mã hóa), lịch sử lệnh.

import { decryptJson, encryptJson, randomKey } from "./crypto.js";

const SETTINGS_KEY = "cfg:settings";
const CREDS_KEY = "cfg:creds";
const EVENTS_KEY = "cfg:events";
const MAX_EVENTS = 20;

export async function getSettings(kv) {
  const s = await kv.get(SETTINGS_KEY, "json");
  return { paused: false, mode: null, webhookKey: null, ...(s ?? {}) };
}

export async function saveSettings(kv, patch) {
  const next = { ...(await getSettings(kv)), ...patch };
  await kv.put(SETTINGS_KEY, JSON.stringify(next));
  return next;
}

/** Khóa webhook đang dùng: secret WEBHOOK_KEY (nếu có) thắng khóa do trang admin sinh. */
export const webhookKeyOf = (env, settings) => env.WEBHOOK_KEY || settings.webhookKey || "";

/** Bảo đảm có khóa webhook; nếu chưa có thì sinh và lưu. Trả khóa. */
export async function ensureWebhookKey(kv, env, settings) {
  const existing = webhookKeyOf(env, settings);
  if (existing) return existing;
  const key = randomKey(32);
  await saveSettings(kv, { webhookKey: key });
  return key;
}

/** Chế độ hiệu lực: cài đặt trên trang admin thắng biến MODE; mặc định demo. */
export const modeOf = (env, settings) => (String(settings.mode ?? env.MODE ?? "demo").toLowerCase() === "real" ? "real" : "demo");

export async function saveCreds(kv, adminKey, user, password) {
  await kv.put(CREDS_KEY, await encryptJson(adminKey, { user, password }));
}

/** Tài khoản Entrade: ưu tiên bản lưu qua trang admin, không có thì dùng secret ENTRADE_USER/PASSWORD. */
export async function loadCreds(kv, env) {
  const blob = await kv.get(CREDS_KEY);
  if (blob && env.ADMIN_KEY) {
    const c = await decryptJson(env.ADMIN_KEY, blob);
    if (c?.user && c?.password) return { ...c, source: "admin" };
  }
  if (env.ENTRADE_USER && env.ENTRADE_PASSWORD) return { user: env.ENTRADE_USER, password: env.ENTRADE_PASSWORD, source: "secret" };
  return null;
}

/** Xóa phiên đăng nhập Entrade đã nhớ (khi đổi tài khoản). */
export async function clearSessions(kv) {
  await kv.delete("session:demo");
  await kv.delete("session:real");
}

/** Ghép cấu hình hiệu lực để tạo client Entrade. Chỉ giải mã tài khoản khi thật sự cần. */
export async function effectiveEnv(kv, env, settings) {
  const creds = await loadCreds(kv, env);
  return {
    ...env,
    MODE: modeOf(env, settings),
    ENTRADE_USER: creds?.user,
    ENTRADE_PASSWORD: creds?.password,
  };
}

export async function addEvent(kv, event) {
  const list = (await kv.get(EVENTS_KEY, "json")) ?? [];
  list.unshift(event);
  await kv.put(EVENTS_KEY, JSON.stringify(list.slice(0, MAX_EVENTS)));
}

export const getEvents = async (kv) => (await kv.get(EVENTS_KEY, "json")) ?? [];
