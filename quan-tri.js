// ============================================================
// TRANG QUẢN TRỊ (GĐ1–GĐ3) – cho chủ doanh nghiệp / nhân viên, chạy trên máy tính (điện thoại vẫn xem được).
// Dùng chung máy chủ + tài khoản với app bảng giá.
//  GĐ1: bảng điều khiển + đơn hàng.  GĐ2: chừa hàng, cọc, gia hạn.
//  GĐ3: quyền nhân viên, nhật ký thao tác, báo cáo doanh số.
// Mọi quyền đều do MÁY CHỦ kiểm tra lại – ẩn nút ở đây chỉ để dễ dùng.
// ============================================================
(function () {
  'use strict';
  var CFG = window.APP_CONFIG || {};
  var DEMO = !CFG.APPS_URL || /[?&]demo=1/.test(location.search);
  var TEN_TT = { moi: 'Chờ duyệt', giu: 'Đang chừa hàng', xacnhan: 'Đã xác nhận', danggiao: 'Đang giao', dagiao: 'Đã giao', huy: 'Đã hủy', tuchoi: 'Từ chối' };
  var THU_TU = ['moi', 'giu', 'xacnhan', 'danggiao', 'dagiao', 'tuchoi', 'huy'];
  var TEN_QUYEN = { don: 'Duyệt đơn (xác nhận / từ chối / hủy)', giao: 'Kho & giao hàng (xuất kho, đang giao, đã giao)', chua: 'Duyệt chừa hàng / gia hạn / nhả hàng', coc: 'Ghi tiền cọc', ghichu: 'Ghi chú nội bộ', baogia: 'Soạn báo giá (tạo, sửa, xóa, in)', nhapgia: 'Nhập / sửa giá', sanpham: 'Thêm / sửa sản phẩm (mã mới, thông tin, ảnh)', nhapton: 'Nhập tồn kho (mở quyền sửa Sheet Tồn kho)', baocao: 'Xem báo cáo doanh số', nhatky: 'Xem nhật ký thao tác' };
  var LS = {
    get: function (k) { try { return JSON.parse(localStorage.getItem('hn_' + k)); } catch (e) { return null; } },
    set: function (k, v) { try { localStorage.setItem('hn_' + k, JSON.stringify(v)); } catch (e) { } }
  };
  var S = { sess: (function (s) { return s && (s.token === 'demo') === DEMO ? s : null; })(LS.get('sess')), don: [], dem: {}, trang: 'tong', loc: '', q: '', moMa: '', soMoiCu: -1,
    ton: null, chuaCfg: [], quyen: null, ls: {}, bc: { kieu: 'thangnay' }, nk: { ds: null, q: '' }, nv: null, gia: { ds: null, q: '' }, tonTT: null, sp: { q: '', nhom: '', tt: '' }, spAn: null, bg: { ds: null, q: '', tt: '', dang: null }, th: { ds: null, chon: {}, q: '' }, tk: { ds: null, q: '', vt: '' }, temQ: { q: '', nhom: '', hang: '', kc: '', loc: {} } };
  function $(id) { return document.getElementById(id); }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function tien(n) { return Number(n || 0).toLocaleString('vi-VN') + 'đ'; }
  function tienGon(n) { n = Number(n || 0); return n >= 1e9 ? so(Math.round(n / 1e8) / 10) + ' tỷ' : n >= 1e6 ? so(Math.round(n / 1e5) / 10) + ' tr' : n >= 1e3 ? so(Math.round(n / 1e3)) + 'k' : so(n); }
  function so(n) { return Number(n || 0).toLocaleString('vi-VN', { maximumFractionDigits: 2 }); }
  function gio(iso) { var d = new Date(iso); if (isNaN(d)) return esc(iso); return ('0' + d.getHours()).slice(-2) + ':' + ('0' + d.getMinutes()).slice(-2) + ' ' + ('0' + d.getDate()).slice(-2) + '/' + ('0' + (d.getMonth() + 1)).slice(-2); }
  function ymd(d) { return d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2); }
  function dmy(s) { var a = String(s).split('-'); return a.length === 3 ? a[2] + '/' + a[1] + '/' + a[0] : s; }
  function toast(m) { var t = $('toast'); t.textContent = m; t.hidden = false; clearTimeout(toast._t); toast._t = setTimeout(function () { t.hidden = true; }, 2800); }
  function laAdmin() { return S.sess && S.sess.role === 'admin'; }
  function co(q) { return laAdmin() || (S.quyen || S.sess.quyen || []).indexOf(q) >= 0; }
  function nhanTT(tt) { return '<span class="tt tt-' + tt + '">' + (TEN_TT[tt] || tt) + '</span>'; }
  function don(ma) { return S.don.filter(function (x) { return x.ma === ma; })[0]; }

  function api(action, params, post) {
    if (DEMO) return window.DEMO_API(action, params || {}, S.sess);
    var p = { action: action, k: CFG.APP_KEY, t: (S.sess && S.sess.token) || '' };
    Object.keys(params || {}).forEach(function (k) { p[k] = params[k]; });
    var req = post ? fetch(CFG.APPS_URL, { method: 'POST', body: JSON.stringify(p) })
      : fetch(CFG.APPS_URL + '?' + Object.keys(p).map(function (k) { return k + '=' + encodeURIComponent(p[k]); }).join('&'));
    return req.then(function (r) { return r.json(); });
  }

  // ---------- Đăng nhập ----------
  function hienLogin(msg) { $('qt-app').hidden = true; $('qt-login').hidden = false; $('qt-err').textContent = msg || ''; $('qt-ten-cty').textContent = CFG.TEN_DAY_DU || ''; }
  $('qt-form').addEventListener('submit', function (e) {
    e.preventDefault();
    var nut = $('qt-nut'); nut.disabled = true; $('qt-err').textContent = '';
    api('login', { username: $('qt-user').value.trim(), password: $('qt-pass').value }, true).then(function (r) {
      if (!r || r.status !== 'ok') throw new Error((r && r.msg) || 'Đăng nhập thất bại');
      if (r.role !== 'admin' && r.role !== 'nv') throw new Error('Tài khoản đại lý không vào trang quản trị được.');
      S.sess = { token: r.token, role: r.role, username: r.username, name: r.name, tenCty: r.tenCty, sdt: r.sdt || '', diaChi: r.diaChi || '', quyen: r.quyen || [] };
      S.quyen = r.quyen || null;
      LS.set('sess', S.sess); $('qt-pass').value = ''; batDau();
    }).catch(function (er) { $('qt-err').textContent = er.message; }).then(function () { nut.disabled = false; });
  });

  // ---------- Tải đơn ----------
  function taiDon(imLang) {
    return api('dsDon', {}).then(function (r) {
      if (r && r.msg === 'forbidden') { hienLogin('Tài khoản không có quyền vào trang quản trị.'); return; }
      if (!r || r.status !== 'ok') throw new Error((r && r.msg) || 'lỗi');
      S.don = r.data || []; S.dem = r.dem || {}; if (r.chuaCfg) S.chuaCfg = r.chuaCfg;
      if (r.quyen) S.quyen = r.quyen;
      if (r.tenQuyen) TEN_QUYEN = r.tenQuyen;
      veMenu();
      var moi = S.dem.moi || 0;
      if (S.soMoiCu >= 0 && moi > S.soMoiCu) toast('🛒 Có ' + (moi - S.soMoiCu) + ' đơn mới');
      S.soMoiCu = moi;
      $('qt-badge').hidden = !moi; $('qt-badge').textContent = moi;
      document.title = (moi ? '(' + moi + ') ' : '') + 'Quản trị đơn hàng – ' + (CFG.TEN_APP || '');
      if (S.trang === 'tong' || S.trang === 'don' || S.trang === 'giao') ve();
      // Tự làm mới không vẽ lại ngăn chi tiết khi đang gõ (khỏi mất chữ).
      if (S.moMa && !(imLang && $('qt-ngan').contains(document.activeElement))) moDon(S.moMa);
    }).catch(function (e) { if (!imLang) toast('Không tải được đơn: ' + (e.message || e)); });
  }
  function veMenu() {
    $('qt-m-bc').hidden = !co('baocao');
    $('qt-m-nk').hidden = !co('nhatky');
    $('qt-m-nv').hidden = !laAdmin();
    $('qt-m-tk').hidden = !laAdmin();
    $('qt-m-bg').hidden = !co('baogia');
    $('qt-m-giao').hidden = !(co('giao') || co('don'));
    $('qt-m-gia').hidden = !co('nhapgia');
    $('qt-m-sp').hidden = !co('sanpham');
    $('qt-m-ton').hidden = !(co('nhapton') || co('baocao'));
    var cg = S.don.filter(function (d) { return d.tt === 'xacnhan'; }).length;
    $('qt-badge-giao').hidden = !cg; $('qt-badge-giao').textContent = cg;
  }

  // ---------- Chừa hàng ----------
  function hetHan(d) { return d.tt === 'giu' && d.han && new Date(d.han).getTime() < Date.now(); }
  function sapHet(d) { return d.tt === 'giu' && d.han && new Date(d.han).getTime() < Date.now() + 86400000; }
  function canQuyet(d) { return sapHet(d) || (d.tt === 'giu' && d.xinGH); }
  function ngayNgan(iso) { var x = new Date(iso); return isNaN(x) ? '' : ('0' + x.getDate()).slice(-2) + '/' + ('0' + (x.getMonth() + 1)).slice(-2); }
  function conLai(iso) { var h = new Date(iso).getTime() - Date.now(); if (isNaN(h)) return ''; if (h < 0) return 'quá hạn ' + Math.ceil(-h / 86400000) + ' ngày'; var n = Math.floor(h / 86400000); return n < 1 ? 'hết hạn hôm nay' : 'còn ' + n + ' ngày'; }
  function tuoiTon(iso) { if (!iso) return null; var t = new Date(iso + 'T00:00:00'); if (isNaN(t)) return null; var n = Math.max(0, Math.floor((Date.now() - t.getTime()) / 86400000));
    return { n: n, muc: n <= 30 ? 'moi' : n <= 180 ? 'tb' : n <= 365 ? 'lau' : 'rlau', ten: n <= 30 ? 'Hàng mới' : n <= 180 ? 'Bình thường' : n <= 365 ? 'Tồn lâu' : 'Tồn trên 1 năm – nên sale', ngay: ('0' + t.getDate()).slice(-2) + '/' + ('0' + (t.getMonth() + 1)).slice(-2) + '/' + t.getFullYear() }; }
  // Đơn chừa lấy dần: "Đã lấy 30/50 thùng, còn 20" (nhiều mã khác đơn vị -> đếm theo đợt)
  function tomTatDot(d) {
    if (!d.dot || !d.dot.length) return '';
    var dv = {}, dat = 0, lay = 0; d.items.forEach(function (x) { dv[x.dv] = 1; dat += Number(x.sl) || 0; lay += x.xuat || 0; });
    var con = Math.round((dat - lay) * 1000) / 1000, u = Object.keys(dv);
    if (con <= 0) return 'Đã lấy đủ · ' + d.dot.length + ' đợt';
    return u.length === 1 ? 'Đã lấy ' + so(Math.round(lay * 1000) / 1000) + '/' + so(Math.round(dat * 1000) / 1000) + ' ' + u[0] + ', còn ' + so(con) : 'Đã lấy ' + d.dot.length + ' đợt, còn ' + d.items.filter(function (x) { return x.sl > (x.xuat || 0); }).length + ' mã chưa đủ';
  }
  function nhanChua(d) {
    if (d.loai !== 'chua') return '';
    var s = '<br><small class="qt-chua' + (hetHan(d) ? ' het' : '') + '">🔒 ' + esc(d.nguoiTao || d.user) + ' chừa ' + d.soNgay + ' ngày' + (d.chuaCho ? ' · cho ' + esc(d.chuaCho) : '') + (d.tt === 'giu' && d.han ? ' · hạn ' + ngayNgan(d.han) + (hetHan(d) ? ' – HẾT HẠN' : '') : '') + '</small>';
    if (tomTatDot(d)) s += '<br><small class="dx-tt">📦 ' + esc(tomTatDot(d)) + '</small>';
    if (d.tt === 'giu' && d.xinGH) s += '<br><small class="qt-chua xin">⏳ Xin thêm ' + d.xinGH + ' ngày</small>';
    return s;
  }
  function taiTon() {
    if (S.ton) return Promise.resolve(S.ton);
    return api('getTonKho', {}).then(function (r) { if (r && r.status === 'ok') S.ton = r.data; return S.ton; }).catch(function () { return null; });
  }
  // "Được bán" đã trừ mọi đơn đang giữ (kể cả đơn này). Đỏ = các đơn đang giữ vượt quá tồn thực.
  function oTon(x) {
    if (!S.ton) return '<small class="mo">…</small>';
    var t = S.ton[x.ma];
    if (!t) return '<small class="qt-thieu">Không có tồn</small>';
    var thieu = t.giu && t.tonGoc !== undefined && t.giu > t.tonGoc;
    return '<small class="' + (thieu ? 'qt-thieu' : 'qt-du') + '">' + so(t.tong) + ' ' + esc(t.dvt || '') + '</small>' +
      (t.giu ? '<br><small class="' + (thieu ? 'qt-thieu' : 'mo') + '">giữ ' + so(t.giu) + (thieu ? ' > tồn ' + so(t.tonGoc) : '') + '</small>' : '');
  }

  var NUT_LM = '<button type="button" class="btn btn-vien btn-nho qt-lm" data-qt-act="lam-moi">↻ Làm mới</button>';
  // ---------- Vẽ ----------
  function ve() {
    document.querySelectorAll('[data-qt]').forEach(function (b) { b.classList.toggle('on', b.getAttribute('data-qt') === S.trang); });
    var v = { don: veDon, baocao: veBaoCao, nhatky: veNhatKy, nhanvien: veNhanVien, giao: veGiao, gia: veGia, ton: veTon, sanpham: veSanPham, tem: veTem, taikhoan: veTaiKhoan, baogia: veBaoGia }[S.trang] || veTong;
    $('qt-main').innerHTML = v();
    var q = $('qt-q'); if (q) { q.value = S.q; }
    if (S.trang === 'baocao' && !S.bc.kq && !S.bc.dang) taiBaoCao();
    if (S.trang === 'nhatky' && !S.nk.ds) taiNhatKy();
    if (S.trang === 'nhanvien' && !S.nv) taiNhanVien();
    if ((S.trang === 'gia' || S.trang === 'sanpham' || S.trang === 'tem' || (S.trang === 'ton' && co('nhapton'))) && !S.gia.ds) taiGia();
    if (S.trang === 'taikhoan' && !S.tk.ds) taiTaiKhoan();
    if (S.trang === 'baogia' && S.bg.dang && !S.gia.ds) taiGia();
    if (S.trang === 'ton' && !S.tonTT && co('nhapton')) taiTonTT();
  }
  function trongThang(d) { var x = new Date(d.ngay), n = new Date(); return x.getMonth() === n.getMonth() && x.getFullYear() === n.getFullYear(); }
  function veTong() {
    var homNay = new Date().toDateString();
    var nay = S.don.filter(function (d) { return new Date(d.ngay).toDateString() === homNay; });
    var thang = S.don.filter(function (d) { return trongThang(d) && ['xacnhan', 'danggiao', 'dagiao'].indexOf(d.tt) >= 0; });
    var ds = thang.reduce(function (t, d) { return t + d.tong; }, 0);
    var cho = S.don.filter(function (d) { return d.tt === 'moi'; }).slice(0, 15);
    var quyet = S.don.filter(canQuyet);
    return '<div class="qt-h1">Bảng điều khiển <small>' + esc(CFG.TEN_DAY_DU || '') + '</small>' + NUT_LM +
      (laAdmin() ? '<button type="button" class="btn btn-vien btn-nho" data-qt-act="xoa-dem" title="Sửa Sheet xong muốn app đại lý thấy ngay">⟳ Lấy dữ liệu mới từ Sheet</button>' : '') + '</div>' +
      '<div class="qt-the">' +
      '<button type="button" class="qt-so do" data-qt-loc="moi"><small>Đơn chờ duyệt</small><b>' + (S.dem.moi || 0) + '</b></button>' +
      '<button type="button" class="qt-so cam" data-qt-loc="giu"><small>Chừa hàng cần quyết (hết hạn / xin gia hạn)</small><b>' + ((S.dem.hetHan || 0) + (S.dem.xinGH || 0)) + '</b><small>đang chừa ' + (S.dem.giu || 0) + ' đơn</small></button>' +
      '<button type="button" class="qt-so c" data-qt-loc="xacnhan"><small>Đã xác nhận – chờ giao</small><b>' + ((S.dem.xacnhan || 0) + (S.dem.danggiao || 0)) + '</b></button>' +
      '<div class="qt-so"><small>Đơn hôm nay</small><b>' + nay.length + '</b></div>' +
      (co('baocao') ? '<button type="button" class="qt-so xanh" data-qt="baocao"><small>Doanh số tháng này (đơn đã xác nhận)</small><b>' + tien(ds) + '</b><small>Xem báo cáo →</small></button>' : '') + '</div>' +
      (quyet.length ? '<div class="qt-khung qt-khung-cam"><h2>🔒 Chừa hàng cần quyết – gia hạn / chuyển giao / nhả hàng</h2>' + bangDon(quyet, '') + '</div>' : '') +
      '<div class="qt-khung"><h2>Đơn chờ duyệt</h2>' + bangDon(cho, 'Không có đơn nào chờ duyệt 👍') + '</div>';
  }
  function locDon() {
    var q = S.q.trim().toLowerCase();
    return S.don.filter(function (d) {
      if (S.loc && d.tt !== S.loc) return false;
      if (S.nguoiChua && !(d.loai === 'chua' && (d.nguoiTao || d.user) === S.nguoiChua && CHUA_DANG[d.tt])) return false;
      if (!q) return true;
      return [d.ma, d.ten, d.sdt, d.user, d.diaChi, d.chuaCho, d.nguoiTao].concat(d.items.map(function (x) { return x.ma; })).join(' ').toLowerCase().indexOf(q) >= 0;
    });
  }
  var CHUA_DANG = { moi: 1, giu: 1, xacnhan: 1, danggiao: 1 };
  // Đơn chừa còn hiệu lực theo nhân viên/tài khoản đã chừa -> quản trị biết ai đang chừa bao nhiêu.
  function chipNguoiChua() {
    var dem = {}; S.don.forEach(function (d) { if (d.loai === 'chua' && CHUA_DANG[d.tt]) { var k = d.nguoiTao || d.user; dem[k] = (dem[k] || 0) + 1; } });
    var ten = Object.keys(dem).sort(function (a, b) { return dem[b] - dem[a]; });
    if (!ten.length) return '';
    return '<div class="qt-loc qt-nguoi-chua"><span class="mo">🔒 Đang chừa hàng theo người chừa:</span>' + ten.map(function (k) { return '<button type="button" class="chip' + (S.nguoiChua === k ? ' on' : '') + '" data-qt-nc-loc="' + esc(k) + '">' + esc(k) + ' <small>' + dem[k] + '</small></button>'; }).join('') +
      (S.nguoiChua ? '<button type="button" class="chip" data-qt-nc-loc="">✕ Bỏ lọc</button>' : '') + '</div>';
  }
  function veDon() {
    var ds = locDon();
    return '<div class="qt-h1">Đơn hàng <small>' + S.don.length + ' đơn gần nhất</small>' + NUT_LM + (laAdmin() && S.don.length ? '<button type="button" class="btn btn-vien btn-nho nut-xoa-het" data-qt-act="xoa-het-don">🗑 Xóa toàn bộ đơn</button>' : '') + '</div>' +
      '<div class="qt-loc"><button type="button" class="chip' + (S.loc ? '' : ' on') + '" data-qt-loc="">Tất cả</button>' +
      THU_TU.map(function (t) { return '<button type="button" class="chip' + (S.loc === t ? ' on' : '') + '" data-qt-loc="' + t + '">' + TEN_TT[t] + ' <small>' + (S.dem[t] || 0) + '</small></button>'; }).join('') +
      '<input id="qt-q" type="search" placeholder="Tìm mã đơn, đại lý, SĐT, mã hàng, người chừa…"></div>' + chipNguoiChua() +
      (laAdmin() ? '<div class="qt-chon-bar" id="qt-chon-bar"' + (Object.keys(S.chonDon).length ? '' : ' hidden') + '>' + thanhChon() + '</div>' : '') +
      '<div class="qt-khung">' + bangDon(ds, 'Không có đơn phù hợp', laAdmin()) + '</div>';
  }
  S.chonDon = {};
  function thanhChon() {
    var n = Object.keys(S.chonDon).length;
    return n ? '<span class="qt-chon-so">Đã chọn <b>' + n + '</b> đơn</span><button type="button" class="btn btn-do btn-nho" data-qt-act="xoa-don-chon">🗑 Xóa ' + n + ' đơn đã chọn</button><button type="button" class="btn btn-vien btn-nho" data-qt-act="bo-chon-don">Bỏ chọn</button>' : '';
  }
  function capNhatChon() {
    var b = $('qt-chon-bar'); if (b) { b.innerHTML = thanhChon(); b.hidden = !Object.keys(S.chonDon).length; }
    var tc = document.querySelector('[data-chon-het]'), hop = document.querySelectorAll('[data-chon-don]');
    if (tc) tc.checked = hop.length > 0 && Array.prototype.every.call(hop, function (x) { return x.checked; });
  }
  function xoaDonChon(ds, nut) {
    var don0 = ds.map(don).filter(Boolean); if (!don0.length) return;
    var giu = don0.filter(function (d) { return ['moi', 'giu', 'xacnhan', 'danggiao'].indexOf(d.tt) >= 0; }).length;
    if (!confirm('XÓA ' + don0.length + ' đơn:\n' + don0.slice(0, 12).map(function (d) { return '• ' + d.ma + ' – ' + d.ten + ' – ' + (TEN_TT[d.tt] || d.tt); }).join('\n') + (don0.length > 12 ? '\n…' : '') +
      (giu ? '\n\n' + giu + ' đơn chưa xuất kho: hàng đang giữ sẽ được trả lại "Được bán".' : '') + '\nĐơn đã giao: kho đã trừ trong Sheet Tồn kho, xóa đơn không đổi số tồn.\n\nKhông khôi phục được. Tiếp tục?')) return;
    if (nut) nut.disabled = true;
    api('xoaDon', { ds: ds }, true).then(function (r) {
      if (!r || r.status !== 'ok') throw new Error((r && r.msg) || 'lỗi');
      toast(r.msg); S.chonDon = {}; S.ton = null; S.ls = {}; S.nk.ds = null; S.bc.kq = null;
      if (!$('qt-ngan').hidden) { S.moMa = ''; $('qt-ngan').hidden = true; $('qt-nen').hidden = true; history.replaceState(null, '', location.pathname + location.search); }
      return taiDon();
    }).catch(function (e) { if (nut) nut.disabled = false; toast('Không xóa được: ' + e.message); });
  }
  function bangDon(ds, trong, chon) {
    if (!ds.length) return '<div class="qt-trong">' + trong + '</div>';
    return '<table class="qt-bang' + (chon ? ' co-chon' : '') + '"><thead><tr>' + (chon ? '<th class="qt-o-chon"><input type="checkbox" data-chon-het="1" title="Chọn tất cả đơn đang hiện"></th>' : '') + '<th>Mã đơn</th><th>Ngày đặt</th><th>Đại lý / cửa hàng</th><th class="an-dt">Giao hàng</th><th class="an-dt">Mặt hàng</th><th class="so">Tổng tiền</th><th>Trạng thái</th></tr></thead><tbody>' +
      ds.map(function (d) {
        return '<tr class="dong" data-don="' + esc(d.ma) + '">' + (chon ? '<td class="qt-o-chon"><input type="checkbox" data-chon-don="' + esc(d.ma) + '"' + (S.chonDon[d.ma] ? ' checked' : '') + '></td>' : '') + '<td class="ma">' + esc(d.ma) + '</td><td>' + gio(d.ngay) + '</td><td><b>' + esc(d.ten) + '</b><br><small>' + esc(d.sdt) + ' · ' + esc(d.nguoiTao && d.nguoiTao !== d.user ? d.nguoiTao + ' (' + d.user + ')' : d.user) + '</small></td>' +
          '<td class="an-dt">' + esc(d.hinhThuc) + (d.ngayCan ? '<br><small>cần ' + esc(d.ngayCan) + '</small>' : '') + '</td><td class="an-dt">' + d.items.length + ' mã</td>' +
          '<td class="so">' + tien(d.tong) + '</td><td>' + nhanTT(d.tt) + nhanChua(d) + '</td></tr>';
      }).join('') + '</tbody></table>';
  }

  // ---------- Chi tiết đơn ----------
  var NUT = { moi: [['xacnhan', 'Xác nhận đơn', 'btn-chinh'], ['tuchoi', 'Từ chối', 'btn-vien']],
    giu: [['xacnhan', 'Chuyển thành đơn giao', 'btn-chinh'], ['huy', 'Nhả hàng', 'btn-vien']],
    xacnhan: [['danggiao', 'Đang giao', 'btn-chinh'], ['dagiao', 'Đã giao', 'btn-xanh'], ['huy', 'Hủy đơn', 'btn-vien']],
    danggiao: [['dagiao', 'Đã giao', 'btn-xanh'], ['huy', 'Hủy đơn', 'btn-vien']], dagiao: [], huy: [['moi', 'Mở lại', 'btn-vien']], tuchoi: [['moi', 'Mở lại', 'btn-vien']] };
  // Cùng quy tắc với máy chủ: việc với đơn chừa hàng cần quyền "chua", giao hàng cần "don".
  function quyenTT(d, tt) {
    if (tt === 'giu' || d.tt === 'giu' || (d.loai === 'chua' && ['moi', 'huy', 'tuchoi'].indexOf(d.tt) >= 0)) return 'chua';
    if ((tt === 'danggiao' || tt === 'dagiao') && (d.tt === 'xacnhan' || d.tt === 'danggiao')) return 'giao';
    return 'don';
  }
  // Trọng lượng đơn: kg của sản phẩm (kg / thùng với gạch – đơn gạch đặt theo thùng; hàng khác kg / đơn vị).
  function kgDon(d) {
    if (!S.gia.ds) { if (!S.giaDangTai) { S.giaDangTai = 1; taiGia(); } return 0; }
    var kg = 0; d.items.forEach(function (x) { var p = spGia(x.ma); if (p && p.kg > 0) kg += p.kg * (Number(x.sl) || 0); }); return kg;
  }
  function spGia(ma) { if (!S.gia.ds) return null; if (!S.gia.theoMa || S.gia.theoMa._ds !== S.gia.ds) { S.gia.theoMa = { _ds: S.gia.ds }; S.gia.ds.forEach(function (p) { S.gia.theoMa[p.ma] = p; }); } return S.gia.theoMa[ma] || null; }
  function nutDon(d) {
    var ds = d.tt === 'moi' && d.loai === 'chua' ? [['giu', 'Duyệt chừa ' + d.soNgay + ' ngày', 'btn-cam'], ['xacnhan', 'Duyệt giao luôn', 'btn-vien'], ['tuchoi', 'Từ chối', 'btn-vien']] : (NUT[d.tt] || []);
    if (d.dot && d.dot.length) ds = ds.filter(function (n) { return n[0] !== 'huy'; }).map(function (n) { return n[0] === 'xacnhan' ? [n[0], 'Giao nốt phần còn lại', n[2]] : n; }); // đã lấy một phần: dùng "Nhả phần còn lại"
    return ds.filter(function (n) { return co(quyenTT(d, n[0])); });
  }
  function moDon(ma) {
    var d = don(ma);
    if (!d) { if (S.don.length) toast('Không thấy đơn ' + ma); return; }
    if (S.dx && S.dx.don !== ma) S.dx = null;
    S.moMa = ma; history.replaceState(null, '', location.pathname + location.search + '#don=' + encodeURIComponent(ma));
    var nut = nutDon(d), luu = co('ghichu') || (d.loai === 'chua' && co('coc'));
    var html = '<div class="sh-head"><h3>' + esc(d.ma) + ' ' + nhanTT(d.tt) + '</h3><button type="button" class="sh-x" data-qt-act="dong" aria-label="Đóng">✕</button></div><div class="sh-body">' +
      '<div class="qt-tt-ds"><span>Đại lý</span><b>' + esc(d.ten) + '</b><span>Tài khoản</span><div>' + esc(d.user) + '</div><span>SĐT</span><div>' + (d.sdt ? '<a href="tel:' + esc(d.sdt) + '">' + esc(d.sdt) + '</a>' : '—') + '</div>' +
      '<span>Ngày đặt</span><div>' + gio(d.ngay) + '</div><span>Hình thức</span><div>' + esc(d.hinhThuc) + (d.ngayCan ? ' · cần ngày <b>' + esc(d.ngayCan) + '</b>' : '') + '</div>' +
      (d.diaChi ? '<span>Địa chỉ giao</span><div>' + esc(d.diaChi) + '</div>' : '') + (d.ghiChu ? '<span>Ghi chú khách</span><div>' + esc(d.ghiChu) + '</div>' : '') +
      '<span>' + (d.loai === 'chua' ? 'Người chừa' : 'Người làm đơn') + '</span><div><b>' + esc(d.nguoiTao || d.user) + '</b></div>' +
      (d.loai === 'chua' && d.chuaCho ? '<span>Chừa cho khách</span><div>' + esc(d.chuaCho) + '</div>' : '') +
      (d.loai === 'chua' ? '<span>Chừa hàng</span><div><b>' + d.soNgay + ' ngày</b>' + (d.tt === 'giu' && d.han ? ' · giữ tới <b>' + ngayNgan(d.han) + '</b> <span class="qt-chua' + (hetHan(d) ? ' het' : '') + '">(' + conLai(d.han) + ')</span>' : d.tt === 'moi' ? ' · chờ duyệt (hạn tính từ ngày duyệt)' : '') + '</div>' : '') +
      (d.nguoiGiao ? '<span>Người giao</span><div><b>' + esc(d.nguoiGiao) + '</b></div>' : '') + (d.ngayGiao ? '<span>Đã giao lúc</span><div>' + gio(d.ngayGiao) + '</div>' : '') +
      (d.xuLy ? '<span>Người xử lý</span><div>' + esc(d.xuLy) + (d.capNhat ? ' · ' + gio(d.capNhat) : '') + '</div>' : '') + '</div>' +
      htmlChuaQT(d) + (d.loai === 'chua' && (LAY_DAN[d.tt] || (d.dot && d.dot.length)) ? '<div id="dx-khung">' + htmlDot(d) + '</div>' : '') +
      '<div class="sec">Mặt hàng</div><table class="qt-ct"><thead><tr><th>Mã / tên</th><th class="so">SL</th><th class="so an-dt">Được bán</th><th class="so">Đơn giá</th><th class="so">Thành tiền</th></tr></thead><tbody>' +
      d.items.map(function (x) { return '<tr><td><b>' + esc(x.ma) + '</b><br><small>' + esc(x.ten) + '</small></td><td class="so">' + so(x.sl) + ' ' + esc(x.dv) + (x.qd ? '<br><small>' + esc(x.qd) + '</small>' : '') + (x.xuat || x.dat ? '<br><small class="dx-tt">' + (x.dat ? 'chừa ' + so(x.dat.sl) + ', đã nhả ' + so(Math.round((x.dat.sl - x.sl) * 1000) / 1000) : 'lấy ' + so(x.xuat) + ' · còn ' + so(conDot(x))) + '</small>' : '') + '</td><td class="so an-dt">' + oTon(x) + '</td><td class="so">' + tien(x.dongia) + '</td><td class="so">' + tien(x.tien) + '</td></tr>'; }).join('') +
      '</tbody><tfoot><tr><td colspan="4" class="so">Tổng</td><td class="so">' + tien(d.tong) + '</td></tr>' + (function () { var kg = kgDon(d); return kg ? '<tr><td colspan="4" class="so mo">Trọng lượng ước tính</td><td class="so">' + kgChu(kg) + '</td></tr>' : ''; })() + '</tfoot></table>' +
      '<div class="sec">Ghi chú nội bộ</div><textarea class="qt-nb" id="qt-nb"' + (co('ghichu') ? '' : ' disabled') + ' placeholder="Chỉ nội bộ thấy (đại lý không thấy)">' + esc(d.ghiChuNB) + '</textarea>' +
      (!nut.length && !luu && !laAdmin() ? '<p class="mo khong-in" style="margin-top:8px">Tài khoản của bạn chỉ xem đơn này. Cần duyệt / sửa: nhờ quản trị bật quyền trong "Nhân viên & quyền".</p>' : '') +
      '<div class="sec khong-in">Lịch sử xử lý</div><div class="qt-ls khong-in" id="qt-ls">' + htmlLichSu(ma) + '</div>' +
      '</div><div class="sh-foot"><div class="qt-hd">' +
      nut.map(function (n) { return '<button type="button" class="btn ' + n[2] + '" data-qt-tt="' + n[0] + '">' + n[1] + '</button>'; }).join('') +
      (luu ? '<button type="button" class="btn btn-vien" data-qt-act="luu-nb">Lưu</button>' : '') +
      '<button type="button" class="btn btn-vien" data-qt-act="in">In phiếu</button>' + (laAdmin() ? '<button type="button" class="btn btn-vien qt-nut-xoa" data-qt-act="xoa-don-nay">🗑 Xóa đơn</button>' : '') + '</div></div>';
    $('qt-ngan').innerHTML = html; $('qt-ngan').hidden = false; $('qt-nen').hidden = false;
    if (!S.ton) taiTon().then(function () { if (S.moMa === ma && S.ton) moDon(ma); });
    if (!S.ls[ma]) api('nhatKy', { maDon: ma, gioiHan: 100 }).then(function (r) {
      S.ls[ma] = r && r.status === 'ok' ? r.data : [];
      var el = $('qt-ls'); if (el && S.moMa === ma) el.innerHTML = htmlLichSu(ma);
    }).catch(function () { });
  }
  function htmlLichSu(ma) {
    var ds = S.ls[ma];
    if (!ds) return '<small class="mo">Đang tải…</small>';
    if (!ds.length) return '<small class="mo">Chưa có ghi nhận (đơn tạo trước khi có nhật ký).</small>';
    return ds.map(function (x) { return '<div class="qt-ls-dong"><span>' + gio(x.luc) + '</span><b>' + esc(x.user) + '</b><div>' + esc(x.hd) + (x.ct ? ' – ' + esc(x.ct) : '') + '</div></div>'; }).join('');
  }
  // ---------- Xuất từng đợt (đơn chừa, khách lấy dần) ----------
  var LAY_DAN = { giu: 1, xacnhan: 1, danggiao: 1 };
  S.dx = null; // phiếu đang ghi: { don, id, ngay, sl: {ma: 'số gõ'}, nhan, ghiChu, daTru, daTruTay }
  function conDot(x) { return Math.round(Math.max(0, (Number(x.sl) || 0) - (x.xuat || 0)) * 1000) / 1000; }
  function ngayDot(iso) { return String(iso || '').split('-').reverse().join('/'); }
  function slTrongPhieu(d, id, ma) { var p = d.dot.filter(function (y) { return y.id === id; })[0], s = 0; if (p) p.items.forEach(function (y) { if (y.ma === ma) s += y.sl; }); return s; }
  // Số tối đa được xuất trong phiếu đang ghi (sửa phiếu: cộng lại số của chính phiếu đó; đơn đã nhả: tính theo số chừa ban đầu).
  function toiDaDot(d, x) { return Math.round(((x.dat ? x.dat.sl : Number(x.sl) || 0) - (x.xuat || 0) + (S.dx && S.dx.id ? slTrongPhieu(d, S.dx.id, x.ma) : 0)) * 1000) / 1000; }
  function htmlDot(d) {
    var ds = d.dot || [], cg = co('giao'), con = {}, f = S.dx;
    d.items.forEach(function (x) { con[x.ma] = (con[x.ma] || 0) + (x.dat ? x.dat.sl : Number(x.sl) || 0); });
    var h = '<div class="sec">Xuất từng đợt' + (tomTatDot(d) ? ' <span class="dx-tom">' + esc(tomTatDot(d)) + '</span>' : '') + '</div><div class="qt-chua-box">';
    h += ds.map(function (p, i) {
      return '<div class="dx-dot"><div class="dx-dau"><b>Đợt ' + (i + 1) + ' · ' + ngayDot(p.ngay) + '</b><small>' + esc(p.id) + ' · ' + esc(p.nguoi) + '</small></div>' +
        p.items.map(function (x) { con[x.ma] = Math.round((con[x.ma] - x.sl) * 1000) / 1000; return '<div class="dx-hang"><span>' + esc(x.ma) + '</span><b>' + so(x.sl) + ' ' + esc(x.dv) + '</b><small>còn ' + so(con[x.ma]) + '</small></div>'; }).join('') +
        (p.nhan || p.ghiChu ? '<small class="mo">' + [p.nhan ? 'Nhận: ' + esc(p.nhan) : '', esc(p.ghiChu)].filter(String).join(' · ') + '</small>' : '') +
        '<div class="dx-nut khong-in">' + (p.daTru ? '' : '<span class="dx-cho" title="Sheet Tồn kho chưa trừ số này nên app đang trừ thay. Tự hết khi kế toán dán tồn mới.">⏳ chờ dán tồn mới</span>' + (cg || co('nhapton') ? '<button type="button" data-dx="datru|' + esc(p.id) + '">Kho đã trừ</button>' : '')) +
        '<button type="button" data-dx="in|' + esc(p.id) + '">In phiếu</button>' + (cg ? '<button type="button" data-dx="sua|' + esc(p.id) + '">Sửa</button><button type="button" class="xoa" data-dx="xoa|' + esc(p.id) + '">Xóa</button>' : '') + '</div></div>';
    }).join('');
    if (f && f.don === d.ma) return h + formDot(d) + '</div>';
    if (!ds.length) h += '<p class="mo" style="margin:0 0 8px">Khách chưa lấy đợt nào.</p>';
    if (LAY_DAN[d.tt]) h += '<div class="dx-chinh khong-in">' + (cg ? '<button type="button" class="btn btn-chinh btn-nho" data-dx="moi|">＋ Xuất 1 đợt</button>' : '') +
      (ds.length && co('chua') ? '<button type="button" class="btn btn-vien btn-nho" data-dx="nha|">Nhả phần còn lại</button>' : '') + '</div>';
    return h + '</div>';
  }
  function formDot(d) {
    var f = S.dx;
    return '<div class="dx-form khong-in"><b>' + (f.id ? 'Sửa phiếu ' + esc(f.id) : 'Đợt ' + (d.dot.length + 1)) + '</b>' +
      '<label>Ngày xuất<input type="date" data-dx-o="ngay" max="' + homNay() + '" value="' + esc(f.ngay) + '"></label>' +
      d.items.map(function (x) {
        var td = toiDaDot(d, x); if (td <= 0) return '';
        return '<div class="dx-nhap"><span><b>' + esc(x.ma) + '</b><small>' + esc(x.ten) + '</small></span><input inputmode="decimal" data-dx-sl="' + esc(x.ma) + '" value="' + esc(f.sl[x.ma] || '') + '" placeholder="0" aria-label="Số lượng ' + esc(x.ma) + '">' +
          '<button type="button" class="chip" data-dx="het|' + esc(x.ma) + '">Lấy hết ' + so(td) + ' ' + esc(x.dv) + '</button></div>';
      }).join('') +
      '<label>Người nhận / biển số xe<input data-dx-o="nhan" maxlength="120" value="' + esc(f.nhan) + '" placeholder="Không bắt buộc"></label>' +
      '<label>Ghi chú<input data-dx-o="ghiChu" maxlength="300" value="' + esc(f.ghiChu) + '" placeholder="Chỉ nội bộ thấy"></label>' +
      '<label class="dx-tick"><input type="checkbox" data-dx-o="daTru"' + (f.daTru ? ' checked' : '') + '><span>Sheet Tồn kho <b>đã trừ</b> số hàng này<small>Bỏ trống khi vừa xuất xong. Đánh dấu khi ghi bù lần xuất cũ.</small></span></label>' +
      '<div class="dx-chinh"><button type="button" class="btn btn-chinh btn-nho" data-dx="luu|">' + (f.id ? 'Lưu phiếu' : 'Ghi đợt xuất') + '</button><button type="button" class="btn btn-vien btn-nho" data-dx="thoi|">Thôi</button></div></div>';
  }
  function veDot() { var d = don(S.moMa), el = $('dx-khung'); if (d && el) el.innerHTML = htmlDot(d); }
  function bamDot(viec, id, nut) {
    var d = don(S.moMa); if (!d) return;
    var p = (d.dot || []).filter(function (x) { return x.id === id; })[0];
    if (viec === 'moi') { S.dx = { don: d.ma, id: '', ngay: homNay(), sl: {}, nhan: '', ghiChu: '', daTru: false }; veDot(); var o = document.querySelector('[data-dx-sl]'); if (o) o.focus(); return; }
    if (viec === 'sua' && p) { var sl = {}; p.items.forEach(function (x) { sl[x.ma] = String(x.sl).replace('.', ','); }); S.dx = { don: d.ma, id: p.id, ngay: p.ngay, sl: sl, nhan: p.nhan, ghiChu: p.ghiChu, daTru: p.daTru, daTruTay: true }; veDot(); document.querySelector('.dx-form').scrollIntoView({ block: 'nearest' }); return; }
    if (viec === 'thoi') { S.dx = null; veDot(); return; }
    if (viec === 'het') { d.items.forEach(function (x) { if (x.ma === id) S.dx.sl[id] = String(toiDaDot(d, x)).replace('.', ','); }); veDot(); return; }
    if (viec === 'in' && p) { inDot(d, p); return; }
    var gui = null;
    if (viec === 'luu') {
      var f = S.dx, items = [], sai = '';
      d.items.forEach(function (x) { var v = String(f.sl[x.ma] || '').trim(); if (!v) return; var n = Number(v.replace(',', '.')); if (!(n >= 0)) sai = 'Số lượng ' + x.ma + ' chưa đúng'; else if (n > toiDaDot(d, x) + 1e-9) sai = x.ma + ' chỉ còn chừa ' + so(toiDaDot(d, x)) + ' ' + x.dv; else if (n > 0) items.push({ ma: x.ma, sl: n }); });
      if (!f.ngay) sai = 'Chọn ngày xuất'; else if (!sai && !items.length) sai = 'Nhập số lượng khách lấy';
      if (sai) { toast(sai); return; }
      if (f.id && d.tt === 'dagiao' && !confirm('Đơn đã chốt. Sửa phiếu này có thể mở lại đơn và giữ tiếp phần còn lại. Tiếp tục?')) return;
      gui = ['luuDot', { ma: d.ma, id: f.id, ngay: f.ngay, items: items, nhan: f.nhan, ghiChu: f.ghiChu, daTru: f.daTru }];
    } else if (viec === 'xoa' && p) { if (confirm('Xóa phiếu ' + p.id + ' (ngày ' + ngayDot(p.ngay) + ')? Số hàng này quay lại phần đang chừa.' + (d.tt === 'dagiao' ? '\nĐơn sẽ mở lại "Đang chừa hàng".' : ''))) gui = ['xoaDot', { id: p.id }]; }
    else if (viec === 'datru' && p) { if (confirm('Số tồn trong Sheet Tồn kho đã trừ phiếu ' + p.id + ' rồi?\nApp sẽ thôi trừ thay.')) gui = ['khoDaTru', { id: p.id }]; }
    else if (viec === 'nha') { if (confirm('Khách không lấy nữa?\n\nTrả lại phần chưa lấy:\n' + d.items.filter(function (x) { return conDot(x) > 0; }).map(function (x) { return '• ' + x.ma + ': ' + so(conDot(x)) + ' ' + x.dv; }).join('\n') + '\n\nĐơn chốt theo số đã lấy và chuyển sang "Đã giao".' + (d.daCoc ? '\nĐại lý đã cọc ' + tien(d.daCoc) + ' – ghi cách xử lý cọc vào ghi chú nội bộ.' : ''))) gui = ['nhaConLai', { ma: d.ma }]; }
    if (!gui) return;
    nut.disabled = true;
    api(gui[0], gui[1], true).then(function (r) {
      if (!r || r.status !== 'ok') throw new Error((r && r.msg) || 'lỗi');
      toast(r.msg); S.dx = null; S.ton = null; delete S.ls[d.ma]; S.bc.kq = null; S.nk.ds = null; return taiDon();
    }).catch(function (e) { nut.disabled = false; toast('Chưa làm được: ' + (e.message === 'forbidden' ? 'tài khoản chưa có quyền' : e.message)); });
  }
  // Phiếu xuất của 1 đợt (khách ký nhận)
  function inDot(d, p) {
    var i = d.dot.indexOf(p), lay = {}; d.dot.slice(0, i + 1).forEach(function (y) { y.items.forEach(function (x) { lay[x.ma] = (lay[x.ma] || 0) + x.sl; }); });
    var dat = {}, ten = {}; d.items.forEach(function (x) { dat[x.ma] = (dat[x.ma] || 0) + (x.dat ? x.dat.sl : Number(x.sl) || 0); ten[x.ma] = x.ten; });
    inVung('<div class="bg-in"><div class="bg-in-dau"><img src="' + esc(CFG.LOGO_DAY_DU || CFG.LOGO) + '" alt=""><div><b>' + esc(CFG.TEN_DAY_DU || '') + '</b><br>' + esc(CFG.DIA_CHI || '') + '<br>ĐT: ' + esc(CFG.LIEN_HE_SDT || '') + '</div></div>' +
      '<h1>PHIẾU XUẤT HÀNG</h1><div class="bg-in-ma">Số: ' + esc(p.id) + ' · Ngày ' + ngayDot(p.ngay) + ' · Đợt ' + (i + 1) + ' của đơn ' + esc(d.ma) + '</div>' +
      '<table class="bg-in-kh"><tr><td>Khách hàng:</td><td><b>' + esc(d.ten) + '</b>' + (d.chuaCho ? ' – ' + esc(d.chuaCho) : '') + '</td></tr>' + (d.sdt ? '<tr><td>Điện thoại:</td><td>' + esc(d.sdt) + '</td></tr>' : '') + (p.nhan ? '<tr><td>Người nhận / xe:</td><td>' + esc(p.nhan) + '</td></tr>' : '') + '</table>' +
      '<table class="bg-in-bang"><thead><tr><th>STT</th><th>Mã hàng</th><th>Tên hàng</th><th>ĐVT</th><th>Xuất đợt này</th><th>Đã lấy / đặt</th><th>Còn lại</th></tr></thead><tbody>' +
      p.items.map(function (x, k) { return '<tr><td class="g">' + (k + 1) + '</td><td>' + esc(x.ma) + '</td><td>' + esc(ten[x.ma] || '') + '</td><td class="g">' + esc(x.dv) + '</td><td class="s"><b>' + so(x.sl) + '</b></td><td class="s">' + so(Math.round(lay[x.ma] * 1000) / 1000) + ' / ' + so(dat[x.ma]) + '</td><td class="s">' + so(Math.round((dat[x.ma] - lay[x.ma]) * 1000) / 1000) + '</td></tr>'; }).join('') +
      '</tbody></table><div class="bg-in-ky"><div><b>NGƯỜI NHẬN HÀNG</b><br><i>(Ký, ghi rõ họ tên)</i></div><div><b>THỦ KHO</b><br><i>(Ký, ghi rõ họ tên)</i></div></div></div>');
  }
  function htmlChuaQT(d) {
    if (d.loai !== 'chua') return '';
    var cc = co('chua'), ccoc = co('coc'), h = '<div class="sec">Chừa hàng & đặt cọc</div><div class="qt-chua-box">';
    if (d.tt === 'giu' && d.xinGH) h += '<div class="qt-xin">⏳ Đại lý xin gia hạn thêm <b>' + d.xinGH + ' ngày</b>' +
      (cc ? '<span><button type="button" class="btn btn-cam btn-nho" data-qt-gh="' + d.xinGH + '">Đồng ý</button><button type="button" class="btn btn-vien btn-nho" data-qt-act="bo-xin">Không</button></span>' : '') + '</div>';
    if (d.tt === 'giu' && hetHan(d)) h += '<div class="qt-xin het">❗ Đã hết hạn chừa – hàng VẪN đang giữ. Chọn: gia hạn / chuyển thành đơn giao / nhả hàng.</div>';
    h += '<label class="qt-nc">Chừa cho khách<input id="qt-nc" maxlength="80" value="' + esc(d.chuaCho || '') + '"' + (cc ? '' : ' disabled') + ' placeholder="Tên khách / công trình (không bắt buộc)"></label>';
    h += '<div class="qt-coc"><label>Cọc yêu cầu<input id="qt-coc" inputmode="numeric" value="' + (d.coc || 0) + '"' + (ccoc ? '' : ' disabled') + '></label>' +
      '<label>Đã nhận cọc<input id="qt-dacoc" inputmode="numeric" value="' + (d.daCoc || 0) + '"' + (ccoc ? '' : ' disabled') + '></label>' +
      '<div class="qt-coc-tt">' + (d.coc ? (d.daCoc >= d.coc ? '✅ Đủ cọc' : '⚠️ Còn thiếu ' + tien(d.coc - (d.daCoc || 0))) : 'Không yêu cầu cọc') + '</div></div>';
    if (cc && d.tt === 'giu') h += '<div class="qt-gh"><span>Gia hạn thêm:</span>' + S.chuaCfg.map(function (c) { return '<button type="button" class="chip" data-qt-gh="' + c.ngay + '">+' + c.ngay + ' ngày</button>'; }).join('') + '</div>';
    return h + '</div>';
  }
  function giaTriCoc() {
    var c = $('qt-coc'), dc = $('qt-dacoc'), n = function (el) { return el ? String(el.value).replace(/[^\d]/g, '') : undefined; };
    return { coc: n(c), daCoc: n(dc) };
  }
  function guiCapNhat(them, thongBao) {
    var d = don(S.moMa);
    if (!d) return;
    var p = { ma: d.ma, ghiChuNB: $('qt-nb') ? $('qt-nb').value : undefined }, gc = giaTriCoc();
    if (d.loai === 'chua') { p.coc = gc.coc; p.daCoc = gc.daCoc; if ($('qt-nc') && !$('qt-nc').disabled) p.chuaCho = $('qt-nc').value.trim(); }
    Object.keys(them).forEach(function (k) { p[k] = them[k]; });
    api('capNhatDon', p, true).then(function (r) {
      if (!r || r.status !== 'ok') throw new Error((r && r.msg) || 'lỗi');
      toast(thongBao && r.msg !== 'Không có gì thay đổi' ? thongBao : (r.msg || 'Đã cập nhật'));
      S.ton = null; delete S.ls[d.ma]; S.bc.kq = null; S.nk.ds = null; return taiDon();
    }).catch(function (e) { toast('Không cập nhật được: ' + e.message); });
  }
  function dongDon() {
    if (S.dc) S.dc.f = null; S.dx = null;
    if (S.pn && S.pn.dang && S.pn.doi && !confirm('Phiếu nhập chưa lưu – đóng và bỏ thay đổi?')) return;
    if (S.pn) { S.pn.dang = null; S.pn.doi = false; } S.moMa = ''; $('qt-ngan').hidden = true; $('qt-nen').hidden = true; history.replaceState(null, '', location.pathname + location.search); }
  function doiTT(tt) {
    var d = don(S.moMa);
    if (!d) return;
    if (tt === 'dagiao' && d.dot && d.dot.length && d.items.some(function (x) { return conDot(x) > 0; })) { if (confirm('Khách lấy nốt phần còn lại của đơn ' + d.ma + '?\nApp tự ghi đợt xuất cuối.')) guiCapNhat({ tt: tt }); return; }
    var hoi = tt === 'tuchoi' ? 'Từ chối đơn ' : tt === 'huy' ? (d.tt === 'giu' ? 'Nhả hàng (hủy chừa) đơn ' : 'Hủy đơn ') : '';
    if (hoi && !confirm(hoi + d.ma + '?' + (d.daCoc ? '\nLưu ý: đại lý đã cọc ' + tien(d.daCoc) + ' – ghi rõ cách xử lý cọc vào ghi chú nội bộ.' : ''))) return;
    if (tt === 'danggiao') { var ng = prompt('Người giao / xe (không bắt buộc):', d.nguoiGiao || ''); if (ng === null) return; guiCapNhat({ tt: tt, nguoiGiao: ng }); return; }
    if (tt === 'dagiao' && !confirm('Xác nhận đơn ' + d.ma + ' ĐÃ GIAO xong?')) return;
    guiCapNhat({ tt: tt });
  }

  // ============================================================
  // BÁO CÁO (quyền "baocao"): doanh số theo khoảng ngày (đơn Đã xác nhận / Đang giao / Đã giao).
  // ============================================================
  var MAU_KY = [['homnay', 'Hôm nay'], ['7ngay', '7 ngày'], ['thangnay', 'Tháng này'], ['thangtruoc', 'Tháng trước'], ['namnay', 'Năm nay'], ['tuychon', 'Tùy chọn']];
  function khoangKy(k) {
    var n = new Date(), tu = new Date(n), den = new Date(n);
    if (k === '7ngay') tu.setDate(n.getDate() - 6);
    else if (k === 'thangnay') tu = new Date(n.getFullYear(), n.getMonth(), 1);
    else if (k === 'thangtruoc') { tu = new Date(n.getFullYear(), n.getMonth() - 1, 1); den = new Date(n.getFullYear(), n.getMonth(), 0); }
    else if (k === 'namnay') tu = new Date(n.getFullYear(), 0, 1);
    return { tu: ymd(tu), den: ymd(den) };
  }
  function veBaoCao() {
    if (!co('baocao')) return '<div class="qt-trong">Tài khoản chưa có quyền xem báo cáo.</div>';
    var b = S.bc; if (!b.tu) { var k = khoangKy(b.kieu); b.tu = k.tu; b.den = k.den; }
    return '<div class="qt-h1">Báo cáo doanh số <small>theo ngày đặt · ' + dmy(b.tu) + ' – ' + dmy(b.den) + '</small>' +
      '<button type="button" class="btn btn-vien btn-nho qt-lm" data-qt-act="xuat-bc"' + (b.kq ? '' : ' disabled') + '>⬇ Tải Excel (CSV)</button></div>' +
      '<div class="qt-loc">' + MAU_KY.map(function (m) { return '<button type="button" class="chip' + (b.kieu === m[0] ? ' on' : '') + '" data-bc-ky="' + m[0] + '">' + m[1] + '</button>'; }).join('') +
      (b.kieu === 'tuychon' ? '<span class="qt-ngay"><input type="date" id="qt-bc-tu" value="' + b.tu + '"> – <input type="date" id="qt-bc-den" value="' + b.den + '"><button type="button" class="btn btn-chinh btn-nho" data-qt-act="xem-bc">Xem</button></span>' : '') + '</div>' +
      '<div id="qt-bc-kq">' + (b.kq ? htmlBaoCao(b.kq) : '<div class="qt-trong">Đang tính…</div>') + '</div>';
  }
  function taiBaoCao() {
    var b = S.bc; b.dang = true;
    api('baoCao', { tu: b.tu, den: b.den }).then(function (r) {
      b.dang = false;
      if (!r || r.status !== 'ok') throw new Error((r && r.msg) || 'lỗi');
      b.kq = r.data; if (S.trang === 'baocao') ve();
    }).catch(function (e) { b.dang = false; var el = $('qt-bc-kq'); if (el) el.innerHTML = '<div class="qt-trong">Không tải được báo cáo: ' + esc(e.message) + '</div>'; });
  }
  // Các ngày trong khoảng (≤ 62 ngày) hoặc các tháng (khoảng dài hơn) – ngày không có đơn vẫn có cột 0.
  function chuoiThoiGian(kq) {
    var tu = new Date(S.bc.tu + 'T00:00:00'), den = new Date(S.bc.den + 'T00:00:00'), ngay = Math.round((den - tu) / 86400000) + 1, theo = {};
    kq.theoNgay.forEach(function (x) { theo[x.ngay] = x; });
    var ds = [];
    if (ngay <= 62) {
      for (var d = new Date(tu); d <= den; d.setDate(d.getDate() + 1)) { var k = ymd(d), x = theo[k] || {}; ds.push({ nhan: ('0' + d.getDate()).slice(-2) + '/' + ('0' + (d.getMonth() + 1)).slice(-2), doanhSo: x.doanhSo || 0, soDon: x.soDon || 0 }); }
    } else {
      var th = {};
      kq.theoNgay.forEach(function (x) { var m = x.ngay.slice(0, 7), o = th[m] || (th[m] = { doanhSo: 0, soDon: 0 }); o.doanhSo += x.doanhSo; o.soDon += x.soDon; });
      for (var m = new Date(tu.getFullYear(), tu.getMonth(), 1); m <= den; m.setMonth(m.getMonth() + 1)) {
        var km = m.getFullYear() + '-' + ('0' + (m.getMonth() + 1)).slice(-2), o = th[km] || {};
        ds.push({ nhan: 'T' + (m.getMonth() + 1) + '/' + String(m.getFullYear()).slice(2), doanhSo: o.doanhSo || 0, soDon: o.soDon || 0 });
      }
    }
    return { ds: ds, theoThang: ngay > 62 };
  }
  function htmlBaoCao(kq) {
    var tg = chuoiThoiGian(kq), max = Math.max.apply(null, tg.ds.map(function (x) { return x.doanhSo; }).concat([1]));
    var buoc = Math.ceil(tg.ds.length / 12); // nhãn trục ngang thưa bớt
    var the = function (cls, ten, gt, phu) { return '<div class="qt-so ' + cls + '"><small>' + ten + '</small><b>' + gt + '</b>' + (phu ? '<small>' + phu + '</small>' : '') + '</div>'; };
    var h = '<div class="qt-the">' +
      the('xanh', 'Doanh số (đơn đã xác nhận / giao)', tien(kq.doanhSo), 'đã giao ' + tien(kq.daGiao)) +
      the('c', 'Số đơn', so(kq.soDon), 'chờ duyệt ' + so(kq.choDuyet)) +
      the('', 'Giá trị TB / đơn bán', tien(kq.daiLy.reduce(function (t, x) { return t + x.soDon; }, 0) ? Math.round(kq.doanhSo / kq.daiLy.reduce(function (t, x) { return t + x.soDon; }, 0)) : 0)) +
      the('do', 'Hủy / từ chối', so(kq.huy + kq.tuChoi), kq.soDon ? Math.round((kq.huy + kq.tuChoi) * 100 / kq.soDon) + '% số đơn' : '') +
      the('cam', 'Đơn chừa hàng', so(kq.soChua), 'cọc đã nhận ' + tien(kq.cocDaNhan)) + '</div>';
    // Biểu đồ cột: 1 chuỗi (doanh số) → không cần chú thích, tiêu đề đã nói rõ. Di chuột vào cột để xem số.
    h += '<div class="qt-khung qt-bd-khung"><h2>Doanh số theo ' + (tg.theoThang ? 'tháng' : 'ngày') + '</h2>' +
      (kq.doanhSo ? '<div class="qt-bd"><div class="qt-bd-truc"><span>' + tienGon(max) + '</span><span>' + tienGon(max / 2) + '</span><span>0</span></div><div class="qt-bd-cot">' +
        tg.ds.map(function (x, i) {
          return '<div class="qt-bd-o" data-tip="' + esc(x.nhan + ' · ' + tien(x.doanhSo) + ' · ' + x.soDon + ' đơn') + '"><i style="height:' + (x.doanhSo ? Math.max(2, x.doanhSo / max * 100) : 0) + '%"></i>' +
            '<span>' + (i % buoc === 0 ? x.nhan : '') + '</span></div>';
        }).join('') + '</div></div>' : '<div class="qt-trong">Chưa có doanh số trong khoảng này.</div>') + '</div>';
    var maxN = Math.max.apply(null, kq.nhom.map(function (x) { return x.tien; }).concat([1]));
    h += '<div class="qt-bc-2"><div class="qt-khung"><h2>Theo ngành hàng</h2>' + (kq.nhom.length ? '<div class="qt-nganh">' + kq.nhom.map(function (x) {
        return '<div class="qt-nganh-dong" data-tip="' + esc(x.nhom + ' · ' + tien(x.tien)) + '"><span>' + esc(x.nhom) + '</span><div><i style="width:' + Math.max(1, x.tien / maxN * 100) + '%"></i></div><b>' + tienGon(x.tien) + '</b></div>';
      }).join('') + '</div>' : '<div class="qt-trong">—</div>') + '</div>' +
      '<div class="qt-khung"><h2>Đại lý mua nhiều nhất</h2>' + bangBC(kq.daiLy, [['Đại lý', function (x) { return '<b>' + esc(x.ten) + '</b><br><small>' + esc(x.user) + '</small>'; }], ['Đơn', function (x) { return so(x.soDon); }, 'so'], ['Doanh số', function (x) { return tien(x.doanhSo); }, 'so']]) + '</div></div>' +
      '<div class="qt-khung"><h2>Mặt hàng bán chạy (theo tiền)</h2>' + bangBC(kq.hang, [['Mã / tên', function (x) { return '<b>' + esc(x.ma) + '</b><br><small>' + esc(x.ten) + '</small>'; }], ['Số lượng', function (x) { return so(x.sl) + ' ' + esc(x.dv); }, 'so'], ['Thành tiền', function (x) { return tien(x.tien); }, 'so']]) + '</div>';
    return h;
  }
  function bangBC(ds, cot) {
    if (!ds.length) return '<div class="qt-trong">—</div>';
    return '<table class="qt-bang"><thead><tr><th>#</th>' + cot.map(function (c) { return '<th' + (c[2] ? ' class="' + c[2] + '"' : '') + '>' + c[0] + '</th>'; }).join('') + '</tr></thead><tbody>' +
      ds.map(function (x, i) { return '<tr><td>' + (i + 1) + '</td>' + cot.map(function (c) { return '<td' + (c[2] ? ' class="' + c[2] + '"' : '') + '>' + c[1](x) + '</td>'; }).join('') + '</tr>'; }).join('') + '</tbody></table>';
  }
  function xuatBaoCao() {
    var kq = S.bc.kq; if (!kq) return;
    var q = function (v) { v = String(v == null ? '' : v); return /[",;\n]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v; };
    var dong = [['Báo cáo doanh số ' + (CFG.TEN_DAY_DU || ''), dmy(S.bc.tu) + ' - ' + dmy(S.bc.den)], [],
      ['Doanh số (đã xác nhận / giao)', kq.doanhSo], ['Đã giao', kq.daGiao], ['Số đơn', kq.soDon], ['Chờ duyệt', kq.choDuyet], ['Hủy', kq.huy], ['Từ chối', kq.tuChoi], ['Đơn chừa hàng', kq.soChua], ['Cọc đã nhận', kq.cocDaNhan], [],
      ['Theo ngày', 'Số đơn', 'Doanh số']].concat(kq.theoNgay.map(function (x) { return [dmy(x.ngay), x.soDon, x.doanhSo]; }))
      .concat([[], ['Ngành hàng', 'Doanh số']]).concat(kq.nhom.map(function (x) { return [x.nhom, x.tien]; }))
      .concat([[], ['Đại lý', 'Tài khoản', 'Số đơn', 'Doanh số']]).concat(kq.daiLy.map(function (x) { return [x.ten, x.user, x.soDon, x.doanhSo]; }))
      .concat([[], ['Mã hàng', 'Tên hàng', 'Số lượng', 'Đơn vị', 'Thành tiền']]).concat(kq.hang.map(function (x) { return [x.ma, x.ten, x.sl, x.dv, x.tien]; }));
    var csv = '﻿' + dong.map(function (r) { return r.map(q).join(','); }).join('\r\n');
    var a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }));
    a.download = 'bao-cao-' + S.bc.tu + '_' + S.bc.den + '.csv';
    document.body.appendChild(a); a.click(); setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 500);
  }

  // ============================================================
  // NHẬT KÝ (quyền "nhatky"): ai làm gì, lúc nào – 1000 dòng gần nhất.
  // ============================================================
  function veNhatKy() {
    if (!co('nhatky')) return '<div class="qt-trong">Tài khoản chưa có quyền xem nhật ký.</div>';
    return '<div class="qt-h1">Nhật ký thao tác <small>đăng nhập, gửi đơn, duyệt, gia hạn, cọc, đổi quyền…</small>' + '<button type="button" class="btn btn-vien btn-nho qt-lm" data-qt-act="lam-moi-nk">↻ Làm mới</button></div>' +
      '<div class="qt-loc"><input id="qt-nk-q" type="search" placeholder="Tìm tài khoản, mã đơn, hành động…" value="' + esc(S.nk.q) + '"></div>' +
      '<div class="qt-khung" id="qt-nk-ds">' + bangNhatKy() + '</div>';
  }
  function bangNhatKy() {
    if (!S.nk.ds) return '<div class="qt-trong">Đang tải…</div>';
    var q = S.nk.q.trim().toLowerCase(), ds = S.nk.ds.filter(function (x) { return !q || [x.user, x.hd, x.ma, x.ct].join(' ').toLowerCase().indexOf(q) >= 0; });
    if (!ds.length) return '<div class="qt-trong">Không có dòng nào</div>';
    return '<table class="qt-bang"><thead><tr><th>Thời gian</th><th>Tài khoản</th><th>Hành động</th><th>Mã đơn</th><th class="an-dt">Chi tiết</th></tr></thead><tbody>' +
      ds.slice(0, 500).map(function (x) {
        return '<tr' + (x.ma ? ' class="dong" data-don="' + esc(x.ma) + '"' : '') + '><td>' + gio(x.luc) + '</td><td><b>' + esc(x.user) + '</b><br><small>' + esc(x.role) + '</small></td><td>' + esc(x.hd) + '</td><td class="ma">' + esc(x.ma) + '</td><td class="an-dt"><small>' + esc(x.ct) + '</small></td></tr>';
      }).join('') + '</tbody></table>';
  }
  function taiNhatKy() {
    api('nhatKy', { gioiHan: 1000 }).then(function (r) {
      if (!r || r.status !== 'ok') throw new Error((r && r.msg) || 'lỗi');
      S.nk.ds = r.data; var el = $('qt-nk-ds'); if (el) el.innerHTML = bangNhatKy();
    }).catch(function (e) { var el = $('qt-nk-ds'); if (el) el.innerHTML = '<div class="qt-trong">Không tải được: ' + esc(e.message) + '</div>'; });
  }

  // ============================================================
  // NHÂN VIÊN & QUYỀN (chỉ quản trị)
  // ============================================================
  function veNhanVien() {
    if (!laAdmin()) return '<div class="qt-trong">Chỉ quản trị.</div>';
    var ma = Object.keys(TEN_QUYEN);
    var h = '<div class="qt-h1">Nhân viên & quyền <small>bật quyền nào nhân viên làm được việc đó</small></div>' +
      '<p class="mo qt-ghi">Không bật quyền nào = nhân viên chỉ <b>xem</b> đơn. Quyền <b>Nhập tồn kho</b> cần ghi Gmail của nhân viên – hệ thống tự mở quyền sửa Sheet Tồn kho cho Gmail đó (bỏ quyền thì tự gỡ). Thêm / khóa / đổi mật khẩu tài khoản: mở app bảng giá → menu tài khoản → <b>Quản lý tài khoản</b> (vai trò "Nhân viên"). Quyền có hiệu lực ngay, không cần đăng nhập lại.</p>';
    if (!S.nv) return h + '<div class="qt-khung"><div class="qt-trong">Đang tải…</div></div>';
    if (!S.nv.length) return h + '<div class="qt-khung"><div class="qt-trong">Chưa có tài khoản nhân viên.</div></div>';
    return h + '<div class="qt-khung"><table class="qt-bang qt-quyen"><thead><tr><th>Tài khoản</th>' + ma.map(function (k) { return '<th>' + esc(TEN_QUYEN[k]) + '</th>'; }).join('') + '<th></th></tr></thead><tbody>' +
      S.nv.map(function (u) {
        var ad = u.role === 'admin';
        return '<tr><td><b>' + esc(u.ten || u.username) + '</b><br><small>' + esc(u.username) + ' · ' + (ad ? 'Quản trị' : 'Nhân viên') + (u.khoa ? ' · <span class="qt-thieu">đã khóa</span>' : '') + '</small></td>' +
          ma.map(function (k) { return '<td class="qt-o-quyen">' + (ad ? '✔<span> ' + esc(TEN_QUYEN[k]) + '</span>' : '<label><input type="checkbox" data-nv-q="' + esc(u.username) + '" value="' + k + '"' + (u.quyen.indexOf(k) >= 0 ? ' checked' : '') + '><span>' + esc(TEN_QUYEN[k]) + '</span></label>') + '</td>'; }).join('') +
          '<td>' + (ad ? '<small class="mo">Toàn quyền</small>' : '<input class="qt-gmail" type="email" data-nv-mail="' + esc(u.username) + '" value="' + esc(u.gmail || '') + '" placeholder="Gmail (để nhập tồn)"><button type="button" class="btn btn-chinh btn-nho" data-nv-luu="' + esc(u.username) + '">Lưu</button>') + '</td></tr>';
      }).join('') + '</tbody></table></div>';
  }
  function taiNhanVien() {
    api('dsNhanVien', {}).then(function (r) {
      if (!r || r.status !== 'ok') throw new Error((r && r.msg) || 'lỗi');
      S.nv = r.data; if (r.tenQuyen) TEN_QUYEN = r.tenQuyen; if (S.trang === 'nhanvien') ve();
    }).catch(function (e) { toast('Không tải được danh sách: ' + e.message); });
  }
  function luuQuyen(user, nut) {
    var q = [].slice.call(document.querySelectorAll('[data-nv-q]')).filter(function (x) { return x.getAttribute('data-nv-q') === user && x.checked; }).map(function (x) { return x.value; });
    nut.disabled = true;
    var m = document.querySelector('[data-nv-mail="' + user + '"]');
    api('luuQuyen', { username: user, quyen: q.join(','), gmail: m ? m.value.trim() : '' }, true).then(function (r) {
      nut.disabled = false;
      if (!r || r.status !== 'ok') throw new Error((r && r.msg) || 'lỗi');
      toast(r.msg); S.nv = null; S.nk.ds = null; taiNhanVien();
    }).catch(function (e) { nut.disabled = false; toast('Không lưu được: ' + e.message); });
  }

  // ============================================================
  // KHO & GIAO HÀNG (quyền "giao"): đơn đã duyệt cần xuất kho -> đang giao -> đã giao.
  // ============================================================
  function veGiao() {
    var can = S.don.filter(function (d) { return d.tt === 'xacnhan'; }), dang = S.don.filter(function (d) { return d.tt === 'danggiao'; });
    var theoNgay = function (a, b) { return String(a.ngayCan || '9999') < String(b.ngayCan || '9999') ? -1 : 1; };
    can.sort(theoNgay); dang.sort(theoNgay);
    var homNay = ymd(new Date());
    var xong = S.don.filter(function (d) { return d.tt === 'dagiao' && d.ngayGiao && ymd(new Date(d.ngayGiao)) === homNay; });
    return '<div class="qt-h1">Kho & giao hàng <small>đơn đã duyệt – sắp theo ngày khách cần</small>' + NUT_LM + '</div>' +
      '<div class="qt-the"><div class="qt-so do"><small>Cần xuất kho</small><b>' + can.length + '</b></div><div class="qt-so c"><small>Đang giao</small><b>' + dang.length + '</b></div><div class="qt-so xanh"><small>Đã giao hôm nay</small><b>' + xong.length + '</b></div></div>' +
      '<div class="qt-khung qt-khung-cam"><h2>📦 Cần xuất kho</h2>' + bangDon(can, 'Không có đơn nào chờ xuất 👍') + '</div>' +
      '<div class="qt-khung" style="margin-top:16px"><h2>🚚 Đang giao</h2>' + bangDon(dang, 'Không có đơn đang giao') + '</div>' +
      (co('giao') ? '' : '<p class="mo" style="margin-top:10px">Bạn xem được danh sách; báo Đang giao / Đã giao cần quyền "Kho & giao hàng".</p>');
  }

  // ============================================================
  // NHẬP GIÁ (quyền "nhapgia"): sửa giá niêm yết / giá đại lý ngay trên trang, ghi thẳng tab Giá.
  // ============================================================
  function taiGia() {
    api('getAll', {}).then(function (r) {
      if (!r || r.status !== 'ok') throw new Error((r && r.msg) || 'lỗi');
      S.gia.ds = r.data || []; S.giaDangTai = 0; if (S.trang === 'gia' || S.trang === 'sanpham' || S.trang === 'tem' || S.trang === 'baogia' || S.trang === 'ton') ve();
      if (S.moMa && !$('qt-ngan').hidden && $('qt-nb') && document.activeElement !== $('qt-nb')) moDon(S.moMa); // hiện tổng kg sau khi tải bảng giá
    }).catch(function (e) { toast('Không tải được bảng giá: ' + e.message); });
  }
  function boDau(s) { return String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/gi, 'd').toLowerCase(); }
  function veGia() {
    if (!co('nhapgia')) return '<div class="qt-trong">Tài khoản chưa có quyền nhập giá.</div>';
    return '<div class="qt-h1">Nhập giá <small>sửa xong bấm Lưu – app đại lý thấy giá mới ngay</small></div>' +
      '<div class="qt-loc"><input id="qt-gia-q" type="search" placeholder="Tìm mã, tên, hãng… (vd: 60x60, inax, L284)" value="' + esc(S.gia.q) + '">' +
      '<label class="qt-chk"><input type="checkbox" id="qt-gia-trong"' + (S.gia.trong ? ' checked' : '') + '> Chỉ mã chưa có giá</label></div>' +
      '<div class="qt-khung" id="qt-gia-ds">' + bangGia() + '</div>' +
      '<p class="mo" style="margin-top:10px">Sửa nhiều mã một lúc (cả nghìn mã) thì vẫn nên nhập thẳng trong tab Giá của Sheet chính.</p>';
  }
  function bangGia() {
    if (!S.gia.ds) return '<div class="qt-trong">Đang tải bảng giá…</div>';
    var q = boDau(S.gia.q).trim().split(/\s+/).filter(String);
    var ds = S.gia.ds.filter(function (p) {
      if (S.gia.trong && p.ny > 0) return false;
      var s = boDau([p.ma, p.ten, p.tenGoc, p.hang, p.kc, p.nhom].join(' '));
      return q.every(function (w) { return s.indexOf(w) >= 0; });
    });
    if (!ds.length) return '<div class="qt-trong">Không có mã phù hợp</div>';
    return '<div class="qt-trong-nho">' + ds.length + ' mã' + (ds.length > 60 ? ' – hiện 60 mã đầu, gõ thêm để lọc' : '') + '</div>' +
      '<table class="qt-bang qt-gia"><thead><tr><th>Mã / tên</th><th class="an-dt">Hãng · ĐVT</th><th class="so">Giá niêm yết</th><th class="so">Giá đại lý</th><th class="so">NY / viên</th><th class="so">ĐL / viên</th><th></th></tr></thead><tbody>' +
      ds.slice(0, 60).map(function (p) {
        return '<tr><td><b>' + esc(p.ma) + '</b><br><small>' + esc(p.ten) + '</small></td><td class="an-dt"><small>' + esc(p.hang) + ' · ' + esc(p.dvt) + '</small></td>' +
          oGia(p, 'ny') + oGia(p, 'dl') + (p.m2Vien ? oGia(p, 'nyV') + oGia(p, 'dlV') : '<td class="so"><small class="mo">—</small></td><td class="so"><small class="mo">—</small></td>') +
          '<td><button type="button" class="btn btn-chinh btn-nho" data-gia-luu="' + esc(p.ma) + '">Lưu</button></td></tr>';
      }).join('') + '</tbody></table>';
  }
  // Ô giá: số tự tính (từ giá m² ↔ giá viên) hiện mờ ở placeholder, không điền sẵn – gõ vào là ghi đè.
  function oGia(p, k) {
    var tu = p[k + 'Tu'], v = p[k];
    return '<td class="so"><input class="qt-so-o' + (k.length > 2 ? ' o-vien' : '') + '" inputmode="numeric" data-gia-' + k.toLowerCase() + '="' + esc(p.ma) + '" value="' + (!tu && v ? so(v) : '') + '" placeholder="' + (tu && v ? '≈ ' + so(v) : '0') + '" title="' + (tu ? 'Đang tự tính – gõ số để đặt giá riêng' : '') + '"></td>';
  }
  function luuGia(ma, nut) {
    var gt = function (k) { var el = document.querySelector('[data-gia-' + k + '="' + ma + '"]'); return el ? el.value.replace(/[^\d]/g, '') : ''; };
    var ny = gt('ny'), dl = gt('dl'), nyV = gt('nyv'), dlV = gt('dlv');
    if (dl && ny && Number(dl) > Number(ny) && !confirm('Giá đại lý cao hơn giá niêm yết – vẫn lưu?')) return;
    nut.disabled = true;
    api('suaGia', { ma: ma, ny: ny, dl: dl, nyV: nyV, dlV: dlV }, true).then(function (r) {
      nut.disabled = false;
      if (!r || r.status !== 'ok') throw new Error((r && r.msg) || 'lỗi');
      S.gia.ds = null; taiGia(); // tải lại để thấy giá viên / m² tự tính mới
      nut.textContent = '✓'; setTimeout(function () { nut.textContent = 'Lưu'; }, 1500);
      toast(r.msg); S.nk.ds = null;
    }).catch(function (e) { nut.disabled = false; toast('Không lưu được: ' + e.message); });
  }

  // ============================================================
  // SẢN PHẨM (quyền "sanpham"): thêm mã mới, sửa đủ trường, ảnh, mã bên kho, ẩn / hiện.
  // ============================================================
  var NHOM_CFG = (CFG.NHOM_HANG || []).map(function (n) { return n.ten; });
  var DVT_GOI_Y = ['m²', 'viên', 'thùng', 'cái', 'bộ', 'bao', 'lon', 'thùng 18L', 'chai', 'cây', 'tấm', 'cuộn', 'kg'];
  var O_SP = [
    ['Cơ bản', [['ma', 'Mã hàng *', 'vd GHT.BC6600T – không dấu cách'], ['nhom', 'Nhóm hàng *', '', 'dl-nhom'], ['hang', 'Hãng', 'vd HT, Inax, TOTO', 'dl-hang'],
      ['ten', 'Tên vật tư (theo phần mềm kho) *', 'vd Gạch HT 60x60 BC6600 Trắng Loại 1 (4v/th)'], ['tenHien', 'Tên hiển thị trên app', 'để trống = dùng tên vật tư'],
      ['dvt', 'Đơn vị tính giá *', 'm², cái, bộ…', 'dl-dvt'], ['kc', 'Kích cỡ / Quy cách', 'vd 60x60, 30x60', 'dl-kc'], ['loai', 'Loại / dòng', 'vd Loại 1, Porcelain', 'dl-loai']]],
    ['Đóng gói (gạch, ngói: để app quy đổi m² ↔ thùng)', [['vt', 'Số viên / thùng', 'vd 4'], ['m2', 'm² / thùng', 'vd 1,44'], ['dg', 'Đóng gói (tự điền từ 2 ô trên, sửa được)', 'vd 4 viên/thùng · 1,44 m²/thùng'], ['kg', 'Trọng lượng (kg / thùng – hàng khác: kg / đơn vị)', 'vd 28,5']]],
    ['Giá', [['ny', 'Giá niêm yết (đ / đơn vị)', 'vd 258000'], ['dl', 'Giá đại lý (đ / đơn vị)', 'vd 215000'], ['nyV', 'Giá NY / viên (gạch)', 'trống = tự tính từ giá m²'], ['dlV', 'Giá ĐL / viên (gạch)', 'trống = tự tính từ giá m²']]],
    ['Thuộc tính (bộ lọc trên app)', [['mau', 'Màu', '', 'dl-mau'], ['hoaVan', 'Hoa văn / vân', '', 'dl-hoaVan'], ['men', 'Men / bề mặt', 'vd Bóng, Mờ', 'dl-men'],
      ['congNang', 'Công năng', 'vd Lát nền, Ốp tường', 'dl-congNang'], ['tinhNang', 'Tính năng', 'vd Chống trơn', 'dl-tinhNang'], ['dungTich', 'Dung tích', 'vd 18L, 5L']]],
    ['Khác', [['gc', 'Ghi chú', ''], ['anh', 'Link ảnh Google Drive', 'Chia sẻ "Bất kỳ ai có đường liên kết"'], ['video', 'Link video (YouTube hoặc Google Drive)', 'vd https://youtu.be/… hoặc link Drive đã chia sẻ'], ['maKho', 'Mã bên phần mềm kho (nếu khác mã hàng)', 'để tồn kho tự khớp']]]
  ];
  // ---------- Mã có trong kho, chưa có trong bảng giá -> thêm hàng loạt ----------
  function taiThieu() {
    S.th.ds = null;
    api('maKhoThieuGia', {}).then(function (r) {
      if (!r || r.status !== 'ok') throw new Error((r && r.msg) || 'lỗi');
      S.th.ds = r.data; S.th.nhom = r.nhom || []; S.th.hang = r.hang || []; S.th.chon = {};
      r.data.forEach(function (x) { if (x.nhom) S.th.chon[x.ma] = 1; }); // đoán được nhóm thì chọn sẵn
      if (S.trang === 'sanpham') ve();
    }).catch(function (e) { S.th.ds = []; S.th.loi = e.message; if (S.trang === 'sanpham') ve(); });
  }
  function locThieu() {
    var q = boDau(S.th.q).trim();
    return (S.th.ds || []).filter(function (x) { return !q || boDau([x.ma, x.ten, x.nhom, x.hang].join(' ')).indexOf(q) >= 0; });
  }
  function veThieu() {
    var h = '<div class="qt-h1"><button type="button" class="btn btn-vien btn-nho" data-qt-act="sp-ve-ds">← Sản phẩm</button> Mã trong kho chưa có trong bảng giá' +
      '<small>' + (S.th.ds ? S.th.ds.length + ' mã' : '') + '</small><button type="button" class="btn btn-vien btn-nho qt-lm" data-qt-act="th-tai-lai">↻ Quét lại</button></div>' +
      '<p class="mo qt-ghi">App chỉ hiện sản phẩm có trong tab Giá. Đây là các mã đã có trong Sheet Tồn kho nhưng chưa có dòng trong tab Giá. Kiểm tra nhóm hàng (máy đã đoán sẵn theo tên), tick chọn rồi bấm <b>Thêm vào bảng giá</b>. Giá điền sau – trong lúc chưa có giá, app hiện "Liên hệ báo giá".</p>';
    if (!S.th.ds) return h + '<div class="qt-khung"><div class="qt-trong">Đang quét Sheet Tồn kho…</div></div>';
    if (S.th.loi) return h + '<div class="qt-khung"><div class="qt-trong">Không quét được: ' + esc(S.th.loi) + '</div></div>';
    if (!S.th.ds.length) return h + '<div class="qt-khung"><div class="qt-trong">✓ Mọi mã trong kho đều đã có trong bảng giá.</div></div>';
    var ds = locThieu(), soChon = S.th.ds.filter(function (x) { return S.th.chon[x.ma]; }).length, hetDs = ds.length && ds.every(function (x) { return S.th.chon[x.ma]; });
    var dl = function (id, arr) { return '<datalist id="' + id + '">' + arr.map(function (v) { return '<option value="' + esc(v) + '">'; }).join('') + '</datalist>'; };
    var nhomGoiY = (S.th.nhom || []).concat((CFG.NHOM_HANG || []).map(function (n) { return n.ten; })).filter(function (v, i, arr) { return arr.indexOf(v) === i; });
    h += dl('dl-th-nhom', nhomGoiY) + dl('dl-th-hang', S.th.hang || []) + dl('dl-th-dvt', ['m²', 'cái', 'bộ', 'thùng', 'bao', 'lon', 'viên', 'chai', 'cây', 'tấm', 'cuộn', 'kg']);
    h += '<div class="qt-khung th-thanh"><input id="qt-th-q" type="search" placeholder="Lọc theo mã, tên, nhóm, hãng…" value="' + esc(S.th.q) + '">' +
      '<span class="th-gan"><input id="qt-th-nhom" list="dl-th-nhom" placeholder="Nhóm hàng…"><button type="button" class="btn btn-vien btn-nho" data-qt-act="th-gan-nhom">Gán nhóm cho mã đã chọn</button></span>' +
      '<span class="th-gan"><input id="qt-th-hang" list="dl-th-hang" placeholder="Hãng…"><button type="button" class="btn btn-vien btn-nho" data-qt-act="th-gan-hang">Gán hãng</button></span>' +
      '<button type="button" class="btn btn-chinh" data-qt-act="th-them"' + (soChon ? '' : ' disabled') + '>＋ Thêm ' + soChon + ' mã vào bảng giá</button></div>';
    h += '<div class="qt-khung"><table class="qt-bang th-bang"><thead><tr><th><button type="button" class="tm-tat-ca' + (hetDs ? ' co' : soChon ? ' mot-phan' : '') + '" data-qt-act="th-chon-het" title="Chọn / bỏ chọn tất cả đang lọc"><i>' + (hetDs ? '✓' : soChon ? '–' : '') + '</i></button></th>' +
      '<th>Mã / tên vật tư</th><th>Nhóm hàng *</th><th class="an-dt">Hãng</th><th>Đơn vị *</th><th class="so an-dt">Tồn</th></tr></thead><tbody>' +
      ds.slice(0, 400).map(function (x) {
        var i = S.th.ds.indexOf(x), c = S.th.chon[x.ma];
        return '<tr class="' + (c ? 'th-chon' : '') + '"><td><button type="button" class="tm-tat-ca' + (c ? ' co' : '') + '" data-th-chon="' + esc(x.ma) + '"><i>' + (c ? '✓' : '') + '</i></button></td>' +
          '<td><b>' + esc(x.ma) + '</b><br><small>' + esc(x.ten) + (x.kc ? ' · ' + esc(x.kc) : '') + (x.dg ? ' · ' + esc(x.dg) : '') + '</small></td>' +
          '<td><input class="th-o' + (x.nhom ? '' : ' thieu') + '" list="dl-th-nhom" data-th="' + i + '|nhom" value="' + esc(x.nhom) + '" placeholder="chọn nhóm"></td>' +
          '<td class="an-dt"><input class="th-o" list="dl-th-hang" data-th="' + i + '|hang" value="' + esc(x.hang) + '"></td>' +
          '<td><input class="th-o th-dv" list="dl-th-dvt" data-th="' + i + '|dvt" value="' + esc(x.dvt) + '"></td>' +
          '<td class="so an-dt">' + (x.ton > 0 ? so(x.ton) : '<small class="qt-thieu">' + so(x.ton) + '</small>') + '<br><small>' + esc(x.kho.join(', ')) + '</small></td></tr>';
      }).join('') + '</tbody></table>' + (ds.length > 400 ? '<p class="mo" style="padding:8px 14px">Hiện 400 mã đầu – lọc để xem thêm. "Chọn tất cả" vẫn áp cho đủ ' + ds.length + ' mã.</p>' : '') + '</div>';
    return h;
  }
  function themThieu(nut) {
    var ds = S.th.ds.filter(function (x) { return S.th.chon[x.ma]; });
    var thieu = ds.filter(function (x) { return !x.nhom || !x.dvt || !x.ten; });
    if (thieu.length) { toast(thieu.length + ' mã đã chọn chưa có Nhóm hàng / Đơn vị – vd ' + thieu[0].ma); return; }
    if (!confirm('Thêm ' + ds.length + ' mã vào tab Giá của bảng giá?')) return;
    nut.disabled = true; nut.textContent = 'Đang thêm…';
    api('themHangLoat', { ds: ds.map(function (x) { return { ma: x.ma, ten: x.ten, nhom: x.nhom, hang: x.hang, dvt: x.dvt, dg: x.dg, kc: x.kc }; }) }, true).then(function (r) {
      if (!r || r.status !== 'ok') throw new Error((r && r.msg) || 'lỗi');
      toast(r.msg); S.gia.ds = null; S.nk.ds = null; taiThieu(); ve();
    }).catch(function (e) { nut.disabled = false; toast('Không thêm được: ' + e.message); ve(); });
  }
  function veSanPham() {
    if (!co('sanpham')) return '<div class="qt-trong">Tài khoản chưa có quyền thêm / sửa sản phẩm.</div>';
    if (S.sp.cheDo === 'thieu') return veThieu();
    var nhom = {}; (S.gia.ds || []).forEach(function (p) { if (p.nhom) nhom[p.nhom] = (nhom[p.nhom] || 0) + 1; });
    return '<div class="qt-h1">Sản phẩm <small>' + (S.gia.ds ? S.gia.ds.length + ' mã đang hiện' + (S.spAn && S.spAn.length ? ' · ' + S.spAn.length + ' mã đang ẩn' : '') : '') + '</small>' +
      '<button type="button" class="btn btn-vien btn-nho qt-lm" data-qt-act="sp-thieu">📥 Mã trong kho chưa có giá' + (S.th.ds ? ' (' + S.th.ds.length + ')' : '') + '</button>' +
      '<button type="button" class="btn btn-chinh btn-nho" data-qt-act="sp-moi">＋ Thêm sản phẩm mới</button></div>' +
      '<div class="qt-loc"><input id="qt-sp-q" type="search" placeholder="Tìm mã, tên, hãng, kích cỡ…" value="' + esc(S.sp.q) + '">' +
      '<select id="qt-sp-nhom" class="qt-chon"><option value="">Tất cả nhóm</option>' + Object.keys(nhom).sort().map(function (n) { return '<option' + (S.sp.nhom === n ? ' selected' : '') + '>' + esc(n) + '</option>'; }).join('') + '</select>' +
      [['', 'Tất cả'], ['hien', 'Đang hiện'], ['an', 'Đang ẩn']].map(function (t) { return '<button type="button" class="chip' + (S.sp.tt === t[0] ? ' on' : '') + '" data-sp-tt="' + t[0] + '">' + t[1] + '</button>'; }).join('') + '</div>' +
      '<div class="qt-khung" id="qt-sp-ds">' + bangSP() + '</div>' +
      '<p class="mo" style="margin-top:10px">Cột <b>Trên app</b>: bấm để ẩn / hiện mã trên app bảng giá (không xóa dữ liệu). Thêm hàng loạt thì dán thẳng vào tab Giá của Sheet chính.</p>';
  }
  function taiSPAn() {
    api('dsSanPhamAn', {}).then(function (r) { S.spAn = r && r.status === 'ok' ? r.data : []; if (S.trang === 'sanpham') { var e = $('qt-sp-ds'); if (e) { ve(); } } }).catch(function () { S.spAn = []; });
  }
  function bangSP() {
    if (!S.gia.ds) return '<div class="qt-trong">Đang tải…</div>';
    if (S.spAn === null) taiSPAn();
    var q = boDau(S.sp.q).trim().split(/\s+/).filter(String);
    var tatCa = S.sp.tt === 'an' ? (S.spAn || []) : S.sp.tt === 'hien' ? S.gia.ds : S.gia.ds.concat(S.spAn || []);
    var ds = tatCa.filter(function (p) {
      if (S.sp.nhom && p.nhom !== S.sp.nhom) return false;
      var s = boDau([p.ma, p.ten, p.tenGoc, p.hang, p.kc, p.nhom, p.mau].join(' '));
      return q.every(function (w) { return s.indexOf(w) >= 0; });
    });
    if (!ds.length) return '<div class="qt-trong">Không có mã phù hợp</div>';
    return '<div class="qt-trong-nho">' + ds.length + ' mã' + (ds.length > 80 ? ' – hiện 80 mã đầu, gõ thêm để lọc' : '') + '</div>' +
      '<table class="qt-bang"><thead><tr><th>Mã / tên</th><th class="giua">Trên app</th><th class="an-dt">Nhóm · hãng</th><th class="an-dt">Kích cỡ · ĐVT</th><th class="so">Giá NY / ĐL</th><th></th></tr></thead><tbody>' +
      ds.slice(0, 80).map(function (p) {
        return '<tr class="dong' + (p.an ? ' sp-an' : '') + '" data-sp-sua="' + esc(p.ma) + '"><td><b>' + esc(p.ma) + '</b><br><small>' + esc(p.ten) + '</small></td>' +
          '<td class="giua"><button type="button" class="cong-tac' + (p.an ? '' : ' bat') + '" data-sp-an="' + esc(p.ma) + '" title="' + (p.an ? 'Đang ẩn – bấm để hiện trên app' : 'Đang hiện – bấm để ẩn khỏi app') + '"><i></i><span>' + (p.an ? 'Ẩn' : 'Hiện') + '</span></button></td>' +
          '<td class="an-dt"><small>' + esc(p.nhom) + '<br>' + esc(p.hang) + '</small></td>' +
          '<td class="an-dt"><small>' + esc(p.kc || '—') + '<br>' + esc(p.dvt) + '</small></td><td class="so">' + (p.ny ? tien(p.ny) : '<small class="qt-thieu">chưa có giá</small>') + '<br><small>' + (p.dl ? tien(p.dl) : '') + '</small></td>' +
          '<td><button type="button" class="btn btn-vien btn-nho" data-sp-sua="' + esc(p.ma) + '">Sửa</button></td></tr>';
      }).join('') + '</tbody></table>';
  }
  function goiY(k) { // danh sách gợi ý (datalist) từ dữ liệu đang có
    var dem = {};
    (S.gia.ds || []).forEach(function (p) { var v = p[k]; if (v) dem[v] = (dem[v] || 0) + 1; });
    if (k === 'nhom') NHOM_CFG.forEach(function (v) { dem[v] = (dem[v] || 0) + 1; });
    if (k === 'dvt') DVT_GOI_Y.forEach(function (v) { dem[v] = (dem[v] || 0) + 1; });
    return Object.keys(dem).sort(function (a, b) { return dem[b] - dem[a]; }).slice(0, 200);
  }
  // Ô nhiều link (ảnh / video): mỗi link 1 ô, nút ＋ thêm ô, ✕ bỏ ô. Gửi lên máy chủ: các link nối bằng xuống dòng.
  function idDrive(u) { var m = String(u || '').match(/[-\w]{25,}/); return m ? m[0] : ''; }
  function oLinkHtml(k, v, goi) {
    var xem = k === 'anh' && idDrive(v) ? '<img class="qt-link-xem" alt="" src="https://drive.google.com/thumbnail?sz=w200&id=' + esc(idDrive(v)) + '">' : '';
    return '<div class="qt-link-dong">' + xem + '<input data-sp-ds="' + k + '" value="' + esc(v) + '" placeholder="' + esc(goi) + '"><button type="button" class="qt-link-x" data-xoa-link="1" title="Bỏ link này">✕</button></div>';
  }
  function dsLinkHtml(k, nhan, goi, v) {
    var ds = String(v || '').split(/\s+/).filter(String); if (!ds.length) ds = [''];
    return '<div class="rong qt-ds-link" data-ds-link="' + k + '"><span class="qt-ds-nhan">' + nhan + (ds.length > 1 ? ' · ' + ds.length + ' link' : '') + '</span>' +
      '<div class="qt-ds-o">' + ds.map(function (x) { return oLinkHtml(k, x, goi); }).join('') + '</div>' +
      '<button type="button" class="btn btn-vien btn-nho" data-them-link="' + k + '" data-goi="' + esc(goi) + '">＋ Thêm ' + (k === 'anh' ? 'ảnh' : 'video') + '</button>' +
      (k === 'video' ? '<small class="qt-goi-video">YouTube: nên đăng chế độ "Không công khai" (chỉ ai có link mới xem). Drive: chia sẻ "Bất kỳ ai có đường liên kết". App hiện đủ các video trong trang sản phẩm.</small>'
        : '<small class="qt-goi-video">Ảnh đầu tiên là ảnh đại diện trên danh sách. Drive: chia sẻ "Bất kỳ ai có đường liên kết".</small>') + '</div>';
  }
  function tachDongGoi(dg) {
    var s = String(dg || '').toLowerCase(), vt = s.match(/(\d+)\s*vi[eê]n/), m2 = s.match(/([\d.,]+)\s*m(?:²|2)\s*\/\s*th/);
    return { vt: vt ? vt[1] : '', m2: m2 ? m2[1] : '' };
  }
  function moFormSP(sp, moi) {
    S.sp.dang = { moi: moi, ma: sp.ma || '' };
    var g = tachDongGoi(sp.dg); sp.vt = sp.vt || g.vt; sp.m2 = sp.m2 || g.m2;
    var dls = {};
    var html = '<div class="sh-head"><h3>' + (moi ? '＋ Thêm sản phẩm mới' : 'Sửa ' + esc(sp.ma)) + '</h3><button type="button" class="sh-x" data-qt-act="dong-sp" aria-label="Đóng">✕</button></div><div class="sh-body qt-form-sp">' +
      O_SP.map(function (nh) {
        return '<div class="sec">' + nh[0] + '</div><div class="qt-o-luoi">' + nh[1].map(function (o) {
          var k = o[0], v = sp[k] == null ? '' : sp[k], laSo = k === 'ny' || k === 'dl' || k === 'nyV' || k === 'dlV';
          if (k === 'anh' || k === 'video') return dsLinkHtml(k, o[1], o[2], v);
          if (o[3]) dls[o[3]] = k === 'kc' || k === 'loai' || k === 'hang' || k === 'nhom' || k === 'dvt' || o[3].indexOf('dl-') === 0 ? goiY(k) : [];
          var rong = ['ten', 'tenHien', 'dg', 'gc', 'anh', 'video', 'tinhNang', 'congNang'].indexOf(k) >= 0 ? ' class="rong"' : '';
          return '<label' + rong + '>' + o[1] + '<input data-sp="' + k + '"' + (k === 'ma' && !moi ? ' readonly' : '') + (laSo ? ' inputmode="numeric"' : '') +
            (o[3] ? ' list="' + o[3] + '"' : '') + ' value="' + esc(laSo && v ? so(v) : k === 'kg' && v ? String(v).replace('.', ',') : v) + '" placeholder="' + esc(o[2] || '') + '"></label>' +
            (k === 'video' ? '<small class="qt-goi-video">YouTube: nên đăng chế độ "Không công khai" (chỉ ai có link mới xem). Drive: chia sẻ "Bất kỳ ai có đường liên kết". App phát video ngay trong trang sản phẩm.</small>' : '');
        }).join('') + '</div>';
      }).join('') +
      '<label class="qt-chk" style="margin-top:12px"><input type="checkbox" id="qt-sp-an"' + (sp.an ? ' checked' : '') + '> Ẩn khỏi app (không xóa – bỏ tick để hiện lại)</label>' +

      Object.keys(dls).map(function (id) { return '<datalist id="' + id + '">' + dls[id].map(function (v) { return '<option value="' + esc(v) + '">'; }).join('') + '</datalist>'; }).join('') +
      '</div><div class="sh-foot"><div class="qt-hd">' +
      '<button type="button" class="btn btn-chinh" data-qt-act="luu-sp">' + (moi ? 'Thêm sản phẩm' : 'Lưu thay đổi') + '</button>' +
      (moi ? '' : '<button type="button" class="btn btn-vien" data-qt-act="nhan-ban-sp">Nhân bản thành mã mới</button>') + '</div></div>';
    $('qt-ngan').innerHTML = html; $('qt-ngan').hidden = false; $('qt-nen').hidden = false;
    S.sp.goc = moi ? {} : JSON.parse(JSON.stringify(sp));
    goiYGiaVien();
  }
  // Form Sản phẩm: m² một viên = (m²/thùng) / (viên/thùng) -> gợi ý giá viên ↔ giá m² ở placeholder
  function goiYGiaVien() {
    var g = function (k) { var e = document.querySelector('[data-sp=' + k + ']'); return e ? e : null; };
    var vt = Number((g('vt') || {}).value) || 0, m2 = parseFloat(String((g('m2') || {}).value || '').replace(',', '.')) || 0, mv = vt && m2 ? m2 / vt : 0;
    [['ny', 'nyV'], ['dl', 'dlV']].forEach(function (k) {
      var eM = g(k[0]), eV = g(k[1]); if (!eM || !eV) return;
      var vM = Number(eM.value.replace(/[^\d]/g, '')) || 0, vV = Number(eV.value.replace(/[^\d]/g, '')) || 0;
      eV.placeholder = mv && vM && !vV ? '≈ ' + so(Math.round(vM * mv / 100) * 100) + ' (tự tính)' : 'trống = tự tính từ giá m²';
      eM.placeholder = mv && vV && !vM ? '≈ ' + so(Math.round(vV / mv)) + ' (tự tính từ giá viên)' : 'vd 258000';
    });
  }
  function moSuaSP(ma) {
    api('docSanPham', { ma: ma }).then(function (r) {
      if (!r || r.status !== 'ok') throw new Error((r && r.msg) || 'lỗi');
      moFormSP(r.data, false);
    }).catch(function (e) { toast('Không mở được: ' + e.message); });
  }
  function docFormSP() {
    var f = {}; document.querySelectorAll('[data-sp]').forEach(function (el) { f[el.getAttribute('data-sp')] = el.value.trim(); });
    ['anh', 'video'].forEach(function (k) { var o = document.querySelectorAll('[data-sp-ds="' + k + '"]'); if (o.length) f[k] = Array.prototype.map.call(o, function (x) { return x.value.trim(); }).filter(String).join('\n'); });
    return f;
  }
  function luuSP(nut) {
    var dg = S.sp.dang; if (!dg) return;
    var f = docFormSP(), ma = f.ma;
    if (!ma) { toast('Nhập mã hàng'); return; }
    if (/\s/.test(ma)) { toast('Mã hàng không được có dấu cách'); return; }
    if (dg.moi && (!f.ten || !f.nhom || !f.dvt)) { toast('Nhập đủ: Tên vật tư, Nhóm hàng, Đơn vị'); return; }
    ['ny', 'dl', 'nyV', 'dlV'].forEach(function (k) { f[k] = (f[k] || '').replace(/[^\d]/g, ''); });
    if (f.kg && !(parseFloat(f.kg.replace(',', '.')) > 0)) { toast('Trọng lượng phải là số kg, vd 28,5'); return; }
    if (f.video && f.video.split('\n').some(function (u) { return !/^https?:\/\//i.test(u); })) { toast('Link video phải bắt đầu bằng https://'); return; }
    if (f.anh && f.anh.split('\n').some(function (u) { return !/^https?:\/\//i.test(u); })) { toast('Link ảnh phải bắt đầu bằng https://'); return; }
    if (f.dl && f.ny && Number(f.dl) > Number(f.ny) && !confirm('Giá đại lý cao hơn giá niêm yết – vẫn lưu?')) return;
    var gui = {}, goc = S.sp.goc || {};
    ['hang', 'nhom', 'ten', 'tenHien', 'kc', 'loai', 'dvt', 'dg', 'kg', 'ny', 'dl', 'nyV', 'dlV', 'gc', 'mau', 'congNang', 'tinhNang', 'hoaVan', 'men', 'dungTich', 'video'].forEach(function (k) {
      var cu = goc[k] == null ? '' : String(goc[k]);
      if (dg.moi ? f[k] !== '' : f[k] !== cu) gui[k] = f[k];
    });
    var p = { moi: dg.moi, ma: ma, f: gui, an: $('qt-sp-an').checked };
    var gonLink = function (s) { return String(s || '').split(/\s+/).filter(String).join('\n'); };
    if (gonLink(f.video) === gonLink(goc.video)) delete gui.video; else if (!dg.moi || f.video) gui.video = gonLink(f.video);
    if (dg.moi ? f.anh : gonLink(f.anh) !== gonLink(goc.anh)) p.anh = f.anh;
    if (dg.moi ? f.maKho : f.maKho !== (goc.maKho || '')) p.maKho = f.maKho;
    nut.disabled = true;
    api('luuSanPham', p, true).then(function (r) {
      nut.disabled = false;
      if (!r || r.status !== 'ok') throw new Error((r && r.msg) || 'lỗi');
      toast(r.msg); S.gia.ds = null; S.nk.ds = null; dongDon(); ve();
    }).catch(function (e) { nut.disabled = false; toast('Không lưu được: ' + e.message); });
  }

  // ============================================================
  // IN TEM GIÁ (quản trị / nhân viên). Giỏ tem lưu trên máy, dùng chung với app trên cùng trình duyệt.
  // ============================================================
  var GT = { gio: LS.get('giotem') || [], cfg: LS.get('temcfg') || { kho: 'the', w: 60, h: 40 }, daIn: LS.get('tem_dain') || {} };
  if (GT.cfg.tenCH === undefined) { GT.cfg.tenCH = CFG.LIEN_HE_TEN || CFG.TEN_APP || ''; GT.cfg.sdtCH = CFG.LIEN_HE_SDT || ''; }
  function luuGT() { LS.set('giotem', GT.gio); LS.set('temcfg', GT.cfg); }
  function spTheoMa(ma) { var p = (S.gia.ds || []).filter(function (x) { return x.ma === ma; })[0]; return p ? window.TEM_HN.chuanSP(p) : null; }
  function khoGT() { var K = window.TEM_HN.KHO, k = K[GT.cfg.kho] || K.the; return GT.cfg.kho === 'tuy' ? { ten: k.ten, w: Number(GT.cfg.w) || 60, h: Number(GT.cfg.h) || 40 } : k; }
  function giaGT(it) { var p = spTheoMa(it.ma); return it.gia !== '' && it.gia != null ? Number(it.gia) || 0 : (p ? p.ny || 0 : 0); }
  function linkXemMau(ma) {
    var goc = location.href.split('#')[0].replace(/quan-tri\.html.*$/, '').replace(/\?.*$/, '');
    var dt = String(GT.cfg.sdtCH || '').replace(/[^\d+]/g, '');
    return goc + '#xem=' + encodeURIComponent(ma) + (GT.cfg.tenCH ? '&ch=' + encodeURIComponent(GT.cfg.tenCH) : '') + (dt ? '&dt=' + dt : '');
  }
  function temHtml(it) {
    var p = spTheoMa(it.ma) || { ma: it.ma, _ten: it.ma, dvt: '' };
    return window.TEM_HN.htmlTem({ p: p, gia: giaGT(it), logo: CFG.LOGO, logoDay: CFG.LOGO_DAY_DU, tenApp: CFG.TEN_APP, link: linkXemMau(it.ma) }, khoGT());
  }
  function themGT(ma, so) { var it = GT.gio.filter(function (x) { return x.ma === ma; })[0]; if (it) it.so += so || 1; else GT.gio.push({ ma: ma, so: so || 1, gia: '' }); luuGT(); }
  function maDoiGiaGT() { return Object.keys(GT.daIn).filter(function (m) { var p = spTheoMa(m); return p && p.ny > 0 && GT.daIn[m].ny != null && Number(GT.daIn[m].ny) !== p.ny; }); }
  var LOC_TEM = [['conHang', 'Còn hàng'], ['coGia', 'Có giá'], ['chuaIn', 'Chưa in tem'], ['doiGia', 'Đã đổi giá'], ['trongGio', 'Đang trong giỏ']];
  function locTem(boQua) { // boQua: bỏ qua 1 điều kiện (để đếm số lựa chọn cho ô chọn đó)
    var q = boDau(S.temQ.q).trim().split(/\s+/).filter(String), L = S.temQ.loc, doi = L.doiGia ? maDoiGiaGT() : null;
    return (S.gia.ds || []).filter(function (p) {
      if (S.temQ.nhom && boQua !== 'nhom' && p.nhom !== S.temQ.nhom) return false;
      if (S.temQ.hang && boQua !== 'hang' && p.hang !== S.temQ.hang) return false;
      if (S.temQ.kc && boQua !== 'kc' && (p.kc || '') !== S.temQ.kc) return false;
      if (L.conHang && !(S.ton && S.ton[p.ma] && S.ton[p.ma].tong > 0)) return false;
      if (L.coGia && !(p.ny > 0)) return false;
      if (L.chuaIn && GT.daIn[p.ma]) return false;
      if (L.doiGia && doi.indexOf(p.ma) < 0) return false;
      if (L.trongGio && !GT.gio.some(function (x) { return x.ma === p.ma; })) return false;
      if (!q.length) return true;
      var s = boDau([p.ma, p.ten, p.tenGoc, p.hang, p.kc].join(' '));
      return q.every(function (w) { return s.indexOf(w) >= 0; });
    });
  }
  function chonTem(id, nhan, khoa) { // ô chọn có đếm số mã
    var dem = {}; locTem(khoa).forEach(function (p) { var v = p[khoa] || ''; if (v) dem[v] = (dem[v] || 0) + 1; });
    var gt = S.temQ[khoa];
    if (gt && !dem[gt]) dem[gt] = 0;
    return '<select id="' + id + '" class="qt-chon" data-tem-chon="' + khoa + '"><option value="">' + nhan + '</option>' + Object.keys(dem).sort(function (x, y) { return x.localeCompare(y, 'vi', { numeric: true }); })
      .map(function (v) { return '<option value="' + esc(v) + '"' + (gt === v ? ' selected' : '') + '>' + esc(v) + ' (' + dem[v] + ')</option>'; }).join('') + '</select>';
  }
  function boLocTem() {
    return '<div class="tm-loc"><input id="qt-tem-q" type="search" placeholder="Tìm mã, tên, hãng, kích cỡ…" value="' + esc(S.temQ.q) + '"></div>' +
      '<div class="tm-loc tm-loc-2">' + chonTem('qt-tem-nhom', 'Tất cả nhóm', 'nhom') + chonTem('qt-tem-hang', 'Tất cả hãng', 'hang') + chonTem('qt-tem-kc', 'Mọi kích cỡ', 'kc') + '</div>' +
      '<div class="qt-loc tm-chip tm-loc-3">' + LOC_TEM.map(function (l) { return '<button type="button" class="chip' + (S.temQ.loc[l[0]] ? ' on' : '') + '" data-tem-loc="' + l[0] + '">' + l[1] + '</button>'; }).join('') +
      (S.temQ.q || S.temQ.nhom || S.temQ.hang || S.temQ.kc || Object.keys(S.temQ.loc).some(function (k) { return S.temQ.loc[k]; }) ? '<button type="button" class="chip tm-bo" data-qt-act="tem-bo-loc">✕ Bỏ lọc</button>' : '') + '</div>';
  }
  function dsTimTem() {
    if (!S.gia.ds) return '<div class="qt-trong">Đang tải bảng giá…</div>';
    if (S.temQ.loc.conHang && !S.ton) { taiTon().then(function () { var e = $('qt-tem-tim'); if (e) e.innerHTML = dsTimTem(); }); return '<div class="qt-trong">Đang tải tồn kho…</div>'; }
    var ds = locTem();
    if (!ds.length) return '<div class="qt-trong">Không có mã phù hợp</div>';
    var trong = {}; GT.gio.forEach(function (x) { trong[x.ma] = 1; });
    var daChon = ds.filter(function (p) { return trong[p.ma]; }).length, het = daChon === ds.length;
    return '<div class="tm-dau-ds"><button type="button" class="tm-tat-ca' + (het ? ' co' : daChon ? ' mot-phan' : '') + '" data-qt-act="tem-chon-het"' + (!het && ds.length > 500 ? ' disabled title="Lọc bớt (tối đa 500 mã một lần)"' : '') + '>' +
      '<i>' + (het ? '✓' : daChon ? '–' : '') + '</i>' + (het ? 'Bỏ chọn ' : 'Chọn tất cả ') + ds.length + ' mã đang lọc</button><small>' + (daChon ? 'đã chọn ' + daChon + '/' + ds.length : '') + '</small></div>' +
      '<div class="tm-ds">' + ds.slice(0, 100).map(function (p) {
        var co = trong[p.ma], ton = S.ton && S.ton[p.ma];
        return '<button type="button" class="tm-sp' + (co ? ' co' : '') + '" data-tem-them="' + esc(p.ma) + '"><i>' + (co ? '✓' : '') + '</i><span><b>' + esc(p.ten) + '</b><small>' + esc(p.ma) + (p.kc ? ' · ' + esc(p.kc) : '') + (p.ny ? ' · ' + tien(p.ny) : ' · chưa có giá') +
          (GT.daIn[p.ma] ? ' · đã in' : '') + (ton ? ' · tồn ' + so(ton.tong) : '') + '</small></span></button>';
      }).join('') + '</div>' + (ds.length > 100 ? '<p class="mo" style="padding:8px 14px">Hiện 100 mã đầu – "Chọn tất cả" vẫn chọn đủ ' + ds.length + ' mã.</p>' : '');
  }
  function veTem() {
    var nhom = {}; (S.gia.ds || []).forEach(function (p) { if (p.nhom) nhom[p.nhom] = 1; });
    var kho = khoGT(), tong = GT.gio.reduce(function (s, x) { return s + Math.max(0, x.so | 0); }, 0), doi = S.gia.ds ? maDoiGiaGT() : [];
    var K = window.TEM_HN.KHO;
    return '<div class="qt-h1">In tem giá <small>tem dán sản phẩm có QR → khách quét xem mẫu</small></div>' +
      (doi.length ? '<div class="qt-xin" style="margin-bottom:12px">🔁 ' + doi.length + ' mã đã đổi giá so với tem in trước<span><button type="button" class="btn btn-cam btn-nho" data-qt-act="tem-doi-gia">Thêm vào giỏ tem</button></span></div>' : '') +
      '<div class="tm-luoi"><div class="qt-khung tm-trai"><h2>1. Chọn mã</h2><div id="qt-tem-loc">' + boLocTem() + '</div>' +
      '<div id="qt-tem-tim">' + dsTimTem() + '</div></div>' +
      '<div class="qt-khung tm-phai"><h2>2. Giỏ tem <small>' + GT.gio.length + ' mã · ' + tong + ' tem</small></h2><div class="tm-noi">' +
      '<div class="tm-nhan">Khổ tem</div><div class="qt-loc tm-chip">' + Object.keys(K).map(function (k) { return '<button type="button" class="chip' + (GT.cfg.kho === k ? ' on' : '') + '" data-tem-kho="' + k + '">' + K[k].ten + '</button>'; }).join('') + '</div>' +
      (GT.cfg.kho === 'tuy' ? '<div class="qt-o-luoi"><label>Rộng (mm)<input type="number" min="25" max="150" data-tem-cfg="w" value="' + esc(GT.cfg.w) + '"></label><label>Cao (mm)<input type="number" min="15" max="120" data-tem-cfg="h" value="' + esc(GT.cfg.h) + '"></label></div>' : '') +
      '<div class="tm-nhan">Khách quét QR thấy liên hệ</div><div class="qt-o-luoi"><label>Tên cửa hàng<input data-tem-cfg="tenCH" value="' + esc(GT.cfg.tenCH || '') + '"></label><label>Số điện thoại<input data-tem-cfg="sdtCH" inputmode="tel" value="' + esc(GT.cfg.sdtCH || '') + '"></label></div>' +
      (GT.gio.length ? '<div class="tm-tat-so"><span>Mỗi mã</span><input type="number" min="1" max="99" id="qt-tem-so" value="' + (GT.soMoi || 1) + '"><span>tem</span><button type="button" class="btn btn-vien btn-nho" data-qt-act="tem-so-het">Áp dụng cho ' + GT.gio.length + ' mã</button></div>' +
        '<div class="tm-gio">' + GT.gio.map(function (it, i) {
        var p = spTheoMa(it.ma);
        return '<div class="tm-dong"><span><b>' + esc(p ? p._ten : it.ma) + '</b><small>' + esc(it.ma) + '</small></span>' +
          '<input class="qt-so-o" inputmode="numeric" data-tem-gia="' + i + '" value="' + (giaGT(it) ? so(giaGT(it)) : '') + '" placeholder="Giá in" title="Giá in (chỉ in ra tem)">' +
          '<span class="tm-sl"><button type="button" data-tem-sl="' + i + '" data-d="-1">−</button><b>' + it.so + '</b><button type="button" data-tem-sl="' + i + '" data-d="1">＋</button></span></div>';
      }).join('') + '</div><div class="tm-nhan">Xem trước</div><div class="tm-xem">' + temHtml(GT.gio[0]) + '</div>' +
        (kho.nhiet ? '<p class="tm-nhiet">📱 <b>Máy in nhiệt mini</b> (PeriPage, Phomemo… in qua app điện thoại): bấm <b>"Ảnh tem cho máy in nhiệt"</b> → chọn app của máy in → in. Trong app máy in chọn giấy <b>tem ' + kho.w + '×' + kho.h + ' mm</b>. Không dùng nút In / PDF: điện thoại in theo giấy A4 nên tem bị thu nhỏ vào góc.</p>' :
        '<p class="mo">Hộp thoại in: khổ giấy ' + kho.w + '×' + kho.h + ' mm' + (kho.a4 ? ' (giấy A4)' : '') + ', lề = Không, tỉ lệ 100%. Không có máy in tem: chọn "Lưu dưới dạng PDF".</p>')
        : '<div class="qt-trong">Chưa có mã – bấm ＋ ở danh sách bên trái.</div>') +
      '</div><div class="tm-chan"><button type="button" class="btn btn-vien" data-qt-act="tem-xoa"' + (GT.gio.length ? '' : ' disabled') + '>Xóa hết</button>' +
      '<button type="button" class="btn ' + (kho.nhiet ? 'btn-vien' : 'btn-chinh') + '" data-qt-act="tem-in"' + (tong ? '' : ' disabled') + '>🖨 In ' + tong + ' tem</button>' +
      '<button type="button" class="btn ' + (kho.nhiet ? 'btn-chinh' : 'btn-vien') + '" data-qt-act="tem-anh"' + (tong ? '' : ' disabled') + ' title="Máy in nhiệt mini (PeriPage, Phomemo…) in qua app điện thoại">📱 Ảnh tem cho máy in nhiệt</button></div></div></div>';
  }
  // Ảnh tem cho máy in nhiệt: mỗi tem 1 ảnh PNG đúng khổ -> chia sẻ sang app máy in (điện thoại) hoặc tải về.
  function anhTemQT(nut) {
    var kho = khoGT(), ds = [];
    GT.gio.forEach(function (it) { for (var i = 0; i < Math.max(0, it.so | 0); i++) ds.push(it); });
    if (!ds.length) return;
    if (ds.length > 60 && !confirm('Tạo ' + ds.length + ' ảnh tem? Nhiều ảnh, gửi một lần có thể chậm.')) return;
    nut.disabled = true; var cu = nut.textContent; nut.textContent = 'Đang tạo ảnh…';
    var p0 = function (it) { var p = spTheoMa(it.ma) || { ma: it.ma, _ten: it.ma, dvt: '' }; return { p: p, gia: giaGT(it), tenApp: CFG.TEN_APP, link: linkXemMau(it.ma) }; };
    Promise.all(ds.map(function (it, i) { return window.TEM_HN.veTemAnh(p0(it), kho).then(function (b) { return new File([b], 'tem-' + String(i + 1).padStart(2, '0') + '-' + it.ma.replace(/[^\w.-]+/g, '_') + '.png', { type: 'image/png' }); }); }))
      .then(function (tep) {
        nut.disabled = false; nut.textContent = cu;
        var ngay = new Date().toISOString();
        GT.gio.forEach(function (it) { var p = spTheoMa(it.ma); GT.daIn[it.ma] = { gia: giaGT(it), ny: p ? p.ny || 0 : 0, ngay: ngay }; }); LS.set('tem_dain', GT.daIn);
        moAnhTem(tep, kho);
      }).catch(function (e) { nut.disabled = false; nut.textContent = cu; toast('Không tạo được ảnh tem: ' + e.message); });
  }
  function moAnhTem(tep, kho) {
    var chiaSe = navigator.canShare && navigator.canShare({ files: tep.slice(0, 1) });
    var url = tep.map(function (f) { return URL.createObjectURL(f); });
    var html = '<div class="sh-head"><h3>Ảnh tem ' + kho.w + '×' + kho.h + ' mm · ' + tep.length + ' tem</h3><button type="button" class="sh-x" data-qt-act="dong" aria-label="Đóng">✕</button></div><div class="sh-body">' +
      '<ol class="tm-buoc"><li>' + (chiaSe ? 'Bấm <b>Gửi sang app máy in</b> → chọn app của máy in (PeriPage…).' : 'Bấm <b>Tải ảnh về máy</b>, rồi mở app của máy in → chọn In ảnh → chọn các ảnh vừa tải.') + '</li>' +
      '<li>Trong app máy in: chọn giấy <b>tem / nhãn ' + kho.w + '×' + kho.h + ' mm</b> (có khe hở giữa các tem), độ đậm vừa.</li><li>In thử 1 tem trước khi in cả loạt.</li></ol>' +
      '<div class="tm-anh-ds">' + url.map(function (u) { return '<img src="' + u + '" alt="">'; }).join('') + '</div></div>' +
      '<div class="sh-foot"><div class="qt-hd">' + (chiaSe ? '<button type="button" class="btn btn-chinh" id="tm-gui">📤 Gửi sang app máy in</button>' : '') +
      '<button type="button" class="btn ' + (chiaSe ? 'btn-vien' : 'btn-chinh') + '" id="tm-tai">⬇ Tải ảnh về máy</button></div></div>';
    $('qt-ngan').innerHTML = html; $('qt-ngan').hidden = false; $('qt-nen').hidden = false;
    var gui = $('tm-gui');
    if (gui) gui.onclick = function () {
      var dot = []; for (var i = 0; i < tep.length; i += 20) dot.push(tep.slice(i, i + 20)); // gửi từng đợt 20 ảnh
      var guiDot = function (k) {
        if (k >= dot.length) return;
        navigator.share({ files: dot[k], title: 'Tem giá' }).then(function () { if (k + 1 < dot.length) { gui.textContent = '📤 Gửi đợt ' + (k + 2) + '/' + dot.length; gui.onclick = function () { guiDot(k + 1); }; } else toast('Đã gửi ' + tep.length + ' ảnh tem'); })
          .catch(function (e) { if (e && e.name !== 'AbortError') toast('Không gửi được: ' + e.message + ' – dùng Tải ảnh về máy'); });
      };
      guiDot(0);
    };
    $('tm-tai').onclick = function () {
      tep.forEach(function (f, i) { setTimeout(function () { var l = document.createElement('a'); l.href = url[i]; l.download = f.name; document.body.appendChild(l); l.click(); l.remove(); }, i * 250); });
      toast('Đang tải ' + tep.length + ' ảnh tem (thư mục Tải xuống)');
    };
  }
  function inTemQT() {
    var ds = []; GT.gio.forEach(function (it) { for (var i = 0; i < Math.max(0, it.so | 0); i++) ds.push(temHtml(it)); });
    if (!ds.length) return;
    var ngay = new Date().toISOString();
    GT.gio.forEach(function (it) { var p = spTheoMa(it.ma); GT.daIn[it.ma] = { gia: giaGT(it), ny: p ? p.ny || 0 : 0, ngay: ngay }; });
    LS.set('tem_dain', GT.daIn);
    window.TEM_HN.inTem(ds, khoGT());
  }

  // ============================================================
  // TÀI KHOẢN (chỉ quản trị): thêm / sửa / khóa – đại lý, nhân viên, quản trị.
  // ============================================================
  var TEN_VT = { admin: 'Quản trị', nv: 'Nhân viên', khachhang: 'Đại lý' };
  function taiTaiKhoan() {
    api('listUsers', {}).then(function (r) {
      if (!r || r.status !== 'ok') throw new Error((r && r.msg) || 'lỗi');
      S.tk.ds = r.data || []; if (S.trang === 'taikhoan') ve();
    }).catch(function (e) { toast('Không tải được tài khoản: ' + e.message); });
  }
  function veTaiKhoan() {
    if (!laAdmin()) return '<div class="qt-trong">Chỉ quản trị.</div>';
    var dem = { khachhang: 0, nv: 0, admin: 0 }; (S.tk.ds || []).forEach(function (u) { dem[u.role] = (dem[u.role] || 0) + 1; });
    return '<div class="qt-h1">Tài khoản <small>' + (S.tk.ds ? S.tk.ds.length + ' tài khoản' : '') + '</small><button type="button" class="btn btn-chinh btn-nho qt-lm" data-qt-act="tk-moi">＋ Thêm tài khoản</button></div>' +
      '<div class="qt-loc"><button type="button" class="chip' + (S.tk.vt ? '' : ' on') + '" data-tk-vt="">Tất cả</button>' +
      ['khachhang', 'nv', 'admin'].map(function (v) { return '<button type="button" class="chip' + (S.tk.vt === v ? ' on' : '') + '" data-tk-vt="' + v + '">' + TEN_VT[v] + ' <small>' + (dem[v] || 0) + '</small></button>'; }).join('') +
      '<input id="qt-tk-q" type="search" placeholder="Tìm tên, tài khoản, cửa hàng, SĐT…" value="' + esc(S.tk.q) + '"></div>' +
      '<div class="qt-khung" id="qt-tk-ds">' + bangTK() + '</div>' +
      '<p class="mo" style="margin-top:10px">Quyền chi tiết của nhân viên: mục "Nhân viên & quyền".</p>';
  }
  function bangTK() {
    if (!S.tk.ds) return '<div class="qt-trong">Đang tải…</div>';
    var q = boDau(S.tk.q).trim();
    var ds = S.tk.ds.filter(function (u) { return (!S.tk.vt || u.role === S.tk.vt) && (!q || boDau([u.username, u.ten, u.tenCty, u.sdt].join(' ')).indexOf(q) >= 0); });
    if (!ds.length) return '<div class="qt-trong">Không có tài khoản phù hợp</div>';
    return '<table class="qt-bang"><thead><tr><th>Tài khoản</th><th>Vai trò</th><th class="an-dt">Cửa hàng / SĐT</th><th>Tình trạng</th></tr></thead><tbody>' +
      ds.map(function (u) {
        return '<tr class="dong" data-tk="' + esc(u.username) + '"><td><b>' + esc(u.ten || u.username) + '</b><br><small>' + esc(u.username) + '</small></td><td><span class="tt tt-vt-' + u.role + '">' + (TEN_VT[u.role] || '?') + '</span></td>' +
          '<td class="an-dt"><small>' + esc(u.tenCty || '') + (u.sdt ? '<br>' + esc(u.sdt) : '') + '</small></td><td>' + (u.khoa ? '<span class="tt tt-huy">Đã khóa</span>' : u.coMatKhau ? '<span class="tt tt-dagiao">Hoạt động</span>' : '<span class="tt tt-moi">Chưa có mật khẩu</span>') + '</td></tr>';
      }).join('') + '</tbody></table>';
  }
  function formTK(u) {
    var moi = !u; u = u || { role: S.tk.vt || 'khachhang' };
    $('qt-ngan').innerHTML = '<div class="sh-head"><h3>' + (moi ? '＋ Thêm tài khoản' : 'Sửa ' + esc(u.username)) + '</h3><button type="button" class="sh-x" data-qt-act="dong-sp" aria-label="Đóng">✕</button></div>' +
      '<div class="sh-body"><div class="qt-o-luoi">' +
      '<label>Tên đăng nhập *<input data-tk-f="username" value="' + esc(u.username || '') + '"' + (moi ? '' : ' readonly') + ' autocapitalize="none" placeholder="vd dl_minhphat"></label>' +
      '<label>Vai trò<select class="qt-chon" data-tk-f="role">' + ['khachhang', 'nv', 'admin'].map(function (r) { return '<option value="' + r + '"' + (u.role === r ? ' selected' : '') + '>' + TEN_VT[r] + '</option>'; }).join('') + '</select></label>' +
      '<label class="rong">Họ tên<input data-tk-f="ten" value="' + esc(u.ten || '') + '"></label>' +
      '<label class="rong">Tên cửa hàng / công ty<input data-tk-f="tenCty" value="' + esc(u.tenCty || '') + '"></label>' +
      '<label>Số điện thoại<input data-tk-f="sdt" inputmode="tel" value="' + esc(u.sdt || '') + '"></label>' +
      '<label>Mật khẩu ' + (moi ? '* (từ 6 ký tự)' : '(để trống = giữ nguyên)') + '<input data-tk-f="password" type="text" autocomplete="new-password"></label>' +
      '<label class="rong">Địa chỉ<input data-tk-f="diaChi" value="' + esc(u.diaChi || '') + '"></label></div>' +
      '<label class="qt-chk" style="margin-top:12px"><input type="checkbox" data-tk-f="khoa"' + (u.khoa ? ' checked' : '') + '> Khóa tài khoản (đăng xuất ngay, không đăng nhập được)</label></div>' +
      '<div class="sh-foot"><div class="qt-hd"><button type="button" class="btn btn-chinh" data-qt-act="luu-tk">' + (moi ? 'Tạo tài khoản' : 'Lưu') + '</button></div></div>';
    $('qt-ngan').hidden = false; $('qt-nen').hidden = false;
  }
  function luuTK(nut) {
    var d = {}; document.querySelectorAll('[data-tk-f]').forEach(function (el) { var k = el.getAttribute('data-tk-f'); d[k] = el.type === 'checkbox' ? el.checked : el.value.trim(); });
    nut.disabled = true;
    api('luuUser', d, true).then(function (r) {
      nut.disabled = false;
      if (!r || r.status !== 'ok') throw new Error((r && r.msg) || 'lỗi');
      toast(r.msg || 'Đã lưu'); S.tk.ds = null; S.nv = null; dongDon(); ve();
    }).catch(function (e) { nut.disabled = false; toast('Không lưu được: ' + e.message); });
  }

  // Ẩn / hiện mã trên app (ghi cột "Hiện trên app" của tab Giá)
  function doiAnHien(ma, nut) {
    var p = (S.gia.ds || []).concat(S.spAn || []).filter(function (x) { return x.ma === ma; })[0]; if (!p) return;
    var an = !p.an; nut.disabled = true;
    api('luuSanPham', { ma: ma, an: an }, true).then(function (r) {
      if (!r || r.status !== 'ok') throw new Error((r && r.msg) || 'lỗi');
      p.an = an;
      if (an) { S.gia.ds = S.gia.ds.filter(function (x) { return x.ma !== ma; }); (S.spAn = S.spAn || []).unshift(p); }
      else { S.spAn = (S.spAn || []).filter(function (x) { return x.ma !== ma; }); S.gia.ds.unshift(p); }
      toast((an ? 'Đã ẩn ' : 'Đã hiện lại ') + ma + (an ? ' – đại lý không thấy mã này nữa' : ' trên app')); S.nk.ds = null; ve();
    }).catch(function (e) { nut.disabled = false; toast('Không đổi được: ' + e.message); });
  }

  // ============================================================
  // BÁO GIÁ (nháp) – quyền "baogia": soạn, lưu nháp, sửa, xóa, nhân bản, in A4.
  // ============================================================
  var TEN_BG = { nhap: 'Nháp', dagui: 'Đã gửi khách' };
  function taiBG() {
    api('dsBaoGia', {}).then(function (r) {
      if (!r || r.status !== 'ok') throw new Error((r && r.msg) || 'lỗi');
      S.bg.ds = r.data; if (S.trang === 'baogia') ve();
    }).catch(function (e) { S.bg.ds = []; toast('Không tải được báo giá: ' + e.message); });
  }
  function ymdCong(n) { var d = new Date(); d.setDate(d.getDate() + n); return ymd(d); }
  function tinhBG(b) {
    b.items.forEach(function (x) { x.tien = Math.round((Number(x.sl) || 0) * (Number(x.donGia) || 0)); });
    b.tamTinh = b.items.reduce(function (s, x) { return s + x.tien; }, 0);
    b.tong = Math.round(b.tamTinh * (1 - (Number(b.ck) || 0) / 100));
    return b;
  }
  function veBaoGia() {
    if (!co('baogia')) return '<div class="qt-trong">Tài khoản chưa có quyền soạn báo giá.</div>';
    if (S.bg.dang) return veSoanBG();
    if (!S.bg.ds) { taiBG(); }
    var ds = (S.bg.ds || []).filter(function (b) {
      if (S.bg.tt && b.tt !== S.bg.tt) return false;
      var q = boDau(S.bg.q).trim(); return !q || boDau([b.ma, b.khach, b.sdt, b.nguoiTao].concat(b.items.map(function (x) { return x.ma; })).join(' ')).indexOf(q) >= 0;
    });
    var dem = { nhap: 0, dagui: 0 }; (S.bg.ds || []).forEach(function (b) { dem[b.tt]++; });
    return '<div class="qt-h1">Báo giá <small>' + (S.bg.ds ? S.bg.ds.length + ' báo giá' : '') + '</small><button type="button" class="btn btn-chinh btn-nho qt-lm" data-qt-act="bg-moi">＋ Tạo báo giá</button></div>' +
      '<div class="qt-loc"><button type="button" class="chip' + (S.bg.tt ? '' : ' on') + '" data-bg-loc="">Tất cả</button>' +
      ['nhap', 'dagui'].map(function (t) { return '<button type="button" class="chip' + (S.bg.tt === t ? ' on' : '') + '" data-bg-loc="' + t + '">' + TEN_BG[t] + ' <small>' + dem[t] + '</small></button>'; }).join('') +
      '<input id="qt-bg-q" type="search" placeholder="Tìm mã báo giá, khách, SĐT, mã hàng…" value="' + esc(S.bg.q) + '"></div>' +
      '<div class="qt-khung" id="qt-bg-ds">' + (!S.bg.ds ? '<div class="qt-trong">Đang tải…</div>' : !ds.length ? '<div class="qt-trong">Chưa có báo giá – bấm "＋ Tạo báo giá".</div>' :
        '<table class="qt-bang"><thead><tr><th>Mã báo giá</th><th>Ngày</th><th>Khách hàng</th><th class="an-dt">Mặt hàng</th><th class="so">Tổng tiền</th><th>Trạng thái</th><th class="an-dt">Người tạo</th></tr></thead><tbody>' +
        ds.map(function (b) {
          return '<tr class="dong" data-bg="' + esc(b.ma) + '"><td class="ma">' + esc(b.ma) + '</td><td>' + gio(b.capNhat || b.ngay) + '</td><td><b>' + esc(b.khach) + '</b>' + (b.sdt ? '<br><small>' + esc(b.sdt) + '</small>' : '') + '</td>' +
            '<td class="an-dt">' + b.items.length + ' mã</td><td class="so">' + tien(b.tong) + (b.ck ? '<br><small>CK ' + b.ck + '%</small>' : '') + '</td>' +
            '<td><span class="tt ' + (b.tt === 'dagui' ? 'tt-dagiao' : 'tt-moi') + '">' + TEN_BG[b.tt] + '</span></td><td class="an-dt"><small>' + esc(b.nguoiTao) + '</small></td></tr>';
        }).join('') + '</tbody></table>') + '</div>';
  }
  function moBaoGia(ma) {
    var b = ma ? (S.bg.ds || []).filter(function (x) { return x.ma === ma; })[0] : null;
    S.bg.dang = b ? JSON.parse(JSON.stringify(b)) : { ma: '', khach: '', sdt: '', diaChi: '', loaiGia: 'dl', ck: 0, hieuLuc: ymdCong(7), ghiChu: '', tt: 'nhap', items: [] };
    S.bg.doi = false; S.bg.tim = '';
    if (!S.gia.ds) taiGia();
    ve(); window.scrollTo(0, 0);
  }
  function giaTheoLoai(p, loai) { return loai === 'ny' ? (p.ny || 0) : (p.dl > 0 ? p.dl : (p.ny || 0)); }
  // Gạch / ngói tính giá theo m²: quy cách đóng gói "4 viên/thùng · 1,44 m²/thùng" -> cho báo giá theo m², thùng hoặc viên.
  function qcBG(ma) {
    var p = spGia(ma); if (!p) return null;
    var dg = String(p.dg || '').toLowerCase(), m = dg.match(/([\d.,]+)\s*m(?:²|2)\s*\/\s*th/), v = dg.match(/(\d+)\s*vi(?:ê|e)n\s*\/\s*th/);
    var m2 = m ? parseFloat(m[1].replace(',', '.')) || 0 : 0;
    return { p: p, laM2: /^m\s*(2|²)$/i.test(String(p.dvt || '').trim()) && m2 > 0, m2: m2, vt: v ? Number(v[1]) : 0, kg: p.kg || 0 };
  }
  function laDvM2(dv) { return /^m\s*(2|²)$/i.test(String(dv || '').trim()); }
  function dvBG(q) { return q && q.laM2 ? ['m²', 'thùng'].concat(q.vt ? ['viên'] : []) : null; }
  function heSoBG(q, dv) { return dv === 'thùng' ? q.m2 : dv === 'viên' ? q.m2 / q.vt : 1; } // số m² của 1 đơn vị
  function quyThung(x) { // ghi chú quy đổi dưới tên hàng
    var q = qcBG(x.ma), sl = Number(x.sl) || 0;
    if (!q || !q.laM2 || !sl) return '';
    var dv = laDvM2(x.dvt) ? 'm²' : x.dvt, m2 = sl * heSoBG(q, dv), th = m2 / q.m2, kq = [];
    if (dv !== 'thùng') kq.push(so(Math.ceil(th * 100) / 100) + ' thùng');
    if (dv !== 'm²') kq.push(so(Math.round(m2 * 100) / 100) + ' m²');
    if (dv === 'thùng' && q.vt) kq.push(so(Math.round(th * q.vt)) + ' viên');
    return '≈ ' + kq.join(' · ') + ' (' + String(q.m2).replace('.', ',') + ' m²' + (q.vt ? ', ' + q.vt + ' viên' : '') + ' / thùng)';
  }
  function kgBG(x) {
    var q = qcBG(x.ma), sl = Number(x.sl) || 0; if (!q || !(q.kg > 0) || !sl) return 0;
    return q.laM2 ? sl * heSoBG(q, laDvM2(x.dvt) ? 'm²' : x.dvt) / q.m2 * q.kg : sl * q.kg;
  }
  function kgChu(n) { return '≈ ' + so(n < 10 ? Math.round(n * 10) / 10 : Math.round(n)) + ' kg'; }
  function tongKgBG(b) { return b.items.reduce(function (s, x) { return s + kgBG(x); }, 0); }
  function giaVienLoai(p, loai) { return loai === 'ny' ? (p.nyV || 0) : (p.dlV > 0 ? p.dlV : (p.nyV || 0)); }
  // Đổi ĐVT 1 dòng: giữ nguyên lượng hàng, đổi số lượng + đơn giá theo quy cách.
  function doiDvBG(i, dvMoi) {
    var x = S.bg.dang.items[i], q = qcBG(x && x.ma); if (!x || !q || !q.laM2) return;
    var dvCu = laDvM2(x.dvt) ? 'm²' : x.dvt; if (dvCu === dvMoi) return;
    var fCu = heSoBG(q, dvCu), fMoi = heSoBG(q, dvMoi), m2 = (Number(x.sl) || 0) * fCu;
    if (x._m2 > 0 && Math.abs(x._m2 - m2) < fCu) m2 = x._m2; // số lượng chưa sửa tay -> dùng số m² gốc
    x._m2 = m2;
    x.sl = dvMoi === 'viên' ? Math.round(m2 / fMoi) : Math.round(m2 / fMoi * 100) / 100;
    var cat = giaTheoLoai(q.p, S.bg.dang.loaiGia), goc = (Number(x.donGia) || 0) / fCu; // giá 1 m² đang dùng
    var theoBang = cat > 0 && Math.abs(goc - cat) / cat < 0.003;                        // chưa sửa tay -> lấy giá bảng giá
    if (theoBang) goc = cat;
    x.donGia = dvMoi === 'viên' ? (theoBang && giaVienLoai(q.p, S.bg.dang.loaiGia) > 0 ? giaVienLoai(q.p, S.bg.dang.loaiGia) : Math.round(goc * fMoi / 100) * 100) : Math.round(goc * fMoi);
    x.dvt = dvMoi; S.bg.doi = true; ve();
  }
  function dsTimBG() {
    var q = boDau(S.bg.tim || '').trim().split(/\s+/).filter(String);
    if (!q.length) return '';
    var ds = (S.gia.ds || []).filter(function (p) { var s = boDau([p.ma, p.ten, p.tenGoc, p.hang, p.kc].join(' ')); return q.every(function (w) { return s.indexOf(w) >= 0; }); }).slice(0, 8);
    return ds.length ? ds.map(function (p) { return '<button type="button" class="bg-goi-y" data-bg-them="' + esc(p.ma) + '"><span><b>' + esc(p.ten) + '</b><small>' + esc(p.ma) + ' · ' + esc(p.dvt) + '</small></span><b>' + (giaTheoLoai(p, S.bg.dang.loaiGia) ? tien(giaTheoLoai(p, S.bg.dang.loaiGia)) : 'chưa có giá') + '</b></button>'; }).join('') : '<div class="bg-goi-y mo">Không thấy mã phù hợp</div>';
  }
  function themDongBG(ma) {
    var p = (S.gia.ds || []).filter(function (x) { return x.ma === ma; })[0]; if (!p) return;
    var co0 = S.bg.dang.items.filter(function (x) { return x.ma === ma; })[0];
    if (co0) { co0.sl = (Number(co0.sl) || 0) + 1; toast('Đã có ' + ma + ' – tăng số lượng'); }
    else S.bg.dang.items.push({ ma: p.ma, ten: p.tenGoc || p.ten, dvt: p.dvt || '', sl: 1, donGia: giaTheoLoai(p, S.bg.dang.loaiGia) });
    S.bg.tim = ''; S.bg.doi = true; ve();
    var o = $('qt-bg-tim'); if (o) o.focus();
  }
  function doiLoaiGia(loai) {
    var b = S.bg.dang; if (b.loaiGia === loai) return;
    b.loaiGia = loai;
    if (b.items.length && confirm('Đổi đơn giá của ' + b.items.length + ' dòng sang ' + (loai === 'ny' ? 'giá niêm yết' : 'giá đại lý') + '? (Bấm Hủy để giữ giá đang nhập)'))
      b.items.forEach(function (x) { var p = (S.gia.ds || []).filter(function (y) { return y.ma === x.ma; })[0]; if (p) x.donGia = giaTheoLoai(p, loai); });
    S.bg.doi = true; ve();
  }
  function veSoanBG() {
    var b = tinhBG(S.bg.dang);
    return '<div class="qt-h1"><button type="button" class="btn btn-vien btn-nho" data-qt-act="bg-ve">← Danh sách</button> ' + (b.ma ? 'Báo giá ' + esc(b.ma) : 'Báo giá mới') +
      '<small>' + TEN_BG[b.tt] + (b.nguoiTao ? ' · ' + esc(b.nguoiTao) : '') + (S.bg.doi ? ' · <b class="qt-thieu">chưa lưu</b>' : '') + '</small>' +
      '<span class="bg-nut qt-lm">' + (b.ma ? '<button type="button" class="btn btn-vien btn-nho" data-qt-act="bg-xoa">🗑 Xóa</button><button type="button" class="btn btn-vien btn-nho" data-qt-act="bg-nhan-ban">⧉ Nhân bản</button>' : '') +
      '<button type="button" class="btn btn-vien btn-nho" data-qt-act="bg-in"' + (b.items.length ? '' : ' disabled') + '>🖨 In / PDF</button><button type="button" class="btn btn-chinh btn-nho" data-qt-act="bg-luu">💾 Lưu' + (b.ma ? '' : ' nháp') + '</button></span></div>' +
      '<div class="bg-luoi"><div class="qt-khung bg-khach"><h2>Khách hàng</h2><div class="qt-o-luoi" style="padding:12px 14px">' +
      '<label class="rong">Tên khách / công trình *<input data-bg-f="khach" value="' + esc(b.khach) + '" placeholder="vd Anh Tâm – nhà phố Bình Khánh"></label>' +
      '<label>Số điện thoại<input data-bg-f="sdt" inputmode="tel" value="' + esc(b.sdt) + '"></label><label>Hiệu lực đến<input type="date" data-bg-f="hieuLuc" value="' + esc(b.hieuLuc) + '"></label>' +
      '<label class="rong">Địa chỉ<input data-bg-f="diaChi" value="' + esc(b.diaChi) + '"></label></div>' +
      '<div class="bg-dong-tt"><span>Trạng thái</span>' + ['nhap', 'dagui'].map(function (t) { return '<button type="button" class="chip' + (b.tt === t ? ' on' : '') + '" data-bg-tt="' + t + '">' + TEN_BG[t] + '</button>'; }).join('') + '</div></div>' +
      '<div class="qt-khung bg-hang"><h2>Mặt hàng <small>' + b.items.length + ' dòng</small><span class="bg-loai">' + [['dl', 'Giá đại lý'], ['ny', 'Giá niêm yết']].map(function (g) { return '<button type="button" class="chip' + (b.loaiGia === g[0] ? ' on' : '') + '" data-bg-gia="' + g[0] + '">' + g[1] + '</button>'; }).join('') + '</span></h2>' +
      '<div class="bg-tim"><input id="qt-bg-tim" type="search" placeholder="🔍 Gõ mã / tên / kích cỡ để thêm sản phẩm…" value="' + esc(S.bg.tim || '') + '" autocomplete="off"><div id="qt-bg-goi-y">' + dsTimBG() + '</div></div>' +
      (b.items.length ? '<table class="qt-bang bg-bang"><thead><tr><th>#</th><th>Mã / tên</th><th>ĐVT</th><th class="so">Số lượng</th><th class="so">Đơn giá</th><th class="so">Thành tiền</th><th></th></tr></thead><tbody>' +
        b.items.map(function (x, i) {
          return '<tr><td>' + (i + 1) + '</td><td><b>' + esc(x.ma) + '</b><br><small>' + esc(x.ten) + '</small><small class="bg-qd" id="bg-qd-' + i + '">' + quyThung(x) + (kgBG(x) ? ' · ' + kgChu(kgBG(x)) : '') + '</small></td><td>' + (function () {
            var ds = dvBG(qcBG(x.ma)), cu = laDvM2(x.dvt) ? 'm²' : x.dvt;
            return ds ? '<select class="bg-dvt" data-bg-dvt="' + i + '" title="Báo giá theo m², thùng hoặc viên">' + ds.map(function (d) { return '<option' + (d === cu ? ' selected' : '') + '>' + d + '</option>'; }).join('') + '</select>' : esc(x.dvt);
          })() + '</td>' +
            '<td class="so"><input class="qt-so-o bg-sl" inputmode="decimal" data-bg-dong="' + i + '|sl" value="' + esc(x.sl) + '"></td>' +
            '<td class="so"><input class="qt-so-o" inputmode="numeric" data-bg-dong="' + i + '|donGia" value="' + (x.donGia ? so(x.donGia) : '') + '" placeholder="0"></td>' +
            '<td class="so" id="bg-tt-' + i + '">' + tien(x.tien) + '</td><td><button type="button" class="sh-x bg-x" data-bg-xoa-dong="' + i + '" title="Bỏ dòng">✕</button></td></tr>';
        }).join('') + '</tbody></table>' : '<div class="qt-trong">Chưa có mặt hàng – gõ vào ô tìm phía trên.</div>') +
      '<div class="bg-tong">' + '<div id="bg-kg-dong"' + (tongKgBG(b) ? '' : ' hidden') + '><span>Trọng lượng ước tính</span><b id="bg-kg">' + kgChu(tongKgBG(b)) + '</b></div>' + '<div><span>Tạm tính</span><b id="bg-tam">' + tien(b.tamTinh) + '</b></div><div><span>Chiết khấu (%)</span><input class="qt-so-o" inputmode="decimal" data-bg-f="ck" value="' + (b.ck || '') + '" placeholder="0" style="width:80px"></div>' +
      '<div class="bg-tong-lon"><span>Tổng cộng (đã gồm VAT)</span><b id="bg-tong">' + tien(b.tong) + '</b></div></div>' +
      '<label class="bg-gc">Ghi chú trên báo giá<textarea class="qt-nb" data-bg-f="ghiChu" placeholder="vd Giá đã gồm VAT, giao trong 3 ngày, miễn phí vận chuyển nội ô…">' + esc(b.ghiChu) + '</textarea></label></div></div>';
  }
  function capNhatTongBG() {
    var b = tinhBG(S.bg.dang);
    b.items.forEach(function (x, i) { var e = $('bg-tt-' + i); if (e) e.textContent = tien(x.tien); var q = $('bg-qd-' + i); if (q) q.textContent = quyThung(x) + (kgBG(x) ? ' · ' + kgChu(kgBG(x)) : ''); });
    var kgT = tongKgBG(b), kd = $('bg-kg-dong'); if (kd) { kd.hidden = !kgT; $('bg-kg').textContent = kgChu(kgT); }
    var t = $('bg-tam'); if (t) t.textContent = tien(b.tamTinh); var g = $('bg-tong'); if (g) g.textContent = tien(b.tong);
  }
  function luuBG(nut) {
    var b = tinhBG(S.bg.dang);
    if (!b.khach.trim()) { toast('Nhập tên khách hàng'); var k = document.querySelector('[data-bg-f=khach]'); if (k) k.focus(); return; }
    if (!b.items.length) { toast('Thêm ít nhất 1 mặt hàng'); return; }
    nut.disabled = true;
    api('luuBaoGia', { ma: b.ma, khach: b.khach, sdt: b.sdt, diaChi: b.diaChi, loaiGia: b.loaiGia, ck: b.ck, hieuLuc: b.hieuLuc, ghiChu: b.ghiChu, tt: b.tt, items: b.items }, true).then(function (r) {
      nut.disabled = false;
      if (!r || r.status !== 'ok') throw new Error((r && r.msg) || 'lỗi');
      b.ma = r.ma; S.bg.doi = false; toast(r.msg);
      api('dsBaoGia', {}).then(function (r2) { if (r2 && r2.status === 'ok') { S.bg.ds = r2.data; var m = S.bg.ds.filter(function (x) { return x.ma === b.ma; })[0]; if (m && S.bg.dang && S.bg.dang.ma === b.ma) S.bg.dang = JSON.parse(JSON.stringify(m)); ve(); } });
      ve(); S.nk.ds = null;
    }).catch(function (e) { nut.disabled = false; toast('Không lưu được: ' + e.message); });
  }
  function xoaBG(nut) {
    var b = S.bg.dang; if (!b.ma || !confirm('Xóa báo giá ' + b.ma + ' (' + b.khach + ')? Không khôi phục được.')) return;
    nut.disabled = true;
    api('xoaBaoGia', { ma: b.ma }, true).then(function (r) {
      if (!r || r.status !== 'ok') throw new Error((r && r.msg) || 'lỗi');
      toast(r.msg); S.bg.dang = null; S.bg.doi = false; S.bg.ds = (S.bg.ds || []).filter(function (x) { return x.ma !== b.ma; }); S.nk.ds = null; ve();
    }).catch(function (e) { nut.disabled = false; toast('Không xóa được: ' + e.message); });
  }
  // Số tiền bằng chữ (tiếng Việt)
  function docSo(n) {
    n = Math.round(Number(n) || 0); if (!n) return 'Không đồng';
    var cs = ['không', 'một', 'hai', 'ba', 'bốn', 'năm', 'sáu', 'bảy', 'tám', 'chín'];
    function ba(x, day) {
      var tr = Math.floor(x / 100), ch = Math.floor(x % 100 / 10), dv = x % 10, s = [];
      if (day || tr) s.push(cs[tr] + ' trăm');
      if (ch > 1) s.push(cs[ch] + ' mươi'); else if (ch === 1) s.push('mười'); else if ((day || tr) && dv) s.push('lẻ');
      if (dv) s.push(dv === 1 && ch > 1 ? 'mốt' : dv === 5 && ch > 0 ? 'lăm' : dv === 4 && ch > 1 ? 'tư' : cs[dv]);
      return s.join(' ');
    }
    var dvi = ['', ' nghìn', ' triệu', ' tỷ'], nhom = [], i = 0;
    while (n > 0) { nhom.push(n % 1000); n = Math.floor(n / 1000); }
    var kq = [];
    for (i = nhom.length - 1; i >= 0; i--) { if (!nhom[i]) { if (i === 3) kq.push('tỷ'); continue; } kq.push(ba(nhom[i], i < nhom.length - 1) + dvi[i % 4] + (i >= 4 ? ' tỷ' : '')); }
    var s = kq.join(' ').replace(/\s+/g, ' ').trim(); return s.charAt(0).toUpperCase() + s.slice(1) + ' đồng';
  }
  function inBG() {
    var b = tinhBG(S.bg.dang), d = new Date(), hl = b.hieuLuc ? b.hieuLuc.split('-').reverse().join('/') : '';
    var html = '<div class="bg-in"><div class="bg-in-dau"><img src="' + esc(CFG.LOGO_DAY_DU || CFG.LOGO) + '" alt=""><div><b>' + esc(CFG.TEN_DAY_DU || '') + '</b><br>' + esc(CFG.DIA_CHI || '') +
      '<br>ĐT: ' + esc(CFG.LIEN_HE_SDT || '') + (CFG.EMAIL ? ' · Email: ' + esc(CFG.EMAIL) : '') + '</div></div>' +
      '<h1>BẢNG BÁO GIÁ</h1><div class="bg-in-ma">Số: ' + esc(b.ma || '(nháp chưa lưu)') + ' · Ngày ' + ('0' + d.getDate()).slice(-2) + '/' + ('0' + (d.getMonth() + 1)).slice(-2) + '/' + d.getFullYear() + (hl ? ' · Hiệu lực đến ' + hl : '') + '</div>' +
      '<table class="bg-in-kh"><tr><td>Kính gửi:</td><td><b>' + esc(b.khach) + '</b></td></tr>' + (b.sdt ? '<tr><td>Điện thoại:</td><td>' + esc(b.sdt) + '</td></tr>' : '') + (b.diaChi ? '<tr><td>Địa chỉ:</td><td>' + esc(b.diaChi) + '</td></tr>' : '') + '</table>' +
      '<p>' + esc(CFG.TEN_DAY_DU || '') + ' trân trọng gửi Quý khách bảng báo giá như sau:</p>' +
      '<table class="bg-in-bang"><thead><tr><th>STT</th><th>Mã hàng</th><th>Tên hàng</th><th>ĐVT</th><th>Số lượng</th><th>Đơn giá</th><th>Thành tiền</th></tr></thead><tbody>' +
      b.items.map(function (x, i) { return '<tr><td class="g">' + (i + 1) + '</td><td>' + esc(x.ma) + '</td><td>' + esc(x.ten) + (quyThung(x) ? '<br><small>' + esc(quyThung(x)) + '</small>' : '') + '</td><td class="g">' + esc(x.dvt) + '</td><td class="s">' + so(x.sl) + '</td><td class="s">' + so(x.donGia) + '</td><td class="s">' + so(x.tien) + '</td></tr>'; }).join('') +
      '</tbody><tfoot><tr><td colspan="6" class="s">Tạm tính</td><td class="s">' + so(b.tamTinh) + '</td></tr>' +
      (b.ck ? '<tr><td colspan="6" class="s">Chiết khấu ' + b.ck + '%</td><td class="s">-' + so(b.tamTinh - b.tong) + '</td></tr>' : '') +
      '<tr class="lon"><td colspan="6" class="s">TỔNG CỘNG (đã gồm VAT)</td><td class="s">' + so(b.tong) + '</td></tr></tfoot></table>' +
      '<p class="bg-in-chu"><i>Bằng chữ: ' + docSo(b.tong) + '.</i></p>' + (tongKgBG(b) ? '<p class="bg-in-chu">Trọng lượng hàng ước tính: ' + kgChu(tongKgBG(b)) + '</p>' : '') + (b.ghiChu ? '<div class="bg-in-gc"><b>Ghi chú:</b><br>' + esc(b.ghiChu).replace(/\n/g, '<br>') + '</div>' : '') +
      '<div class="bg-in-ky"><div><b>KHÁCH HÀNG</b><br><i>(Ký, ghi rõ họ tên)</i></div><div><b>NGƯỜI LẬP BÁO GIÁ</b><br><i>(Ký, ghi rõ họ tên)</i><br><br><br><br>' + esc((S.sess && S.sess.name) || '') + '</div></div></div>';
    inVung(html);
  }
  function inVung(html) { // in 1 trang A4 riêng (báo giá, phiếu xuất)
    var vung = $('vung-in'); vung.innerHTML = html; vung.hidden = false;
    $('kieu-in').textContent = '@page{size:A4;margin:12mm}';
    document.body.classList.add('dang-in');
    var xong = function () { document.body.classList.remove('dang-in'); vung.hidden = true; vung.innerHTML = ''; window.removeEventListener('afterprint', xong); };
    window.addEventListener('afterprint', xong);
    var im = vung.querySelector('img'), mo = function () { setTimeout(function () { window.print(); }, 150); };
    if (!im || im.complete) mo(); else im.onload = im.onerror = mo;
  }

  // ============================================================
  // TỒN KHO (quyền "nhapton"): mở Sheet Tồn kho để dán / nhập, bấm cho app đọc lại ngay.
  // ============================================================
  function taiTonTT() {
    api('thongTinTon', {}).then(function (r) {
      if (!r || r.status !== 'ok') throw new Error((r && r.msg) || 'lỗi');
      S.tonTT = r; if (S.trang === 'ton') ve();
    }).catch(function (e) { toast('Không tải được: ' + e.message); });
  }
  // Sổ tồn kho Excel: 6 trang tính (Tổng hợp, Theo nhóm, Theo kho & lô, Cần nhập thêm, Hàng đang giữ, Cần kiểm tra).
  function khungSoTon() {
    return '<div class="qt-khung qt-so-ton"><div><b>📗 Sổ tồn kho (Excel)</b><span>6 trang tính: Tổng hợp · Theo nhóm hàng · Theo kho & lô · Cần nhập thêm · Hàng đang giữ cho đơn · Dữ liệu cần kiểm tra. ' +
      'Có màu tình trạng, bộ lọc, dòng tổng tự tính theo lọc, in vừa khổ A4 ngang.</span></div>' +
      '<label class="qt-chk">Sắp hết khi còn ≤ <input id="qt-nguong" type="number" min="0" value="' + (S.nguong || 5) + '" style="width:64px"></label>' +
      '<button type="button" class="btn btn-xanh" data-qt-act="tai-so-ton">⬇ Tải sổ tồn kho (.xlsx)</button></div>';
  }
  function taiSoTon(nut) {
    nut.disabled = true; var cu = nut.textContent; nut.textContent = 'Đang tạo file…';
    S.nguong = Math.max(0, Number($('qt-nguong').value) || 0);
    Promise.all([api('getTonKho', {}), S.gia.ds ? Promise.resolve({ status: 'ok', data: S.gia.ds }) : api('getAll', {})]).then(function (kq) {
      if (!kq[0] || kq[0].status !== 'ok') throw new Error((kq[0] && kq[0].msg) || 'không tải được tồn kho');
      if (!kq[1] || kq[1].status !== 'ok') throw new Error((kq[1] && kq[1].msg) || 'không tải được bảng giá');
      S.gia.ds = kq[1].data;
      var sach = window.taoSoTonKho({ ton: kq[0].data, gia: kq[1].data, don: S.don, tonLuc: kq[0].luc, cty: CFG.TEN_DAY_DU || CFG.TEN_APP, nguong: S.nguong });
      var n = new Date(), ten = 'So-ton-kho-Hien-Nga-' + n.getFullYear() + ('0' + (n.getMonth() + 1)).slice(-2) + ('0' + n.getDate()).slice(-2) + '-' + ('0' + n.getHours()).slice(-2) + ('0' + n.getMinutes()).slice(-2) + '.xlsx';
      window.XLSX_HN.taiVe(ten, sach);
      var t = sach.tomTat;
      toast('Đã tải ' + ten + ' – ' + t.soMa + ' mã, ' + t.sapHet + ' sắp hết, ' + t.het + ' hết hàng');
    }).catch(function (e) { toast('Không tạo được file: ' + e.message); }).then(function () { nut.disabled = false; nut.textContent = cu; });
  }
  function veTon() {
    if (!co('nhapton')) return '<div class="qt-h1">Tồn kho</div>' + khungSoTon() + veTuoiTon();
    var t = S.tonTT;
    return '<div class="qt-h1">Tồn kho <small>số lượng theo Sheet Tồn kho · ngày nhập theo phiếu nhập</small></div>' + vePhieuNhapDs() + veLechKho() + khungSoTon() + veTuoiTon() +
      '<details class="qt-khung qt-ton-hd"' + (S.tonHdMo ? ' open' : '') + '><summary><b>Số lượng tồn: cập nhật từ phần mềm kho (Google Sheet)</b></summary>' +
      (!t ? '<div class="qt-trong">Đang tải…</div>' : '<ol>' +
        '<li>Bấm <b>Mở Sheet Tồn kho</b> (đăng nhập đúng Gmail đã được quản trị ghi trong "Nhân viên & quyền").</li>' +
        '<li>Xuất file tồn từ phần mềm kho → dán đè vào tab <b>' + esc(t.tab || 'Tồn kho') + '</b> (giữ dòng tiêu đề: Mã vật tư, Tên vật tư, ĐVT, Tồn, Kho…). Hoặc gõ / sửa số trực tiếp.</li>' +
        '<li>Bấm <b>App đọc lại tồn ngay</b> – đại lý thấy số mới ở lần mở tới (không bấm thì app tự đọc sau tối đa 10 phút).</li></ol>' +
        '<div class="qt-hd" style="padding:0 16px 16px">' + (t.link ? '<a class="btn btn-chinh" href="' + esc(t.link) + '" target="_blank" rel="noopener">📄 Mở Sheet Tồn kho</a>' : '') +
        '<button type="button" class="btn btn-vien" data-qt-act="lam-moi-ton">↻ App đọc lại tồn ngay</button></div>' +
        (t.luc ? '<p class="mo" style="padding:0 16px 14px">' + esc(t.luc) + '</p>' : '') + (t.loi ? '<p class="qt-thieu" style="padding:0 16px 14px">' + esc(t.loi) + '</p>' : '') +
        '<p class="mo" style="padding:0 16px 14px">Số "Được bán" trên app = Tồn trong Sheet − hàng đang giữ cho đơn (chờ duyệt, chừa, đã xác nhận, đang giao).</p>') + '</details>';
  }

  // ---------- Sửa tồn / kiểm kho (lệch kho) ----------
  // Lưu phần CHÊNH LỆCH (thực tế − phần mềm) ở Sheet chính, app cộng vào số phần mềm mỗi lần đọc tồn;
  // kế toán chỉnh xong trong phần mềm kho thì bấm "Đã chỉnh trên phần mềm" để kết thúc.
  var LY_DO_DC = ['Hàng vỡ / hỏng', 'Đã giao, chưa trừ phần mềm', 'Nhập về, chưa lên phần mềm', 'Đếm sai / nhập sai số', 'Hàng mẫu / trưng bày', 'Khác'];
  S.dc = { dang: null, ls: [], xemLs: false, loi: '', dangTai: 0, f: null };
  function taiDC() {
    if (S.dc.dangTai) return; S.dc.dangTai = 1;
    api('dsDieuChinh', {}).then(function (r) {
      S.dc.dangTai = 0; if (!r || r.status !== 'ok') throw new Error((r && r.msg) || 'lỗi');
      S.dc.dang = r.dang || []; S.dc.ls = r.lichSu || []; S.dc.loi = ''; if (S.trang === 'ton') ve();
    }).catch(function (e) { S.dc.dangTai = 0; S.dc.loi = e.message; if (S.trang === 'ton') ve(); });
  }
  function soDv(n, dv) { return (n > 0 ? '+' : '') + so(n) + (dv ? ' ' + dv : ''); }
  function veLechKho() {
    if (!S.dc.dang && !S.dc.loi) taiDC();
    var ds = S.dc.dang || [];
    var bang = function (rows, dang) {
      return '<table class="qt-bang qt-dc-bang"><thead><tr><th>Mã / tên hàng</th><th class="so">Phần mềm</th><th class="so">Thực tế</th><th class="so">Lệch</th><th>Lý do</th><th class="an-dt">Người sửa</th>' + (dang ? '<th></th>' : '<th>Kết thúc</th>') + '</tr></thead><tbody>' +
        rows.map(function (x) {
          return '<tr><td><b class="ma">' + esc(x.ma) + '</b><br><small>' + esc(x.ten) + '</small></td>' +
            '<td class="so">' + so(x.pm) + '<br><small class="mo">lúc sửa' + (dang && x.pmNay != null && x.pmNay !== x.pm ? ' · nay ' + so(x.pmNay) : '') + '</small></td>' +
            '<td class="so"><b>' + so(x.thuc) + '</b> <small>' + esc(x.dv) + '</small></td>' +
            '<td class="so"><b class="' + (x.lech < 0 ? 'qt-thieu' : 'qt-du') + '">' + soDv(x.lech, '') + '</b></td>' +
            '<td>' + esc(x.lyDo) + (x.ghiChu ? '<br><small class="mo">' + esc(x.ghiChu) + '</small>' : '') + '</td>' +
            '<td class="an-dt"><small>' + esc(x.nguoi) + '<br>' + gio(x.luc) + '</small></td>' +
            (dang ? '<td class="qt-dc-nut"><button type="button" class="btn btn-chinh btn-nho" data-dc-xong="' + esc(x.id) + '|pm" title="Kế toán đã sửa số trong phần mềm kho">✓ Đã chỉnh phần mềm</button><button type="button" class="btn btn-vien btn-nho" data-dc-xong="' + esc(x.id) + '|huy">Hủy</button></td>'
              : '<td><small>' + esc(x.tt === 'pm' ? 'Đã chỉnh phần mềm' : x.tt === 'huy' ? 'Đã hủy' : 'Thay bằng lần sửa mới') + '<br>' + esc(x.nguoiXL) + (x.lucXL ? ' · ' + gio(x.lucXL) : '') + '</small></td>') + '</tr>';
        }).join('') + '</tbody></table>';
    };
    return '<div class="qt-khung qt-pn"><div class="qt-pn-dau"><div><h2>⚖️ Sửa tồn / Kiểm kho' + (ds.length ? ' <span class="qt-dc-dem">' + ds.length + ' mã đang lệch</span>' : '') + '</h2>' +
      '<p class="mo">Đếm thấy khác phần mềm kho: nhập số thực tế + lý do. App bán theo số thực tế ngay; kế toán chỉnh xong trong phần mềm thì bấm <b>✓ Đã chỉnh phần mềm</b>. Không gõ vào Sheet Tồn kho (dán đè sẽ mất).</p></div>' +
      '<button type="button" class="btn btn-chinh" data-qt-act="dc-moi">＋ Sửa tồn 1 mã</button></div>' +
      (S.dc.loi ? '<p class="qt-thieu" style="padding:0 16px 14px">Không tải được: ' + esc(S.dc.loi) + '</p>' : !S.dc.dang ? '<div class="qt-trong">Đang tải…</div>' :
        (ds.length ? '<div class="qt-cuon">' + bang(ds, true) + '</div>' : '<div class="qt-trong">Không có mã nào đang lệch kho 👍</div>') +
        (S.dc.ls.length ? '<div style="padding:10px 16px"><button type="button" class="btn btn-vien btn-nho" data-qt-act="dc-ls">' + (S.dc.xemLs ? 'Ẩn lịch sử' : 'Lịch sử đã xử lý (' + S.dc.ls.length + ')') + '</button></div>' + (S.dc.xemLs ? '<div class="qt-cuon">' + bang(S.dc.ls, false) + '</div>' : '') : '')) + '</div>';
  }
  function soPhanMem(ma) { var d = S.ton && S.ton[ma]; if (!d) return 0; return d.dc ? d.dc.pm : (d.tonGoc !== undefined ? d.tonGoc : d.tong); }
  function moSuaTon(ma) {
    if (!S.gia.ds) taiGia(); if (!S.ton) taiTon().then(function () { S.pn.hang = null; if (S.dc.f) veSuaTon(); });
    S.dc.f = { ma: ma || '', thuc: '', lyDo: '', ghiChu: '' };
    $('qt-ngan').innerHTML = '<div class="sh-head"><h3>⚖️ Sửa tồn theo số đếm thực tế</h3><button type="button" class="sh-x" data-qt-act="dong" aria-label="Đóng">✕</button></div><div class="sh-body" id="dc-than"></div>' +
      '<div class="sh-foot"><div class="qt-hd"><button type="button" class="btn btn-chinh" data-qt-act="dc-luu">Lưu sửa tồn</button></div></div>';
    $('qt-ngan').hidden = false; $('qt-nen').hidden = false; veSuaTon();
    setTimeout(function () { var o = $(ma ? 'dc-thuc' : 'dc-tim'); if (o) o.focus(); }, 50);
  }
  function veSuaTon() {
    var f = S.dc.f, el = $('dc-than'); if (!f || !el) return;
    var h = f.ma ? hangNhap().filter(function (x) { return x.ma === f.ma; })[0] : null, d = f.ma && S.ton ? S.ton[f.ma] : null;
    var pm = soPhanMem(f.ma), dv = (d && d.dvt) || (h && h.dv) || '', thuc = String(f.thuc).trim() === '' ? null : Number(String(f.thuc).replace(',', '.'));
    el.innerHTML = (!f.ma ? '<label class="qt-pn-gc" style="margin-top:0">Mã hàng<input id="dc-tim" type="search" autocomplete="off" placeholder="Gõ mã hoặc tên hàng…"></label><div id="dc-kq" class="qt-pn-kq"></div>' :
      '<div class="qt-dc-ma"><div><b>' + esc(f.ma) + '</b><br><small>' + esc(h ? h.ten : (d && d.ten) || '') + '</small></div><button type="button" class="btn btn-vien btn-nho" data-qt-act="dc-doi-ma">Đổi mã</button></div>' +
      '<div class="qt-dc-so"><div><small>Trên phần mềm kho</small><b>' + so(pm) + '</b><small>' + esc(dv) + '</small></div>' +
      '<div><small>Số đếm thực tế *</small><input id="dc-thuc" inputmode="decimal" value="' + esc(f.thuc) + '" placeholder="0"><small>' + esc(dv) + '</small></div>' +
      '<div><small>Lệch</small><b id="dc-lech" class="' + (thuc != null && thuc - pm < 0 ? 'qt-thieu' : 'qt-du') + '">' + (thuc != null && isFinite(thuc) ? soDv(Math.round((thuc - pm) * 1000) / 1000, '') : '–') + '</b><small>' + esc(dv) + '</small></div></div>' +
      (d && d.dc ? '<p class="tm-nhiet">Mã này đang có lần sửa trước (lệch ' + soDv(d.dc.lech, dv) + ', ' + esc(d.dc.lyDo) + '). Lưu lần mới sẽ <b>thay</b> lần cũ, không cộng dồn.</p>' : '') +
      '<div class="sec">Lý do lệch *</div><div class="qt-loc">' + LY_DO_DC.map(function (l) { return '<button type="button" class="chip' + (f.lyDo === l ? ' on' : '') + '" data-dc-lydo="' + esc(l) + '">' + esc(l) + '</button>'; }).join('') + '</div>' +
      '<label class="qt-pn-gc">Ghi chú<input id="dc-gc" value="' + esc(f.ghiChu) + '" placeholder="vd 5 thùng vỡ góc khi bốc xếp, đã báo NCC"></label>' +
      '<p class="mo" style="margin-top:10px">Số trên phần mềm lấy từ Sheet Tồn kho lần đọc gần nhất; máy chủ kiểm lại khi lưu.</p>');
  }
  function luuSuaTon(nut) {
    var f = S.dc.f; if (!f) return;
    if (!f.ma) { toast('Chọn mã hàng'); return; }
    if (String(f.thuc).trim() === '' || !(Number(String(f.thuc).replace(',', '.')) >= 0)) { toast('Nhập số đếm thực tế'); var o = $('dc-thuc'); if (o) o.focus(); return; }
    if (!f.lyDo) { toast('Chọn lý do lệch'); return; }
    nut.disabled = true;
    api('luuDieuChinh', { ma: f.ma, thuc: String(f.thuc).replace(',', '.'), lyDo: f.lyDo, ghiChu: f.ghiChu }, true).then(function (r) {
      if (!r || r.status !== 'ok') throw new Error((r && r.msg) || 'lỗi');
      toast(r.msg); S.dc.f = null; dongDon(); S.dc.dang = null; S.ton = null; ve();
    }).catch(function (e) { nut.disabled = false; toast('Chưa lưu được: ' + e.message); });
  }
  function xongDC(id, kieu, nut) {
    var x = (S.dc.dang || []).filter(function (y) { return y.id === id; })[0]; if (!x) return;
    if (!confirm(kieu === 'pm' ? 'Kế toán đã sửa ' + x.ma + ' trong phần mềm kho và đã dán lại tồn?\n\nApp sẽ thôi trừ/cộng ' + soDv(x.lech, x.dv) + ' và theo số phần mềm.' : 'Hủy lần sửa tồn ' + x.ma + ' (sửa nhầm)? App theo lại số phần mềm.')) return;
    nut.disabled = true;
    api('xongDieuChinh', { id: id, kieu: kieu }, true).then(function (r) {
      if (!r || r.status !== 'ok') throw new Error((r && r.msg) || 'lỗi');
      toast(r.msg); S.dc.dang = null; S.ton = null; ve();
    }).catch(function (e) { nut.disabled = false; toast('Không làm được: ' + e.message); });
  }

  // ---------- Phiếu nhập kho ----------
  S.pn = { ds: null, tay: {}, dang: null, doi: false, het: false, loi: '' };
  function taiPhieuNhap() {
    if (S.pn.dangTai) return; S.pn.dangTai = 1;
    api('dsPhieuNhap', {}).then(function (r) {
      S.pn.dangTai = 0; if (!r || r.status !== 'ok') throw new Error((r && r.msg) || 'lỗi');
      S.pn.ds = r.data || []; S.pn.tay = r.ngayTay || {}; S.pn.loi = ''; if (S.trang === 'ton') ve();
    }).catch(function (e) { S.pn.dangTai = 0; S.pn.loi = e.message; if (S.trang === 'ton') ve(); });
  }
  function ngayVN(iso) { return iso ? iso.split('-').reverse().join('/') : ''; }
  function homNay() { var d = new Date(); return d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2); }
  function vePhieuNhapDs() {
    if (!S.pn.ds && !S.pn.loi) taiPhieuNhap();
    var ds = S.pn.ds || [], hien = S.pn.het ? ds : ds.slice(0, 8);
    return '<div class="qt-khung qt-pn"><div class="qt-pn-dau"><div><h2>📥 Phiếu nhập kho</h2><p class="mo">Hàng mới về: lập phiếu ghi mã, số lượng, ngày nhập. App biết lô nào nhập ngày nào để tính tuổi tồn (nhập trước bán trước). Lưu ở Sheet chính – dán lại Sheet Tồn kho không mất.</p></div>' +
      '<button type="button" class="btn btn-chinh" data-qt-act="pn-moi">+ Lập phiếu nhập</button></div>' +
      (S.pn.loi ? '<p class="qt-thieu" style="padding:0 16px 14px">Không tải được phiếu nhập: ' + esc(S.pn.loi) + '</p>' :
        !S.pn.ds ? '<div class="qt-trong">Đang tải…</div>' :
        !ds.length ? '<div class="qt-trong">Chưa có phiếu nhập nào. Bấm <b>+ Lập phiếu nhập</b> khi có hàng về.</div>' :
        '<table class="qt-bang"><thead><tr><th>Phiếu</th><th>Ngày nhập</th><th class="an-dt">Kho / chứng từ</th><th>Mặt hàng</th><th class="an-dt">Người lập</th></tr></thead><tbody>' +
        hien.map(function (p) {
          return '<tr class="dong" data-pn="' + esc(p.ma) + '"><td class="ma">' + esc(p.ma) + '</td><td><b>' + ngayVN(p.ngay) + '</b></td><td class="an-dt">' + esc(p.kho || '—') + (p.ncc ? '<br><small class="mo">' + esc(p.ncc) + '</small>' : '') + '</td>' +
            '<td>' + p.items.length + ' mã<br><small class="mo">' + esc(p.items.slice(0, 2).map(function (x) { return x.ma + ' (' + so(x.sl) + ')'; }).join(', ') + (p.items.length > 2 ? '…' : '')) + '</small></td><td class="an-dt">' + esc(p.nguoi) + '</td></tr>';
        }).join('') + '</tbody></table>' +
        (ds.length > 8 ? '<div style="padding:10px 16px"><button type="button" class="btn btn-vien btn-nho" data-qt-act="pn-het">' + (S.pn.het ? 'Thu gọn' : 'Xem tất cả ' + ds.length + ' phiếu') + '</button></div>' : '')) + '</div>';
  }
  // Hàng có thể nhập: bảng giá + mã chỉ có trong tồn kho. Gạch tính m² -> nhập theo thùng (như tồn kho).
  function hangNhap() {
    if (S.pn.hang) return S.pn.hang;
    var kq = [], co1 = {};
    ((S.gia && S.gia.ds) || []).forEach(function (p) {
      var d = S.ton && S.ton[p.ma], m2 = /m\s*(2|²)/i.test(p.dvt || '') && /m(²|2)\s*\/\s*th/i.test(p.dg || '');
      co1[p.ma] = 1; kq.push({ ma: p.ma, ten: p.tenGoc || p.ten || '', dv: (d && d.dvt) || (m2 ? 'thùng' : p.dvt || ''), tim: (p.ma + ' ' + (p.tenGoc || p.ten || '') + ' ' + (p.hang || '')).toLowerCase() });
    });
    Object.keys(S.ton || {}).forEach(function (ma) { if (!co1[ma]) { var d = S.ton[ma]; kq.push({ ma: ma, ten: d.ten || '', dv: d.dvt || '', tim: (ma + ' ' + (d.ten || '')).toLowerCase() }); } });
    if (S.gia && S.gia.ds && S.ton) S.pn.hang = kq;
    return kq;
  }
  function khoGoiY() {
    var k = {}; Object.keys(S.ton || {}).forEach(function (m) { (S.ton[m].kho || []).forEach(function (x) { if (x.ten) k[x.ten] = 1; }); });
    (S.pn.ds || []).forEach(function (p) { if (p.kho) k[p.kho] = 1; });
    return Object.keys(k).sort();
  }
  function moPhieuNhap(ma) {
    if (!S.gia.ds) taiGia(); if (!S.ton) taiTon().then(function () { S.pn.hang = null; if (S.pn.dang) vePnDs(); });
    var p = ma ? (S.pn.ds || []).filter(function (x) { return x.ma === ma; })[0] : null;
    if (ma && !p) { toast('Không thấy phiếu ' + ma); return; }
    S.pn.dang = p ? { ma: p.ma, ngay: p.ngay, kho: p.kho, ncc: p.ncc, ghiChu: p.ghiChu, items: p.items.map(function (x) { return { ma: x.ma, ten: x.ten, sl: x.sl, dv: x.dv }; }) }
      : { ma: '', ngay: homNay(), kho: LS.get('pn_kho') || '', ncc: '', ghiChu: '', items: [] };
    S.pn.doi = false;
    var html = '<div class="sh-head"><h3>' + (p ? 'Phiếu nhập ' + esc(p.ma) : 'Lập phiếu nhập kho') + '</h3><button type="button" class="sh-x" data-qt-act="pn-dong" aria-label="Đóng">✕</button></div><div class="sh-body">' +
      '<div class="qt-pn-form"><label>Ngày nhập *<input type="date" id="pn-ngay" max="' + homNay() + '" value="' + esc(S.pn.dang.ngay) + '"></label>' +
      '<label>Kho<input id="pn-kho" list="pn-kho-ds" value="' + esc(S.pn.dang.kho) + '" placeholder="Vd: Kho chính"><datalist id="pn-kho-ds">' + khoGoiY().map(function (k) { return '<option value="' + esc(k) + '">'; }).join('') + '</datalist></label>' +
      '<label class="ca">Nhà cung cấp / số chứng từ<input id="pn-ncc" value="' + esc(S.pn.dang.ncc) + '" placeholder="Vd: Đồng Tâm – HĐ 0001234"></label></div>' +
      '<div class="sec">Mặt hàng nhập</div>' +
      '<div class="qt-pn-tim"><input id="pn-tim" type="search" autocomplete="off" placeholder="Gõ mã hoặc tên hàng để thêm…">' +
      ('BarcodeDetector' in window ? '<button type="button" class="btn btn-vien" data-qt-act="pn-quet" title="Quét mã QR trên tem giá">📷 Quét QR</button>' : '') + '</div>' +
      '<div id="pn-kq" class="qt-pn-kq"></div><div id="pn-ds"></div>' +
      '<label class="qt-pn-gc">Ghi chú<input id="pn-gc" value="' + esc(S.pn.dang.ghiChu) + '" placeholder="Không bắt buộc"></label>' +
      (p ? '<p class="mo" style="margin-top:10px">Lập bởi ' + esc(p.nguoi) + (p.luc ? ' · ' + gio(p.luc) : '') + '</p>' : '') +
      '</div><div class="sh-foot"><div class="qt-hd">' + (p ? '<button type="button" class="btn btn-vien" data-qt-act="pn-xoa">🗑 Xóa phiếu</button>' : '') +
      '<button type="button" class="btn btn-chinh" data-qt-act="pn-luu">' + (p ? 'Lưu thay đổi' : 'Lưu phiếu nhập') + '</button></div></div>';
    $('qt-ngan').innerHTML = html; $('qt-ngan').hidden = false; $('qt-nen').hidden = false;
    vePnDs(); if (!p) setTimeout(function () { var o = $('pn-tim'); if (o) o.focus(); }, 50);
  }
  function vePnDs() {
    var el = $('pn-ds'); if (!el || !S.pn.dang) return;
    var it = S.pn.dang.items;
    el.innerHTML = !it.length ? '<div class="qt-trong" style="padding:16px">Chưa có mặt hàng. Gõ mã / tên ở ô trên rồi chọn.</div>' :
      '<table class="qt-ct qt-pn-bang"><thead><tr><th>Mã / tên</th><th class="so">Số lượng</th><th></th></tr></thead><tbody>' +
      it.map(function (x, i) {
        var d = S.ton && S.ton[x.ma];
        return '<tr><td><b>' + esc(x.ma) + '</b><br><small>' + esc(x.ten) + (d ? ' · đang tồn ' + so(d.tonGoc !== undefined ? d.tonGoc : d.tong) + ' ' + esc(d.dvt || '') : '') + '</small></td>' +
          '<td class="so"><span class="qt-pn-sl"><input inputmode="decimal" data-pn-sl="' + i + '" value="' + esc(x.sl === '' ? '' : String(x.sl)) + '" placeholder="0"><small>' + esc(x.dv) + '</small></span></td>' +
          '<td><button type="button" class="qt-pn-bo" data-pn-bo="' + i + '" aria-label="Bỏ">✕</button></td></tr>';
      }).join('') + '</tbody><tfoot><tr><td colspan="3" class="mo">' + it.length + ' mã</td></tr></tfoot></table>';
  }
  function vePnKq(q) {
    var el = $('pn-kq'); if (!el) return;
    q = String(q || '').trim().toLowerCase();
    if (!q) { el.innerHTML = ''; return; }
    var tu = q.split(/\s+/), kq = hangNhap().filter(function (h) { return tu.every(function (t) { return h.tim.indexOf(t) >= 0; }); }).slice(0, 8);
    el.innerHTML = kq.length ? kq.map(function (h) { return '<button type="button" data-pn-them="' + esc(h.ma) + '"><b>' + esc(h.ma) + '</b> <span>' + esc(h.ten) + '</span><small>' + esc(h.dv) + '</small></button>'; }).join('')
      : '<div class="mo" style="padding:10px">' + (!S.gia.ds || !S.ton ? 'Đang tải danh sách hàng…' : 'Không thấy mã nào. Mã mới chưa có: thêm ở mục Sản phẩm trước.') + '</div>';
  }
  function themPn(ma) {
    var h = hangNhap().filter(function (x) { return x.ma === ma; })[0]; if (!h || !S.pn.dang) return;
    var cu = -1; S.pn.dang.items.forEach(function (x, i) { if (x.ma === ma) cu = i; });
    if (cu < 0) { S.pn.dang.items.push({ ma: h.ma, ten: h.ten, sl: '', dv: h.dv }); cu = S.pn.dang.items.length - 1; S.pn.doi = true; }
    var t = $('pn-tim'); if (t) t.value = ''; vePnKq('');
    vePnDs(); var o = document.querySelector('[data-pn-sl="' + cu + '"]'); if (o) { o.focus(); o.select(); }
  }
  function docPnForm() {
    var d = S.pn.dang; if (!d) return d;
    d.ngay = $('pn-ngay').value; d.kho = $('pn-kho').value.trim(); d.ncc = $('pn-ncc').value.trim(); d.ghiChu = $('pn-gc').value.trim();
    return d;
  }
  function luuPn(nut) {
    var d = docPnForm(), so0 = function (v) { return Number(String(v).replace(',', '.')) || 0; };
    if (!d.ngay) { toast('Chọn ngày nhập'); $('pn-ngay').focus(); return; }
    var it = d.items.filter(function (x) { return so0(x.sl) > 0; });
    if (!it.length) { toast('Thêm mặt hàng và nhập số lượng'); return; }
    if (it.length < d.items.length && !confirm((d.items.length - it.length) + ' mã chưa nhập số lượng sẽ bị bỏ. Lưu tiếp?')) return;
    nut.disabled = true; nut.textContent = 'Đang lưu…';
    api('luuPhieuNhap', { ma: d.ma, ngay: d.ngay, kho: d.kho, ncc: d.ncc, ghiChu: d.ghiChu, items: it.map(function (x) { return { ma: x.ma, sl: so0(x.sl) }; }) }, true).then(function (r) {
      if (!r || r.status !== 'ok') throw new Error((r && r.msg) || 'lỗi');
      if (d.kho) LS.set('pn_kho', d.kho);
      toast(r.msg); S.pn.doi = false; S.pn.dang = null; dongDon(); S.pn.ds = null; S.ton = null; S.pn.hang = null; ve();
    }).catch(function (e) { nut.disabled = false; nut.textContent = d.ma ? 'Lưu thay đổi' : 'Lưu phiếu nhập'; toast('Chưa lưu được: ' + e.message); });
  }
  function xoaPn() {
    var d = S.pn.dang; if (!d || !d.ma) return;
    if (!confirm('Xóa phiếu nhập ' + d.ma + '? Ngày nhập của các mã trong phiếu sẽ tính lại.')) return;
    api('xoaPhieuNhap', { ma: d.ma }, true).then(function (r) {
      if (!r || r.status !== 'ok') throw new Error((r && r.msg) || 'lỗi');
      toast(r.msg); S.pn.doi = false; S.pn.dang = null; dongDon(); S.pn.ds = null; S.ton = null; ve();
    }).catch(function (e) { toast('Không xóa được: ' + e.message); });
  }
  // Quét QR trên tem giá (Chrome Android / máy tính có camera). Tem chứa link ...#sp=MÃ
  function quetQR() {
    var nen = document.createElement('div'); nen.className = 'qt-quet';
    nen.innerHTML = '<video playsinline muted></video><p>Đưa mã QR trên tem giá vào khung</p><button type="button" class="btn btn-vien">Đóng</button>';
    document.body.appendChild(nen);
    var v = nen.querySelector('video'), dung = false, luong = null, bd;
    function tat() { dung = true; if (luong) luong.getTracks().forEach(function (t) { t.stop(); }); nen.remove(); }
    nen.querySelector('button').onclick = tat;
    try { bd = new window.BarcodeDetector({ formats: ['qr_code'] }); } catch (e) { tat(); toast('Máy này không quét được QR'); return; }
    navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } }).then(function (s) {
      luong = s; v.srcObject = s; v.play();
      (function lap() {
        if (dung) return;
        bd.detect(v).then(function (kq) {
          if (kq && kq.length) {
            var txt = kq[0].rawValue || '', m = txt.match(/[#&?]sp=([^&#]+)/), ma = m ? decodeURIComponent(m[1]) : txt.trim();
            if (hangNhap().some(function (h) { return h.ma === ma; })) { tat(); themPn(ma); toast('Đã thêm ' + ma); return; }
            toast('QR không phải mã hàng có trong danh sách');
          }
          setTimeout(lap, 300);
        }).catch(function () { setTimeout(lap, 500); });
      })();
    }).catch(function () { tat(); toast('Không mở được camera – cho phép quyền camera rồi thử lại'); });
  }

  // Bảng tuổi tồn: ngày nhập theo phiếu nhập / ghi tay (lưu ở Sheet chính, không mất khi dán lại Sheet Tồn kho).
  var MUC_TUOI = [['', 'Tất cả'], ['rlau', '> 1 năm'], ['lau', '181 – 365 ngày'], ['tb', '31 – 180 ngày'], ['moi', '≤ 30 ngày'], ['chua', 'Chưa có ngày nhập']];
  var NGUON_NHAP = { phieu: 'theo phiếu nhập', tay: 'ghi tay', sheet: 'theo Sheet' };
  function veTuoiTon() {
    if (!S.ton) { if (!S.tonDangTai) { S.tonDangTai = 1; taiTon().then(function () { S.tonDangTai = 0; if (S.trang === 'ton') ve(); }); } return '<div class="qt-khung" style="margin-top:14px"><div class="qt-trong">Đang tải tồn kho…</div></div>'; }
    var theoMa = {}; ((S.gia && S.gia.ds) || []).forEach(function (p) { theoMa[p.ma] = p; });
    var sua = co('nhapton');
    var ds = Object.keys(S.ton).map(function (ma) { var d = S.ton[ma], t = tuoiTon(d.nhap); return (d.tonGoc !== undefined ? d.tonGoc : d.tong) > 0 ? { ma: ma, d: d, t: t, muc: t ? t.muc : 'chua', p: theoMa[ma] } : null; }).filter(Boolean);
    var dau = '<div class="qt-khung" style="margin-top:14px"><h2 style="padding:14px 16px 0;margin:0">Tuổi tồn kho <small class="mo">– lô cũ nhất còn trong kho (nhập trước bán trước)</small></h2>';
    if (!ds.length) return dau + '<div class="qt-trong">Chưa có hàng tồn.</div></div>';
    var dem = {}; ds.forEach(function (x) { dem[x.muc] = (dem[x.muc] || 0) + 1; });
    var loc = S.tuoiLoc || '', q = (S.tuoiQ || '').toLowerCase();
    var hien = ds.filter(function (x) { return (!loc || x.muc === loc) && (!q || (x.ma + ' ' + (x.d.ten || '') + ' ' + (x.p ? x.p.ten : '')).toLowerCase().indexOf(q) >= 0); })
      .sort(function (a, b) { return (b.t ? b.t.n : -1) - (a.t ? a.t.n : -1); });
    return dau + (dem.chua && sua ? '<p class="qt-pn-goi">' + dem.chua + ' mã đang tồn chưa có ngày nhập – bấm <b>Chưa có ngày nhập</b> để ghi nhanh ngày cho hàng cũ (hàng mới về thì lập phiếu nhập).</p>' : '') +
      '<div class="qt-tuoi-loc">' + MUC_TUOI.filter(function (m) { return m[0] !== 'chua' || dem.chua; }).map(function (m) { return '<button type="button" class="chip' + (loc === m[0] ? ' on' : '') + (m[0] ? ' tuoi-' + m[0] : '') + '" data-tuoi-loc="' + m[0] + '">' + m[1] + ' <small>' + (m[0] ? dem[m[0]] || 0 : ds.length) + '</small></button>'; }).join('') +
      '<input id="qt-tuoi-q" type="search" class="qt-tim" placeholder="Tìm mã / tên" value="' + esc(S.tuoiQ || '') + '"></div>' +
      '<div class="qt-cuon"><table class="qt-bang"><thead><tr><th>Mã / tên hàng</th><th class="so">Tồn</th><th>Nhập kho</th><th class="so">Ngày tồn</th><th class="an-dt">Mức</th></tr></thead><tbody>' +
      hien.slice(0, 300).map(function (x) {
        var thuc = x.d.tonGoc !== undefined ? x.d.tonGoc : x.d.tong, dangSua = sua && (S.tuoiSua === x.ma || !x.t);
        var oNgay = dangSua ? '<span class="qt-tuoi-o"><input type="date" max="' + homNay() + '" value="' + esc(x.d.nguonNhap === 'tay' ? x.d.nhap : '') + '"><button type="button" class="btn btn-chinh btn-nho" data-tuoi-luu="' + esc(x.ma) + '">Lưu</button>' +
            (x.t ? '<button type="button" class="btn btn-vien btn-nho" data-tuoi-huy="1">✕</button>' : '') + (x.d.nguonNhap === 'tay' ? '<button type="button" class="btn btn-vien btn-nho" data-tuoi-luu="' + esc(x.ma) + '" data-xoa="1" title="Xóa ngày ghi tay">Xóa</button>' : '') + '</span>'
          : x.t ? x.t.ngay + ' <small class="mo">' + (NGUON_NHAP[x.d.nguonNhap] || '') + '</small>' + (sua ? ' <button type="button" class="qt-but-sua" data-tuoi-sua="' + esc(x.ma) + '" title="Ghi tay ngày nhập">✎</button>' : '') +
            (x.d.thieuPhieu ? '<br><small class="mo">' + so(x.d.thieuPhieu) + ' ' + esc(x.d.dvt || '') + ' là hàng cũ chưa có phiếu</small>' : '') +
            (x.d.nhapMoi && x.d.nhapMoi !== x.d.nhap ? '<br><small class="mo an-dt-chu">lô mới nhất ' + ngayVN(x.d.nhapMoi) + '</small>' : '') : '<span class="mo">—</span>';
        return '<tr><td><b class="ma">' + esc(x.ma) + '</b><br><small>' + esc((x.p ? (x.p.tenGoc || x.p.ten) : '') || x.d.ten || '') + '</small></td><td class="so">' + so(thuc) + ' ' + esc(x.d.dvt || '') + '</td><td>' + oNgay + '</td>' +
          '<td class="so">' + (x.t ? '<b class="tuoi tuoi-' + x.t.muc + '">' + x.t.n + '</b>' : '—') + '</td><td class="an-dt">' + (x.t ? '<span class="tuoi tuoi-' + x.t.muc + '">' + x.t.ten + '</span>' : '') + '</td></tr>'; }).join('') +
      (hien.length ? '' : '<tr><td colspan="5" class="qt-trong">Không có mã nào</td></tr>') + '</tbody></table></div>' +
      (hien.length > 300 ? '<p class="mo" style="padding:8px 16px">Đang hiện 300 / ' + hien.length + ' mã – lọc / tìm để xem mã khác, hoặc tải sổ Excel.</p>' : '') +
      '<div class="qt-hd-tuoi">' + chuThichTuoi() + '<p class="mo" style="margin-top:8px">Ngày nhập lấy theo phiếu nhập, phần hàng cũ lấy theo ngày ghi tay (✎). Lưu ở Sheet chính (tab "Nhập kho", "Ngày nhập ghi tay") – dán lại Sheet Tồn kho không mất.</p></div></div>';
  }
  function ghiNgayTay(ma, ngay, nut) {
    nut.disabled = true;
    api('ghiNgayNhap', { ma: ma, ngay: ngay }, true).then(function (r) {
      if (!r || r.status !== 'ok') throw new Error((r && r.msg) || 'lỗi');
      toast(r.msg); S.tuoiSua = ''; S.ton = null; S.pn.ds = null; ve();
    }).catch(function (e) { nut.disabled = false; toast('Chưa ghi được: ' + e.message); });
  }
  function chuThichTuoi() { return '<div class="qt-tuoi-ct"><span class="tuoi tuoi-moi">≤ 30 ngày: hàng mới</span><span class="tuoi tuoi-tb">31 – 180: bình thường</span><span class="tuoi tuoi-lau">181 – 365: tồn lâu</span><span class="tuoi tuoi-rlau">> 1 năm: tồn rất lâu – nên sale</span></div>'; }

  // ---------- Gợi ý khi di chuột vào cột biểu đồ ----------
  var tip = document.createElement('div'); tip.className = 'qt-tip'; tip.hidden = true; document.body.appendChild(tip);
  document.addEventListener('mouseover', function (e) {
    var el = e.target.closest && e.target.closest('[data-tip]');
    if (!el) { tip.hidden = true; return; }
    tip.textContent = el.getAttribute('data-tip'); tip.hidden = false;
    var r = el.getBoundingClientRect(), w = tip.offsetWidth;
    tip.style.left = Math.max(8, Math.min(innerWidth - w - 8, r.left + r.width / 2 - w / 2)) + 'px';
    tip.style.top = Math.max(8, r.top + scrollY - tip.offsetHeight - 8) + 'px';
  });

  // ---------- Bấm ----------
  document.addEventListener('click', function (e) {
    var el = e.target.closest('[data-qt],[data-qt-loc],[data-don],[data-qt-tt],[data-qt-gh],[data-qt-act],[data-bc-ky],[data-nv-luu],[data-gia-luu],[data-sp-sua],[data-tem-them],[data-tem-kho],[data-tem-sl],[data-tem-loc],[data-tk],[data-tk-vt],[data-th-chon],[data-sp-an],[data-sp-tt],[data-bg],[data-bg-tt],[data-bg-gia],[data-bg-them],[data-bg-xoa-dong],[data-bg-loc],[data-tuoi-loc],[data-dx],[data-them-link],[data-xoa-link],[data-dc-xong],[data-dc-lydo],[data-dc-chon],[data-chon-don],[data-chon-het],[data-qt-nc-loc],[data-pn],[data-pn-them],[data-pn-bo],[data-tuoi-sua],[data-tuoi-luu],[data-tuoi-huy]');
    if (!el) { if (e.target.id === 'qt-nen') dongDon(); return; }
    if (el.hasAttribute('data-qt')) { if (S.trang === 'baogia' && S.bg.doi && el.getAttribute('data-qt') !== 'baogia' && !confirm('Báo giá chưa lưu – rời đi?')) return; S.trang = el.getAttribute('data-qt'); ve(); return; }
    if (el.hasAttribute('data-qt-loc')) { S.loc = el.getAttribute('data-qt-loc'); S.nguoiChua = ''; S.trang = 'don'; ve(); return; }
    if (el.hasAttribute('data-don')) { moDon(el.getAttribute('data-don')); return; }
    if (el.hasAttribute('data-qt-tt')) { doiTT(el.getAttribute('data-qt-tt')); return; }
    if (el.hasAttribute('data-qt-gh')) { var n = el.getAttribute('data-qt-gh'); if (confirm('Gia hạn chừa hàng thêm ' + n + ' ngày?')) guiCapNhat({ giaHan: n }); return; }
    if (el.hasAttribute('data-bc-ky')) {
      S.bc.kieu = el.getAttribute('data-bc-ky');
      if (S.bc.kieu !== 'tuychon') { var k = khoangKy(S.bc.kieu); S.bc.tu = k.tu; S.bc.den = k.den; S.bc.kq = null; }
      ve(); return;
    }
    if (el.hasAttribute('data-nv-luu')) { luuQuyen(el.getAttribute('data-nv-luu'), el); return; }
    if (el.hasAttribute('data-gia-luu')) { luuGia(el.getAttribute('data-gia-luu'), el); return; }
    if (el.hasAttribute('data-sp-sua')) { moSuaSP(el.getAttribute('data-sp-sua')); return; }
    if (el.hasAttribute('data-tem-them')) { var mt = el.getAttribute('data-tem-them'), ct = GT.gio.filter(function (x) { return x.ma === mt; })[0]; if (ct) { GT.gio.splice(GT.gio.indexOf(ct), 1); luuGT(); } else themGT(mt); ve(); return; }
    if (el.hasAttribute('data-tem-loc')) { var kl = el.getAttribute('data-tem-loc'); S.temQ.loc[kl] = !S.temQ.loc[kl]; ve(); return; }
    if (el.hasAttribute('data-tem-kho')) { GT.cfg.kho = el.getAttribute('data-tem-kho'); luuGT(); ve(); return; }
    if (el.hasAttribute('data-tem-sl')) { var ts = GT.gio[Number(el.getAttribute('data-tem-sl'))]; if (ts) { ts.so += Number(el.getAttribute('data-d')); if (ts.so <= 0) GT.gio.splice(GT.gio.indexOf(ts), 1); luuGT(); ve(); } return; }
    if (el.hasAttribute('data-tk')) { var ut = (S.tk.ds || []).filter(function (u) { return u.username === el.getAttribute('data-tk'); })[0]; if (ut) formTK(ut); return; }
    if (el.hasAttribute('data-sp-an')) { e.stopPropagation(); doiAnHien(el.getAttribute('data-sp-an'), el); return; }
    if (el.hasAttribute('data-sp-tt')) { S.sp.tt = el.getAttribute('data-sp-tt'); ve(); return; }
    if (el.hasAttribute('data-bg')) { moBaoGia(el.getAttribute('data-bg')); return; }
    if (el.hasAttribute('data-bg-loc')) { S.bg.tt = el.getAttribute('data-bg-loc'); ve(); return; }
    if (el.hasAttribute('data-bg-tt')) { S.bg.dang.tt = el.getAttribute('data-bg-tt'); S.bg.doi = true; ve(); return; }
    if (el.hasAttribute('data-bg-gia')) { doiLoaiGia(el.getAttribute('data-bg-gia')); return; }
    if (el.hasAttribute('data-bg-them')) { themDongBG(el.getAttribute('data-bg-them')); return; }
    if (el.hasAttribute('data-bg-xoa-dong')) { S.bg.dang.items.splice(Number(el.getAttribute('data-bg-xoa-dong')), 1); S.bg.doi = true; ve(); return; }
    if (el.hasAttribute('data-th-chon')) { var mc = el.getAttribute('data-th-chon'); if (S.th.chon[mc]) delete S.th.chon[mc]; else S.th.chon[mc] = 1; ve(); return; }
    if (el.hasAttribute('data-dx')) { var dx0 = el.getAttribute('data-dx'), kx = dx0.indexOf('|'); bamDot(dx0.slice(0, kx), dx0.slice(kx + 1), el); return; }
    if (el.hasAttribute('data-them-link')) { var kl = el.getAttribute('data-them-link'), hop = el.parentNode.querySelector('.qt-ds-o');
      hop.insertAdjacentHTML('beforeend', oLinkHtml(kl, '', el.getAttribute('data-goi') || '')); var moi = hop.lastElementChild.querySelector('input'); if (moi) moi.focus(); return; }
    if (el.hasAttribute('data-xoa-link')) { var dongL = el.closest('.qt-link-dong'), hop2 = dongL.parentNode; if (hop2.children.length > 1) dongL.remove(); else { dongL.querySelector('input').value = ''; var im = dongL.querySelector('img'); if (im) im.remove(); } return; }
    if (el.hasAttribute('data-dc-xong')) { var px = el.getAttribute('data-dc-xong').split('|'); xongDC(px[0], px[1], el); return; }
    if (el.hasAttribute('data-dc-lydo')) { if (S.dc.f) { S.dc.f.lyDo = el.getAttribute('data-dc-lydo'); veSuaTon(); } return; }
    if (el.hasAttribute('data-dc-chon')) { if (S.dc.f) { S.dc.f.ma = el.getAttribute('data-dc-chon'); veSuaTon(); var o2 = $('dc-thuc'); if (o2) o2.focus(); } return; }
    if (el.hasAttribute('data-chon-don')) { var mc0 = el.getAttribute('data-chon-don'); if (el.checked) S.chonDon[mc0] = 1; else delete S.chonDon[mc0]; capNhatChon(); return; }
    if (el.hasAttribute('data-chon-het')) { var bat = el.checked; document.querySelectorAll('[data-chon-don]').forEach(function (x) { x.checked = bat; var m1 = x.getAttribute('data-chon-don'); if (bat) S.chonDon[m1] = 1; else delete S.chonDon[m1]; }); capNhatChon(); return; }
    if (el.hasAttribute('data-qt-nc-loc')) { S.nguoiChua = el.getAttribute('data-qt-nc-loc'); if (S.nguoiChua) S.loc = ''; ve(); return; }
    if (el.hasAttribute('data-pn')) { moPhieuNhap(el.getAttribute('data-pn')); return; }
    if (el.hasAttribute('data-pn-them')) { themPn(el.getAttribute('data-pn-them')); return; }
    if (el.hasAttribute('data-pn-bo')) { S.pn.dang.items.splice(Number(el.getAttribute('data-pn-bo')), 1); S.pn.doi = true; vePnDs(); return; }
    if (el.hasAttribute('data-tuoi-sua')) { S.tuoiSua = el.getAttribute('data-tuoi-sua'); ve(); return; }
    if (el.hasAttribute('data-tuoi-huy')) { S.tuoiSua = ''; ve(); return; }
    if (el.hasAttribute('data-tuoi-luu')) {
      var oN = el.closest('td').querySelector('input[type=date]'), xoaN = el.hasAttribute('data-xoa');
      if (!xoaN && (!oN || !oN.value)) { toast('Chọn ngày nhập'); if (oN) oN.focus(); return; }
      if (xoaN && !confirm('Xóa ngày nhập ghi tay của ' + el.getAttribute('data-tuoi-luu') + '?')) return;
      ghiNgayTay(el.getAttribute('data-tuoi-luu'), xoaN ? '' : oN.value, el); return;
    }
    if (el.hasAttribute('data-tuoi-loc')) { S.tuoiLoc = el.getAttribute('data-tuoi-loc'); ve(); return; }
    if (el.hasAttribute('data-tk-vt')) { S.tk.vt = el.getAttribute('data-tk-vt'); ve(); return; }
    var a = el.getAttribute('data-qt-act');
    if (a === 'dong') dongDon();
    else if (a === 'pn-moi') moPhieuNhap('');
    else if (a === 'dc-moi') moSuaTon('');
    else if (a === 'dc-luu') luuSuaTon(el);
    else if (a === 'dc-ls') { S.dc.xemLs = !S.dc.xemLs; ve(); }
    else if (a === 'dc-doi-ma') { S.dc.f.ma = ''; veSuaTon(); var o3 = $('dc-tim'); if (o3) o3.focus(); }
    else if (a === 'xoa-don-chon') xoaDonChon(Object.keys(S.chonDon), el);
    else if (a === 'bo-chon-don') { S.chonDon = {}; document.querySelectorAll('[data-chon-don],[data-chon-het]').forEach(function (x) { x.checked = false; }); capNhatChon(); }
    else if (a === 'xoa-don-nay') { if (S.moMa) xoaDonChon([S.moMa], el); }
    else if (a === 'pn-luu') luuPn(el);
    else if (a === 'pn-xoa') xoaPn();
    else if (a === 'pn-dong') dongDon();
    else if (a === 'pn-quet') quetQR();
    else if (a === 'pn-het') { S.pn.het = !S.pn.het; ve(); }
    else if (a === 'in') window.print();
    else if (a === 'luu-nb') guiCapNhat({}, 'Đã lưu');
    else if (a === 'bo-xin') guiCapNhat({ boXin: 1 });
    else if (a === 'lam-moi') { S.ton = null; S.ls = {}; el.disabled = true; taiDon().then(function () { toast('Đã làm mới'); }); }
    else if (a === 'lam-moi-nk') { S.nk.ds = null; ve(); }
    else if (a === 'xem-bc') {
      var tu = $('qt-bc-tu').value, den = $('qt-bc-den').value;
      if (!tu || !den || tu > den) { toast('Chọn ngày bắt đầu ≤ ngày kết thúc'); return; }
      S.bc.tu = tu; S.bc.den = den; S.bc.kq = null; ve();
    }
    else if (a === 'xuat-bc') xuatBaoCao();
    else if (a === 'tem-chon-het') {
      var dsl = locTem(), coHet = dsl.every(function (p) { return GT.gio.some(function (x) { return x.ma === p.ma; }); });
      if (coHet) { var bo = {}; dsl.forEach(function (p) { bo[p.ma] = 1; }); GT.gio = GT.gio.filter(function (x) { return !bo[x.ma]; }); luuGT(); }
      else dsl.slice(0, 500).forEach(function (p) { if (!GT.gio.some(function (x) { return x.ma === p.ma; })) GT.gio.push({ ma: p.ma, so: GT.soMoi || 1, gia: '' }); });
      luuGT(); ve();
    }
    else if (a === 'tem-bo-loc') { S.temQ = { q: '', nhom: '', hang: '', kc: '', loc: {} }; ve(); }
    else if (a === 'tem-so-het') { var sm = Math.max(1, Math.min(99, Number($('qt-tem-so').value) || 1)); GT.soMoi = sm; GT.gio.forEach(function (x) { x.so = sm; }); luuGT(); ve(); }
    else if (a === 'tem-doi-gia') { maDoiGiaGT().forEach(function (m) { if (!GT.gio.some(function (x) { return x.ma === m; })) themGT(m); }); ve(); }
    else if (a === 'tem-xoa') { if (confirm('Xóa hết giỏ tem?')) { GT.gio = []; luuGT(); ve(); } }
    else if (a === 'tem-in') inTemQT();
    else if (a === 'tem-anh') anhTemQT(el);
    else if (a === 'tk-moi') formTK(null);
    else if (a === 'luu-tk') luuTK(el);
    else if (a === 'xoa-dem') { el.disabled = true; api('clearCache', {}).then(function (r) { el.disabled = false; toast(r && r.status === 'ok' ? 'Đã xóa bộ nhớ đệm – app đọc lại Sheet ở lần mở tới' : 'Không làm được'); S.gia.ds = null; S.ton = null; }); }
    else if (a === 'sp-moi') moFormSP({ nhom: S.sp.nhom || '' }, true);
    else if (a === 'xoa-het-don') {
      if (!confirm('XÓA TOÀN BỘ ' + S.don.length + ' đơn hàng?\n\nMất hết dòng ở tab Đơn hàng + Chi tiết đơn, mã đơn đánh số lại từ 001. Không xóa bảng giá, tài khoản, báo giá, nhật ký.\nLấy lại chỉ bằng Lịch sử phiên bản của Sheet.')) return;
      if ((prompt('Gõ XOA (viết hoa) để xác nhận lần 2:') || '').trim() !== 'XOA') { toast('Đã hủy – không xóa gì'); return; }
      el.disabled = true;
      api('xoaHetDon', { xacNhan: 'XOA' }, true).then(function (r) { toast(r && r.status === 'ok' ? r.msg : 'Không xóa được: ' + (r && r.msg)); S.moMa = ''; S.ton = null; S.nk.ds = null; taiDon(); }).catch(function (e) { el.disabled = false; toast('Lỗi: ' + e.message); });
    }
    else if (a === 'bg-moi') moBaoGia('');
    else if (a === 'bg-ve') { if (!S.bg.doi || confirm('Báo giá chưa lưu – bỏ thay đổi?')) { S.bg.dang = null; S.bg.doi = false; ve(); } }
    else if (a === 'bg-luu') luuBG(el);
    else if (a === 'bg-xoa') xoaBG(el);
    else if (a === 'bg-nhan-ban') { var nb = JSON.parse(JSON.stringify(S.bg.dang)); nb.ma = ''; nb.tt = 'nhap'; nb.ngay = ''; nb.nguoiTao = ''; S.bg.dang = nb; S.bg.doi = true; ve(); toast('Đã chép thành báo giá mới – sửa rồi bấm Lưu'); }
    else if (a === 'bg-in') inBG();
    else if (a === 'sp-thieu') { S.sp.cheDo = 'thieu'; S.th.loi = ''; if (!S.th.ds) taiThieu(); ve(); }
    else if (a === 'sp-ve-ds') { S.sp.cheDo = ''; ve(); }
    else if (a === 'th-tai-lai') { S.th.loi = ''; taiThieu(); ve(); }
    else if (a === 'th-chon-het') { var dsc = locThieu(), het = dsc.every(function (x) { return S.th.chon[x.ma]; }); dsc.forEach(function (x) { if (het) delete S.th.chon[x.ma]; else S.th.chon[x.ma] = 1; }); ve(); }
    else if (a === 'th-gan-nhom' || a === 'th-gan-hang') {
      var k = a === 'th-gan-nhom' ? 'nhom' : 'hang', gv = $(a === 'th-gan-nhom' ? 'qt-th-nhom' : 'qt-th-hang').value.trim(), n = 0;
      if (!gv) { toast('Nhập ' + (k === 'nhom' ? 'nhóm hàng' : 'hãng') + ' trước'); return; }
      S.th.ds.forEach(function (x) { if (S.th.chon[x.ma]) { x[k] = gv; n++; } }); toast('Đã gán "' + gv + '" cho ' + n + ' mã'); ve();
    }
    else if (a === 'th-them') themThieu(el);
    else if (a === 'sp-mo-ma') { var mm = $('qt-sp-ma').value.trim(); if (mm) moSuaSP(mm); }
    else if (a === 'dong-sp') dongDon();
    else if (a === 'luu-sp') luuSP(el);
    else if (a === 'nhan-ban-sp') { var fb = docFormSP(); fb.ma = ''; fb.an = false; fb.anh = ''; fb.maKho = ''; moFormSP(fb, true); toast('Đã chép thông tin – nhập mã mới rồi bấm Thêm'); }
    else if (a === 'tai-so-ton') taiSoTon(el);
    else if (a === 'lam-moi-ton') { el.disabled = true; api('lamMoiTon', {}, true).then(function (r) { el.disabled = false; toast(r && r.status === 'ok' ? r.msg : 'Không làm được: ' + (r && r.msg)); S.ton = null; S.tonTT = null; ve(); }); }
    else if (a === 'dang-xuat') { try { localStorage.removeItem('hn_sess'); } catch (er) { } S.sess = null; hienLogin(); }
  });
  document.addEventListener('input', function (e) {
    if (S.dx && e.target.hasAttribute && e.target.hasAttribute('data-dx-sl')) { S.dx.sl[e.target.getAttribute('data-dx-sl')] = e.target.value; return; }
    if (S.dx && e.target.hasAttribute && e.target.hasAttribute('data-dx-o')) {
      var ko = e.target.getAttribute('data-dx-o');
      if (ko === 'daTru') { S.dx.daTru = e.target.checked; S.dx.daTruTay = true; }
      else { S.dx[ko] = e.target.value; if (ko === 'ngay' && !S.dx.daTruTay) { S.dx.daTru = !!e.target.value && e.target.value < homNay(); document.querySelector('[data-dx-o=daTru]').checked = S.dx.daTru; } } // ngày cũ = ghi bù
      return;
    }
    if (e.target.id === 'pn-tim') { vePnKq(e.target.value); return; }
    if (e.target.id === 'dc-tim') { var kq0 = $('dc-kq'), q0 = e.target.value.trim().toLowerCase(), tu0 = q0.split(/\s+/);
      if (kq0) kq0.innerHTML = !q0 ? '' : hangNhap().filter(function (h) { return tu0.every(function (t) { return h.tim.indexOf(t) >= 0; }); }).slice(0, 8).map(function (h) { return '<button type="button" data-dc-chon="' + esc(h.ma) + '"><b>' + esc(h.ma) + '</b> <span>' + esc(h.ten) + '</span><small>' + esc(h.dv) + '</small></button>'; }).join('') || '<div class="mo" style="padding:10px">Không thấy mã</div>';
      return; }
    if (e.target.id === 'dc-thuc' && S.dc.f) { S.dc.f.thuc = e.target.value; var pm1 = soPhanMem(S.dc.f.ma), v1 = Number(String(e.target.value).replace(',', '.')), l1 = $('dc-lech');
      if (l1) { var ok1 = String(e.target.value).trim() !== '' && isFinite(v1); l1.textContent = ok1 ? soDv(Math.round((v1 - pm1) * 1000) / 1000, '') : '–'; l1.className = ok1 && v1 - pm1 < 0 ? 'qt-thieu' : 'qt-du'; }
      return; }
    if (e.target.id === 'dc-gc' && S.dc.f) { S.dc.f.ghiChu = e.target.value; return; }
    if (e.target.hasAttribute && e.target.hasAttribute('data-pn-sl')) { var it0 = S.pn.dang && S.pn.dang.items[Number(e.target.getAttribute('data-pn-sl'))]; if (it0) { it0.sl = e.target.value; S.pn.doi = true; } return; }
    if (/^pn-(ngay|kho|ncc|gc)$/.test(e.target.id)) { S.pn.doi = true; return; }
    if (e.target.id === 'qt-tuoi-q') { S.tuoiQ = e.target.value; var vt = e.target.selectionStart; ve(); var o = $('qt-tuoi-q'); if (o) { o.focus(); o.setSelectionRange(vt, vt); } return; }
    if (e.target.id === 'qt-q') { S.q = e.target.value; var k = document.querySelector('.qt-khung'); if (k) k.innerHTML = bangDon(locDon(), 'Không có đơn phù hợp', laAdmin()); capNhatChon(); }
    if (e.target.id === 'qt-nk-q') { S.nk.q = e.target.value; var n = $('qt-nk-ds'); if (n) n.innerHTML = bangNhatKy(); }
    if (e.target.id === 'qt-tem-q') { S.temQ.q = e.target.value; var tt0 = $('qt-tem-tim'); if (tt0) tt0.innerHTML = dsTimTem(); }
    if (e.target.hasAttribute && e.target.hasAttribute('data-tem-chon')) {
      S.temQ[e.target.getAttribute('data-tem-chon')] = e.target.value;
      if (e.target.getAttribute('data-tem-chon') === 'nhom') { S.temQ.hang = ''; S.temQ.kc = ''; }
      var vt = S.temQ.q; $('qt-tem-loc').innerHTML = boLocTem(); $('qt-tem-q').value = vt; $('qt-tem-tim').innerHTML = dsTimTem();
    }
    if (e.target.id === 'qt-bg-q') { S.bg.q = e.target.value; var p1 = e.target.selectionStart; ve(); var q3 = $('qt-bg-q'); q3.focus(); q3.setSelectionRange(p1, p1); }
    if (e.target.id === 'qt-bg-tim') { S.bg.tim = e.target.value; var gy = $('qt-bg-goi-y'); if (gy) gy.innerHTML = dsTimBG(); }
    if (e.target.hasAttribute && e.target.hasAttribute('data-bg-f') && S.bg.dang) { var kf = e.target.getAttribute('data-bg-f'); S.bg.dang[kf] = kf === 'ck' ? Math.max(0, Math.min(100, Number(String(e.target.value).replace(',', '.')) || 0)) : e.target.value; S.bg.doi = true; if (kf === 'ck') capNhatTongBG(); }
    if (e.target.hasAttribute && e.target.hasAttribute('data-bg-dong') && S.bg.dang) { var pd = e.target.getAttribute('data-bg-dong').split('|'), xd = S.bg.dang.items[Number(pd[0])]; if (xd) { if (pd[1] === 'sl') delete xd._m2; xd[pd[1]] = pd[1] === 'donGia' ? Number(String(e.target.value).replace(/[^\d]/g, '')) || 0 : Number(String(e.target.value).replace(',', '.')) || 0; S.bg.doi = true; capNhatTongBG(); } }
    if (e.target.id === 'qt-th-q') { S.th.q = e.target.value; var p0 = e.target.selectionStart; ve(); var q2 = $('qt-th-q'); q2.focus(); q2.setSelectionRange(p0, p0); }
    if (e.target.id === 'qt-tk-q') { S.tk.q = e.target.value; var tk0 = $('qt-tk-ds'); if (tk0) tk0.innerHTML = bangTK(); }
    if (e.target.id === 'qt-sp-q' || e.target.id === 'qt-sp-nhom') { S.sp.q = $('qt-sp-q').value; S.sp.nhom = $('qt-sp-nhom').value; var sd = $('qt-sp-ds'); if (sd) sd.innerHTML = bangSP(); }
    var dsp = e.target.getAttribute && e.target.getAttribute('data-sp');
    if (dsp === 'ny' || dsp === 'dl' || dsp === 'nyV' || dsp === 'dlV' || dsp === 'vt' || dsp === 'm2') goiYGiaVien();
    if (dsp === 'vt' || dsp === 'm2') { // tự ghép "Đóng gói" cho gạch / ngói
      var vt = document.querySelector('[data-sp=vt]').value.trim(), m2 = document.querySelector('[data-sp=m2]').value.trim();
      document.querySelector('[data-sp=dg]').value = [vt ? vt + ' viên/thùng' : '', m2 ? m2 + ' m²/thùng' : ''].filter(String).join(' · ');
    }
    if (e.target.id === 'qt-gia-q' || e.target.id === 'qt-gia-trong') { S.gia.q = $('qt-gia-q').value; S.gia.trong = $('qt-gia-trong').checked; var g = $('qt-gia-ds'); if (g) g.innerHTML = bangGia(); }
  });
  document.addEventListener('change', function (e) {
    var t = e.target;
    if (t.hasAttribute('data-bg-dvt') && S.bg.dang) { doiDvBG(Number(t.getAttribute('data-bg-dvt')), t.value); return; }
    if (t.hasAttribute('data-th')) { var pt = t.getAttribute('data-th').split('|'), xt = S.th.ds[Number(pt[0])]; if (xt) { xt[pt[1]] = t.value.trim(); if (pt[1] === 'nhom' && xt.nhom) S.th.chon[xt.ma] = 1; ve(); } }
    if (t.hasAttribute('data-tem-cfg')) { GT.cfg[t.getAttribute('data-tem-cfg')] = t.value.trim(); luuGT(); if (S.trang === 'tem') ve(); }
    if (t.hasAttribute('data-tem-gia')) { var it = GT.gio[Number(t.getAttribute('data-tem-gia'))]; if (it) { it.gia = String(t.value).replace(/[^\d]/g, ''); luuGT(); ve(); } }
  });
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Enter' && e.target.id === 'dc-tim') { var k2 = document.querySelector('#dc-kq [data-dc-chon]'); if (k2) { e.preventDefault(); k2.click(); } return; }
    if (e.key === 'Enter' && e.target.id === 'pn-tim') { var k1 = document.querySelector('#pn-kq [data-pn-them]'); if (k1) { e.preventDefault(); k1.click(); } return; }
    if (e.key === 'Enter' && e.target.hasAttribute && e.target.hasAttribute('data-pn-sl')) { e.preventDefault(); var t1 = $('pn-tim'); if (t1) t1.focus(); return; }
    if (e.key === 'Enter' && e.target.id === 'qt-bg-tim') { var g1 = document.querySelector('#qt-bg-goi-y [data-bg-them]'); if (g1) { e.preventDefault(); g1.click(); } return; } if (e.key === 'Escape' && !$('qt-ngan').hidden) dongDon(); });

  function batDau() {
    if (!S.sess || (S.sess.role !== 'admin' && S.sess.role !== 'nv')) { hienLogin(S.sess ? 'Tài khoản này không có quyền quản trị.' : ''); return; }
    $('qt-login').hidden = true; $('qt-app').hidden = false;
    $('qt-ai').textContent = (S.sess.name || S.sess.username) + ' · ' + (S.sess.role === 'admin' ? 'Quản trị' : 'Nhân viên');
    var m = location.hash.match(/don=([^&]+)/); if (m) { S.moMa = decodeURIComponent(m[1]); S.trang = 'don'; }
    if (/^#tem/.test(location.hash)) S.trang = 'tem';
    veMenu(); ve(); taiDon();
    clearInterval(batDau._t); batDau._t = setInterval(function () { if (!document.hidden) taiDon(true); }, 60000); // tự làm mới mỗi phút
  }
  if (DEMO) { var sc = document.createElement('script'); sc.src = 'demo-data.js?v=24'; sc.onload = batDau; document.head.appendChild(sc); } else batDau();
})();
