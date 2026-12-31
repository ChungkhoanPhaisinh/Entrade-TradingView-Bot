// Nhiều tài khoản Entrade và nhóm tài khoản.
// - Tài khoản "main" (Chính) là tài khoản đã nhập từ trước (hoặc secret ENTRADE_USER/PASSWORD): khách cũ không phải làm gì.
// - Tài khoản thêm sau lưu mã hóa (AES-GCM, khóa quản trị) trong KV `cfg:accounts`; không bao giờ trả mật khẩu về trình duyệt.
// - Nhóm lưu trong cài đặt: [{ id, name, members: [accountId] }].

import { decryptJson, encryptJson } from "./crypto.js";
import { loadCreds } from "./settings.js";

const ACCOUNTS_KEY = "cfg:accounts";
export const MAIN_ID = "main";
export const MAIN_NAME = "Chính";
export const MAX_ACCOUNTS = 20;
export const MAX_NAME = 40;
const MAIN_NAME_KEY = "cfg:mainname";

/** Tên hiển thị của tài khoản đầu tiên (khách đặt được; chưa đặt thì giữ "Chính" như các bản cũ). */
export async function loadMainName(kv) {
  const n = String((await kv.get(MAIN_NAME_KEY)) ?? "").trim();
  return n || MAIN_NAME;
}
export async function saveMainName(kv, name) {
  await kv.put(MAIN_NAME_KEY, name);
}

async function loadExtra(kv, env) {
  const blob = await kv.get(ACCOUNTS_KEY);
  if (!blob || !env.ADMIN_KEY) return [];
  const d = await decryptJson(env.ADMIN_KEY, blob);
  return Array.isArray(d?.list) ? d.list.filter((a) => a?.id && a.name && (a.broker === "dnse" || (a.user && a.password))) : [];
}

export async function saveExtra(kv, adminKey, list) {
  await kv.put(ACCOUNTS_KEY, await encryptJson(adminKey, { list }));
}

/** Tất cả tài khoản (có mật khẩu, chỉ dùng trong Worker): tài khoản chính trước, rồi các tài khoản thêm. */
export async function loadAccounts(kv, env) {
  const accounts = [];
  const main = await loadCreds(kv, env);
  if (main) accounts.push({ id: MAIN_ID, name: await loadMainName(kv), user: main.user, password: main.password, loanId: "", main: true });
  for (const a of await loadExtra(kv, env)) accounts.push({ ...a, loanId: a.loanId ?? "", main: false });
  return accounts;
}

/** Danh sách an toàn để gửi về trang: không có mật khẩu, số điện thoại che bớt. */
export function publicAccounts(accounts, mask, globalMode = "demo") {
  return accounts.map((a) => ({
    mode: accountMode({ MODE: globalMode }, a),
    id: a.id,
    name: a.name,
    broker: a.broker === "dnse" ? "dnse" : "entrade",
    user: a.broker === "dnse" ? (a.accountNo ? mask(String(a.accountNo)) : "") : mask(a.user),
    loanId: a.broker === "dnse" ? String(a.loanPackageId ?? "") : a.loanId || "",
    main: !!a.main,
    otpType: a.broker === "dnse" ? (a.otpType === "smart_otp" ? "smart_otp" : "email_otp") : undefined,
    // DNSE: chỉ cho biết đã nhập khóa hay chưa, không bao giờ trả khóa/secret về trình duyệt.
    dnseKeys: a.broker === "dnse" ? { sandbox: !!a.sandbox?.apiKey && !!a.sandbox?.apiSecret, production: !!a.production?.apiKey && !!a.production?.apiSecret } : undefined,
  }));
}

const same = (a, b) => String(a ?? "").trim().toLowerCase() === String(b ?? "").trim().toLowerCase();

// Tên cũ "Chính" vẫn dùng được cho tài khoản đầu tiên, để cảnh báo TradingView đã tạo từ trước không hỏng khi đổi tên.
export const findAccount = (accounts, ref) => accounts.find((a) => same(a.id, ref) || same(a.name, ref)) ?? accounts.find((a) => a.main && same(MAIN_NAME, ref)) ?? null;
export const findGroup = (groups, ref) => (groups ?? []).find((g) => same(g.id, ref) || same(g.name, ref)) ?? null;

