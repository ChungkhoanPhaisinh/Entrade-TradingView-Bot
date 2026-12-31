// Nhận tin khách nhắn cho bot Telegram để đưa OTP DNSE (cách thay cho nhập ở trang quản trị).
//   /otp                  → gửi OTP email về hộp thư DNSE
//   /otp 123456           → đổi mã OTP email lấy trading token
//   /smart 123456         → dùng mã Smart OTP
//   Thêm tên tài khoản phía sau nếu có nhiều tài khoản DNSE:  /otp 123456 DNSE A
// Chỉ nhận từ đúng Chat ID đã cài và đúng mã bí mật của webhook; mã OTP trong tin được xóa sau khi dùng.
import { keysMatch } from "./security.js";
import { loadAccounts, findAccount } from "./accounts.js";
import { createDnseClient } from "./dnse.js";
import { modeEnv } from "./accounts.js";
import { isDnse } from "./broker.js";
import { deleteTelegramMessage, loadTelegram, sendTelegram } from "./notify.js";
import { effectiveEnv, getSettings, withAdminSecret } from "./settings.js";

export const TG_SECRET_KEY = "cfg:tgsecret";

const ok = () => new Response("ok", { status: 200 });

export function parseCommand(text) {
  const m = String(text ?? "").trim().match(/^\/?(otp|smart|smartotp)(?:@\w+)?(?:\s+(\d{4,10}))?(?:\s+(.+))?$/i);
  if (!m) return null;
  return { kind: m[1].toLowerCase() === "otp" ? "email_otp" : "smart_otp", code: m[2] ?? null, name: (m[3] ?? "").trim() || null };
}

export async function handleTelegram(request, env, ctx, deps = {}) {
  const kv = env.STATE;
  const settings = await getSettings(kv);
  if (request.method !== "POST" || !settings.tgReceive) return new Response("not found", { status: 404 });
  const secret = await kv.get(TG_SECRET_KEY);
  const given = request.headers.get("x-telegram-bot-api-secret-token") ?? "";
  if (!secret || !(await keysMatch(given, secret))) return new Response("forbidden", { status: 403 });

  let update;
  try {
    update = await request.json();
  } catch {
    return ok();
  }
  const msg = update?.message;
  if (!msg?.text) return ok();

  const adminEnv = await withAdminSecret(kv, env);
  const tg = await loadTelegram(kv, adminEnv.ADMIN_KEY);
  if (!tg || String(msg.chat?.id) !== String(tg.chatId)) return ok(); // người lạ: im lặng
  const f = deps.fetch;
  const reply = (t) => sendTelegram(tg, t, f);

  const cmd = parseCommand(msg.text);
  if (!cmd) {
    await reply("Lệnh hỗ trợ:\n/otp  (gửi OTP email về hộp thư DNSE)\n/otp 123456  (đổi mã OTP email)\n/smart 123456  (dùng mã Smart OTP)\nCó nhiều tài khoản DNSE thì thêm tên phía sau, ví dụ: /otp 123456 DNSE A");
    return ok();
  }

  const all = (await loadAccounts(kv, adminEnv)).filter(isDnse);
  if (!all.length) {
    await reply("Chưa có tài khoản DNSE nào trong bot.");
    return ok();
  }
  let account;
  if (cmd.name) {
    account = findAccount(all, cmd.name);
    if (!account) {
      await reply(`Không có tài khoản DNSE "${cmd.name}". Các tài khoản: ${all.map((a) => a.name).join(", ")}`);
      return ok();
    }
  } else if (all.length === 1) {
    account = all[0];
  } else {
    await reply(`Có ${all.length} tài khoản DNSE, hãy thêm tên phía sau lệnh. Các tài khoản: ${all.map((a) => a.name).join(", ")}`);
    return ok();
  }

  const base = await effectiveEnv(kv, adminEnv, settings);
  const client = createDnseClient({ fetch: f, kv, env: modeEnv(base, account), account });
  const where = client.demo ? "Sandbox (thử nghiệm)" : "Production (TIỀN THẬT)";
  try {
    if (client.demo) {
      await reply(`"${account.name}" đang ở Sandbox (demo): không cần OTP, bot tự xử lý. OTP chỉ cần khi chuyển sang tiền thật.`);
      return ok();
    }
    const otpType = account.otpType === "smart_otp" ? "smart_otp" : "email_otp";
    if (!cmd.code) {
      if (otpType === "smart_otp") {
        await reply(`"${account.name}" dùng Smart OTP: mở ứng dụng DNSE lấy mã rồi gõ /otp <mã>${all.length > 1 ? " " + account.name : ""}`);
      } else {
        await client.requestOtp();
        await reply(`DNSE đã gửi OTP về email của "${account.name}" (${where}). Trả lời: /otp <mã> ${all.length > 1 ? account.name : ""}`.trim());
      }
      return ok();
    }
    await client.submitOtp(otpType, cmd.code); // loại OTP theo đăng ký của tài khoản, không theo lệnh gõ
    // Xóa tin chứa mã OTP khỏi cuộc trò chuyện (nếu Telegram cho phép).
    await deleteTelegramMessage(tg, msg.chat.id, msg.message_id, f);
    await reply(`✅ Đã nhận OTP và dùng cho tài khoản "${account.name}" (${where}). Bot đặt lệnh được trong khoảng 8 giờ tới.`);
  } catch (e) {
    await reply(`⚠️ ${String(e?.message ?? e)}`);
  }
  return ok();
}
