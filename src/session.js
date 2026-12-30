// Phiên giao dịch phái sinh (giờ Việt Nam, UTC+7): ATO 8h45-9h00, khớp lệnh liên tục 9h00-14h30, ATC 14h30-14h45.
// Chỉ dựa vào giờ và thứ trong tuần; không biết ngày nghỉ lễ (ngày lễ sàn đóng cửa nên lệnh vẫn bị sàn từ chối).

const MIN = (h, m) => h * 60 + m;

/** Trả { name, continuous } cho thời điểm `now` (mili-giây Unix). */
export function tradingSession(now = Date.now()) {
  const vn = new Date(now + 7 * 3600 * 1000); // đọc bằng getUTC* để ra giờ Việt Nam
  const day = vn.getUTCDay();
  const t = MIN(vn.getUTCHours(), vn.getUTCMinutes());
  if (day === 0 || day === 6) return { name: "ngoài giờ giao dịch (cuối tuần)", continuous: false };
  if (t >= MIN(9, 0) && t < MIN(14, 30)) return { name: "khớp lệnh liên tục", continuous: true };
  if (t >= MIN(8, 45) && t < MIN(9, 0)) return { name: "phiên ATO", continuous: false };
  if (t >= MIN(14, 30) && t < MIN(14, 45)) return { name: "phiên ATC", continuous: false };
  return { name: "ngoài giờ giao dịch", continuous: false };
}