/**
 * Xác định tài khoản nhận lệnh từ webhook: trường "account" (tên hoặc mã) hoặc "group" (tên hoặc mã nhóm).
 * Không có cả hai thì dùng tài khoản chính (hoặc tài khoản đầu tiên nếu chưa có tài khoản chính).
 */
export function resolveTargets(accounts, groups, fields, maxGroup) {
  const acc = String(fields.account ?? "").trim();
  const grp = String(fields.group ?? "").trim();
  if (acc && grp) return { ok: false, error: "Chỉ dùng một trong hai: account hoặc group" };
  if (grp) {
    const group = findGroup(groups, grp);
    if (!group) return { ok: false, error: `Không có nhóm "${grp}"` };
    const members = (group.members ?? []).map((id) => findAccount(accounts, id)).filter(Boolean);
    if (!members.length) return { ok: false, error: `Nhóm "${group.name}" chưa có tài khoản nào` };
    if (members.length > maxGroup) return { ok: false, error: `Nhóm "${group.name}" có ${members.length} tài khoản, vượt trần ${maxGroup} (chỉnh ở tab Nâng cao)` };
    return { ok: true, targets: members, label: group.name };
  }
  if (acc) {
    const a = findAccount(accounts, acc);
    if (!a) return { ok: false, error: `Không có tài khoản "${acc}"` };
    return { ok: true, targets: [a], label: a.name };
  }
  const def = accounts.find((a) => a.main) ?? accounts[0] ?? { id: MAIN_ID, name: MAIN_NAME, main: true };
  return { ok: true, targets: [def], label: def.name };
}

/** Chế độ của TỪNG tài khoản: tài khoản chính theo công tắc ở tab Cài đặt; tài khoản thêm sau có chế độ riêng (chưa đặt thì theo công tắc chung như trước). */
export function accountMode(base, account) {
  const g = String(base?.MODE ?? "demo").toLowerCase() === "real" ? "real" : "demo";
  if (!account || account.main) return g;
  return account.mode === "real" ? "real" : account.mode === "demo" ? "demo" : g;
}

/** Sàn nào đang bật. Chưa chọn (khách cũ): Entrade bật; DNSE bật nếu đã có tài khoản DNSE. */
export function brokersOf(settings, accounts) {
  const b = settings?.brokers;
  if (b && typeof b === "object") return { entrade: b.entrade !== false, dnse: b.dnse === true, chosen: true };
  return { entrade: true, dnse: (accounts ?? []).some((a) => a.broker === "dnse"), chosen: (accounts ?? []).length > 0 };
}
export const brokerOn = (brokers, account) => (account?.broker === "dnse" ? brokers.dnse : brokers.entrade);

/** Môi trường (có MODE riêng của tài khoản) để tạo client cho tài khoản bất kỳ. */
export function modeEnv(base, account) {
  return { ...base, MODE: accountMode(base, account) };
}

/** Cấu hình để tạo client Entrade cho một tài khoản (base = effectiveEnv). */
export function envFor(base, account) {
  const out = { ...base, MODE: accountMode(base, account), ENTRADE_USER: account.user, ENTRADE_PASSWORD: account.password };
  if (account.loanId) out.LOAN_ID = account.loanId;
  if (!account.main) out.ACCOUNT_ID = account.id;
  return out;
}

/** Kiểm tra danh sách nhóm gửi lên; trả { ok, groups } đã chuẩn hóa hoặc { ok:false, error }. */
export function normalizeGroups(input, accounts, maxGroup, newId) {
  if (!Array.isArray(input) || input.length > 20) return { ok: false, error: "Danh sách nhóm không hợp lệ" };
  const out = [];
  const names = new Set();
  for (const g of input) {
    const name = String(g?.name ?? "").trim();
    if (!name || name.length > MAX_NAME) return { ok: false, error: `Tên nhóm phải từ 1 đến ${MAX_NAME} ký tự` };
    if (names.has(name.toLowerCase())) return { ok: false, error: `Tên nhóm "${name}" bị trùng` };
    names.add(name.toLowerCase());
    const members = [...new Set((Array.isArray(g.members) ? g.members : []).map(String))];
    for (const m of members) if (!accounts.some((a) => a.id === m)) return { ok: false, error: `Nhóm "${name}" có tài khoản không tồn tại` };
    if (members.length > maxGroup) return { ok: false, error: `Nhóm "${name}" có ${members.length} tài khoản, vượt trần ${maxGroup}` };
    out.push({ id: String(g.id || newId()), name, members });
  }
  return { ok: true, groups: out };
}
