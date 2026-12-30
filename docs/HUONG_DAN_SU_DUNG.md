# Hướng dẫn sử dụng chi tiết (có hình)

Tài liệu này đi qua **từng màn hình** của trang quản trị bot. Cài đặt lần đầu (nút Deploy to Cloudflare) xem [HUONG_DAN.md](../HUONG_DAN.md).

> Các ảnh dưới đây chụp từ bản **1.2.x** với **dữ liệu giả** (số điện thoại, khóa webhook và mật khẩu trong ảnh đều không có thật). Giao diện thật của bạn có thể khác đôi chút.

**Mục lục**
1. [Lần đầu vào trang: tạo mật khẩu](#1-lần-đầu-vào-trang-tạo-mật-khẩu)
2. [Đăng nhập](#2-đăng-nhập)
3. [Tab Cài đặt: nhập tài khoản Entrade và thử](#3-tab-cài-đặt)
4. [Tab TradingView: lấy địa chỉ webhook và nội dung cảnh báo](#4-tab-tradingview)
5. [Tab Theo dõi: tài sản, vị thế, sổ lệnh](#5-tab-theo-dõi)
6. [Tab Tài khoản: nhiều tài khoản và nhóm](#6-tab-tài-khoản-nhiều-tài-khoản-và-nhóm)
7. [Tab Avatar: quản lý bot Avatar](#7-tab-avatar)
8. [Tab Nhật ký bot](#8-tab-nhật-ký-bot)
9. [Tab Nâng cao: cập nhật, mật khẩu, giới hạn, tiền thật](#9-tab-nâng-cao)
10. [Dùng trên điện thoại](#10-dùng-trên-điện-thoại)
11. [Quy trình khuyến nghị và lỗi thường gặp](#11-quy-trình-khuyến-nghị-và-lỗi-thường-gặp)

---

## 1. Lần đầu vào trang: tạo mật khẩu
Sau khi cài xong, mở địa chỉ bot của bạn (dạng `https://entrade-bot.<tên-bạn>.workers.dev`). **Hãy mở ngay sau khi cài**: người mở trang đầu tiên là người đặt mật khẩu.

![Màn hình chào mừng](images/01-chao-mung.png)

1. Nhập mật khẩu quản trị mới (ít nhất 12 ký tự; một câu dài dễ nhớ là tốt) và nhập lại lần hai.
2. Bấm **Tạo mật khẩu và vào trang**.
3. **Ghi mật khẩu vào nơi an toàn.** Quên thì không lấy lại được; cách duy nhất là xóa Worker rồi cài lại.

Nếu trang bắt đăng nhập ngay lần đầu (bạn chưa từng đặt mật khẩu), có thể người khác đã đặt trước: đừng dùng bản cài này, hãy xóa Worker và cài lại.

Vào được rồi, đầu trang có khung **Bắt đầu nhanh: 3 bước** (chỉ hiện khi chưa nhập tài khoản Entrade):

![Bắt đầu nhanh](images/02-bat-dau-nhanh.png)

## 2. Đăng nhập
Từ lần sau, trang hỏi mật khẩu quản trị. Nhập sai quá 5 lần sẽ bị khóa 15 phút.

![Đăng nhập](images/03-dang-nhap.png)

Phía trên cùng luôn có hai huy hiệu cho biết trạng thái:
- **DEMO (giả lập)** hoặc **TIỀN THẬT**: bot đang đặt lệnh ở đâu.
- **ĐANG CHẠY** hoặc **ĐANG TẠM DỪNG**: nút **Tạm dừng bot** là chốt chặn khẩn cấp, bot ngừng nhận lệnh ngay.

## 3. Tab Cài đặt
![Tab Cài đặt](images/04-cai-dat.png)

**Bước 1 - Tài khoản Entrade:** nhập số điện thoại và mật khẩu đăng nhập Entrade, bấm **Lưu và kiểm tra đăng nhập**. Bot thử đăng nhập ngay và chỉ lưu khi đúng. Mật khẩu được mã hóa và không bao giờ hiện lại. Nút **Kiểm tra lại tài khoản đã lưu** dùng khi muốn thử lại.

**Bước 2 - Kiểm tra đường truyền (demo):** bấm **Thử mua 1 hợp đồng** (hoặc **Thử bán**). Bot đặt một lệnh nằm xa giá thị trường ở tài khoản **demo** rồi hủy ngay, không để lại vị thế. Thấy "thành công" nghĩa là đường đi từ bot tới Entrade đã thông. Trong phiên ATO/ATC sàn không cho hủy lệnh, khi đó bot báo lệnh còn chờ để bạn tự hủy.

## 4. Tab TradingView
Đây là nơi lấy hai thứ cần dán vào TradingView.

![Tab TradingView, gửi lệnh cho một nhóm](images/06-tradingview-nhom.png)

1. **Webhook URL:** bấm **Copy**. Địa chỉ có khóa bí mật nên **đừng chia sẻ hay chụp màn hình**. Nghi bị lộ thì bấm **Đổi khóa** (sau đó phải dán lại địa chỉ mới vào TradingView).
2. **Message:**
   - **Gửi lệnh cho:** chọn một tài khoản hoặc một nhóm (xem [mục 6](#6-tab-tài-khoản-nhiều-tài-khoản-và-nhóm)). Nội dung mẫu tự thêm dòng `"account"` hoặc `"group"`. Không chọn thì lệnh đi tài khoản **Chính**.
   - Điền **Mã hợp đồng** (ví dụ `VN30F1M`) và **Khối lượng**.
   - Chọn mẫu: **Strategy (khuyên dùng)**, **Mua**, **Bán**, **Mua, đóng vị thế bán**, **Bán, đóng vị thế mua**, **Đóng vị thế**. Bên phải có giải thích bằng lời "khi cảnh báo chạy, bot sẽ làm gì".
   - Bấm **Copy nội dung**.
3. **Thử ngay trên tài khoản demo:** bot đặt đúng nội dung mẫu như TradingView sẽ gửi, nhưng chỉ ở demo. Lệnh này đặt thật trên tài khoản demo (có thể khớp và tạo vị thế demo). Với nhóm, bot thử lần lượt từng tài khoản.

Cài trên TradingView (5 bước ghi sẵn ở khung bên phải):
1. Mở biểu đồ, nhấn **Alt + A** (Tạo cảnh báo).
2. Chọn **Condition** (chỉ báo/chiến lược) và **Expiration** (cảnh báo hết hạn thì bot ngừng nhận tín hiệu).
3. Thẻ **Notifications**: bật **Webhook URL**, dán địa chỉ ở bước 1.
4. Ô **Message**: xóa chữ có sẵn, dán nội dung ở bước 2.
5. Bấm **Create**.

Cần TradingView gói trả phí và đã bật xác thực hai lớp (2FA) mới dùng được webhook.

Ví dụ nội dung tự viết, đặt lệnh cho riêng tài khoản "Vợ":
```json
{ "symbol": "VN30F1M", "side": "buy", "type": "MTL", "volume": 1, "account": "Vợ" }
```
Bảng đầy đủ các trường có trong [HUONG_DAN.md](../HUONG_DAN.md#nội-dung-cảnh-báo-nếu-tự-viết).

## 5. Tab Theo dõi
Chỉ đọc, không đặt lệnh. Có ô chọn tài khoản ở đầu thẻ.

![Tab Theo dõi](images/07-theo-doi.png)

- **Tài sản:** tài sản ròng (NAV), tiền khả dụng, ký quỹ đang dùng, lãi/lỗ đã chốt trong ngày.
- **Vị thế (deal):** mỗi vị thế một thẻ: mua/bán (Long/Short), mã hợp đồng, lãi/lỗ chưa chốt (đã trừ phí, thuế) kèm % so với tiền cọc, giá vốn, giá hòa vốn, giá hiện tại, khối lượng mở/tổng, khối lượng đã chốt, tiền cọc, tỷ lệ cọc và phí thuế ước tính. Cuối danh sách có tổng lãi/lỗ các vị thế đang mở.
- **Sổ lệnh gần đây:** lệnh mới nhất và trạng thái (đã khớp, chờ khớp, từ chối...).
- **Làm mới** để tải lại.

## 6. Tab Tài khoản: nhiều tài khoản và nhóm
Một bot đặt được lệnh cho nhiều tài khoản Entrade (của bạn, người nhà, quỹ...).

![Tab Tài khoản](images/08-tai-khoan.png)

**Thêm tài khoản phụ** (khung bên phải):
1. **Tên gọi:** tên ngắn để ghi trong cảnh báo, ví dụ `Vợ`, `Quỹ A`.
2. Nhập số điện thoại và mật khẩu Entrade. **Mã gói vay** có thể để trống (bot tự chọn).
3. Bấm **Lưu và kiểm tra đăng nhập**. Bot đăng nhập thử trước, đúng mới lưu. Ở chế độ tiền thật phải nhập lại mật khẩu quản trị.

Trên mỗi dòng: **Thử đăng nhập** (kiểm tra tài khoản còn dùng được), **Sửa** (để trống mật khẩu nếu không đổi), **Xóa** (tài khoản cũng tự rút khỏi mọi nhóm). Tài khoản **Chính** là tài khoản bạn nhập ở tab Cài đặt.

**Nhóm tài khoản** (khung bên dưới): bấm **Thêm nhóm**, đặt tên (ví dụ `Gia đình`), tích các tài khoản thuộc nhóm rồi **Lưu các nhóm**. Sau đó ở tab TradingView chọn "Nhóm: Gia đình" là một cảnh báo đặt lệnh cho tất cả.

Cần biết:
- Các tài khoản trong nhóm chạy **song song**; một tài khoản lỗi (ví dụ thiếu tiền) **không làm các tài khoản khác dừng**. Mỗi tài khoản có một dòng riêng trong Nhật ký.
- Mỗi nhóm tối đa **8 tài khoản** mặc định (gói Cloudflare miễn phí cho khoảng 50 lời gọi ra ngoài mỗi lần chạy; bot nhớ sẵn phiên, mã hợp đồng, gói vay nên mỗi tài khoản thường chỉ tốn 1 lời gọi); chỉnh ở tab Nâng cao.
- Chế độ demo/tiền thật là **một công tắc chung** cho mọi tài khoản.
- Một cảnh báo chỉ dùng `account` **hoặc** `group`, không dùng cả hai.

## 7. Tab Avatar
Quản lý **bot Avatar của Entrade** ngay trên trang này (chọn tài khoản ở ô đầu thẻ).

![Tab Avatar](images/09-avatar.png)

- **Tóm tắt:** số bot đang chạy, tổng lãi/lỗ, tổng hạn mức lỗ. Có dải báo đang trong hay ngoài giờ 8h-16h (giờ dừng bot, rút tiền).
- **Danh sách bot:** mỗi bot một thẻ gồm tên chiến thuật, trạng thái, lãi/lỗ cỡ lớn, thanh **đã dùng bao nhiêu % hạn mức lỗ** (xanh, vàng, đỏ), số tín hiệu, ngày chạy, tiểu khoản. Bot đang chạy xếp trước, bot đã dừng xếp sau.
- **Dừng & đóng deal:** Avatar không tự đóng vị thế khi dừng, nên nút này đóng deal đang mở của bot (theo giá thị trường) rồi mới dừng. Entrade chỉ cho dừng bot và rút tiền **8h đến 16h** ngày giao dịch; ngoài giờ bot ở trạng thái "đang dừng", hãy thử lại sau.
- **Nạp tiền / Rút tiền:** bấm nút để mở khung nhập số tiền ngay trong thẻ (có nút chọn nhanh 1, 5, 10 triệu), rồi bấm Xác nhận. Chuyển tiền giữa tiểu khoản chính và tiểu khoản của bot (chỉ bot của bạn, đúng môi trường hiện tại).
- **Chạy lại chiến thuật này:** chọn sẵn chiến thuật của bot cũ vào khung bên dưới.
- **Chạy bot mới / triển khai lại:** chọn chiến thuật (đã tạo trên Entrade), nhập **hạn mức lỗ** và **số tiền nạp vào bot** (bot mới chưa có tiền, bot chuyển từ tiểu khoản chính sang), bấm **Chạy bot**.

Lưu ý quan trọng:
- Chỉ thao tác được với bot **cùng môi trường** với chế độ hiện tại (demo hoặc tiền thật).
- Ở **tiền thật**: phải nhập lại mật khẩu quản trị, và gõ `TIEN THAT` khi chạy bot mới.
- **Hạn mức lỗ chỉ là ngưỡng** để bot tự dừng; lỗ thực tế có thể lớn hơn khi giá chạy nhanh.
- Tạo/sửa chiến thuật vẫn làm trên Entrade.
- Hãy thử trên **demo** trước. Mỗi thao tác Avatar được ghi vào Nhật ký bot.

## 8. Tab Nhật ký bot
![Tab Nhật ký bot](images/10-nhat-ky.png)

Đầu trang có số liệu tóm tắt (tín hiệu, thành công, lỗi, tổng mua/bán). Mỗi tín hiệu là một thẻ, nhóm theo ngày: nhãn **MUA** (xanh), **BÁN** (đỏ), **ĐÓNG**, **AVATAR**, **ĐĂNG NHẬP**; tiêu đề cho biết số hợp đồng và mã; thẻ nhỏ cho biết loại lệnh và giá (ví dụ "Giới hạn (LO) @ 1.312"), chế độ và **tài khoản**; dòng ghi chú cho biết mã lệnh, đã đóng bao nhiêu vị thế ngược chiều; lỗi hiện trong khung đỏ (ví dụ "Không đủ sức mua"). Bấm **Chi tiết** để xem đầy đủ, kể cả mã cảnh báo (`id`). Có thể lọc theo tài khoản. Lọc theo **Hôm nay / 7 ngày / 30 ngày / Tất cả / Chỉ lỗi**. Mục **Dọn nhật ký** xóa nhật ký cũ hơn N ngày hoặc xóa hết khi đầy (không ảnh hưởng lệnh đã đặt trên Entrade). Nhật ký giữ tối đa 200 mục gần nhất.

## 9. Tab Nâng cao
![Tab Nâng cao](images/11-nang-cao.png)

- **Cập nhật bot:** cho biết phiên bản đang dùng và có bản mới không. Cập nhật bằng một nút trên GitHub (tab Actions, workflow **Cập nhật bot**, bấm **Run workflow**). Tài khoản, khóa webhook, mật khẩu và nhật ký **không mất**. Chi tiết: [HUONG_DAN.md, Phần D](../HUONG_DAN.md#phần-d-cập-nhật-bot-lên-bản-mới).
- **Dữ liệu Entrade đã nhớ** (từ bản 1.4.0): nút "Làm mới dữ liệu Entrade" xóa phiên mã hợp đồng và gói vay bot đã nhớ; chỉ cần bấm sau khi đổi gói vay hoặc khi Entrade đổi mã hợp đồng.
- **Chỉ đặt lệnh trong phiên khớp lệnh liên tục** (từ bản 1.4.0, tùy chọn, nằm trong thẻ Giới hạn an toàn): bật thì lệnh đặt mới chỉ được nhận 9h00-14h30 thứ Hai đến thứ Sáu. Tín hiệu vào ATO, ATC hoặc ngoài giờ bị chặn và ghi vào Nhật ký. Lệnh đóng vị thế vẫn chạy. Bot không biết ngày nghỉ lễ.
- **Đăng nhập sẵn lúc 8h30** (từ bản 1.3.0, tùy chọn): token Entrade chỉ sống khoảng 8 giờ; bot vẫn tự đăng nhập khi cần, nhưng bật ô này thì bot đăng nhập trước các tài khoản lúc 8h30 sáng thứ Hai đến thứ Sáu để lệnh đầu tiên trong ngày nhanh hơn. Kết quả ghi ở Nhật ký bot.
- **Mật khẩu quản trị:** đổi mật khẩu (không ảnh hưởng tài khoản Entrade đã lưu).
- **Giới hạn an toàn:** trần khối lượng mỗi lệnh (mặc định 10), cửa sổ chống trùng khi cảnh báo có `id` (mặc định 60 giây), số tài khoản tối đa một nhóm (mặc định 8). Tín hiệu vượt giới hạn bị từ chối và ghi vào Nhật ký. Ở tiền thật, đổi giới hạn cần nhập lại mật khẩu.
- **Chế độ tiền thật:** gõ `TIEN THAT` và nhập lại mật khẩu quản trị để chuyển. Chỉ chuyển sau khi demo đã chạy ổn định, và **bắt đầu với khối lượng 1**. Muốn quay lại demo, bấm nút trong cùng mục.

## 10. Dùng trên điện thoại
Trang quản trị dùng được trên điện thoại: mở cùng địa chỉ bot, các thẻ xếp thành một cột, hàng tab vuốt ngang được.

| TradingView | Avatar |
|---|---|
| ![TradingView trên điện thoại](images/12-dien-thoai-tradingview.png) | ![Avatar trên điện thoại](images/13-dien-thoai-avatar.png) |

## 11. Quy trình khuyến nghị và lỗi thường gặp
**Quy trình an toàn:**
1. Giữ chế độ **demo**. Nhập tài khoản, bấm **Thử mua 1 hợp đồng**.
2. Dán cảnh báo vào TradingView, bấm **Thử ngay trên tài khoản demo**, xem kết quả ở tab **Theo dõi** và **Nhật ký bot**.
3. Cho chạy demo một thời gian. Nếu dùng nhiều tài khoản, thử `account` rồi mới thử `group`.
4. Chuyển **tiền thật** với khối lượng 1, tăng dần.

**Lỗi thường gặp:**
| Triệu chứng | Nguyên nhân và cách xử lý |
|---|---|
| Nhật ký ghi "Đã chặn: đang phiên ATO/ATC/ngoài giờ" | Bạn đang bật "chỉ đặt lệnh trong phiên khớp lệnh liên tục". Tắt ở tab Nâng cao nếu muốn đặt lệnh ngoài 9h00-14h30. |
| Nhật ký ghi "vượt trần khối lượng" | `volume` lớn hơn trần ở tab Nâng cao. Giảm khối lượng trong cảnh báo hoặc nâng trần (cẩn thận). |
| "Không có tài khoản/nhóm tên ..." | Tên trong `account`/`group` không khớp tên ở tab Tài khoản. Kiểm tra chính tả, dấu. |
| TradingView báo gửi webhook lỗi | Dán lại địa chỉ webhook (có thể đã bấm Đổi khóa); kiểm tra nội dung là JSON hợp lệ. |
| Lệnh không khớp, báo thiếu tiền | Tài khoản không đủ sức mua; với nhóm, chỉ tài khoản đó lỗi, các tài khoản khác vẫn chạy. |
| Dừng bot Avatar báo "đang chờ dừng" | Ngoài 8h-16h hoặc còn vị thế; thử lại trong giờ giao dịch. |
| Bot không nhận cảnh báo | Kiểm tra huy hiệu **ĐANG TẠM DỪNG**, cảnh báo TradingView còn hạn (Expiration), TradingView đã bật 2FA. |
| Quên mật khẩu quản trị | Không lấy lại được: xóa Worker trong Cloudflare và cài lại. |
