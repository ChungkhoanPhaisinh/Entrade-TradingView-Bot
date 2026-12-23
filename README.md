# entrade-bot-worker

Bot nhận webhook (TradingView, AmiBroker...) và đặt lệnh phái sinh trên Entrade, chạy trên Cloudflare Worker.
Dựa trên tài liệu API Entrade công khai (https://hdsd2.entrade.com.vn/llms.txt).

- Hướng dẫn triển khai và dùng: [HUONG_DAN.md](HUONG_DAN.md)
- Kiểm tra mã nguồn: `npm test` (Node.js, không cần cài thư viện)
- Cấu trúc: `src/params.js` (kiểm tra tham số), `src/security.js` (khóa, chống trùng), `src/entrade.js` (gọi Entrade), `src/trade.js` (đặt lệnh/đóng vị thế), `src/index.js` (Worker)
- Bí mật (mật khẩu Entrade, khóa webhook) chỉ đặt bằng `wrangler secret put`, không ghi vào repo.

## Giấy phép và ghi nhận
Mã nguồn dùng tự do theo giấy phép MIT ([LICENSE](LICENSE)): dùng, sửa, chia sẻ, kể cả thương mại.

Nếu bot hữu ích với bạn, hãy tặng repo một ⭐ hoặc liên hệ [phaisinh.online](https://phaisinh.online) để được ghi nhận. Đây là lời mong, không phải điều kiện bắt buộc.

**Cảnh báo:** đây là phần mềm đặt lệnh bằng tiền thật, cung cấp "nguyên trạng", không bảo đảm. Hãy thử kỹ ở chế độ demo trước và tự chịu trách nhiệm với lệnh của mình. Không phải khuyến nghị đầu tư.
