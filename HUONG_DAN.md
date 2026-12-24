# Hướng dẫn cài và dùng bot Entrade cho TradingView

Bot nhận cảnh báo từ TradingView rồi đặt lệnh **phái sinh trên Entrade**. Mỗi người tự cài bot riêng trong tài khoản Cloudflare của mình, nên mật khẩu Entrade chỉ nằm trong tài khoản của chính bạn.

**Chi phí:** dùng gói miễn phí của Cloudflare, không cần thẻ tín dụng (hạn mức có thể đổi, xem trang giá của Cloudflare). TradingView cần gói trả phí mới có webhook và phải bật xác thực hai lớp (2FA).

## Phần A. Cài đặt (khoảng 5 phút, không cần gõ lệnh)

1. Mở trang GitHub của bot và bấm nút **Deploy to Cloudflare**.
2. Đăng nhập (hoặc tạo) tài khoản Cloudflare miễn phí và cho phép kết nối GitHub nếu được hỏi.
3. Form hiện ra chỉ cần **một thứ bắt buộc**: `ADMIN_KEY`, là mật khẩu để vào trang quản trị.
   - Tự nghĩ một chuỗi ngẫu nhiên **dài** (ít nhất 12 ký tự, nên 24 ký tự trở lên, gồm chữ và số).
   - **Lưu chuỗi này vào chỗ an toàn** (ví dụ trình quản lý mật khẩu). Quên thì đặt lại trong Cloudflare: Workers, chọn bot, Settings, Variables and Secrets.
   - Các ô khác (`MODE`, `MAX_VOLUME`, `DEDUPE_SECONDS`) cứ để mặc định.
4. Bấm **Deploy** và chờ vài chục giây. Cloudflare báo địa chỉ của bot, dạng `https://entrade-bot.<tên-bạn>.workers.dev`.

### Cài bằng trợ lý AI (tùy chọn)
Nếu bạn dùng một trợ lý AI có quyền chạy lệnh trên máy (ví dụ Claude Code), dán đoạn sau cho nó:

> Hãy tải repo https://github.com/ChungkhoanPhaisinh/Entrade-TradingView-Bot về một thư mục mới, đăng nhập Cloudflare bằng `npx wrangler login` (tôi sẽ xác nhận trên trình duyệt), tạo kho KV tên STATE, ghi id vào wrangler.toml, đặt secret ADMIN_KEY bằng một chuỗi ngẫu nhiên dài do bạn sinh rồi **đưa chuỗi đó cho tôi cất** (đừng ghi vào tệp trong repo), sau đó `npx wrangler deploy` và báo địa chỉ Worker. Đừng đổi chế độ sang tiền thật.

Cách này cần máy có Node.js. Nút Deploy ở trên đơn giản hơn.

## Phần B. Dùng trang quản trị

Mở địa chỉ của bot (ví dụ `https://entrade-bot.<tên-bạn>.workers.dev`) và đăng nhập bằng `ADMIN_KEY`.

1. **Tài khoản Entrade:** nhập số điện thoại và mật khẩu Entrade, bấm **Lưu và kiểm tra đăng nhập**. Bot thử đăng nhập ngay và chỉ lưu khi đúng. Mật khẩu được mã hóa trong kho riêng của bạn và không bao giờ hiện lại.
2. **Thử đặt lệnh:** bấm **Thử mua 1 hợp đồng**. Bot đặt một lệnh xa giá thị trường ở tài khoản **demo** rồi hủy ngay. Thấy "Thành công" nghĩa là đường đi từ bot tới Entrade đã thông.
3. **Cài TradingView:** trang hiển thị sẵn địa chỉ webhook và các mẫu nội dung có nút **Copy**. Làm theo 5 bước ghi ngay trên trang:
   - Tạo cảnh báo, sang thẻ **Notifications**, bật **Webhook URL** và dán địa chỉ webhook.
   - Ở ô **Message**, xóa chữ có sẵn và dán một mẫu (mua, bán, đảo chiều, đóng vị thế, hoặc mẫu cho Strategy).
   - Bấm **Create**.

Trên trang còn có: **Tạm dừng bot** (chốt chặn khẩn cấp, bot ngừng nhận lệnh ngay), lịch sử 20 lệnh gần nhất, và nút đổi khóa webhook nếu nghi bị lộ.

