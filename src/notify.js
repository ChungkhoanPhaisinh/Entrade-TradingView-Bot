// Báo qua Telegram để khách chủ động vào xử lý khi lệnh lỗi hoặc cần biết trạng thái.
// Token bot Telegram là bí mật: lưu mã hóa bằng khóa quản trị, không bao giờ trả về trình duyệt hay ghi vào nhật ký.
import { decryptJson, encryptJson } from "./crypto.js";

const KEY = "cfg:telegram";
const API = "https://api.telegram.org";

export const validToken = (s) => /^\d{5,15}:[A-Za-z0-9_-]{30,60}$/.test(String(s));
export const validChat = (s) => /^(-?\d{3,20}|@[A-Za-z][A-Za-z0-9_]{4,31})$/.test(String(s));

export async function saveTelegram(kv, adminKey, token, chatId) {
  await kv.put(KEY, await encryptJson(adminKey, { token, chatId }));
}
export const clearTelegram = (kv) => kv.delete(KEY);
export async function loadTelegram(kv, adminKey) {
  const blob = await kv.get(KEY);
  if (!blob || !adminKey) return null;
  const v = await decryptJson(adminKey, blob);
  return v?.token && v?.chatId ? v : null;
}
export const maskChat = (c) => (String(c).startsWith("@") ? String(c) : `…${String(c).slice(-3)}`);

/** Gửi một tin. Không bao giờ ném lỗi; trả { ok, error }. Lời gọi này cũng tính vào giới hạn lời gọi ra ngoài. */
export async function sendTelegram(tg, text, doFetch = (...a) => fetch(...a)) {
  if (!tg) return { ok: false, error: "Chưa cấu hình Telegram" };
  try {
    const res = await doFetch(`${API}/bot${tg.token}/sendMessage`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ chat_id: tg.chatId, text: String(text).slice(0, 3800), disable_web_page_preview: true }),
      signal: AbortSignal.timeout(8000),
    });
    const data = await res.json().catch(() => null);
    if (res.ok && data?.ok) return { ok: true };
    return { ok: false, error: data?.description ? `Telegram báo: ${data.description}` : `Telegram trả HTTP ${res.status}` };
  } catch {
    return { ok: false, error: "Không kết nối được tới Telegram" };
  }
}

const side = (s) => (s === "NB" ? "MUA" : s === "NS" ? "BÁN" : "");
const modeTag = (m) => (m === "real" ? "TIỀN THẬT" : "DEMO");

/** Nội dung tin cho một lần chạy (gộp mọi tài khoản). */
export function describeRun({ mode, results, v, calls, limit, positions = true }) {
  const bad = results.filter((r) => !r.ok);
  const lines = [];
  const head = v.action === "close" ? `đóng vị thế ${v.symbol}` : `${side(v.side)} ${v.volume} ${v.symbol}${v.orderType ? ` (${v.orderType}${v.price ? ` @${v.price}` : ""})` : ""}`;
  lines.push(`${bad.length ? "⚠️ LỖI" : "✅ Đã đặt"} · ${modeTag(mode)} · ${head}`);
  for (const r of results) {
    if (r.ok) {
      const bits = [r.orderId ? `mã lệnh ${r.orderId}` : null, r.closedDeals ? `đã đóng ${r.closedDeals} vị thế` : null, r.cancelledOrders ? `hủy ${r.cancelledOrders} lệnh chờ` : null].filter(Boolean);
      lines.push(`• ${r.account}: thành công${bits.length ? ` (${bits.join(", ")})` : ""}`);
    } else {
      lines.push(`• ${r.account}: ${r.error}`);
      if (r.partial?.closedDeals || r.partial?.cancelledOrders) {
        lines.push(`  ‼️ Đã đóng ${r.partial.closedDeals || 0} vị thế ngược chiều và hủy ${r.partial.cancelledOrders || 0} lệnh chờ nhưng CHƯA đặt được lệnh mới. Hãy vào Entrade kiểm tra ngay.`);
      }
    }
    if (positions && r.positions) lines.push(`  Vị thế: ${r.positions}`);
  }
  if (calls && limit && calls >= limit * 0.8) lines.push(`🔔 Lần chạy này dùng ${calls}/${limit} lời gọi ra ngoài, sát giới hạn gói Cloudflare miễn phí. Giảm số tài khoản trong nhóm hoặc nâng gói.`);
  return lines.join("\n");
}

/** Cài đặt có yêu cầu báo tin này không? mode: "off" | "errors" | "all". */
export const shouldNotify = (tgMode, hasError) => tgMode === "all" || (tgMode !== "off" && hasError);

/** Đăng ký / gỡ webhook để bot Telegram gửi tin khách nhắn về Worker (dùng nhận OTP DNSE). */
export async function setTelegramWebhook(tg, url, secretToken, doFetch = (...a) => fetch(...a)) {
  return telegramCall(tg, "setWebhook", { url, secret_token: secretToken, allowed_updates: ["message"], drop_pending_updates: true }, doFetch);
}
export const deleteTelegramWebhook = (tg, doFetch) => telegramCall(tg, "deleteWebhook", { drop_pending_updates: true }, doFetch);
export const deleteTelegramMessage = (tg, chatId, messageId, doFetch) => telegramCall(tg, "deleteMessage", { chat_id: chatId, message_id: messageId }, doFetch);

async function telegramCall(tg, method, payload, doFetch = (...a) => fetch(...a)) {
  try {
    const res = await doFetch(`${API}/bot${tg.token}/${method}`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload), signal: AbortSignal.timeout(8000) });
    const data = await res.json().catch(() => null);
    return res.ok && data?.ok ? { ok: true } : { ok: false, error: data?.description ? `Telegram báo: ${data.description}` : `Telegram trả HTTP ${res.status}` };
  } catch {
    return { ok: false, error: "Không kết nối được tới Telegram" };
  }
}
