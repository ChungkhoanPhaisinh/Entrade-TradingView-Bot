// Cài đặt do trang admin lưu trong KV: tạm dừng, chế độ, khóa webhook, tài khoản Entrade (mã hóa), lịch sử lệnh.

import { decryptJson, encryptJson, randomKey, toHex } from "./crypto.js";
import { keysMatch } from "./security.js";

const SETTINGS_KEY = "cfg:settings";
const CREDS_KEY = "cfg:creds";
const EVENTS_KEY = "cfg:events";
export const MAX_EVENTS = 200; // nhật ký đầy thì mục cũ nhất tự bị bỏ

export async function getSettings(kv) {
  const s = await kv.get(SETTINGS_KEY, "json");
  return { paused: false, mode: null, webhookKey: null, maxVolume: null, dedupeSeconds: null, checkUpdates: true, preLogin: false, maxGroup: null, groups: [], ...(s ?? {}) };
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

export const LIMIT_RANGES = { maxVolume: [1, 200], dedupeSeconds: [1, 600], maxGroup: [1, 20] };

/** Giới hạn hiệu lực: cài đặt trên trang admin thắng biến MAX_VOLUME / DEDUPE_SECONDS; mặc định 10 và 60. */
export function limitsOf(env, settings) {
  const pick = (saved, envVal, def, [lo, hi]) => {
    for (const v of [saved, envVal]) {
      const n = Number(v);
      if (v !== null && v !== undefined && v !== "" && Number.isFinite(n) && n >= lo) return Math.min(Math.floor(n), hi);
    }
    return def;
  };
  return {
    maxVolume: pick(settings.maxVolume, env.MAX_VOLUME, 10, LIMIT_RANGES.maxVolume),
    dedupeSeconds: pick(settings.dedupeSeconds, env.DEDUPE_SECONDS, 60, LIMIT_RANGES.dedupeSeconds),
    // Gói Cloudflare miễn phí cho ~50 lời gọi ngoài mỗi lần chạy, mỗi tài khoản tốn khoảng 6-10: mặc định 5 tài khoản/nhóm.
    maxGroup: pick(settings.maxGroup, env.MAX_GROUP, 5, LIMIT_RANGES.maxGroup),
  };
}

// ── Mật khẩu quản trị đặt ngay trên trang (lần vào đầu tiên) ──
// Lưu trong KV: muối + băm mật khẩu + một khóa ngẫu nhiên dùng để mã hóa tài khoản Entrade và ký phiên.
// Nhờ khóa mã hóa tách khỏi mật khẩu, đổi mật khẩu không bắt nhập lại tài khoản Entrade.
// Ai đã đặt secret ADMIN_KEY (từ 12 ký tự) thì vẫn dùng cách cũ, thắng cách này.
export const MIN_PASSWORD = 12;
const AUTH_KEY = "cfg:auth";

export const legacyKeyOf = (env) => (env.ADMIN_KEY && String(env.ADMIN_KEY).length >= MIN_PASSWORD ? String(env.ADMIN_KEY) : "");
export const getAuth = (kv) => kv.get(AUTH_KEY, "json");

async function hashPassword(salt, password) {
  const data = new TextEncoder().encode(`entrade-bot:pw:v1:${salt}:${password}`);
  return toHex(await crypto.subtle.digest("SHA-256", data));
}

export async function setupAuth(kv, password) {
  const salt = randomKey(24);
  const secret = randomKey(48);
  await kv.put(AUTH_KEY, JSON.stringify({ salt, hash: await hashPassword(salt, password), secret }));
  return secret;
}

export async function changePassword(kv, auth, password) {
  const salt = randomKey(24);
  await kv.put(AUTH_KEY, JSON.stringify({ ...auth, salt, hash: await hashPassword(salt, password) }));
}

export async function checkAuthPassword(auth, password) {
  if (!auth || !password) return false;
  return keysMatch(await hashPassword(auth.salt, String(password)), auth.hash);
}

/** Bản sao env có ADMIN_KEY = khóa hiệu lực (secret cũ, hoặc khóa sinh khi đặt mật khẩu trên trang). */
export async function withAdminSecret(kv, env) {
  if (legacyKeyOf(env)) return env;
  const auth = await getAuth(kv);
  return auth?.secret ? { ...env, ADMIN_KEY: auth.secret } : env;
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
export async function clearSessions(kv, accountIds = []) {
  await kv.delete("session:demo");
  await kv.delete("session:real");
  for (const id of accountIds) {
    await kv.delete(`session:${id}:demo`);
    await kv.delete(`session:${id}:real`);
  }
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

/** Xóa nhật ký: không truyền olderThanDays thì xóa hết; có thì chỉ xóa mục cũ hơn số ngày đó. Trả số mục đã xóa. */
export async function clearEvents(kv, olderThanDays, now = Date.now()) {
  const list = await getEvents(kv);
  const keep = olderThanDays > 0 ? list.filter((e) => now - Date.parse(e.t) < olderThanDays * 86400000) : [];
  await kv.put(EVENTS_KEY, JSON.stringify(keep));
  return list.length - keep.length;
}
