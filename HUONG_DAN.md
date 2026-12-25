# Hướng dẫn cài và dùng bot Entrade cho TradingView

Bot nhận cảnh báo từ TradingView rồi đặt lệnh **phái sinh trên Entrade**. Mỗi người tự cài bot riêng trong tài khoản Cloudflare của mình, nên mật khẩu Entrade chỉ nằm trong tài khoản của chính bạn.

**Xem hướng dẫn từng màn hình, có hình:** [docs/HUONG_DAN_SU_DUNG.md](docs/HUONG_DAN_SU_DUNG.md)

**Chi phí:** dùng gói miễn phí của Cloudflare, không cần thẻ tín dụng (hạn mức có thể đổi, xem trang giá của Cloudflare). TradingView cần gói trả phí mới có webhook và phải bật xác thực hai lớp (2FA).

## Phần A. Cài đặt (khoảng 5 phút, không cần gõ lệnh)

1. Mở trang GitHub của bot và bấm nút **Deploy to Cloudflare**.
2. Đăng nhập (hoặc tạo) tài khoản Cloudflare miễn phí và cho phép kết nối GitHub nếu được hỏi.
3. Form hiện ra **không bắt bạn điền gì quan trọng**: các ô (`MODE`, `MAX_VOLUME`, `DEDUPE_SECONDS`) cứ để mặc định. Mật khẩu quản trị bạn sẽ tự đặt ngay trên trang ở bước sau.
4. Bấm **Deploy** và chờ vài chục giây. Cloudflare báo địa chỉ của bot, dạng `https://entrade-bot.<tên-bạn>.workers.dev`.
5. **Mở địa chỉ đó NGAY** (đừng để lâu) để làm Phần B bên dưới. Người đầu tiên mở trang sẽ là người đặt mật khẩu, nên hãy là bạn.

### Cài bằng trợ lý AI (tùy chọn)
Nếu bạn dùng một trợ lý AI có quyền chạy lệnh trên máy (ví dụ Claude Code), dán đoạn sau cho nó:

> Hãy tải repo https://github.com/ChungkhoanPhaisinh/Entrade-TradingView-Bot về một thư mục mới, đăng nhập Cloudflare bằng `npx wrangler login` (tôi sẽ xác nhận trên trình duyệt), tạo kho KV tên STATE, ghi id vào wrangler.toml, rồi `npx wrangler deploy` và báo địa chỉ Worker. Đừng tự đặt mật khẩu quản trị thay tôi: tôi sẽ mở địa chỉ đó và tự tạo mật khẩu ở lần vào đầu tiên. Đừng đổi chế độ sang tiền thật.

Cách này cần máy có Node.js. Nút Deploy ở trên đơn giản hơn.

## Phần B. Dùng trang quản trị

### Lần đầu vào trang: tạo mật khẩu quản trị
Mở địa chỉ của bot (ví dụ `https://entrade-bot.<tên-bạn>.workers.dev`). Lần đầu, trang hiện màn **Chào mừng** và yêu cầu tạo mật khẩu:
1. Nghĩ một mật khẩu **dài ít nhất 12 ký tự** (một câu dài dễ nhớ là tốt), nhập hai lần rồi bấm **Tạo mật khẩu và vào trang**.
2. **Ghi mật khẩu vào nơi an toàn** (trình quản lý mật khẩu hoặc sổ tay). Quên thì không lấy lại được; cách duy nhất là xóa Worker trong Cloudflare rồi cài lại.
3. Từ lần sau, trang hỏi mật khẩu này để đăng nhập. Đổi mật khẩu ở tab **Nâng cao**, và việc đổi không làm mất tài khoản Entrade đã lưu.

**Nếu trang bắt đăng nhập ngay lần đầu** (bạn chưa từng đặt mật khẩu): có thể người khác đã mở trang trước bạn. Đừng dùng bản cài này, hãy xóa Worker và cài lại, rồi mở trang ngay sau khi cài.

Khi chưa nhập tài khoản Entrade, đầu trang có khung **Bắt đầu nhanh: 3 bước** dẫn bạn đi tiếp.

### Các bước tiếp theo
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

