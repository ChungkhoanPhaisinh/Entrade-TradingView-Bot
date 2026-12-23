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
  if (!(await keysMatch(given, env.WEBHOOK_KEY))) return json({ ok: false, error: "Sai khóa" }, 401);

  const parsed = parseRequest(fields, { maxVolume: Number(env.MAX_VOLUME) || 10 });
  if (!parsed.ok) return json({ ok: false, error: parsed.error }, 400);

  if (await seenRecently(env.STATE, await fingerprint(parsed.value))) {
    return json({ ok: true, duplicate: true, message: "Yêu cầu trùng, đã bỏ qua" });
  }

  const client = deps.client ?? createEntradeClient({ kv: env.STATE, env });
  const run = async () => {
    try {
      const result = await executeRequest(client, parsed.value);
      console.log(JSON.stringify({ ok: true, ...result }));
      return { ok: true, ...result };
    } catch (e) {
      // Chỉ ghi thông báo lỗi, không ghi token/mật khẩu.
      console.log(JSON.stringify({ ok: false, error: String(e?.message ?? e) }));
      return { ok: false, error: String(e?.message ?? e) };
    }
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
    if (pathname === "/health") return json({ ok: true, mode: String(env.MODE ?? "demo") });
    if (pathname === "/trade" || pathname.startsWith("/trade/")) {
      if (request.method !== "POST" && request.method !== "GET") return json({ ok: false, error: "Chỉ nhận POST hoặc GET" }, 405);
      return handleTrade(request, env, ctx);
    }
    return json({ ok: false, error: "Không có địa chỉ này" }, 404);
  },
};
