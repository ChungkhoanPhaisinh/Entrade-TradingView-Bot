// Đăng nhập sẵn mọi tài khoản trước phiên giao dịch (Cron Trigger của Cloudflare gọi hàm này).
// Mục đích: webhook đầu tiên trong ngày không phải chờ bước đăng nhập. Chỉ chạy khi khách bật ở tab Nâng cao.
// Bot vẫn tự đăng nhập lại khi token hết hạn, nên tắt tính năng này không ảnh hưởng việc đặt lệnh.

import { createEntradeClient } from "./entrade.js";
import { envFor, loadAccounts } from "./accounts.js";
import { addEvent, effectiveEnv, getSettings, modeOf, withAdminSecret } from "./settings.js";

// Gói miễn phí giới hạn ~50 lời gọi mỗi lần chạy; mỗi tài khoản tốn khoảng 4 (đăng nhập, lấy thông tin, đọc/ghi kho).
export const PRELOGIN_MAX_ACCOUNTS = 10;
export const CRON_KEY = "cron:last";

export async function runPreLogin(env, deps = {}) {
  const kv = env.STATE;
  // Ghi lại lần Cloudflare gọi gần nhất (kể cả khi tính năng đang tắt) để trang admin kiểm chứng được lịch có chạy thật.
  await kv.put(CRON_KEY, new Date().toISOString());
  const settings = await getSettings(kv);
  if (!settings.preLogin) return { skipped: "off" };
  if (settings.paused) return { skipped: "paused" };

  const adminEnv = await withAdminSecret(kv, env);
  const base = await effectiveEnv(kv, adminEnv, settings);
  const accounts = (await loadAccounts(kv, adminEnv)).slice(0, PRELOGIN_MAX_ACCOUNTS);
  const mode = modeOf(env, settings);
  let okCount = 0;
  const failed = [];
  for (const account of accounts) {
    try {
      const client = deps.clientFor?.(account) ?? createEntradeClient({ kv, env: envFor(base, account) });
      await client.investorId(); // đăng nhập nếu token chưa có hoặc sắp hết hạn, rồi nhớ lại
      okCount++;
    } catch (e) {
      failed.push(`${account.name}: ${e?.message ?? e}`);
    }
  }
  await addEvent(kv, {
    t: new Date().toISOString(),
    ok: failed.length === 0 && accounts.length > 0,
    action: "login",
    side: null,
    symbol: `Đăng nhập sẵn trước phiên: ${okCount}/${accounts.length} tài khoản`,
    volume: null,
    price: null,
    mode,
    orderId: null,
    account: null,
    error: failed.length ? failed.join("; ").slice(0, 300) : accounts.length ? null : "Chưa có tài khoản nào",
  });
  return { ok: okCount, failed: failed.length };
}
