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
import { runPreLogin } from "./prelogin.js";
import { envFor, loadAccounts, resolveTargets } from "./accounts.js";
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
  const logRejected = async (error) => {
    // Ghi vào nhật ký để khách thấy lý do (TradingView chỉ hiện "400 Bad Request").
    try {
      await addEvent(env.STATE, { t: new Date().toISOString(), ok: false, action: fields.action ?? "order", side: null, symbol: fields.symbol ?? null, volume: fields.volume ?? null, price: null, mode: null, orderId: null, account: fields.account ?? fields.group ?? null, error });
    } catch {
      /* không để việc ghi nhật ký làm hỏng phản hồi */
    }
  };
  const parsed = parseRequest(fields, { maxVolume: limits.maxVolume });
  if (!parsed.ok) {
    await logRejected(parsed.error);
    return json({ ok: false, error: parsed.error }, 400);
  }

  // Tài khoản nhận lệnh: "account" (một tài khoản) hoặc "group" (cả nhóm); không có thì dùng tài khoản chính.
  const adminEnv = await withAdminSecret(env.STATE, env);
  const accounts = await loadAccounts(env.STATE, adminEnv);
  const resolved = resolveTargets(accounts, settings.groups, fields, limits.maxGroup);
  if (!resolved.ok) {
    await logRejected(resolved.error);
    return json({ ok: false, error: resolved.error }, 400);
  }

  // Chỉ chống trùng khi webhook có "id" (tính riêng từng tài khoản). Không có id thì mỗi lần gửi là một tín hiệu mới:
  // hai lệnh giống hệt nhau (hoặc hai lệnh đóng vị thế liên tiếp) là chuyện bình thường, chặn đi sẽ làm lỡ lệnh thật.
  let targets = resolved.targets;
  if (parsed.value.id) {
    const fresh = [];
    for (const t of targets) {
      if (!(await seenRecently(env.STATE, await fingerprint({ ...parsed.value, account: t.id }), limits.dedupeSeconds))) fresh.push(t);
    }
    targets = fresh;
    if (!targets.length) return json({ ok: true, duplicate: true, message: "Yêu cầu trùng, đã bỏ qua" });
  }

  const runOne = async (account, eff) => {
    let outcome;
    try {
      const client = deps.clientFor?.(account) ?? deps.client ?? createEntradeClient({ kv: env.STATE, env: envFor(eff, account) });
      outcome = { ok: true, ...(await executeRequest(client, parsed.value)) };
    } catch (e) {
      // Chỉ ghi thông báo lỗi, không ghi token/mật khẩu.
      outcome = { ok: false, error: String(e?.message ?? e) };
    }
    console.log(JSON.stringify({ account: account.name, ...outcome }));
    return outcome;
  };

  // Ghi nhật ký tuần tự (KV đọc-rồi-ghi, ghi song song sẽ làm mất mục).
  const logOutcome = async (account, outcome) => {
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
        orderType: outcome.orderType ?? v.orderType ?? null,
        closedDeals: outcome.closedDeals ?? null,
        cancelledOrders: outcome.cancelledOrders ?? null,
        closeOpposite: v.closeOpposite ? true : null,
        alertId: v.id ?? null,
        account: account.name,
        error: outcome.error ?? null,
      });
    } catch {
      /* không để việc ghi lịch sử làm hỏng lệnh */
    }
  };

  const run = async () => {
    const eff = await effectiveEnv(env.STATE, adminEnv, settings);
    // Chạy song song: một tài khoản lỗi không chặn các tài khoản khác.
    const results = await Promise.all(targets.map((t) => runOne(t, eff)));
    for (let i = 0; i < targets.length; i++) await logOutcome(targets[i], results[i]);
    if (results.length === 1) return results[0];
    return { ok: results.every((r) => r.ok), results: results.map((r, i) => ({ account: targets[i].name, ...r })) };
  };

  // TradingView chỉ chờ vài giây nên mặc định trả ngay và để việc đặt lệnh chạy tiếp ở nền.
  // Thêm ?wait=1 khi tự thử bằng curl để thấy kết quả.
  if (fields.wait === "1") {
    const result = await run();
    return json(result, result.ok ? 200 : 502);
  }
  ctx.waitUntil(run());
  return json({ ok: true, accepted: true, accounts: targets.length }, 202);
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
  // Cron Trigger (wrangler.toml): 8h30 sáng giờ Việt Nam các ngày trong tuần. Chỉ làm gì khi khách bật "đăng nhập sẵn".
  async scheduled(_event, env, ctx) {
    ctx.waitUntil(runPreLogin(env).catch(() => {}));
  },
};
