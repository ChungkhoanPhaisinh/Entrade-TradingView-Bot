// Gọi API Entrade (tài liệu công khai: https://hdsd2.entrade.com.vn). Không bao giờ ghi mật khẩu hay token vào log.

const HOST = "https://services.entrade.com.vn";
const AUTH_URL = `${HOST}/entrade-api/v2/auth`;
const DERIVATIVES_URL = `${HOST}/entrade-api/derivatives`;
// Entrade trả 406 nếu không có User-Agent, nên luôn gửi một giá trị.
const USER_AGENT = "EntradeBot/1.0";

export class EntradeError extends Error {
  constructor(message, status) {
    super(message);
    this.name = "EntradeError";
    this.status = status;
  }
}

/** Đường dẫn theo chế độ: demo dùng nhánh papertrade. */
export function apiBase(demo) {
  return `${HOST}/${demo ? "papertrade-entrade-api" : "entrade-api"}`;
}

/** Đọc hạn của JWT (giây Unix); null nếu không đọc được. */
export function jwtExpiry(token) {
  try {
    const part = String(token).split(".")[1].replace(/-/g, "+").replace(/_/g, "/");
    const payload = JSON.parse(atob(part.padEnd(Math.ceil(part.length / 4) * 4, "=")));
    return Number.isFinite(payload.exp) ? payload.exp : null;
  } catch {
    return null;
  }
}

/** Chọn gói vay: theo LOAN_ID nếu cấu hình, không thì gói đầu tiên có mã hợp đồng này. */
export function pickLoan(loans, names, wantedId) {
  if (!Array.isArray(loans)) return null;
  if (wantedId) return loans.find((l) => String(l.id) === String(wantedId)) ?? null;
  const want = names.map((n) => String(n).toUpperCase());
  return (
    loans.find((l) => (l.portfolio ?? []).some((p) => want.includes(String(p.symbol).toUpperCase()))) ?? null
  );
}

