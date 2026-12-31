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
- Gói Cloudflare miễn phí cho khoảng **50 lời gọi ra ngoài** mỗi lần chạy. Từ bản 1.4.0, bot nhớ sẵn phiên đăng nhập, danh sách mã hợp đồng và gói vay, nên mỗi tài khoản thường chỉ tốn **1 lời gọi** (đặt lệnh). Dữ liệu nhớ hết hạn (hoặc bạn bấm "Làm mới dữ liệu Entrade") thì lệnh đầu tiên tốn khoảng 4 lời gọi mỗi tài khoản; bật đóng vị thế ngược chiều thì tốn thêm vài lời gọi. Vì vậy mỗi nhóm mặc định tối đa **8 tài khoản** (chỉnh ở tab Nâng cao; nhóm lớn hơn có thể chạy không hết trên gói miễn phí).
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

## Dữ liệu Entrade được nhớ sẵn (từ bản 1.4.0)
Để nhanh và đỡ tốn lời gọi, bot nhớ: phiên đăng nhập (khoảng 8 giờ), danh sách mã hợp đồng (12 giờ), gói vay của từng tài khoản (24 giờ). Nếu bật **Đăng nhập sẵn lúc 8h30**, bot nạp sẵn tất cả những thứ này mỗi sáng. Bạn thường không phải làm gì. Chỉ khi bạn **đổi gói vay** hoặc Entrade **đổi mã hợp đồng** mà lệnh bị từ chối thì vào tab **Nâng cao**, bấm **Làm mới dữ liệu Entrade**. Khi Entrade từ chối một lệnh, bot cũng tự xóa dữ liệu nhớ để lệnh kế tiếp lấy mới (bot không tự đặt lại lệnh bị từ chối).

## Chỉ đặt lệnh trong phiên khớp lệnh liên tục (tùy chọn, từ bản 1.4.0)
Để tránh tín hiệu TradingView gửi nhầm giờ (ví dụ vào phiên ATO, ATC hoặc ngoài giờ), vào tab **Nâng cao**, mục **Giới hạn an toàn**, tích **Chỉ đặt lệnh trong phiên khớp lệnh liên tục**, rồi bấm **Lưu**. Khi bật:
- Lệnh đặt mới chỉ được nhận từ **9h00 đến 14h30, thứ Hai đến thứ Sáu** (giờ Việt Nam). Ngoài khung này bot **không gửi gì lên Entrade**, ghi vào Nhật ký bot lý do "Đã chặn: đang phiên ATO/ATC/ngoài giờ", và TradingView nhận mã lỗi 422.
- Lệnh **đóng vị thế** (`action=close`) vẫn chạy bình thường, vì Entrade tự xử lý việc đóng.
- Bot chỉ dựa vào giờ và thứ trong tuần, **không biết ngày nghỉ lễ** (ngày lễ sàn đóng cửa nên lệnh vẫn bị sàn từ chối).
- Ở tiền thật, đổi tùy chọn này cần nhập lại mật khẩu quản trị. Mặc định tắt.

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

## Báo Telegram, chốt chặn và nhật ký lưu trữ (bản 1.4.0)

**Báo qua Telegram** (tab Nâng cao): tạo bot bằng @BotFather, dán token và Chat ID, bấm "Kết nối Telegram" (bot gửi một tin thử). Mặc định chỉ báo khi lệnh **lỗi hoặc bị chặn**; có thể chọn báo mọi lệnh, hoặc kèm vị thế đang mở. Mỗi tín hiệu chỉ một tin dù gửi cho cả nhóm. Trường hợp đã **đóng vị thế ngược chiều nhưng đặt lệnh mới lỗi**, tin báo ghi rõ để bạn vào Entrade xử lý ngay. Token được mã hóa và không hiển thị lại.

**Chặn địa chỉ lạ**: bật "Chỉ nhận cảnh báo từ địa chỉ IP của TradingView" (4 địa chỉ TradingView công bố: 52.89.214.238, 34.212.75.30, 54.218.53.128, 52.32.178.7). IP khác bị chặn (HTTP 403) và ghi nhật ký. Khi tự thử từ máy mình, thêm IP của bạn vào ô "Địa chỉ IP cho phép thêm". Bot không tự biết ngày lễ: tự thêm **ngày nghỉ** (năm-tháng-ngày) để chặn lệnh đặt mới; lệnh đóng vị thế vẫn chạy.

**Lời gọi ra ngoài mỗi lần chạy**: tab Nâng cao hiện số lời gọi lần gần nhất, nhiều nhất trong ngày và từ trước tới nay so với giới hạn 50 của gói Cloudflare miễn phí. Từ 80% trở lên bot kèm cảnh báo trong tin Telegram.

**Nhật ký lưu trữ**: ngoài 200 mục xem nhanh, mọi tín hiệu được lưu theo ngày (tối đa 400 ngày). Tab Nhật ký, mục "Nhật ký lưu trữ": chọn khoảng ngày để xem hoặc tải CSV. Lưu ý: mỗi tín hiệu tốn thêm 1 lần ghi KV (gói miễn phí cho khoảng 1000 lần ghi mỗi ngày).

