// Trang quản trị: /admin (giao diện) và /admin/api/* (các thao tác).
// Bảo mật: đăng nhập bằng ADMIN_KEY, phiên ký HMAC trong cookie HttpOnly/SameSite=Strict, giới hạn đoán sai,
// mọi POST phải có header X-Requested-With. Trang KHÔNG BAO GIỜ hiển thị lại mật khẩu Entrade.

import { makeSession, randomKey, verifySession } from "./crypto.js";
import { keysMatch } from "./security.js";
import { createEntradeClient } from "./entrade.js";
import { executeRequest } from "./trade.js";
import { PAGE_HTML } from "./admin_page.js";
import { compareVersions, latestVersion, UPSTREAM_REPO, VERSION } from "./version.js";
import { collectFields, parseRequest } from "./params.js";
import {
  addEvent,
  clearEvents,
  clearSessions,
  effectiveEnv,
  ensureWebhookKey,
  getEvents,
  getSettings,
  limitsOf,
  LIMIT_RANGES,
  MAX_EVENTS,
  loadCreds,
  modeOf,
  saveCreds,
  saveSettings,
  webhookKeyOf,
  MIN_PASSWORD,
  getAuth,
  legacyKeyOf,
  setupAuth,
  changePassword,
  checkAuthPassword,
} from "./settings.js";

const COOKIE = "bot_session";
const MAX_TRIES = 5;
const SECURITY_HEADERS = {
  "Cache-Control": "no-store",
  "X-Content-Type-Options": "nosniff",
  "X-Frame-Options": "DENY",
  "Referrer-Policy": "no-referrer",
};

const json = (data, status = 200, extra = {}) =>
  new Response(JSON.stringify(data), {
    status,
    headers: { "Content-Type": "application/json; charset=utf-8", ...SECURITY_HEADERS, ...extra },
  });

const html = (body, status = 200) =>
  new Response(body, {
    status,
    headers: {
      "Content-Type": "text/html; charset=utf-8",
      "Content-Security-Policy":
        "default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; connect-src 'self'; img-src data:; form-action 'none'; frame-ancestors 'none'; base-uri 'none'",
      ...SECURITY_HEADERS,
    },
  });

const getCookie = (request, name) => {
  const raw = request.headers.get("cookie") ?? "";
  for (const part of raw.split(";")) {
    const [k, ...v] = part.trim().split("=");
    if (k === name) return v.join("=");
  }
  return "";
};

const mask = (user) => {
  const s = String(user ?? "");
  return s.length <= 4 ? "****" : `${s.slice(0, 3)}${"*".repeat(Math.max(2, s.length - 5))}${s.slice(-2)}`;
};

const errMsg = (e) => String(e?.message ?? e);