## Phần D. Cập nhật bot lên bản mới
Khi có bản mới, trang quản trị hiện dải **"Có bản mới"** ở đầu trang (tab **Nâng cao**, mục **Cập nhật bot** cũng ghi số phiên bản bạn đang dùng). Cập nhật chỉ cần một nút bấm, không gõ lệnh:
1. Mở repo bot trên GitHub của bạn (repo mà nút Deploy đã tạo trong tài khoản GitHub của bạn), vào tab **Actions**.
2. Lần đầu GitHub có thể hỏi bật workflow: bấm **I understand my workflows, go ahead and enable them**.
3. Chọn **Cập nhật bot** ở cột trái, bấm **Run workflow**, rồi bấm nút xanh **Run workflow**. Chờ dấu tích xanh (khoảng 30 giây).
4. Cloudflare tự build lại bot sau 1 đến 2 phút. Tải lại trang quản trị để thấy số phiên bản mới.

Tài khoản Entrade, khóa webhook, mật khẩu quản trị, giới hạn và nhật ký **không mất** vì nằm trong kho dữ liệu của Cloudflare, không nằm trong mã nguồn. Bạn cũng không phải dán lại địa chỉ webhook vào TradingView.

Muốn tắt việc tự báo bản mới: bỏ tích ở mục **Cập nhật bot** (bot chỉ đọc số phiên bản công khai trên GitHub, không gửi dữ liệu nào của bạn).

**Nếu bạn cài từ bản cũ chưa có mục Actions "Cập nhật bot":** làm một lần bằng lệnh (cần cài sẵn Git), từ sau chỉ cần bấm nút. Chạy trong thư mục trống:
```powershell
git clone https://github.com/<tên-bạn>/<tên-repo-của-bạn> bot-cua-toi
cd bot-cua-toi
git remote add upstream https://github.com/ChungkhoanPhaisinh/Entrade-TradingView-Bot
git fetch upstream
git merge upstream/main --allow-unrelated-histories -X theirs -m "Cập nhật bot"
git checkout HEAD^1 -- wrangler.toml
git commit -m "Giữ wrangler.toml của Worker"
git push origin main
```
Trước khi `push`, mở `wrangler.toml` và kiểm tra dòng `id = "..."` của kho dữ liệu còn nguyên (mất thì bot dùng kho trống).

## Nhiều tài khoản và nhóm (từ bản 1.2.0)
Một bot đặt được lệnh cho nhiều tài khoản Entrade (ví dụ của bạn, vợ, quỹ).
1. Vào tab **Tài khoản**. Tài khoản **Chính** là tài khoản bạn đã nhập ở tab Cài đặt; khách cũ không phải làm gì thêm.
2. Bấm **Thêm tài khoản**: đặt tên gọi (ví dụ `Vợ`), nhập số điện thoại và mật khẩu Entrade. Bot thử đăng nhập trước khi lưu. Mật khẩu được mã hóa và không bao giờ hiện lại.
3. Muốn một cảnh báo đặt cho nhiều tài khoản: ở mục **Nhóm tài khoản**, thêm nhóm (ví dụ `Gia đình`), tích các tài khoản rồi **Lưu các nhóm**.
4. Ở tab **TradingView**, ô **Gửi lệnh cho** cho chọn tài khoản hoặc nhóm; nội dung mẫu tự thêm `"account": "Vợ"` hoặc `"group": "Gia đình"`. Không chọn thì lệnh đi tài khoản Chính, giống trước.

Lưu ý:
- Với nhóm, các tài khoản chạy song song; một tài khoản lỗi (ví dụ thiếu tiền) **không làm các tài khoản khác dừng lại**. Mỗi tài khoản có một dòng riêng trong Nhật ký bot.
- Chế độ demo/tiền thật là **một công tắc chung** cho tất cả tài khoản.
- Gói Cloudflare miễn phí giới hạn số lời gọi ra ngoài mỗi lần chạy nên mỗi nhóm mặc định tối đa **5 tài khoản** (chỉnh ở tab Nâng cao, nhưng nhóm lớn có thể chạy không hết trên gói miễn phí).
- Chống trùng theo `id` tính riêng từng tài khoản.

## Quản lý Avatar (bot của Entrade, từ bản 1.2.0)
Tab **Avatar** cho xem và điều khiển bot Avatar của từng tài khoản ngay trên trang này:
- **Danh sách bot:** chiến thuật, trạng thái, hạn mức lỗ, lãi/lỗ.
- **Dừng & đóng deal:** bot không tự đóng vị thế khi dừng, nên nút này đóng deal đang mở của bot (theo giá thị trường) rồi mới dừng. Entrade chỉ cho dừng bot và rút tiền từ **8h đến 16h** ngày giao dịch; ngoài giờ bot sẽ ở trạng thái "đang dừng", thử lại sau.
- **Chạy bot / chạy lại chiến thuật:** chọn chiến thuật đã tạo trên Entrade, nhập hạn mức lỗ và số tiền nạp. Tiểu khoản của bot mới chưa có tiền nên bot chuyển tiền từ tiểu khoản chính sang.
- **Nạp / rút tiền** giữa tiểu khoản chính và bot.
- Chỉ thao tác với bot cùng môi trường với chế độ của bot (demo hoặc tiền thật). Ở tiền thật phải nhập lại mật khẩu quản trị, và gõ `TIEN THAT` khi chạy bot mới. Hạn mức lỗ chỉ là ngưỡng để bot tự dừng, lỗ thực tế có thể lớn hơn khi giá chạy nhanh.
- Việc tạo hoặc sửa chiến thuật vẫn làm trên Entrade.
- Hãy thử trên **demo** trước. Mỗi thao tác Avatar được ghi vào Nhật ký bot.

