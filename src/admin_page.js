// Giao diện trang quản trị (một trang HTML tự chứa, không tải gì từ bên ngoài).
// Lưu ý khi sửa: không dùng dấu ` hay ${ bên trong, vì chuỗi này nằm trong template literal.

export const PAGE_HTML = String.raw`<!doctype html>
<html lang="vi">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex,nofollow">
<title>Bot Entrade – Quản trị</title>
<style>
  :root { --bg:#f5f5f5; --card:#fff; --ink:#333; --mute:#6c6d6d; --line:#e3e3e3; --pri:#91121c; --pri2:#760e16; --soft:#fbeeee; --ok:#1a7f37; --bad:#c62828; --warn:#b26a00; }
  * { box-sizing:border-box; }
  body { margin:0; font:14px/1.5 "Be Vietnam Pro",system-ui,-apple-system,"Segoe UI",Roboto,sans-serif; background:var(--bg); color:var(--ink); }
  .wrap { max-width:1040px; margin:0 auto; padding:0 16px 16px; }
  .bar { background:#fff; border-bottom:1px solid var(--line); }
  .bar .in { max-width:1040px; margin:0 auto; padding:10px 16px; display:flex; align-items:center; gap:10px; flex-wrap:wrap; justify-content:space-between; }
  .brand { display:flex; align-items:center; gap:8px; font-weight:700; font-size:16px; }
  .dot { width:12px; height:12px; border-radius:50%; background:var(--pri); display:inline-block; }
  .row { display:flex; gap:8px; flex-wrap:wrap; align-items:center; }
  .tabs { display:flex; gap:4px; margin:12px 0; border-bottom:1px solid var(--line); }
  .tab { border:0; background:none; padding:9px 16px; font:inherit; font-weight:600; color:var(--mute); cursor:pointer; border-bottom:3px solid transparent; margin-bottom:-1px; border-radius:0; }
  .tab.on { color:var(--pri); border-bottom-color:var(--pri); }
  .grid { display:grid; grid-template-columns:minmax(0,1.35fr) minmax(0,1fr); gap:14px; align-items:start; }
  @media (max-width:860px) { .grid { grid-template-columns:1fr; } }
  .card { background:var(--card); border:1px solid var(--line); border-radius:16px; padding:16px 18px; }
  .card + .card { margin-top:14px; }
  .grid > .card + .card { margin-top:0; }
  .grid > div > .card + .card { margin-top:14px; }
  h1 { font-size:20px; margin:0 0 4px; }
  h2 { font-size:15px; margin:0 0 8px; display:flex; align-items:center; gap:8px; }
  .mute { color:var(--mute); font-size:13px; }
  .num { display:inline-flex; width:22px; height:22px; align-items:center; justify-content:center; border-radius:50%; background:var(--pri); color:#fff; font-size:12px; font-weight:700; flex:none; }
  label { display:block; font-size:12px; color:var(--mute); margin:8px 0 3px; }
  input[type=text], input[type=password], input[type=number] { width:100%; padding:9px 12px; border:1px solid var(--line); border-radius:10px; font:inherit; background:#fff; color:var(--ink); }
  input:focus, textarea:focus { outline:2px solid var(--soft); border-color:var(--pri); }
  .mono { font-family:ui-monospace,Consolas,monospace; font-size:12.5px; }
  button { padding:8px 18px; border:1px solid var(--line); border-radius:40px; background:#fff; font:inherit; font-weight:500; color:var(--ink); cursor:pointer; }
  button:hover { border-color:var(--pri); }
  button.pri { background:var(--pri); border-color:var(--pri); color:#fff; }
  button.pri:hover { background:var(--pri2); }
  button.danger { background:var(--bad); border-color:var(--bad); color:#fff; }
  button.sm { padding:5px 12px; font-size:13px; }
  button:disabled { opacity:.55; cursor:default; }
  .seg { display:flex; flex-wrap:wrap; gap:6px; margin:6px 0 10px; }
  .seg button { padding:5px 12px; font-size:13px; }
  .seg button.on { background:var(--soft); border-color:var(--pri); color:var(--pri); font-weight:600; }
  .code { width:100%; height:132px; resize:none; padding:10px 12px; border:1px solid var(--line); border-radius:10px; background:#fafafa; color:var(--ink); }
  .urlrow { display:flex; gap:8px; align-items:center; }
  .urlrow input { flex:1; min-width:0; }
  .badge { display:inline-block; padding:2px 10px; border-radius:999px; font-size:12px; font-weight:600; }
  .b-demo { background:#e8f1fb; color:#0b5394; } .b-real { background:#fdecea; color:var(--bad); }
  .b-run { background:#e6f4ea; color:var(--ok); } .b-pause { background:#fff4e0; color:var(--warn); }
  .msg { margin:8px 0 0; font-size:13px; white-space:pre-wrap; word-break:break-word; }
  .msg.ok { color:var(--ok); } .msg.bad { color:var(--bad); }
  .steps { margin:0; padding-left:18px; } .steps li { margin:5px 0; }
  table { width:100%; border-collapse:collapse; font-size:13px; }
  th, td { text-align:left; padding:8px 6px; border-bottom:1px solid var(--line); vertical-align:top; }
  .ok-t { color:var(--ok); font-weight:600; } .bad-t { color:var(--bad); font-weight:600; }
  .hide { display:none; }
  .warnbox { background:#fdecea; border:1px solid #f5c2c0; border-radius:10px; padding:10px 12px; margin:8px 0; font-size:13px; }
  .login { max-width:420px; margin:48px auto; }
  .steps { margin:8px 0 12px 20px; padding:0; line-height:1.5; }
  .steps li { margin-bottom:4px; }
  .welcome { border-left:4px solid var(--pri); margin-bottom:14px; }
  .plan { padding:12px 14px; background:var(--soft); border-left:4px solid var(--pri); border-radius:10px; }
  .plan-h { font-size:12px; color:var(--mute); }
  .plan-do { font-size:16px; font-weight:700; margin-top:2px; }
  .plan-sub { font-size:13px; color:var(--mute); margin-top:2px; }
  .stats { display:grid; grid-template-columns:repeat(auto-fit,minmax(150px,1fr)); gap:10px; margin-top:8px; }
  .stat { background:#fafafa; border:1px solid var(--line); border-radius:12px; padding:10px 12px; }
  .stat .k { font-size:12px; color:var(--mute); } .stat .v { font-size:17px; font-weight:700; margin-top:2px; }
  .list .li { display:flex; justify-content:space-between; gap:10px; padding:10px 0; border-bottom:1px solid var(--line); }
  .list .li:last-child { border-bottom:0; }
  .li .l { min-width:0; flex:1 1 0; } .li .t { font-weight:600; } .li .s { font-size:12px; color:var(--mute); word-break:break-word; }
  .li .r { text-align:right; flex:none; font-weight:600; }
  .pos { color:var(--ok); } .neg { color:var(--bad); }
  .tag { display:inline-block; padding:1px 8px; border-radius:999px; font-size:12px; font-weight:600; background:#eee; color:#555; }
  .tag.g { background:#e6f4ea; color:var(--ok); } .tag.r { background:#fdecea; color:var(--bad); } .tag.y { background:#fff4e0; color:var(--warn); }
  .tabs { overflow-x:auto; white-space:nowrap; scrollbar-width:none; }
  .tabs::-webkit-scrollbar { display:none; }
  .tab { flex:none; }
  @media (max-width:640px) {
    body { font-size:15px; }
    .wrap { padding:0 10px 14px; }
    .bar .in { padding:8px 10px; }
    .brand .mute { display:none; }
    .card { padding:14px; border-radius:14px; }
    input[type=text], input[type=password], input[type=number], textarea { font-size:16px; }
    button { min-height:42px; }
    button.sm { min-height:36px; }
    .tab { padding:10px 12px; min-height:44px; }
    .urlrow { flex-wrap:wrap; }
    .urlrow button { width:100%; }
    .row > button { flex:1 1 auto; }
    .bar .row { gap:6px; }
    .bar .row > button { flex:none; min-height:34px; padding:5px 12px; }
    .stat .v { font-size:15px; }
    .two { grid-template-columns:1fr 90px; }
    .code { height:150px; }
    .seg button { padding:7px 12px; min-height:36px; }
    .stats { grid-template-columns:1fr 1fr; }
  }
  .two { display:grid; grid-template-columns:1fr 110px; gap:10px; }
</style>
</head>
<body>

<div id="setup" class="wrap hide">
  <div class="card login" style="max-width:520px">
    <h1>Chào mừng đến với Bot Entrade</h1>
    <p class="mute">Đây là lần đầu bạn mở trang này. Việc đầu tiên là tạo <b>mật khẩu quản trị</b> để chỉ mình bạn vào được trang này.</p>
    <ol class="steps">
      <li>Đặt mật khẩu bên dưới (ít nhất 12 ký tự, nên dùng một câu dài dễ nhớ).</li>
      <li>Ghi mật khẩu vào nơi an toàn (trình quản lý mật khẩu hoặc sổ tay). <b>Quên mật khẩu thì không lấy lại được</b>, chỉ có thể cài lại bot từ đầu.</li>
      <li>Sau đó bạn nhập tài khoản Entrade, copy nội dung sang TradingView là xong. Mỗi bước đều có hướng dẫn ngay trên trang.</li>
    </ol>
    <label for="sp1">Mật khẩu quản trị mới</label>
    <input id="sp1" type="password" autocomplete="new-password">
    <label for="sp2">Nhập lại mật khẩu</label>
    <input id="sp2" type="password" autocomplete="new-password" onkeydown="if(event.key==='Enter')doSetup()">
    <div class="row" style="margin-top:12px"><button class="pri" onclick="doSetup()">Tạo mật khẩu và vào trang</button></div>
    <div id="setupMsg" class="msg"></div>
    <p class="mute" style="margin-top:10px">Lưu ý an toàn: hãy làm bước này ngay sau khi cài xong. Nếu trang báo mật khẩu đã được đặt mà bạn chưa từng đặt, đừng dùng bản cài này: xóa Worker và cài lại.</p>
  </div>
</div>

<div id="login" class="wrap hide">
  <div class="card login">
    <h1>Bot Entrade</h1>
    <p class="mute">Nhập mật khẩu quản trị bạn đã đặt ở lần vào đầu tiên.</p>
    <label for="pw">Mật khẩu quản trị</label>
    <input id="pw" type="password" autocomplete="current-password" onkeydown="if(event.key==='Enter')doLogin()">
    <div class="row" style="margin-top:12px"><button class="pri" onclick="doLogin()">Đăng nhập</button></div>
    <div id="loginMsg" class="msg"></div>
  </div>
</div>

<div id="app" class="hide">
  <div class="bar"><div class="in">
    <div class="brand"><span class="dot"></span>Bot Entrade <span class="mute" style="font-weight:400">TradingView</span></div>
    <div class="row">
      <span id="badgeMode" class="badge"></span>
      <span id="badgeRun" class="badge"></span>
      <button class="sm" id="btnPause" onclick="togglePause()"></button>
      <button class="sm" onclick="doLogout()">Đăng xuất</button>
    </div>
  </div></div>

  <div class="wrap">
    <div id="updBanner" class="card welcome hide"></div>
    <div id="welcome" class="card welcome hide">
      <h2>Bắt đầu nhanh: 3 bước</h2>
      <ol class="steps">
        <li><b>Nhập tài khoản Entrade</b> ở tab Cài đặt bên dưới (số điện thoại và mật khẩu đăng nhập Entrade). Bot đang ở chế độ <b>demo</b>: chỉ giả lập, chưa dùng tiền thật.</li>
        <li>Sang tab <b>TradingView</b>: copy địa chỉ webhook và nội dung mẫu, dán vào cảnh báo TradingView (có hướng dẫn từng bước).</li>
        <li>Bấm <b>Thử ngay trên tài khoản demo</b> để xem bot đặt lệnh, rồi xem kết quả ở tab <b>Theo dõi</b>. Chỉ chuyển sang tiền thật khi bạn đã thử kỹ.</li>
      </ol>
    </div>
    <div class="tabs">
      <button class="tab" data-tab="acc" onclick="tab('acc')">Cài đặt</button>
      <button class="tab" data-tab="tv" onclick="tab('tv')">TradingView</button>
      <button class="tab" data-tab="pf" onclick="tab('pf')">Theo dõi</button>
      <button class="tab" data-tab="ac" onclick="tab('ac')">Tài khoản</button>
      <button class="tab" data-tab="av" onclick="tab('av')">Avatar</button>
      <button class="tab" data-tab="log" onclick="tab('log')">Nhật ký bot</button>
      <button class="tab" data-tab="adv" onclick="tab('adv')">Nâng cao</button>
    </div>

    <div id="pane-acc" class="hide">
      <div class="grid">
        <div class="card">
          <h2><span class="num">1</span>Tài khoản Entrade</h2>
          <div id="credsInfo" class="mute"></div>
          <label for="eu">Số điện thoại đăng nhập Entrade</label>
          <input id="eu" type="text" autocomplete="off" inputmode="numeric">
          <label for="ep">Mật khẩu Entrade</label>
          <input id="ep" type="password" autocomplete="new-password">
          <div class="row" style="margin-top:12px"><button class="pri" id="btnCreds" onclick="saveCreds()">Lưu và kiểm tra đăng nhập</button>
            <button id="btnTestLogin" onclick="testLogin()">Kiểm tra lại tài khoản đã lưu</button></div>
          <div class="mute" style="margin-top:8px">Mật khẩu được mã hóa trước khi lưu trong kho của chính bạn và không bao giờ hiển thị lại.</div>
          <div id="credsMsg" class="msg"></div>
        </div>
        <div class="card">
          <h2><span class="num">2</span>Kiểm tra đường truyền (demo)</h2>
          <div class="mute">Bot đặt một lệnh nằm xa giá thị trường rồi hủy ngay, không để lại vị thế. Thấy "thành công" nghĩa là đường đi từ bot tới Entrade đã thông. Lưu ý: trong phiên ATO/ATC sàn không cho hủy lệnh.</div>
          <div class="row" style="margin-top:10px"><button class="pri" onclick="testOrder('buy')">Thử mua 1 hợp đồng</button><button onclick="testOrder('sell')">Thử bán 1 hợp đồng</button></div>
          <div id="orderMsg" class="msg"></div>
        </div>
      </div>
    </div>

    <div id="pane-tv" class="hide">
      <div class="grid">
        <div class="card">
          <h2><span class="num">1</span>Dán vào ô Webhook URL</h2>
          <div class="urlrow"><input id="whUrl" class="mono" type="text" readonly><button class="pri" onclick="copyId('whUrl',this)">Copy</button></div>
          <div class="mute" style="margin-top:4px">Địa chỉ có khóa bí mật, đừng chia sẻ. <a href="#" onclick="regenKey();return false" id="btnRegen" style="color:var(--pri)">Đổi khóa</a></div>
          <div id="keyMsg" class="msg"></div>

          <h2 style="margin-top:14px"><span class="num">2</span>Dán vào ô Message</h2>
          <div id="tgBox" class="hide"><label for="tgSel">Gửi lệnh cho</label><select id="tgSel" onchange="renderTpl()"></select>
            <div class="mute" style="margin-top:2px">Chọn một tài khoản hoặc cả một nhóm (tạo ở tab Tài khoản). Nội dung mẫu bên dưới tự thêm dòng account hoặc group.</div></div>
          <div class="two">
            <div><label for="sym">Mã hợp đồng</label><input id="sym" type="text" value="VN30F1M" oninput="renderTpl()"></div>
            <div><label for="vol">Khối lượng</label><input id="vol" type="number" min="1" value="1" oninput="renderTpl()"></div>
          </div>
          <div class="seg" id="seg"></div>
          <textarea id="code" class="code mono" readonly></textarea>
          <div class="row" style="margin-top:8px"><button class="pri" onclick="copyId('code',this)">Copy nội dung</button></div>
        </div>
        <div>
          <div class="card plan">
            <div class="plan-h">Mẫu đang chọn: <b id="planName"></b></div>
            <div class="plan-h" style="margin-top:8px">Khi cảnh báo dùng mẫu này chạy, bot sẽ</div>
            <div class="plan-do" id="planDo"></div>
            <div class="plan-sub" id="planSub"></div>
            <div class="row" style="margin-top:10px"><button id="btnTry" onclick="tryTpl()">Thử ngay trên tài khoản demo</button></div>
            <div id="tryMsg" class="msg"></div>
          </div>
          <div class="card">
            <h2>Cài cảnh báo trên TradingView</h2>
            <ol class="steps">
              <li>Mở biểu đồ, nhấn <b>Alt + A</b> (Tạo cảnh báo).</li>
              <li>Chọn <b>Condition</b> (chỉ báo/chiến lược) và <b>Expiration</b>: cảnh báo hết hạn là bot ngừng nhận tín hiệu.</li>
              <li>Thẻ <b>Notifications</b>: bật <b>Webhook URL</b>, dán địa chỉ ở bước 1.</li>
              <li>Ô <b>Message</b>: xóa chữ có sẵn, dán nội dung ở bước 2.</li>
              <li>Bấm <b>Create</b>.</li>
            </ol>
            <div class="mute">Cần TradingView gói trả phí và đã bật xác thực hai lớp (2FA) mới dùng được webhook.</div>
          </div>
        </div>
      </div>
    </div>

    <div id="pane-pf" class="hide">
      <div class="card">
        <div id="pfAccBox" class="hide"><label for="pfSel">Tài khoản</label><select id="pfSel" onchange="loadPortfolio()"></select></div>
        <h2>Tài sản <span id="pfMode" class="badge" style="margin-left:4px"></span><button class="sm" style="margin-left:auto" id="btnPf" onclick="loadPortfolio()">Làm mới</button></h2>
        <div id="pfMsg" class="msg"></div>
        <div id="pfBal" class="stats"></div>
      </div>
      <div class="card">
        <h2>Vị thế (deal)</h2>
        <div id="pfDeals" class="list"></div>
      </div>
      <div class="card">
        <h2>Sổ lệnh gần đây</h2>
        <div id="pfOrders" class="list"></div>
      </div>
    </div>

    <div id="pane-ac" class="hide">
      <div id="acPwBox" class="card hide">
        <label for="acPw">Đang ở tiền thật: nhập lại mật khẩu quản trị để thêm, sửa hoặc xóa tài khoản và nhóm</label>
        <input id="acPw" type="password" autocomplete="off">
      </div>
      <div class="grid">
        <div class="card">
          <h2>Các tài khoản Entrade</h2>
          <div class="mute">Một bot có thể đặt lệnh cho nhiều tài khoản. Tài khoản <b>Chính</b> là tài khoản bạn nhập ở tab Cài đặt. Cảnh báo không ghi account hoặc group sẽ đặt cho tài khoản Chính.</div>
          <div id="acList" class="list" style="margin-top:8px"></div>
        </div>
        <div class="card">
          <h2 id="acFormTitle">Thêm tài khoản</h2>
          <label for="acName">Tên gọi (để ghi trong cảnh báo, ví dụ Vợ, Quỹ A)</label>
          <input id="acName" type="text" maxlength="40" autocomplete="off">
          <label for="acUser">Số điện thoại đăng nhập Entrade</label>
          <input id="acUser" type="text" autocomplete="off" inputmode="numeric">
          <label for="acPass">Mật khẩu Entrade</label>
          <input id="acPass" type="password" autocomplete="new-password">
          <label for="acLoan">Mã gói vay (không bắt buộc, để trống bot tự chọn)</label>
          <input id="acLoan" type="text" autocomplete="off" inputmode="numeric">
          <div class="row" style="margin-top:12px"><button class="pri" id="btnAcSave" onclick="saveAccount()">Lưu và kiểm tra đăng nhập</button><button id="btnAcCancel" class="hide" onclick="resetAcForm()">Hủy sửa</button></div>
          <div class="mute" style="margin-top:8px">Mật khẩu được mã hóa trước khi lưu và không bao giờ hiển thị lại. Khi sửa, để trống ô mật khẩu nếu không đổi.</div>
          <div id="acMsg" class="msg"></div>
        </div>
      </div>
      <div class="card">
        <h2>Nhóm tài khoản</h2>
        <div class="mute">Gom vài tài khoản thành một nhóm để một cảnh báo đặt lệnh cho tất cả. Mỗi nhóm tối đa <b id="grMax"></b> tài khoản (chỉnh ở tab Nâng cao). Một tài khoản lỗi không làm các tài khoản khác dừng lại.</div>
        <div id="grList" style="margin-top:8px"></div>
        <div class="row" style="margin-top:10px"><button onclick="addGroup()">Thêm nhóm</button><button class="pri" onclick="saveGroups()">Lưu các nhóm</button></div>
        <div id="grMsg" class="msg"></div>
      </div>
    </div>

    <div id="pane-av" class="hide">
      <div class="card">
        <div id="avAccBox" class="hide"><label for="avSel">Tài khoản</label><select id="avSel" onchange="loadAvatar()"></select></div>
        <h2>Bot Avatar <span id="avMode" class="badge" style="margin-left:4px"></span><button class="sm" style="margin-left:auto" id="btnAv" onclick="loadAvatar()">Làm mới</button></h2>
        <div class="mute">Avatar là bot giao dịch của chính Entrade, mỗi bot có một tiểu khoản riêng và cần được nạp tiền. Chỉ thao tác được với bot cùng môi trường với chế độ hiện tại của bot này (demo hoặc tiền thật). Entrade chỉ cho dừng bot và rút tiền từ 8h đến 16h ngày giao dịch.</div>
        <div id="avPwBox" class="hide"><label for="avPw">Đang ở tiền thật: nhập lại mật khẩu quản trị để chạy, dừng hoặc chuyển tiền</label><input id="avPw" type="password" autocomplete="off"></div>
        <div id="avMsg" class="msg"></div>
        <div id="avList" class="list" style="margin-top:8px"></div>
      </div>
      <div class="card">
        <h2>Chạy bot mới / triển khai lại</h2>
        <div class="mute">Chọn một chiến thuật bạn đã tạo trên Entrade. Tiểu khoản của bot mới chưa có tiền: nhập số tiền để bot chuyển từ tiểu khoản chính sang. Hạn mức lỗ là ngưỡng bot tự dừng, mức lỗ thực tế có thể lớn hơn khi giá chạy nhanh.</div>
        <label for="avStrat">Chiến thuật</label><select id="avStrat" onchange="renderStrat()"></select>
        <div id="avStratInfo" class="mute" style="margin-top:4px"></div>
        <div class="two" style="grid-template-columns:1fr 1fr">
          <div><label for="avLoss">Hạn mức lỗ tối đa (đ)</label><input id="avLoss" type="number" min="0" inputmode="numeric" placeholder="ví dụ 1000000"></div>
          <div><label for="avAmt">Số tiền nạp vào bot (đ)</label><input id="avAmt" type="number" min="0" inputmode="numeric" placeholder="ví dụ 5000000"></div>
        </div>
        <div id="avCfBox" class="hide"><label for="avCf">Tiền thật: gõ chữ <b>TIEN THAT</b> để xác nhận</label><input id="avCf" type="text" autocomplete="off"></div>
        <div class="row" style="margin-top:10px"><button class="pri" id="btnAvStart" onclick="startBot()">Chạy bot</button></div>
        <div id="avStartMsg" class="msg"></div>
      </div>
    </div>

    <div id="pane-log" class="hide">
      <div class="card">
        <h2>Nhật ký bot <span class="mute" style="font-weight:400">(tín hiệu bot đã nhận)</span> <button class="sm" style="margin-left:auto" onclick="loadState()">Làm mới</button></h2>
        <div class="seg" id="logRange"></div>
        <div id="logInfo" class="mute"></div>
        <div id="events"></div>
        <div id="logFull" class="warnbox hide"></div>
        <details style="margin-top:12px"><summary style="cursor:pointer;font-weight:600">Dọn nhật ký</summary>
          <div class="mute" style="margin-top:6px">Chỉ xóa nhật ký trong bot, không ảnh hưởng lệnh và vị thế đã đặt trên Entrade. Khi nhật ký đầy, mục cũ nhất tự bị bỏ.</div>
          <div class="row" style="margin-top:8px">
            <button class="sm" onclick="clearLog(7)">Xóa mục cũ hơn 7 ngày</button>
            <button class="sm" onclick="clearLog(30)">Xóa mục cũ hơn 30 ngày</button>
            <button class="sm danger" onclick="clearLog(0)">Xóa toàn bộ</button>
          </div>
          <div id="logMsg" class="msg"></div>
        </details>
      </div>
    </div>

    <div id="pane-adv" class="hide">
      <div class="card" id="updCard">
        <h2>Cập nhật bot</h2>
        <div class="mute">Phiên bản đang dùng: <b id="verNow"></b> <span id="verLatest"></span></div>
        <ol class="steps">
          <li>Mở repo bot của bạn trên GitHub (nơi nút Deploy đã tạo ra), vào tab <b>Actions</b>.</li>
          <li>Chọn <b>Cập nhật bot</b> ở cột trái, bấm <b>Run workflow</b>, rồi bấm nút xanh <b>Run workflow</b>.</li>
          <li>Chờ 1–2 phút để Cloudflare build lại, rồi tải lại trang này. Tài khoản Entrade, khóa webhook và nhật ký vẫn còn nguyên.</li>
        </ol>
        <label style="display:flex;gap:8px;align-items:center"><input type="checkbox" id="chkUpd" onchange="setUpdCheck()" style="width:auto"> Tự báo khi có bản mới (chỉ đọc số phiên bản công khai trên GitHub, không gửi dữ liệu của bạn)</label>
      </div>
      <div class="card" id="pwCard">
        <h2>Mật khẩu quản trị</h2>
        <div class="mute">Đổi mật khẩu không ảnh hưởng tài khoản Entrade đã lưu.</div>
        <label for="pwOld">Mật khẩu hiện tại</label><input id="pwOld" type="password" autocomplete="current-password">
        <label for="pwNew">Mật khẩu mới (ít nhất 12 ký tự)</label><input id="pwNew" type="password" autocomplete="new-password">
        <label for="pwNew2">Nhập lại mật khẩu mới</label><input id="pwNew2" type="password" autocomplete="new-password">
        <div class="row" style="margin-top:10px"><button class="pri" onclick="doChangePw()">Đổi mật khẩu</button></div>
        <div id="pwMsg" class="msg"></div>
      </div>
      <div class="card">
        <h2>Giới hạn an toàn</h2>
        <div class="mute">Chặn nhầm số lớn từ cảnh báo. Tín hiệu vượt giới hạn bị từ chối và ghi vào Nhật ký bot kèm lý do.</div>
        <div class="two" style="grid-template-columns:1fr 1fr;margin-top:6px">
          <div><label for="lmVol">Khối lượng tối đa mỗi lệnh (hợp đồng)</label><input id="lmVol" type="number" min="1" inputmode="numeric"></div>
          <div><label for="lmDup">Chống trùng khi có "id" (giây)</label><input id="lmDup" type="number" min="1" inputmode="numeric"></div>
          <div><label for="lmGrp">Số tài khoản tối đa trong một nhóm</label><input id="lmGrp" type="number" min="1" inputmode="numeric"></div>
        </div>
        <div class="mute">Gói Cloudflare miễn phí giới hạn số lời gọi mỗi lần chạy, nên nhóm lớn có thể chạy không hết; mặc định 5.</div>
        <div id="lmPwBox" class="hide"><label for="lmPw">Đang ở tiền thật: nhập lại mật khẩu quản trị</label><input id="lmPw" type="password" autocomplete="off"></div>
        <div class="row" style="margin-top:10px"><button class="pri" onclick="saveLimits()">Lưu giới hạn</button></div>
        <div id="lmMsg" class="msg"></div>
      </div>
      <div class="card">
        <h2>Chế độ tiền thật</h2>
        <div class="warnbox"><b>Cẩn thận:</b> ở chế độ tiền thật, mọi cảnh báo TradingView sẽ đặt lệnh thật trên tài khoản Entrade của bạn. Hãy chạy demo ổn định trước. Bạn tự chịu trách nhiệm về lệnh được gửi đi.</div>
        <div id="modeReal" class="hide">
          <label for="cf">Gõ chữ <b>TIEN THAT</b> để xác nhận</label>
          <input id="cf" type="text" autocomplete="off">
          <label for="cpw">Nhập lại mật khẩu quản trị</label>
          <input id="cpw" type="password" autocomplete="off">
          <div class="row" style="margin-top:10px"><button class="danger" onclick="setMode('real')">Chuyển sang tiền thật</button></div>
        </div>
        <div id="modeDemo" class="hide"><div class="row"><button class="pri" onclick="setMode('demo')">Quay về chế độ demo</button></div></div>
        <div id="modeMsg" class="msg"></div>
      </div>
    </div>
  </div>
</div>

<script>
var $ = function (id) { return document.getElementById(id); };
var S = null;

function api(route, body) {
  var o = { method: body === undefined ? 'GET' : 'POST', headers: { 'X-Requested-With': 'admin', 'Content-Type': 'application/json' }, credentials: 'same-origin' };
  if (body !== undefined) o.body = JSON.stringify(body);
  return fetch('/admin/api/' + route, o).then(function (r) {
    return r.json().then(function (d) { d._status = r.status; return d; });
  }).catch(function () { return { ok: false, error: 'Không kết nối được tới bot', _status: 0 }; });
}
function say(id, text, good) { var e = $(id); e.textContent = text || ''; e.className = 'msg ' + (good === true ? 'ok' : good === false ? 'bad' : ''); }
function busy(btn, on) { if (btn) btn.disabled = on; }

function loadState() {
  return api('state').then(function (d) {
    if (d._status === 401) { showAuth(); return; }
    if (!d.ok) { showAuth(); say('loginMsg', d.error, false); return; }
    S = d; show(true); render();
  });
}
function show(app) { $('setup').className = 'wrap hide'; $('login').className = 'wrap' + (app ? ' hide' : ''); $('app').className = app ? '' : 'hide'; }
function showAuth() {
  api('status').then(function (d) {
    show(false);
    if (d.setupNeeded) { $('login').className = 'wrap hide'; $('setup').className = 'wrap'; }
  });
}
function doSetup() {
  api('setup', { password: $('sp1').value, confirm: $('sp2').value }).then(function (d) {
    if (d.ok) { $('sp1').value = ''; $('sp2').value = ''; say('setupMsg', ''); loadState(); } else say('setupMsg', d.error, false);
  });
}
var verChecked = false;
function checkVersion() {
  api('version', {}).then(function (d) {
    if (!d.ok) return;
    $('verNow').textContent = d.current;
    $('verLatest').textContent = d.latest ? (d.newer ? ' (đã có bản ' + d.latest + ')' : ' (mới nhất)') : '';
    var b = $('updBanner');
    if (d.newer) {
      b.className = 'card welcome';
      b.textContent = '';
      b.appendChild(el('b', '', 'Có bản mới ' + d.latest + ' (bạn đang dùng ' + d.current + '). '));
      b.appendChild(document.createTextNode('Vào tab Nâng cao, mục Cập nhật bot để xem cách cập nhật (chỉ một nút bấm trên GitHub).'));
    } else b.className = 'card welcome hide';
  });
}
function setUpdCheck() {
  api('update-check', { enabled: $('chkUpd').checked }).then(function () { verChecked = false; loadState(); });
}
function doChangePw() {
  api('change-password', { current: $('pwOld').value, password: $('pwNew').value, confirm: $('pwNew2').value }).then(function (d) {
    if (d.ok) { $('pwOld').value = ''; $('pwNew').value = ''; $('pwNew2').value = ''; say('pwMsg', 'Đã đổi mật khẩu.', true); } else say('pwMsg', d.error, false);
  });
}
var TABS = ['acc', 'tv', 'pf', 'ac', 'av', 'log', 'adv'], curTab = null, curTpl = 0;
function tab(name) {
  curTab = name;
  if (name === 'pf' && S && S.hasCreds) loadPortfolio();
  if (name === 'av' && S && S.hasCreds) loadAvatar();
  TABS.forEach(function (t) { $('pane-' + t).className = t === name ? '' : 'hide'; });
  document.querySelectorAll('.tab').forEach(function (b) { b.className = 'tab' + (b.getAttribute('data-tab') === name ? ' on' : ''); });
}

function doLogin() {
  api('login', { password: $('pw').value }).then(function (d) {
    if (d.ok) { $('pw').value = ''; say('loginMsg', ''); loadState(); } else say('loginMsg', d.error, false);
  });
}
function doLogout() { api('logout', {}).then(function () { S = null; show(false); }); }

function render() {
  var real = S.mode === 'real';
  $('welcome').className = 'card welcome' + (S.hasCreds ? ' hide' : '');
  $('verNow').textContent = S.version; $('chkUpd').checked = S.checkUpdates;
  if (!verChecked) { verChecked = true; checkVersion(); }
  $('pwCard').className = 'card' + (S.canChangePassword ? '' : ' hide');
  $('badgeMode').textContent = real ? 'TIỀN THẬT' : 'DEMO (giả lập)';
  $('badgeMode').className = 'badge ' + (real ? 'b-real' : 'b-demo');
  $('badgeRun').textContent = S.paused ? 'ĐANG TẠM DỪNG' : 'ĐANG CHẠY';
  $('badgeRun').className = 'badge ' + (S.paused ? 'b-pause' : 'b-run');
  $('btnPause').textContent = S.paused ? 'Bật lại bot' : 'Tạm dừng bot';
  $('credsInfo').textContent = S.hasCreds ? ('Đã lưu tài khoản: ' + S.credsUser + (S.credsSource === 'secret' ? ' (đặt bằng secret của Cloudflare)' : '')) : 'Chưa có tài khoản. Hãy nhập bên dưới.';
  $('whUrl').value = S.origin + '/trade/' + S.webhookKey;
  $('btnRegen').disabled = !!S.keyFromSecret;
  if (document.activeElement !== $('lmVol')) $('lmVol').value = S.maxVolume;
  if (document.activeElement !== $('lmDup')) $('lmDup').value = S.dedupeSeconds;
  if (document.activeElement !== $('lmGrp')) $('lmGrp').value = S.maxGroup;
  $('lmPwBox').className = real ? '' : 'hide';
  $('modeReal').className = real ? 'hide' : '';
  $('modeDemo').className = real ? '' : 'hide';
  if (!curTab) tab(S.hasCreds ? 'tv' : 'acc');
  renderSelectors(); renderAccounts(); renderTpl(); renderEvents();
}

function saveCreds() {
  var b = $('btnCreds'); busy(b, true); say('credsMsg', 'Đang thử đăng nhập Entrade…');
  api('creds', { user: $('eu').value, password: $('ep').value }).then(function (d) {
    busy(b, false);
    if (d.ok) { $('ep').value = ''; $('eu').value = ''; say('credsMsg', 'Đăng nhập Entrade thành công và đã lưu tài khoản ' + d.credsUser + '.', true); loadState(); }
    else say('credsMsg', 'Không lưu được: ' + d.error, false);
  });
}
function testLogin() {
  var b = $('btnTestLogin'); busy(b, true); say('credsMsg', 'Đang kiểm tra…');
  api('test-login', {}).then(function (d) {
    busy(b, false);
    if (d.ok) say('credsMsg', 'Đăng nhập được (' + (d.mode === 'real' ? 'tiền thật' : 'demo') + '). Gói vay tìm thấy: ' + (d.loans.length ? d.loans.join(', ') : 'chưa có gói nào'), true);
    else say('credsMsg', d.error, false);
  });
}
function testOrder(side) {
  say('orderMsg', 'Đang đặt lệnh thử…');
  api('test-order', { side: side, symbol: cleanSym() }).then(function (d) {
    if (d.ok && d.orderId && !d.cancelled) say('orderMsg', 'Đặt lệnh thành công (mã ' + d.orderId + ', ' + (d.side === 'NB' ? 'mua' : 'bán') + ' ' + d.symbol + ' giá ' + d.price + ') nhưng CHƯA hủy được: ' + (d.cancelError || 'không rõ lý do') + '. Lệnh vẫn đang chờ trong tài khoản demo, hãy hủy trên Entrade (hoặc bấm thử lại khi hết phiên ATO/ATC).', false);
    else if (d.ok) say('orderMsg', 'Thành công (' + d.mode + '): đặt ' + (d.side === 'NB' ? 'mua' : 'bán') + ' ' + d.symbol + ' giá ' + d.price + ', mã lệnh ' + d.orderId + (d.cancelled ? ', đã hủy ngay.' : '.'), true);
    else say('orderMsg', d.error, false);
  });
}
function togglePause() {
  api('pause', { paused: !S.paused }).then(function (d) { if (d.ok) loadState(); });
}
function setMode(m) {
  var body = { mode: m };
  if (m === 'real') { body.confirm = $('cf').value; body.password = $('cpw').value; }
  api('mode', body).then(function (d) {
    if (d.ok) { $('cf').value = ''; $('cpw').value = ''; say('modeMsg', 'Đã chuyển sang ' + (m === 'real' ? 'TIỀN THẬT' : 'demo') + '.', true); loadState(); }
    else say('modeMsg', d.error, false);
  });
}
function saveLimits() {
  var body = { maxVolume: $('lmVol').value, dedupeSeconds: $('lmDup').value, maxGroup: $('lmGrp').value };
  if (S.mode === 'real') body.password = $('lmPw').value;
  api('limits', body).then(function (d) {
    if (d.ok) { $('lmPw').value = ''; say('lmMsg', 'Đã lưu: tối đa ' + d.maxVolume + ' hợp đồng mỗi lệnh, chống trùng ' + d.dedupeSeconds + ' giây.', true); loadState(); }
    else say('lmMsg', d.error, false);
  });
}
function regenKey() {
  if (!confirm('Đổi khóa webhook? Các cảnh báo TradingView hiện có sẽ ngừng chạy cho tới khi bạn dán địa chỉ mới.')) return;
  api('regen-key', {}).then(function (d) { if (d.ok) { say('keyMsg', 'Đã đổi khóa. Hãy copy địa chỉ mới.', true); loadState(); } else say('keyMsg', d.error, false); });
}

function cleanSym() { return ($('sym').value || 'VN30F1M').replace(/[^A-Za-z0-9]/g, '') || 'VN30F1M'; }
function tgtField() {
  var v = $('tgSel') ? $('tgSel').value : '';
  if (!v) return '';
  var kind = v.charAt(0) === 'g' ? 'group' : 'account', id = v.slice(2), list = kind === 'group' ? S.groups : S.accounts, nm = id;
  list.forEach(function (x) { if (x.id === id) nm = x.name; });
  return ',\n  "' + kind + '": ' + JSON.stringify(nm);
}
function templates() {
  var list = baseTemplates(), f = tgtField();
  if (f) list.forEach(function (it) { it.t = it.t.replace(/\n\}$/, f + '\n}'); });
  return list;
}
function baseTemplates() {
  var s = cleanSym(), v = Math.max(1, parseInt($('vol').value, 10) || 1);
  var q = function (side, extra) { return '{\n  "symbol": "' + s + '",\n  "side": "' + side + '",\n  "type": "MTL",\n  "volume": ' + v + (extra || '') + '\n}'; };
  var mkt = ' theo giá thị trường';
  return [
    { n: 'Strategy (khuyên dùng)', t: '{\n  "symbol": "' + s + '",\n  "side": "{{strategy.order.action}}",\n  "type": "MTL",\n  "volume": {{strategy.order.contracts}},\n  "close_opposite": true\n}',
      sample: { '{{strategy.order.action}}': 'buy', '{{strategy.order.contracts}}': String(v) },
      doo: 'MUA hoặc BÁN ' + s + ' tùy tín hiệu chiến lược gửi', sub: 'Chiều và khối lượng do Strategy tự điền mỗi lần báo, đặt' + mkt + ', và đóng vị thế ngược chiều trước. Bấm thử sẽ giả lập tín hiệu MUA ' + v + ' hợp đồng.' },
    { n: 'Mua', t: q('buy'), doo: 'MUA ' + v + ' hợp đồng ' + s, sub: 'Đặt' + mkt + ', không đụng tới vị thế đang có.' },
    { n: 'Bán', t: q('sell'), doo: 'BÁN ' + v + ' hợp đồng ' + s, sub: 'Đặt' + mkt + ', không đụng tới vị thế đang có.' },
    { n: 'Mua, đóng vị thế bán', t: q('buy', ',\n  "close_opposite": true'), doo: 'ĐÓNG vị thế BÁN đang có, rồi MUA ' + v + ' hợp đồng ' + s, sub: 'Dùng khi tín hiệu mua cũng là lúc thoát lệnh bán cũ (đảo chiều). Mua' + mkt + '.' },
    { n: 'Bán, đóng vị thế mua', t: q('sell', ',\n  "close_opposite": true'), doo: 'ĐÓNG vị thế MUA đang có, rồi BÁN ' + v + ' hợp đồng ' + s, sub: 'Dùng khi tín hiệu bán cũng là lúc thoát lệnh mua cũ (đảo chiều). Bán' + mkt + '.' },
    { n: 'Đóng vị thế', t: '{\n  "action": "close",\n  "symbol": "' + s + '"\n}', doo: 'ĐÓNG toàn bộ vị thế đang mở của ' + s, sub: 'Không đặt lệnh mới, chỉ đóng các vị thế đang có của mã này.' }
  ];
}
function renderTpl() {
  if (!S) return;
  var list = templates(), seg = $('seg'); seg.textContent = '';
  list.forEach(function (it, i) {
    var b = document.createElement('button'); b.textContent = it.n; b.className = i === curTpl ? 'on' : '';
    b.onclick = function () { curTpl = i; renderTpl(); }; seg.appendChild(b);
  });
  $('code').value = list[curTpl].t;
  $('planName').textContent = list[curTpl].n;
  $('planDo').textContent = list[curTpl].doo;
  var tsel = $('tgSel'), tlabel = tsel && tsel.value ? tsel.options[tsel.selectedIndex].textContent : '';
  $('planSub').textContent = list[curTpl].sub + (tlabel ? ' Gửi cho: ' + tlabel + '.' : '');
  var real = S.mode === 'real';
  $('btnTry').disabled = real;
  if (real) say('tryMsg', 'Đang ở chế độ tiền thật nên không thử mẫu ở đây. Quay về demo ở tab Nâng cao để thử.', false); else if ($('tryMsg').textContent.indexOf('chế độ tiền thật') >= 0) say('tryMsg', '');
}
function tryTargets() {
  var v = $('tgSel') ? $('tgSel').value : '';
  if (!v) return [''];
  if (v.charAt(0) === 'a') return [v.slice(2)];
  var out = [];
  S.groups.forEach(function (g) { if (g.id === v.slice(2)) out = g.members.slice(); });
  return out;
}
function tryTpl() {
  var it = templates()[curTpl], text = it.t;
  if (it.sample) Object.keys(it.sample).forEach(function (k) { text = text.split(k).join(it.sample[k]); });
  // Nội dung gửi thử không cần account/group: bot thử lần lượt từng tài khoản được chọn.
  text = text.replace(/,\n  "(account|group)": "[^\n]*"\n\}$/, '\n}');
  var targets = tryTargets();
  if (!targets.length) { say('tryMsg', 'Nhóm này chưa có tài khoản nào.', false); return; }
  var b = $('btnTry'); busy(b, true); say('tryMsg', 'Đang gọi bot…');
  var done = 0, okN = 0, last = null, errs = [];
  var step = function () {
    if (done >= targets.length) { busy(b, false); finishTry(okN, targets.length, last, errs); return; }
    var acc = targets[done];
    api('test-payload', { payload: text, account: acc || undefined }).then(function (d) {
      if (d.ok) { okN++; last = d; } else errs.push(d.error);
      done++; step();
    });
  };
  step();
}
function finishTry(okN, total, d, errs) {
  if (total > 1) { say('tryMsg', 'Đã thử ' + total + ' tài khoản: ' + okN + ' thành công' + (errs.length ? ', lỗi: ' + errs.join(' | ') : '') + '. Xem tab Nhật ký bot.', okN === total); loadState(); return; }
  (function () {
    if (d) {
      var what = d.action === 'close' ? ('đóng ' + (d.closedDeals || 0) + ' vị thế của ' + d.symbol) : ('đặt lệnh ' + (d.side === 'NB' ? 'MUA ' : 'BÁN ') + d.volume + ' ' + d.symbol + (d.orderId ? ' (mã lệnh ' + d.orderId + ')' : '') + (d.closedDeals ? ', đã đóng ' + d.closedDeals + ' vị thế ngược chiều' : ''));
      say('tryMsg', 'Xong: bot đã ' + what + ' trên tài khoản ' + (d.mode === 'real' ? 'TIỀN THẬT' : 'demo') + '. Xem chi tiết ở tab Theo dõi.', true);
      loadState();
    } else say('tryMsg', errs[0], false);
  })();
}
function copyId(id, btn) {
  var el = $(id); var text = el.value;
  var done = function () { var old = btn.textContent; btn.textContent = 'Đã copy'; setTimeout(function () { btn.textContent = old; }, 1500); };
  if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(text).then(done, function () { el.select(); document.execCommand('copy'); done(); });
  else { el.select(); document.execCommand('copy'); done(); }
}
function el(tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text !== undefined) e.textContent = text; return e; }
function li(left1, left2, right1, right2, rcls) {
  var d = el('div', 'li'), l = el('div', 'l'), r = el('div', 'r');
  l.appendChild(el('div', 't', left1)); if (left2) l.appendChild(el('div', 's', left2));
  r.appendChild(el('div', rcls || '', right1)); if (right2) r.appendChild(el('div', 's', right2));
  d.appendChild(l); d.appendChild(r); return d;
}
var LOG_RANGES = [['Hôm nay', 1], ['7 ngày', 7], ['30 ngày', 30], ['Tất cả', 0]], logDays = 7, logErrOnly = false;
function startOfToday() { var d = new Date(); d.setHours(0, 0, 0, 0); return d.getTime(); }
function renderEvents() {
  var seg = $('logRange'); seg.textContent = '';
  LOG_RANGES.forEach(function (r) {
    var b = el('button', r[1] === logDays ? 'on' : '', r[0]); b.onclick = function () { logDays = r[1]; renderEvents(); }; seg.appendChild(b);
  });
  var eb = el('button', logErrOnly ? 'on' : '', 'Chỉ lỗi'); eb.onclick = function () { logErrOnly = !logErrOnly; renderEvents(); }; seg.appendChild(eb);
  var since = logDays === 0 ? 0 : (logDays === 1 ? startOfToday() : Date.now() - logDays * 86400000);
  var rows = S.events.filter(function (e) { return Date.parse(e.t) >= since && (!logErrOnly || !e.ok); });
  $('logInfo').textContent = 'Hiển thị ' + rows.length + ' / ' + S.events.length + ' mục đang lưu (tối đa ' + S.eventsMax + ').';
  var full = S.events.length >= S.eventsMax * 0.9;
  $('logFull').className = 'warnbox' + (full ? '' : ' hide');
  $('logFull').textContent = full ? 'Nhật ký gần đầy (' + S.events.length + '/' + S.eventsMax + '): các mục cũ nhất sẽ tự bị xóa khi có tín hiệu mới. Có thể dọn sớm ở mục "Dọn nhật ký".' : '';
  var box = $('events'); box.textContent = ''; box.className = 'list';
  if (!rows.length) { box.className = 'mute'; box.textContent = S.events.length ? 'Không có mục nào trong khoảng này.' : 'Chưa có tín hiệu nào.'; return; }
  rows.forEach(function (e) {
    var what = (e.action === 'close' ? 'Đóng vị thế ' : (e.side === 'NB' ? 'Mua ' : e.side === 'NS' ? 'Bán ' : '')) + (e.symbol || '') + (e.volume ? ' x' + e.volume : '') + (e.price ? ' @' + e.price : '');
    box.appendChild(li(what, new Date(e.t).toLocaleString('vi-VN') + (e.account ? ' · ' + e.account : '') + (e.mode ? ' · ' + e.mode : '') + (e.ok ? (e.orderId ? ' · lệnh ' + e.orderId : '') : ' · ' + (e.error || '')), e.ok ? 'Thành công' : 'Lỗi', '', e.ok ? 'pos' : 'neg'));
  });
}
function clearLog(days) {
  var msg = days ? 'Xóa các mục nhật ký cũ hơn ' + days + ' ngày?' : 'Xóa TOÀN BỘ nhật ký bot? (Không ảnh hưởng lệnh đã đặt trên Entrade.)';
  if (!confirm(msg)) return;
  api('events-clear', days ? { olderThanDays: days } : {}).then(function (d) {
    if (d.ok) { S.events = d.events; say('logMsg', 'Đã xóa ' + d.removed + ' mục.', true); renderEvents(); } else say('logMsg', d.error, false);
  });
}

function money(n) { return n === null || n === undefined || isNaN(Number(n)) ? '–' : Math.round(Number(n)).toLocaleString('vi-VN') + '\u00a0đ'; }
function num(n) { return n === null || n === undefined || isNaN(Number(n)) ? '–' : Number(n).toLocaleString('vi-VN', { maximumFractionDigits: 2 }); }
var ST = { PendingNew: ['Chờ gửi', 'y'], New: ['Chờ khớp', 'y'], PartiallyFilled: ['Khớp một phần', 'y'], Filled: ['Đã khớp', 'g'], Rejected: ['Bị từ chối', 'r'], Canceled: ['Đã hủy', ''] };
function loadPortfolio() {
  var b = $('btnPf'); busy(b, true); say('pfMsg', 'Đang tải từ Entrade…');
  api('portfolio', { account: $('pfSel').value || undefined }).then(function (d) {
    busy(b, false);
    if (!d.ok) { say('pfMsg', d.error, false); return; }
    say('pfMsg', 'Cập nhật lúc ' + new Date().toLocaleTimeString('vi-VN'), true);
    $('pfMode').textContent = d.mode === 'real' ? 'TIỀN THẬT' : 'DEMO'; $('pfMode').className = 'badge ' + (d.mode === 'real' ? 'b-real' : 'b-demo');
    var bal = $('pfBal'); bal.textContent = '';
    [['Tài sản ròng (NAV)', money(d.balance.nav)], ['Tiền khả dụng', money(d.balance.availableCash)], ['Ký quỹ đang dùng', money(d.balance.totalSecure)], ['Lãi/lỗ đã chốt trong ngày', money(d.balance.receivable)]].forEach(function (x) {
      var s = el('div', 'stat'); s.appendChild(el('div', 'k', x[0])); s.appendChild(el('div', 'v', x[1])); bal.appendChild(s);
    });
    var dl = $('pfDeals'); dl.textContent = '';
    var open = d.deals.filter(function (x) { return x.state === 'OPEN' || x.status === 'ACTIVE'; });
    if (!open.length) dl.appendChild(el('div', 'mute', 'Không có vị thế đang mở.'));
    open.forEach(function (x) {
      var p = Number(x.positionUnrealizedProfit);
      dl.appendChild(li((x.side === 'NB' ? 'Mua ' : 'Bán ') + x.symbol + ' x' + x.openQuantity, 'Giá vốn ' + num(x.averageCostPrice) + ' · giá hiện tại ' + num(x.stockClosePrice), money(p), 'lãi/lỗ tạm tính', p >= 0 ? 'pos' : 'neg'));
    });
    var closed = d.deals.filter(function (x) { return open.indexOf(x) < 0; }).slice(0, 8);
    if (closed.length) { dl.appendChild(el('div', 'mute', 'Đã đóng gần đây')); closed.forEach(function (x) {
      var p = Number(x.netProfit);
      dl.appendChild(li((x.side === 'NB' ? 'Mua ' : 'Bán ') + x.symbol + ' x' + x.closedQuantity, new Date(x.createdDate).toLocaleString('vi-VN'), money(p), 'lãi/lỗ đã chốt', p >= 0 ? 'pos' : 'neg'));
    }); }
    var ol = $('pfOrders'); ol.textContent = '';
    if (!d.orders.length) ol.appendChild(el('div', 'mute', 'Chưa có lệnh nào.'));
    d.orders.forEach(function (o) {
      var st = ST[o.orderStatus] || [o.orderStatus || '', ''];
      var row = li((o.side === 'NB' ? 'Mua ' : 'Bán ') + o.symbol + ' x' + o.quantity, new Date(o.createdDate).toLocaleString('vi-VN') + ' · ' + o.orderType + (o.price ? ' ' + num(o.price) : '') + (o.fillQuantity ? ' · khớp ' + o.fillQuantity + ' @' + num(o.averagePrice) : '') + (o.error ? ' · ' + o.error : ''), st[0], '', '');
      row.querySelector('.r div').appendChild(el('span', 'tag ' + st[1], '')); row.querySelector('.r div').textContent = ''; row.querySelector('.r div').appendChild(el('span', 'tag ' + st[1], st[0]));
      ol.appendChild(row);
    });
  });
}

function opt(v, t) { var o = document.createElement('option'); o.value = v; o.textContent = t; return o; }
function renderSelectors() {
  var multi = S.accounts.length > 1;
  var tg = $('tgSel'), cur = tg.value; tg.textContent = '';
  tg.appendChild(opt('', 'Tài khoản Chính (mặc định)'));
  S.accounts.forEach(function (a) { if (!a.main) tg.appendChild(opt('a:' + a.id, 'Tài khoản: ' + a.name)); });
  S.groups.forEach(function (g) { tg.appendChild(opt('g:' + g.id, 'Nhóm: ' + g.name + ' (' + g.members.length + ' tài khoản)')); });
  tg.value = cur; if (tg.value !== cur) tg.value = '';
  $('tgBox').className = (multi || S.groups.length) ? '' : 'hide';
  var pf = $('pfSel'), pc = pf.value; pf.textContent = '';
  S.accounts.forEach(function (a) { pf.appendChild(opt(a.main ? '' : a.id, a.name)); });
  pf.value = pc; if (pf.value !== pc) pf.value = '';
  $('pfAccBox').className = multi ? '' : 'hide';
  var av = $('avSel'), ac = av.value; av.textContent = '';
  S.accounts.forEach(function (a) { av.appendChild(opt(a.main ? '' : a.id, a.name)); });
  av.value = ac; if (av.value !== ac) av.value = '';
  $('avAccBox').className = multi ? '' : 'hide';
}

// ── Avatar ──
var AV = null, AVS = [];
var BST = { RUNNING: ['Đang chạy', 'g'], PENDING: ['Chờ chạy', 'y'], PENDING_STOP: ['Đang dừng', 'y'], FAILED: ['Lỗi', 'r'], STOPPED: ['Đã dừng', ''] };
function avBody(extra) {
  var b = extra || {}; b.account = $('avSel').value || undefined;
  if (S.mode === 'real') b.adminPassword = $('avPw').value;
  return b;
}
function loadAvatar() {
  var real = S.mode === 'real';
  $('avPwBox').className = real ? '' : 'hide'; $('avCfBox').className = real ? '' : 'hide';
  var b = $('btnAv'); busy(b, true); say('avMsg', 'Đang tải danh sách bot từ Entrade…');
  api('bots', { account: $('avSel').value || undefined }).then(function (d) {
    busy(b, false);
    if (!d.ok) { say('avMsg', d.error, false); return; }
    say('avMsg', 'Cập nhật lúc ' + new Date().toLocaleTimeString('vi-VN'), true);
    $('avMode').textContent = d.mode === 'real' ? 'TIỀN THẬT' : 'DEMO'; $('avMode').className = 'badge ' + (d.mode === 'real' ? 'b-real' : 'b-demo');
    AV = d; renderBots();
  });
  api('strategies', { account: $('avSel').value || undefined }).then(function (d) {
    var sel = $('avStrat'), cur = sel.value; sel.textContent = '';
    if (!d.ok) { AVS = []; sel.appendChild(opt('', 'Không tải được chiến thuật')); $('avStratInfo').textContent = d.error || ''; return; }
    AVS = d.strategies;
    if (!AVS.length) sel.appendChild(opt('', 'Chưa có chiến thuật nào (tạo trên Entrade trước)'));
    AVS.forEach(function (x) { sel.appendChild(opt(x.id + '|' + x.version, x.name + ' (v' + x.version + ', ' + (x.botType === 'SHORT' ? 'Short' : 'Long') + ', ' + x.symbol + ' ' + x.resolution + ')')); });
    if (cur) sel.value = cur;
    renderStrat();
  });
}
function renderStrat() {
  var v = $('avStrat').value, info = $('avStratInfo'); info.textContent = '';
  AVS.forEach(function (x) { if (x.id + '|' + x.version === v) info.textContent = (x.entry ? x.entry + ' ' : '') + (x.exit ? x.exit : ''); });
}
function renderBots() {
  var box = $('avList'); box.textContent = '';
  if (!AV.bots.length) { box.appendChild(el('div', 'mute', 'Chưa có bot nào.')); return; }
  var want = AV.mode === 'real' ? 'production' : 'papertrade';
  AV.bots.forEach(function (b) {
    var st = BST[b.status] || [b.status || '', ''];
    var sub = [((b.symbol || '') + ' ' + (b.resolution || '')).trim(), b.lossLimit ? 'hạn mức lỗ ' + money(b.lossLimit) : ''].filter(Boolean).join(' · ') + (b.env && b.env !== want ? ' · môi trường ' + (b.env === 'production' ? 'tiền thật' : 'demo') + ' (không thao tác ở chế độ này)' : '');
    var p = Number(b.profit);
    var row = li((b.strategyName || b.id) + (b.strategyVersion ? ' v' + b.strategyVersion : ''), sub, '', '', '');
    var r = row.querySelector('.r'); r.textContent = '';
    r.appendChild(el('span', 'tag ' + st[1], st[0]));
    if (b.profit !== null && !isNaN(p)) r.appendChild(el('div', p >= 0 ? 'pos' : 'neg', money(p) + ' lãi/lỗ'));
    if (!b.env || b.env === want) {
      var run = b.status === 'RUNNING' || b.status === 'PENDING';
      var act = el('div', 'row'); act.style.flexBasis = '100%'; act.style.justifyContent = 'flex-end'; row.style.flexWrap = 'wrap';
      if (run) { var s = el('button', 'sm danger', 'Dừng & đóng deal'); s.onclick = function () { stopBot(b); }; act.appendChild(s); }
      if (run) { var i = el('button', 'sm', 'Nạp tiền'); i.onclick = function () { moveMoney(b, 'in'); }; act.appendChild(i); var o = el('button', 'sm', 'Rút tiền'); o.onclick = function () { moveMoney(b, 'out'); }; act.appendChild(o); }
      var re = el('button', 'sm', 'Chạy lại chiến thuật này'); re.onclick = function () { reuse(b); }; act.appendChild(re);
      row.appendChild(act);
    }
    box.appendChild(row);
  });
}
function reuse(b) {
  $('avStrat').value = b.strategyId + '|' + b.strategyVersion; renderStrat();
  if ($('avStrat').value !== b.strategyId + '|' + b.strategyVersion) say('avStartMsg', 'Chiến thuật này không còn trong danh sách (đã bị xóa hoặc đổi phiên bản).', false);
  else say('avStartMsg', 'Đã chọn lại chiến thuật của bot. Nhập hạn mức lỗ và số tiền nạp rồi bấm Chạy bot. Nếu bot cũ còn chạy, hãy dừng nó trước.', true);
  if (b.lossLimit) $('avLoss').value = b.lossLimit;
  $('avStrat').scrollIntoView();
}
function stopBot(b) {
  if (!confirm('Dừng bot "' + (b.strategyName || b.id) + '"? Bot sẽ đóng toàn bộ vị thế đang mở (theo giá thị trường) rồi dừng; tiền còn lại về tiểu khoản chính.')) return;
  say('avMsg', 'Đang đóng vị thế và dừng bot…');
  api('bot-stop', avBody({ id: b.id })).then(function (d) {
    if (d.ok) { say('avMsg', (d.closedDeals ? 'Đã đóng ' + d.closedDeals + ' vị thế. ' : '') + d.message, !d.pending); $('avPw').value = ''; setTimeout(loadAvatar, 1500); } else say('avMsg', d.error, false);
  });
}
function moveMoney(b, dir) {
  var t = prompt((dir === 'in' ? 'Số tiền (đ) nạp vào bot "' : 'Số tiền (đ) rút từ bot "') + (b.strategyName || b.id) + '":');
  if (t === null) return;
  var amount = Number(String(t).replace(/[.,\s]/g, ''));
  if (!amount || amount <= 0) { say('avMsg', 'Số tiền không hợp lệ.', false); return; }
  say('avMsg', 'Đang chuyển tiền…');
  api('bot-transfer', avBody({ botAccountId: b.investorAccountId, direction: dir, amount: amount })).then(function (d) {
    if (d.ok) { say('avMsg', 'Đã ' + (dir === 'in' ? 'nạp ' : 'rút ') + money(amount) + '.', true); $('avPw').value = ''; } else say('avMsg', d.error, false);
  });
}
function startBot() {
  var v = $('avStrat').value.split('|');
  if (!v[0]) { say('avStartMsg', 'Hãy chọn một chiến thuật.', false); return; }
  if (!confirm('Chạy bot với chiến thuật đã chọn' + (S.mode === 'real' ? ' bằng TIỀN THẬT' : ' ở chế độ demo') + '?')) return;
  var b = $('btnAvStart'); busy(b, true); say('avStartMsg', 'Đang chạy bot…');
  var body = avBody({ strategyId: v[0], strategyVersion: Number(v[1]), lossLimit: $('avLoss').value, amount: $('avAmt').value });
  if (S.mode === 'real') body.confirm = $('avCf').value;
  api('bot-start', body).then(function (d) {
    busy(b, false);
    if (d.ok) { say('avStartMsg', 'Bot đã chạy (' + (d.bot.status || '') + ')' + (d.transferred ? ', đã nạp ' + money(d.transferred) : '') + (d.transferError ? '. NHƯNG nạp tiền lỗi: ' + d.transferError + ' (bot chưa có tiền, hãy nạp ở danh sách bot)' : '.'), !d.transferError); $('avPw').value = ''; $('avCf').value = ''; loadAvatar(); }
    else say('avStartMsg', d.error, false);
  });
}

var acEdit = null, GR = null;
function acAdmin() { return S.mode === 'real' ? { adminPassword: $('acPw').value } : {}; }
function renderAccounts() {
  $('acPwBox').className = 'card' + (S.mode === 'real' ? '' : ' hide');
  $('grMax').textContent = S.maxGroup;
  var box = $('acList'); box.textContent = '';
  S.accounts.forEach(function (a) {
    var row = li(a.name + (a.main ? ' (chính)' : ''), a.user + (a.loanId ? ' · gói vay ' + a.loanId : ''), '', '', '');
    var r = row.querySelector('.r');
    var t = el('button', 'sm', 'Thử đăng nhập'); t.onclick = function () { testAcc(a, t); }; r.appendChild(t);
    if (!a.main) {
      var e = el('button', 'sm', 'Sửa'); e.onclick = function () { editAcc(a); }; r.appendChild(e);
      var d = el('button', 'sm danger', 'Xóa'); d.onclick = function () { delAcc(a); }; r.appendChild(d);
    }
    box.appendChild(row);
  });
  if (!GR) GR = JSON.parse(JSON.stringify(S.groups));
  renderGroups();
}
function testAcc(a, btn) {
  busy(btn, true); say('acMsg', 'Đang thử đăng nhập ' + a.name + '…');
  api('test-login', { account: a.main ? undefined : a.id }).then(function (d) {
    busy(btn, false);
    if (d.ok) say('acMsg', a.name + ': đăng nhập được (' + (d.mode === 'real' ? 'tiền thật' : 'demo') + '). Gói vay: ' + (d.loans.length ? d.loans.join(', ') : 'chưa có gói nào'), true); else say('acMsg', a.name + ': ' + d.error, false);
  });
}
function editAcc(a) {
  acEdit = a.id; $('acFormTitle').textContent = 'Sửa tài khoản ' + a.name;
  $('acName').value = a.name; $('acUser').value = ''; $('acPass').value = ''; $('acLoan').value = a.loanId || '';
  $('acUser').placeholder = 'Để trống nếu không đổi (' + a.user + ')'; $('btnAcCancel').className = ''; say('acMsg', '');
}
function resetAcForm() {
  acEdit = null; $('acFormTitle').textContent = 'Thêm tài khoản';
  ['acName', 'acUser', 'acPass', 'acLoan'].forEach(function (i) { $(i).value = ''; }); $('acUser').placeholder = ''; $('btnAcCancel').className = 'hide';
}
function saveAccount() {
  var b = $('btnAcSave'); busy(b, true); say('acMsg', 'Đang thử đăng nhập Entrade…');
  var body = acAdmin(); body.id = acEdit || undefined; body.name = $('acName').value; body.user = $('acUser').value; body.password = $('acPass').value; body.loanId = $('acLoan').value;
  api('account-save', body).then(function (d) {
    busy(b, false);
    if (d.ok) { say('acMsg', 'Đã lưu tài khoản.', true); resetAcForm(); $('acPw').value = ''; loadState(); } else say('acMsg', 'Không lưu được: ' + d.error, false);
  });
}
function delAcc(a) {
  if (!confirm('Xóa tài khoản ' + a.name + '? Tài khoản sẽ bị rút khỏi mọi nhóm. (Không ảnh hưởng lệnh đã đặt trên Entrade.)')) return;
  var body = acAdmin(); body.id = a.id;
  api('account-delete', body).then(function (d) {
    if (d.ok) { GR = null; say('acMsg', 'Đã xóa tài khoản ' + a.name + '.', true); loadState(); } else say('acMsg', d.error, false);
  });
}
function renderGroups() {
  var box = $('grList'); box.textContent = '';
  if (!GR.length) box.appendChild(el('div', 'mute', 'Chưa có nhóm nào.'));
  GR.forEach(function (g, gi) {
    var c = el('div', 'li'); c.style.display = 'block';
    var nm = document.createElement('input'); nm.type = 'text'; nm.maxLength = 40; nm.placeholder = 'Tên nhóm'; nm.value = g.name; nm.oninput = function () { g.name = nm.value; };
    c.appendChild(nm);
    var mem = el('div', 'row'); mem.style.margin = '6px 0';
    S.accounts.forEach(function (a) {
      var lb = document.createElement('label'); lb.style.cssText = 'display:flex;gap:6px;align-items:center;margin:0';
      var ck = document.createElement('input'); ck.type = 'checkbox'; ck.style.width = 'auto'; ck.checked = g.members.indexOf(a.id) >= 0;
      ck.onchange = function () { g.members = g.members.filter(function (m) { return m !== a.id; }); if (ck.checked) g.members.push(a.id); };
      lb.appendChild(ck); lb.appendChild(document.createTextNode(a.name)); mem.appendChild(lb);
    });
    c.appendChild(mem);
    var del = el('button', 'sm danger', 'Xóa nhóm'); del.onclick = function () { GR.splice(gi, 1); renderGroups(); }; c.appendChild(del);
    box.appendChild(c);
  });
}
function addGroup() { GR.push({ name: '', members: [] }); renderGroups(); }
function saveGroups() {
  var body = acAdmin(); body.groups = GR;
  api('groups-save', body).then(function (d) {
    if (d.ok) { GR = null; $('acPw').value = ''; say('grMsg', 'Đã lưu các nhóm.', true); loadState(); } else say('grMsg', d.error, false);
  });
}

loadState();
</script>
</body>
</html>`;
