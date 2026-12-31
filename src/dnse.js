// Máy khách DNSE OpenAPI (https://openapi.dnse.com.vn; thử nghiệm: https://sb-openapi.dnse.com.vn).
// Cùng "hình dạng" với máy khách Entrade (resolveSymbol, listDeals, closeDeal, listOrders, cancelOrder,
// loanFor, investorId, placeOrder) nên trade.js dùng chung. Không bao giờ ghi khóa, secret, OTP hay token vào log.
//
// An toàn: chế độ demo LUÔN dùng Sandbox với bộ khóa Sandbox; chỉ chế độ tiền thật mới dùng khóa Production.
// Thiếu khóa của chế độ đang chọn thì báo lỗi, không bao giờ rơi sang môi trường kia.

export const DNSE_PROD_URL = "https://openapi.dnse.com.vn";
export const DNSE_SANDBOX_URL = "https://sb-openapi.dnse.com.vn";
const MAPPING_URL = "https://api.dnse.com.vn/chart-api/symbols?type=derivativeMapping";
const TIMEOUT_MS = 15000;
const TOKEN_TTL = 7 * 3600 + 45 * 60; // token DNSE sống 8 giờ; bỏ bớt 15 phút cho chắc
const DERIVATIVES_TTL = 12 * 3600;
const LOANS_TTL = 24 * 3600;

export class DnseError extends Error {
  constructor(message, status, code) {
    super(message);
    this.name = "DnseError";
    this.status = status;
    this.code = code;
  }
}
export const NEED_OTP = "NEED_OTP";
/** OTP mặc định của Sandbox (theo ví dụ trong bộ OpenAPI SDK; chưa kiểm chứng với Sandbox thật). */
const SANDBOX_OTP = "666666";

const DAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const p2 = (n) => String(n).padStart(2, "0");
export const dateHeader = (d) =>
  `${DAYS[d.getUTCDay()]}, ${p2(d.getUTCDate())} ${MONTHS[d.getUTCMonth()]} ${d.getUTCFullYear()} ${p2(d.getUTCHours())}:${p2(d.getUTCMinutes())}:${p2(d.getUTCSeconds())} +0000`;

const b64 = (buf) => btoa(String.fromCharCode(...new Uint8Array(buf)));

/** Chữ ký HMAC-SHA256 theo tài liệu DNSE: "(request-target): <method> <path>\ndate: <Date>\nnonce: <nonce>". */
export async function sign(secret, method, path, date, nonce) {
  const key = await crypto.subtle.importKey("raw", new TextEncoder().encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  let s = `(request-target): ${method.toLowerCase()} ${path}\ndate: ${date}`;
  if (nonce) s += `\nnonce: ${nonce}`;
  return encodeURIComponent(b64(await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(s))));
}

const normSide = (s) => {
  const v = String(s ?? "").toUpperCase();
  return v === "BUY" ? "NB" : v === "SELL" ? "NS" : v;
};
const listOf = (body, ...keys) => {
  if (Array.isArray(body)) return body;
  for (const k of [...keys, "data", "content", "items"]) if (Array.isArray(body?.[k])) return body[k];
  return [];
};

/**
 * account: { id, name, accountNo, loanPackageId, sandbox: {apiKey, apiSecret}, production: {apiKey, apiSecret} }
 * env.MODE: "real" = Production, mọi giá trị khác = Sandbox.
 */
