// So sánh khóa webhook và tạo dấu vân tay chống lệnh trùng.

const enc = new TextEncoder();

async function sha256(text) {
  return new Uint8Array(await crypto.subtle.digest("SHA-256", enc.encode(text)));
}

export const toHex = (bytes) => [...bytes].map((b) => b.toString(16).padStart(2, "0")).join("");

/** So sánh hai chuỗi với thời gian không phụ thuộc vị trí khác nhau (so hai bản băm cùng độ dài). */
export async function keysMatch(given, expected) {
  if (!expected || !given) return false;
  const [a, b] = await Promise.all([sha256(String(given)), sha256(String(expected))]);
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a[i] ^ b[i];
  return diff === 0;
}

/** Dấu vân tay của yêu cầu: có `id` thì dùng id (TradingView gửi lại cùng id), không thì băm nội dung lệnh. */
export async function fingerprint(value) {
  const basis = value.id ? `id:${value.id}${value.account ? `:${value.account}` : ""}` : JSON.stringify({ ...value, id: undefined });
  return toHex(await sha256(basis));
}

/**
 * Trả true nếu yêu cầu này đã thấy trong `ttlSeconds` giây gần đây (và bỏ qua); nếu chưa thì ghi nhớ.
 * KV không có thao tác nguyên tử nên hai yêu cầu đến cùng một mili-giây vẫn có thể lọt; đủ cho TradingView gửi lại.
 */
export async function seenRecently(kv, fp, ttlSeconds = 60, now = Date.now()) {
  const key = `dedupe:${fp}`;
  const last = Number(await kv.get(key));
  // KV chỉ cho hết hạn tối thiểu 60 giây, nên lưu thời điểm và tự so để cho phép cửa sổ ngắn hơn.
  if (last && now - last < ttlSeconds * 1000) return true;
  await kv.put(key, String(now), { expirationTtl: 60 });
  return false;
}
