// Trang quản trị: /admin (giao diện) và /admin/api/* (các thao tác).
// Bảo mật: đăng nhập bằng ADMIN_KEY, phiên ký HMAC trong cookie HttpOnly/SameSite=Strict, giới hạn đoán sai,
// mọi POST phải có header X-Requested-With. Trang KHÔNG BAO GIỜ hiển thị lại mật khẩu Entrade.

import { makeSession, randomKey, verifySession } from "./crypto.js";
import { keysMatch } from "./security.js";
import { createEntradeClient } from "./entrade.js";
import { createDnseClient, DnseError } from "./dnse.js";
import { isDnse } from "./broker.js";
import { executeRequest } from "./trade.js";
import { TRADINGVIEW_IPS, isIp } from "./ipcheck.js";
import { TG_SECRET_KEY } from "./telegram_in.js";
import { deleteTelegramWebhook, setTelegramWebhook, clearTelegram, loadTelegram, maskChat, saveTelegram, sendTelegram, validChat, validToken } from "./notify.js";
import { getRunStats } from "./stats.js";
import { accountMode, brokerOn, brokersOf, envFor, modeEnv, findAccount, loadAccounts, loadMainName, saveMainName, MAIN_NAME, MAX_ACCOUNTS, MAX_NAME, normalizeGroups, publicAccounts, saveExtra } from "./accounts.js";
import { PAGE_HTML } from "./admin_page.js";
import { compareVersions, latestVersion, UPSTREAM_REPO, VERSION } from "./version.js";
import { collectFields, parseRequest } from "./params.js";
import {
  addEvent,
  clearEvents,
  clearSessions,
  clearEntradeCache,
  effectiveEnv,
  ensureWebhookKey,
  getEvents,
  getArchive,
  ARCHIVE_DAYS,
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
        "default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; connect-src 'self'; img-src 'self' data:; form-action 'none'; frame-ancestors 'none'; base-uri 'none'",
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
  const makeClient = ({ eff, account }) =>
    deps.client ?? (isDnse(account) ? createDnseClient({ fetch: deps.fetch, kv, env: eff, account }) : createEntradeClient({ kv, env: eff }));
  const dnseOnly = (target, what) => (isDnse(target.account) ? `${what} chưa hỗ trợ tài khoản DNSE (chỉ có ở Entrade).` : "");
  // Cấu hình Entrade cho tài khoản được chọn trên trang (không chọn = tài khoản chính).
  const accountEff = async (ref) => {
    const base = await effectiveEnv(kv, env, settings);
    if (!ref || String(ref) === "main") return { eff: base, account: null, mode: base.MODE };
    const account = findAccount(await loadAccounts(kv, env), ref);
    if (!account) return { error: "Không có tài khoản này" };
    return { eff: isDnse(account) ? modeEnv(base, account) : envFor(base, account), account };
  };
  // Trạng thái OTP hôm nay của từng tài khoản DNSE (chỉ cho biết có/không và hạn, không lộ token).
  const dnseOtpStates = async () => {
    const out = {};
    const base = await effectiveEnv(kv, env, settings);
    for (const a of (await loadAccounts(kv, env)).filter(isDnse)) {
      out[a.id] = await createDnseClient({ kv, env: modeEnv(base, a), account: a }).tokenStatus();
    }
    return out;
  };
  // Có tài khoản nào đang chạy tiền thật (tài khoản Chính theo công tắc chung, tài khoản khác theo chế độ riêng)?
  const anyReal = async () => (await loadAccounts(kv, env)).some((a) => accountMode({ MODE: modeOf(env, settings) }, a) === "real") || modeOf(env, settings) === "real";
  const realNeedsPassword = async () =>
    (await anyReal()) && !(await checkPw(body.adminPassword)) ? "Có tài khoản đang chạy tiền thật: hãy nhập lại mật khẩu quản trị" : "";

  if (route === "state") {
    const key = await ensureWebhookKey(kv, env, settings);
    const creds = await loadCreds(kv, env);
    return json({
      ok: true,
      mode: modeOf(env, settings),
      anyReal: await anyReal(),
      brokers: brokersOf(settings, await loadAccounts(kv, env)),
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
      preLogin: !!settings.preLogin,
      sessionOnly: !!settings.sessionOnly,
      ipFilter: !!settings.ipFilter,
      extraIps: settings.extraIps ?? [],
      tradingviewIps: TRADINGVIEW_IPS,
      blockedDates: settings.blockedDates ?? [],
      telegram: await (async () => {
        const tg = await loadTelegram(kv, env.ADMIN_KEY);
        return { configured: !!tg, chat: tg ? maskChat(tg.chatId) : null, mode: settings.tgMode ?? "errors", positions: !!settings.tgPositions, receive: !!settings.tgReceive };
      })(),
      runStats: await getRunStats(kv),
      archiveDays: ARCHIVE_DAYS,
      cronLast: await kv.get("cron:last"),
      upstreamRepo: UPSTREAM_REPO,
      minPassword: MIN_PASSWORD,
      eventsMax: MAX_EVENTS,
      accounts: publicAccounts(await loadAccounts(kv, env), mask, modeOf(env, settings)),
      dnseOtp: await dnseOtpStates(),
      groups: settings.groups ?? [],
      maxAccounts: MAX_ACCOUNTS,
      events: await getEvents(kv),
    });
  }

  // Theo dõi tài khoản: tài sản, sổ lệnh, deal (chỉ đọc). Chỉ giữ các trường cần hiển thị.
  if (route === "portfolio") {
    const target = await accountEff(body.account);
    if (target.error) return json({ ok: false, error: target.error }, 400);
    if (dnseOnly(target, "Tab Theo dõi")) return json({ ok: false, error: dnseOnly(target, "Tab Theo dõi") }, 400);
    try {
      const client = makeClient(target);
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
          pick(d, ["id", "createdDate", "symbol", "side", "openQuantity", "closedQuantity", "averageCostPrice", "stockClosePrice", "positionUnrealizedProfit", "netProfit", "state", "status", "breakEvenPrice", "secure", "unrealizedTotalTaxAndFee", "companySecureRate", "closedPositionFeeAmount"])
        ),
      });
    } catch (e) {
      return json({ ok: false, error: errMsg(e) }, 502);
    }
  }

  // Giới hạn an toàn chỉnh trên trang admin (thắng biến môi trường). Ở chế độ tiền thật phải nhập lại mật khẩu quản trị.
  if (route === "limits") {
    const next = {};
    const LABELS = { maxVolume: "Trần khối lượng", dedupeSeconds: "Cửa sổ chống trùng", maxGroup: "Số tài khoản tối đa trong một nhóm" };
    for (const key of ["maxVolume", "dedupeSeconds", "maxGroup"]) {
      if (body[key] === undefined) continue;
      const n = Number(body[key]);
      const [lo, hi] = LIMIT_RANGES[key];
      if (!Number.isInteger(n) || n < lo || n > hi) {
        return json({ ok: false, error: `${LABELS[key]} phải là số nguyên từ ${lo} đến ${hi}` }, 400);
      }
      next[key] = n;
    }
    if (typeof body.sessionOnly === "boolean") next.sessionOnly = body.sessionOnly;
    if (!Object.keys(next).length) return json({ ok: false, error: "Không có giá trị nào để lưu" }, 400);
    if ((await anyReal()) && !(await checkPw(body.password))) {
      return json({ ok: false, error: "Đang ở chế độ tiền thật: hãy nhập lại mật khẩu quản trị để đổi giới hạn" }, 401);
    }
    const saved = await saveSettings(kv, next);
    return json({ ok: true, ...limitsOf(env, saved) });
  }

  // Nến giá để vẽ biểu đồ trong Nhật ký bot. Dữ liệu công khai của DNSE, không cần khóa.
  if (route === "chart") {
    const day = String(body.day ?? "");
    const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(day);
    const symbol = String(body.symbol ?? "");
    const res = String(body.resolution ?? "5");
    if (!m || !/^[A-Za-z0-9]{3,16}$/.test(symbol) || !["1", "5", "15"].includes(res)) return json({ ok: false, error: "Tham số biểu đồ không hợp lệ" }, 400);
    const from = Math.floor(Date.UTC(+m[1], +m[2] - 1, +m[3]) / 1000) - 7 * 3600; // 0h giờ Việt Nam
    const url = "https://api.dnse.com.vn/chart-api/v2/ohlcs/derivative?symbol=" + symbol + "&resolution=" + res + "&from=" + from + "&to=" + (from + 86400);
    try {
      const r = await (deps.fetch ?? fetch)(url);
      if (!r.ok) return json({ ok: false, error: "Chưa tải được giá (HTTP " + r.status + ")" }, 502);
      const d = await r.json();
      if (!Array.isArray(d.t)) return json({ ok: false, error: "Dữ liệu giá không đúng dạng" }, 502);
      return json({ ok: true, t: d.t, o: d.o, h: d.h, l: d.l, c: d.c });
    } catch (e) {
      return json({ ok: false, error: "Chưa tải được giá, thử lại sau" }, 502);
    }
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

  // Xóa dữ liệu Entrade đã nhớ (danh sách hợp đồng, gói vay) khi khách vừa đổi gói vay hoặc muốn lấy mới.
  if (route === "refresh-cache") {
    await clearEntradeCache(kv, (await loadAccounts(kv, env)).map((a) => a.id));
    return json({ ok: true });
  }

  // ── Telegram: báo lỗi và trạng thái ──
  if (route === "telegram-save") {
    const token = String(body.token ?? "").trim();
    const chatId = String(body.chatId ?? "").trim();
    if (!validToken(token)) return json({ ok: false, error: "Token bot Telegram chưa đúng dạng (ví dụ 123456789:AAH...). Lấy từ @BotFather." }, 400);
    if (!validChat(chatId)) return json({ ok: false, error: "Chat ID phải là số (nhóm thì bắt đầu bằng dấu trừ) hoặc @tên-kênh" }, 400);
    // Gửi thử TRƯỚC khi lưu để khách biết ngay có đúng không.
    const sent = await sendTelegram({ token, chatId }, "✅ Bot Phái Sinh đã kết nối Telegram. Từ giờ lệnh lỗi sẽ được báo ở đây.", deps.fetch ?? fetch);
    if (!sent.ok) return json({ ok: false, error: sent.error }, 400);
    await saveTelegram(kv, env.ADMIN_KEY, token, chatId);
    return json({ ok: true, chat: maskChat(chatId) });
  }
  if (route === "telegram-test") {
    const tg = await loadTelegram(kv, env.ADMIN_KEY);
    if (!tg) return json({ ok: false, error: "Chưa cấu hình Telegram" }, 400);
    const sent = await sendTelegram(tg, "🔔 Tin thử từ Bot Phái Sinh.", deps.fetch ?? fetch);
    return json(sent.ok ? { ok: true } : { ok: false, error: sent.error }, sent.ok ? 200 : 400);
  }
  if (route === "telegram-settings") {
    const mode = ["off", "errors", "all"].includes(body.mode) ? body.mode : "errors";
    await saveSettings(kv, { tgMode: mode, tgPositions: body.positions === true });
    return json({ ok: true });
  }
  // Cho khách nhắn OTP DNSE cho bot Telegram: đăng ký webhook với mã bí mật ngẫu nhiên.
  if (route === "telegram-receive") {
    const tg = await loadTelegram(kv, env.ADMIN_KEY);
    if (!tg) return json({ ok: false, error: "Hãy kết nối Telegram trước" }, 400);
    if (body.enabled === true) {
      if (!/^-?\d+$/.test(String(tg.chatId))) return json({ ok: false, error: "Nhận OTP qua Telegram cần Chat ID dạng số (trò chuyện riêng với bot), không dùng @tên-kênh" }, 400);
      const pwErr = await realNeedsPassword();
      if (pwErr) return json({ ok: false, error: pwErr }, 401);
      const secret = randomKey(24);
      const r = await setTelegramWebhook(tg, `${url.origin}/telegram`, secret, deps.fetch ?? fetch);
      if (!r.ok) return json({ ok: false, error: r.error }, 400);
      await kv.put(TG_SECRET_KEY, secret);
      await saveSettings(kv, { tgReceive: true });
    } else {
      await deleteTelegramWebhook(tg, deps.fetch ?? fetch);
      await kv.delete(TG_SECRET_KEY);
      await saveSettings(kv, { tgReceive: false });
    }
    return json({ ok: true, enabled: body.enabled === true });
  }
  if (route === "telegram-clear") {
    if (settings.tgReceive) {
      const tg = await loadTelegram(kv, env.ADMIN_KEY);
      if (tg) await deleteTelegramWebhook(tg, deps.fetch ?? fetch);
      await kv.delete(TG_SECRET_KEY);
      await saveSettings(kv, { tgReceive: false });
    }
    await clearTelegram(kv);
    return json({ ok: true });
  }

  // ── Chặn địa chỉ lạ và ngày nghỉ ──
  if (route === "guards") {
    const extra = [...new Set((Array.isArray(body.extraIps) ? body.extraIps : []).map((s) => String(s).trim()).filter(Boolean))];
    if (extra.length > 50 || extra.some((s) => !isIp(s))) return json({ ok: false, error: "Địa chỉ IP thêm vào chưa đúng dạng (ví dụ 203.0.113.5), tối đa 50 địa chỉ" }, 400);
    const dates = [...new Set((Array.isArray(body.blockedDates) ? body.blockedDates : []).map((s) => String(s).trim()).filter(Boolean))].sort();
    const badDate = (s) => !/^\d{4}-\d{2}-\d{2}$/.test(s) || Number.isNaN(Date.parse(`${s}T00:00:00Z`)) || new Date(`${s}T00:00:00Z`).toISOString().slice(0, 10) !== s;
    if (dates.length > 400 || dates.some(badDate)) return json({ ok: false, error: "Ngày nghỉ phải theo dạng năm-tháng-ngày (ví dụ 2027-02-08), tối đa 400 ngày" }, 400);
    if ((await anyReal()) && !(await checkPw(body.password))) {
      return json({ ok: false, error: "Đang ở chế độ tiền thật: hãy nhập lại mật khẩu quản trị để đổi các chốt chặn này" }, 401);
    }
    await saveSettings(kv, { ipFilter: body.ipFilter === true, extraIps: extra, blockedDates: dates });
    return json({ ok: true });
  }

  // ── Nhật ký lưu trữ theo ngày ──
  if (route === "log-archive") {
    const r = await getArchive(kv, String(body.from ?? ""), String(body.to ?? ""));
    return r.error ? json({ ok: false, error: r.error }, 400) : json({ ok: true, events: r.events });
  }

  if (route === "prelogin") {
    await saveSettings(kv, { preLogin: body.enabled === true });
    return json({ ok: true, preLogin: body.enabled === true });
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
      await makeClient({ eff }).investorId();
    } catch (e) {
      return json({ ok: false, error: errMsg(e) }, 400);
    }
    const nm = String(body.name ?? "").trim();
    if (nm) {
      const bad = await mainNameError(nm);
      if (bad) return json({ ok: false, error: bad }, 400);
    }
    await saveCreds(kv, env.ADMIN_KEY, user, password);
    if (nm) await saveMainName(kv, nm);
    return json({ ok: true, credsUser: mask(user), accounts: publicAccounts(await loadAccounts(kv, env), mask, modeOf(env, settings)) });
  }

  // Đổi tên tài khoản đầu tiên (không cần nhập lại mật khẩu Entrade).
  if (route === "main-rename") {
    const nm = String(body.name ?? "").trim();
    if (!(await loadCreds(kv, env))) return json({ ok: false, error: "Chưa có tài khoản Entrade" }, 400);
    const bad = await mainNameError(nm);
    if (bad) return json({ ok: false, error: bad }, 400);
    await saveMainName(kv, nm);
    return json({ ok: true, accounts: publicAccounts(await loadAccounts(kv, env), mask, modeOf(env, settings)) });
  }

  if (route === "test-login") {
    const target = await accountEff(body.account);
    if (target.error) return json({ ok: false, error: target.error }, 400);
    if (!target.account && !(await loadCreds(kv, env))) return json({ ok: false, error: "Chưa nhập tài khoản Entrade" }, 400);
    await clearSessions(kv, target.account ? [target.account.id] : []);
    try {
      const loans = await makeClient(target).listLoans();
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
    const side = body.side === "sell" ? "NS" : "NB";
    const target = await accountEff(body.account);
    if (target.error) return json({ ok: false, error: target.error }, 400);
    if (accountMode(target.eff, target.account) !== "demo") {
      return json({ ok: false, error: "Lệnh thử chỉ chạy với tài khoản đang ở chế độ demo. Hãy chuyển tài khoản này về demo trước." }, 400);
    }
    if (dnseOnly(target, "Lệnh thử tự động")) return json({ ok: false, error: dnseOnly(target, "Lệnh thử tự động") + " Dùng nút Thử mẫu hoặc gửi từ TradingView (Sandbox)." }, 400);
    try {
      const client = makeClient(target);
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
    const collected = collectFields("https://bot.invalid/", String(body.payload ?? ""));
    if (collected.error) return json({ ok: false, error: collected.error }, 400);
    const parsed = parseRequest(collected.fields, { maxVolume: limitsOf(env, settings).maxVolume });
    if (!parsed.ok) return json({ ok: false, error: parsed.error }, 400);
    const target = await accountEff(body.account);
    if (target.error) return json({ ok: false, error: target.error }, 400);
    if (accountMode(target.eff, target.account) !== "demo") return json({ ok: false, error: "Thử mẫu chỉ chạy với tài khoản đang ở chế độ demo/Sandbox. Hãy chuyển tài khoản này về demo trước." }, 400);
    let outcome;
    try {
      const client = makeClient(target);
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
        account: target.account?.name ?? MAIN_NAME,
        error: outcome.error ?? null,
      });
    } catch {
      /* không để việc ghi lịch sử làm hỏng kết quả */
    }
    return json(outcome, outcome.ok ? 200 : 502);
  }

  // ── Nhiều tài khoản Entrade ──
  // Thêm/sửa tài khoản phụ (tài khoản chính vẫn nhập ở mục "Tài khoản Entrade"). Thử đăng nhập trước khi lưu.
  async function mainNameError(nm) {
    if (!nm || nm.length > MAX_NAME) return `Tên tài khoản phải từ 1 đến ${MAX_NAME} ký tự`;
    const others = (await loadAccounts(kv, env)).filter((a) => !a.main);
    if (others.some((a) => a.name.toLowerCase() === nm.toLowerCase() || a.id.toLowerCase() === nm.toLowerCase()) || nm.toLowerCase() === "main") return `Tên "${nm}" đã có (hoặc trùng tên giữ chỗ)`;
    return null;
  }

  if (route === "account-save") {
    const pwErr = await realNeedsPassword();
    if (pwErr) return json({ ok: false, error: pwErr }, 401);
    const all = await loadAccounts(kv, env);
    const extras = all.filter((a) => !a.main);
    const existing = body.id ? extras.find((a) => a.id === body.id) : null;
    if (body.id && !existing) return json({ ok: false, error: "Không có tài khoản này" }, 404);
    if (!existing && all.length >= MAX_ACCOUNTS) return json({ ok: false, error: `Tối đa ${MAX_ACCOUNTS} tài khoản` }, 400);
    const name = String(body.name ?? "").trim();
    if (!name || name.length > MAX_NAME) return json({ ok: false, error: `Tên tài khoản phải từ 1 đến ${MAX_NAME} ký tự` }, 400);
    if (all.some((a) => a.id !== existing?.id && (a.name.toLowerCase() === name.toLowerCase() || a.id.toLowerCase() === name.toLowerCase()))) {
      return json({ ok: false, error: `Tên "${name}" đã có (hoặc trùng tên giữ chỗ)` }, 400);
    }
    const loanId = String(body.loanId ?? "").trim();
    if (!/^\d{0,12}$/.test(loanId)) return json({ ok: false, error: "Mã gói vay chỉ gồm chữ số (để trống nếu không biết)" }, 400);
    const user = String(body.user ?? "").trim();
    const password = String(body.password ?? "");
    if (!existing && (!user || !password)) return json({ ok: false, error: "Nhập đủ số điện thoại và mật khẩu Entrade" }, 400);
    if (user.length > 100 || password.length > 200) return json({ ok: false, error: "Số điện thoại hoặc mật khẩu quá dài" }, 400);
    const next = { id: existing?.id ?? randomKey(8), name, user: user || existing.user, password: password || existing.password, loanId, mode: existing?.mode ?? "demo" };
    if (!existing || user || password) {
      await clearSessions(kv, [next.id]);
      try {
        await makeClient({ eff: envFor(await effectiveEnv(kv, env, settings), { ...next, main: false }) }).investorId();
      } catch (e) {
        return json({ ok: false, error: errMsg(e) }, 400);
      }
    }
    await saveExtra(kv, env.ADMIN_KEY, [...extras.filter((a) => a.id !== next.id), next].map(({ main, ...a }) => a));
    return json({ ok: true, accounts: publicAccounts(await loadAccounts(kv, env), mask, modeOf(env, settings)) });
  }

  // ── Tài khoản DNSE (OpenAPI): khóa riêng cho Sandbox (thử) và Production (tiền thật) ──
  if (route === "dnse-save") {
    const pwErr = await realNeedsPassword();
    if (pwErr) return json({ ok: false, error: pwErr }, 401);
    const all = await loadAccounts(kv, env);
    const extras = all.filter((a) => !a.main);
    const existing = body.id ? extras.find((a) => a.id === body.id && isDnse(a)) : null;
    if (body.id && !existing) return json({ ok: false, error: "Không có tài khoản DNSE này" }, 404);
    if (!existing && all.length >= MAX_ACCOUNTS) return json({ ok: false, error: `Tối đa ${MAX_ACCOUNTS} tài khoản` }, 400);
    const name = String(body.name ?? "").trim();
    if (!name || name.length > MAX_NAME) return json({ ok: false, error: `Tên tài khoản phải từ 1 đến ${MAX_NAME} ký tự` }, 400);
    if (all.some((a) => a.id !== existing?.id && (a.name.toLowerCase() === name.toLowerCase() || a.id.toLowerCase() === name.toLowerCase()))) {
      return json({ ok: false, error: `Tên "${name}" đã có (hoặc trùng tên giữ chỗ)` }, 400);
    }
    const accountNo = String(body.accountNo ?? "").trim();
    if (!/^\d{0,20}$/.test(accountNo)) return json({ ok: false, error: "Số tiểu khoản DNSE chỉ gồm chữ số (để trống để bot tự tìm)" }, 400);
    const loanPackageId = String(body.loanPackageId ?? "").trim();
    if (!/^\d{0,12}$/.test(loanPackageId)) return json({ ok: false, error: "Mã gói vay chỉ gồm chữ số (để trống để bot tự tìm)" }, 400);
    const keyset = (kind, cur) => {
      const k = String(body[`${kind}Key`] ?? "").trim();
      const sec = String(body[`${kind}Secret`] ?? "").trim();
      if (!k && !sec) return cur ?? null; // để trống = giữ nguyên
      if (!k || !sec) return "ERR";
      if (k.length > 200 || sec.length > 400) return "ERR";
      return { apiKey: k, apiSecret: sec };
    };
    const sandbox = keyset("sandbox", existing?.sandbox);
    const production = keyset("production", existing?.production);
    if (sandbox === "ERR" || production === "ERR") return json({ ok: false, error: "Mỗi môi trường cần nhập đủ cả API Key và API Secret (hoặc để trống cả hai)" }, 400);
    if (!sandbox && !production) return json({ ok: false, error: "Nhập API Key và Secret của ít nhất một môi trường (nên bắt đầu bằng Sandbox)" }, 400);
    const otpType = body.otpType === "smart_otp" ? "smart_otp" : body.otpType === "email_otp" ? "email_otp" : existing?.otpType ?? "email_otp";
    const next = { id: existing?.id ?? randomKey(8), name, broker: "dnse", mode: existing?.mode ?? "demo", otpType, accountNo, loanPackageId, ...(sandbox ? { sandbox } : {}), ...(production ? { production } : {}) };
    await saveExtra(kv, env.ADMIN_KEY, [...extras.filter((a) => a.id !== next.id), next].map(({ main, ...a }) => a));
    return json({ ok: true, accounts: publicAccounts(await loadAccounts(kv, env), mask, modeOf(env, settings)) });
  }

  if (route === "dnse-otp-request" || route === "dnse-otp-submit") {
    const target = await accountEff(body.account);
    if (target.error || !isDnse(target.account)) return json({ ok: false, error: target.error || "Đây không phải tài khoản DNSE" }, 400);
    const client = makeClient(target);
    try {
      const otpType = target.account.otpType === "smart_otp" ? "smart_otp" : "email_otp";
      if (route === "dnse-otp-request") {
        if (otpType === "smart_otp") return json({ ok: false, error: "Tài khoản này dùng Smart OTP: hãy mở ứng dụng DNSE lấy mã rồi nhập vào ô bên dưới (không cần gửi email)" }, 400);
        await client.requestOtp();
        return json({ ok: true, message: "DNSE đã gửi OTP về email đăng ký của bạn. Nhập mã vào ô bên dưới trong vài phút." });
      }
      const r = await client.submitOtp(otpType, body.code);
      return json({ ok: true, exp: r.exp, mode: client.demo ? "demo" : "real" });
    } catch (e) {
      return json({ ok: false, error: errMsg(e) }, e instanceof DnseError && e.status ? 502 : 400);
    }
  }

  // Bật/tắt TIỀN THẬT riêng cho từng tài khoản (Entrade Demo/Real, DNSE Sandbox/Real). Mặc định luôn là demo/Sandbox.
  // Bật/tắt từng sàn (Entrade, DNSE). Tắt không xóa gì: tài khoản và khóa vẫn giữ, bot chỉ ngừng dùng.
  if (route === "brokers-save") {
    const all = await loadAccounts(kv, env);
    const next = { entrade: body.entrade !== false, dnse: body.dnse === true };
    if (!next.entrade && !next.dnse) return json({ ok: false, error: "Hãy bật ít nhất một sàn" }, 400);
    const cur = brokersOf(settings, all);
    const turningOff = (cur.entrade && !next.entrade ? "entrade" : "") || (cur.dnse && !next.dnse ? "dnse" : "");
    if (turningOff) {
      const liveReal = all.filter((a) => (a.broker === "dnse") === (turningOff === "dnse") && accountMode({ MODE: modeOf(env, settings) }, a) === "real");
      if (liveReal.length && !(await checkPw(body.adminPassword))) return json({ ok: false, error: `Tắt sàn đang có tài khoản tiền thật (${liveReal.map((a) => a.name).join(", ")}): nhập lại mật khẩu quản trị để xác nhận`, needPassword: true }, 401);
    }
    await saveSettings(kv, { brokers: next });
    return json({ ok: true, brokers: brokersOf(await getSettings(kv), all) });
  }

  if (route === "account-mode") {
    const extras = (await loadAccounts(kv, env)).filter((a) => !a.main);
    const acc = extras.find((a) => a.id === body.id);
    if (!acc) return json({ ok: false, error: "Không có tài khoản này (tài khoản Chính đổi chế độ ở tab Cài đặt)" }, 404);
    if (body.mode !== "demo" && body.mode !== "real") return json({ ok: false, error: "Chế độ không hợp lệ" }, 400);
    if (!(await checkPw(body.adminPassword))) return json({ ok: false, error: "Sai mật khẩu quản trị" }, 401);
    if (body.mode === "real") {
      if (body.confirm !== "TIEN THAT") return json({ ok: false, error: "Chưa gõ đúng chữ xác nhận TIEN THAT" }, 400);
      if (isDnse(acc) && !(acc.production?.apiKey && acc.production?.apiSecret)) return json({ ok: false, error: "Tài khoản DNSE này chưa có API Key/Secret Production (tiền thật). Hãy nhập ở nút Sửa trước." }, 400);
    }
    await saveExtra(kv, env.ADMIN_KEY, extras.map(({ main, ...a }) => (a.id === acc.id ? { ...a, mode: body.mode } : a)));
    await clearSessions(kv, [acc.id]);
    return json({ ok: true, accounts: publicAccounts(await loadAccounts(kv, env), mask, modeOf(env, settings)) });
  }

  if (route === "account-delete") {
    const pwErr = await realNeedsPassword();
    if (pwErr) return json({ ok: false, error: pwErr }, 401);
    const extras = (await loadAccounts(kv, env)).filter((a) => !a.main);
    if (!extras.some((a) => a.id === body.id)) return json({ ok: false, error: "Không có tài khoản này" }, 404);
    await saveExtra(kv, env.ADMIN_KEY, extras.filter((a) => a.id !== body.id).map(({ main, ...a }) => a));
    const groups = (settings.groups ?? []).map((g) => ({ ...g, members: g.members.filter((m) => m !== body.id) }));
    await saveSettings(kv, { groups });
    await clearSessions(kv, [body.id]);
    await Promise.all(["sandbox", "production"].flatMap((e) => [kv.delete(`dnse:tt:${body.id}:${e}`), kv.delete(`dnse:loans:${body.id}:${e}`)]));
    return json({ ok: true, accounts: publicAccounts(await loadAccounts(kv, env), mask, modeOf(env, settings)), groups });
  }

  // Lưu toàn bộ danh sách nhóm (thêm/sửa/xóa nhóm ở trang rồi gửi lên một lần).
  if (route === "groups-save") {
    const pwErr = await realNeedsPassword();
    if (pwErr) return json({ ok: false, error: pwErr }, 401);
    const norm = normalizeGroups(body.groups, await loadAccounts(kv, env), limitsOf(env, settings).maxGroup, () => randomKey(8));
    if (!norm.ok) return json({ ok: false, error: norm.error }, 400);
    await saveSettings(kv, { groups: norm.groups });
    return json({ ok: true, groups: norm.groups });
  }

  // ── Avatar (bot giao dịch của Entrade) ──
  if (route === "bots" || route === "strategies" || route === "bot-start" || route === "bot-stop" || route === "bot-transfer") {
    const target = await accountEff(body.account);
    if (target.error) return json({ ok: false, error: target.error }, 400);
    if (dnseOnly(target, "Avatar")) return json({ ok: false, error: dnseOnly(target, "Avatar") }, 400);
    const client = makeClient(target);
    const wantEnv = client.demo ? "papertrade" : "production";
    const pick = (o, keys) => Object.fromEntries(keys.map((k) => [k, o?.[k] ?? null]));
    const pickBot = (b) => ({
      ...pick(b, ["id", "env", "status", "strategyName", "strategyId", "strategyVersion", "symbol", "resolution", "botType", "lossLimit", "investorAccountId", "startDate", "endDate"]),
      profit: b?.results?.profit ?? null,
      signals: b?.results?.numberOfSignals ?? null,
    });
    const logAvatar = async (what, ok, error) => {
      try {
        await addEvent(kv, { t: new Date().toISOString(), ok, action: "avatar", side: null, symbol: `Avatar: ${what}`, volume: null, price: null, mode: client.demo ? "demo" : "real", orderId: null, account: target.account?.name ?? MAIN_NAME, error: error || null });
      } catch {
        /* không để việc ghi nhật ký làm hỏng thao tác */
      }
    };
    // Ở tiền thật, mọi thao tác thay đổi (chạy, dừng, chuyển tiền) phải nhập lại mật khẩu quản trị.
    const needPw = async () => (!client.demo && !(await checkPw(body.adminPassword)) ? "Đang ở chế độ tiền thật: hãy nhập lại mật khẩu quản trị" : "");
    const amountOf = (v) => (v === undefined || v === null || v === "" ? 0 : Number(v));
    const validMoney = (n) => Number.isFinite(n) && n >= 0 && n <= 1e11;

    try {
      if (route === "bots") {
        await client.investorId();
        const [bots, master] = await Promise.all([client.listBots(), client.masterAccountId().catch(() => null)]);
        return json({ ok: true, mode: client.demo ? "demo" : "real", masterAccountId: master, bots: bots.map(pickBot) });
      }

      if (route === "strategies") {
        const list = await client.listStrategies();
        return json({
          ok: true,
          strategies: list.map((x) => ({
            ...pick(x, ["id", "name", "version", "botType", "symbol", "resolution", "defaultSize", "stopLossRatio", "takeProfitRatio"]),
            entry: x.description?.entry ?? null,
            exit: x.description?.exit ?? null,
          })),
        });
      }

      if (route === "bot-start") {
        const pwErr = await needPw();
        if (pwErr) return json({ ok: false, error: pwErr }, 401);
        if (!client.demo && body.confirm !== "TIEN THAT") return json({ ok: false, error: "Chưa gõ đúng chữ xác nhận TIEN THAT" }, 400);
        const strategyId = String(body.strategyId ?? "").trim();
        const strategyVersion = Number(body.strategyVersion);
        const lossLimit = amountOf(body.lossLimit);
        const amount = amountOf(body.amount);
        if (!strategyId || strategyId.length > 64) return json({ ok: false, error: "Chưa chọn chiến thuật" }, 400);
        if (!Number.isInteger(strategyVersion) || strategyVersion < 1) return json({ ok: false, error: "Phiên bản chiến thuật không hợp lệ" }, 400);
        if (!validMoney(lossLimit) || !validMoney(amount)) return json({ ok: false, error: "Hạn mức lỗ và số tiền nạp phải là số không âm" }, 400);
        const bot = await client.startBot({ strategyId, strategyVersion, lossLimit: lossLimit || undefined });
        let transferred = 0;
        let transferError = "";
        if (amount > 0) {
          // Tiểu khoản của bot mới tạo chưa có tiền: nạp từ tiểu khoản chính.
          try {
            await client.transfer({ fromAccountId: await client.masterAccountId(), toAccountId: bot.investorAccountId, amount });
            transferred = amount;
          } catch (e) {
            transferError = errMsg(e);
          }
        }
        await logAvatar(`chạy bot ${bot.strategyName ?? strategyId}${transferred ? `, nạp ${transferred}` : ""}`, !transferError, transferError);
        return json({ ok: true, bot: pickBot(bot), transferred, transferError });
      }

      if (route === "bot-stop") {
        const pwErr = await needPw();
        if (pwErr) return json({ ok: false, error: pwErr }, 401);
        const id = String(body.id ?? "").trim();
        if (!id || id.length > 64) return json({ ok: false, error: "Thiếu mã bot" }, 400);
        const bot = await client.getBot(id);
        if (bot.env && bot.env !== wantEnv) return json({ ok: false, error: `Bot này thuộc môi trường ${bot.env === "papertrade" ? "demo" : "tiền thật"}. Hãy đổi chế độ bot cho khớp rồi thử lại.` }, 400);
        // Entrade không tự đóng vị thế khi dừng bot: đóng các deal đang mở của tiểu khoản bot trước.
        const deals = await client.accountDeals(bot.investorAccountId);
        const open = deals.filter((d) => String(d.state ?? "").toUpperCase() === "OPEN");
        for (const d of open) await client.closeDeal(d.id);
        const res = await client.stopBot(id);
        const pending = res.conflict;
        await logAvatar(`dừng bot ${bot.strategyName ?? id}${open.length ? `, đóng ${open.length} vị thế` : ""}${pending ? " (đang chờ dừng)" : ""}`, true, "");
        return json({
          ok: true,
          pending,
          closedDeals: open.length,
          status: res.bot?.status ?? "PENDING_STOP",
          message: pending
            ? "Bot đang ở trạng thái chờ dừng vì còn vị thế chưa đóng xong. Đợi vài giây rồi bấm Dừng lần nữa. Entrade chỉ cho dừng bot từ 8h đến 16h ngày giao dịch."
            : "Đã gửi lệnh dừng. Vài giây sau bot chuyển sang Đã dừng và tiền còn lại tự về tiểu khoản chính.",
        });
      }

      if (route === "bot-transfer") {
        const pwErr = await needPw();
        if (pwErr) return json({ ok: false, error: pwErr }, 401);
        const amount = amountOf(body.amount);
        if (!validMoney(amount) || amount <= 0) return json({ ok: false, error: "Số tiền phải lớn hơn 0" }, 400);
        if (body.direction !== "in" && body.direction !== "out") return json({ ok: false, error: "Hướng chuyển không hợp lệ" }, 400);
        // Chỉ cho chuyển với tiểu khoản của đúng các bot của khách trong môi trường hiện tại.
        const bots = await client.listBots();
        const bot = bots.find((b) => String(b.investorAccountId) === String(body.botAccountId) && (!b.env || b.env === wantEnv));
        if (!bot) return json({ ok: false, error: "Không tìm thấy bot này trong môi trường hiện tại" }, 404);
        const master = await client.masterAccountId();
        const [from, to] = body.direction === "in" ? [master, bot.investorAccountId] : [bot.investorAccountId, master];
        await client.transfer({ fromAccountId: from, toAccountId: to, amount });
        await logAvatar(`${body.direction === "in" ? "nạp" : "rút"} ${amount} ${body.direction === "in" ? "vào" : "từ"} bot ${bot.strategyName ?? bot.id}`, true, "");
        return json({ ok: true });
      }
    } catch (e) {
      if (route !== "bots" && route !== "strategies") await logAvatar(`${route} lỗi`, false, errMsg(e));
      return json({ ok: false, error: errMsg(e) }, 502);
    }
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
