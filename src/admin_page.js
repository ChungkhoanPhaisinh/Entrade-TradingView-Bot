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
  :root { --bg:#f4f6f8; --card:#fff; --ink:#1b2430; --mute:#5b6675; --line:#dfe4ea; --pri:#1f6feb; --ok:#1a7f37; --bad:#c62828; --warn:#b26a00; }
  * { box-sizing:border-box; }
  body { margin:0; font:15px/1.5 system-ui,-apple-system,"Segoe UI",Roboto,sans-serif; background:var(--bg); color:var(--ink); }
  .wrap { max-width:820px; margin:0 auto; padding:16px; }
  h1 { font-size:20px; margin:0; }
  h2 { font-size:17px; margin:0 0 4px; }
  .card { background:var(--card); border:1px solid var(--line); border-radius:10px; padding:16px; margin:14px 0; }
  .top { display:flex; align-items:center; gap:10px; flex-wrap:wrap; justify-content:space-between; }
  .row { display:flex; gap:8px; flex-wrap:wrap; align-items:center; margin:8px 0; }
  .mute { color:var(--mute); font-size:13px; }
  label { display:block; font-size:13px; color:var(--mute); margin:8px 0 2px; }
  input[type=text], input[type=password], input[type=number] { width:100%; padding:9px 10px; border:1px solid var(--line); border-radius:8px; font:inherit; background:#fff; }
  input.mono, textarea.mono { font-family:ui-monospace,Consolas,monospace; font-size:13px; }
  textarea { width:100%; padding:9px 10px; border:1px solid var(--line); border-radius:8px; resize:vertical; background:#fafbfc; }
  button { padding:9px 14px; border:1px solid var(--line); border-radius:8px; background:#fff; font:inherit; cursor:pointer; }
  button.pri { background:var(--pri); border-color:var(--pri); color:#fff; }
  button.danger { background:var(--bad); border-color:var(--bad); color:#fff; }
  button:disabled { opacity:.55; cursor:default; }
  .badge { display:inline-block; padding:3px 10px; border-radius:999px; font-size:13px; font-weight:600; }
  .b-demo { background:#e3f2fd; color:#0b5394; } .b-real { background:#fdecea; color:var(--bad); }
  .b-run { background:#e6f4ea; color:var(--ok); } .b-pause { background:#fff4e0; color:var(--warn); }
  .msg { margin:8px 0 0; font-size:14px; white-space:pre-wrap; word-break:break-word; }
  .msg.ok { color:var(--ok); } .msg.bad { color:var(--bad); }
  .step { display:inline-block; width:22px; height:22px; line-height:22px; text-align:center; border-radius:50%; background:var(--pri); color:#fff; font-size:13px; margin-right:6px; }
  .tpl { border-top:1px solid var(--line); padding-top:10px; margin-top:10px; }
  .tpl b { font-size:14px; }
  table { width:100%; border-collapse:collapse; font-size:13px; }
  th, td { text-align:left; padding:6px 6px; border-bottom:1px solid var(--line); vertical-align:top; }
  .ok-t { color:var(--ok); } .bad-t { color:var(--bad); }
  ol { padding-left:20px; margin:6px 0; } li { margin:4px 0; }
  details summary { cursor:pointer; font-weight:600; }
  .hide { display:none; }
  .warnbox { background:#fdecea; border:1px solid #f5c2c0; border-radius:8px; padding:10px; margin:8px 0; font-size:14px; }
</style>
</head>
<body>
<div class="wrap">

<div id="login" class="card hide">
  <h1>Bot Entrade – Quản trị</h1>
  <p class="mute">Nhập mật khẩu quản trị (ADMIN_KEY) bạn đã đặt khi cài bot.</p>
  <label for="pw">Mật khẩu quản trị</label>
  <input id="pw" type="password" autocomplete="current-password" onkeydown="if(event.key==='Enter')doLogin()">
  <div class="row"><button class="pri" onclick="doLogin()">Đăng nhập</button></div>
  <div id="loginMsg" class="msg"></div>
</div>

<div id="app" class="hide">
  <div class="top">
    <h1>Bot Entrade – Quản trị</h1>
    <div class="row" style="margin:0">
      <span id="badgeMode" class="badge"></span>
      <span id="badgeRun" class="badge"></span>
      <button id="btnPause" onclick="togglePause()"></button>
      <button onclick="doLogout()">Đăng xuất</button>
    </div>
  </div>

  <div class="card">
    <h2><span class="step">1</span>Tài khoản Entrade</h2>
    <div id="credsInfo" class="mute"></div>
    <label for="eu">Số điện thoại đăng nhập Entrade</label>
    <input id="eu" type="text" autocomplete="off" inputmode="numeric">
    <label for="ep">Mật khẩu Entrade</label>
    <input id="ep" type="password" autocomplete="new-password">
    <div class="row"><button class="pri" id="btnCreds" onclick="saveCreds()">Lưu và kiểm tra đăng nhập</button>
      <button id="btnTestLogin" onclick="testLogin()">Kiểm tra lại tài khoản đã lưu</button></div>
    <div class="mute">Mật khẩu được mã hóa trước khi lưu trong kho của chính bạn và không bao giờ hiển thị lại trên trang này.</div>
    <div id="credsMsg" class="msg"></div>
  </div>

  <div class="card">
    <h2><span class="step">2</span>Thử đặt lệnh (chỉ chạy ở chế độ demo)</h2>
    <div class="mute">Bot đặt một lệnh nằm xa giá thị trường rồi hủy ngay, nên không để lại lệnh hay vị thế nào. Nếu thấy "thành công" nghĩa là đường đi từ bot tới Entrade đã thông.</div>
    <div class="row"><button class="pri" onclick="testOrder('buy')">Thử mua 1 hợp đồng</button><button onclick="testOrder('sell')">Thử bán 1 hợp đồng</button></div>
    <div id="orderMsg" class="msg"></div>
  </div>

  <div class="card">
    <h2><span class="step">3</span>Cài cảnh báo trên TradingView</h2>
    <div class="mute">Cần tài khoản TradingView gói trả phí và đã bật xác thực hai lớp (2FA) thì mới dùng được webhook.</div>
    <ol>
      <li>Mở biểu đồ, bấm biểu tượng đồng hồ <b>Tạo cảnh báo</b> (phím Alt + A).</li>
      <li>Ở ô <b>Condition</b> chọn chỉ báo hoặc chiến lược của bạn; ở <b>Expiration</b> chọn thời hạn (cảnh báo hết hạn là bot ngừng nhận tín hiệu).</li>
      <li>Sang thẻ <b>Notifications</b>, bật <b>Webhook URL</b> và dán địa chỉ bên dưới.</li>
      <li>Ở ô <b>Message</b>, xóa hết chữ có sẵn rồi dán một trong các mẫu bên dưới.</li>
      <li>Bấm <b>Create</b>.</li>
    </ol>
    <label>Địa chỉ webhook (dán vào ô Webhook URL). Đừng chia sẻ cho ai vì có khóa bí mật trong đó.</label>
    <div class="row"><input id="whUrl" class="mono" type="text" readonly style="flex:1;min-width:220px"><button onclick="copyId('whUrl',this)">Copy</button></div>
    <div class="row"><button id="btnRegen" onclick="regenKey()">Đổi khóa webhook</button><span class="mute">Đổi khóa thì phải dán lại địa chỉ mới vào các cảnh báo cũ.</span></div>
    <div id="keyMsg" class="msg"></div>

    <div class="row">
      <div style="flex:1;min-width:140px"><label for="sym">Mã hợp đồng</label><input id="sym" type="text" value="VN30F1M" oninput="renderTpl()"></div>
      <div style="width:120px"><label for="vol">Khối lượng</label><input id="vol" type="number" min="1" value="1" oninput="renderTpl()"></div>
    </div>
    <div id="tpls"></div>
  </div>

  <div class="card">
    <h2>Lịch sử lệnh gần đây</h2>
    <div class="row"><button onclick="loadState()">Làm mới</button></div>
    <div id="events"></div>
  </div>

  <div class="card">
    <details>
      <summary>Chế độ tiền thật (nâng cao)</summary>
      <div class="warnbox"><b>Cẩn thận:</b> ở chế độ tiền thật, mọi cảnh báo TradingView sẽ đặt lệnh thật trên tài khoản Entrade của bạn. Hãy chạy demo ổn định trước. Bạn tự chịu trách nhiệm về lệnh được gửi đi.</div>
      <div id="modeReal" class="hide">
        <label for="cf">Gõ chữ <b>TIEN THAT</b> để xác nhận</label>
        <input id="cf" type="text" autocomplete="off">
        <label for="cpw">Nhập lại mật khẩu quản trị</label>
        <input id="cpw" type="password" autocomplete="off">
        <div class="row"><button class="danger" onclick="setMode('real')">Chuyển sang tiền thật</button></div>
      </div>
      <div id="modeDemo" class="hide"><div class="row"><button class="pri" onclick="setMode('demo')">Quay về chế độ demo</button></div></div>
      <div id="modeMsg" class="msg"></div>
    </details>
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
    if (d._status === 401) { show(false); return; }
    if (!d.ok) { show(false); say('loginMsg', d.error, false); return; }
    S = d; show(true); render();
  });
}
function show(app) { $('login').className = 'card' + (app ? ' hide' : ''); $('app').className = app ? '' : 'hide'; }

function doLogin() {
  api('login', { password: $('pw').value }).then(function (d) {
    if (d.ok) { $('pw').value = ''; say('loginMsg', ''); loadState(); } else say('loginMsg', d.error, false);
  });
}
function doLogout() { api('logout', {}).then(function () { S = null; show(false); }); }

function render() {
  var real = S.mode === 'real';
  $('badgeMode').textContent = real ? 'TIỀN THẬT' : 'DEMO (giả lập)';
  $('badgeMode').className = 'badge ' + (real ? 'b-real' : 'b-demo');
  $('badgeRun').textContent = S.paused ? 'ĐANG TẠM DỪNG' : 'ĐANG CHẠY';
  $('badgeRun').className = 'badge ' + (S.paused ? 'b-pause' : 'b-run');
  $('btnPause').textContent = S.paused ? 'Bật lại bot' : 'Tạm dừng bot';
  $('credsInfo').textContent = S.hasCreds ? ('Đã lưu tài khoản: ' + S.credsUser + (S.credsSource === 'secret' ? ' (đặt bằng secret của Cloudflare)' : '')) : 'Chưa có tài khoản. Hãy nhập bên dưới.';
  $('whUrl').value = S.origin + '/trade/' + S.webhookKey;
  $('btnRegen').disabled = !!S.keyFromSecret;
  $('modeReal').className = real ? 'hide' : '';
  $('modeDemo').className = real ? '' : 'hide';
  renderTpl(); renderEvents();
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
    if (d.ok) say('orderMsg', 'Thành công (' + d.mode + '): đặt ' + (d.side === 'NB' ? 'mua' : 'bán') + ' ' + d.symbol + ' giá ' + d.price + ', mã lệnh ' + d.orderId + (d.cancelled ? ', đã hủy ngay.' : '.'), true);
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
function regenKey() {
  if (!confirm('Đổi khóa webhook? Các cảnh báo TradingView hiện có sẽ ngừng chạy cho tới khi bạn dán địa chỉ mới.')) return;
  api('regen-key', {}).then(function (d) { if (d.ok) { say('keyMsg', 'Đã đổi khóa. Hãy copy địa chỉ mới.', true); loadState(); } else say('keyMsg', d.error, false); });
}

function cleanSym() { return ($('sym').value || 'VN30F1M').replace(/[^A-Za-z0-9]/g, '') || 'VN30F1M'; }
function renderTpl() {
  if (!S) return;
  var s = cleanSym(), v = Math.max(1, parseInt($('vol').value, 10) || 1);
  var q = function (side, extra) { return '{"symbol":"' + s + '","side":"' + side + '","type":"MTL","volume":' + v + (extra || '') + '}'; };
  var list = [
    ['Mua (giá thị trường)', 'Mỗi khi cảnh báo kích hoạt, bot mua ' + v + ' hợp đồng.', q('buy')],
    ['Bán (giá thị trường)', 'Mỗi khi cảnh báo kích hoạt, bot bán ' + v + ' hợp đồng.', q('sell')],
    ['Mua và đóng vị thế bán đang có (đảo chiều)', 'Dùng khi tín hiệu mua cũng nghĩa là thoát lệnh bán cũ.', q('buy', ',"close_opposite":true')],
    ['Bán và đóng vị thế mua đang có (đảo chiều)', 'Dùng khi tín hiệu bán cũng nghĩa là thoát lệnh mua cũ.', q('sell', ',"close_opposite":true')],
    ['Đóng toàn bộ vị thế', 'Đóng mọi vị thế đang mở của mã này.', '{"action":"close","symbol":"' + s + '"}'],
    ['Chiến lược (strategy) tự điền hướng và khối lượng', 'Chỉ dùng với cảnh báo của Strategy trên TradingView.', '{"symbol":"' + s + '","side":"{{strategy.order.action}}","type":"MTL","volume":{{strategy.order.contracts}},"close_opposite":true}']
  ];
  var box = $('tpls'); box.textContent = '';
  list.forEach(function (it, i) {
    var d = document.createElement('div'); d.className = 'tpl';
    var b = document.createElement('b'); b.textContent = it[0];
    var p = document.createElement('div'); p.className = 'mute'; p.textContent = it[1];
    var t = document.createElement('textarea'); t.className = 'mono'; t.rows = 2; t.readOnly = true; t.value = it[2]; t.id = 'tpl' + i;
    var r = document.createElement('div'); r.className = 'row';
    var c = document.createElement('button'); c.textContent = 'Copy'; c.onclick = function () { copyId('tpl' + i, c); };
    r.appendChild(c);
    d.appendChild(b); d.appendChild(p); d.appendChild(t); d.appendChild(r); box.appendChild(d);
  });
}
function copyId(id, btn) {
  var el = $(id); var text = el.value;
  var done = function () { var old = btn.textContent; btn.textContent = 'Đã copy'; setTimeout(function () { btn.textContent = old; }, 1500); };
  if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(text).then(done, function () { el.select(); document.execCommand('copy'); done(); });
  else { el.select(); document.execCommand('copy'); done(); }
}
function renderEvents() {
  var box = $('events'); box.textContent = '';
  if (!S.events.length) { box.textContent = 'Chưa có lệnh nào.'; box.className = 'mute'; return; }
  box.className = '';
  var t = document.createElement('table');
  var h = document.createElement('tr');
  ['Thời gian', 'Kết quả', 'Nội dung'].forEach(function (x) { var th = document.createElement('th'); th.textContent = x; h.appendChild(th); });
  t.appendChild(h);
  S.events.forEach(function (e) {
    var tr = document.createElement('tr');
    var a = document.createElement('td'); a.textContent = new Date(e.t).toLocaleString('vi-VN');
    var b = document.createElement('td'); b.textContent = e.ok ? 'Thành công' : 'Lỗi'; b.className = e.ok ? 'ok-t' : 'bad-t';
    var c = document.createElement('td');
    var what = (e.action === 'close' ? 'Đóng vị thế ' : (e.side === 'NB' ? 'Mua ' : e.side === 'NS' ? 'Bán ' : '')) + (e.symbol || '') + (e.volume ? ' x' + e.volume : '') + (e.price ? ' @' + e.price : '') + (e.mode ? ' [' + e.mode + ']' : '');
    c.textContent = e.ok ? what + (e.orderId ? ' (lệnh ' + e.orderId + ')' : '') : what + ' – ' + (e.error || '');
    tr.appendChild(a); tr.appendChild(b); tr.appendChild(c); t.appendChild(tr);
  });
  box.appendChild(t);
}

loadState();
</script>
</body>
</html>`;
