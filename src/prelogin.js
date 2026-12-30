// Đăng nhập sẵn mọi tài khoản trước phiên giao dịch (Cron Trigger của Cloudflare gọi hàm này).
// Mục đích: webhook đầu tiên trong ngày không phải chờ bước đăng nhập. Chỉ chạy khi khách bật ở tab Nâng cao.
// Bot vẫn tự đăng nhập lại khi token hết hạn, nên tắt tính năng này không ảnh hưởng việc đặt lệnh.

import { createEntradeClient } from "./entrade.js";
import { envFor, loadAccounts } from "./accounts.js";
import { countingFetch, recordRun } from "./stats.js";
import { loadTelegram, sendTelegram, shouldNotify } from "./notify.js";
import { addEvent, effectiveEnv, getSettings, modeOf, withAdminSecret } from "./settings.js";

// Gói miễn phí giới hạn ~50 lời gọi mỗi lần chạy; mỗi tài khoản tốn khoảng 3 (đăng nhập, lấy thông tin, gói vay), cộng 1 lần chung cho danh sách hợp đồng.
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
  const [cfetch, counter] = countingFetch(deps.fetch);
  for (const account of accounts) {
    try {
      const client = deps.clientFor?.(account) ?? createEntradeClient({ fetch: cfetch, kv, env: envFor(base, account) });
      await client.investorId(); // đăng nhập nếu token chưa có hoặc sắp hết hạn, rồi nhớ lại
      okCount++;
      // Nạp sẵn danh sách hợp đồng và gói vay; lỗi ở bước này không làm hỏng việc đăng nhập.
      await client.warm?.({ contracts: okCount === 1 }).catch(() => {});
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
  // Báo Telegram: lỗi đăng nhập luôn báo (trừ khi khách tắt hẳn); chế độ "báo mọi việc" báo cả khi ổn.
  try {
    const bad = failed.length > 0 || accounts.length === 0;
    if (shouldNotify(settings.tgMode, bad)) {
      const tg = await loadTelegram(kv, adminEnv.ADMIN_KEY);
      if (tg) {
        const text = bad
          ? `⚠️ Đăng nhập sẵn trước phiên: ${okCount}/${accounts.length} tài khoản.\n${failed.length ? failed.join("\n") : "Chưa có tài khoản nào."}\nHãy kiểm tra mật khẩu Entrade ở tab Tài khoản.`
          : `✅ Bot sẵn sàng trước phiên: đã đăng nhập ${okCount}/${accounts.length} tài khoản (${mode === "real" ? "TIỀN THẬT" : "DEMO"}).`;
        await sendTelegram(tg, text, cfetch);
      }
    }
    await recordRun(kv, { kind: "cron", calls: counter.n, accounts: accounts.length });
  } catch {
    /* bỏ qua */
  }
  return { ok: okCount, failed: failed.length };
}
