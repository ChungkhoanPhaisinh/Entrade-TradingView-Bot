// Mã hóa tài khoản Entrade và ký phiên đăng nhập trang admin. Chỉ dùng Web Crypto có sẵn của Workers.
// Khóa suy ra từ ADMIN_KEY (một chuỗi ngẫu nhiên dài do khách đặt), nên ADMIN_KEY phải dài và khó đoán.

const enc = new TextEncoder();
const dec = new TextDecoder();

const b64 = (bytes) => btoa(String.fromCharCode(...bytes));
const unb64 = (text) => Uint8Array.from(atob(text), (c) => c.charCodeAt(0));
export const toHex = (bytes) => [...new Uint8Array(bytes)].map((b) => b.toString(16).padStart(2, "0")).join("");

async function derive(secret, purpose) {
  return new Uint8Array(await crypto.subtle.digest("SHA-256", enc.encode(`entrade-bot:${purpose}:v1:${secret}`)));
}

/** Mã hóa một đối tượng JSON bằng AES-256-GCM; trả chuỗi "iv.dữ-liệu" (base64). */
export async function encryptJson(secret, value) {
  const key = await crypto.subtle.importKey("raw", await derive(secret, "enc"), "AES-GCM", false, ["encrypt"]);
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const data = await crypto.subtle.encrypt({ name: "AES-GCM", iv }, key, enc.encode(JSON.stringify(value)));
  return `${b64(iv)}.${b64(new Uint8Array(data))}`;
}

/** Giải mã; trả null nếu sai khóa hoặc dữ liệu hỏng (không ném lỗi để không lộ chi tiết). */
export async function decryptJson(secret, blob) {
  try {
    const [iv, data] = String(blob).split(".");
    const key = await crypto.subtle.importKey("raw", await derive(secret, "enc"), "AES-GCM", false, ["decrypt"]);
    const plain = await crypto.subtle.decrypt({ name: "AES-GCM", iv: unb64(iv) }, key, unb64(data));
    return JSON.parse(dec.decode(plain));
  } catch {
    return null;
  }
}

async function hmacHex(secret, text) {
  const key = await crypto.subtle.importKey("raw", await derive(secret, "sign"), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  return toHex(await crypto.subtle.sign("HMAC", key, enc.encode(text)));
}

/** Phiên đăng nhập: "hạn.chữ-ký". Hạn là mili-giây Unix. */
export async function makeSession(secret, now = Date.now(), ttlMs = 12 * 3600 * 1000) {
  const exp = String(now + ttlMs);
  return `${exp}.${await hmacHex(secret, exp)}`;
}

export async function verifySession(secret, token, now = Date.now()) {
  if (!secret || !token) return false;
  const [exp, sig] = String(token).split(".");
  if (!/^\d+$/.test(exp ?? "") || Number(exp) < now) return false;
  const want = await hmacHex(secret, exp);
  // so hai chuỗi hex cùng độ dài không phụ thuộc vị trí khác nhau
  if (!sig || sig.length !== want.length) return false;
  let diff = 0;
  for (let i = 0; i < want.length; i++) diff |= want.charCodeAt(i) ^ sig.charCodeAt(i);
  return diff === 0;
}

const ALNUM = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789";

/** Chuỗi ngẫu nhiên chỉ chữ và số (an toàn để đặt trong địa chỉ web). */
export function randomKey(length = 32) {
  let out = "";
  while (out.length < length) {
    for (const b of crypto.getRandomValues(new Uint8Array(length * 2))) {
      if (b < 248 && out.length < length) out += ALNUM[b % 62]; // 248 = 62*4, bỏ phần dư để không lệch xác suất
    }
  }
  return out;
}