**Hỗ trợ**: tab Hỗ trợ có kênh Zalo tác giả (https://zalo.me/84936316128) và mã QR mời cà phê.

## Dùng thêm tài khoản DNSE (OpenAPI) - bản 1.5.0

Bot đặt lệnh phái sinh được cho **tài khoản DNSE** bên cạnh Entrade. Hai sàn dùng chung webhook, nhóm tài khoản, chống trùng, giới hạn an toàn, Telegram và nhật ký.

**Chuẩn bị:** trên web DNSE, mục LightSpeed API, tạo API Key và Secret. DNSE có hai môi trường với hai bộ khóa riêng: **Sandbox** (thử nghiệm, lệnh giả lập) và **Production** (tiền thật). Bắt đầu bằng Sandbox.

**Thêm tài khoản:** tab Tài khoản, mục "Thêm tài khoản DNSE". Nhập tên gọi, khóa Sandbox (và khóa Production nếu muốn). Số tiểu khoản phái sinh và mã gói vay không bắt buộc: để trống bot tự tìm, nếu lỗi thì nhập tay. Bấm "Thử kết nối" để kiểm tra khóa.

**Quy tắc an toàn:** mỗi tài khoản có chế độ riêng. Tài khoản mới luôn ở **demo** (DNSE: Sandbox, khóa Sandbox). Chỉ khi bạn bấm **Bật tiền thật** trên thẻ của đúng tài khoản đó (gõ TIEN THAT và nhập lại mật khẩu) bot mới dùng Production với khóa Production. Thiếu khóa của chế độ đang chọn thì báo lỗi, không bao giờ tự rơi sang môi trường kia.

**OTP mỗi ngày (chỉ ở tiền thật):** với tài khoản đang demo, DNSE Sandbox có OTP mặc định nên bot tự xử lý, bạn không phải nhập. Khi tài khoản chuyển sang tiền thật, khác Entrade, DNSE cần mã OTP để cấp "trading token" dùng khoảng 8 giờ. Mỗi tài khoản dùng **một** loại OTP, đúng loại bạn đã đăng ký với DNSE (OTP email hoặc Smart OTP); bot không đổi được loại này, muốn đổi phải làm với DNSE rồi sửa lại tài khoản ở đây. Có hai cách nhập mã:
1. **Trang quản trị (ưu tiên):** tab Tài khoản, mục "OTP DNSE hôm nay": nếu dùng OTP email thì bấm **Gửi OTP về email** rồi dán mã vào ô; nếu dùng Smart OTP thì mở ứng dụng DNSE lấy mã. Bấm "Dùng mã này".
2. **Telegram:** tab Nâng cao, tick "Cho phép nhắn OTP DNSE cho bot Telegram". Sau đó nhắn cho bot: `/otp` (chỉ với OTP email: DNSE gửi mã về email) rồi `/otp 123456`. Có nhiều tài khoản DNSE thì thêm tên phía sau, ví dụ `/otp 123456 DNSE chính`. Bot chỉ nhận từ đúng Chat ID của bạn, tự xóa tin chứa mã sau khi dùng. Nên dùng cuộc trò chuyện riêng với bot.

Nếu bật "Đăng nhập sẵn 8h30", sáng nào tài khoản DNSE chưa có OTP bot sẽ tự nhờ DNSE gửi OTP email và nhắn Telegram nhắc bạn. Chưa có OTP mà tín hiệu TradingView tới thì bot từ chối, ghi nhật ký và báo Telegram; bot **không** xếp hàng lệnh chờ.

**Gửi tín hiệu cho DNSE:** thêm `"account":"tên tài khoản"` (hoặc `"group"`) vào JSON như Entrade. Một nhóm có thể gồm cả tài khoản Entrade và DNSE.

**Chưa hỗ trợ cho DNSE:** tab Theo dõi (chỉ liệt kê tài khoản Entrade), tab Avatar và nút lệnh thử tự động (dùng "Thử mẫu" hoặc gửi từ TradingView trên Sandbox). Bot chỉ đặt lệnh và đóng vị thế **phái sinh** trên DNSE.

**Lưu ý:** phần DNSE được viết theo tài liệu OpenAPI và kiểm tra bằng dữ liệu giả; hãy thử kỹ trên Sandbox trước khi dùng Production.

**Nhiều tài khoản DNSE:** mỗi tài khoản có OTP riêng, nên tab DNSE có một thẻ OTP riêng cho từng tài khoản (ghi rõ tên, loại OTP, trạng thái "đã có OTP đến mấy giờ"). Trên Telegram, có nhiều tài khoản thì bắt buộc gõ tên tài khoản sau mã, ví dụ `/otp 123456 DNSE chính`, và bot trả lời mã vừa dùng cho tài khoản nào.

## Tab Tài khoản gộp, bật/tắt sàn, tiền thật theo từng tài khoản (bản 1.5.0)

- **Tab Tài khoản** (tab đầu tiên) gộp phần cài đặt cũ: chọn sàn bạn dùng (Entrade, DNSE hoặc cả hai), thêm tài khoản, nhóm, OTP DNSE.
- **Chỉ dùng một sàn?** Bỏ tick sàn còn lại ở "Sàn đang dùng". Tài khoản đã lưu không bị xóa, bot chỉ ngừng dùng sàn đó; tín hiệu gửi cho tài khoản của sàn đã tắt bị từ chối kèm lý do.
- **Mỗi tài khoản một nhãn chế độ:** DEMO/SANDBOX màu xanh, TIỀN THẬT màu đỏ, ghi rõ sàn. Bật hoặc tắt tiền thật bằng nút trên thẻ của tài khoản đó; hộp xác nhận ghi rõ tên và sàn. Các tab TradingView, Theo dõi, Avatar đều ghi nhãn này cạnh tên tài khoản. Không còn công tắc Demo/Tiền thật chung; đầu trang chỉ có dòng tóm tắt.
- Khách cũ không phải làm lại gì: tài khoản Entrade cũ vẫn chạy như trước.
- Khung "Bắt đầu nhanh" có thể tắt bằng dấu ✕ và hiện lại bằng liên kết bên dưới.
