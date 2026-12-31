# Entrade-TradingView-Bot

Bot nhận cảnh báo (webhook) từ **TradingView** và đặt lệnh **phái sinh trên Entrade**, chạy miễn phí trên Cloudflare Worker. Không cần máy bật 24/7, không cần AmiBroker, không cần tài khoản DNSE, không cần OTP. Có **trang quản trị trên web** để nhập tài khoản, thử lệnh và copy cấu hình TradingView.

[![Deploy to Cloudflare](https://deploy.workers.cloudflare.com/button)](https://deploy.workers.cloudflare.com/?url=https://github.com/ChungkhoanPhaisinh/Entrade-TradingView-Bot)

- **Từ bản 1.4.0:** tùy chọn "chỉ đặt lệnh trong phiên khớp lệnh liên tục" (9h00-14h30), chặn tín hiệu gửi nhầm vào ATO/ATC/ngoài giờ.
- **Từ bản 1.3.0:** tùy chọn đăng nhập sẵn lúc 8h30 sáng các ngày trong tuần (Cloudflare Cron Trigger).
- **Từ bản 1.2.0:** nhiều tài khoản Entrade và nhóm tài khoản (chọn bằng `account`/`group` trong cảnh báo), quản lý bot **Avatar** (xem, dừng & đóng deal, chạy, nạp/rút tiền) ngay trên trang quản trị.
- **Cài đặt và cách dùng (không cần gõ lệnh):** [HUONG_DAN.md](HUONG_DAN.md)
- **Hướng dẫn sử dụng chi tiết, có hình từng màn hình:** [docs/HUONG_DAN_SU_DUNG.md](docs/HUONG_DAN_SU_DUNG.md)

![Trang quản trị: tab TradingView](docs/images/06-tradingview-nhom.png)
- Kiểm tra mã nguồn: `npm test` (Node.js, không cần cài thư viện)
- Cấu trúc: `src/params.js` (kiểm tra tham số), `src/security.js` (khóa, chống trùng), `src/entrade.js` (gọi Entrade, kể cả Avatar), `src/accounts.js` (nhiều tài khoản, nhóm), `src/trade.js` (đặt lệnh/đóng vị thế), `src/admin.js` + `src/admin_page.js` (trang quản trị), `src/settings.js` + `src/crypto.js` (cài đặt, mã hóa), `src/index.js` (Worker)
- Mật khẩu Entrade được mã hóa AES-256 trong kho riêng của bạn và không bao giờ hiển thị lại. Không có bí mật nào nằm trong repo.

## Giấy phép và ghi nhận
Mã nguồn dùng tự do theo giấy phép MIT ([LICENSE](LICENSE)): dùng, sửa, chia sẻ, kể cả thương mại.

Nếu bot hữu ích với bạn, hãy tặng repo một ⭐ hoặc liên hệ [phaisinh.online](https://phaisinh.online) để được ghi nhận. Đây là lời mong, không phải điều kiện bắt buộc.

**Cảnh báo:** đây là phần mềm đặt lệnh bằng tiền thật, cung cấp "nguyên trạng", không bảo đảm. Hãy thử kỹ ở chế độ demo trước và tự chịu trách nhiệm với lệnh của mình. Không phải khuyến nghị đầu tư.

## Mới ở 1.4.0
Báo lỗi qua Telegram, chặn IP lạ (theo địa chỉ TradingView công bố), chặn ngày nghỉ tự cài, nhật ký lưu trữ theo ngày (xem/tải CSV), bộ đếm lời gọi so với giới hạn Cloudflare, tab Hỗ trợ (Zalo https://zalo.me/84936316128, QR cà phê). Chi tiết: `HUONG_DAN.md`.

## Mới ở 1.5.0
Đặt lệnh phái sinh cho tài khoản **DNSE (OpenAPI)** với Sandbox (thử) và Production (tiền thật), nhập OTP hằng ngày ở trang quản trị hoặc qua Telegram. Chi tiết: `HUONG_DAN.md`.
