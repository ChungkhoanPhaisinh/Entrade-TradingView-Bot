// Chặn địa chỉ IP lạ gọi webhook. Địa chỉ công bố của TradingView (đọc ngày 30/12/2026 tại
// https://www.tradingview.com/support/solutions/43000529348-how-to-configure-webhook-alerts/ , mục "IP addresses").
// TradingView chỉ dùng IPv4. Nếu họ đổi địa chỉ, khách thêm địa chỉ mới ở ô "địa chỉ cho phép thêm".
export const TRADINGVIEW_IPS = ["52.89.214.238", "34.212.75.30", "54.218.53.128", "52.32.178.7"];

const V4 = /^(25[0-5]|2[0-4]\d|1?\d?\d)(\.(25[0-5]|2[0-4]\d|1?\d?\d)){3}$/;
const V6 = /^[0-9a-fA-F:]{2,39}$/;
export const isIp = (s) => V4.test(s) || (s.includes(":") && V6.test(s));

export function ipAllowed(ip, extra = []) {
  const v = String(ip ?? "").trim().toLowerCase();
  return !!v && [...TRADINGVIEW_IPS, ...extra].some((a) => String(a).toLowerCase() === v);
}
