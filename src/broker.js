// Chọn máy khách theo sàn của tài khoản: Entrade (mặc định) hoặc DNSE OpenAPI.
import { createEntradeClient } from "./entrade.js";
import { createDnseClient } from "./dnse.js";
import { envFor, modeEnv } from "./accounts.js";

export const isDnse = (account) => account?.broker === "dnse";

/** base = effectiveEnv (có MODE). */
export function createBrokerClient({ fetch, kv, base, account, now }) {
  if (isDnse(account)) return createDnseClient({ fetch, kv, env: modeEnv(base, account), account, now });
  return createEntradeClient({ fetch, kv, env: envFor(base, account) });
}