export async function handleAdmin(request, env, ctx, deps = {}) {
  const url = new URL(request.url);
  const path = url.pathname.replace(/\/+$/, "") || "/";
  const kv = env.STATE;

  // Mật khẩu quản trị: secret ADMIN_KEY (cách cũ) hoặc mật khẩu khách tự đặt trên trang ở lần vào đầu tiên.
  const legacy = legacyKeyOf(env);
  const auth = legacy ? null : await getAuth(kv);
  const secret = legacy || auth?.secret || "";
  const needSetup = !secret;
  const checkPw = async (pw) => (legacy ? keysMatch(pw ?? "", legacy) : checkAuthPassword(auth, pw ?? ""));
  env = { ...env, ADMIN_KEY: secret };

  if (request.method === "GET" && path === "/admin") return html(PAGE_HTML);
  if (!path.startsWith("/admin/api/")) return json({ ok: false, error: "Không có địa chỉ này" }, 404);
  const route = path.slice("/admin/api/".length);

  if (request.method === "POST" && request.headers.get("x-requested-with") !== "admin") {
    return json({ ok: false, error: "Yêu cầu không hợp lệ" }, 403);
  }
  if (!(request.method === "POST" || (request.method === "GET" && (route === "state" || route === "status")))) {
    return json({ ok: false, error: "Sai phương thức" }, 405);
  }

  let body = {};
  if (request.method === "POST") {
    try {
      body = JSON.parse((await request.text()) || "{}") ?? {};
    } catch {
      return json({ ok: false, error: "Nội dung không phải JSON" }, 400);
    }
  }

  // Trạng thái công khai: chỉ cho biết đã đặt mật khẩu chưa (không lộ gì khác).
  if (route === "status") return json({ ok: true, setupNeeded: needSetup, minPassword: MIN_PASSWORD });

  // Đặt mật khẩu lần đầu: chỉ chạy được khi chưa có mật khẩu nào; đặt xong là khóa lại.
  if (route === "setup") {
    if (!needSetup) return json({ ok: false, error: "Đã có mật khẩu quản trị rồi. Hãy đăng nhập." }, 409);
    const pw = String(body.password ?? "");
    if (pw.length < MIN_PASSWORD) return json({ ok: false, error: `Mật khẩu phải có ít nhất ${MIN_PASSWORD} ký tự` }, 400);
    if (pw !== String(body.confirm ?? "")) return json({ ok: false, error: "Hai lần nhập mật khẩu chưa giống nhau" }, 400);
    const newSecret = await setupAuth(kv, pw);
    return json({ ok: true }, 200, {
      "Set-Cookie": `${COOKIE}=${await makeSession(newSecret)}; Path=/admin; HttpOnly; Secure; SameSite=Strict; Max-Age=43200`,
    });
  }

  if (needSetup) return json({ ok: false, setupNeeded: true, error: "Chưa đặt mật khẩu quản trị" }, 401);

  // ── đăng nhập ──
  if (route === "login") {
    const ip = request.headers.get("cf-connecting-ip") ?? "unknown";
    const rlKey = `rl:${ip}`;
    const tries = Number(await kv.get(rlKey)) || 0;
    if (tries >= MAX_TRIES) return json({ ok: false, error: "Sai quá nhiều lần, thử lại sau 15 phút" }, 429);
    if (!(await checkPw(body.password))) {
      await kv.put(rlKey, String(tries + 1), { expirationTtl: 900 });
      return json({ ok: false, error: "Sai mật khẩu" }, 401);
    }
    if (tries) await kv.delete(rlKey);
    const token = await makeSession(env.ADMIN_KEY);
    return json({ ok: true }, 200, {
      "Set-Cookie": `${COOKIE}=${token}; Path=/admin; HttpOnly; Secure; SameSite=Strict; Max-Age=43200`,
    });
  }

  if (!(await verifySession(env.ADMIN_KEY, getCookie(request, COOKIE)))) {
    return json({ ok: false, error: "Chưa đăng nhập" }, 401);
  }

  if (route === "logout") {
    return json({ ok: true }, 200, { "Set-Cookie": `${COOKIE}=; Path=/admin; HttpOnly; Secure; SameSite=Strict; Max-Age=0` });
  }

  const settings = await getSettings(kv);
  const makeClient = (eff) => deps.client ?? createEntradeClient({ kv, env: eff });

  if (route === "state") {
    const key = await ensureWebhookKey(kv, env, settings);
    const creds = await loadCreds(kv, env);
    return json({
      ok: true,
      mode: modeOf(env, settings),
      paused: !!settings.paused,
      hasCreds: !!creds,
      credsUser: creds ? mask(creds.user) : null,
      credsSource: creds?.source ?? null,
      origin: url.origin,
      webhookKey: key,
      keyFromSecret: !!env.WEBHOOK_KEY,
      ...limitsOf(env, settings),
      limitRanges: LIMIT_RANGES,
      canChangePassword: !legacy,
      version: VERSION,
      checkUpdates: settings.checkUpdates !== false,
      upstreamRepo: UPSTREAM_REPO,
      minPassword: MIN_PASSWORD,
      eventsMax: MAX_EVENTS,
      events: await getEvents(kv),
    });
  }

  // Theo dõi tài khoản: tài sản, sổ lệnh, deal (chỉ đọc). Chỉ giữ các trường cần hiển thị.
  if (route === "portfolio") {
    try {
      const client = makeClient(await effectiveEnv(kv, env, settings));
      await client.investorId(); // đăng nhập một lần trước, các lệnh gọi sau dùng chung phiên
      const [bal, orders, deals] = await Promise.all([client.accountBalance(), client.recentOrders(30), client.recentDeals(30)]);
      const pick = (o, keys) => Object.fromEntries(keys.map((k) => [k, o?.[k] ?? null]));
      return json({
        ok: true,
        mode: client.demo ? "demo" : "real",
        balance: pick(bal, ["nav", "availableCash", "totalSecure", "receivable", "maxWithdraw", "totalDerivativeDealSecure", "dealCount", "totalOpenQuantity"]),
        orders: orders.map((o) =>
          pick(o, ["id", "createdDate", "symbol", "side", "orderType", "price", "quantity", "fillQuantity", "averagePrice", "orderStatus", "error"])
        ),
        deals: deals.map((d) =>
          pick(d, ["id", "createdDate", "symbol", "side", "openQuantity", "closedQuantity", "averageCostPrice", "stockClosePrice", "positionUnrealizedProfit", "netProfit", "state", "status"])
        ),
      });
    } catch (e) {
      return json({ ok: false, error: errMsg(e) }, 502);
    }
  }

  // Giới hạn an toàn chỉnh trên trang admin (thắng biến môi trường). Ở chế độ tiền thật phải nhập lại mật khẩu quản trị.
  if (route === "limits") {
    const next = {};
    for (const key of ["maxVolume", "dedupeSeconds"]) {
      if (body[key] === undefined) continue;
      const n = Number(body[key]);
      const [lo, hi] = LIMIT_RANGES[key];
      if (!Number.isInteger(n) || n < lo || n > hi) {
        return json({ ok: false, error: `${key === "maxVolume" ? "Trần khối lượng" : "Cửa sổ chống trùng"} phải là số nguyên từ ${lo} đến ${hi}` }, 400);
      }
      next[key] = n;
    }
    if (!Object.keys(next).length) return json({ ok: false, error: "Không có giá trị nào để lưu" }, 400);
    if (modeOf(env, settings) === "real" && !(await checkPw(body.password))) {
      return json({ ok: false, error: "Đang ở chế độ tiền thật: hãy nhập lại mật khẩu quản trị để đổi giới hạn" }, 401);
    }
    const saved = await saveSettings(kv, next);
    return json({ ok: true, ...limitsOf(env, saved) });
  }

  // Xóa nhật ký bot (tất cả, hoặc chỉ mục cũ hơn N ngày). Không động tới lệnh đã đặt trên Entrade.
  if (route === "events-clear") {
    const days = body.olderThanDays === undefined || body.olderThanDays === null ? 0 : Number(body.olderThanDays);
    if (!Number.isInteger(days) || days < 0 || days > 3650) return json({ ok: false, error: "Số ngày không hợp lệ" }, 400);
    const removed = await clearEvents(kv, days);
    return json({ ok: true, removed, events: await getEvents(kv) });
  }

  // Đổi mật khẩu (chỉ khi mật khẩu đặt trên trang; nếu dùng secret ADMIN_KEY thì đổi trong Cloudflare).
  if (route === "change-password") {
    if (legacy) return json({ ok: false, error: "Mật khẩu đang được đặt bằng secret ADMIN_KEY trong Cloudflare, hãy đổi ở đó." }, 400);
    if (!(await checkPw(body.current))) return json({ ok: false, error: "Mật khẩu hiện tại chưa đúng" }, 401);
    const pw = String(body.password ?? "");
    if (pw.length < MIN_PASSWORD) return json({ ok: false, error: `Mật khẩu mới phải có ít nhất ${MIN_PASSWORD} ký tự` }, 400);
    if (pw !== String(body.confirm ?? "")) return json({ ok: false, error: "Hai lần nhập mật khẩu mới chưa giống nhau" }, 400);
    await changePassword(kv, auth, pw);
    return json({ ok: true });
  }

  // Kiểm tra có bản mới không (chỉ đọc số phiên bản công khai ở repo gốc; khách có thể tắt).
  if (route === "version") {
    const latest = settings.checkUpdates === false ? null : await latestVersion(kv, deps.fetch ?? fetch);
    return json({ ok: true, current: VERSION, latest, newer: !!latest && compareVersions(latest, VERSION) > 0 });
  }
  if (route === "update-check") {
    await saveSettings(kv, { checkUpdates: body.enabled !== false });
    return json({ ok: true, checkUpdates: body.enabled !== false });
  }

  if (route === "pause") {
    const next = await saveSettings(kv, { paused: !!body.paused });
    return json({ ok: true, paused: next.paused });
  }

  if (route === "creds") {
    const user = String(body.user ?? "").trim();
    const password = String(body.password ?? "");
    if (!user || !password || user.length > 100 || password.length > 200) {
      return json({ ok: false, error: "Nhập đủ số điện thoại và mật khẩu Entrade" }, 400);
    }
    // Thử đăng nhập bằng tài khoản mới TRƯỚC khi lưu, để khách biết ngay có đúng không.
    await clearSessions(kv);
    const eff = { ...(await effectiveEnv(kv, env, settings)), ENTRADE_USER: user, ENTRADE_PASSWORD: password };
    try {
      await makeClient(eff).investorId();
    } catch (e) {
      return json({ ok: false, error: errMsg(e) }, 400);
    }
    await saveCreds(kv, env.ADMIN_KEY, user, password);
    return json({ ok: true, credsUser: mask(user) });
  }

  if (route === "test-login") {
    const creds = await loadCreds(kv, env);
    if (!creds) return json({ ok: false, error: "Chưa nhập tài khoản Entrade" }, 400);
    await clearSessions(kv);
    try {
      const loans = await makeClient(await effectiveEnv(kv, env, settings)).listLoans();
      return json({ ok: true, mode: modeOf(env, settings), loans: loans.map((l) => String(l.name ?? l.id)) });
    } catch (e) {
      return json({ ok: false, error: errMsg(e) }, 502);
    }
  }

  if (route === "mode") {
    if (body.mode === "demo") {
      await saveSettings(kv, { mode: "demo" });
      return json({ ok: true, mode: "demo" });
    }
    if (body.mode !== "real") return json({ ok: false, error: "Chế độ không hợp lệ" }, 400);
    if (body.confirm !== "TIEN THAT") return json({ ok: false, error: "Chưa gõ đúng chữ xác nhận TIEN THAT" }, 400);
    if (!(await checkPw(body.password))) return json({ ok: false, error: "Sai mật khẩu quản trị" }, 401);
    await saveSettings(kv, { mode: "real" });
    return json({ ok: true, mode: "real" });
  }

  if (route === "test-order") {
    if (modeOf(env, settings) !== "demo") {
      return json({ ok: false, error: "Lệnh thử chỉ chạy ở chế độ demo. Hãy chuyển về demo trước." }, 400);
    }
    const side = body.side === "sell" ? "NS" : "NB";
    try {
      const client = makeClient(await effectiveEnv(kv, env, settings));
      if (!client.demo) return json({ ok: false, error: "Lệnh thử chỉ chạy ở chế độ demo" }, 400);
      const sym = await client.resolveSymbol(String(body.symbol || "VN30F1M"), { fresh: true });
      if (!sym.marketPrice) return json({ ok: false, error: "Chưa lấy được giá thị trường để đặt lệnh thử" }, 502);
      // Đặt xa giá thị trường để lệnh nằm chờ rồi hủy ngay, không để lại lệnh hay vị thế trong tài khoản demo.
      const price = Math.round(sym.marketPrice * (side === "NB" ? 0.95 : 1.05) * 10) / 10;
      const placed = await executeRequest(client, {
        action: "order",
        symbol: sym.type || sym.symbol,
        side,
        orderType: "LO",
        price,
        volume: 1,
        closeOpposite: false,
      });
      let cancelled = false;
      let cancelError = "";
      if (placed.orderId) {
        try {
          await client.cancelOrder(placed.orderId);
          cancelled = true;
        } catch (e) {
          // Lệnh đã đặt thành công nhưng chưa hủy được (ví dụ đang phiên ATO/ATC không cho hủy):
          // báo rõ để khách tự hủy sau, không báo như thể cả lệnh thất bại.
          cancelError = errMsg(e);
        }
      }
      return json({ ok: true, mode: "demo", symbol: placed.symbol, side, price, orderId: placed.orderId, cancelled, cancelError });
    } catch (e) {
      return json({ ok: false, error: errMsg(e) }, 502);
    }
  }

  // Thử gọi đúng nội dung một mẫu webhook (như TradingView sẽ gửi) nhưng chỉ ở demo.
  // Khác "test-order": lệnh được đặt THẬT trên tài khoản demo (có thể khớp và tạo vị thế demo).
  if (route === "test-payload") {
    if (modeOf(env, settings) !== "demo") {
      return json({ ok: false, error: "Thử mẫu chỉ chạy ở chế độ demo. Hãy chuyển về demo trước." }, 400);
    }
    const collected = collectFields("https://bot.invalid/", String(body.payload ?? ""));
    if (collected.error) return json({ ok: false, error: collected.error }, 400);
    const parsed = parseRequest(collected.fields, { maxVolume: limitsOf(env, settings).maxVolume });
    if (!parsed.ok) return json({ ok: false, error: parsed.error }, 400);
    let outcome;
    try {
      const client = makeClient(await effectiveEnv(kv, env, settings));
      if (!client.demo) return json({ ok: false, error: "Thử mẫu chỉ chạy ở chế độ demo" }, 400);
      outcome = { ok: true, ...(await executeRequest(client, parsed.value)) };
    } catch (e) {
      outcome = { ok: false, error: errMsg(e) };
    }
    try {
      const v = parsed.value;
      await addEvent(kv, {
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
      /* không để việc ghi lịch sử làm hỏng kết quả */
    }
    return json(outcome, outcome.ok ? 200 : 502);
  }

  if (route === "regen-key") {
    if (env.WEBHOOK_KEY) return json({ ok: false, error: "Khóa webhook đang đặt bằng secret WEBHOOK_KEY của Cloudflare, hãy đổi ở đó" }, 400);
    const key = randomKey(32);
    await saveSettings(kv, { webhookKey: key });
    return json({ ok: true, webhookKey: key });
  }

  return json({ ok: false, error: "Không có thao tác này" }, 404);
}

export { webhookKeyOf };
