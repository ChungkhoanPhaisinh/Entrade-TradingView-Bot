// Đếm số lời gọi ra ngoài (Entrade, Telegram) của mỗi lần chạy để khách biết còn cách giới hạn của gói Cloudflare bao xa.
export const SUBREQUEST_LIMIT = 50; // gói miễn phí; gói trả phí cao hơn nhiều
const KEY = "cfg:runstats";

/** Bọc fetch để đếm. Trả [hàm fetch mới, bộ đếm]. */
export function countingFetch(base = (...a) => fetch(...a)) {
  const counter = { n: 0 };
  return [(url, init) => (counter.n++, base(url, init)), counter];
}

const vnDate = (now) => new Date(now + 7 * 3600 * 1000).toISOString().slice(0, 10);

/** Ghi lại một lần chạy: lần gần nhất, nhiều nhất trong ngày, nhiều nhất từ trước tới nay. */
export async function recordRun(kv, { kind, calls, accounts }, now = Date.now()) {
  const s = (await kv.get(KEY, "json")) ?? {};
  const t = new Date(now).toISOString();
  const day = vnDate(now);
  const last = { t, kind, calls, accounts };
  const dayMax = s.dayMax?.day === day && s.dayMax.calls >= calls ? s.dayMax : { day, calls, t, kind, accounts };
  const allMax = s.allMax && s.allMax.calls >= calls ? s.allMax : { calls, t, kind, accounts };
  await kv.put(KEY, JSON.stringify({ last, dayMax, allMax }));
}

export const getRunStats = async (kv) => ({ limit: SUBREQUEST_LIMIT, ...((await kv.get(KEY, "json")) ?? {}) });
