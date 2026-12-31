// Giao diện trang quản trị (một trang HTML tự chứa, không tải gì từ bên ngoài).
// Lưu ý khi sửa: không dùng dấu ` hay ${ bên trong, vì chuỗi này nằm trong template literal.

export const PAGE_HTML = String.raw`<!doctype html>
<html lang="vi">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex,nofollow">
<title>Bot Phái Sinh – Quản trị</title>
<style>
  :root { --bg:#f5f5f5; --card:#fff; --ink:#333; --mute:#6c6d6d; --line:#e3e3e3; --pri:#91121c; --pri2:#760e16; --soft:#fbeeee; --ok:#1a7f37; --bad:#c62828; --warn:#b26a00; }
  * { box-sizing:border-box; }
  body { margin:0; font:14px/1.5 "Be Vietnam Pro",system-ui,-apple-system,"Segoe UI",Roboto,sans-serif; background:var(--bg); color:var(--ink); }
  .wrap { max-width:1040px; margin:0 auto; padding:0 16px 16px; }
  .bar { background:#fff; border-bottom:1px solid var(--line); }
  .bar .in { max-width:1040px; margin:0 auto; padding:10px 16px; display:flex; align-items:center; gap:10px; flex-wrap:wrap; justify-content:space-between; }
  .brand { display:flex; align-items:center; gap:8px; font-weight:700; font-size:16px; }
  .logo { height:24px; width:auto; vertical-align:middle; margin-right:8px; } h1 .logo { height:34px; margin:0 0 6px; }
  .chbox { margin-top:8px; border:1px solid var(--line); border-radius:12px; padding:6px; background:#fff; } .chbox svg { width:100%; height:auto; display:block; } .chbox text { font-family:inherit; }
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
  input[type=text], input[type=password], input[type=number], input[type=date] { width:100%; padding:9px 12px; border:1px solid var(--line); border-radius:10px; font:inherit; background:#fff; color:var(--ink); }
  textarea { width:100%; padding:9px 12px; border:1px solid var(--line); border-radius:10px; font:inherit; background:#fff; color:var(--ink); resize:vertical; }
  .linkbtn { display:inline-block; padding:9px 18px; border-radius:40px; background:var(--pri); color:#fff; font-weight:600; text-decoration:none; }
.envbox { border:1px solid var(--line); border-left-width:4px; border-radius:10px; padding:8px 12px 10px; margin-top:10px; }
  .envbox.sb { border-left-color:var(--ok); }
  .envbox.rl { border-left-color:var(--bad); }
  .envtitle { font-weight:600; font-size:13px; margin-bottom:2px; }
  .badge.bad { background:#fdeaea; color:var(--bad); }
  .rs-bar { height:10px; border-radius:6px; background:#eee; overflow:hidden; margin:4px 0 8px; }
  .rs-bar i { display:block; height:100%; background:var(--ok); }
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
  .list .li.acc { flex-wrap:wrap; } .list .li.acc .l { flex:1 1 100%; } .list .li.acc .r { display:flex; flex-wrap:wrap; gap:6px; text-align:left; } .b-demo,.b-real { white-space:normal; }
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
  /* Nhật ký bot */
  .ev { border:1px solid var(--line); border-left:5px solid #bbb; border-radius:12px; padding:10px 12px; margin:8px 0; background:#fff; }
  .ev.k-buy { border-left-color:var(--ok); } .ev.k-sell { border-left-color:var(--bad); } .ev.k-close { border-left-color:#607d8b; }
  .ev.k-av { border-left-color:#6a3fb5; } .ev.k-login { border-left-color:#0b5394; }
  .ev.fail { background:#fff7f6; }
  .ev-top { display:flex; gap:10px; align-items:flex-start; justify-content:space-between; }
  .ev-l { display:flex; gap:10px; align-items:flex-start; min-width:0; flex:1 1 0; }
  .ev-badge { flex:none; min-width:58px; text-align:center; padding:3px 8px; border-radius:8px; font-size:12px; font-weight:700; letter-spacing:.3px; background:#eee; color:#555; }
  .k-buy .ev-badge { background:#e6f4ea; color:var(--ok); } .k-sell .ev-badge { background:#fdecea; color:var(--bad); }
  .k-close .ev-badge { background:#eceff1; color:#455a64; } .k-av .ev-badge { background:#efe8fa; color:#6a3fb5; } .k-login .ev-badge { background:#e8f1fb; color:#0b5394; }
  .ev-title { font-weight:700; word-break:break-word; }
  .chips { display:flex; flex-wrap:wrap; gap:5px; margin-top:4px; }
  .chip { display:inline-block; padding:1px 8px; border-radius:6px; background:#f1f1f1; color:#555; font-size:12px; }
  .chip.acc { background:#fbeeee; color:var(--pri); }
  .ev-r { text-align:right; flex:none; }
  .ev-time { font-size:12px; color:var(--mute); margin-top:3px; }
  .ev-note { margin-top:6px; font-size:13px; color:#444; }
  .ev-err { margin-top:6px; font-size:13px; color:var(--bad); background:#fdecea; border-radius:8px; padding:6px 10px; word-break:break-word; }
  .ev details { margin-top:6px; } .ev summary { cursor:pointer; font-size:12px; color:var(--mute); }
  .kv { display:grid; grid-template-columns:repeat(auto-fit,minmax(150px,1fr)); gap:6px 14px; margin-top:6px; }
  .kv .k { font-size:11px; color:var(--mute); } .kv .v { font-size:13px; word-break:break-word; }
  .day { margin:14px 0 2px; font-size:12px; font-weight:700; color:var(--mute); text-transform:uppercase; letter-spacing:.4px; }
  .tools { display:flex; gap:10px; flex-wrap:wrap; align-items:center; }
  select { padding:7px 10px; border:1px solid var(--line); border-radius:10px; font:inherit; background:#fff; color:var(--ink); max-width:100%; }

  /* Vị thế (deal) */
  .deal { border:1px solid var(--line); border-left:5px solid #bbb; border-radius:12px; padding:12px 14px; margin:10px 0; background:#fff; }
  .deal.buy { border-left-color:var(--ok); } .deal.sell { border-left-color:var(--bad); }
  .deal-h { display:flex; justify-content:space-between; gap:10px; align-items:flex-start; flex-wrap:wrap; }
  .deal-sym { font-weight:700; font-size:16px; } .deal-sym .sd { margin-right:8px; }
  .sd { display:inline-block; padding:1px 9px; border-radius:6px; font-size:12px; font-weight:700; background:#eee; color:#555; }
  .sd.b { background:#e6f4ea; color:var(--ok); } .sd.s { background:#fdecea; color:var(--bad); }
  .deal-pl { text-align:right; } .deal-pl .big { font-size:22px; font-weight:800; line-height:1.1; } .deal-pl small { display:block; font-size:12px; color:var(--mute); }
  .deal .kv { grid-template-columns:repeat(auto-fit,minmax(120px,1fr)); margin-top:10px; padding-top:10px; border-top:1px solid var(--line); }
  .deal .kv .v { font-weight:600; font-size:14px; } .deal .kv .v small { font-weight:400; color:var(--mute); }
  .deal-tot { display:flex; justify-content:space-between; gap:10px; flex-wrap:wrap; padding:10px 14px; border-radius:12px; background:#fafafa; border:1px solid var(--line); margin-top:6px; font-weight:600; }
  .foot { font-size:12px; color:var(--mute); font-style:italic; margin-top:6px; }
  /* Avatar */
  .hours { border-radius:10px; padding:8px 12px; font-size:13px; margin:10px 0; background:#e6f4ea; color:#14532d; }
  .hours.off { background:#fff4e0; color:#7a4a00; }
  .bots { display:grid; grid-template-columns:repeat(auto-fill,minmax(310px,1fr)); gap:12px; margin-top:8px; }
  .bot { border:1px solid var(--line); border-radius:14px; padding:14px; background:#fff; display:flex; flex-direction:column; gap:8px; }
  .bot.off { background:#fafafa; }
  .bot-h { display:flex; justify-content:space-between; gap:8px; align-items:flex-start; }
  .bot-name { font-weight:700; font-size:15px; word-break:break-word; } .bot-name small { color:var(--mute); font-weight:500; }
  .bot-sub { font-size:12px; color:var(--mute); }
  .bot-pl { font-size:24px; font-weight:800; line-height:1.1; } .bot-pl small { font-size:12px; font-weight:500; color:var(--mute); margin-left:4px; }
  .lim { height:8px; background:#eee; border-radius:99px; overflow:hidden; margin-top:4px; } .lim i { display:block; height:100%; background:var(--ok); border-radius:99px; }
  .lim i.w { background:#e6a100; } .lim i.d { background:var(--bad); }
  .lim-t { font-size:12px; color:var(--mute); display:flex; justify-content:space-between; gap:8px; flex-wrap:wrap; }
  .bot-act { display:flex; gap:6px; flex-wrap:wrap; margin-top:2px; } .bot-act button { flex:1 1 auto; }
  .pan { background:#fafafa; border:1px dashed #cfcfcf; border-radius:10px; padding:10px; }
  .pan .chips button { padding:3px 10px; font-size:12px; min-height:0; }
  .env-note { font-size:12px; color:var(--warn); }
  .empty { text-align:center; padding:26px 10px; color:var(--mute); border:1px dashed var(--line); border-radius:12px; margin-top:8px; }
  .empty b { display:block; color:var(--ink); font-size:15px; margin-bottom:4px; }
  .newbot { border:1px solid var(--line); border-radius:12px; padding:10px 12px; background:#fffdfa; } .newbot[open] { background:#fff; }
  .blist { margin-top:6px; border:1px solid var(--line); border-radius:12px; overflow:hidden; background:#fff; }
  .brow { display:grid; grid-template-columns:minmax(0,2.2fr) 84px minmax(0,1.1fr) 110px 70px 92px; gap:10px; align-items:center; padding:8px 12px; border-top:1px solid var(--line); font-size:13px; cursor:pointer; }
  .brow:first-child { border-top:0; } .brow:hover { background:#faf7f2; } .brow.head { cursor:default; background:#faf7f2; font-size:11px; font-weight:700; color:var(--mute); text-transform:uppercase; }
  .brow.off .bn { color:var(--mute); } .brow .bn { font-weight:600; white-space:nowrap; overflow:hidden; text-overflow:ellipsis; } .brow .bn small { color:var(--mute); font-weight:400; }
  .brow .pl { text-align:right; font-weight:700; } .brow .pl.pos { color:var(--ok); } .brow .pl.neg { color:var(--bad); }
  .brow .bar { height:6px; background:#eee; border-radius:3px; overflow:hidden; } .brow .bar i { display:block; height:100%; background:var(--ok); } .brow .bar i.w { background:var(--warn); } .brow .bar i.d { background:var(--bad); }
  .bdetail { padding:0 12px 12px; border-top:1px solid var(--line); background:#fffdfa; } .bdetail .bot { border:0; padding:8px 0 0; }
  .pager { display:flex; gap:6px; align-items:center; justify-content:flex-end; margin-top:8px; font-size:12px; color:var(--mute); }
  @media (max-width:640px) { .brow { grid-template-columns:minmax(0,1fr) auto; } .brow .hide-m { display:none; } .brow.head { display:none; } }
  .sec-h { margin:16px 0 0; font-size:12px; font-weight:700; color:var(--mute); text-transform:uppercase; letter-spacing:.4px; }
  .strat { display:grid; grid-template-columns:1fr 1fr; gap:10px; margin-top:8px; }
  .strat > div { border-radius:10px; padding:8px 12px; font-size:13px; } .strat .in { background:#e6f4ea; } .strat .out { background:#fdecea; }
  .strat b { display:block; font-size:11px; text-transform:uppercase; letter-spacing:.4px; margin-bottom:2px; }
  @media (max-width:640px) { .strat { grid-template-columns:1fr; } .bots { grid-template-columns:1fr; } .ev-top { flex-wrap:wrap; } .ev-r { text-align:left; display:flex; gap:8px; align-items:center; } }

</style>
</head>
<body>

<div id="setup" class="wrap hide">
  <div class="card login" style="max-width:520px">
    <h1>Chào mừng đến với Bot Phái Sinh</h1>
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
    <h1><img class="logo" alt="Phaisinh.online" src="data:image/png;base64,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"><br>Bot Phái Sinh</h1>
    <p class="mute">Nhập mật khẩu quản trị bạn đã đặt ở lần vào đầu tiên.</p>
    <label for="pw">Mật khẩu quản trị</label>
    <input id="pw" type="password" autocomplete="current-password" onkeydown="if(event.key==='Enter')doLogin()">
    <div class="row" style="margin-top:12px"><button class="pri" onclick="doLogin()">Đăng nhập</button></div>
    <div id="loginMsg" class="msg"></div>
  </div>
</div>

<div id="app" class="hide">
  <div class="bar"><div class="in">
    <div class="brand"><img class="logo" alt="Phaisinh.online" src="data:image/png;base64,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"><span>Bot Phái Sinh</span> <span class="mute" style="font-weight:400">TradingView</span></div>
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
      <h2>Bắt đầu nhanh: 3 bước <button class="sm" style="margin-left:auto" onclick="hideWelcome(true)" title="Tắt khung này" aria-label="Tắt khung bắt đầu nhanh">✕</button></h2>
      <ol class="steps">
        <li><b>Nhập tài khoản Entrade</b> ở tab Cài đặt bên dưới (số điện thoại và mật khẩu đăng nhập Entrade). Bot đang ở chế độ <b>demo</b>: chỉ giả lập, chưa dùng tiền thật.</li>
        <li>Sang tab <b>TradingView</b>: copy địa chỉ webhook và nội dung mẫu, dán vào cảnh báo TradingView (có hướng dẫn từng bước).</li>
        <li>Bấm <b>Thử ngay trên tài khoản demo</b> để xem bot đặt lệnh, rồi xem kết quả ở tab <b>Theo dõi</b>. Chỉ chuyển sang tiền thật khi bạn đã thử kỹ.</li>
      </ol>
    </div>
    <div id="welcomeBack" class="mute hide" style="margin:0 0 8px"><a href="#" onclick="hideWelcome(false);return false">Hiện lại hướng dẫn bắt đầu nhanh</a></div>
    <div class="tabs">
      <button class="tab" data-tab="ac" onclick="tab('ac')">Tài khoản</button>
      <button class="tab" data-tab="tv" onclick="tab('tv')">TradingView</button>
      <button class="tab" id="tabPf" data-tab="pf" onclick="tab('pf')">Theo dõi</button>
      <button class="tab" id="tabAv" data-tab="av" onclick="tab('av')">Avatar</button>
      <button class="tab" data-tab="log" onclick="tab('log')">Nhật ký bot</button>
      <button class="tab" data-tab="adv" onclick="tab('adv')">Nâng cao</button>
      <button class="tab" data-tab="help" onclick="tab('help')">Hỗ trợ</button>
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
      <div id="brokerSetup" class="card welcome hide">
        <h2>Bạn giao dịch ở sàn nào?</h2>
        <div class="mute">Chọn sàn bạn dùng, bot chỉ hiện phần của sàn đó. Có thể đổi lại bất cứ lúc nào.</div>
        <div class="row" style="margin-top:10px"><button class="pri" onclick="pickBrokers(true,false)">Entrade</button><button class="pri" onclick="pickBrokers(false,true)">DNSE</button><button class="pri" onclick="pickBrokers(true,true)">Cả hai</button></div>
        <div id="brokerSetupMsg" class="msg"></div>
      </div>
      <div id="brokerBar" class="card hide">
        <div class="row" style="align-items:center">
          <b>Sàn đang dùng:</b>
          <label style="display:flex;gap:6px;align-items:center;margin:0"><input type="checkbox" id="bkEn" style="width:auto" onchange="saveBrokers()"> Entrade</label>
          <label style="display:flex;gap:6px;align-items:center;margin:0"><input type="checkbox" id="bkDn" style="width:auto" onchange="saveBrokers()"> DNSE</label>
        </div>
        <div class="mute" id="modeSummary" style="margin-top:6px"></div>
        <div class="mute">Tắt một sàn không xóa tài khoản hay khóa đã lưu, bot chỉ ngừng dùng sàn đó.</div>
        <div id="bkMsg" class="msg"></div>
      </div>
      <div id="acPwBox" class="card hide">
        <label for="acPw">Có tài khoản đang chạy tiền thật: nhập lại mật khẩu quản trị để thêm, sửa, xóa tài khoản hoặc nhóm, và để tắt sàn</label>
        <input id="acPw" type="password" autocomplete="off">
      </div>
      <div class="seg" id="acSeg">
        <button data-s="en" id="segEn" onclick="acSub('en')">Entrade</button>
        <button data-s="dn" id="segDn" onclick="acSub('dn')">DNSE</button>
        <button data-s="gr" onclick="acSub('gr')">Nhóm tài khoản</button>
      </div>
            <div id="sub-en" class="hide">
      <div class="grid">
        <div class="card">
          <h2>Tài khoản Entrade</h2>
          <div class="mute">Entrade có hai chế độ dùng <b>cùng một tài khoản đăng nhập</b>: <b>Demo</b> (giả lập) và <b>Real</b> (tiền thật). <b>Mỗi tài khoản có chế độ riêng</b>, mặc định luôn là Demo; bật tiền thật bằng nút trên thẻ tài khoản đó. Cảnh báo TradingView không ghi account hoặc group sẽ đặt cho tài khoản đầu tiên trong danh sách.</div>
          <div id="acList" class="list" style="margin-top:8px"></div>
        </div>
        <div class="card">
          <h2 id="acFormTitle">Thêm tài khoản Entrade</h2>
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
        <h2><span class="num">2</span>Kiểm tra đường truyền (chỉ tài khoản đang ở demo)</h2>
        <div class="mute">Bot đặt một lệnh nằm xa giá thị trường rồi hủy ngay, không để lại vị thế. Thấy "thành công" nghĩa là đường đi từ bot tới Entrade đã thông. Lưu ý: trong phiên ATO/ATC sàn không cho hủy lệnh.</div>
        <div class="row" style="margin-top:10px;align-items:center"><label for="toSel" style="margin:0">Tài khoản</label><select id="toSel"></select><button class="pri" onclick="testOrder('buy')">Thử mua 1 hợp đồng</button><button onclick="testOrder('sell')">Thử bán 1 hợp đồng</button></div>
        <div id="orderMsg" class="msg"></div>
      </div>
      </div>
      <div id="sub-dn" class="hide">
      <div class="card">
        <h2>Tài khoản DNSE</h2>
        <div class="mute">DNSE có hai môi trường tách biệt, <b>mỗi môi trường một bộ API Key/Secret riêng</b>: <b>Sandbox</b> (thử nghiệm, lệnh giả lập) và <b>Real</b> (tiền thật). Bot ở chế độ <b>demo</b> chỉ dùng Sandbox; chuyển sang <b>tiền thật</b> mới dùng Real. Thiếu khóa của môi trường đang chạy thì báo lỗi, không bao giờ dùng nhầm môi trường kia.</div>
        <div id="dnList" class="list" style="margin-top:8px"></div>
      </div>
      <div class="card" id="otpCard">
        <h2>OTP DNSE hôm nay</h2>
        <div class="mute">DNSE cần mã OTP để đặt lệnh, mỗi mã dùng được khoảng 8 giờ. <b>Mỗi tài khoản DNSE có OTP riêng</b>, đúng loại đã đăng ký với DNSE (OTP email <b>hoặc</b> Smart OTP, chọn khi thêm tài khoản). Có thể bật nhận OTP trên Telegram ở tab Nâng cao.</div>
        <div class="mute" id="otpIntro" style="margin-top:6px"></div>
        <div id="otpList" style="margin-top:8px"></div>
        <div id="otpMsg" class="msg"></div>
      </div>
      <div class="card">
        <h2 id="dnFormTitle">Thêm tài khoản DNSE (OpenAPI)</h2>
        <div class="mute">Tạo API Key trên web DNSE (mục LightSpeed API), mỗi môi trường tạo một bộ. Bắt đầu bằng <b>Sandbox</b>. Khóa được mã hóa và không hiển thị lại.</div>
        <label for="dnName">Tên gọi (ghi trong cảnh báo, ví dụ DNSE chính)</label>
        <input id="dnName" type="text" maxlength="40" autocomplete="off">
        <label for="dnOtp">Loại OTP bạn đã đăng ký với DNSE</label>
        <select id="dnOtp"><option value="email_otp">OTP qua email</option><option value="smart_otp">Smart OTP (ứng dụng DNSE)</option></select>
        <div class="mute">DNSE chỉ cho dùng <b>một</b> loại OTP tại một thời điểm, và loại này phải đăng ký hoặc đổi với DNSE, không đổi được ở đây. Chọn đúng loại bạn đang dùng; chọn sai thì DNSE sẽ từ chối mã.</div>
        <div class="two" style="grid-template-columns:1fr 1fr">
          <div><label for="dnNo">Số tiểu khoản phái sinh (không bắt buộc)</label><input id="dnNo" type="text" autocomplete="off" inputmode="numeric" placeholder="ví dụ 0001000115"></div>
          <div><label for="dnLoan">Mã gói vay (không bắt buộc)</label><input id="dnLoan" type="text" autocomplete="off" inputmode="numeric"></div>
        </div>
        <div class="envbox sb"><div class="envtitle"><span class="badge ok">SANDBOX</span> Môi trường thử nghiệm, lệnh giả lập (dùng khi bot ở chế độ demo)</div>
        <div class="two" style="grid-template-columns:1fr 1fr">
          <div><label for="dnSbKey">Sandbox: API Key</label><input id="dnSbKey" type="text" autocomplete="off"></div>
          <div><label for="dnSbSec">Sandbox: API Secret</label><input id="dnSbSec" type="password" autocomplete="new-password"></div>
        </div></div>
        <div class="envbox rl"><div class="envtitle"><span class="badge bad">REAL</span> Tiền thật (chỉ dùng khi bot ở chế độ tiền thật)</div>
        <div class="two" style="grid-template-columns:1fr 1fr">
          <div><label for="dnPrKey">Real: API Key</label><input id="dnPrKey" type="text" autocomplete="off"></div>
          <div><label for="dnPrSec">Real: API Secret</label><input id="dnPrSec" type="password" autocomplete="new-password"></div>
        </div></div>
        <div class="row" style="margin-top:12px"><button class="pri" onclick="saveDnse()">Lưu tài khoản DNSE</button><button id="btnDnCancel" class="hide" onclick="resetDnForm()">Hủy sửa</button></div>
        <div class="mute" style="margin-top:8px">Để trống cả Key và Secret của một môi trường nếu chưa dùng (khi sửa, để trống là giữ nguyên). Để trống số tiểu khoản và gói vay thì bot tự tìm; nếu tự tìm lỗi, hãy nhập tay. Sau khi lưu, bấm Thử kết nối ở danh sách.</div>
        <div id="dnMsg" class="msg"></div>
      </div>
      </div>
      <div id="sub-gr" class="hide">
      <div class="card">
        <h2>Nhóm tài khoản (gồm cả Entrade và DNSE)</h2>
        <div class="mute">Gom vài tài khoản thành một nhóm để một cảnh báo đặt lệnh cho tất cả. Mỗi nhóm tối đa <b id="grMax"></b> tài khoản (chỉnh ở tab Nâng cao). Một tài khoản lỗi không làm các tài khoản khác dừng lại.</div>
        <div id="grList" style="margin-top:8px"></div>
        <div class="row" style="margin-top:10px"><button onclick="addGroup()">Thêm nhóm</button><button class="pri" onclick="saveGroups()">Lưu các nhóm</button></div>
        <div id="grMsg" class="msg"></div>
      </div>
      </div>
    </div>

    <div id="pane-av" class="hide">
      <div class="card">
        <h2>Bot Avatar <span id="avMode" class="badge" style="margin-left:4px"></span><button class="sm" style="margin-left:auto" id="btnAv" onclick="loadAvatar()">Làm mới</button></h2>
        <div class="tools">
          <div id="avAccBox" class="hide"><label for="avSel" style="margin:0 6px 0 0;display:inline">Tài khoản Entrade</label><select id="avSel" onchange="loadAvatar()"></select></div>
          <div class="mute" style="flex:1 1 100%">Bot Avatar thuộc về <b>từng tài khoản Entrade</b>: bảng dưới chỉ là bot của tài khoản đang chọn ở ô bên trên, mọi nút (chạy, dừng, nạp, rút tiền) chỉ tác động lên đúng tài khoản đó.</div>
          <div class="mute" style="flex:1 1 260px">Mỗi bot Avatar của Entrade có một tiểu khoản riêng và cần được nạp tiền. Chỉ thao tác với bot cùng môi trường với chế độ hiện tại.</div>
        </div>
        <div id="avHours" class="hours"></div>
        <div id="avPwBox" class="hide"><label for="avPw">Đang ở tiền thật: nhập lại mật khẩu quản trị để chạy, dừng hoặc chuyển tiền</label><input id="avPw" type="password" autocomplete="off"></div>
        <div id="avMsg" class="msg"></div>
        <div id="avSum" class="stats"></div>
        <details id="avNew" class="newbot" style="margin-top:12px"><summary style="cursor:pointer;font-weight:700">Chạy bot mới / triển khai lại <span class="mute" style="font-weight:400">(bấm để mở)</span></summary>
        <div class="mute">Chọn một chiến thuật bạn đã tạo trên Entrade. Tiểu khoản của bot mới chưa có tiền: nhập số tiền để bot chuyển từ tiểu khoản chính sang. Hạn mức lỗ là ngưỡng bot tự dừng, mức lỗ thực tế có thể lớn hơn khi giá chạy nhanh.</div>
        <label for="avStrat">Chiến thuật</label><select id="avStrat" onchange="renderStrat()" style="width:100%"></select>
        <div id="avStratInfo"></div>
        <div class="two" style="grid-template-columns:1fr 1fr">
          <div><label for="avLoss">Hạn mức lỗ tối đa (đ)</label><input id="avLoss" type="number" min="0" inputmode="numeric" placeholder="ví dụ 1000000"></div>
          <div><label for="avAmt">Số tiền nạp vào bot (đ)</label><input id="avAmt" type="number" min="0" inputmode="numeric" placeholder="ví dụ 5000000"></div>
        </div>
        <div id="avCfBox" class="hide"><label for="avCf">Tiền thật: gõ chữ <b>TIEN THAT</b> để xác nhận</label><input id="avCf" type="text" autocomplete="off"></div>
        <div class="row" style="margin-top:10px"><button class="pri" id="btnAvStart" onclick="startBot()">Chạy bot</button></div>
        <div id="avStartMsg" class="msg"></div>
        </details>
        <div id="avTools" class="tools hide" style="margin-top:10px"></div>
        <div id="avList"></div>
      </div>
    </div>

    <div id="pane-log" class="hide">
      <div class="card">
        <h2>Nhật ký bot <span class="mute" style="font-weight:400">(tín hiệu bot đã nhận)</span> <button class="sm" style="margin-left:auto" onclick="loadState()">Làm mới</button></h2>
        <div id="logSum" class="stats"></div>
        <div class="block-h" style="margin:14px 0 6px;font-weight:700;border-left:4px solid var(--pri);padding-left:8px">Diễn biến giá &amp; điểm vào/ra lệnh</div>
        <div class="tools"><select id="chDay" onchange="drawChart()"></select><select id="chSym" onchange="drawChart()"></select><select id="chRes" onchange="drawChart()"><option value="1">Nến 1 phút</option><option value="5" selected>Nến 5 phút</option><option value="15">Nến 15 phút</option></select></div>
        <div id="chBox" class="chbox"><div id="chMsg" class="mute"></div></div>
        <div class="mute" style="font-size:12px;margin-top:4px">Nền xanh = đang giữ LONG, nền đỏ = đang giữ SHORT. Tam giác là điểm bot nhận lệnh vào, vòng tròn là điểm đóng. Điểm vào lấy theo giá lệnh nếu có, không thì theo giá nến lúc đó (gần đúng, không phải giá khớp thật).</div>
        <div class="tools" style="margin-top:10px"><div class="seg" id="logRange" style="margin:0"></div><div id="logAccBox" class="hide"><select id="logAcc" onchange="renderEvents()"></select></div></div>
        <div id="logInfo" class="mute" style="margin-top:6px"></div>
        <div id="events"></div>
        <div id="logFull" class="warnbox hide"></div>
        <details style="margin-top:12px" id="arcBox"><summary style="cursor:pointer;font-weight:600">Nhật ký lưu trữ (xem lại tới <span id="arcDays">400</span> ngày)</summary>
          <div class="mute" style="margin-top:6px">Mọi tín hiệu còn được lưu theo ngày để xem lại khi cần, kể cả khi đã vượt giới hạn xem nhanh ở trên. Chọn khoảng ngày (tối đa 92 ngày mỗi lần).</div>
          <div class="row" style="margin-top:8px;align-items:end"><div><label for="arcFrom">Từ ngày</label><input id="arcFrom" type="date"></div><div><label for="arcTo">Đến ngày</label><input id="arcTo" type="date"></div><button class="sm" onclick="loadArchive(false)">Xem</button><button class="sm" onclick="loadArchive(true)">Tải CSV</button></div>
          <div id="arcMsg" class="msg"></div>
          <div id="arcList"></div>
        </details>
        <details style="margin-top:12px"><summary style="cursor:pointer;font-weight:600">Dọn nhật ký</summary>
          <div class="mute" style="margin-top:6px">Chỉ xóa phần xem nhanh ở trên, không xóa nhật ký lưu trữ và không ảnh hưởng lệnh, vị thế đã đặt trên Entrade. Khi phần xem nhanh đầy, mục cũ nhất tự bị bỏ khỏi đó nhưng vẫn còn trong nhật ký lưu trữ.</div>
          <div class="row" style="margin-top:8px">
            <button class="sm" onclick="clearLog(7)">Xóa mục cũ hơn 7 ngày</button>
            <button class="sm" onclick="clearLog(30)">Xóa mục cũ hơn 30 ngày</button>
            <button class="sm danger" onclick="clearLog(0)">Xóa toàn bộ</button>
          </div>
          <div id="logMsg" class="msg"></div>
        </details>
      </div>
    </div>

    <div id="pane-help" class="hide">
      <div class="card">
        <h2>Hỗ trợ và liên hệ tác giả</h2>
        <div class="mute">Cần hỗ trợ cài đặt, gặp lỗi hoặc muốn trao đổi thêm: nhắn tác giả qua Zalo.</div>
        <div class="row" style="margin-top:10px"><a class="linkbtn" href="https://zalo.me/84936316128" target="_blank" rel="noopener noreferrer">Nhắn Zalo cho tác giả</a></div>
        <div class="mute" style="margin-top:10px">Báo lỗi hoặc đề xuất tính năng: <a href="https://github.com/ChungkhoanPhaisinh/Entrade-TradingView-Bot/issues" target="_blank" rel="noopener noreferrer">GitHub của dự án</a>. Đừng gửi mật khẩu, khóa hay địa chỉ webhook có chứa khóa của bạn cho bất kỳ ai.</div>
      </div>
      <div class="card" style="text-align:center">
        <h2>Mời tác giả một ly cà phê</h2>
        <div class="mute">Bot này miễn phí và mã nguồn mở. Nếu thấy hữu ích, bạn có thể mời tác giả ly cà phê để có thêm động lực duy trì và hỗ trợ thêm. Hoàn toàn tự nguyện.</div>
        <img src="/qr-cafe.jpg" alt="Mã QR mời tác giả ly cà phê" style="width:260px;max-width:80%;margin-top:12px;border-radius:12px;border:1px solid var(--line)">
        <div class="mute" style="margin-top:6px">Mở ứng dụng ngân hàng hoặc ví và quét mã.</div>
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
        <label style="display:flex;gap:8px;align-items:center;margin-top:8px"><input type="checkbox" id="chkPre" onchange="setPreLogin()" style="width:auto"> Đăng nhập sẵn lúc 8h30 sáng các ngày trong tuần (giờ Việt Nam), để lệnh đầu tiên trong ngày không phải chờ đăng nhập. Tùy chọn: bot vẫn tự đăng nhập khi cần.</label>
        <div class="mute" id="preInfo" style="font-size:12px;margin-top:4px"></div>
      </div>
      <div class="card">
        <h2>Dữ liệu Entrade đã nhớ</h2>
        <div class="mute">Để mỗi cảnh báo chỉ tốn một lời gọi tới Entrade, bot nhớ sẵn phiên đăng nhập (khoảng 8 giờ), danh sách mã hợp đồng (12 giờ) và gói vay (24 giờ). Thường bạn không phải làm gì. Bấm nút dưới đây sau khi bạn <b>đổi gói vay</b> hoặc khi Entrade <b>đổi mã hợp đồng</b> và lệnh bị từ chối; lần đặt lệnh kế tiếp sẽ lấy dữ liệu mới.</div>
        <div class="row" style="margin-top:10px"><button onclick="refreshCache()">Làm mới dữ liệu Entrade</button></div>
        <div id="rcMsg" class="msg"></div>
      </div>
      <div class="card">
        <h2>Báo qua Telegram</h2>
        <div class="mute">Khi lệnh lỗi hoặc bị chặn, bot nhắn cho bạn ngay để bạn vào Entrade xử lý. Token bot được mã hóa, không hiển thị lại.</div>
        <div id="tgState" class="mute" style="margin-top:6px"></div>
        <details style="margin-top:8px"><summary style="cursor:pointer;font-weight:600">Cách tạo bot Telegram (1 phút)</summary>
          <ol class="mute" style="margin:6px 0 0 18px;padding:0">
            <li>Trong Telegram, nhắn <b>@BotFather</b>, gõ <b>/newbot</b>, đặt tên. Nó trả về <b>token</b> (dạng 123456789:AAH...).</li>
            <li>Nhắn một tin bất kỳ cho bot mới tạo của bạn (bấm Start).</li>
            <li>Lấy <b>Chat ID</b> của bạn: nhắn <b>@userinfobot</b>, nó trả về số id. Muốn báo vào nhóm thì thêm bot vào nhóm; Chat ID của nhóm bắt đầu bằng dấu trừ.</li>
            <li>Dán token và Chat ID vào đây, bấm Kết nối. Bot sẽ gửi một tin thử.</li>
          </ol>
        </details>
        <div class="two" style="grid-template-columns:1fr 1fr;margin-top:8px">
          <div><label for="tgTok">Token bot</label><input id="tgTok" type="password" autocomplete="off" placeholder="123456789:AAH..."></div>
          <div><label for="tgChat">Chat ID</label><input id="tgChat" type="text" autocomplete="off" placeholder="ví dụ 123456789"></div>
        </div>
        <div class="row" style="margin-top:10px"><button class="pri" onclick="tgSave()">Kết nối Telegram</button><button onclick="tgTest()" id="btnTgTest">Gửi tin thử</button><button class="danger" onclick="tgClear()" id="btnTgClear">Gỡ kết nối</button></div>
        <div class="two" style="grid-template-columns:1fr 1fr;margin-top:10px">
          <div><label for="tgMode">Báo khi nào</label><select id="tgMode" onchange="tgSettings()"><option value="errors">Chỉ khi lỗi hoặc bị chặn (khuyên dùng)</option><option value="all">Mọi lệnh (kể cả thành công)</option><option value="off">Tắt</option></select></div>
        </div>
        <label style="display:flex;gap:8px;align-items:center;margin-top:8px"><input type="checkbox" id="tgPos" onchange="tgSettings()" style="width:auto"> Kèm vị thế đang mở của tài khoản sau mỗi lệnh (tốn thêm 1 lời gọi mỗi tài khoản)</label>
        <label style="display:flex;gap:8px;align-items:center;margin-top:8px"><input type="checkbox" id="tgRecv" onchange="tgReceive()" style="width:auto"> Cho phép nhắn OTP DNSE cho bot Telegram (lệnh /otp)</label>
        <div class="mute">Bật thì bot nhận tin từ đúng Chat ID của bạn: gõ <b>/otp 123456</b> (mã theo loại OTP của tài khoản). Tài khoản dùng OTP email thì gõ <b>/otp</b> trước để DNSE gửi mã về email. Nhiều tài khoản DNSE thì thêm tên phía sau. Bot tự xóa tin chứa mã sau khi dùng. Nên dùng cuộc trò chuyện riêng với bot, không dùng nhóm.</div>
        <div id="tgMsg" class="msg"></div>
      </div>
      <div class="card">
        <h2>Chốt chặn: địa chỉ lạ và ngày nghỉ</h2>
        <label style="display:flex;gap:8px;align-items:center"><input type="checkbox" id="gdIp" style="width:auto"> Chỉ nhận cảnh báo từ địa chỉ IP của TradingView</label>
        <div class="mute">TradingView công bố 4 địa chỉ gửi webhook: <b id="gdTv"></b>. Bật thì địa chỉ khác bị chặn (HTTP 403) và ghi vào Nhật ký, kể cả khi có đúng khóa. Khi tự thử bằng curl hoặc từ máy khác, hãy thêm địa chỉ IP của bạn ở ô dưới. Nếu TradingView đổi địa chỉ, thêm địa chỉ mới vào đó.</div>
        <label for="gdExtra" style="margin-top:8px">Địa chỉ IP cho phép thêm (mỗi dòng một địa chỉ)</label>
        <textarea id="gdExtra" rows="2" placeholder="203.0.113.5"></textarea>
        <label for="gdDates" style="margin-top:8px">Ngày nghỉ, không đặt lệnh mới (mỗi dòng một ngày, dạng năm-tháng-ngày)</label>
        <textarea id="gdDates" rows="3" placeholder="2027-02-08"></textarea>
        <div class="mute">Ví dụ ngày nghỉ lễ của sàn. Bot không tự biết ngày lễ nên bạn tự thêm. Lệnh đóng vị thế vẫn chạy.</div>
        <div id="gdPwBox" class="hide"><label for="gdPw">Đang ở tiền thật: nhập lại mật khẩu quản trị</label><input id="gdPw" type="password" autocomplete="off"></div>
        <div class="row" style="margin-top:10px"><button class="pri" onclick="saveGuards()">Lưu chốt chặn</button></div>
        <div id="gdMsg" class="msg"></div>
      </div>
      <div class="card">
        <h2>Lời gọi ra ngoài mỗi lần chạy</h2>
        <div class="mute">Gói Cloudflare miễn phí cho khoảng <b id="rsLimit">50</b> lời gọi ra ngoài (Entrade, Telegram) mỗi lần chạy. Gần chạm giới hạn thì giảm số tài khoản trong nhóm, tắt "kèm vị thế", hoặc nâng gói Cloudflare.</div>
        <div id="rsBox" style="margin-top:8px"></div>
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
        <label style="display:flex;gap:8px;align-items:center;margin-top:10px"><input type="checkbox" id="chkSes" style="width:auto"> Chỉ đặt lệnh trong phiên khớp lệnh liên tục (9h00-14h30, thứ Hai đến thứ Sáu)</label>
        <div class="mute">Bật thì tín hiệu gửi vào phiên ATO, ATC hoặc ngoài giờ bị chặn và ghi vào Nhật ký bot. Lệnh đóng vị thế vẫn chạy bình thường. Bot không biết ngày nghỉ lễ.</div>
        <div class="mute">Gói Cloudflare miễn phí cho khoảng 50 lời gọi ra ngoài mỗi lần chạy. Mỗi tài khoản thường tốn 1 lời gọi (đặt lệnh), nhiều hơn nếu bật đóng vị thế ngược chiều hoặc dữ liệu nhớ đã hết hạn; mặc định 8 tài khoản mỗi nhóm.</div>
        <div id="lmPwBox" class="hide"><label for="lmPw">Đang ở tiền thật: nhập lại mật khẩu quản trị</label><input id="lmPw" type="password" autocomplete="off"></div>
        <div class="row" style="margin-top:10px"><button class="pri" onclick="saveLimits()">Lưu</button></div>
        <div id="lmMsg" class="msg"></div>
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
function tgSave() {
  api('telegram-save', { token: $('tgTok').value, chatId: $('tgChat').value }).then(function (d) {
    if (d.ok) { $('tgTok').value = ''; $('tgChat').value = ''; say('tgMsg', 'Đã kết nối. Kiểm tra Telegram, bot vừa gửi một tin thử.', true); loadState(); } else say('tgMsg', d.error, false);
  });
}
function tgTest() { api('telegram-test', {}).then(function (d) { say('tgMsg', d.ok ? 'Đã gửi tin thử, kiểm tra Telegram.' : d.error, !!d.ok); }); }
function tgClear() {
  if (!confirm('Gỡ kết nối Telegram? Bot sẽ không báo tin nữa.')) return;
  api('telegram-clear', {}).then(function (d) { say('tgMsg', d.ok ? 'Đã gỡ kết nối.' : d.error, !!d.ok); loadState(); });
}
function tgReceive() {
  var body = { enabled: $('tgRecv').checked }; if (S.anyReal) body.adminPassword = $('gdPw').value;
  api('telegram-receive', body).then(function (d) {
    say('tgMsg', d.ok ? (d.enabled ? 'Đã bật nhận OTP qua Telegram. Thử nhắn /otp cho bot.' : 'Đã tắt nhận OTP qua Telegram.') : d.error, !!d.ok);
    if (!d.ok) $('tgRecv').checked = !$('tgRecv').checked;
    loadState();
  });
}
function tgSettings() {
  api('telegram-settings', { mode: $('tgMode').value, positions: $('tgPos').checked }).then(function (d) { say('tgMsg', d.ok ? 'Đã lưu cách báo tin.' : d.error, !!d.ok); });
}
function lines(id) { return $(id).value.split(/[\s,;]+/).filter(Boolean); }
function saveGuards() {
  var body = { ipFilter: $('gdIp').checked, extraIps: lines('gdExtra'), blockedDates: lines('gdDates') };
  if (S.anyReal) body.password = $('gdPw').value;
  api('guards', body).then(function (d) {
    if (d.ok) { $('gdPw').value = ''; say('gdMsg', 'Đã lưu chốt chặn.', true); loadState(); } else say('gdMsg', d.error, false);
  });
}
function renderRunStats() {
  var R = S.runStats || {}, box = $('rsBox'); box.textContent = ''; $('rsLimit').textContent = R.limit || 50;
  var rows = [['Lần chạy gần nhất', R.last], ['Nhiều nhất trong ngày', R.dayMax], ['Nhiều nhất từ trước tới nay', R.allMax]];
  var any = false;
  rows.forEach(function (r) {
    var x = r[1]; if (!x) return; any = true;
    var pct = Math.min(100, Math.round(x.calls / (R.limit || 50) * 100));
    var line = el('div', '', ''); line.appendChild(el('span', '', r[0] + ': ')); line.appendChild(el('b', pct >= 80 ? 'neg' : '', x.calls + ' / ' + (R.limit || 50) + ' lời gọi'));
    line.appendChild(el('span', 'mute', ' · ' + (x.kind === 'cron' ? 'lịch 8h30' : 'cảnh báo') + ' · ' + x.accounts + ' tài khoản · ' + new Date(x.t).toLocaleString('vi-VN')));
    var bar = el('div', 'rs-bar', ''); var i = el('i', '', ''); i.style.width = pct + '%'; if (pct >= 80) i.style.background = 'var(--bad)'; else if (pct >= 50) i.style.background = 'var(--warn)'; bar.appendChild(i);
    box.appendChild(line); box.appendChild(bar);
  });
  if (!any) box.appendChild(el('div', 'mute', 'Chưa có lần chạy nào được ghi nhận. Số liệu hiện sau cảnh báo đầu tiên.'));
}
function renderAdvExtras() {
  var T = S.telegram || {};
  $('tgState').textContent = T.configured ? 'Đã kết nối Telegram (chat ' + T.chat + ').' : 'Chưa kết nối Telegram.';
  $('btnTgTest').className = T.configured ? '' : 'hide'; $('btnTgClear').className = T.configured ? 'danger' : 'hide';
  $('tgMode').value = T.mode || 'errors'; $('tgPos').checked = !!T.positions; $('tgRecv').checked = !!T.receive;
  $('gdTv').textContent = (S.tradingviewIps || []).join(', ');
  if (document.activeElement !== $('gdExtra')) $('gdExtra').value = (S.extraIps || []).join('\n');
  if (document.activeElement !== $('gdDates')) $('gdDates').value = (S.blockedDates || []).join('\n');
  $('gdIp').checked = !!S.ipFilter; $('gdPwBox').className = S.anyReal ? '' : 'hide';
  $('arcDays').textContent = S.archiveDays || 400;
  renderRunStats();
}
function ymd(d) { return d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2); }
function csvCell(v) { var s = v === null || v === undefined ? '' : String(v); return /[",\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s; }
function loadArchive(csv) {
  if (!$('arcFrom').value) $('arcFrom').value = ymd(new Date(Date.now() - 6 * 86400000));
  if (!$('arcTo').value) $('arcTo').value = ymd(new Date());
  say('arcMsg', 'Đang tải…');
  api('log-archive', { from: $('arcFrom').value, to: $('arcTo').value }).then(function (d) {
    if (!d.ok) { say('arcMsg', d.error, false); return; }
    say('arcMsg', d.events.length + ' mục trong khoảng đã chọn.', true);
    if (csv) {
      var head = ['Thời điểm', 'Kết quả', 'Việc', 'Chiều', 'Mã', 'Khối lượng', 'Loại lệnh', 'Giá', 'Chế độ', 'Tài khoản', 'Mã lệnh', 'Lỗi'];
      var out = [head.join(',')].concat(d.events.map(function (e) {
        return [e.t, e.ok ? 'thành công' : 'lỗi', e.action, e.side, e.symbol, e.volume, e.orderType, e.price, e.mode, e.account, e.orderId, e.error].map(csvCell).join(',');
      }));
      var a = document.createElement('a'); a.href = URL.createObjectURL(new Blob(['\ufeff' + out.join('\r\n')], { type: 'text/csv;charset=utf-8' }));
      a.download = 'nhat-ky-' + $('arcFrom').value + '_' + $('arcTo').value + '.csv'; document.body.appendChild(a); a.click(); a.remove();
      return;
    }
    var box = $('arcList'); box.textContent = ''; var last = '';
    d.events.forEach(function (e) { var dl = dayLabel(e.t); if (dl !== last) { box.appendChild(el('div', 'day', dl)); last = dl; } box.appendChild(evCard(e)); });
  });
}
function refreshCache() {
  api('refresh-cache', {}).then(function (d) { say('rcMsg', d.ok ? 'Đã xóa dữ liệu đã nhớ. Lệnh kế tiếp sẽ lấy dữ liệu mới từ Entrade.' : d.error, !!d.ok); });
}
function setPreLogin() {
  api('prelogin', { enabled: $('chkPre').checked }).then(function (d) {
    if (!d.ok) $('preInfo').textContent = d.error;
    loadState();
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
var TABS = ['ac', 'tv', 'pf', 'av', 'log', 'adv', 'help'], curTab = null, curTpl = 0;
function tab(name) {
  curTab = name;
  if (name === 'pf' && S && S.hasCreds) loadPortfolio();
  if (name === 'av' && S && S.hasCreds) loadAvatar();
  TABS.forEach(function (t) { $('pane-' + t).className = t === name ? '' : 'hide'; });
  document.querySelectorAll('.tab').forEach(function (b) { if (b.className === 'hide') return; b.className = 'tab' + (b.getAttribute('data-tab') === name ? ' on' : ''); });
}

function doLogin() {
  api('login', { password: $('pw').value }).then(function (d) {
    if (d.ok) { $('pw').value = ''; say('loginMsg', ''); loadState(); } else say('loginMsg', d.error, false);
  });
}
function doLogout() { api('logout', {}).then(function () { S = null; show(false); }); }

function render() {
  var real = !!S.anyReal;
  var wOff = false; try { wOff = localStorage.getItem('welcomeOff') === '1'; } catch (e) {}
  $('welcome').className = 'card welcome' + (S.accounts.length || wOff ? ' hide' : '');
  $('welcomeBack').className = 'mute' + (S.accounts.length || !wOff ? ' hide' : '');
  $('verNow').textContent = S.version; $('chkUpd').checked = S.checkUpdates; $('chkPre').checked = !!S.preLogin; $('preInfo').textContent = S.cronLast ? 'Lần Cloudflare gọi lịch gần nhất: ' + new Date(S.cronLast).toLocaleString('vi-VN') : 'Chưa thấy lần gọi lịch nào. Nếu bạn vừa bật hoặc vừa cập nhật, kết quả sẽ hiện sau 8h30 ngày giao dịch kế tiếp; nếu vẫn trống, xem mục "Đăng nhập sẵn" trong hướng dẫn.';
  if (!verChecked) { verChecked = true; checkVersion(); }
  $('pwCard').className = 'card' + (S.canChangePassword ? '' : ' hide');
  $('badgeMode').textContent = S.anyReal ? 'CÓ TÀI KHOẢN TIỀN THẬT' : 'TẤT CẢ ĐANG DEMO';
  $('badgeMode').className = 'badge ' + (S.anyReal ? 'b-real' : 'b-demo');
  $('badgeRun').textContent = S.paused ? 'ĐANG TẠM DỪNG' : 'ĐANG CHẠY';
  $('badgeRun').className = 'badge ' + (S.paused ? 'b-pause' : 'b-run');
  $('btnPause').textContent = S.paused ? 'Bật lại bot' : 'Tạm dừng bot';
  $('whUrl').value = S.origin + '/trade/' + S.webhookKey;
  $('btnRegen').disabled = !!S.keyFromSecret;
  if (document.activeElement !== $('lmVol')) $('lmVol').value = S.maxVolume;
  if (document.activeElement !== $('lmDup')) $('lmDup').value = S.dedupeSeconds;
  if (document.activeElement !== $('lmGrp')) $('lmGrp').value = S.maxGroup;
  $('chkSes').checked = !!S.sessionOnly;
  $('lmPwBox').className = real ? '' : 'hide';
  if (!curTab) tab(S.accounts.length ? 'tv' : 'ac');
  renderSelectors(); renderAccounts(); renderTpl(); renderEvents(); renderAdvExtras();
}

function testOrder(side) {
  say('orderMsg', 'Đang đặt lệnh thử…');
  api('test-order', { side: side, symbol: cleanSym(), account: $('toSel').value || undefined }).then(function (d) {
    if (d.ok && d.orderId && !d.cancelled) say('orderMsg', 'Đặt lệnh thành công (mã ' + d.orderId + ', ' + (d.side === 'NB' ? 'mua' : 'bán') + ' ' + d.symbol + ' giá ' + d.price + ') nhưng CHƯA hủy được: ' + (d.cancelError || 'không rõ lý do') + '. Lệnh vẫn đang chờ trong tài khoản demo, hãy hủy trên Entrade (hoặc bấm thử lại khi hết phiên ATO/ATC).', false);
    else if (d.ok) say('orderMsg', 'Thành công (' + d.mode + '): đặt ' + (d.side === 'NB' ? 'mua' : 'bán') + ' ' + d.symbol + ' giá ' + d.price + ', mã lệnh ' + d.orderId + (d.cancelled ? ', đã hủy ngay.' : '.'), true);
    else say('orderMsg', d.error, false);
  });
}
function togglePause() {
  api('pause', { paused: !S.paused }).then(function (d) { if (d.ok) loadState(); });
}
function saveLimits() {
  var body = { maxVolume: $('lmVol').value, dedupeSeconds: $('lmDup').value, maxGroup: $('lmGrp').value, sessionOnly: $('chkSes').checked };
  if (S.anyReal) body.password = $('lmPw').value;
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
  var realNames = tryTargets().map(accById).filter(function (a) { return a && a.mode === 'real'; }).map(function (a) { return a.name; });
  $('btnTry').disabled = realNames.length > 0;
  if (realNames.length) say('tryMsg', 'Tài khoản ' + realNames.join(', ') + ' đang chạy TIỀN THẬT nên không thử mẫu ở đây. Đưa tài khoản về demo ở tab Tài khoản để thử.', false); else if ($('tryMsg').textContent.indexOf('TIỀN THẬT nên không thử') >= 0) say('tryMsg', '');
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
      say('tryMsg', 'Xong: bot đã ' + what + ' trên tài khoản ' + (d.mode === 'real' ? 'TIỀN THẬT' : 'demo/Sandbox') + '. Xem chi tiết ở tab Theo dõi.', true);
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
var OT = { MTL: 'Thị trường (MTL)', LO: 'Giới hạn (LO)', ATO: 'ATO', ATC: 'ATC', MOK: 'MOK', MAK: 'MAK' };
function evKind(e) {
  if (e.action === 'avatar') return ['k-av', 'AVATAR'];
  if (e.action === 'login') return ['k-login', 'ĐĂNG NHẬP'];
  if (e.action === 'close') return ['k-close', 'ĐÓNG'];
  if (e.side === 'NB') return ['k-buy', 'MUA'];
  if (e.side === 'NS') return ['k-sell', 'BÁN'];
  return ['', 'LỆNH'];
}
function dayLabel(t) {
  var d = new Date(t), n = new Date(), a = new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime(), b = new Date(n.getFullYear(), n.getMonth(), n.getDate()).getTime();
  var diff = Math.round((b - a) / 86400000), f = d.toLocaleDateString('vi-VN');
  return diff === 0 ? 'Hôm nay · ' + f : diff === 1 ? 'Hôm qua · ' + f : f;
}
function evCard(e) {
  var k = evKind(e), c = el('div', 'ev ' + k[0] + (e.ok ? '' : ' fail'));
  var top = el('div', 'ev-top'), l = el('div', 'ev-l');
  l.appendChild(el('div', 'ev-badge', k[1]));
  var body = el('div', ''), isOrder = k[0] === 'k-buy' || k[0] === 'k-sell';
  var title = isOrder ? (e.volume ? e.volume + ' hợp đồng ' : '') + (e.symbol || '') : e.action === 'close' ? 'Đóng vị thế ' + (e.symbol || '') : (e.symbol || '');
  body.appendChild(el('div', 'ev-title', title));
  var chips = el('div', 'chips');
  if (isOrder) {
    var ot = e.orderType ? (OT[e.orderType] || e.orderType) : '';
    chips.appendChild(el('span', 'chip', (ot || 'Lệnh') + (e.price ? ' @ ' + num(e.price) : '')));
  }
  if (e.mode) chips.appendChild(el('span', 'chip', e.mode === 'real' ? 'TIỀN THẬT' : 'DEMO'));
  if (e.account) chips.appendChild(el('span', 'chip acc', e.account));
  body.appendChild(chips); l.appendChild(body); top.appendChild(l);
  var r = el('div', 'ev-r'); r.appendChild(el('span', 'tag ' + (e.ok ? 'g' : 'r'), e.ok ? 'Thành công' : 'Lỗi'));
  r.appendChild(el('div', 'ev-time', new Date(e.t).toLocaleTimeString('vi-VN'))); top.appendChild(r); c.appendChild(top);
  var notes = [];
  if (e.ok && e.orderId) notes.push('Mã lệnh ' + e.orderId);
  if (e.closedDeals) notes.push('đã đóng ' + e.closedDeals + ' vị thế' + (e.action === 'close' ? '' : ' ngược chiều'));
  if (e.cancelledOrders) notes.push('hủy ' + e.cancelledOrders + ' lệnh chờ ngược chiều');
  if (e.ok && e.action === 'close' && e.closedDeals === 0) notes.push('không có vị thế nào để đóng');
  if (e.ok && e.action === 'close' && e.closedDeals === null) notes.push('đã gửi lệnh đóng');
  if (notes.length) c.appendChild(el('div', 'ev-note', notes.join(' · ')));
  if (!e.ok && e.error) c.appendChild(el('div', 'ev-err', e.error));
  var kv = [['Thời điểm', new Date(e.t).toLocaleString('vi-VN')], ['Tài khoản', e.account], ['Chế độ', e.mode ? (e.mode === 'real' ? 'Tiền thật' : 'Demo') : null],
    ['Loại', k[1]], ['Mã hợp đồng', isOrder || e.action === 'close' ? e.symbol : null], ['Loại lệnh', e.orderType ? (OT[e.orderType] || e.orderType) : null],
    ['Giá', e.price ? num(e.price) : (isOrder && e.orderType && e.orderType !== 'LO' ? 'Theo thị trường' : null)], ['Khối lượng', e.volume],
    ['Mã lệnh', e.orderId], ['Mã cảnh báo (id)', e.alertId], ['Đóng ngược chiều trước', e.closeOpposite ? 'Có' : null]].filter(function (x) { return x[1] !== null && x[1] !== undefined && x[1] !== ''; });
  var dt = el('details'); dt.appendChild(el('summary', '', 'Chi tiết'));
  var g = el('div', 'kv'); kv.forEach(function (x) { var d = el('div'); d.appendChild(el('div', 'k', x[0])); d.appendChild(el('div', 'v', String(x[1]))); g.appendChild(d); });
  dt.appendChild(g); c.appendChild(dt);
  return c;
}
function renderEvents() {
  var seg = $('logRange'); seg.textContent = '';
  LOG_RANGES.forEach(function (r) {
    var b = el('button', r[1] === logDays ? 'on' : '', r[0]); b.onclick = function () { logDays = r[1]; renderEvents(); }; seg.appendChild(b);
  });
  var eb = el('button', logErrOnly ? 'on' : '', 'Chỉ lỗi'); eb.onclick = function () { logErrOnly = !logErrOnly; renderEvents(); }; seg.appendChild(eb);
  var ls = $('logAcc'), cur = ls.value; ls.textContent = ''; ls.appendChild(opt('', 'Tất cả tài khoản'));
  S.accounts.forEach(function (a) { ls.appendChild(opt(a.name, a.name)); }); ls.value = cur; if (ls.value !== cur) ls.value = '';
  $('logAccBox').className = S.accounts.length > 1 ? '' : 'hide';
  var since = logDays === 0 ? 0 : (logDays === 1 ? startOfToday() : Date.now() - logDays * 86400000);
  var rows = S.events.filter(function (e) { return Date.parse(e.t) >= since && (!logErrOnly || !e.ok) && (!ls.value || e.account === ls.value); });
  var okN = 0, errN = 0, buy = 0, sell = 0;
  rows.forEach(function (e) { if (e.ok) okN++; else errN++; if (e.ok && e.side === 'NB' && e.action !== 'close') buy += Number(e.volume) || 0; if (e.ok && e.side === 'NS' && e.action !== 'close') sell += Number(e.volume) || 0; });
  var sum = $('logSum'); sum.textContent = '';
  [['Tín hiệu', String(rows.length), ''], ['Thành công', String(okN), okN ? 'pos' : ''], ['Lỗi', String(errN), errN ? 'neg' : ''], ['Đã đặt mua / bán (hợp đồng)', buy + ' / ' + sell, '']].forEach(function (x) {
    var c = el('div', 'stat'); c.appendChild(el('div', 'k', x[0])); c.appendChild(el('div', 'v ' + x[2], x[1])); sum.appendChild(c);
  });
  $('logInfo').textContent = 'Hiển thị ' + rows.length + ' / ' + S.events.length + ' mục đang lưu (tối đa ' + S.eventsMax + '). Bấm "Chi tiết" ở từng mục để xem đầy đủ.';
  var full = S.events.length >= S.eventsMax * 0.9;
  $('logFull').className = 'warnbox' + (full ? '' : ' hide');
  $('logFull').textContent = full ? 'Nhật ký gần đầy (' + S.events.length + '/' + S.eventsMax + '): các mục cũ nhất sẽ tự bị xóa khi có tín hiệu mới. Có thể dọn sớm ở mục "Dọn nhật ký".' : '';
  drawChart();
  var box = $('events'); box.textContent = ''; box.className = '';
  if (!rows.length) { box.className = 'empty'; box.textContent = S.events.length ? 'Không có mục nào trong khoảng này.' : 'Chưa có tín hiệu nào. Khi TradingView gửi cảnh báo, lệnh sẽ hiện ở đây.'; return; }
  var last = '';
  rows.forEach(function (e) {
    var dl = dayLabel(e.t); if (dl !== last) { box.appendChild(el('div', 'day', dl)); last = dl; }
    box.appendChild(evCard(e));
  });
}

// ── Biểu đồ nến + điểm vào/ra lệnh (Nhật ký bot) ──
var CH = { key: '', data: null };
function sv(tag, at, txt) { var n = document.createElementNS('http://www.w3.org/2000/svg', tag); Object.keys(at || {}).forEach(function (k) { n.setAttribute(k, at[k]); }); if (txt !== undefined) n.textContent = txt; return n; }
function vnDay(ms) { var d = new Date(ms + 7 * 3600000); return d.toISOString().slice(0, 10); }
function chartEvents() {
  var ls = $('logAcc'), acc = ls.value || (S.accounts.length > 1 ? S.accounts[0].name : '');
  return S.events.filter(function (e) { return e.ok && e.symbol && (!acc || e.account === acc); }).slice().sort(function (a, b) { return Date.parse(a.t) - Date.parse(b.t); });
}
function drawChart() {
  var evs = chartEvents(), box = $('chBox');
  var days = [], syms = [];
  evs.forEach(function (e) { var d = vnDay(Date.parse(e.t)); if (days.indexOf(d) < 0) days.push(d); });
  days.sort().reverse();
  var dsel = $('chDay'), dcur = dsel.value; dsel.textContent = '';
  days.forEach(function (d) { dsel.appendChild(opt(d, d.split('-').reverse().join('/'))); });
  if (days.indexOf(dcur) >= 0) dsel.value = dcur;
  var day = dsel.value;
  evs.forEach(function (e) { if (vnDay(Date.parse(e.t)) === day && syms.indexOf(e.symbol) < 0) syms.push(e.symbol); });
  var ssel = $('chSym'), scur = ssel.value; ssel.textContent = '';
  syms.forEach(function (x) { ssel.appendChild(opt(x, x)); });
  if (syms.indexOf(scur) >= 0) ssel.value = scur;
  var sym = ssel.value, res = $('chRes').value;
  $('chDay').className = $('chSym').className = days.length ? '' : 'hide'; $('chRes').className = days.length ? '' : 'hide';
  if (!days.length) { box.textContent = ''; var m0 = el('div', 'mute', 'Chưa có lệnh nào để minh họa. Khi bot đặt lệnh, biểu đồ sẽ hiện ở đây.'); m0.style.padding = '10px'; box.appendChild(m0); return; }
  var key = day + '|' + sym + '|' + res;
  if (CH.key === key && CH.data) { paintChart(CH.data, evs, day, sym, res); return; }
  box.textContent = ''; var m = el('div', 'mute', 'Đang tải giá…'); m.style.padding = '10px'; box.appendChild(m);
  CH.key = key; CH.data = null;
  api('chart', { day: day, symbol: sym, resolution: res }).then(function (d) {
    if (CH.key !== key) return;
    if (!d.ok) { box.textContent = ''; var m2 = el('div', 'mute', d.error); m2.style.padding = '10px'; box.appendChild(m2); CH.key = ''; return; }
    CH.data = d; paintChart(d, chartEvents(), day, sym, res);
  });
}
function paintChart(d, evs, day, sym, res) {
  var box = $('chBox'); box.textContent = '';
  var n = d.t.length;
  if (!n) { var m = el('div', 'mute', 'Chưa có dữ liệu giá cho ngày này.'); m.style.padding = '10px'; box.appendChild(m); return; }
  var W = 900, H = 340, L = 8, R = 56, T = 22, B = 24, pw = W - L - R, ph = H - T - B;
  var lo = Infinity, hi = -Infinity, i;
  for (i = 0; i < n; i++) { if (d.l[i] < lo) lo = d.l[i]; if (d.h[i] > hi) hi = d.h[i]; }
  var step = d.t.length > 1 ? (d.t[1] - d.t[0]) : 300, t0 = d.t[0], t1 = d.t[n - 1] + step;
  // Trục ngang theo thứ tự nến (bỏ khoảng nghỉ trưa/đóng cửa): thời điểm rơi vào khoảng nghỉ được dồn về nến kế tiếp.
  var posOf = function (t) {
    if (t <= d.t[0]) return 0; if (t >= d.t[n - 1] + step) return n;
    var lo2 = 0, hi2 = n - 1; while (lo2 < hi2) { var mid = (lo2 + hi2 + 1) >> 1; if (d.t[mid] <= t) lo2 = mid; else hi2 = mid - 1; }
    return t < d.t[lo2] + step ? lo2 + (t - d.t[lo2]) / step : lo2 + 1;
  };
  var xs = function (t) { return L + posOf(t) / n * pw; };
  // Trạng thái vị thế theo thứ tự thời gian
  var dayEv = evs.filter(function (e) { return vnDay(Date.parse(e.t)) === day && e.symbol === sym; });
  var closeAt = function (t) { var j = 0; for (var k = 0; k < n; k++) if (d.t[k] <= t) j = k; return j; };
  var segs = [], cur = null, marks = [];
  var priceAt = function (e, t) { return e.price ? Number(e.price) : d.c[closeAt(t)]; };
  dayEv.forEach(function (e) {
    var t = Math.floor(Date.parse(e.t) / 1000), px = priceAt(e, t);
    var isClose = e.action === 'close', dir = e.side === 'NB' ? 1 : e.side === 'NS' ? -1 : 0;
    if (cur && (isClose || (dir && dir !== cur.dir) || e.closeOpposite && dir && dir !== cur.dir)) { cur.t1 = t; cur.p1 = px; segs.push(cur); marks.push({ t: t, p: px, kind: 'out', seg: cur }); cur = null; }
    if (!isClose && dir && !cur) { cur = { dir: dir, t0: t, p0: px, t1: null, p1: null }; marks.push({ t: t, p: px, kind: 'in', dir: dir, seg: cur }); }
  });
  if (cur) segs.push(cur);
  [lo, hi].forEach(function () {}); segs.forEach(function (sg) { [sg.p0, sg.p1].forEach(function (p) { if (p) { if (p < lo) lo = p; if (p > hi) hi = p; } }); });
  var pad = (hi - lo) * 0.08 || 1; lo -= pad; hi += pad;
  var ys = function (p) { return T + (hi - p) / (hi - lo) * ph; };
  var svg = sv('svg', { viewBox: '0 0 ' + W + ' ' + H, role: 'img', 'aria-label': 'Biểu đồ nến ' + sym });
  // lưới giá
  for (i = 0; i <= 4; i++) { var pv = lo + (hi - lo) * i / 4, y = ys(pv); svg.appendChild(sv('line', { x1: L, x2: L + pw, y1: y, y2: y, stroke: '#e6e0d8', 'stroke-width': 1 })); svg.appendChild(sv('text', { x: W - R + 6, y: y + 4, 'font-size': 11, fill: '#6b6b6b' }, num(pv))); }
  // vùng LONG/SHORT
  segs.forEach(function (sg) {
    var xa = xs(sg.t0), xb = sg.t1 ? xs(sg.t1) : L + pw, long = sg.dir === 1, col = long ? '#0b7d44' : '#d23922';
    svg.appendChild(sv('rect', { x: xa, y: T, width: Math.max(xb - xa, 2), height: ph, fill: col, opacity: 0.1 }));
    svg.appendChild(sv('text', { x: (xa + xb) / 2, y: T - 7, 'font-size': 11, 'font-weight': 700, 'text-anchor': 'middle', fill: col }, long ? 'LONG' : 'SHORT'));
    svg.appendChild(sv('line', { x1: xa, x2: xb, y1: ys(sg.p0), y2: ys(sg.p0), stroke: col, 'stroke-width': 1.2, 'stroke-dasharray': '4 3' }));
    if (sg.t1) {
      var pts = (sg.p1 - sg.p0) * sg.dir, ym = (ys(sg.p0) + ys(sg.p1)) / 2, pc = pts >= 0 ? '#0b7d44' : '#d23922';
      svg.appendChild(sv('line', { x1: xb - 6, x2: xb - 6, y1: ys(sg.p0), y2: ys(sg.p1), stroke: pc, 'stroke-width': 1.6 }));
      svg.appendChild(sv('text', { x: xb - 10, y: ym + 4, 'font-size': 11, 'font-weight': 700, 'text-anchor': 'end', fill: pc }, (pts >= 0 ? '+' : '') + num(pts)));
    }
  });
  // nến
  var cw = Math.max(1.5, Math.min(12, pw / n * 0.62));
  for (i = 0; i < n; i++) {
    var up = d.c[i] >= d.o[i], c = up ? '#0b7d44' : '#d23922', x = L + (i + 0.5) / n * pw;
    var cd = sv('g'); cd.appendChild(sv('title', {}, new Date(d.t[i] * 1000).toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' }) + '  M ' + num(d.o[i]) + '  C ' + num(d.h[i]) + '  T ' + num(d.l[i]) + '  Đ ' + num(d.c[i])));
    cd.appendChild(sv('line', { x1: x, x2: x, y1: ys(d.h[i]), y2: ys(d.l[i]), stroke: c, 'stroke-width': 1 }));
    cd.appendChild(sv('rect', { x: x - cw / 2, y: Math.min(ys(d.o[i]), ys(d.c[i])), width: cw, height: Math.max(1, Math.abs(ys(d.o[i]) - ys(d.c[i]))), fill: c }));
    svg.appendChild(cd);
  }
  // điểm vào / ra
  marks.forEach(function (m) {
    var x = xs(m.t), y = ys(m.p);
    if (m.kind === 'in') {
      var col = m.dir === 1 ? '#0b7d44' : '#d23922', up = m.dir === 1;
      svg.appendChild(sv('path', { d: up ? 'M' + (x - 6) + ' ' + (y + 12) + 'L' + (x + 6) + ' ' + (y + 12) + 'L' + x + ' ' + (y + 1) + 'Z' : 'M' + (x - 6) + ' ' + (y - 12) + 'L' + (x + 6) + ' ' + (y - 12) + 'L' + x + ' ' + (y - 1) + 'Z', fill: col }));
      svg.appendChild(sv('text', { x: x, y: up ? y + 25 : y - 16, 'font-size': 11, 'font-weight': 700, 'text-anchor': 'middle', fill: col }, num(m.p)));
    } else svg.appendChild(sv('circle', { cx: x, cy: y, r: 4, fill: '#fff', stroke: '#444', 'stroke-width': 1.5 }));
  });
  // trục giờ
  var tick = Math.max(1, Math.round(n / 6));
  for (i = 0; i < n; i += tick) svg.appendChild(sv('text', { x: L + (i + 0.5) / n * pw, y: H - 6, 'font-size': 11, 'text-anchor': 'middle', fill: '#6b6b6b' }, new Date(d.t[i] * 1000).toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' })));
  box.appendChild(svg);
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
    var pa = accById($('pfSel').value); $('pfMode').textContent = 'ENTRADE · ' + (d.mode === 'real' ? 'TIỀN THẬT' : 'DEMO') + (pa ? ' · ' + pa.name : ''); $('pfMode').className = 'badge ' + (d.mode === 'real' ? 'b-real' : 'b-demo');
    var bal = $('pfBal'); bal.textContent = '';
    [['Tài sản ròng (NAV)', money(d.balance.nav)], ['Tiền khả dụng', money(d.balance.availableCash)], ['Ký quỹ đang dùng', money(d.balance.totalSecure)], ['Lãi/lỗ đã chốt trong ngày', money(d.balance.receivable)]].forEach(function (x) {
      var s = el('div', 'stat'); s.appendChild(el('div', 'k', x[0])); s.appendChild(el('div', 'v', x[1])); bal.appendChild(s);
    });
    var dl = $('pfDeals'); dl.textContent = '';
    var open = d.deals.filter(function (x) { return x.state === 'OPEN' || x.status === 'ACTIVE'; });
    if (!open.length) dl.appendChild(el('div', 'empty', 'Không có vị thế đang mở.'));
    var tot = 0, totSecure = 0;
    open.forEach(function (x) {
      var net = x.netProfit !== null && x.netProfit !== undefined ? Number(x.netProfit) : Number(x.positionUnrealizedProfit);
      var sec = Number(x.secure), buy = x.side === 'NB', pc = sec > 0 ? net / sec * 100 : null;
      tot += isNaN(net) ? 0 : net; totSecure += isNaN(sec) ? 0 : sec;
      var c = el('div', 'deal ' + (buy ? 'buy' : 'sell')), h = el('div', 'deal-h'), L = el('div', 'deal-sym');
      L.appendChild(el('span', 'sd ' + (buy ? 'b' : 's'), buy ? 'MUA (Long)' : 'BÁN (Short)')); L.appendChild(document.createTextNode(x.symbol));
      var sub = el('div', 'mute', 'Mở lúc ' + new Date(x.createdDate).toLocaleString('vi-VN') + ' · deal ' + x.id); sub.style.fontWeight = '400'; sub.style.fontSize = '12px'; L.appendChild(sub);
      var R = el('div', 'deal-pl'); R.appendChild(el('div', 'big ' + (net >= 0 ? 'pos' : 'neg'), money(net)));
      R.appendChild(el('small', '', 'Chưa chốt' + (pc !== null && !isNaN(pc) ? ' (' + (pc >= 0 ? '+' : '') + num(pc) + '% so với cọc)' : '')));
      h.appendChild(L); h.appendChild(R); c.appendChild(h);
      var total = (Number(x.openQuantity) || 0) + (Number(x.closedQuantity) || 0);
      var kv = [['Giá vốn', num(x.averageCostPrice)], ['Hòa vốn (đã tính phí)', num(x.breakEvenPrice)], ['Giá hiện tại', x.stockClosePrice ? num(x.stockClosePrice) : null],
        ['KL mở', x.openQuantity + ' / ' + total], ['Đã chốt', Number(x.closedQuantity) ? x.closedQuantity + ' hợp đồng' : '–'],
        ['Tiền cọc', x.secure ? money(x.secure) : null], ['Tỷ lệ cọc', x.companySecureRate ? num(Number(x.companySecureRate) * 100) + '%' : null],
        ['Phí, thuế ước tính', x.unrealizedTotalTaxAndFee ? money(x.unrealizedTotalTaxAndFee) : null]].filter(function (k) { return k[1] !== null; });
      var g = el('div', 'kv'); kv.forEach(function (k) { var q = el('div'); q.appendChild(el('div', 'k', k[0])); q.appendChild(el('div', 'v', k[1])); g.appendChild(q); });
      c.appendChild(g); dl.appendChild(c);
    });
    if (open.length) {
      var t = el('div', 'deal-tot'); t.appendChild(el('span', '', 'Tổng lãi/lỗ chưa chốt (' + open.length + ' vị thế)'));
      t.appendChild(el('span', tot >= 0 ? 'pos' : 'neg', money(tot) + (totSecure > 0 ? ' (' + (tot >= 0 ? '+' : '') + num(tot / totSecure * 100) + '% so với cọc)' : ''))); dl.appendChild(t);
      dl.appendChild(el('div', 'foot', 'Lãi/lỗ đã được trừ phí và thuế ước tính khi đóng.'));
    }
    var closed = d.deals.filter(function (x) { return open.indexOf(x) < 0; }).slice(0, 8);
    if (closed.length) {
      dl.appendChild(el('div', 'sec-h', 'Đã đóng gần đây'));
      closed.forEach(function (x) {
        var p = Number(x.netProfit), buy = x.side === 'NB';
        var row = li((buy ? 'Mua ' : 'Bán ') + x.symbol + ' x' + x.closedQuantity, 'Giá vốn ' + num(x.averageCostPrice) + ' · ' + new Date(x.createdDate).toLocaleString('vi-VN'), money(p), 'lãi/lỗ đã chốt (sau phí, thuế)', p >= 0 ? 'pos' : 'neg');
        dl.appendChild(row);
      });
    }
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
  var live = S.accounts.filter(brokerOn);
  var multi = live.length > 1;
  var lbl = function (a) { return a.name + ' [' + modeLabel(a) + ']'; };
  var tg = $('tgSel'), cur = tg.value; tg.textContent = '';
  tg.appendChild(opt('', 'Tài khoản đầu tiên (mặc định)' + (live[0] ? ': ' + lbl(live[0]) : '')));
  live.forEach(function (a) { if (!a.main) tg.appendChild(opt('a:' + a.id, 'Tài khoản: ' + lbl(a))); });
  S.groups.forEach(function (g) { tg.appendChild(opt('g:' + g.id, 'Nhóm: ' + g.name + ' (' + g.members.length + ' tài khoản)')); });
  tg.value = cur; if (tg.value !== cur) tg.value = '';
  $('tgBox').className = (multi || S.groups.length) ? '' : 'hide';
  var en = live.filter(function (a) { return a.broker !== 'dnse'; });
  var pf = $('pfSel'), pc = pf.value; pf.textContent = '';
  en.forEach(function (a) { pf.appendChild(opt(a.main ? '' : a.id, lbl(a))); });
  pf.value = pc; if (pf.value !== pc) pf.value = '';
  $('pfAccBox').className = en.length > 1 ? '' : 'hide';
  var av = $('avSel'), ac = av.value; av.textContent = '';
  en.forEach(function (a) { av.appendChild(opt(a.main ? '' : a.id, lbl(a))); });
  av.value = ac; if (av.value !== ac) av.value = '';
  $('avAccBox').className = en.length ? '' : 'hide';
  var to = $('toSel'), tc = to.value; to.textContent = '';
  en.filter(function (a) { return a.mode !== 'real'; }).forEach(function (a) { to.appendChild(opt(a.main ? '' : a.id, lbl(a))); });
  to.value = tc; if (to.value !== tc) to.value = '';
  $('tabAv').className = en.length ? 'tab' : 'hide';
  if (!en.length && $('pane-av') && $('pane-av').className === '') tab('ac');
  $('tabPf').className = en.length ? 'tab' : 'hide';
}

// ── Avatar ──
var AV = null, AVS = [];
var BST = { RUNNING: ['Đang chạy', 'g'], PENDING: ['Chờ chạy', 'y'], PENDING_STOP: ['Đang dừng', 'y'], FAILED: ['Lỗi', 'r'], STOPPED: ['Đã dừng', ''] };
function avBody(extra) {
  var b = extra || {}; b.account = $('avSel').value || undefined;
  var am = accById($('avSel').value); if (am && am.mode === 'real') b.adminPassword = $('avPw').value;
  return b;
}
function loadAvatar() {
  var am0 = accById($('avSel').value), real = !!(am0 && am0.mode === 'real');
  $('avPwBox').className = real ? '' : 'hide'; $('avCfBox').className = real ? '' : 'hide';
  var b = $('btnAv'); busy(b, true); say('avMsg', 'Đang tải danh sách bot từ Entrade…');
  api('bots', { account: $('avSel').value || undefined }).then(function (d) {
    busy(b, false);
    if (!d.ok) { say('avMsg', d.error, false); return; }
    say('avMsg', 'Cập nhật lúc ' + new Date().toLocaleTimeString('vi-VN'), true);
    var aa = accById($('avSel').value); $('avMode').textContent = 'ENTRADE · ' + (d.mode === 'real' ? 'TIỀN THẬT' : 'DEMO') + (aa ? ' · ' + aa.name : ''); $('avMode').className = 'badge ' + (d.mode === 'real' ? 'b-real' : 'b-demo');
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
  AVS.forEach(function (x) {
    if (x.id + '|' + x.version !== v) return;
    var g = el('div', 'strat');
    var a = el('div', 'in'); a.appendChild(el('b', '', 'Điều kiện vào lệnh')); a.appendChild(document.createTextNode(x.entry || 'Chưa có mô tả'));
    var o = el('div', 'out'); o.appendChild(el('b', '', 'Điều kiện thoát')); o.appendChild(document.createTextNode(x.exit || 'Chưa có mô tả'));
    g.appendChild(a); g.appendChild(o); info.appendChild(g);
  });
}
function vnNow() { return new Date(Date.now() + (new Date().getTimezoneOffset() + 420) * 60000); }
function renderHours() {
  var d = vnNow(), h = d.getHours(), wd = d.getDay(), on = wd >= 1 && wd <= 5 && h >= 8 && h < 16, b = $('avHours');
  b.className = 'hours' + (on ? '' : ' off');
  b.textContent = on ? 'Đang trong giờ 8h–16h: dừng bot và rút tiền được.' : 'Đang ngoài giờ 8h–16h (giờ Việt Nam, ngày giao dịch): Entrade có thể từ chối dừng bot và rút tiền. Xem bot và nạp tiền vẫn dùng được.';
}
var AVV = { view: null, sort: 'pl_asc', q: '', pr: 0, ps: 0 }, AV_PAGE = 20;
var AV_SORTS = { pl_asc: ['Lỗ nhiều nhất trước', function (a, b) { return num0(a.profit) - num0(b.profit); }], pl_desc: ['Lãi nhiều nhất trước', function (a, b) { return num0(b.profit) - num0(a.profit); }],
  start: ['Mới chạy trước', function (a, b) { return String(b.startDate || '').localeCompare(String(a.startDate || '')); }], name: ['Tên A → Z', function (a, b) { return String(a.strategyName || '').localeCompare(String(b.strategyName || ''), 'vi'); }],
  used: ['Dùng nhiều hạn mức nhất', function (a, b) { return usedPct(b) - usedPct(a); }] };
function num0(v) { var n = Number(v); return v === null || v === undefined || isNaN(n) ? 0 : n; }
function usedPct(b) { var L = Number(b.lossLimit), p = Number(b.profit); return L > 0 && b.profit !== null && !isNaN(p) && p < 0 ? Math.min(100, Math.round(-p / L * 100)) : 0; }
function avTools(total) {
  var t = $('avTools'); t.textContent = ''; t.className = total > 6 ? 'tools' : 'hide';
  if (total <= 6) return;
  var q = el('input'); q.type = 'search'; q.placeholder = 'Tìm theo tên chiến thuật hoặc mã…'; q.value = AVV.q; q.style.maxWidth = '240px';
  q.oninput = function () { AVV.q = q.value; AVV.pr = AVV.ps = 0; var pos = q.selectionStart; renderBots(); var n = $('avTools').querySelector('input'); if (n) { n.focus(); n.setSelectionRange(pos, pos); } };
  t.appendChild(q);
  var so = el('select'); Object.keys(AV_SORTS).forEach(function (k) { so.appendChild(opt(k, AV_SORTS[k][0])); }); so.value = AVV.sort; so.onchange = function () { AVV.sort = so.value; AVV.pr = AVV.ps = 0; renderBots(); }; t.appendChild(so);
  var seg = el('div', 'seg'); seg.style.margin = '0';
  [['list', 'Danh sách'], ['card', 'Thẻ']].forEach(function (v) { var bt = el('button', (AVV.view || 'list') === v[0] ? 'on' : '', v[1]); bt.onclick = function () { AVV.view = v[0]; renderBots(); }; seg.appendChild(bt); });
  t.appendChild(seg);
}
function renderBots() {
  renderHours();
  var want = AV.mode === 'real' ? 'production' : 'papertrade';
  var mine = AV.bots.filter(function (b) { return !b.env || b.env === want; });
  var running = mine.filter(function (b) { return b.status === 'RUNNING' || b.status === 'PENDING' || b.status === 'PENDING_STOP'; });
  var pl = 0, lim = 0; mine.forEach(function (b) { if (b.profit !== null && !isNaN(Number(b.profit))) pl += Number(b.profit); });
  running.forEach(function (b) { lim += Number(b.lossLimit) || 0; });
  var sum = $('avSum'); sum.textContent = '';
  [['Bot đang chạy', running.length + ' / ' + mine.length, ''], ['Tổng lãi/lỗ', money(pl), pl > 0 ? 'pos' : pl < 0 ? 'neg' : ''], ['Tổng hạn mức lỗ (bot đang chạy)', lim ? money(lim) : '–', '']].forEach(function (x) {
    var c = el('div', 'stat'); c.appendChild(el('div', 'k', x[0])); c.appendChild(el('div', 'v ' + x[2], x[1])); sum.appendChild(c);
  });
  var box = $('avList'); box.textContent = '';
  if (!AV.bots.length) {
    $('avTools').className = 'hide'; $('avNew').open = true;
    var em = el('div', 'empty'); em.appendChild(el('b', '', 'Chưa có bot Avatar nào')); em.appendChild(document.createTextNode('Mở khung "Chạy bot mới" ở trên và chọn một chiến thuật để chạy bot đầu tiên.')); box.appendChild(em); return;
  }
  avTools(mine.length);
  var view = AVV.view || (mine.length > 12 ? 'list' : 'card'), many = mine.length > 6;
  var other = AV.bots.filter(function (b) { return b.env && b.env !== want; });
  var qq = AVV.q.trim().toLowerCase(), sortF = AV_SORTS[AVV.sort][1];
  var match = function (b) { return !qq || (String(b.strategyName || '') + ' ' + (b.symbol || '') + ' ' + (b.id || '')).toLowerCase().indexOf(qq) >= 0; };
  var run2 = running.filter(match).sort(sortF), stop2 = mine.filter(function (b) { return running.indexOf(b) < 0; }).filter(match).sort(sortF);
  function pager(n, key) {
    var pages = Math.ceil(n / AV_PAGE); if (pages <= 1) return null;
    if (AVV[key] >= pages) AVV[key] = pages - 1;
    var d = el('div', 'pager'); d.appendChild(el('span', '', 'Trang ' + (AVV[key] + 1) + ' / ' + pages));
    var pv = el('button', 'sm', '‹ Trước'); pv.disabled = AVV[key] === 0; pv.onclick = function () { AVV[key]--; renderBots(); };
    var nx = el('button', 'sm', 'Sau ›'); nx.disabled = AVV[key] >= pages - 1; nx.onclick = function () { AVV[key]++; renderBots(); };
    d.appendChild(pv); d.appendChild(nx); return d;
  }
  function section(title, list, off, key) {
    if (!list.length) return;
    box.appendChild(el('div', 'sec-h', title + ' (' + list.length + (qq ? ' khớp tìm kiếm' : '') + ')'));
    var paged = many ? list.slice(AVV[key] * AV_PAGE, AVV[key] * AV_PAGE + AV_PAGE) : list;
    if (view === 'list' && many) box.appendChild(botList(paged, off));
    else { var g = el('div', 'bots'); paged.forEach(function (b) { g.appendChild(botCard(b, off)); }); box.appendChild(g); }
    if (many) { var pg = pager(list.length, key); if (pg) box.appendChild(pg); }
  }
  section('Đang chạy', run2, false, 'pr');
  section('Đã dừng', stop2, true, 'ps');
  if (qq && !run2.length && !stop2.length) box.appendChild(el('div', 'empty', 'Không có bot nào khớp "' + AVV.q + '".'));
  if (other.length) box.appendChild(el('div', 'env-note', other.length + ' bot thuộc môi trường ' + (want === 'production' ? 'demo' : 'tiền thật') + ' không hiện ở đây. Đổi chế độ ở tab Nâng cao để thao tác.'));
}
// Dạng danh sách gọn: mỗi bot một dòng; bấm vào dòng để mở đầy đủ (nạp/rút tiền, dừng, chạy lại).
function botList(list, off) {
  var wrap = el('div', 'blist'), hd = el('div', 'brow head');
  ['Chiến thuật', 'Trạng thái', 'Hạn mức lỗ', 'Lãi/lỗ', 'Tín hiệu', 'Chạy từ'].forEach(function (x, i) { var c = el('div', i === 3 ? 'pl' : (i === 0 ? '' : 'hide-m'), x); hd.appendChild(c); });
  wrap.appendChild(hd);
  list.forEach(function (b) {
    var st = BST[b.status] || [b.status || '', ''], p = Number(b.profit), hasP = b.profit !== null && !isNaN(p);
    var row = el('div', 'brow' + (off ? ' off' : '')), n = el('div', 'bn', b.strategyName || b.id);
    if (b.strategyVersion) n.appendChild(el('small', '', ' v' + b.strategyVersion));
    n.appendChild(el('small', '', ' · ' + [b.symbol, b.resolution, b.botType === 'SHORT' ? 'Short' : b.botType === 'LONG' ? 'Long' : ''].filter(Boolean).join(' ')));
    row.appendChild(n);
    var tg = el('div', ''); tg.appendChild(el('span', 'tag ' + st[1], st[0])); row.appendChild(tg);
    var lm = el('div', 'hide-m'), u = usedPct(b);
    if (Number(b.lossLimit) > 0) { var bar = el('div', 'bar'), f = el('i', u >= 80 ? 'd' : u >= 50 ? 'w' : ''); f.style.width = Math.max(u, 2) + '%'; bar.appendChild(f); lm.appendChild(bar); lm.appendChild(el('div', 's', u + '% / ' + money(b.lossLimit))); } else lm.textContent = '–';
    row.appendChild(lm);
    row.appendChild(el('div', 'pl ' + (hasP ? (p > 0 ? 'pos' : p < 0 ? 'neg' : '') : ''), hasP ? money(p) : '–'));
    row.appendChild(el('div', 'hide-m', b.signals === null || b.signals === undefined ? '–' : String(b.signals)));
    row.appendChild(el('div', 'hide-m', b.startDate ? new Date(b.startDate).toLocaleDateString('vi-VN') : '–'));
    var det = null;
    row.onclick = function () {
      if (det) { det.remove(); det = null; return; }
      det = el('div', 'bdetail'); det.appendChild(botCard(b, off)); row.parentNode.insertBefore(det, row.nextSibling);
    };
    wrap.appendChild(row);
  });
  return wrap;
}
function botCard(b, off) {
  var st = BST[b.status] || [b.status || '', ''], c = el('div', 'bot' + (off ? ' off' : ''));
  var h = el('div', 'bot-h'), nm = el('div', 'bot-name', b.strategyName || b.id);
  if (b.strategyVersion) nm.appendChild(el('small', '', ' v' + b.strategyVersion));
  h.appendChild(nm); h.appendChild(el('span', 'tag ' + st[1], st[0])); c.appendChild(h);
  c.appendChild(el('div', 'bot-sub', [b.symbol, b.resolution, b.botType === 'SHORT' ? 'Short' : b.botType === 'LONG' ? 'Long' : ''].filter(Boolean).join(' · ')));
  var p = Number(b.profit), hasP = b.profit !== null && !isNaN(p);
  var pl = el('div', 'bot-pl ' + (hasP ? (p > 0 ? 'pos' : p < 0 ? 'neg' : '') : ''), hasP ? money(p) : '–'); pl.appendChild(el('small', '', 'lãi/lỗ')); c.appendChild(pl);
  var L = Number(b.lossLimit);
  if (L > 0) {
    var used = hasP && p < 0 ? Math.min(100, Math.round(-p / L * 100)) : 0;
    var bar = el('div', 'lim'), fill = el('i', used >= 80 ? 'd' : used >= 50 ? 'w' : ''); fill.style.width = Math.max(used, 2) + '%'; bar.appendChild(fill); c.appendChild(bar);
    var lt = el('div', 'lim-t'); lt.appendChild(el('span', '', 'Đã dùng ' + used + '% hạn mức lỗ')); lt.appendChild(el('span', '', 'Hạn mức ' + money(L))); c.appendChild(lt);
  }
  var meta = [];
  if (b.signals !== null && b.signals !== undefined) meta.push(b.signals + ' tín hiệu');
  if (b.startDate) meta.push('chạy từ ' + new Date(b.startDate).toLocaleDateString('vi-VN'));
  if (b.investorAccountId) meta.push('tiểu khoản ' + b.investorAccountId);
  if (meta.length) c.appendChild(el('div', 'bot-sub', meta.join(' · ')));
  var act = el('div', 'bot-act'), run = b.status === 'RUNNING' || b.status === 'PENDING';
  var pan = el('div', 'pan hide');
  if (run) { var s = el('button', 'sm danger', 'Dừng & đóng deal'); s.onclick = function () { stopBot(b); }; act.appendChild(s); }
  if (run) {
    var i = el('button', 'sm', 'Nạp tiền'); i.onclick = function () { openPan(pan, b, 'in'); }; act.appendChild(i);
    var o = el('button', 'sm', 'Rút tiền'); o.onclick = function () { openPan(pan, b, 'out'); }; act.appendChild(o);
  }
  var re = el('button', 'sm', 'Chạy lại chiến thuật'); re.onclick = function () { reuse(b); }; act.appendChild(re);
  c.appendChild(act); c.appendChild(pan);
  return c;
}
function openPan(pan, b, dir) {
  pan.textContent = ''; pan.className = 'pan';
  pan.appendChild(el('div', 'mute', (dir === 'in' ? 'Nạp từ tiểu khoản chính vào bot' : 'Rút từ bot về tiểu khoản chính') + ' (đ)'));
  var inp = el('input'); inp.type = 'number'; inp.min = '0'; inp.placeholder = 'Số tiền'; inp.setAttribute('inputmode', 'numeric'); inp.style.marginTop = '6px'; pan.appendChild(inp);
  var ch = el('div', 'chips');
  [1000000, 5000000, 10000000].forEach(function (v) { var k = el('button', '', (v / 1000000) + ' triệu'); k.onclick = function () { inp.value = v; }; ch.appendChild(k); });
  pan.appendChild(ch);
  var row = el('div', 'row'); row.style.marginTop = '8px';
  var ok = el('button', 'sm pri', 'Xác nhận ' + (dir === 'in' ? 'nạp' : 'rút')); ok.onclick = function () { moveMoney(b, dir, Number(inp.value), pan); };
  var no = el('button', 'sm', 'Hủy'); no.onclick = function () { pan.className = 'pan hide'; };
  row.appendChild(ok); row.appendChild(no); pan.appendChild(row);
  inp.focus();
}
function reuse(b) {
  $('avStrat').value = b.strategyId + '|' + b.strategyVersion; renderStrat();
  if ($('avStrat').value !== b.strategyId + '|' + b.strategyVersion) say('avStartMsg', 'Chiến thuật này không còn trong danh sách (đã bị xóa hoặc đổi phiên bản).', false);
  else say('avStartMsg', 'Đã chọn lại chiến thuật của bot. Nhập hạn mức lỗ và số tiền nạp rồi bấm Chạy bot. Nếu bot cũ còn chạy, hãy dừng nó trước.', true);
  if (b.lossLimit) $('avLoss').value = b.lossLimit;
  $('avNew').open = true; $('avNew').scrollIntoView();
}
function stopBot(b) {
  if (!confirm('Tài khoản ' + ((accById($('avSel').value) || {}).name || '') + ': dừng bot "' + (b.strategyName || b.id) + '"? Bot sẽ đóng toàn bộ vị thế đang mở (theo giá thị trường) rồi dừng; tiền còn lại về tiểu khoản chính.')) return;
  say('avMsg', 'Đang đóng vị thế và dừng bot…');
  api('bot-stop', avBody({ id: b.id })).then(function (d) {
    if (d.ok) { say('avMsg', (d.closedDeals ? 'Đã đóng ' + d.closedDeals + ' vị thế. ' : '') + d.message, !d.pending); $('avPw').value = ''; setTimeout(loadAvatar, 1500); } else say('avMsg', d.error, false);
  });
}
function moveMoney(b, dir, amount, pan) {
  if (!amount || amount <= 0) { say('avMsg', 'Số tiền không hợp lệ.', false); return; }
  say('avMsg', 'Đang chuyển tiền…');
  api('bot-transfer', avBody({ botAccountId: b.investorAccountId, direction: dir, amount: amount })).then(function (d) {
    if (d.ok) { say('avMsg', 'Đã ' + (dir === 'in' ? 'nạp ' : 'rút ') + money(amount) + ' (bot ' + (b.strategyName || b.id) + ').', true); $('avPw').value = ''; if (pan) pan.className = 'pan hide'; } else say('avMsg', d.error, false);
  });
}
function startBot() {
  var v = $('avStrat').value.split('|');
  if (!v[0]) { say('avStartMsg', 'Hãy chọn một chiến thuật.', false); return; }
  if (!confirm('Tài khoản ' + ((accById($('avSel').value) || {}).name || '') + ': chạy bot với chiến thuật đã chọn' + ((accById($('avSel').value) || {}).mode === 'real' ? ' bằng TIỀN THẬT' : ' ở chế độ demo') + '?')) return;
  var b = $('btnAvStart'); busy(b, true); say('avStartMsg', 'Đang chạy bot…');
  var body = avBody({ strategyId: v[0], strategyVersion: Number(v[1]), lossLimit: $('avLoss').value, amount: $('avAmt').value });
  if ((accById($('avSel').value) || {}).mode === 'real') body.confirm = $('avCf').value;
  api('bot-start', body).then(function (d) {
    busy(b, false);
    if (d.ok) { say('avStartMsg', 'Bot đã chạy (' + (d.bot.status || '') + ')' + (d.transferred ? ', đã nạp ' + money(d.transferred) : '') + (d.transferError ? '. NHƯNG nạp tiền lỗi: ' + d.transferError + ' (bot chưa có tiền, hãy nạp ở danh sách bot)' : '.'), !d.transferError); $('avPw').value = ''; $('avCf').value = ''; loadAvatar(); }
    else say('avStartMsg', d.error, false);
  });
}

var acEdit = null, GR = null;
function acAdmin() { return S.anyReal ? { adminPassword: $('acPw').value } : {}; }
var acSubCur = 'en'; setTimeout(function () { acSub('en'); }, 0);
function hideWelcome(off) { try { localStorage.setItem('welcomeOff', off ? '1' : '0'); } catch (e) {} render(); }
function acSub(n) {
  acSubCur = n;
  ['en', 'dn', 'gr'].forEach(function (k) { $('sub-' + k).className = k === n ? '' : 'hide'; });
  Array.prototype.forEach.call($('acSeg').children, function (b) { b.className = b.getAttribute('data-s') === n ? 'on' : ''; });
}
var MODE_LBL = { entrade: { demo: 'ENTRADE · DEMO (giả lập)', real: 'ENTRADE · TIỀN THẬT' }, dnse: { demo: 'DNSE · SANDBOX (thử nghiệm)', real: 'DNSE · TIỀN THẬT' } };
function modeLabel(a) { return MODE_LBL[a.broker === 'dnse' ? 'dnse' : 'entrade'][a.mode === 'real' ? 'real' : 'demo']; }
function modeBadge(a) { return el('span', 'badge ' + (a.mode === 'real' ? 'b-real' : 'b-demo'), modeLabel(a)); }
function accById(id) { var r = null; (S.accounts || []).forEach(function (a) { if ((id || '') === (a.main ? '' : a.id)) r = a; }); return r || (S.accounts || [])[0] || null; }
function brokerOn(a) { return a.broker === 'dnse' ? !!S.brokers.dnse : !!S.brokers.entrade; }
function pickBrokers(en, dn) {
  api('brokers-save', { entrade: en, dnse: dn }).then(function (d) { if (d.ok) { if (dn && !en) acSub('dn'); loadState(); } else say('brokerSetupMsg', d.error, false); });
}
function saveBrokers() {
  var body = { entrade: $('bkEn').checked, dnse: $('bkDn').checked, adminPassword: $('acPw').value };
  api('brokers-save', body).then(function (d) {
    if (d.ok) { say('bkMsg', 'Đã lưu.', true); $('acPw').value = ''; } else { say('bkMsg', d.error, false); }
    loadState();
  });
}
function renderBrokers() {
  var B = S.brokers, none = !S.accounts.length && !B.chosen;
  $('brokerSetup').className = 'card welcome' + (none ? '' : ' hide');
  $('brokerBar').className = 'card' + (none ? ' hide' : '');
  $('bkEn').checked = !!B.entrade; $('bkDn').checked = !!B.dnse;
  var cnt = { e: [0, 0], d: [0, 0] };
  S.accounts.forEach(function (a) { cnt[a.broker === 'dnse' ? 'd' : 'e'][a.mode === 'real' ? 1 : 0]++; });
  var parts = [];
  if (B.entrade) parts.push('Entrade: ' + cnt.e[0] + ' demo, ' + cnt.e[1] + ' tiền thật');
  if (B.dnse) parts.push('DNSE: ' + cnt.d[0] + ' Sandbox, ' + cnt.d[1] + ' tiền thật');
  $('modeSummary').textContent = parts.join(' · ');
  $('modeSummary').style.color = (cnt.e[1] + cnt.d[1]) ? 'var(--bad)' : 'var(--ok)';
  $('segEn').className = B.entrade ? (acSubCur === 'en' ? 'on' : '') : 'hide';
  $('segDn').className = B.dnse ? (acSubCur === 'dn' ? 'on' : '') : 'hide';
  if (acSubCur === 'en' && !B.entrade) acSub(B.dnse ? 'dn' : 'gr');
  if (acSubCur === 'dn' && !B.dnse) acSub(B.entrade ? 'en' : 'gr');
}
// Bật/tắt tiền thật RIÊNG từng tài khoản (hộp xác nhận ngay trên thẻ, ghi rõ tên và sàn).
function modePanel(a, row) {
  var old = row.querySelector('.modepanel'); if (old) { old.remove(); return; }
  var goReal = a.mode !== 'real';
  var pan = el('div', 'warnbox modepanel'); pan.style.marginTop = '8px'; pan.style.flexBasis = '100%';
  pan.appendChild(el('div', '', goReal ? 'Bật TIỀN THẬT cho tài khoản "' + a.name + '" (' + (a.broker === 'dnse' ? 'DNSE' : 'Entrade') + '). Từ lúc này mọi cảnh báo gửi cho tài khoản này sẽ đặt lệnh THẬT, các tài khoản khác không đổi.' : 'Đưa tài khoản "' + a.name + '" (' + (a.broker === 'dnse' ? 'DNSE' : 'Entrade') + ') về ' + (a.broker === 'dnse' ? 'Sandbox (thử nghiệm)' : 'Demo (giả lập)') + '.'));
  var cf = null, pw = document.createElement('input'); pw.type = 'password'; pw.autocomplete = 'off'; pw.placeholder = 'Mật khẩu quản trị';
  if (goReal) { cf = document.createElement('input'); cf.type = 'text'; cf.autocomplete = 'off'; cf.placeholder = 'Gõ chữ TIEN THAT'; cf.style.marginTop = '6px'; pan.appendChild(cf); }
  pw.style.marginTop = '6px'; pan.appendChild(pw);
  var msg = el('div', 'msg'); var r = el('div', 'row'); r.style.marginTop = '8px';
  var ok = el('button', goReal ? 'danger sm' : 'pri sm', goReal ? 'Xác nhận bật tiền thật cho ' + a.name : 'Xác nhận về demo'); ok.onclick = function () {
    var call = a.main
      ? api('mode', { mode: goReal ? 'real' : 'demo', confirm: cf ? cf.value : undefined, password: pw.value })
      : api('account-mode', { id: a.id, mode: goReal ? 'real' : 'demo', confirm: cf ? cf.value : undefined, adminPassword: pw.value });
    call.then(function (d) { if (d.ok) loadState(); else { msg.textContent = d.error; msg.className = 'msg err'; } });
  };
  var no = el('button', 'sm', 'Hủy'); no.onclick = function () { pan.remove(); };
  r.appendChild(ok); r.appendChild(no); pan.appendChild(r); pan.appendChild(msg); row.appendChild(pan);
}
function renderAccounts() {
  $('acPwBox').className = 'card' + (S.anyReal ? '' : ' hide');
  $('grMax').textContent = S.maxGroup;
  renderBrokers();
  var box = $('acList'); box.textContent = '';
  var dbox = $('dnList'); dbox.textContent = '';
  var nEn = 0, nDn = 0;
  S.accounts.forEach(function (a) {
    var dn = a.broker === 'dnse';
    var row;
    if (dn) {
      nDn++;
      var k = a.dnseKeys || {};
      row = li(a.name, 'Tiểu khoản ' + (a.user || 'tự tìm') + (a.loanId ? ' · gói vay ' + a.loanId : ''), '', '', '');
      var l = row.querySelector('.l'), tags = el('div', 's', ''); tags.style.marginTop = '4px';
      tags.appendChild(modeBadge(a)); tags.lastChild.style.marginRight = '6px';
      var ot = el('span', 'badge', a.otpType === 'smart_otp' ? 'Smart OTP' : 'OTP email'); ot.style.marginRight = '6px'; tags.appendChild(ot);
      [['sandbox', 'Khóa Sandbox'], ['production', 'Khóa Real']].forEach(function (e) {
        var has = !!k[e[0]]; var b = el('span', 'badge', e[1] + (has ? ': có' : ': chưa có')); if (!has) b.style.opacity = '.6'; b.style.marginRight = '6px'; tags.appendChild(b);
      });
      l.appendChild(tags);
    } else {
      nEn++;
      row = li(a.name, a.user + (a.loanId ? ' · gói vay ' + a.loanId : ''), '', '', '');
      var l2 = row.querySelector('.l'), t2 = el('div', 's', ''); t2.style.marginTop = '4px'; t2.appendChild(modeBadge(a)); l2.appendChild(t2);
    }
    row.className += ' acc';
    var r = row.querySelector('.r');
    var t = el('button', 'sm', dn ? 'Thử kết nối' : 'Thử đăng nhập'); t.onclick = function () { testAcc(a, t); }; r.appendChild(t);
    var mb = el('button', 'sm' + (a.mode === 'real' ? '' : ' danger'), a.mode === 'real' ? (dn ? 'Về Sandbox' : 'Về demo') : 'Bật tiền thật'); mb.onclick = function () { modePanel(a, row); }; r.appendChild(mb);
    var e = el('button', 'sm', 'Sửa'); e.onclick = function () { acSub(dn ? 'dn' : 'en'); if (dn) editDnse(a); else editAcc(a); }; r.appendChild(e);
    if (!a.main) { var d = el('button', 'sm danger', 'Xóa'); d.onclick = function () { delAcc(a); }; r.appendChild(d); }
    (dn ? dbox : box).appendChild(row);
  });
  if (!nEn) box.appendChild(el('div', 'mute', 'Chưa có tài khoản Entrade nào. Thêm ở form bên cạnh.'));
  if (!nDn) dbox.appendChild(el('div', 'mute', 'Chưa có tài khoản DNSE nào. Thêm ở form bên dưới.'));
  if (!GR) GR = JSON.parse(JSON.stringify(S.groups));
  renderGroups(); renderOtp();
}
function testAcc(a, btn) {
  busy(btn, true); say(a.broker === 'dnse' ? 'dnMsg' : 'acMsg', 'Đang thử ' + a.name + '…');
  api('test-login', { account: a.main ? undefined : a.id }).then(function (d) {
    busy(btn, false);
    var id = a.broker === 'dnse' ? 'dnMsg' : 'acMsg';
    var env = a.broker === 'dnse' ? (d.mode === 'real' ? 'DNSE Real' : 'DNSE Sandbox') : (d.mode === 'real' ? 'Entrade Real' : 'Entrade Demo');
    if (d.ok) say(id, a.name + ' (' + env + '): kết nối được. Gói vay: ' + (d.loans.length ? d.loans.join(', ') : 'chưa có gói nào'), true); else say(id, a.name + ' (' + env + '): ' + d.error, false);
  });
}
var dnEdit = null;
function renderOtp() {
  var list = S.accounts.filter(function (a) { return a.broker === 'dnse'; });
  var anyDnReal = list.some(function (a) { return a.mode === 'real'; });
  $('otpCard').className = 'card' + (list.length ? '' : ' hide');
  $('otpIntro').textContent = anyDnReal
    ? 'Tài khoản DNSE chạy TIỀN THẬT cần OTP riêng của nó mỗi ngày (mã dùng được khoảng 8 giờ): nhập đúng mã vào thẻ của tài khoản đó. Chưa có OTP thì tín hiệu gửi cho tài khoản đó bị từ chối. Tài khoản ở Sandbox không cần OTP.'
    : 'Các tài khoản DNSE đang ở Sandbox (thử nghiệm): DNSE Sandbox có OTP mặc định nên bạn không cần nhập OTP. Khi bật tiền thật cho một tài khoản, tài khoản đó sẽ cần OTP riêng ở đây.';
  var box = $('otpList'); box.textContent = '';
  list.forEach(function (a) {
    var st = (S.dnseOtp || {})[a.id] || {};
    var smart = a.otpType === 'smart_otp', real = a.mode === 'real';
    var c = el('div', 'envbox ' + (real ? 'rl' : 'sb'));
    var head = el('div', 'envtitle', '');
    head.appendChild(document.createTextNode('Tài khoản: ' + a.name + (a.user ? ' · tiểu khoản ' + a.user : '') + ' '));
    head.appendChild(modeBadge(a)); head.appendChild(document.createTextNode(' '));
    head.appendChild(el('span', 'badge', smart ? 'Smart OTP' : 'OTP email'));
    c.appendChild(head);
    if (!real) {
      c.appendChild(el('div', 'mute', 'Sandbox: không cần OTP. Bot tự xử lý.'));
      box.appendChild(c); return;
    }
    var stt = el('div', '', '');
    stt.appendChild(el('span', 'badge ' + (st.ok ? 'ok' : 'bad'), st.ok ? 'Đã có OTP, dùng được đến ' + new Date(st.exp).toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' }) : 'Chưa có OTP hôm nay'));
    c.appendChild(stt);
    var tip = el('div', 'mute', smart ? 'Mở ứng dụng DNSE lấy mã Smart OTP của tài khoản này rồi nhập vào đây.' : 'Bấm Gửi OTP về email (email đăng ký của tài khoản này), mở email lấy mã rồi nhập vào đây.'); tip.style.marginTop = '4px'; c.appendChild(tip);
    var row = el('div', 'row'); row.style.margin = '8px 0 0';
    var inp = document.createElement('input'); inp.type = 'text'; inp.inputMode = 'numeric'; inp.autocomplete = 'one-time-code'; inp.maxLength = 10; inp.placeholder = 'Mã OTP của ' + a.name; inp.style.maxWidth = '200px';
    var go = el('button', 'pri sm', 'Dùng mã này'); go.onclick = function () { otpSubmit(a, inp, go); };
    if (!smart) { var req = el('button', 'sm', 'Gửi OTP về email'); req.onclick = function () { otpRequest(a, req); }; row.appendChild(req); }
    row.appendChild(inp); row.appendChild(go);
    c.appendChild(row); box.appendChild(c);
  });
}
function otpRequest(a, btn) {
  busy(btn, true); say('otpMsg', 'Đang nhờ DNSE gửi OTP…');
  api('dnse-otp-request', { account: a.id }).then(function (d) { busy(btn, false); say('otpMsg', d.ok ? d.message : a.name + ': ' + d.error, !!d.ok); });
}
function otpSubmit(a, inp, btn) {
  busy(btn, true); say('otpMsg', 'Đang đổi OTP lấy mã đặt lệnh…');
  api('dnse-otp-submit', { account: a.id, code: inp.value }).then(function (d) {
    busy(btn, false);
    if (d.ok) { inp.value = ''; say('otpMsg', a.name + ': đã nhận OTP (' + (d.mode === 'real' ? 'TIỀN THẬT' : 'Sandbox') + '). Bot đặt lệnh được khoảng 8 giờ tới.', true); loadState(); } else say('otpMsg', a.name + ': ' + d.error, false);
  });
}
function editDnse(a) {
  dnEdit = a.id; $('dnFormTitle').textContent = 'Sửa tài khoản DNSE ' + a.name;
  $('dnName').value = a.name; $('dnOtp').value = a.otpType || 'email_otp'; $('dnNo').value = ''; $('dnLoan').value = a.loanId || ''; ['dnSbKey', 'dnSbSec', 'dnPrKey', 'dnPrSec'].forEach(function (i) { $(i).value = ''; });
  $('dnNo').placeholder = a.user ? 'Để trống nếu không đổi (' + a.user + ')' : 'ví dụ 0001000115'; $('btnDnCancel').className = ''; say('dnMsg', '');
}
function resetDnForm() {
  dnEdit = null; $('dnFormTitle').textContent = 'Thêm tài khoản DNSE (OpenAPI)';
  $('dnOtp').value = 'email_otp'; ['dnName', 'dnNo', 'dnLoan', 'dnSbKey', 'dnSbSec', 'dnPrKey', 'dnPrSec'].forEach(function (i) { $(i).value = ''; }); $('btnDnCancel').className = 'hide';
}
function saveDnse() {
  var body = acAdmin(); body.id = dnEdit || undefined; body.name = $('dnName').value; body.accountNo = $('dnNo').value; body.loanPackageId = $('dnLoan').value; body.otpType = $('dnOtp').value;
  body.sandboxKey = $('dnSbKey').value; body.sandboxSecret = $('dnSbSec').value; body.productionKey = $('dnPrKey').value; body.productionSecret = $('dnPrSec').value;
  api('dnse-save', body).then(function (d) {
    if (d.ok) { say('dnMsg', 'Đã lưu tài khoản DNSE. Bấm Thử kết nối ở danh sách để kiểm tra khóa.', true); resetDnForm(); $('acPw').value = ''; loadState(); } else say('dnMsg', 'Không lưu được: ' + d.error, false);
  });
}
function editAcc(a) {
  acEdit = a.main ? 'main' : a.id; $('acFormTitle').textContent = 'Sửa tài khoản ' + a.name;
  $('acName').value = a.name; $('acUser').value = ''; $('acPass').value = ''; $('acLoan').value = a.loanId || '';
  $('acUser').placeholder = 'Để trống nếu không đổi (' + a.user + ')'; $('btnAcCancel').className = ''; say('acMsg', '');
}
function resetAcForm() {
  acEdit = null; $('acFormTitle').textContent = 'Thêm tài khoản';
  ['acName', 'acUser', 'acPass', 'acLoan'].forEach(function (i) { $(i).value = ''; }); $('acUser').placeholder = ''; $('btnAcCancel').className = 'hide';
}
function saveAccount() {
  var b = $('btnAcSave'); busy(b, true); say('acMsg', 'Đang thử đăng nhập Entrade…');
  if (acEdit === 'main' || (!acEdit && !S.hasCreds)) {
    var nm0 = $('acName').value.trim();
    if (!$('acUser').value.trim() && !$('acPass').value && acEdit === 'main') {
      if (!nm0) { busy(b, false); say('acMsg', 'Nhập tên gọi cho tài khoản.', false); return; }
      api('main-rename', { name: nm0 }).then(function (d) { busy(b, false); if (d.ok) { say('acMsg', 'Đã đổi tên tài khoản.', true); resetAcForm(); loadState(); } else say('acMsg', 'Không lưu được: ' + d.error, false); });
      return;
    }
    if (!nm0 && !acEdit) { busy(b, false); say('acMsg', 'Đặt một tên gọi cho tài khoản (ví dụ: tên bạn, Vợ, Quỹ A).', false); return; }
    if (!$('acUser').value.trim() || !$('acPass').value) { busy(b, false); say('acMsg', 'Nhập đủ số điện thoại và mật khẩu Entrade.', false); return; }
    api('creds', { name: nm0, user: $('acUser').value, password: $('acPass').value }).then(function (d) {
      busy(b, false);
      if (d.ok) { say('acMsg', 'Đăng nhập Entrade thành công và đã lưu tài khoản ' + d.credsUser + '. Tài khoản mới luôn ở chế độ demo.', true); resetAcForm(); loadState(); } else say('acMsg', 'Không lưu được: ' + d.error, false);
    });
    return;
  }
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
      lb.appendChild(ck); lb.appendChild(document.createTextNode(a.name + (a.broker === 'dnse' ? ' (DNSE)' : ' (Entrade)'))); mem.appendChild(lb);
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
