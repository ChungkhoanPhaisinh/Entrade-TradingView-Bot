// Số phiên bản của bot. Khi phát hành bản mới, tăng số này (trang quản trị của khách sẽ báo "có bản mới").
export const VERSION = "1.1.0";
export const UPSTREAM_RAW = "https://raw.githubusercontent.com/ChungkhoanPhaisinh/Entrade-TradingView-Bot/main/src/version.js";
export const UPSTREAM_REPO = "https://github.com/ChungkhoanPhaisinh/Entrade-TradingView-Bot";

const CACHE_KEY = "cfg:latest";
const CACHE_MS = 6 * 3600 * 1000;

/** So sánh "1.10.0" với "1.9.0" theo từng số. Trả >0 nếu a mới hơn b. */
export function compareVersions(a, b) {
  const pa = String(a).split(".").map((n) => parseInt(n, 10) || 0);
  const pb = String(b).split(".").map((n) => parseInt(n, 10) || 0);
  for (let i = 0; i < Math.max(pa.length, pb.length); i++) {
    const d = (pa[i] ?? 0) - (pb[i] ?? 0);
    if (d) return d;
  }
  return 0;
}

/** Bản mới nhất ở repo gốc (công khai). Nhớ 6 giờ trong KV; lỗi mạng thì trả bản đã nhớ hoặc null. Không gửi dữ liệu gì của khách. */
export async function latestVersion(kv, fetchFn = fetch, now = Date.now()) {
  const cached = await kv.get(CACHE_KEY, "json");
  if (cached && now - cached.t < CACHE_MS) return cached.v;
  try {
    const res = await fetchFn(UPSTREAM_RAW, { signal: AbortSignal.timeout(3000) });
    const m = res.ok ? /VERSION\s*=\s*"([0-9.]+)"/.exec(await res.text()) : null;
    if (m) {
      await kv.put(CACHE_KEY, JSON.stringify({ v: m[1], t: now }));
      return m[1];
    }
  } catch {
    /* không có mạng hoặc GitHub chậm: bỏ qua, không ảnh hưởng bot */
  }
  return cached?.v ?? null;
}
