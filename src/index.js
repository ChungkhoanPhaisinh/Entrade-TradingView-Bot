// Bot Entrade nhận webhook (TradingView, AmiBroker...) và đặt lệnh phái sinh trên Entrade.
// Mỗi khách tự triển khai Worker này trong tài khoản Cloudflare của mình; xem HUONG_DAN.md.
//
// Địa chỉ:  POST/GET /trade   (khóa webhook ở nội dung "key", hoặc ?key=, hoặc /trade/<khóa>)
//           GET /health       (không cần khóa, không lộ thông tin nhạy cảm)
// Secret:   WEBHOOK_KEY, ENTRADE_USER, ENTRADE_PASSWORD   (đặt bằng "wrangler secret put")

import { collectFields, parseRequest } from "./params.js";
import { fingerprint, keysMatch, seenRecently } from "./security.js";
import { createEntradeClient } from "./entrade.js";
import { executeRequest } from "./trade.js";
import { handleAdmin } from "./admin.js";
import { addEvent, effectiveEnv, getSettings, limitsOf, modeOf, webhookKeyOf, withAdminSecret } from "./settings.js";

const json = (data, status = 200) =>
  new Response(JSON.stringify(data), { status, headers: { "Content-Type": "application/json; charset=utf-8" } });

export async function handleTrade(request, env, ctx, deps = {}) {
  const url = new URL(request.url);
  const bodyText = request.method === "POST" ? await request.text() : "";
  const collected = collectFields(request.url, bodyText);
  if (collected.error) return json({ ok: false, error: collected.error }, 400);
  const { fields } = collected;

  // Khóa có thể nằm trong đường dẫn /trade/<khóa> (TradingView không gửi được header tùy ý).
  const pathKey = url.pathname.split("/")[2];
  const given = fields.key ?? pathKey ?? "";
  const settings = await getSettings(env.STATE);
  if (!(await keysMatch(given, webhookKeyOf(env, settings)))) return json({ ok: false, error: "Sai khóa" }, 401);
  if (settings.paused) return json({ ok: false, paused: true, error: "Bot đang tạm dừng (bật lại ở trang quản trị)" }, 423);

  const limits = limitsOf(env, settings);
  const parsed = parseRequest(fields, { maxVolume: limits.maxVolume });
  if (!parsed.ok) {
    // Ghi vào nhật ký để khách thấy lý do (TradingView chỉ hiện "400 Bad Request").
    try {
      await addEvent(env.STATE, { t: new Date().toISOString(), ok: false, action: fields.action ?? "order", side: null, symbol: fields.symbol ?? null, volume: fields.volume ?? null, price: null, mode: null, orderId: null, error: parsed.error });
    } catch {
      /* không để việc ghi nhật ký làm hỏng phản hồi */
    }
    return json({ ok: false, error: parsed.error }, 400);
  }

  // Chỉ chống trùng khi webhook có "id". Không có id thì mỗi lần gửi là một tín hiệu mới: hai lệnh giống hệt
  // nhau (hoặc hai lệnh đóng vị thế liên tiếp) là chuyện bình thường, chặn đi sẽ làm lỡ lệnh thật.
  if (parsed.value.id && (await seenRecently(env.STATE, await fingerprint(parsed.value), limits.dedupeSeconds))) {
    return json({ ok: true, duplicate: true, message: "Yêu cầu trùng, đã bỏ qua" });
  }

  const run = async () => {
    let outcome;
    try {
      const client = deps.client ?? createEntradeClient({ kv: env.STATE, env: await effectiveEnv(env.STATE, await withAdminSecret(env.STATE, env), settings) });
      outcome = { ok: true, ...(await executeRequest(client, parsed.value)) };
    } catch (e) {
      // Chỉ ghi thông báo lỗi, không ghi token/mật khẩu.
      outcome = { ok: false, error: String(e?.message ?? e) };
    }
    console.log(JSON.stringify(outcome));
    try {
      const v = parsed.value;
      await addEvent(env.STATE, {
        t: new Date().toISOString(),
        ok: outcome.ok,
        action: outcome.action ?? v.action,
        side: outcome.side ?? v.side ?? null,
        symbol: outcome.symbol ?? v.symbol,
        volume: outcome.volume ?? v.volume ?? null,
        price: outcome.price ?? v.price ?? null,
        mode: outcome.mode ?? null,
        orderId: outcome.orderId ?? null,
        error: outcome.error ?? null,
      });
    } catch {
      /* không để việc ghi lịch sử làm hỏng lệnh */
    }
    return outcome;
  };

  // TradingView chỉ chờ vài giây nên mặc định trả ngay và để việc đặt lệnh chạy tiếp ở nền.
  // Thêm ?wait=1 khi tự thử bằng curl để thấy kết quả.
  if (fields.wait === "1") {
    const result = await run();
    return json(result, result.ok ? 200 : 502);
  }
  ctx.waitUntil(run());
  return json({ ok: true, accepted: true }, 202);
}

export default {
  async fetch(request, env, ctx) {
    const { pathname } = new URL(request.url);
    if (pathname === "/") return Response.redirect(new URL("/admin", request.url).toString(), 302);
    if (pathname === "/admin" || pathname.startsWith("/admin/")) return handleAdmin(request, env, ctx);
    if (pathname === "/health") return json({ ok: true, mode: modeOf(env, await getSettings(env.STATE)) });
    if (pathname === "/trade" || pathname.startsWith("/trade/")) {
      if (request.method !== "POST" && request.method !== "GET") return json({ ok: false, error: "Chỉ nhận POST hoặc GET" }, 405);
      return handleTrade(request, env, ctx);
    }
    return json({ ok: false, error: "Không có địa chỉ này" }, 404);
  },
};