export function createDnseClient({ fetch: doFetch = (...a) => fetch(...a), kv, env = {}, account, now = () => Date.now() }) {
  const demo = String(env.MODE ?? "demo").toLowerCase() !== "real";
  const envName = demo ? "sandbox" : "production";
  const keys = account?.[envName] ?? {};
  const baseUrl = demo ? DNSE_SANDBOX_URL : DNSE_PROD_URL;
  const scope = `${account?.id ?? "x"}:${envName}`;
  const ttKey = `dnse:tt:${scope}`;
  const loansKey = `dnse:loans:${scope}`;

  const need = () => {
    if (!keys.apiKey || !keys.apiSecret) {
      throw new DnseError(`Chưa nhập API Key/Secret DNSE cho môi trường ${demo ? "Sandbox (thử nghiệm)" : "Production (tiền thật)"} của tài khoản này`, 0);
    }
  };

  async function call(method, path, { query, body, headers } = {}) {
    need();
    const date = dateHeader(new Date(now()));
    const nonce = crypto.randomUUID().replace(/-/g, "");
    const signature = await sign(keys.apiSecret, method, path, date, nonce);
    const url = new URL(baseUrl + path);
    for (const [k, v] of Object.entries(query ?? {})) if (v !== undefined && v !== null) url.searchParams.set(k, String(v));
    const h = {
      Date: date,
      "X-Signature": `Signature keyId="${keys.apiKey}",algorithm="hmac-sha256",headers="(request-target) date",signature="${signature}",nonce="${nonce}"`,
      "x-api-key": keys.apiKey,
      Accept: "application/json",
      "User-Agent": "EntradeBot/1.0",
      ...headers,
    };
    if (body !== undefined) h["Content-Type"] = "application/json";
    let res;
    try {
      res = await doFetch(url.toString(), { method, headers: h, body: body === undefined ? undefined : JSON.stringify(body), signal: AbortSignal.timeout(TIMEOUT_MS) });
    } catch {
      throw new DnseError("Không kết nối được tới DNSE (hết thời gian chờ hoặc mất mạng)", 0);
    }
    const text = await res.text?.().catch(() => "") ?? "";
    let data = null;
    try {
      data = text ? JSON.parse(text) : null;
    } catch {
      data = { message: text.slice(0, 200) };
    }
    return { status: res.status, ok: res.status >= 200 && res.status < 300, data };
  }

  const fail = (what, r) =>
    new DnseError(`${what} lỗi (HTTP ${r.status})${r.data?.message ? `: ${r.data.message}` : r.data?.code ? `: ${r.data.code}` : ""}`, r.status, r.data?.code);

  // ── Trading token (OTP) ──
  const readToken = async () => {
    const t = await kv.get(ttKey, "json");
    return t?.token && t.exp > now() ? t : null;
  };
  async function exchange(otpType, passcode) {
    const r = await call("POST", "/registration/trading-token", { body: { otpType, passcode } });
    const token = r.data?.tradingToken;
    if (!r.ok || !token) throw fail("Đổi OTP lấy trading token", r);
    const exp = now() + TOKEN_TTL * 1000;
    await kv.put(ttKey, JSON.stringify({ token, exp }), { expirationTtl: TOKEN_TTL });
    return { exp };
  }
  async function tradingToken() {
    const t = await readToken();
    // Sandbox có OTP mặc định nên khách không phải nhập: bot tự đổi mã mặc định lấy token (chưa kiểm chứng với Sandbox thật).
    if (!t && demo) {
      await exchange(account.otpType === "smart_otp" ? "smart_otp" : "email_otp", SANDBOX_OTP);
      return (await readToken()).token;
    }
    if (!t) throw new DnseError("Chưa có OTP DNSE hôm nay. Nhập OTP ở trang quản trị (tab Tài khoản) hoặc gửi qua Telegram rồi gửi lại tín hiệu.", 0, NEED_OTP);
    return t.token;
  }

  async function accountNo() {
    if (account?.accountNo) return String(account.accountNo);
    const r = await call("GET", "/accounts");
    if (!r.ok) throw fail("Lấy danh sách tiểu khoản", r);
    const a = listOf(r.data, "accounts")[0];
    const no = a?.accountNo ?? a?.id ?? a?.name;
    if (!no) throw new DnseError("Không tự tìm được số tiểu khoản DNSE. Hãy nhập số tiểu khoản ở trang quản trị.", 0);
    return String(no);
  }

  async function derivatives({ fresh = false } = {}) {
    if (!fresh) {
      const c = await kv.get("dnse:derivs", "json");
      if (c?.length) return c;
    }
    let res;
    try {
      res = await doFetch(MAPPING_URL, { headers: { Accept: "application/json", "User-Agent": "EntradeBot/1.0" }, signal: AbortSignal.timeout(TIMEOUT_MS) });
    } catch {
      throw new DnseError("Không lấy được danh sách mã hợp đồng phái sinh", 0);
    }
    const data = await res.json().catch(() => null);
    const list = Array.isArray(data?.mapping) ? data.mapping : [];
    if (!res.ok || !list.length) throw new DnseError("Không lấy được danh sách mã hợp đồng phái sinh", res.status);
    await kv.put("dnse:derivs", JSON.stringify(list), { expirationTtl: DERIVATIVES_TTL });
    return list;
  }

  async function loansList({ fresh = false } = {}) {
    if (!fresh) {
      const c = await kv.get(loansKey, "json");
      if (c?.length) return c;
    }
    const r = await call("GET", `/accounts/${encodeURIComponent(await accountNo())}/loan-packages`, { query: { marketType: "DERIVATIVE" } });
    if (!r.ok) throw fail("Lấy gói vay", r);
    const list = listOf(r.data, "loanPackages").map((l) => ({ id: l.id ?? l.loanPackageId, name: l.name ?? l.description ?? "" })).filter((l) => l.id !== undefined);
    if (list.length) await kv.put(loansKey, JSON.stringify(list), { expirationTtl: LOANS_TTL });
    return list;
  }

  const clearCache = async () => {
    await kv.delete(loansKey);
    await kv.delete("dnse:derivs");
  };

  return {
    demo,
    broker: "dnse",
    envName,

    /** Gửi OTP về email đăng ký DNSE. */
    async requestOtp() {
      const r = await call("POST", "/registration/send-email-otp");
      if (!r.ok) throw fail("Gửi OTP email", r);
      return true;
    },
    /** Đổi OTP (email_otp hoặc smart_otp) lấy trading token, nhớ trong KV tới hết hạn. */
    async submitOtp(otpType, code) {
      if (!["email_otp", "smart_otp"].includes(otpType)) throw new DnseError("Loại OTP không hợp lệ", 0);
      const passcode = String(code ?? "").trim();
      if (!/^\d{4,10}$/.test(passcode)) throw new DnseError("OTP chỉ gồm chữ số", 0);
      return exchange(otpType, passcode);
    },
    async tokenStatus() {
      if (demo) return { ok: true, auto: true }; // Sandbox: không cần khách nhập OTP
      const t = await readToken();
      return t ? { ok: true, exp: t.exp } : { ok: false };
    },
    clearToken: () => kv.delete(ttKey),

    async resolveSymbol(input) {
      const want = String(input ?? "").trim().toUpperCase();
      for (const fresh of [false, true]) {
        const list = await derivatives({ fresh });
        const hit = list.find((m) => String(m.symbolType).toUpperCase() === want) ?? list.find((m) => String(m.symbol).toUpperCase() === want);
        if (hit) return { symbol: hit.symbol, type: hit.symbolType };
      }
      throw new DnseError(`Không tìm thấy hợp đồng "${want}" (ví dụ VN30F1M)`, 0);
    },

    async listDeals() {
      const r = await call("GET", `/accounts/${encodeURIComponent(await accountNo())}/positions`, { query: { marketType: "DERIVATIVE", pageSize: 1000 } });
      if (!r.ok) throw fail("Lấy vị thế", r);
      return listOf(r.data, "positions").map((p) => ({ ...p, side: normSide(p.side) }));
    },
    async closeDeal(id) {
      const r = await call("POST", `/positions/${encodeURIComponent(id)}/close`, { query: { marketType: "DERIVATIVE" }, headers: { "trading-token": await tradingToken() } });
      if (r.status === 401 || r.status === 403) await this.clearToken();
      if (!r.ok) throw fail("Đóng vị thế", r);
    },
    async listOrders() {
      const r = await call("GET", `/accounts/${encodeURIComponent(await accountNo())}/orders`, { query: { marketType: "DERIVATIVE" } });
      if (!r.ok) throw fail("Lấy sổ lệnh", r);
      return listOf(r.data, "orders").map((o) => ({ ...o, side: normSide(o.side), orderStatus: o.orderStatus ?? o.status }));
    },
    async cancelOrder(id) {
      const r = await call("DELETE", `/accounts/${encodeURIComponent(await accountNo())}/orders/${encodeURIComponent(id)}`, { query: { marketType: "DERIVATIVE" }, headers: { "trading-token": await tradingToken() } });
      if (r.status === 401 || r.status === 403) await this.clearToken();
      if (!r.ok) throw fail("Hủy lệnh", r);
    },

    async loanFor() {
      if (account?.loanPackageId) return { id: Number(account.loanPackageId) || account.loanPackageId };
      const list = await loansList();
      if (!list.length) throw new DnseError("Không thấy gói vay phái sinh. Hãy nhập mã gói vay ở trang quản trị.", 0);
      return { id: list[0].id };
    },
    investorId: async () => account?.id ?? "dnse",
    listLoans: () => loansList({ fresh: true }),

    async placeOrder(o) {
      const token = await tradingToken();
      const payload = {
        accountNo: await accountNo(),
        symbol: o.symbol,
        side: normSide(o.side),
        orderType: o.orderType,
        quantity: o.quantity,
        loanPackageId: o.bankMarginPortfolioId,
      };
      if (o.price !== null && o.price !== undefined && o.price !== "") payload.price = o.price;
      let r;
      try {
        r = await call("POST", "/accounts/orders", { query: { marketType: "DERIVATIVE" }, body: payload, headers: { "trading-token": token } });
      } catch (e) {
        if (e instanceof DnseError && e.status === 0 && !e.code && /kết nối/.test(e.message)) {
          throw new DnseError("Chưa rõ lệnh đã được đặt chưa (mất kết nối với DNSE). Hãy kiểm tra sổ lệnh trên DNSE trước khi gửi lại.", 0);
        }
        throw e;
      }
      if (r.status === 401 || r.status === 403) await this.clearToken();
      if (!r.ok) {
        if (r.status >= 400 && r.status < 500 && r.status !== 401 && r.status !== 403) await clearCache();
        throw fail("Đặt lệnh", r);
      }
      return { id: r.data?.id ?? r.data?.orderId ?? null };
    },

    async warm() {
      await derivatives({ fresh: true });
      if (!account?.loanPackageId) await loansList({ fresh: true }).catch(() => {});
    },
    clearCache,
  };
}
