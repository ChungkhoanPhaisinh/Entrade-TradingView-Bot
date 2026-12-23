# Bot Entrade nhận webhook TradingView (Cloudflare Worker)

Worker này nhận cảnh báo (webhook) từ TradingView rồi đặt lệnh **phái sinh trên Entrade**. Không cần máy bật 24/7, không cần AmiBroker, không cần tài khoản DNSE, không cần OTP.

**Trạng thái:** đã có test tự động với Entrade giả lập. **Chưa thử với Entrade và Cloudflare thật.** Phải thử ở chế độ `demo` trước (mục 5).

## Mỗi khách tự triển khai Worker riêng
Mật khẩu Entrade chỉ nằm trong "secret" của Worker trong tài khoản Cloudflare của chính bạn. Không gửi mật khẩu cho ai, không ghi vào file, không dán vào chat.

## Cần có
- Tài khoản Cloudflare (gói miễn phí). Node.js cài trên máy.
- Tài khoản Entrade (SĐT và mật khẩu). Nên bắt đầu với phần **demo** của Entrade.
- TradingView gói có webhook (gói trả phí; TradingView chỉ gửi tới cổng 80/443).

## 1. Triển khai (PowerShell, trong thư mục `entrade_bot_worker`)
Lần đầu `npx` hỏi có tải công cụ `wrangler` không, gõ `y`.

```powershell
npx wrangler login
npx wrangler kv namespace create STATE
```
Lệnh thứ hai in ra một `id`. Mở `wrangler.toml`, thay `THAY_BANG_ID_KV_CUA_BAN` bằng id đó. Rồi:

```powershell
npx wrangler secret put ENTRADE_USER
npx wrangler secret put ENTRADE_PASSWORD
npx wrangler secret put WEBHOOK_KEY
npx wrangler deploy
```
- `ENTRADE_USER`: số điện thoại đăng nhập Entrade. `ENTRADE_PASSWORD`: mật khẩu Entrade.
- `WEBHOOK_KEY`: một chuỗi dài, ngẫu nhiên, chỉ gồm chữ và số, tự đặt. Ai có chuỗi này đều đặt lệnh được, nên giữ kín.
- Cuối lệnh `deploy` có địa chỉ dạng `https://entrade-bot.<tên-bạn>.workers.dev`.

Nếu có nhiều gói vay và muốn chọn một gói, thêm vào `wrangler.toml` mục `[vars]` dòng `LOAN_ID = "<mã gói>"`.

## 2. Kiểm tra Worker đã chạy
Mở `https://entrade-bot.<tên-bạn>.workers.dev/health`. Phải thấy `{"ok":true,"mode":"demo"}`.

## 3. Cảnh báo TradingView
Trong cửa sổ tạo cảnh báo, mục **Webhook URL** dán:
`https://entrade-bot.<tên-bạn>.workers.dev/trade/<WEBHOOK_KEY>`

Mục **Message** (một lệnh mua LO 1 hợp đồng, giá lấy từ biểu đồ):
```json
{"symbol":"VN30F1M","side":"buy","type":"LO","price":{{close}},"volume":1}
```
Một số mẫu khác:
- Bán thị trường, đóng vị thế mua trước: `{"symbol":"VN30F1M","side":"sell","type":"MTL","volume":1,"close_opposite":true}`
- Đóng mọi vị thế VN30F1M: `{"action":"close","symbol":"VN30F1M"}`
- Đóng riêng vị thế mua: `{"action":"close","symbol":"VN30F1M","side":"NB"}`

| Trường | Ý nghĩa |
|---|---|
| `symbol` | `VN30F1M` hoặc mã hợp đồng thật (ví dụ `41I1G9000`) |
| `side` | `buy`/`NB` hoặc `sell`/`NS` |
| `type` | `LO` (mặc định), `MTL`, `ATO`, `ATC`, `MOK`, `MAK`. LO bắt buộc có `price` |
| `volume` | số nguyên từ 1 tới trần `MAX_VOLUME` (mặc định 10) |
| `close_opposite` | `true`: trước khi đặt, đóng vị thế và hủy lệnh chờ **ngược chiều** (mặc định không) |
| `id` | (tùy chọn) mã cảnh báo; cùng `id` gửi lại trong 2 phút chỉ đặt một lệnh |

Worker tự bỏ qua lệnh trùng nội dung trong vài phút để TradingView gửi lại không đặt hai lệnh. Hệ quả: nếu một lệnh lỗi, gửi lại đúng nội dung trong vòng ~2 phút cũng bị bỏ qua; đổi `id` hoặc chờ.

## 4. Tự thử bằng PowerShell (không cần TradingView)
Thêm `?wait=1` để thấy kết quả ngay (khóa nhập ẩn, không lưu):
```powershell
$key = Read-Host 'WEBHOOK_KEY' -MaskInput
$body = '{"symbol":"VN30F1M","side":"buy","type":"LO","price":1300,"volume":1}'
Invoke-RestMethod -Method Post -Uri "https://entrade-bot.<tên-bạn>.workers.dev/trade/$key`?wait=1" -Body $body
```
Không có `?wait=1`, Worker trả ngay `202 accepted` rồi đặt lệnh ở nền (vì TradingView chỉ chờ vài giây). Xem kết quả ở bảng điều khiển Cloudflare → Worker → Logs.

## 5. Thử trước khi dùng lệnh thật
1. Giữ `MODE = "demo"` (mặc định). Gửi vài lệnh, xem lệnh xuất hiện trong sổ lệnh **demo** của Entrade.
2. Thử `close_opposite` và `action: close` ở demo.
3. Chỉ khi mọi thứ đúng mới đổi `MODE = "real"` trong `wrangler.toml` rồi `npx wrangler deploy`. Bắt đầu với khối lượng 1.

## Giới hạn và lưu ý
- Bản này chỉ làm: mua/bán phái sinh và đóng vị thế. Chưa có cắt lỗ/chốt lời, lệnh điều kiện, Telegram, nhiều tài khoản.
- Khóa nằm trong địa chỉ webhook nên có thể xuất hiện trong nhật ký của Cloudflare/TradingView. Nếu nghi lộ, đặt lại `WEBHOOK_KEY` (`npx wrangler secret put WEBHOOK_KEY`) và sửa địa chỉ trong cảnh báo.
- Lệnh `real` là tiền thật. Bạn tự chịu trách nhiệm cấu hình cảnh báo; `MAX_VOLUME` chỉ là chốt chặn khi nhập nhầm số lớn.

## Kiểm tra mã nguồn
```powershell
npm test
```