## Đăng nhập sẵn lúc 8h30 (tùy chọn, từ bản 1.3.0)
Token đăng nhập Entrade chỉ có hạn khoảng 8 giờ. Bot **tự đăng nhập lại khi cần**, nên bạn không phải làm gì; chỉ là cảnh báo đầu tiên mỗi sáng sẽ chậm hơn khoảng 1 giây. Nếu muốn lệnh đầu tiên nhanh hơn, vào tab **Nâng cao**, tích **Đăng nhập sẵn lúc 8h30 sáng các ngày trong tuần**. Cloudflare sẽ đánh thức bot lúc 8h30 (giờ Việt Nam, thứ Hai đến thứ Sáu) để đăng nhập sẵn mọi tài khoản; kết quả ghi vào **Nhật ký bot** (nếu mật khẩu Entrade đã đổi, bạn thấy lỗi ngay buổi sáng thay vì lúc có lệnh). Bot đang tạm dừng thì không đăng nhập sẵn. Tối đa 10 tài khoản mỗi lần (giới hạn gói miễn phí). Bản cài cũ cần cập nhật lên 1.3.0 mới có lịch này.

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
| `account` | (tùy chọn) tên tài khoản Entrade nhận lệnh, ví dụ `"Vợ"`. Không ghi thì dùng tài khoản **Chính** |
| `group` | (tùy chọn) tên nhóm tài khoản: đặt lệnh cho tất cả tài khoản trong nhóm. Không dùng chung với `account` |

Chống trùng chỉ áp dụng khi cảnh báo có `id`: cùng `id` gửi lại trong `DEDUPE_SECONDS` giây (mặc định 60, tối đa 600) thì bị bỏ qua, để việc TradingView gửi lại không đặt hai lệnh. Không có `id` thì mỗi lần gửi là một tín hiệu mới và luôn được xử lý.

## Bảo mật
- **Hai khóa riêng:** mật khẩu quản trị để vào trang; khóa webhook (nằm trong địa chỉ webhook) để TradingView gửi lệnh. Ai có khóa webhook đều đặt lệnh được, nên đừng chia sẻ hay chụp màn hình địa chỉ này.
- Mật khẩu Entrade được mã hóa trong kho riêng của bạn và không bao giờ hiện lại trên trang. Khóa mã hóa nằm cùng tài khoản Cloudflare của bạn, nên hãy giữ tài khoản Cloudflare an toàn (bật xác thực hai lớp).
- Người dùng nâng cao có thể thay vì đặt mật khẩu trên trang, đặt secret `ADMIN_KEY` (từ 12 ký tự) trong Cloudflare; khi có secret này thì nó được ưu tiên, và đổi `ADMIN_KEY` thì phải nhập lại tài khoản Entrade.
- Trang quản trị giới hạn đoán sai mật khẩu (5 lần, rồi khóa 15 phút). Muốn chắc hơn, bật thêm Cloudflare Access (miễn phí) cho đường dẫn `/admin`.
- Bot chỉ làm: mua/bán phái sinh và đóng vị thế. Chưa có cắt lỗ/chốt lời, lệnh điều kiện, Telegram. Avatar chỉ điều khiển bot đã có (không tạo/sửa chiến thuật).
- Gói miễn phí của Cloudflare có hạn mức ghi vào kho nhớ mỗi ngày; nếu vượt, dịch vụ có thể ngừng tới hết ngày. Khách vào lệnh dày đặc nên theo dõi.
- Lệnh tiền thật do bạn chịu trách nhiệm. `MAX_VOLUME` chỉ là chốt chặn khi nhập nhầm số lớn.

## Cài bằng lệnh (cho người quen dùng dòng lệnh)
```powershell
git clone https://github.com/ChungkhoanPhaisinh/Entrade-TradingView-Bot
cd Entrade-TradingView-Bot
npx wrangler login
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
