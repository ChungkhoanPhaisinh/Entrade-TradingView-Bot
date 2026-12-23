# entrade-bot-worker

Bot nhận webhook (TradingView, AmiBroker...) và đặt lệnh phái sinh trên Entrade, chạy trên Cloudflare Worker.
Dựa trên tài liệu API Entrade công khai (https://hdsd2.entrade.com.vn/llms.txt).

- Hướng dẫn triển khai và dùng: [HUONG_DAN.md](HUONG_DAN.md)
- Kiểm tra mã nguồn: `npm test` (Node.js, không cần cài thư viện)
- Cấu trúc: `src/params.js` (kiểm tra tham số), `src/security.js` (khóa, chống trùng), `src/entrade.js` (gọi Entrade), `src/trade.js` (đặt lệnh/đóng vị thế), `src/index.js` (Worker)
- Bí mật (mật khẩu Entrade, khóa webhook) chỉ đặt bằng `wrangler secret put`, không ghi vào repo.
