// Bot Phái Sinh nhận webhook (TradingView, AmiBroker...) và đặt lệnh phái sinh trên Entrade.
// Mỗi khách tự triển khai Worker này trong tài khoản Cloudflare của mình; xem HUONG_DAN.md.
//
// Địa chỉ:  POST/GET /trade   (khóa webhook ở nội dung "key", hoặc ?key=, hoặc /trade/<khóa>)
//           GET /health       (không cần khóa, không lộ thông tin nhạy cảm)
// Secret:   WEBHOOK_KEY, ENTRADE_USER, ENTRADE_PASSWORD   (đặt bằng "wrangler secret put")

import { collectFields, parseRequest } from "./params.js";
import { fingerprint, keysMatch, seenRecently } from "./security.js";
import { createBrokerClient } from "./broker.js";
import { brokerOn, brokersOf } from "./accounts.js";
import { executeRequest, summarizePositions } from "./trade.js";
import { ipAllowed } from "./ipcheck.js";
import { countingFetch, recordRun, SUBREQUEST_LIMIT } from "./stats.js";
import { describeRun, loadTelegram, sendTelegram, shouldNotify } from "./notify.js";
import { handleAdmin } from "./admin.js";
import { tradingSession } from "./session.js";
import { qrResponse } from "./qr.js";
import { handleTelegram } from "./telegram_in.js";
import { runPreLogin } from "./prelogin.js";
import { envFor, loadAccounts, resolveTargets } from "./accounts.js";
import { addEvent, effectiveEnv, getSettings, limitsOf, modeOf, vnDay, webhookKeyOf, withAdminSecret } from "./settings.js";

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
    // Báo Telegram (nếu khách đã cài) để biết tín hiệu bị chặn hoặc sai; không để lỗi gửi tin ảnh hưởng phản hồi.
    try {
      if (shouldNotify(settings.tgMode, true)) {
        const tg = await loadTelegram(env.STATE, (await withAdminSecret(env.STATE, env)).ADMIN_KEY);
        if (tg) await sendTelegram(tg, `⚠️ Tín hiệu bị từ chối: ${error}\n${fields.symbol ?? ""} ${fields.side ?? ""} ${fields.volume ?? ""}`.trim(), deps.fetch);
      }
    } catch {
      /* bỏ qua */
    }
  };
  const parsed = parseRequest(fields, { maxVolume: limits.maxVolume });
  if (!parsed.ok) {
    await logRejected(parsed.error);
    return json({ ok: false, error: parsed.error }, 400);
  }

  // Chặn địa chỉ lạ: chỉ làm sau khi khóa đúng, để người dò khóa bậy không làm đầy nhật ký.
  if (settings.ipFilter) {
    const ip = request.headers.get("cf-connecting-ip") ?? "";
    if (!ipAllowed(ip, settings.extraIps)) {
      const error = `Đã chặn: địa chỉ ${ip || "không rõ"} không nằm trong danh sách được phép gọi webhook (TradingView hoặc địa chỉ bạn thêm ở tab Nâng cao).`;
      await logRejected(error);
      return json({ ok: false, blocked: true, error }, 403);
    }
  }

  // Ngày nghỉ do khách tự cài (ví dụ ngày lễ): chặn lệnh đặt mới, lệnh đóng vị thế vẫn chạy.
  if (parsed.value.action === "order" && Array.isArray(settings.blockedDates) && settings.blockedDates.length) {
    const today = vnDay(new Date(deps.now?.() ?? Date.now()).toISOString());
    if (settings.blockedDates.includes(today)) {
      const error = `Đã chặn: hôm nay (${today}) nằm trong danh sách ngày nghỉ bạn đã cài ở tab Nâng cao.`;
      await logRejected(error);
      return json({ ok: false, blocked: true, error }, 422);
    }
  }

  // Tùy chọn của khách: chỉ đặt lệnh trong phiên khớp lệnh liên tục, chặn tín hiệu gửi nhầm vào ATO/ATC/ngoài giờ.
  // Chỉ chặn lệnh đặt mới; lệnh đóng vị thế (close) vẫn chạy vì Entrade tự xử lý.
  if (settings.sessionOnly && parsed.value.action === "order") {
    const ses = (deps.session ?? tradingSession)(deps.now?.() ?? Date.now());
    if (!ses.continuous) {
      const error = `Đã chặn: đang ${ses.name}, bạn đang bật "chỉ đặt lệnh trong phiên khớp lệnh liên tục" (9h00-14h30). Tắt ở tab Nâng cao nếu muốn đặt lệnh ngoài phiên này.`;
      await logRejected(error);
      return json({ ok: false, blocked: true, error }, 422);
    }
  }

  // Tài khoản nhận lệnh: "account" (một tài khoản) hoặc "group" (cả nhóm); không có thì dùng tài khoản chính.
  const adminEnv = await withAdminSecret(env.STATE, env);
  const accounts = await loadAccounts(env.STATE, adminEnv);
  const resolved = resolveTargets(accounts, settings.groups, fields, limits.maxGroup);
  if (!resolved.ok) {
    await logRejected(resolved.error);
    return json({ ok: false, error: resolved.error }, 400);
  }

  // Sàn đã tắt: một tài khoản thì từ chối rõ ràng; nhóm thì bỏ qua thành viên thuộc sàn đã tắt.
  const brokers = brokersOf(settings, accounts);
  const offNames = resolved.targets.filter((t) => !brokerOn(brokers, t)).map((t) => t.name);
  if (offNames.length) {
    if (offNames.length === resolved.targets.length) {
      const msg = `Sàn của tài khoản "${offNames.join(", ")}" đang tắt (bật lại ở tab Tài khoản)`;
      await logRejected(msg);
      return json({ ok: false, error: msg }, 400);
    }
    resolved.targets = resolved.targets.filter((t) => brokerOn(brokers, t));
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

  // Đếm lời gọi ra ngoài của lần chạy này (Entrade + Telegram) để khách thấy còn cách giới hạn bao xa.
  const [cfetch, counter] = countingFetch(deps.fetch);
  let tg = null;
  const wantPositions = () => !!tg && !!settings.tgPositions;

  const runOne = async (account, eff) => {
    let outcome;
    let client;
    try {
      client = deps.clientFor?.(account) ?? deps.client ?? createBrokerClient({ fetch: cfetch, kv: env.STATE, base: eff, account });
      outcome = { ok: true, ...(await executeRequest(client, parsed.value)) };
    } catch (e) {
      // Chỉ ghi thông báo lỗi, không ghi token/mật khẩu.
      outcome = { ok: false, error: String(e?.message ?? e), partial: e?.partial ?? null };
    }
    if (wantPositions() && client) {
      try {
        outcome.positions = summarizePositions(await client.listDeals());
      } catch {
        /* không lấy được vị thế thì bỏ qua dòng này */
      }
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
    if (settings.tgMode !== "off") tg = await loadTelegram(env.STATE, adminEnv.ADMIN_KEY).catch(() => null);
    // Chạy song song: một tài khoản lỗi không chặn các tài khoản khác.
    const results = await Promise.all(targets.map((t) => runOne(t, eff)));
    for (let i = 0; i < targets.length; i++) await logOutcome(targets[i], results[i]);
    // Báo Telegram một tin gộp cho cả lần chạy (một lời gọi, dù nhóm có nhiều tài khoản).
    try {
      const named = results.map((r, i) => ({ ...r, account: targets[i].name }));
      if (tg && shouldNotify(settings.tgMode, named.some((r) => !r.ok))) {
        const text = describeRun({ mode: results.find((r) => r.mode)?.mode ?? modeOf(env, settings), results: named, v: parsed.value, calls: counter.n + 1, limit: SUBREQUEST_LIMIT });
        await sendTelegram(tg, text, cfetch);
      }
      await recordRun(env.STATE, { kind: "webhook", calls: counter.n, accounts: targets.length });
    } catch {
      /* thông báo và thống kê không được làm hỏng việc đặt lệnh */
    }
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
    if (pathname === "/qr-cafe.jpg") return qrResponse();
    if (pathname === "/telegram") return handleTelegram(request, env, ctx);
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