## Phần C. Chạy thật (tiền thật)
Mặc định bot ở chế độ **demo**. Chỉ chuyển sau khi demo chạy ổn định:
1. Mục **Chế độ tiền thật** cuối trang quản trị: gõ chữ `TIEN THAT` và nhập lại mật khẩu quản trị.
2. Ở chế độ tiền thật, mọi cảnh báo TradingView đặt lệnh thật. Bắt đầu với khối lượng 1.
3. Muốn quay lại demo: bấm một nút trong cùng mục.

## Nội dung cảnh báo (nếu tự viết)
| Trường | Ý nghĩa |
|---|---|
| `symbol` | `VN30F1M` hoặc mã hợp đồng thật (ví dụ `41I1G9000`) |
| `side` | `buy`/`NB` hoặc `sell`/`NS` |
| `type` | `LO` (mặc định), `MTL`, `ATO`, `ATC`, `MOK`, `MAK`. LO bắt buộc có `price` |
| `volume` | số nguyên từ 1 tới trần `MAX_VOLUME` (mặc định 10) |
| `close_opposite` | `true`: trước khi đặt, đóng vị thế và hủy lệnh chờ **ngược chiều** |
| `action` | `"close"`: đóng vị thế của `symbol` (có thể kèm `"side":"NB"` để chỉ đóng chiều mua) |
| `id` | (tùy chọn) mã cảnh báo, ví dụ `"{{timenow}}"` |

Chống trùng chỉ áp dụng khi cảnh báo có `id`: cùng `id` gửi lại trong `DEDUPE_SECONDS` giây (mặc định 60, tối đa 600) thì bị bỏ qua, để việc TradingView gửi lại không đặt hai lệnh. Không có `id` thì mỗi lần gửi là một tín hiệu mới và luôn được xử lý.

## Bảo mật
- **Hai khóa riêng:** `ADMIN_KEY` để vào trang quản trị; khóa webhook (nằm trong địa chỉ webhook) để TradingView gửi lệnh. Ai có khóa webhook đều đặt lệnh được, nên đừng chia sẻ hay chụp màn hình địa chỉ này.
- Mật khẩu Entrade được mã hóa bằng khóa suy ra từ `ADMIN_KEY`. **Nếu đổi `ADMIN_KEY`, phải nhập lại tài khoản Entrade.**
- Trang quản trị giới hạn đoán sai mật khẩu (5 lần, rồi khóa 15 phút). Muốn chắc hơn, bật thêm Cloudflare Access (miễn phí) cho đường dẫn `/admin`.
- Bot chỉ làm: mua/bán phái sinh và đóng vị thế. Chưa có cắt lỗ/chốt lời, lệnh điều kiện, Telegram, nhiều tài khoản.
- Gói miễn phí của Cloudflare có hạn mức ghi vào kho nhớ mỗi ngày; nếu vượt, dịch vụ có thể ngừng tới hết ngày. Khách vào lệnh dày đặc nên theo dõi.
- Lệnh tiền thật do bạn chịu trách nhiệm. `MAX_VOLUME` chỉ là chốt chặn khi nhập nhầm số lớn.

## Cài bằng lệnh (cho người quen dùng dòng lệnh)
```powershell
git clone https://github.com/ChungkhoanPhaisinh/Entrade-TradingView-Bot
cd Entrade-TradingView-Bot
npx wrangler login
npx wrangler secret put ADMIN_KEY
npx wrangler deploy
```
`wrangler deploy` tự tạo kho nhớ (KV) cho bạn. Nếu bản của bạn báo thiếu id kho, chạy `npx wrangler kv namespace create STATE` rồi dán id vào `wrangler.toml`.

## Tự thử bằng PowerShell (không cần TradingView)
Địa chỉ webhook và khóa lấy từ trang quản trị. Thêm `?wait=1` để thấy kết quả ngay:
```powershell
$url = Read-Host 'Địa chỉ webhook đầy đủ'
Invoke-RestMethod -Method Post -Uri "$url`?wait=1" -Body '{"symbol":"VN30F1M","side":"buy","type":"LO","price":1300,"volume":1}'
```
Không có `?wait=1`, bot trả ngay `202 accepted` rồi đặt lệnh ở nền (vì TradingView chỉ chờ vài giây). Kết quả hiện ở bảng lịch sử trên trang quản trị.

## Kiểm tra mã nguồn
```powershell
npm test
```