export function createEntradeClient({ fetch: doFetch = fetch, kv, env, now = () => Date.now() }) {
  const demo = String(env.MODE ?? "demo").toLowerCase() !== "real";
  const base = apiBase(demo);
  const botBase = `${HOST}/${demo ? "papertrade-bot-api" : "bot-api"}`;
  // Một số API Avatar trả HTTP 200 nhưng nội dung có "status": 400 (ví dụ bot không tồn tại): coi là lỗi.
  const bodyFailed = (r) => typeof r.data?.status === "number" && r.data.status >= 400;

  // Entrade chậm hoặc không phản hồi thì báo lỗi rõ ràng thay vì treo. Chỉ tự thử lại các lệnh ĐỌC (GET) và đăng nhập,
  // không bao giờ tự thử lại lệnh đặt/hủy/đóng, để không tạo lệnh trùng.
  const TIMEOUT_MS = 15000;
  const pause = (ms) => new Promise((r) => setTimeout(r, ms));
  async function call(method, url, { token, body, retry = method === "GET" } = {}) {
    const headers = { "User-Agent": USER_AGENT, "x-channel": "I", channel: "I", Accept: "application/json" };
    if (body !== undefined) headers["Content-Type"] = "application/json; charset=utf-8";
    if (token) headers.Authorization = `Bearer ${token}`;
    let res;
    for (let attempt = 0; ; attempt++) {
      const last = attempt >= (retry ? 1 : 0);
      try {
        res = await doFetch(url, { method, headers, body: body === undefined ? undefined : JSON.stringify(body), signal: AbortSignal.timeout(TIMEOUT_MS) });
      } catch (e) {
        if (!last) { await pause(300); continue; }
        const slow = e?.name === "TimeoutError" || e?.name === "AbortError";
        throw new EntradeError(slow ? `Entrade không phản hồi sau ${TIMEOUT_MS / 1000} giây` : "Không kết nối được tới Entrade", 0);
      }
      if (res.status >= 502 && res.status <= 504 && !last) { await pause(300); continue; }
      break;
    }
    let data = null;
    try {
      data = await res.json();
    } catch {
      /* phản hồi không phải JSON */
    }
    return { status: res.status, ok: res.ok, data };
  }

  const fail = (what, r) =>
    new EntradeError(`${what} lỗi (HTTP ${r.status})${r.data?.message ? `: ${r.data.message}` : ""}`, r.status);

  // Dữ liệu ít đổi được nhớ trong KV để mỗi cảnh báo chỉ tốn đúng một lời gọi (đặt lệnh):
  // phiên đăng nhập (~8 giờ), danh sách hợp đồng (12 giờ), gói vay của từng tài khoản (24 giờ).
  // Làm mới: nút "Làm mới dữ liệu Entrade" ở tab Nâng cao, lịch 8h30, hoặc tự xóa khi Entrade từ chối một lệnh.
  const scope = env.ACCOUNT_ID ? `${env.ACCOUNT_ID}:` : "";
  const loansKey = `loans:${scope}${demo ? "demo" : "real"}`;
  const DERIVATIVES_TTL = 12 * 3600;
  const LOANS_TTL = 24 * 3600;

  async function login() {
    if (!env.ENTRADE_USER || !env.ENTRADE_PASSWORD) throw new EntradeError("Chưa đặt secret ENTRADE_USER / ENTRADE_PASSWORD", 500);
    const r = await call("POST", AUTH_URL, { retry: true, body: { username: env.ENTRADE_USER, password: env.ENTRADE_PASSWORD } });
    if (!r.ok || !r.data?.token) throw fail("Đăng nhập Entrade", r);
    return r.data.token;
  }

  /** Phiên đã đăng nhập: JWT + investorId, nhớ trong KV tới gần hết hạn để webhook sau không phải đăng nhập lại. */
  async function session(forceRefresh = false) {
    // Tài khoản chính giữ khóa cũ; tài khoản thêm sau có khóa riêng để phiên không lẫn nhau.
    const key = `session:${scope}${demo ? "demo" : "real"}`;
    if (!forceRefresh) {
      const cached = await kv.get(key, "json");
      if (cached?.token && cached.exp * 1000 - now() > 5 * 60 * 1000) return cached;
    }
    const token = await login();
    const me = await call("GET", `${base}/investors/_me`, { token });
    if (!me.ok || !me.data?.investorId) throw fail("Lấy thông tin nhà đầu tư", me);
    const exp = jwtExpiry(token) ?? Math.floor(now() / 1000) + 7 * 3600;
    const s = { token, exp, investorId: me.data.investorId };
    await kv.put(key, JSON.stringify(s), { expirationTtl: Math.max(60, exp - Math.floor(now() / 1000)) });
    return s;
  }

  /** Gọi có token; nếu bị 401 thì đăng nhập lại đúng một lần. */
  async function authed(method, urlOf, body) {
    const bodyOf = (sess) => (typeof body === "function" ? body(sess) : body); // body có thể cần investorId của phiên
    let s = await session();
    let r = await call(method, urlOf(s), { token: s.token, body: bodyOf(s) });
    if (r.status === 401) {
      s = await session(true);
      r = await call(method, urlOf(s), { token: s.token, body: bodyOf(s) });
    }
    return r;
  }

  /** Đổi VN30F1M thành mã hợp đồng thật (41I1...) bằng danh sách công khai của Entrade; mã thật giữ nguyên. */
  async function resolveSymbol(input, { fresh = false } = {}) {
    const want = String(input).toUpperCase();
    const key = "derivatives";
    let list = fresh ? null : await kv.get(key, "json");
    if (!Array.isArray(list)) {
      const r = await call("GET", DERIVATIVES_URL);
      if (!r.ok || !Array.isArray(r.data?.data)) throw fail("Lấy danh sách hợp đồng phái sinh", r);
      list = r.data.data
        .filter((d) => d?.symbol)
        .map((d) => ({
          symbol: String(d.symbol).toUpperCase(),
          type: String(d.type ?? "").toUpperCase(),
          marketPrice: Number.isFinite(Number(d.marketPrice)) ? Number(d.marketPrice) : null,
        }));
      await kv.put(key, JSON.stringify(list), { expirationTtl: DERIVATIVES_TTL });
    }
    const hit = list.find((d) => d.type === want) ?? list.find((d) => d.symbol === want);
    if (hit) return { symbol: hit.symbol, type: hit.type, marketPrice: hit.marketPrice ?? null };
    throw new EntradeError(`Mã ${want} không có trong danh sách hợp đồng phái sinh Entrade`, 400);
  }

  /** Danh sách gói vay của tài khoản; dùng bản đã nhớ trừ khi yêu cầu lấy mới. */
  async function loansList({ fresh = false } = {}) {
    if (!fresh) {
      const cached = await kv.get(loansKey, "json");
      if (Array.isArray(cached)) return cached;
    }
    const r = await authed("GET", (s) => `${base}/investors/${s.investorId}/derivative_margin_portfolios`);
    if (!r.ok) throw fail("Lấy gói vay", r);
    const list = Array.isArray(r.data?.data) ? r.data.data : [];
    await kv.put(loansKey, JSON.stringify(list), { expirationTtl: LOANS_TTL });
    return list;
  }

  /** Nạp sẵn dữ liệu ít đổi (danh sách hợp đồng và gói vay) để lệnh đầu tiên trong ngày không phải gọi thêm. */
  async function warm({ contracts = true } = {}) {
    if (contracts) await resolveSymbol("VN30F1M", { fresh: true }).catch(() => {}); // danh sách hợp đồng dùng chung, chỉ cần lấy một lần
    await loansList({ fresh: true });
  }

  async function loanFor(names) {
    const loan = pickLoan(await loansList(), names, env.LOAN_ID);
    if (!loan) throw new EntradeError("Không tìm thấy gói vay phù hợp (đặt biến LOAN_ID nếu có nhiều gói)", 400);
    return loan;
  }

  /** Lấy một trang dữ liệu gần nhất; thử có sắp xếp trước, lỗi thì lấy rộng hơn và tự sắp xếp. */
  async function recent(path, limit) {
    const q = (extra) => (s) => `${base}/${path}?investorId=${s.investorId}&_start=0&${extra}`;
    let r = await authed("GET", q(`_end=${limit}&_sort=createdDate&_order=DESC`));
    if (r.ok && Array.isArray(r.data?.data)) return r.data.data;
    r = await authed("GET", q("_end=1000"));
    if (!r.ok) throw fail("Lấy dữ liệu", r);
    const rows = Array.isArray(r.data?.data) ? r.data.data : [];
    return rows.sort((x, y) => String(y.createdDate).localeCompare(String(x.createdDate))).slice(0, limit);
  }

  return {
    demo,
    resolveSymbol,
    loanFor,
    warm,
    placeOrder: async (order) => {
      let r;
      try {
        r = await authed("POST", () => `${base}/derivative/orders`, order);
      } catch (e) {
        // Mất kết nối giữa chừng: lệnh có thể đã tới sàn. Nói rõ để khách kiểm tra thay vì đặt lại.
        if (e instanceof EntradeError && e.status === 0) e.message += ". Chưa rõ lệnh đã được đặt chưa: hãy kiểm tra tab Theo dõi trước khi đặt lại";
        throw e;
      }
      if (!r.ok) {
        // Entrade từ chối: có thể do mã hợp đồng hoặc gói vay đã nhớ bị cũ. Xóa để lệnh sau lấy lại (KHÔNG tự đặt lại lệnh này).
        if (r.status >= 400 && r.status < 500 && r.status !== 401) await Promise.all([kv.delete(loansKey), kv.delete("derivatives")]);
        throw fail("Đặt lệnh", r);
      }
      return r.data;
    },
    investorId: async () => (await session()).investorId,
    /** Danh sách gói vay (để trang admin báo "đăng nhập được"). */
    listLoans: () => loansList({ fresh: true }),
    listOrders: async () => {
      const r = await authed("GET", (s) => `${base}/derivative/orders?investorId=${s.investorId}&_start=0&_end=100000`);
      if (!r.ok) throw fail("Lấy danh sách lệnh", r);
      return r.data?.data ?? [];
    },
    cancelOrder: async (id) => {
      const r = await authed("DELETE", () => `${base}/derivative/orders/${id}`);
      if (!r.ok) throw fail("Hủy lệnh", r);
    },
    listDeals: async () => {
      const r = await authed("GET", (s) => `${base}/derivative/deals?_end=100000&_start=0&investorId=${s.investorId}`);
      if (!r.ok) throw fail("Lấy danh sách vị thế", r);
      return r.data?.data ?? [];
    },
    /** Tài sản của tiểu khoản master: NAV, tiền khả dụng, ký quỹ đang dùng... (tài liệu mục 3). */
    accountBalance: async () => {
      const r = await authed("GET", (s) => `${base}/account_balances/${s.investorId}`);
      if (!r.ok) throw fail("Lấy thông tin tài sản", r);
      return r.data ?? {};
    },
    /** Sổ lệnh gần nhất (mới trước). Nếu Entrade không nhận tham số sắp xếp thì lấy rồi tự sắp xếp. */
    recentOrders: async (limit = 30) => recent("derivative/orders", limit),
    /** Danh sách deal gần nhất (mới trước). */
    recentDeals: async (limit = 30) => recent("derivative/deals", limit),
    // ── Avatar (bot giao dịch của Entrade) ──
    /** Tiểu khoản chính (MASTER): nơi tiền được nạp sang bot và rút về. */
    masterAccountId: async () => {
      const r = await authed("GET", (s) => `${base}/investors/${s.investorId}/investor_account`);
      if (!r.ok || !r.data?.id) throw fail("Lấy tiểu khoản chính", r);
      return r.data.id;
    },
    listBots: async () => {
      const r = await authed("GET", (s) => `${botBase}/bots?investorId=${s.investorId}&_start=0&_end=100`);
      if (!r.ok) throw fail("Lấy danh sách bot", r);
      return Array.isArray(r.data?.data) ? r.data.data : [];
    },
    getBot: async (id) => {
      const r = await authed("GET", () => `${botBase}/bots/${encodeURIComponent(id)}`);
      if (!r.ok || bodyFailed(r)) throw fail("Lấy thông tin bot", r);
      return r.data;
    },
    /** Chiến thuật đã tạo (dùng chung cho demo và tiền thật). */
    listStrategies: async () => {
      const r = await authed("GET", (s) => `${HOST}/bot-api/strategies?investorId=${s.investorId}&_start=0&_end=100`);
      if (!r.ok) throw fail("Lấy danh sách chiến thuật", r);
      return Array.isArray(r.data?.data) ? r.data.data : [];
    },
    startBot: async ({ strategyId, strategyVersion, lossLimit }) => {
      const r = await authed("POST", () => `${botBase}/bots`, (s) => ({
        env: demo ? "papertrade" : "production",
        investorId: s.investorId,
        strategyId,
        strategyVersion,
        ...(lossLimit ? { lossLimit } : {}),
      }));
      if (!r.ok || bodyFailed(r)) throw fail("Chạy bot", r);
      return r.data;
    },
    /** Dừng bot. Còn vị thế mở thì Entrade trả 409 (bot chuyển PENDING_STOP): báo lại để đóng vị thế rồi dừng lần nữa. */
    stopBot: async (id) => {
      const r = await authed("DELETE", () => `${botBase}/bots/${encodeURIComponent(id)}`);
      if (r.status === 409) return { conflict: true, message: r.data?.message ?? "" };
      if (!r.ok || bodyFailed(r)) throw fail("Dừng bot", r);
      return { conflict: false, bot: r.data };
    },
    /** Deal của một tiểu khoản (dùng để đóng vị thế của bot trước khi dừng). */
    accountDeals: async (investorAccountId) => {
      const r = await authed("GET", () => `${base}/derivative/deals?investorAccountId=${investorAccountId}&_start=0&_end=100&_sort=createdDate&_order=DESC`);
      if (!r.ok) throw fail("Lấy vị thế của bot", r);
      return r.data?.data ?? [];
    },
    /** Chuyển tiền giữa tiểu khoản chính và tiểu khoản của bot. */
    transfer: async ({ fromAccountId, toAccountId, amount }) => {
      const r = await authed("POST", () => `${base}/transactions`, (s) => ({
        investorId: s.investorId,
        investorAccountId: fromAccountId,
        transactionType: "CASH_SUB_TRANSFER_SENT",
        data: { investorId: s.investorId, investorAccountId: fromAccountId, toInvestorAccountId: toAccountId, amount },
      }));
      if (!r.ok || bodyFailed(r)) throw fail("Chuyển tiền", r);
      return r.data;
    },
    closeDeal: async (id) => {
      const r = await authed("POST", () => `${base}/derivative/deals/${id}/_close_deal`, {
        orderType: "LO",
        triggeredBy: "close-deal",
      });
      if (!r.ok) throw fail("Đóng vị thế", r);
    },
  };
}
