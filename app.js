// ============================================================
// APP BẢNG GIÁ + TỒN KHO (nhiều hãng). Thông số riêng: config.js.
// Dữ liệu: Apps Script (backend/) đọc Google Sheet. Mọi quyền kiểm tra
// ở máy chủ – app chỉ hiển thị cái máy chủ đã cho phép.
// ============================================================
(function () {
  'use strict';
  var CFG = window.APP_CONFIG || {};
  var DEMO = !CFG.APPS_URL || /[?&]demo=1/.test(location.search);
  var NGUONG = CFG.NGUONG_TON_KHACH || 50;
  var MOI_TRANG = 50;
  var TEN_VT = { admin: 'Quản trị', nv: 'Nhân viên', khachhang: 'Đại lý' };
  var TEN_TIER = { nhanh: 'Có hàng ngay', mai: 'Mai có hàng', cho: 'Chờ hàng' };
  var NGAN_TIER = { nhanh: 'Có ngay', mai: 'Mai có', cho: 'Chờ hàng' };
  var COT_LOC = [['kc', 'Kích cỡ'], ['loai', 'Loại'], ['mau', 'Màu'], ['congNang', 'Công năng'], ['tinhNang', 'Tính năng'],
    ['hoaVan', 'Hoa văn'], ['men', 'Men / bề mặt'], ['dungTich', 'Dung tích']];
  var COT_NHIEU_GIA_TRI = { mau: 1, congNang: 1, tinhNang: 1 }; // ô có thể ghi "Lát nền, Ốp tường"

  // ---------- Biểu tượng nét mảnh (SVG trong code, không tải thư viện ngoài) ----------
  var IC = {
    home: '<path d="M5 12H3l9-9 9 9h-2"/><path d="M5 12v7a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-7"/><path d="M10 21v-6h4v6"/>',
    search: '<circle cx="10" cy="10" r="7"/><path d="M21 21l-6-6"/>',
    user: '<circle cx="12" cy="7" r="4"/><path d="M6 21v-2a4 4 0 0 1 4-4h4a4 4 0 0 1 4 4v2"/>',
    gach: '<rect x="4" y="4" width="7" height="7" rx="1"/><rect x="13" y="4" width="7" height="7" rx="1"/><rect x="4" y="13" width="7" height="7" rx="1"/><rect x="13" y="13" width="7" height="7" rx="1"/>',
    ngoi: '<path d="M3 12l9-8 9 8"/><path d="M5 10.5V20h14v-9.5"/><path d="M5 15c2.3-1.5 4.7-1.5 7 0s4.7 1.5 7 0"/>',
    tbvs: '<path d="M4 12h16a1 1 0 0 1 1 1v2a5 5 0 0 1-5 5H8a5 5 0 0 1-5-5v-2a1 1 0 0 1 1-1z"/><path d="M6 12V5a2 2 0 0 1 2-2h3v2"/><path d="M5 20l-1 1.5M19 20l1 1.5"/>',
    son: '<rect x="4" y="3" width="13" height="6" rx="2"/><path d="M17 6h2a1 1 0 0 1 1 1v2a3 3 0 0 1-3 3h-5v2"/><rect x="10" y="14" width="4" height="7" rx="1"/>',
    bep: '<path d="M4 10h16v6a4 4 0 0 1-4 4H8a4 4 0 0 1-4-4z"/><path d="M2 10h20"/><path d="M9 6.5C9 5 10.3 4 12 4s3 1 3 2.5"/>',
    keo: '<path d="M12 3l8 4.5v9L12 21l-8-4.5v-9z"/><path d="M12 12l8-4.5M12 12v9M12 12L4 7.5"/>',
    khac: '<path d="M12 3l8 4.5v9L12 21l-8-4.5v-9z"/><path d="M12 12l8-4.5M12 12v9M12 12L4 7.5"/>',
    all: '<path d="M4 6h16M4 12h16M4 18h16"/>',
    back: '<path d="M5 12h14M5 12l6 6M5 12l6-6"/>',
    loc: '<path d="M4 6h8M16 6h4M4 12h2M10 12h10M4 18h11M19 18h1"/><circle cx="14" cy="6" r="2"/><circle cx="8" cy="12" r="2"/><circle cx="17" cy="18" r="2"/>',
    list: '<path d="M9 6h11M9 12h11M9 18h11M5 6v.01M5 12v.01M5 18v.01"/>',
    grid: '<rect x="4" y="4" width="7" height="7" rx="1"/><rect x="13" y="4" width="7" height="7" rx="1"/><rect x="4" y="13" width="7" height="7" rx="1"/><rect x="13" y="13" width="7" height="7" rx="1"/>',
    phone: '<path d="M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2"/>',
    chat: '<path d="M3 20l1.3-3.9A8.5 7.5 0 1 1 7.7 19L3 20"/><path d="M8 11h.01M12 11h.01M16 11h.01"/>',
    copy: '<rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 8V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h2"/>',
    x: '<path d="M18 6L6 18M6 6l12 12"/>',
    clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 3"/>',
    login: '<path d="M14 8V6a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h7a2 2 0 0 0 2-2v-2"/><path d="M20 12H9m3-3l-3 3 3 3"/>',
    logout: '<path d="M14 8V6a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h7a2 2 0 0 0 2-2v-2"/><path d="M9 12h12l-3-3m0 6l3-3"/>',
    anh: '<rect x="3" y="5" width="18" height="14" rx="2"/><circle cx="8.5" cy="10" r="1.6"/><path d="M21 16l-5-5-8 8"/>',
    lock: '<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V7a4 4 0 1 1 8 0v4"/>',
    users: '<circle cx="9" cy="7" r="4"/><path d="M3 21v-2a4 4 0 0 1 4-4h4a4 4 0 0 1 4 4v2M16 3.1a4 4 0 0 1 0 7.8M21 21v-2a4 4 0 0 0-3-3.9"/>',
    refresh: '<path d="M20 11A8.1 8.1 0 0 0 4.5 9M4 5v4h4M4 13a8.1 8.1 0 0 0 15.5 2m.5 4v-4h-4"/>',
    tag: '<path d="M7.5 7.5h.01"/><path d="M3 6v5.2a2 2 0 0 0 .6 1.4l8.8 8.8a2 2 0 0 0 2.8 0l5.2-5.2a2 2 0 0 0 0-2.8L11.6 4.6A2 2 0 0 0 10.2 4H5a2 2 0 0 0-2 2z"/>',
    chevL: '<path d="M15 6l-6 6 6 6"/>',
    chevR: '<path d="M9 6l6 6-6 6"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    cart: '<circle cx="6" cy="19" r="2"/><circle cx="17" cy="19" r="2"/><path d="M17 17H6V3H4"/><path d="M6 5l14 1-1 7H6"/>',
    don: '<path d="M9 5H7a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V7a2 2 0 0 0-2-2h-2"/><rect x="9" y="3" width="6" height="4" rx="2"/><path d="M9 12h6M9 16h6"/>',
    pin: '<circle cx="12" cy="11" r="3"/><path d="M17.7 16.7L13.4 21a2 2 0 0 1-2.8 0l-4.3-4.3a8 8 0 1 1 11.4 0z"/>',
    mail: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M3 7l9 6 9-6"/>',
    box: '<path d="M3 9l9-5 9 5v8l-9 5-9-5z"/><path d="M3 9l9 5 9-5M12 14v8"/>',
    link: '<path d="M9 15l6-6"/><path d="M11 6l.5-.5a5 5 0 0 1 7 7l-.5.5M13 18l-.4.5a5 5 0 0 1-7-7l.4-.5"/>'
  };
  function ic(n, cls) {
    return '<svg class="ic ' + (cls || '') + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + (IC[n] || IC.khac) + '</svg>';
  }

  // ---------- Bộ nhớ trên máy (tiền tố hn_ để không lẫn app khác) ----------
  var LS = {
    get: function (k) { try { return JSON.parse(localStorage.getItem('hn_' + k)); } catch (e) { return null; } },
    set: function (k, v) { try { localStorage.setItem('hn_' + k, JSON.stringify(v)); } catch (e) { } },
    del: function (k) { try { localStorage.removeItem('hn_' + k); } catch (e) { } }
  };

  var S = {
    // Phiên của chế độ dùng thử không dùng được với máy chủ thật (và ngược lại).
    sess: (function (s) { return s && (s.token === 'demo') === DEMO ? s : null; })(LS.get('sess')),
    items: [], byMa: {}, anh: {}, capNhat: '', ton: null, tonLoi: '', tonDangTai: false,
    dangTai: false, loi: '', nhom: '', hang: '', q: '', qHome: '', loc: {}, sort: '', trang: 1,
    sp: '', anhIdx: 0, moTuApp: false, kieu: LS.get('kieu') === 'luoi' ? 'luoi' : 'dong'
  };

  // ---------- Tiện ích ----------
  function $(id) { return document.getElementById(id); }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function norm(s) {
    return String(s == null ? '' : s).normalize('NFD').replace(/[̀-ͯ]/g, '')
      .replace(/[đĐ]/g, 'd').toLowerCase().replace(/[^a-z0-9]/g, '');
  }
  function tien(n) { return n > 0 ? Number(n).toLocaleString('vi-VN') + 'đ' : 'Liên hệ'; }
  function so(n) { return Number(n || 0).toLocaleString('vi-VN', { maximumFractionDigits: 2 }); }
  function ngay(iso) {
    var d = new Date(iso);
    if (isNaN(d)) return '';
    return ('0' + d.getDate()).slice(-2) + '/' + ('0' + (d.getMonth() + 1)).slice(-2) + '/' + d.getFullYear();
  }
  function laKhach() { return !S.sess || S.sess.role === 'khachhang'; }
  function tuoiTon(iso) { if (!iso) return null; var t = new Date(iso + 'T00:00:00'); if (isNaN(t)) return null; var n = Math.max(0, Math.floor((Date.now() - t.getTime()) / 86400000));
    return { n: n, muc: n <= 30 ? 'moi' : n <= 180 ? 'tb' : n <= 365 ? 'lau' : 'rlau', ten: n <= 30 ? 'Hàng mới' : n <= 180 ? 'Bình thường' : n <= 365 ? 'Tồn lâu' : 'Tồn trên 1 năm – nên sale', ngay: ('0' + t.getDate()).slice(-2) + '/' + ('0' + (t.getMonth() + 1)).slice(-2) + '/' + t.getFullYear() }; }
  function laNoiBo() { return !!S.sess && S.sess.role !== 'khachhang'; }
  function sdt() { return String(CFG.LIEN_HE_SDT || '').replace(/[^\d+]/g, ''); }
  // 0939182288 -> "093 918 22 88" (cách ghi trên trang Facebook công ty)
  function sdtDep() { var s = sdt(); return s.length === 10 ? s.replace(/(\d{3})(\d{3})(\d{2})(\d{2})/, '$1 $2 $3 $4') : s; }
  function toast(msg) {
    var t = $('toast'); t.textContent = msg; t.hidden = false;
    clearTimeout(toast._t); toast._t = setTimeout(function () { t.hidden = true; }, 2600);
  }

  // ---------- Gọi máy chủ ----------
  function api(action, params, post) {
    if (DEMO) return window.DEMO_API ? window.DEMO_API(action, params || {}, S.sess) : Promise.reject(new Error('Thiếu demo-data.js'));
    var p = { action: action, k: CFG.APP_KEY, t: (S.sess && S.sess.token) || '' };
    Object.keys(params || {}).forEach(function (k) { p[k] = params[k]; });
    var ctl = typeof AbortController !== 'undefined' ? new AbortController() : null;
    var hen = setTimeout(function () { if (ctl) ctl.abort(); }, 40000);
    // POST không đặt Content-Type (mặc định text/plain) để trình duyệt không gửi yêu cầu kiểm tra trước (CORS).
    var req = post
      ? fetch(CFG.APPS_URL, { method: 'POST', body: JSON.stringify(p), signal: ctl && ctl.signal })
      : fetch(CFG.APPS_URL + '?' + Object.keys(p).map(function (k) { return k + '=' + encodeURIComponent(p[k]); }).join('&'), { signal: ctl && ctl.signal });
    return req.then(function (r) { clearTimeout(hen); return r.json(); }, function (e) { clearTimeout(hen); throw e; });
  }
  function loiDeHieu(e) {
    if (!e) return 'lỗi không rõ';
    if (e.name === 'AbortError') return 'máy chủ phản hồi quá lâu';
    if (/fetch|network|load failed/i.test(e.message || '')) return 'không có mạng hoặc máy chủ chưa bật';
    return e.message || String(e);
  }

  // ---------- Nhóm hàng ----------
  var NHOM = (CFG.NHOM_HANG || []).slice();
  var NHOM_KHAC = { key: 'khac', ten: 'Hàng khác', ngan: 'Khác', icon: 'khac', alias: [] };
  var NHOM_ALL = { key: 'all', ten: 'Tất cả sản phẩm', ngan: 'Tất cả', icon: 'all' };
  var mapNhom = {};
  NHOM.forEach(function (g) { [g.key, g.ten, g.ngan].concat(g.alias || []).forEach(function (a) { mapNhom[norm(a)] = g.key; }); });
  function nhomCua(ten) {
    var k = norm(ten);
    if (!k) return 'khac';
    if (mapNhom[k]) return mapNhom[k];
    for (var i = 0; i < NHOM.length; i++) if (k.indexOf(norm(NHOM[i].ngan || NHOM[i].ten)) === 0) return NHOM[i].key;
    return 'khac';
  }
  function dsNhom() { return S.items.some(function (p) { return p._nhom === 'khac'; }) ? NHOM.concat([NHOM_KHAC]) : NHOM; }
  function nhomTheoKey(k) { return dsNhom().filter(function (g) { return g.key === k; })[0] || NHOM_ALL; }

  // ---------- Dữ liệu ----------
  // "60 x 60", "60X60", "60×60cm" -> "60x60" (để lọc gộp đúng); số thập phân giữ dấu chấm.
  function chuanKc(s) {
    var m = String(s || '').replace(/,/g, '.').match(/(\d+(?:\.\d+)?)\s*[x×*]\s*(\d+(?:\.\d+)?)(?:\s*[x×*]\s*(\d+(?:\.\d+)?))?/i);
    return m ? m[1] + 'x' + m[2] + (m[3] ? 'x' + m[3] : '') : String(s || '').trim();
  }
  function dienTichKc(s) { var m = String(s).match(/^(\d+(?:\.\d+)?)x(\d+(?:\.\d+)?)/); return m ? Number(m[1]) * Number(m[2]) : 0; }
  // Tên vật tư từ phần mềm kho có ký hiệu phụ: "(8v/th)" (đã hiện ở Đóng gói), "@", "**", "#1".
  function tenGon(t) {
    return String(t || '').replace(/\(\s*\d+\s*v\s*\/\s*th\s*\)/gi, '').replace(/#\d+\s*$/, '')
      .replace(/[@*]+/g, '').replace(/\(\s*\)/g, '').replace(/\s{2,}/g, ' ').trim();
  }
  function khoaDem() { return (DEMO ? 'demo_' : '') + 'gia_' + (S.sess ? S.sess.role : 'khach'); }
  function nhanGia(res) {
    S.th = {};
    Object.keys(res.thuongHieu || {}).forEach(function (h) { S.th[norm(h)] = res.thuongHieu[h]; });
    S.items = (res.data || []).map(function (p) {
      p._nhom = nhomCua(p.nhom);
      p._ten = tenGon(p.ten) || p.ma;
      var goc = String(p.tenGoc || p.ten || ''); // tên vật tư gốc (khi Sheet có cột "Tên hiển thị")
      p._cap = (goc.match(/lo[aạ]i\s*(\d)/i) || [])[1] || ''; // cấp gạch: Loại 1 / 2 / 3
      // Số viên/thùng bỏ khỏi tên nhưng vẫn hiện ở dòng nhỏ – có mã chỉ khác nhau ở điểm này.
      p._vt = (goc.match(/\(\s*(\d+)\s*v\s*\/\s*th/i) || [])[1] || '';
      // Kích thước: cột "Kích cỡ" trong Sheet; trống thì đọc từ tên ("Đá 5x20", "Mosaic 30.6x30.6").
      var kt = goc.match(/(\d+(?:[.,]\d+)?)\s*[x×]\s*(\d+(?:[.,]\d+)?)/i);
      p._kc = chuanKc(p.kc || (kt ? kt[1] + 'x' + kt[2] : ''));
      p._tk = norm([p.ma, p.ten, p.tenGoc, p.hang, p.hang ? tenHang(p.hang) : '', p.kc, p.loai, p.mau, p.nhom].join(' '));
      return p;
    });
    S.byMa = {};
    S.items.forEach(function (p) { S.byMa[p.ma] = p; });
    S.anh = res.anh || {};
    S.capNhat = res.capNhat || res.luc || '';
    if (res.chuaCfg && res.chuaCfg.length) S.chuaCfg = res.chuaCfg;
  }
  function taiDuLieu() {
    var c = LS.get(khoaDem());
    if (c && c.data) { nhanGia(c); veLai(); }
    S.dangTai = true; S.loi = ''; capNhatTrangThai();
    api('getAll').then(function (res) {
      if (!res || res.status !== 'ok') throw new Error((res && res.msg) || 'máy chủ báo lỗi');
      if (S.sess && res.daDangNhap === false) { hetPhien(); return; }
      LS.set(khoaDem(), { data: res.data, anh: res.anh, thuongHieu: res.thuongHieu, luc: res.luc, capNhat: res.capNhat });
      nhanGia(res);
    }).catch(function (e) {
      S.loi = 'Không tải được bảng giá: ' + loiDeHieu(e) + (S.items.length ? ' (đang hiện bản lưu trên máy)' : '');
    }).then(function () { S.dangTai = false; capNhatTrangThai(); veLai(); });
    if (S.sess) taiTonKho();
  }
  function taiTonKho() {
    S.tonDangTai = true; S.tonLoi = ''; capNhatTrangThai();
    api('getTonKho').then(function (res) {
      if (!res || res.status !== 'ok') throw new Error((res && res.msg) || 'máy chủ báo lỗi');
      S.ton = res.data || {}; S.tonLuc = res.luc || '';
    }).catch(function (e) {
      // Bài học Đồng Tâm: báo lỗi rõ, không treo "đang tải tồn kho".
      S.tonLoi = 'Không tải được tồn kho: ' + loiDeHieu(e);
    }).then(function () { S.tonDangTai = false; capNhatTrangThai(); veLai(); });
  }
  function capNhatTrangThai() {
    var d = $('sync');
    if (d) d.className = 'sync' + ((S.dangTai || S.tonDangTai) ? ' dang' : (S.loi || S.tonLoi ? ' loi' : ''));
    var loi = S.loi || S.tonLoi, b = $('loi-bar');
    b.hidden = !loi;
    if (loi) b.innerHTML = '<span>' + esc(loi) + '</span><button type="button" data-act="thu-lai">Thử lại</button>';
  }

  // ---------- Xem gần đây ----------
  function ganDay() { return (LS.get('ganday') || []).filter(function (m) { return S.byMa[m]; }); }
  function ghiGanDay(ma) {
    var ds = (LS.get('ganday') || []).filter(function (m) { return m !== ma; });
    ds.unshift(ma);
    LS.set('ganday', ds.slice(0, 20));
  }

  // ---------- Giá / tồn kho hiển thị ----------
  // d: thông tin tồn của mã (dvt, vt = viên/thùng, m2 = m²/thùng). Gạch: 102.8 thùng loại 5 viên = "102 thùng 4 viên".
  function soTon(n, d, kemM2) {
    var dvt = d.dvt || '';
    if (laKhach() && n > NGUONG) return NGUONG + '+' + (dvt ? ' ' + dvt : '');
    var s;
    if (d.vt) {
      var th = Math.floor(n + 1e-9), le = Math.round((n - th) * d.vt);
      if (le >= d.vt) { th++; le = 0; }
      s = [th ? th + ' thùng' : '', le ? le + ' viên' : ''].filter(String).join(' ') || '0 thùng';
    } else s = so(n) + (dvt ? ' ' + dvt : '');
    if (kemM2 && d.m2 && !(laKhach() && n > NGUONG)) s += ' ≈ ' + so(Math.round(n * d.m2 * 10) / 10) + ' m²';
    return s;
  }
  function tierChinh(d) { return d.tier.nhanh > 0 ? 'nhanh' : (d.tier.mai > 0 ? 'mai' : 'cho'); }
  function nhanTon(p) {
    if (!S.sess || !S.ton) return '';
    var d = S.ton[p.ma];
    if (!d || d.tong <= 0) return '<span class="ton het">' + (laNoiBo() ? 'Hết hàng' : 'Liên hệ') + '</span>';
    var t = tierChinh(d), tu = laNoiBo() ? tuoiTon(d.nhap) : null;
    return '<span class="ton ' + t + '">' + (t === 'nhanh' ? soTon(d.tier.nhanh, d) : NGAN_TIER[t]) + '</span>' +
      (tu && tu.n > 180 ? '<span class="tuoi tuoi-' + tu.muc + '" title="Nhập kho từ ' + tu.ngay + '">Tồn ' + tu.n + ' ngày</span>' : '');
  }
  // Sắp xếp "tồn nhiều": ưu tiên hàng có ngay, rồi mai có, rồi chờ hàng.
  function ngayTon(p) { var d = S.ton && S.ton[p.ma], t = d && d.tong > 0 ? tuoiTon(d.nhap) : null; return t ? t.n : -1; }
  function tongTon(p) { var d = S.ton && S.ton[p.ma]; return d ? d.tier.nhanh * 1e8 + d.tier.mai * 1e4 + d.tier.cho : 0; }
  // Đã đăng nhập: giá đại lý là giá chính, giá niêm yết gạch ngang bên cạnh.
  function htmlGia(p, to) {
    var dv = p.dvt ? '<span class="dvt">/' + esc(p.dvt) + '</span>' : '';
    if (S.sess && p.dl > 0) {
      return '<span class="gia' + (to ? ' gia-to' : '') + '"><span class="nhan-dl">ĐL</span>' + tien(p.dl) + '</span>' + dv +
        (p.ny > 0 ? '<s class="ny">' + tien(p.ny) + '</s>' : '');
    }
    if (!(p.ny > 0)) return '<span class="gia-lh">Liên hệ báo giá</span>';
    return '<span class="gia' + (to ? ' gia-to' : '') + '">' + tien(p.ny) + '</span>' + dv;
  }

  // ---------- Ảnh ----------
  function anhCua(ma) { return S.anh[ma] || []; }
  // Ảnh Drive: danh sách lấy bản nhỏ (nhanh, đỡ tốn 3G), chi tiết lấy bản lớn cho nét.
  function coAnh(u, rong) { return /drive\.google\.com\/thumbnail/.test(u) ? u.replace(/([?&])sz=w\d+/, '$1sz=w' + rong) : u; }
  function iconNhom(p) { return nhomTheoKey(p._nhom).icon || 'khac'; }
  function oAnh(p, cls, idx, kemHang) {
    var a = anhCua(p.ma)[idx || 0];
    return '<div class="anh-o ' + (cls || '') + '">' +
      (a ? '<img class="anh" loading="lazy" alt="" src="' + esc(coAnh(a, 320)) + '" data-icon="' + iconNhom(p) + '">' : ic(iconNhom(p))) +
      (kemHang && p.hang ? '<span class="tag-hang">' + esc(tenHang(p.hang)) + '</span>' : '') + '</div>';
  }
  // Ảnh lỗi (Drive chưa chia sẻ công khai, link sai) -> hiện biểu tượng thay vì khung trắng.
  document.addEventListener('error', function (e) {
    var img = e.target;
    if (img && img.classList && img.classList.contains('anh')) img.outerHTML = ic(img.getAttribute('data-icon') || 'khac');
  }, true);

  // ---------- Lọc + tìm ----------
  function dsCoSo() {
    return S.items.filter(function (p) {
      return (S.nhom === 'all' || p._nhom === S.nhom) && (!S.hang || p.hang === S.hang);
    });
  }
  function giaTriCot(p, k) {
    var v = (k === 'kc' ? p._kc : p[k]) || '';
    if (!v) return [];
    return COT_NHIEU_GIA_TRI[k] ? v.split(/[,;]/).map(function (x) { return x.trim(); }).filter(String) : [v];
  }
  function timKiem(ds, q) {
    var tu = String(q || '').trim().split(/\s+/).map(norm).filter(String);
    if (!tu.length) return ds;
    return ds.filter(function (p) { return tu.every(function (w) { return p._tk.indexOf(w) >= 0; }); });
  }
  function giaSapXep(p) { return (S.sess && p.dl > 0) ? p.dl : p.ny; }
  function conHang(p) { var d = S.ton && S.ton[p.ma]; return !!d && d.tong > 0; }
  function dsHienThi() {
    var ds = timKiem(dsCoSo(), S.q);
    if (S.chiConHang && S.sess && S.ton) ds = ds.filter(conHang);
    Object.keys(S.loc).forEach(function (k) {
      var v = S.loc[k];
      if (v) ds = ds.filter(function (p) { return giaTriCot(p, k).indexOf(v) >= 0; });
    });
    if (S.sort === 'gia-tang') ds = ds.slice().sort(function (a, b) { return (giaSapXep(a) || 9e15) - (giaSapXep(b) || 9e15); });
    else if (S.sort === 'gia-giam') ds = ds.slice().sort(function (a, b) { return (giaSapXep(b) || 0) - (giaSapXep(a) || 0); });
    else if (S.sort === 'ton') ds = ds.slice().sort(function (a, b) { return tongTon(b) - tongTon(a); });
    else if (S.sort === 'ton-lau') ds = ds.slice().sort(function (a, b) { return ngayTon(b) - ngayTon(a); });
    return ds;
  }
  function soLocDangBat() { return Object.keys(S.loc).filter(function (k) { return S.loc[k]; }).length; }

  // ---------- Dòng / thẻ sản phẩm ----------
  // Tên vật tư là tiêu đề lớn; mã SP + hãng nhỏ ở dưới.
  // Logo / tên đầy đủ: tab "Thương hiệu" trên Sheet (S.th) ưu tiên hơn danh sách có sẵn trong config.js.
  var LOGO_HANG = {};
  Object.keys(CFG.LOGO_HANG || {}).forEach(function (h) { LOGO_HANG[norm(h)] = CFG.LOGO_HANG[h]; });
  function thongTinHang(h) { return (S.th && S.th[norm(h)]) || {}; }
  function tenHang(h) { return thongTinHang(h).ten || h; }
  function logoHang(h) { return thongTinHang(h).logo || LOGO_HANG[norm(h)] || LOGO_HANG[norm(tenHang(h))] || ''; }
  function nhanCap(p) { return p._cap ? '<span class="cap cap-' + p._cap + '">Loại ' + p._cap + '</span>' : ''; }
  function dongPhu(p) {
    return '<div class="row-sub"><span class="ma">' + esc(p.ma) + '</span>' + (p.hang ? ' · ' + esc(tenHang(p.hang)) : '') + (p._vt ? ' · ' + p._vt + ' viên/thùng' : '') + '</div>';
  }
  function oChon(p) { if (!anhCua(p.ma).length) return ''; var co = S.gioAnh.indexOf(p.ma) >= 0; return '<span class="o-chon' + (co ? ' co' : '') + '" data-anh-tick="' + esc(p.ma) + '" role="checkbox" aria-checked="' + co + '" title="Chọn ảnh để gửi Zalo">' + (co ? '✓' : '+') + '</span>'; }
  function coChon(p) { return S.gioAnh.indexOf(p.ma) >= 0 ? ' chon' : ''; }
  function anhKemNut(p, kemHang) { return oAnh(p, '', 0, kemHang).replace(/<\/div>$/, oChon(p) + '</div>'); }
  function dong(p) {
    return '<button type="button" class="row' + coChon(p) + '" data-sp="' + esc(p.ma) + '">' + anhKemNut(p) +
      '<div class="row-info"><div class="row-ten">' + esc(p._ten) + '</div>' + dongPhu(p) +
      '<div class="row-gia">' + htmlGia(p) + '</div></div>' +
      '<div class="row-ton">' + nhanCap(p) + nhanTon(p) + '</div></button>';
  }
  function the(p) {
    return '<button type="button" class="card' + coChon(p) + '" data-sp="' + esc(p.ma) + '">' + anhKemNut(p, true) +
      '<div class="card-body"><div class="row-ten">' + esc(p._ten) + '</div>' + dongPhu(p) +
      '<div class="gia-o">' + htmlGia(p) + '</div><div class="card-ton">' + nhanCap(p) + nhanTon(p) + '</div></div></button>';
  }
  function danhSachHtml(ds, gioiHan, kieu) {
    if (!ds.length) return '<div class="trong">' + ic('search') + '<b>Không tìm thấy sản phẩm</b>Thử từ khóa khác hoặc bỏ bớt bộ lọc.</div>';
    var phan = ds.slice(0, gioiHan);
    var html = kieu === 'luoi' ? '<div class="grid">' + phan.map(the).join('') + '</div>' : '<div class="rows">' + phan.map(dong).join('') + '</div>';
    if (ds.length > gioiHan) html += '<button type="button" class="btn btn-vien them" data-act="them">Xem thêm ' + (ds.length - gioiHan) + ' mã</button>';
    return html;
  }
  function khungTai() { return '<div class="dang-tai">' + '<div class="sk"></div>'.repeat(5) + '</div>'; }
  function goiYDangNhap() {
    return S.sess ? '' : '<button type="button" class="goi-y" data-act="dang-nhap">' + ic('lock') + '<span>Đại lý đăng nhập để xem giá đại lý và tồn kho</span></button>';
  }

  // ---------- Điều hướng bằng #hash (nút Back điện thoại hoạt động, gửi link được) ----------
  function docHash() {
    var h = {};
    location.hash.replace(/^#/, '').split('&').forEach(function (kv) {
      var i = kv.indexOf('=');
      if (i > 0) h[kv.slice(0, i)] = decodeURIComponent(kv.slice(i + 1));
    });
    return h;
  }
  function ghiHash(h, thay) {
    var s = Object.keys(h).filter(function (k) { return h[k]; }).map(function (k) { return k + '=' + encodeURIComponent(h[k]); }).join('&');
    var url = location.pathname + location.search + (s ? '#' + s : '');
    if (thay) history.replaceState(null, '', url); else history.pushState(null, '', url);
    theoHash();
  }
  function theoHash() {
    var h = docHash();
    if (S.khoaXem === undefined) {
      var ma0 = h.xem || (!h.n && !h.h && !h.v ? h.sp || '' : '');
      S.khoaXem = !S.sess && ma0 ? { xem: ma0, ch: h.ch || '', dt: h.dt || '' } : null;
    }
    if (S.khoaXem) {
      h = S.khoaXem;
      var dung = '#xem=' + encodeURIComponent(h.xem) + (h.ch ? '&ch=' + encodeURIComponent(h.ch) : '') + (h.dt ? '&dt=' + encodeURIComponent(h.dt) : '');
      if (location.hash !== dung) history.replaceState(null, '', location.pathname + location.search + dung);
    }
    // Quét QR trên tem -> "#xem=MÃ": trang xem mẫu riêng (không giá đại lý, không thanh điều hướng).
    S.xem = h.xem || ''; S.xemCH = h.ch || ''; S.xemDT = h.dt || '';
    document.body.classList.toggle('che-xem', !!S.xem);
    if (S.xem) { S.anhIdx = 0; if (!$('app').hidden) veXemMau(); return; }
    var nhomMoi = h.v === 'ganday' ? 'ganday' : (h.n || ''), hangMoi = h.h || '';
    if (nhomMoi !== S.nhom || hangMoi !== S.hang) {
      S.nhom = nhomMoi; S.hang = hangMoi; S.loc = {}; S.q = ''; S.trang = 1; S.sort = '';
      if (!$('app').hidden) { veTrang(); window.scrollTo(0, 0); }
    }
    S.sp = h.sp || '';
    capNhatNav();
    if (S.sp) moChiTiet(); else if ($('sheet').getAttribute('data-loai') === 'sp') dongSheet(true);
  }
  function diToi(nhom, hang) { ghiHash(nhom === 'ganday' ? { v: 'ganday' } : { n: nhom, h: hang }); }

  // ---------- Vẽ ----------
  function veLai() {
    if (S.gioAnh) try { veThanhAnh(); } catch (e) { }
    if ($('app').hidden) return;
    if (S.xem) { veXemMau(); return; }
    var dangGo = document.activeElement && /^tk-/.test(document.activeElement.id);
    if (dangGo) veKetQua(); else veTrang();
    // Chi tiết đang mở thì vẽ lại (giá/tồn kho vừa về); mở bằng link (#sp=…) trước khi tải xong thì giờ mới mở.
    var sh = $('sheet');
    if (S.sp && S.items.length && (sh.hidden || sh.getAttribute('data-loai') === 'sp')) moChiTiet(!sh.hidden);
  }
  function veTrang() {
    if (S.xem) { veXemMau(); return; }
    veTopbar();
    if (S.nhom === 'ganday') veGanDay();
    else if (S.nhom) veDanhSach();
    else veTrangChu();
    capNhatTrangThai();
  }
  function veKetQua() {
    if (S.nhom && S.nhom !== 'ganday') { var k = $('list-kq'); if (k) k.innerHTML = htmlKetQuaDS(); }
    else if (!S.nhom) { var h = $('home-kq'); if (h) h.innerHTML = htmlKetQuaHome(); }
  }

  // Trang chủ: nút có chữ. Trang danh sách: chỉ biểu tượng, nhường chỗ cho tên ngành hàng.
  function nutTaiKhoan(gon) {
    // Đã đăng nhập: nút giỏ hàng (kèm số mã) đứng trước nút tài khoản.
    var gio = S.sess ? '<button type="button" class="tb-icon tb-gio" data-act="gio-hang" aria-label="Giỏ hàng">' + ic('cart') + (S.gio.length ? '<span class="tb-dem">' + S.gio.length + '</span>' : '') + '</button>' : '';
    return gio + nutTaiKhoanRieng(gon);
  }
  function nutTaiKhoanRieng(gon) {
    if (S.sess) return gon
      ? '<button type="button" class="tb-icon" data-act="menu" aria-label="Tài khoản">' + ic('user') + '</button>'
      : '<button type="button" class="tb-btn" data-act="menu" aria-label="Tài khoản">' + ic('user', 'ic-sm') + '<span>' + esc((S.sess.name || S.sess.username).split(' ').slice(-1)[0]) + '</span></button>';
    return gon
      ? '<button type="button" class="tb-icon" data-act="dang-nhap" aria-label="Đăng nhập">' + ic('login') + '</button>'
      : '<button type="button" class="tb-btn" data-act="dang-nhap">' + ic('login', 'ic-sm') + '<span>Đăng nhập</span></button>';
  }
  function veTopbar() {
    var html;
    if (!S.nhom) {
      html = '<div class="tb-row"><button type="button" class="brand" data-act="home"><span class="logo">' + logoHtml() + '</span>' +
        '<span class="brand-text"><b>' + esc(CFG.TEN_APP || '') + '</b><small>' + esc(S.sess ? TEN_VT[S.sess.role] + ' · ' + (S.sess.tenCty || S.sess.name || '') : (CFG.KHAU_HIEU || '')) + '</small></span></button>' +
        '<span class="sync" id="sync"></span>' + nutTaiKhoan() + '</div>' +
        '<label class="tb-search">' + ic('search', 'ic-sm') + '<input id="tk-home" type="search" placeholder="Tìm mã, tên, hãng, kích cỡ…" value="' + esc(S.qHome) + '"></label>';
    } else {
      var g = S.nhom === 'ganday' ? { ten: 'Xem gần đây' } : nhomTheoKey(S.nhom);
      html = '<div class="tb-row"><button type="button" class="tb-icon" data-act="home" aria-label="Về trang chủ">' + ic('back') + '</button>' +
        '<div class="tb-title">' + esc(S.hang && S.nhom === 'all' ? tenHang(S.hang) : g.ten) + '</div><span class="sync" id="sync"></span>' +
        (S.nhom !== 'ganday' ? '<button type="button" class="tb-icon" data-act="doi-kieu" aria-label="Đổi kiểu xem">' + ic(S.kieu === 'luoi' ? 'list' : 'grid') + '</button>' : '') +
        nutTaiKhoan(true) + '</div>' +
        (S.nhom !== 'ganday' ? '<label class="tb-search">' + ic('search', 'ic-sm') + '<input id="tk-list" type="search" placeholder="Tìm trong ' + esc(g.ten.toLowerCase()) + '…" value="' + esc(S.q) + '"></label>' : '');
    }
    $('topbar').innerHTML = html;
    document.documentElement.style.setProperty('--top-h', $('topbar').offsetHeight + 'px');
  }

  function veTrangChu() {
    $('main').innerHTML = '<div id="home-kq">' + htmlKetQuaHome() + '</div>';
  }
  function htmlKetQuaHome() {
    if (S.qHome.trim()) {
      var ds = timKiem(S.items, S.qHome);
      return '<div class="list-tools"><span>' + ds.length + ' kết quả cho “' + esc(S.qHome.trim()) + '”</span></div>' + danhSachHtml(ds, 60, 'dong');
    }
    var dem = {}, hang = {};
    S.items.forEach(function (p) { dem[p._nhom] = (dem[p._nhom] || 0) + 1; if (p.hang) hang[p.hang] = (hang[p.hang] || 0) + 1; });
    var html = '';
    if (S.items.length) {
      html += '<button type="button" class="banner" data-nhom="all" style="width:100%;text-align:left">' + ic('tag') + '<span><b>Bảng giá ' + esc(CFG.TEN_APP || '') + '</b><small>' +
        (S.capNhat ? 'Cập nhật ' + ngay(S.capNhat) + ' · ' : '') + S.items.length.toLocaleString('vi-VN') + ' mã · ' + Object.keys(hang).length + ' thương hiệu</small></span></button>';
    } else if (S.dangTai) html += khungTai();
    else html += '<div class="trong">' + ic('tag') + '<b>Chưa có bảng giá</b>Dữ liệu sẽ hiện khi công ty cập nhật bảng giá.</div>';
    html += theLienHe();

    html += '<div class="h2">Ngành hàng</div><div class="dm-grid">' + dsNhom().map(function (g) {
      return '<button type="button" class="dm-card" data-nhom="' + g.key + '"><span class="ic-wrap">' + ic(g.icon) + '</span><b>' + esc(g.ten) + '</b><small>' + (dem[g.key] || 0) + ' mã</small></button>';
    }).join('') + '</div>';

    // Hãng có logo: ô logo lớn; hãng chưa có logo: giữ dạng chữ.
    var dsHang = Object.keys(hang).sort(function (a, b) { return hang[b] - hang[a]; });
    var coLogo = dsHang.filter(logoHang), chuaLogo = dsHang.filter(function (h) { return !logoHang(h); });
    if (dsHang.length) html += '<div class="h2">Thương hiệu</div>' +
      (coLogo.length ? '<div class="hang-grid">' + coLogo.map(function (h) {
        return '<button type="button" class="hang-o" data-hang-home="' + esc(h) + '"><img src="' + esc(logoHang(h)) + '" alt="' + esc(tenHang(h)) + '" loading="lazy"><small>' + esc(tenHang(h)) + ' · ' + hang[h] + ' mã</small></button>';
      }).join('') + '</div>' : '') +
      (chuaLogo.length ? '<div class="chips wrap"' + (coLogo.length ? ' style="margin-top:10px"' : '') + '>' + chuaLogo.map(function (h) {
        return '<button type="button" class="chip" data-hang-home="' + esc(h) + '">' + esc(tenHang(h)) + ' <small>' + hang[h] + '</small></button>';
      }).join('') + '</div>' : '');

    var gd = ganDay();
    if (gd.length) html += '<div class="h2">Xem gần đây <button type="button" data-nav="ganday">Tất cả</button></div><div class="gan-day">' + gd.slice(0, 10).map(function (m) {
      var p = S.byMa[m];
      return '<button type="button" class="mini" data-sp="' + esc(m) + '">' + oAnh(p) + '<div class="tx"><b>' + esc(p._ten) + '</b><small>' + esc(p.ma) + '</small><span class="gia">' + tien(S.sess && p.dl > 0 ? p.dl : p.ny) + '</span></div></button>';
    }).join('') + '</div>';

    return html + thongTinCongTy();
  }
  // Thẻ "Tư vấn & đặt hàng" ngay dưới banner – đại lý thấy liền, khỏi cuộn xuống cuối.
  function theLienHe() {
    if (!sdt()) return '';
    return '<div class="lh-card"><div class="lh-info"><b>Tư vấn & đặt hàng</b><small>' + esc(CFG.LIEN_HE_TEN || '') + ' · ' + sdtDep() + '</small></div>' +
      '<a class="lh-btn lh-zalo" href="https://zalo.me/' + sdt() + '" target="_blank" rel="noopener">' + ic('chat', 'ic-sm') + 'Zalo</a>' +
      '<a class="lh-btn lh-goi" href="tel:' + sdt() + '">' + ic('phone', 'ic-sm') + 'Gọi</a></div>';
  }
  function thongTinCongTy() {
    var d = [];
    if (CFG.DIA_CHI) d.push('<a href="https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent((CFG.TEN_DAY_DU || '') + ' ' + CFG.DIA_CHI) + '" target="_blank" rel="noopener">' + ic('pin', 'ic-sm') + esc(CFG.DIA_CHI) + '</a>');
    if (sdt()) d.push('<a href="tel:' + sdt() + '">' + ic('phone', 'ic-sm') + sdtDep() + '</a>');
    if (CFG.EMAIL) d.push('<a href="mailto:' + esc(CFG.EMAIL) + '">' + ic('mail', 'ic-sm') + esc(CFG.EMAIL) + '</a>');
    if (CFG.FACEBOOK) d.push('<a href="' + esc(CFG.FACEBOOK) + '" target="_blank" rel="noopener">' + ic('link', 'ic-sm') + 'Trang Facebook</a>');
    if (CFG.WEBSITE) d.push('<a href="https://' + esc(CFG.WEBSITE) + '" target="_blank" rel="noopener">' + ic('link', 'ic-sm') + esc(CFG.WEBSITE) + '</a>');
    return '<footer class="cty"><div class="cty-head"><span class="logo">' + logoHtml() + '</span><div><b>' + esc(CFG.TEN_DAY_DU || CFG.TEN_APP || '') + '</b>' +
      (CFG.NGANH_HANG ? '<small>' + esc(CFG.NGANH_HANG) + '</small>' : '') + '</div></div>' + d.join('') + '</footer>';
  }

  function veDanhSach() {
    var coSo = S.items.filter(function (p) { return S.nhom === 'all' || p._nhom === S.nhom; });
    var hang = {};
    coSo.forEach(function (p) { if (p.hang) hang[p.hang] = (hang[p.hang] || 0) + 1; });
    var dsHang = Object.keys(hang).sort(function (a, b) { return hang[b] - hang[a]; });
    var nl = soLocDangBat();
    var chips = '<button type="button" class="chip' + (nl ? ' loc-on' : '') + '" data-act="loc">' + ic('loc', 'ic-sm') + 'Lọc' + (nl ? ' (' + nl + ')' : '') + '</button>';
    // Đã đăng nhập: lọc nhanh "Còn hàng" (bỏ mã tồn ≤ 0).
    if (S.sess && S.ton) chips += '<button type="button" class="chip chip-ton' + (S.chiConHang ? ' on' : '') + '" data-act="con-hang"><span class="cham"></span>Còn hàng</button>';
    if (dsHang.length > 1) chips += '<button type="button" class="chip' + (S.hang ? '' : ' on') + '" data-hang="">Tất cả hãng</button>' +
      dsHang.map(function (h) {
        var l = logoHang(h);
        return '<button type="button" class="chip' + (l ? ' chip-logo' : '') + (S.hang === h ? ' on' : '') + '" data-hang="' + esc(h) + '">' +
          (l ? '<img src="' + esc(l) + '" alt="' + esc(h) + '">' : esc(tenHang(h))) + ' <small>' + hang[h] + '</small></button>';
      }).join('');
    $('main').innerHTML = '<div class="loc-bar"><div class="chips">' + chips + '</div>' + thanhKichThuoc() + '</div>' + goiYDangNhap() + '<div id="list-kq">' + htmlKetQuaDS() + '</div>';
    // Nút kích thước đang chọn: cuộn ngang cho thấy (không cuộn cả trang).
    var on = document.querySelector('.kt-bar .chip-kt.on');
    if (on && on.parentNode) on.parentNode.scrollLeft = Math.max(0, on.offsetLeft - on.parentNode.offsetLeft - 40);
  }
  // Thanh lọc kích thước (gạch, đá…): cỡ nhiều mã nhất đứng trước (30x60, 60x60…), kèm số mã. Bấm lại lần nữa = bỏ lọc.
  function thanhKichThuoc() {
    var dem = {};
    dsCoSo().forEach(function (p) { if (p._kc) dem[p._kc] = (dem[p._kc] || 0) + 1; });
    var ds = Object.keys(dem);
    if (ds.length < 3) return '';
    ds.sort(function (a, b) { return dem[b] - dem[a] || dienTichKc(b) - dienTichKc(a); });
    return '<div class="kt-bar"><span class="kt-nhan">' + ic('gach', 'ic-sm') + 'Kích thước</span><div class="chips">' +
      '<button type="button" class="chip chip-kt' + (S.loc.kc ? '' : ' on') + '" data-loc-kc="">Tất cả</button>' +
      ds.map(function (k) { return '<button type="button" class="chip chip-kt' + (S.loc.kc === k ? ' on' : '') + '" data-loc-kc="' + esc(k) + '">' + esc(k.replace(/x/g, '×')) + ' <small>' + dem[k] + '</small></button>'; }).join('') +
      '</div></div>';
  }
  function htmlKetQuaDS() {
    if (!S.items.length) return S.dangTai ? khungTai() : '<div class="trong">' + ic('tag') + '<b>Chưa có bảng giá</b></div>';
    var ds = dsHienThi(), sx = dsSapXep().filter(function (o) { return o[0] === S.sort; })[0] || ['', 'Mặc định'];
    return '<div class="list-tools"><span>' + ds.length.toLocaleString('vi-VN') + ' sản phẩm</span>' +
      '<button type="button" class="sx" data-act="loc">Sắp xếp: <b>' + sx[1] + '</b></button></div>' +
      danhSachHtml(ds, S.trang * MOI_TRANG, S.kieu);
  }
  function dsSapXep() {
    return [['', 'Mặc định'], ['gia-tang', 'Giá thấp → cao'], ['gia-giam', 'Giá cao → thấp']].concat(S.sess && S.ton ? [['ton', 'Có hàng nhiều nhất']] : []).concat(laNoiBo() && S.ton && Object.keys(S.ton).some(function (m) { return S.ton[m].nhap; }) ? [['ton-lau', 'Tồn lâu nhất']] : []);
  }
  function veGanDay() {
    var ds = ganDay().map(function (m) { return S.byMa[m]; });
    $('main').innerHTML = ds.length ? danhSachHtml(ds, 50, 'dong') : (S.dangTai ? khungTai() : '<div class="trong">' + ic('clock') + '<b>Chưa xem sản phẩm nào</b>Các mã anh/chị mở xem sẽ hiện ở đây.</div>');
  }

  function capNhatNav() {
    var tabs = [['', 'Trang chủ', 'home'], ['all', 'Sản phẩm', 'grid'], ['ganday', 'Gần đây', 'clock']];
    var html = tabs.map(function (t) {
      var on = S.nhom === t[0] || (t[0] === 'all' && S.nhom && S.nhom !== 'ganday');
      return '<button type="button" class="bn' + (on ? ' on' : '') + '" data-nav="' + t[0] + '">' + ic(t[2]) + '<span>' + t[1] + '</span></button>';
    }).join('');
    if (sdt()) html += '<a class="bn" href="https://zalo.me/' + sdt() + '" target="_blank" rel="noopener">' + ic('chat') + '<span>Zalo</span></a>' +
      '<a class="bn bn-goi" href="tel:' + sdt() + '">' + ic('phone') + '<span>Gọi</span></a>';
    $('bottom-nav').innerHTML = html;
  }

  // ---------- Bảng trượt ----------
  function moSheet(html, loai) {
    var s = $('sheet');
    s.innerHTML = html; s.setAttribute('data-loai', loai);
    s.hidden = false; $('sheet-nen').hidden = false;
    document.body.style.overflow = 'hidden';
  }
  function dongSheet(chiAn) {
    setTimeout(function () { if (S.gioAnh) veThanhAnh(); }, 0); // sau khi đóng bảng
    var s = $('sheet');
    if (!chiAn && s.getAttribute('data-loai') === 'sp' && S.sp) {
      // Đóng chi tiết = bỏ "sp" khỏi địa chỉ (Back nếu mở từ trong app).
      if (S.moTuApp) { S.moTuApp = false; history.back(); return; }
      var h = docHash(); delete h.sp; ghiHash(h, true); return;
    }
    s.hidden = true; $('sheet-nen').hidden = true; s.innerHTML = ''; s.removeAttribute('data-loai');
    document.body.style.overflow = '';
  }
  function dauSheet(tieuDe) {
    return '<div class="sh-head"><h3>' + tieuDe + '</h3><button type="button" class="sh-x" data-act="dong" aria-label="Đóng">' + ic('x') + '</button></div>';
  }

  // ---------- Chi tiết sản phẩm ----------
  function moChiTiet(giuAnh) {
    var p = S.byMa[S.sp];
    if (!p) {
      if (!S.items.length) return; // chờ tải xong sẽ mở
      toast('Không tìm thấy mã ' + S.sp); S.sp = ''; var h = docHash(); delete h.sp; ghiHash(h, true); return;
    }
    if (!giuAnh) { S.anhIdx = 0; ghiGanDay(p.ma); }
    var anh = anhCua(p.ma), g = nhomTheoKey(p._nhom);
    var html = dauSheet(esc(g.ten)) + '<div class="sh-body">';
    html += '<div class="anh-o anh-lon' + (anh.length ? '' : ' chua-anh') + '">' + (anh.length ? '<img class="anh" alt="" src="' + esc(coAnh(anh[S.anhIdx] || anh[0], 1200)) + '" data-icon="' + iconNhom(p) + '">' : ic(iconNhom(p))) +
      (anh.length > 1 ? '<button type="button" class="anh-nav trai" data-anh="-1" aria-label="Ảnh trước">' + ic('chevL') + '</button><button type="button" class="anh-nav phai" data-anh="1" aria-label="Ảnh sau">' + ic('chevR') + '</button><span class="anh-so">' + (S.anhIdx + 1) + '/' + anh.length + '</span>' : '') + '</div>';
    html += nutVideo(p) + '<h2 class="ct-ten">' + esc(p._ten) + '</h2>' +
      '<button type="button" class="ct-ma" data-act="chep-ma" data-ma="' + esc(p.ma) + '" title="Chép mã">Mã SP: <b>' + esc(p.ma) + '</b>' + ic('copy', 'ic-sm') + '</button>' +
      '<div class="ct-tags">' + (p.hang ? (logoHang(p.hang) ? '<span class="tag hang-logo"><img src="' + esc(logoHang(p.hang)) + '" alt="' + esc(p.hang) + '"></span>' : '<span class="tag hang">' + esc(tenHang(p.hang)) + '</span>') : '') + nhanCap(p) + '<span class="tag">' + esc(g.ten) + '</span>' +
      [p._kc, p.loai].filter(String).map(function (t) { return '<span class="tag">' + esc(t) + '</span>'; }).join('') + '</div>';

    // Giá
    var dv = p.dvt ? '<span class="dvt"> /' + esc(p.dvt) + '</span>' : '';
    html += '<div class="sec">Giá</div><div class="box">';
    if (S.sess) {
      html += '<div class="gia-chinh"><span>Giá đại lý</span><span>' + (p.dl > 0 ? '<span class="gia">' + tien(p.dl) + '</span>' + dv : '<span class="mo">Chưa có</span>') + '</span></div>' +
        '<div class="gia-phu"><span>Giá niêm yết</span><span>' + tien(p.ny) + (p.ny > 0 && p.dvt ? ' /' + esc(p.dvt) : '') + '</span></div>';
    } else {
      html += '<div class="gia-chinh"><span>Giá niêm yết</span><span>' + (p.ny > 0 ? '<span class="gia">' + tien(p.ny) + '</span>' + dv : '<span class="gia-lh">Liên hệ báo giá</span>') + '</span></div>' +
        '<div style="margin-top:10px"><button type="button" class="lock" data-act="dang-nhap">' + ic('lock', 'ic-sm') + 'Đăng nhập để xem giá đại lý</button></div>';
    }
    // Gạch: giá theo viên (tự tính từ giá m² hoặc nhập tay trong bảng giá)
    if (p.m2Vien && (p.nyV > 0 || p.dlV > 0)) {
      var vv = function (g, tu) { return (tu ? '≈ ' : '') + tien(g) + '<span class="dvt"> /viên</span>'; };
      html += '<div class="gia-vien"><span>Giá theo viên</span><span>' + (S.sess && p.dlV > 0 ? '<b>' + vv(p.dlV, p.dlVTu) + '</b>' + (p.nyV > 0 ? '<s class="ny">' + tien(p.nyV) + '</s>' : '') : vv(p.nyV, p.nyVTu)) + '</span></div>' +
        '<div class="gia-vien-ghi">1 viên = ' + so(p.m2Vien) + ' m²</div>';
    }
    html += '</div>';

    html += '<div class="sec">Tồn kho</div><div class="box">' + htmlTonKho(p) + '</div>';
    if (S.sess) html += htmlDatHang(p);

    // Quy đổi m² ↔ thùng (khi cột Đóng gói ghi "... m²/thùng")
    var qd = quyDoi(p);
    if (qd) {
      html += '<div class="sec">Tính số thùng</div><div class="box"><div class="quydoi"><span>Khách cần</span><input id="qd-m2" type="number" inputmode="decimal" min="0" step="0.1" placeholder="0"><span>m²</span></div><div class="quydoi-kq" id="qd-kq">' +
        so(qd.m2) + ' m²/thùng' + (qd.vien ? ' · ' + qd.vien + ' viên/thùng' : '') + '</div></div>';
    }

    // Thông tin
    var tt = [['Hãng', p.hang], ['Nhóm hàng', p.nhom], ['Kích cỡ / Quy cách', p._kc], ['Loại', p.loai], ['Đơn vị', p.dvt], ['Đóng gói', p.dg], ['Trọng lượng', kgChu(p)],
      ['Màu', p.mau], ['Công năng', p.congNang], ['Tính năng', p.tinhNang], ['Hoa văn', p.hoaVan], ['Men / bề mặt', p.men], ['Dung tích', p.dungTich], ['Ghi chú', p.gc]]
      .filter(function (r) { return r[1]; });
    if (tt.length) html += '<div class="sec">Thông tin</div><div class="box"><table class="tt">' + tt.map(function (r) { return '<tr><td>' + r[0] + '</td><td>' + esc(r[1]) + '</td></tr>'; }).join('') + '</table></div>';
    html += '</div>';

    // Thanh hành động: hỏi Zalo (chép sẵn thông tin mã), gọi đặt hàng, sao chép.
    html += '<div class="sh-foot">' + (sdt()
      ? '<button type="button" class="btn btn-chinh" data-act="zalo" data-ma="' + esc(p.ma) + '">' + ic('chat') + 'Hỏi Zalo</button><a class="btn btn-do" href="tel:' + sdt() + '">' + ic('phone') + 'Gọi đặt</a>'
      : '') + (S.sess ? '<button type="button" class="btn btn-vien btn-vuong" data-act="them-tem" data-ma="' + esc(p.ma) + '" aria-label="Thêm vào giỏ in tem">' + ic('tag') + '</button>' : '') +
      (anhCua(p.ma).length ? '<button type="button" class="btn btn-vien btn-vuong' + (S.gioAnh.indexOf(p.ma) >= 0 ? ' on' : '') + '" data-act="them-anh" data-ma="' + esc(p.ma) + '" aria-label="Thêm vào giỏ ảnh gửi khách">' + ic('anh') + '</button>' : '') +
      '<button type="button" class="btn btn-vien btn-vuong" data-act="chep" data-ma="' + esc(p.ma) + '" aria-label="Sao chép báo giá">' + ic('copy') + '</button></div>';

    var cuon = giuAnh ? $('sheet').scrollTop : 0;
    moSheet(html, 'sp');
    $('sheet').scrollTop = cuon;
    var inp = $('qd-m2');
    if (inp) inp.addEventListener('input', function () {
      var m = parseFloat(String(inp.value).replace(',', '.')) || 0, thung = Math.ceil(m / qd.m2 - 1e-9);
      $('qd-kq').innerHTML = m > 0 ? ('Cần <b>' + thung + ' thùng</b> = ' + so(thung * qd.m2) + ' m²' + (qd.vien ? ' (' + thung * qd.vien + ' viên)' : '') + duKho(p, thung)) : so(qd.m2) + ' m²/thùng';
    });
  }
  function quyDoi(p) {
    var s = String(p.dg || '').toLowerCase();
    var m = s.match(/([\d.,]+)\s*m(?:²|2)\s*\/\s*th(?:ù|u)ng/);
    if (!m) return null;
    var m2 = parseFloat(m[1].replace(',', '.'));
    if (!(m2 > 0)) return null;
    var v = s.match(/(\d+)\s*vi(?:ê|e)n\s*\/\s*th(?:ù|u)ng/);
    return { m2: m2, vien: v ? Number(v[1]) : 0 };
  }
  // So số thùng khách cần với hàng có sẵn (đại lý chỉ biết tới 50+ nên báo "liên hệ" khi cần nhiều hơn).
  function duKho(p, thung) {
    var d = S.sess && S.ton && S.ton[p.ma];
    if (!d) return '';
    var co = d.tier.nhanh || 0;
    if (laKhach() && co > NGUONG && thung > NGUONG) return '<div class="du-kho mai">Cần nhiều hơn ' + NGUONG + ' thùng – liên hệ để kiểm tra tồn kho</div>';
    if (co >= thung) return '<div class="du-kho nhanh">✓ Kho có sẵn đủ</div>';
    if (d.tong >= thung) return '<div class="du-kho mai">Có sẵn ' + soTon(co, d) + ', phần còn lại phải chờ chuyển kho</div>';
    return '<div class="du-kho cho">Kho chỉ còn ' + soTon(d.tong, d) + ' – thiếu, cần đặt thêm</div>';
  }
  function htmlTonKho(p) {
    if (!S.sess) return '<button type="button" class="lock" data-act="dang-nhap">' + ic('lock', 'ic-sm') + 'Đăng nhập để xem tồn kho</button>';
    if (S.tonLoi && !S.ton) return '<div class="mo">' + esc(S.tonLoi) + '</div><button type="button" class="btn btn-chinh btn-nho" style="margin-top:8px" data-act="thu-lai">Thử lại</button>';
    if (!S.ton) return '<div class="mo">Đang tải tồn kho…</div>';
    var d = S.ton[p.ma], gio = S.tonLuc ? '<div class="ton-gio">' + ic('clock', 'ic-sm') + 'Tồn kho cập nhật ' + gioNgay(S.tonLuc) + '</div>' : '';
    // Nhân viên / quản trị: thấy phần đang giữ cho đơn + chừa hàng (số lớn ở trên đã là "Được bán").
    var giuDong = laNoiBo() && d && d.giu ? '<div class="ton-giu">' + ic('lock', 'ic-sm') + '<span>Đang giữ cho đơn / chừa hàng: <b>' + soTon(d.giu, d, true) + '</b> · Tồn thực: ' + soTon(d.tonGoc, d, true) +
      (d.giuDs && d.giuDs.length ? '<span class="giu-ds">' + d.giuDs.map(function (g) {
        return '<span><b>' + esc(g.ten) + '</b>' + (g.kh ? ' (cho ' + esc(g.kh) + ')' : '') + ' · ' + so(g.sl) + ' ' + esc(g.dv) + ' · ' + (g.loai === 'chua' ? 'chừa' + (g.tt === 'giu' && g.han ? ' tới ' + ngay(g.han).slice(0, 5) : ' (chờ duyệt)') : 'đơn') + ' ' + esc(g.don) + '</span>';
      }).join('') + '</span>' : '') + '</span></div>' : '';
    var tu = laNoiBo() && d && d.tong > 0 ? tuoiTon(d.nhap) : null;
    if (tu) giuDong = '<div class="tuoi-dong tuoi-' + tu.muc + '">' + ic('clock', 'ic-sm') + '<span>Nhập kho từ <b>' + tu.ngay + '</b> · đã tồn <b>' + tu.n + ' ngày</b> · ' + tu.ten +
      (d.loNhap && d.loNhap.length > 1 ? '<br><small>Các lô còn trong kho: ' + d.loNhap.map(function (l) { return so(l.sl) + ' ' + esc(d.dvt || '') + ' nhập ' + l.ngay.slice(8, 10) + '/' + l.ngay.slice(5, 7) + (l.cu ? ' (hàng cũ)' : ''); }).join(' · ') + '</small>' : '') + '</span></div>' + giuDong;
    if (laNoiBo() && d && d.choTru) giuDong = '<div class="dc-dong">⏳ <span>Vừa xuất <b>' + soTon(d.choTru, d, true) + '</b>, Sheet Tồn kho chưa trừ – app đã trừ sẵn.</span></div>' + giuDong;
    if (laNoiBo() && d && d.dc) giuDong = '<div class="dc-dong">⚖️ <span>Đã sửa tồn theo kiểm kho: phần mềm ' + so(d.dc.pm) + ', lệch <b>' + (d.dc.lech > 0 ? '+' : '') + so(d.dc.lech) + '</b> ' + esc(d.dvt || '') + ' · ' + esc(d.dc.lyDo) + (d.dc.ghiChu ? ' – ' + esc(d.dc.ghiChu) : '') + ' <small>(' + esc(d.dc.nguoi) + ', ' + gioNgay(d.dc.luc) + ')</small></span></div>' + giuDong;
    if (!d || d.tong <= 0) return '<div class="ton-lon cho"><span class="cham"></span><div><b>Hết hàng' + (d && d.giu ? ' (đã giữ hết cho đơn)' : '') + '</b><small>Liên hệ để đặt hàng / hỏi ngày về</small></div></div>' + giuDong + gio;
    // Dòng lớn: lượng có sẵn (hoặc mai có / chờ hàng nếu kho gần không còn).
    var t = tierChinh(d), so1 = d.tier[t];
    var html = '<div class="ton-lon ' + t + '"><span class="cham"></span><div><b>' + soTon(so1, d) + '</b><small>' + TEN_TIER[t] +
      (d.m2 && !(laKhach() && so1 > NGUONG) ? ' · ≈ ' + so(Math.round(so1 * d.m2 * 10) / 10) + ' m²' : '') +
      (d.vt ? ' · ' + d.vt + ' viên/thùng' : '') + '</small></div></div>';
    var khac = ['nhanh', 'mai', 'cho'].filter(function (x) { return x !== t && d.tier[x] > 0; });
    if (khac.length) html += '<div class="tier">' + khac.map(function (x) {
      return '<span class="ton ' + x + '">' + TEN_TIER[x] + ': ' + soTon(d.tier[x], d, true) + '</span>';
    }).join('') + '</div>';
    // Tên kho, số lô: máy chủ chỉ gửi cho nhân viên/quản trị.
    if (laNoiBo() && d.kho && d.kho.length) html += '<div class="kho-ds">' + d.kho.map(function (k) {
      return '<div class="kho"><div class="kho-dong"><span>' + ic('box', 'ic-sm') + esc(k.ten) + '</span><span>' + soTon(k.tong, d, true) + '</span></div>' +
        (k.lo && k.lo.length ? '<div class="lo">' + k.lo.map(function (l) { return (l.so ? 'Lô ' + esc(l.so) : 'Lô') + ': ' + so(l.sl) + (l.ngay ? ' (nhập ' + l.ngay.slice(8, 10) + '/' + l.ngay.slice(5, 7) + ')' : ''); }).join(' · ') + '</div>' : '') + '</div>';
    }).join('') + '</div>';
    return html + giuDong + gio;
  }
  function gioNgay(iso) {
    var d = new Date(iso);
    if (isNaN(d)) return '';
    return ('0' + d.getHours()).slice(-2) + ':' + ('0' + d.getMinutes()).slice(-2) + ' ' + ngay(iso).slice(0, 5);
  }
  // Link gửi khách: trang chỉ xem 1 sản phẩm, liên hệ = người gửi (nhân viên: SĐT của mình; đại lý: cửa hàng của đại lý).
  function linkGuiKhach(ma) {
    var c = cfgAnh(), so1 = String(c.sdtCH || '').split('/')[0].replace(/[^\d]/g, '');
    return location.origin + location.pathname + '#xem=' + encodeURIComponent(ma) + (c.tenCH ? '&ch=' + encodeURIComponent(c.tenCH) : '') + (so1 ? '&dt=' + so1 : '');
  }
  function baoGia(p) {
    // Báo giá gửi khách: chỉ giá niêm yết, không lộ giá đại lý.
    var c = cfgAnh();
    return [p._ten + ' (mã ' + p.ma + ')', p.hang ? 'Hãng: ' + tenHang(p.hang) : '', p._kc ? 'Quy cách: ' + p._kc : '',
      'Giá niêm yết: ' + (p.ny > 0 ? tien(p.ny) + (p.dvt ? '/' + p.dvt : '') : 'liên hệ'), 'Xem hình ảnh: ' + linkGuiKhach(p.ma),
      [c.tenCH, c.sdtCH].filter(String).join(' · ')].filter(String).join('\n');
  }
  function chep(txt, xong) {
    var ok = function () { if (xong) xong(); };
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(txt).then(ok, function () { chepCu(txt); ok(); });
    else { chepCu(txt); ok(); }
  }
  function chepCu(txt) {
    var t = document.createElement('textarea'); t.value = txt; t.style.position = 'fixed'; t.style.opacity = '0';
    document.body.appendChild(t); t.select(); try { document.execCommand('copy'); } catch (e) { } t.remove();
  }

  // ---------- Bảng lọc ----------
  function moLoc() {
    var coSo = timKiem(dsCoSo(), S.q), html = dauSheet('Lọc & sắp xếp') + '<div class="sh-body">', co = 0;
    html += '<div class="loc-nhom"><div class="sec">Sắp xếp</div><div class="chips wrap">' + dsSapXep().map(function (o) {
      return '<button type="button" class="chip' + (S.sort === o[0] ? ' on' : '') + '" data-sort="' + o[0] + '">' + o[1] + '</button>';
    }).join('') + '</div></div>';
    COT_LOC.forEach(function (c) {
      var dem = {};
      coSo.forEach(function (p) { giaTriCot(p, c[0]).forEach(function (v) { dem[v] = (dem[v] || 0) + 1; }); });
      var ds = Object.keys(dem).sort(function (a, b) { return a.localeCompare(b, 'vi', { numeric: true }); });
      if (ds.length < 2 && !S.loc[c[0]]) return;
      co++;
      html += '<div class="loc-nhom"><div class="sec">' + c[1] + '</div><div class="chips wrap">' +
        '<button type="button" class="chip' + (S.loc[c[0]] ? '' : ' on') + '" data-loc="' + c[0] + '" data-v="">Tất cả</button>' +
        ds.map(function (v) { return '<button type="button" class="chip' + (S.loc[c[0]] === v ? ' on' : '') + '" data-loc="' + c[0] + '" data-v="' + esc(v) + '">' + esc(v) + ' <small>' + dem[v] + '</small></button>'; }).join('') +
        '</div></div>';
    });
    if (!co) html += '<p class="mo" style="margin-top:14px">Nhóm này chưa có thông tin để lọc thêm (Màu, Công năng…).</p>';
    html += '</div><div class="sh-foot"><button type="button" class="btn btn-vien" data-act="xoa-loc">Bỏ lọc</button><button type="button" class="btn btn-chinh" data-act="dong">Xem ' + dsHienThi().length + ' sản phẩm</button></div>';
    var cuon = $('sheet').getAttribute('data-loai') === 'loc' ? $('sheet').scrollTop : 0;
    moSheet(html, 'loc');
    $('sheet').scrollTop = cuon;
  }

  // ---------- Quản lý tài khoản (chỉ admin; máy chủ kiểm tra lại) ----------
  var dsUser = [];
  function moQuanLy() {
    moSheet(dauSheet('Quản lý tài khoản') + '<div class="sh-body">' + khungTai() + '</div>', 'user');
    api('listUsers').then(function (res) {
      if (!res || res.status !== 'ok') throw new Error((res && res.msg) || 'lỗi');
      dsUser = res.data || [];
      veQuanLy();
    }).catch(function (e) { $('sheet').querySelector('.sh-body').innerHTML = '<div class="trong">' + esc(loiDeHieu(e)) + '</div>'; });
  }
  function veQuanLy() {
    var b = $('sheet').querySelector('.sh-body');
    if (!b) return;
    b.innerHTML = '<button type="button" class="btn btn-chinh" data-act="user-moi">' + ic('plus') + 'Thêm tài khoản</button><div class="sec">' + dsUser.length + ' tài khoản</div><div class="u-ds">' +
      dsUser.map(function (u, i) {
        return '<button type="button" class="u-dong" data-user="' + i + '"><span><b>' + esc(u.ten || u.username) + '</b><small>' + esc(u.username) + (u.tenCty ? ' · ' + esc(u.tenCty) : '') + (u.khoa ? ' · đã khóa' : '') + '</small></span><span class="vt vt-' + u.role + '">' + (TEN_VT[u.role] || '?') + '</span></button>';
      }).join('') + '</div>';
  }
  function formUser(u) {
    var moi = !u; u = u || { role: 'khachhang' };
    var b = $('sheet').querySelector('.sh-body');
    b.innerHTML = '<form class="form" id="f-user">' +
      '<label>Username<input name="username" required value="' + esc(u.username || '') + '"' + (moi ? '' : ' readonly') + ' autocapitalize="none" placeholder="dl_minhphat"></label>' +
      '<label>Họ tên<input name="ten" value="' + esc(u.ten || '') + '"></label>' +
      '<div class="hang2"><label>Vai trò<select name="role">' + ['khachhang', 'nv', 'admin'].map(function (r) { return '<option value="' + r + '"' + (u.role === r ? ' selected' : '') + '>' + TEN_VT[r] + '</option>'; }).join('') + '</select></label>' +
      '<label>Mật khẩu ' + (moi ? '' : '(trống = giữ nguyên)') + '<input name="password" type="text" autocomplete="new-password"' + (moi ? ' required minlength="6"' : '') + '></label></div>' +
      '<label>Tên công ty / cửa hàng<input name="tenCty" value="' + esc(u.tenCty || '') + '"></label>' +
      '<div class="hang2"><label>SĐT<input name="sdt" value="' + esc(u.sdt || '') + '" inputmode="tel"></label><label>Địa chỉ<input name="diaChi" value="' + esc(u.diaChi || '') + '"></label></div>' +
      '<label class="ck"><input type="checkbox" name="khoa"' + (u.khoa ? ' checked' : '') + '> Khóa tài khoản (không đăng nhập được)</label>' +
      '<div style="display:flex;gap:8px;margin-top:14px"><button type="button" class="btn btn-vien" data-act="user-ds">Danh sách</button><button type="submit" class="btn btn-chinh">Lưu</button></div></form>';
    $('f-user').addEventListener('submit', function (e) {
      e.preventDefault();
      var f = e.target, nut = f.querySelector('[type=submit]'), d = {};
      ['username', 'ten', 'role', 'password', 'tenCty', 'sdt', 'diaChi'].forEach(function (k) { d[k] = f.elements[k].value.trim(); });
      d.khoa = f.elements.khoa.checked;
      nut.disabled = true; nut.textContent = 'Đang lưu…';
      api('luuUser', d, true).then(function (res) {
        if (!res || res.status !== 'ok') throw new Error((res && res.msg) || 'lỗi');
        toast(res.msg || 'Đã lưu'); moQuanLy();
      }).catch(function (err) { nut.disabled = false; nut.textContent = 'Lưu'; toast('Không lưu được: ' + loiDeHieu(err)); });
    });
  }

  // ---------- Đăng nhập / đăng xuất ----------
  function hienDangNhap() {
    $('app').hidden = true; $('login').hidden = false; dongSheet(true); $('acct-menu').hidden = true;
    $('login-err').textContent = '';
    setTimeout(function () { $('inp-user').focus(); }, 50);
  }
  function hienApp() {
    $('login').hidden = true; $('app').hidden = false;
    $('demo-bar').hidden = !DEMO;
    S.nhom = null; // buộc vẽ lại theo địa chỉ hiện tại
    theoHash(); taiDuLieu();
  }
  function dangNhap(e) {
    e.preventDefault();
    var u = $('inp-user').value.trim(), pw = $('inp-pass').value, nut = $('btn-login');
    if (!u || !pw) { $('login-err').textContent = 'Nhập tài khoản và mật khẩu.'; return; }
    nut.disabled = true; nut.textContent = 'Đang đăng nhập…'; $('login-err').textContent = '';
    api('login', { username: u, password: pw }, true).then(function (res) {
      if (!res || res.status !== 'ok') throw new Error((res && res.msg) || 'Đăng nhập thất bại');
      S.sess = { token: res.token, role: res.role, username: res.username, name: res.name, tenCty: res.tenCty, sdt: res.sdt || '', diaChi: res.diaChi || '' };
      LS.set('sess', S.sess); S.ton = null; S.tonLoi = '';
      $('inp-pass').value = '';
      hienApp();
      toast('Xin chào ' + (res.name || res.username));
    }).catch(function (err) {
      $('login-err').textContent = loiDeHieu(err);
    }).then(function () { nut.disabled = false; nut.textContent = 'Đăng nhập'; });
  }
  function xoaPhien() {
    ['admin', 'nv', 'khachhang'].forEach(function (r) { LS.del('gia_' + r); LS.del('demo_gia_' + r); });
    LS.del('sess'); S.sess = null; S.ton = null; S.tonLoi = '';
  }
  function dangXuat() {
    if (S.sess && !DEMO) api('logout').catch(function () { });
    xoaPhien();
    toast('Đã đăng xuất');
    hienApp();
  }
  function hetPhien() { xoaPhien(); toast('Phiên đăng nhập đã hết hạn, vui lòng đăng nhập lại.'); hienDangNhap(); }

  function moMenu() {
    var m = $('acct-menu');
    if (!m.hidden) { m.hidden = true; return; }
    var s = S.sess;
    if (!s) return;
    m.innerHTML = '<div class="who"><b>' + esc(s.name || s.username) + '</b>' + TEN_VT[s.role] + (s.tenCty ? ' · ' + esc(s.tenCty) : '') + '</div>' +
      (s.role === 'admin' || s.role === 'nv' ? '<button type="button" data-act="mo-quan-tri">' + ic('grid') + 'Trang quản trị<small class="mn-phu">đơn hàng · in tem · tài khoản · tồn kho</small></button>' : '') +
      '<button type="button" data-act="gio-hang">' + ic('cart') + 'Giỏ hàng & đơn của tôi' + (S.gio.length ? ' (' + S.gio.length + ' mã)' : '') + '</button>' +
      (s.role === 'khachhang' ? '<button type="button" data-act="gio-tem">' + ic('tag') + 'Giỏ in tem giá' + (S.gioTem.length ? ' (' + S.gioTem.length + ' mã)' : '') + '</button>' : '') +
      '<button type="button" data-act="gio-anh">' + ic('anh') + 'Giỏ ảnh gửi khách' + (S.gioAnh.length ? ' (' + S.gioAnh.length + ' mã)' : '') + '</button>' +
      '<button type="button" data-act="thu-lai">' + ic('refresh') + 'Tải lại dữ liệu</button>' +
      '<button type="button" data-act="dang-xuat">' + ic('logout') + 'Đăng xuất</button>';
    m.hidden = false;
  }

  // ============================================================
  // GIỎ HÀNG + ĐƠN HÀNG (GĐ1): đại lý chọn mã -> gửi đơn -> quản trị duyệt trên trang quản trị.
  // Giỏ chỉ lưu trên máy. Giá + thành tiền hiện ở đây chỉ để xem trước: máy chủ tự tính lại khi gửi.
  // ============================================================
  var TEN_TT = { moi: 'Chờ duyệt', giu: 'Đang chừa hàng', xacnhan: 'Đã xác nhận', danggiao: 'Đang giao', dagiao: 'Đã giao', huy: 'Đã hủy', tuchoi: 'Từ chối' };
  S.gio = LS.get('giohang') || [];      // [{ma, sl}]  sl = số thùng (gạch tính m²) hoặc số đơn vị
  function luuGio() { LS.set('giohang', S.gio); }
  // Chừa hàng (GĐ2): lựa chọn số ngày + % cọc do công ty cài trong Sheet ("Cài đặt chừa hàng").
  S.chuaCfg = [{ ngay: 3, coc: 0 }, { ngay: 5, coc: 0 }, { ngay: 7, coc: 10 }, { ngay: 10, coc: 10 }, { ngay: 15, coc: 20 }, { ngay: 30, coc: 30 }];
  function cocDuKien(tong, n) { var c = S.chuaCfg.filter(function (x) { return x.ngay === n; })[0]; return c && c.coc ? { pc: c.coc, tien: Math.round(tong * c.coc / 100 / 1000) * 1000 } : { pc: 0, tien: 0 }; }
  function conLai(iso) { // "còn 3 ngày" / "hết hạn hôm nay" / "đã hết hạn"
    var h = new Date(iso).getTime() - Date.now(); if (isNaN(h)) return '';
    if (h < 0) return 'đã hết hạn';
    var n = Math.floor(h / 86400000); return n < 1 ? 'hết hạn hôm nay' : 'còn ' + n + ' ngày';
  }
  // Đơn chừa lấy dần: "Đã lấy 30/50 thùng, còn 20" (nhiều mã khác đơn vị -> đếm theo đợt)
  function tomTatDot(d) {
    if (!d.dot || !d.dot.length) return '';
    var dv = {}, dat = 0, lay = 0; d.items.forEach(function (x) { dv[x.dv] = 1; dat += Number(x.sl) || 0; lay += x.xuat || 0; });
    var con = Math.round((dat - lay) * 1000) / 1000, u = Object.keys(dv);
    if (con <= 0) return 'Đã lấy đủ · ' + d.dot.length + ' đợt';
    return u.length === 1 ? 'Đã lấy ' + so(Math.round(lay * 1000) / 1000) + '/' + so(Math.round(dat * 1000) / 1000) + ' ' + u[0] + ', còn ' + so(con) : 'Đã lấy ' + d.dot.length + ' đợt, còn ' + d.items.filter(function (x) { return x.sl > (x.xuat || 0); }).length + ' mã chưa đủ';
  }
  function htmlDotDon(d) { // các lần đã lấy hàng
    if (!d.dot || !d.dot.length) return '';
    return '<div class="dn-dot"><b>' + esc(tomTatDot(d)) + '</b>' + d.dot.map(function (p) {
      return '<div><span>' + esc(String(p.ngay).split('-').reverse().join('/')) + (p.nhan ? '<small>' + esc(p.nhan) + '</small>' : '') + '</span><span>' + p.items.map(function (x) { return (d.items.length > 1 ? esc(x.ma) + ': ' : '') + '<b>' + so(x.sl) + ' ' + esc(x.dv) + '</b>'; }).join('<br>') + '</span></div>';
    }).join('') + '</div>';
  }
  function htmlChuaDon(d) {
    if (d.loai !== 'chua') return '';
    var het = d.tt === 'giu' && d.han && new Date(d.han).getTime() < Date.now();
    var s = '<div class="chua-tt' + (het ? ' het' : '') + '">' + ic('lock', 'ic-sm') + '<span>' + (d.chuaCho ? 'Chừa cho: <b>' + esc(d.chuaCho) + '</b><br>' : '') + 'Chừa ' + d.soNgay + ' ngày';
    if (d.tt === 'giu' && d.han) s += ' · giữ tới <b>' + ngay(d.han).slice(0, 5) + '</b> (' + conLai(d.han) + ')';
    else if (d.tt === 'moi') s += ' · chờ công ty duyệt giữ hàng';
    s += (d.coc ? '<br>Đặt cọc ' + tien(d.coc) + (d.daCoc >= d.coc ? ' – <b>đã nhận cọc</b>' : d.daCoc ? ' – đã nhận ' + tien(d.daCoc) : ' – <b>chưa cọc</b>') : '') +
      (het ? '<br>Đã hết hạn – công ty sẽ liên hệ để gia hạn hoặc giao hàng' : '') + (d.xinGH ? '<br>Đã xin gia hạn thêm ' + d.xinGH + ' ngày – chờ duyệt' : '') + '</span></div>';
    if (d.tt === 'giu' && !d.xinGH) s += '<div class="chua-xin"><button type="button" class="btn btn-vien btn-nho" data-xin-mo="' + esc(d.ma) + '">Xin gia hạn</button></div>';
    return s;
  }
  function giaDon(p) { return p.dl > 0 ? p.dl : p.ny; }
  // Link video: YouTube (watch / youtu.be / shorts / live) và Google Drive phát ngay trong app; link khác mở tab mới.
  function nhungVideo(u) {
    u = String(u || '').trim(); var m;
    if ((m = u.match(/(?:youtu\.be\/|youtube\.com\/(?:watch\?(?:.*&)?v=|shorts\/|embed\/|live\/))([\w-]{11})/))) return { loai: 'yt', src: 'https://www.youtube.com/embed/' + m[1] + '?rel=0&playsinline=1&autoplay=1', mo: 'https://youtu.be/' + m[1], doc: /shorts\//.test(u) };
    if ((m = u.match(/drive\.google\.com\/(?:file\/d\/|open\?id=|uc\?(?:.*&)?id=)([-\w]{20,})/))) return { loai: 'drive', src: 'https://drive.google.com/file/d/' + m[1] + '/preview', mo: 'https://drive.google.com/file/d/' + m[1] + '/view' };
    return /^https?:\/\//i.test(u) ? { loai: 'khac', mo: u } : null;
  }
  function dsVideo(p) { return String((p && p.video) || '').split(/\s+/).map(nhungVideo).filter(Boolean); }
  function nutVideo(p) {
    var ds = dsVideo(p); if (!ds.length) return '';
    return ds.length === 1 ? '<button type="button" class="ct-video" data-act="xem-video" data-ma="' + esc(p.ma) + '">▶ Xem video sản phẩm</button>'
      : '<div class="ct-video-ds">' + ds.map(function (v, i) { return '<button type="button" class="ct-video" data-act="xem-video" data-ma="' + esc(p.ma) + '" data-vi="' + i + '">▶ Video ' + (i + 1) + '</button>'; }).join('') + '</div>';
  }
  function moVideo(ma, vi) {
    var p = S.byMa[ma], ds = dsVideo(p), i = Math.max(0, Math.min(ds.length - 1, Number(vi) || 0)), v = ds[i]; if (!v) return;
    if (v.loai === 'khac') { window.open(v.mo, '_blank', 'noopener'); return; }
    var cu = document.querySelector('.video-nen'); if (cu) cu.remove();
    var nen = document.createElement('div'); nen.className = 'video-nen';
    nen.innerHTML = (ds.length > 1 ? '<div class="video-so">Video ' + (i + 1) + ' / ' + ds.length + '</div>' : '') + '<div class="video-khung' + (v.doc ? ' doc' : '') + '"><iframe src="' + esc(v.src) + '" allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowfullscreen referrerpolicy="strict-origin-when-cross-origin"></iframe></div>' +
      '<div class="video-nut">' + (ds.length > 1 ? '<button type="button" class="btn btn-vien btn-nho" data-vi-di="' + ((i - 1 + ds.length) % ds.length) + '">‹ Trước</button>' : '') + '<a class="btn btn-vien btn-nho" href="' + esc(v.mo) + '" target="_blank" rel="noopener">Mở bằng ' + (v.loai === 'yt' ? 'YouTube' : 'Google Drive') + '</a><button type="button" class="btn btn-chinh btn-nho" data-dong-video="1">Đóng</button>' + (ds.length > 1 ? '<button type="button" class="btn btn-vien btn-nho" data-vi-di="' + ((i + 1) % ds.length) + '">Sau ›</button>' : '') + '</div>' +
      (v.loai === 'drive' ? '<p class="video-ghi">Không phát được? Link Drive phải chia sẻ "Bất kỳ ai có đường liên kết".</p>' : '');
    nen.addEventListener('click', function (e) { if (e.target.hasAttribute('data-vi-di')) { moVideo(ma, e.target.getAttribute('data-vi-di')); return; } if (e.target === nen || e.target.hasAttribute('data-dong-video')) nen.remove(); });
    document.body.appendChild(nen);
  }
  // Trọng lượng: gạch / ngói tính kg cho 1 thùng, hàng khác kg cho 1 đơn vị bán.
  function kgChu(p) { return p.kg > 0 ? so(p.kg) + ' kg / ' + donViDat(p) : ''; }
  function donViDat(p) { var qd = quyDoi(p); return qd && /^m(2|²)$/i.test(String(p.dvt || '').trim()) ? 'thùng' : (p.dvt || 'đơn vị'); }
  function tienDong(p, sl) {
    var qd = quyDoi(p), laM2 = qd && /^m(2|²)$/i.test(String(p.dvt || '').trim());
    var luong = laM2 ? sl * qd.m2 : sl;
    return { tien: Math.round(luong * giaDon(p)), qd: laM2 ? so(Math.round(luong * 100) / 100) + ' m²' : '' };
  }
  function htmlDatHang(p) {
    var co = S.gio.filter(function (x) { return x.ma === p.ma; })[0];
    return '<div class="sec">Đặt hàng</div><div class="box"><div class="quydoi"><span>Số lượng</span>' +
      '<input id="dh-sl" type="number" inputmode="decimal" min="0" step="1" value="' + (co ? co.sl : '') + '" placeholder="0"><span>' + esc(donViDat(p)) + '</span>' +
      '<button type="button" class="btn btn-chinh btn-nho" data-act="them-gio" data-ma="' + esc(p.ma) + '">' + ic('cart', 'ic-sm') + (co ? 'Cập nhật giỏ' : 'Thêm vào giỏ') + '</button></div>' +
      '<div class="quydoi-kq" id="dh-kq">' + (giaDon(p) > 0 ? 'Đơn giá ' + tien(giaDon(p)) + (p.dvt ? '/' + esc(p.dvt) : '') : 'Chưa có giá – công ty sẽ báo giá khi duyệt đơn') + '</div></div>';
  }
  function themGio(ma, sl) {
    sl = Math.round(Number(sl) * 100) / 100;
    var it = S.gio.filter(function (x) { return x.ma === ma; })[0];
    if (!(sl > 0)) { if (it) S.gio.splice(S.gio.indexOf(it), 1); }
    else if (it) it.sl = sl; else S.gio.push({ ma: ma, sl: sl });
    luuGio(); veTopbar();
  }
  function tongGio() { return S.gio.reduce(function (t, it) { var p = S.byMa[it.ma]; return t + (p ? tienDong(p, it.sl).tien : 0); }, 0); }

  // Thẻ trong giỏ: gio = đang chọn hàng · dang = đơn đang xử lý / đang giữ hàng · xong = lịch sử (đã giao, hủy, từ chối)
  var TT_DANG = { moi: 1, giu: 1, xacnhan: 1, danggiao: 1 };
  S.gioTab = 'gio'; S.donToi = null; S.donMo = '';
  function theGio() {
    var dang = S.donToi ? S.donToi.filter(function (d) { return TT_DANG[d.tt]; }).length : '', xong = S.donToi ? S.donToi.length - dang : '';
    return '<div class="gio-tab">' + [['gio', 'Giỏ hàng', S.gio.length], ['dang', 'Đang xử lý', dang], ['xong', 'Lịch sử', xong]].map(function (t) {
      return '<button type="button" class="' + (S.gioTab === t[0] ? 'on' : '') + '" data-gio-tab="' + t[0] + '">' + t[1] + (t[2] !== '' && t[2] !== 0 ? '<i>' + t[2] + '</i>' : '') + '</button>';
    }).join('') + '</div>';
  }
  function taiDonToi(ve) {
    if (S.dangTaiDon) return; S.dangTaiDon = true;
    return api('donCuaToi').then(function (res) {
      S.dangTaiDon = false;
      if (!res || res.status !== 'ok') throw new Error((res && res.msg) || 'lỗi');
      if (res.chuaCfg && res.chuaCfg.length) S.chuaCfg = res.chuaCfg;
      S.donToi = res.data || [];
      if (ve && !$('sheet').hidden && $('sheet').getAttribute('data-loai') === 'gio') moGioHang();
    }).catch(function (e) { S.dangTaiDon = false; S.donToiLoi = loiDeHieu(e); if (ve && $('sheet').getAttribute('data-loai') === 'gio') moGioHang(); });
  }
  function dongDon(d) {
    var mo = S.donMo === d.ma, het = d.tt === 'giu' && d.han && new Date(d.han).getTime() < Date.now();
    var phu = gioNgay(d.ngay) + ' · ' + d.items.length + ' mã' + (d.loai === 'chua' ? (d.chuaCho ? ' · ' + esc(d.chuaCho) : '') + ' · ' + (d.tt === 'giu' && d.han ? 'giữ tới ' + ngay(d.han).slice(0, 5) + ' (' + conLai(d.han) + ')' : 'chừa ' + d.soNgay + ' ngày') : '') + (tomTatDot(d) ? '<br><b class="dn-lay">' + esc(tomTatDot(d)) + '</b>' : '');
    var h = '<div class="dn' + (mo ? ' mo-ra' : '') + (het ? ' het' : '') + '"><button type="button" class="dn-dau" data-dn="' + esc(d.ma) + '">' +
      '<span class="dn-trai"><span class="dn-ma">' + esc(d.ma) + (d.loai === 'chua' ? ' ' + ic('lock', 'ic-xs') : '') + '</span><small>' + phu + '</small></span>' +
      '<span class="dn-phai"><b>' + tien(d.tong) + '</b><span class="tt tt-' + d.tt + '">' + (TEN_TT[d.tt] || d.tt) + '</span></span></button>';
    if (mo) {
      h += '<div class="dn-ct">' + htmlChuaDon(d) +
        '<div class="dn-hang">' + d.items.map(function (x) {
          return '<div><span>' + esc(x.ten || x.ma) + '<small>' + esc(x.ma) + '</small></span><b>' + so(x.sl) + ' ' + esc(x.dv) + (x.qd ? '<small>' + esc(x.qd) + '</small>' : '') + (x.xuat && x.xuat < x.sl ? '<small>đã lấy ' + so(x.xuat) + ', còn ' + so(Math.round((x.sl - x.xuat) * 1000) / 1000) + '</small>' : '') + '</b></div>';
        }).join('') + '</div>' + htmlDotDon(d) +
        '<div class="dn-chan"><small>' + esc(d.hinhThuc) + (d.ngayCan ? ' · cần ' + esc(d.ngayCan) : '') + '</small><span>' +
        (d.tt === 'moi' ? '<button type="button" class="btn btn-vien btn-nho" data-huy-don="' + esc(d.ma) + '">Hủy đơn</button>' : '') +
        '<button type="button" class="btn btn-vien btn-nho" data-dat-lai="' + esc(d.ma) + '">' + ic('cart', 'ic-sm') + 'Đặt lại</button></span></div></div>';
    }
    return h + '</div>';
  }
  function moGioHang(tab) {
    if (tab) S.gioTab = tab;
    if ($('sheet').hidden || $('sheet').getAttribute('data-loai') !== 'gio') { S.donToi = null; S.donToiLoi = ''; }
    if (S.donToi === null && !S.donToiLoi) taiDonToi(true);
    var s = S.sess || {}, f = LS.get('don_nhap') || {};
    var html = dauSheet('Giỏ hàng & đơn') + theGio() + '<div class="sh-body">';
    if (S.gioTab !== 'gio') {
      var ds = (S.donToi || []).filter(function (d) { return S.gioTab === 'dang' ? TT_DANG[d.tt] : !TT_DANG[d.tt]; });
      html += !S.donToi ? (S.donToiLoi ? '<div class="trong">' + esc(S.donToiLoi) + '</div>' : khungTai()) : !ds.length ?
        '<div class="trong">' + ic('don') + '<b>' + (S.gioTab === 'dang' ? 'Không có đơn đang xử lý' : 'Chưa có đơn cũ') + '</b>' + (S.gioTab === 'dang' ? 'Đơn chờ duyệt, đang chừa hàng, đang giao sẽ hiện ở đây.' : 'Đơn đã giao, đã hủy sẽ hiện ở đây.') + '</div>' :
        '<div class="dn-ds">' + ds.map(dongDon).join('') + '</div>';
      html += '</div>';
      var cuon0 = $('sheet').getAttribute('data-loai') === 'gio' ? $('sheet').scrollTop : 0;
      moSheet(html, 'gio'); $('sheet').scrollTop = cuon0;
      return;
    }
    if (!S.gio.length) html += '<div class="trong">' + ic('cart') + '<b>Giỏ hàng trống</b>Mở sản phẩm → nhập số lượng → "Thêm vào giỏ".</div>';
    else {
      html += '<div class="tem-ds">' + S.gio.map(function (it, i) {
        var p = S.byMa[it.ma], t = p ? tienDong(p, it.sl) : { tien: 0, qd: '' };
        return '<div class="tem-dong"><div class="tem-dong-ten"><b>' + esc(p ? p._ten : it.ma) + '</b><small>' + esc(it.ma) + (p && giaDon(p) ? ' · ' + tien(giaDon(p)) + (p.dvt ? '/' + esc(p.dvt) : '') : '') + '</small>' +
          ' <small class="gio-tt">= ' + (t.tien ? tien(t.tien) : 'Chờ báo giá') + (t.qd ? ' · ' + t.qd : '') + '</small></div>' +
          '<div class="tem-sl"><button type="button" data-gio-sl="' + i + '" data-d="-1" aria-label="Bớt">−</button><input class="gio-o" inputmode="decimal" data-gio-o="' + i + '" value="' + it.sl + '"><button type="button" data-gio-sl="' + i + '" data-d="1" aria-label="Thêm">＋</button></div>' +
          '<span class="gio-dv">' + esc(p ? donViDat(p) : '') + '</span></div>';
      }).join('') + '</div>';
      html += '<p class="mo gio-ghi">Giá đại lý của tài khoản · công ty xác nhận lại khi duyệt đơn.</p>';
      var chua = f.loai === 'chua', nNgay = Number(f.soNgay) || (S.chuaCfg[0] || {}).ngay || 3, coc = cocDuKien(tongGio(), nNgay);
      html += '<div class="sec">Loại đơn</div><div class="chips">' +
        [['', 'Đặt hàng'], ['chua', 'Chừa hàng (giữ hàng)']].map(function (h) { return '<button type="button" class="chip' + ((f.loai || '') === h[0] ? ' on' : '') + '" data-don-loai="' + h[0] + '">' + h[1] + '</button>'; }).join('') + '</div>';
      if (chua) html += '<div class="chua-box"><div class="mo">Giữ hàng trong:</div><div class="chips">' + S.chuaCfg.map(function (c) {
          return '<button type="button" class="chip' + (c.ngay === nNgay ? ' on' : '') + '" data-don-ngay="' + c.ngay + '">' + c.ngay + ' ngày' + (c.coc ? ' <small>cọc ' + c.coc + '%</small>' : '') + '</button>'; }).join('') + '</div>' +
        '<label class="chua-ten">Chừa cho khách nào? <small class="mo">(không bắt buộc)</small><input data-don="chuaCho" value="' + esc(f.chuaCho || '') + '" placeholder="Vd: Anh Tâm – công trình Bình Khánh" autocomplete="off"></label>' +
        '<p class="chua-coc">' + (coc.tien ? 'Cần đặt cọc ' + coc.pc + '% ≈ <b>' + tien(coc.tien) + '</b>' : 'Không cần đặt cọc') + '</p>' +
        '<p class="mo">Gửi xong là số hàng được giữ ngay (khách khác không đặt trùng). Hiển Nga duyệt rồi mới tính ngày giữ; từ chối / hủy thì hàng trả lại. Gần hết hạn có thể xin gia hạn trong "Đơn của tôi".</p></div>';
      html += '<div class="sec">Giao hàng</div><div class="chips">' +
        [['giao', 'Giao tận nơi'], ['nhan', 'Nhận tại kho']].map(function (h) { return '<button type="button" class="chip' + ((f.hinhThuc || 'giao') === h[0] ? ' on' : '') + '" data-don-ht="' + h[0] + '">' + h[1] + '</button>'; }).join('') + '</div>' +
        '<div class="form" style="margin-top:10px"><label>Tên cửa hàng / người nhận<input data-don="tenKH" value="' + esc(f.tenKH != null ? f.tenKH : (s.tenCty || s.name || '')) + '"></label>' +
        '<div class="hang2"><label>Số điện thoại<input data-don="sdt" inputmode="tel" value="' + esc(f.sdt != null ? f.sdt : (s.sdt || '')) + '"></label><label>Ngày cần hàng<input type="date" data-don="ngayCan" value="' + esc(f.ngayCan || '') + '"></label></div>' +
        ((f.hinhThuc || 'giao') === 'giao' ? '<label>Địa chỉ giao<input data-don="diaChi" value="' + esc(f.diaChi != null ? f.diaChi : (s.diaChi || '')) + '"></label>' : '') +
        '<label>Ghi chú<input data-don="ghiChu" value="' + esc(f.ghiChu || '') + '" placeholder="Giao buổi sáng, gọi trước…"></label></div>';
    }
    html += '</div>' + (S.gio.length ? '<div class="sh-foot"><div class="gio-chot"><small>' + S.gio.length + ' mã' + (function () { var kg = 0; S.gio.forEach(function (it) { var p = S.byMa[it.ma]; if (p && p.kg > 0) kg += p.kg * (Number(it.sl) || 0); }); return kg ? ' · ≈ ' + so(Math.round(kg)) + ' kg' : ''; })() + '</small><b>' + tien(tongGio()) + '</b></div>' +
      '<button type="button" class="btn btn-chinh" data-act="gui-don">' + ((LS.get('don_nhap') || {}).loai === 'chua' ? 'Gửi yêu cầu chừa' : 'Gửi đơn') + '</button></div>' : '');
    var cuon = $('sheet').getAttribute('data-loai') === 'gio' ? $('sheet').scrollTop : 0;
    moSheet(html, 'gio');
    $('sheet').scrollTop = cuon;
  }
  function guiDon(nut) {
    var f = LS.get('don_nhap') || {}, s = S.sess || {};
    var d = { items: S.gio.map(function (x) { return { ma: x.ma, sl: x.sl }; }), hinhThuc: f.hinhThuc || 'giao',
      tenKH: f.tenKH != null ? f.tenKH : (s.tenCty || s.name || ''), sdt: f.sdt != null ? f.sdt : (s.sdt || ''),
      diaChi: f.diaChi != null ? f.diaChi : (s.diaChi || ''), ngayCan: f.ngayCan || '', ghiChu: f.ghiChu || '',
      loai: f.loai === 'chua' ? 'chua' : '', soNgay: f.loai === 'chua' ? (Number(f.soNgay) || (S.chuaCfg[0] || {}).ngay || 3) : 0, chuaCho: f.loai === 'chua' ? String(f.chuaCho || '').trim() : '' };
    if (d.hinhThuc === 'giao' && !String(d.diaChi).trim()) { toast('Nhập địa chỉ giao hàng'); return; }
    nut.disabled = true; nut.textContent = 'Đang gửi…';
    api('taoDon', d, true).then(function (res) {
      if (!res || res.status !== 'ok') throw new Error((res && res.msg) || 'lỗi');
      S.gio = []; luuGio(); LS.set('don_nhap', { hinhThuc: d.hinhThuc, tenKH: d.tenKH, sdt: d.sdt, diaChi: d.diaChi });
      veTopbar(); toast((d.loai ? 'Đã gửi yêu cầu chừa hàng ' : 'Đã gửi đơn ') + res.ma + ' – công ty sẽ xác nhận sớm'); S.donMo = res.ma; moDonCuaToi();
    }).catch(function (e) { nut.disabled = false; nut.textContent = d.loai ? 'Gửi yêu cầu chừa' : 'Gửi đơn'; toast('Chưa gửi được: ' + loiDeHieu(e)); });
  }
  function moDonCuaToi() { S.donToi = null; S.donToiLoi = ''; moGioHang('dang'); }
  function moDonCuaToiCu() {
    moSheet(dauSheet('Đơn của tôi') + '<div class="sh-body">' + khungTai() + '</div>', 'don');
    api('donCuaToi').then(function (res) {
      if (!res || res.status !== 'ok') throw new Error((res && res.msg) || 'lỗi');
      if (res.chuaCfg && res.chuaCfg.length) S.chuaCfg = res.chuaCfg;
      var b = $('sheet').querySelector('.sh-body'); if (!b) return;
      b.innerHTML = !res.data.length ? '<div class="trong">' + ic('don') + '<b>Chưa có đơn nào</b>Đơn đã gửi sẽ hiện ở đây kèm trạng thái.</div>' :
        res.data.map(function (d) {
          return '<div class="don-the"><div class="don-dau"><b>' + esc(d.ma) + '</b><span class="tt tt-' + d.tt + '">' + (TEN_TT[d.tt] || d.tt) + '</span></div>' +
            '<div class="mo">' + gioNgay(d.ngay) + ' · ' + esc(d.hinhThuc) + (d.ngayCan ? ' · cần ' + esc(d.ngayCan) : '') + '</div>' +
            htmlChuaDon(d) +
            '<div class="don-hang">' + d.items.map(function (x) { return esc(x.ma) + ' × ' + so(x.sl) + ' ' + esc(x.dv) + (x.qd ? ' (' + esc(x.qd) + ')' : ''); }).join('<br>') + '</div>' +
            '<div class="don-cuoi"><b>' + tien(d.tong) + '</b>' + (d.tt === 'moi' ? '<button type="button" class="btn btn-vien btn-nho" data-huy-don="' + esc(d.ma) + '">Hủy đơn</button>' : '') + '</div></div>';
        }).join('');
    }).catch(function (e) { var b = $('sheet').querySelector('.sh-body'); if (b) b.innerHTML = '<div class="trong">' + esc(loiDeHieu(e)) + '</div>'; });
  }

  // ============================================================
  // GIỎ ẢNH (theo mô tả Sales Tool): nhiều sản phẩm × 1 ảnh/sản phẩm → ảnh có dải mã · kích thước · giá ở đáy
  // → gửi Zalo theo ĐỢT (tối đa 10 ảnh và ~20 MB/đợt). Điện thoại: chuẩn bị NGẦM đợt kế tiếp để bấm là mở
  // bảng chia sẻ ngay (trình duyệt chỉ cho share() trong lúc chạm). Máy tính: copy từng ảnh rồi Ctrl+V vào Zalo.
  // Đối tượng nhận: Khách lẻ (chỉ giá niêm yết) / Đại lý (thêm giá ĐL – chỉ nhân viên, quản trị).
  // Đối tượng KHÔNG lưu giữa các lần mở (tránh lỡ gửi giá đại lý cho khách lẻ). Chất lượng thì nhớ.
  // ============================================================
  var GA_TOI_DA = 100, GA_LUOT_MAC_DINH = 10, GA_MB = 20, GA_LUONG = 3;
  S.gioAnh = LS.get('gioanh') || [];
  var GA = { tienDo: 0, luot: GA_LUOT_MAC_DINH, cache: {}, san: null, hen: null, vong: 0, dt: 'le', cl: LS.get('ga_cl') || 'chuan', taiVe: null };
  S.anhCfg = LS.get('anhcfg') || {};
  function laNoiBoAnh() { return S.sess && (S.sess.role === 'admin' || S.sess.role === 'nv'); }
  function laDienThoai() {
    try { return !!(navigator.share && navigator.canShare && navigator.canShare({ files: [new File([new Blob(['x'], { type: 'image/jpeg' })], 'a.jpg', { type: 'image/jpeg' })] })); } catch (e) { return false; }
  }
  // SĐT trong tab Users có thể bị Sheet làm mất số 0 đầu (939…) hoặc ghi nhiều số "939008123/0917774765" -> sửa lại, tối đa 2 số.
  function sdtTK(v) { return String(v || '').split(/[\/,;|]+|\s{2,}/).map(function (x) { x = x.replace(/[^\d]/g, ''); return x.length === 9 && /^[235789]/.test(x) ? '0' + x : x; }).filter(function (x) { return /^0\d{9,10}$/.test(x); }).slice(0, 2).join(' / '); }
  function cfgAnh() { // chân ảnh: tên + SĐT người gửi. Nhân viên = SĐT tài khoản nhân viên; đại lý = cửa hàng của đại lý (không lộ Hiển Nga); khách = SĐT công ty
    var c = S.anhCfg, s = S.sess, vai = s ? s.role + '|' + s.username : 'khach';
    if (c.vai !== vai || c.pb !== 2) {
      var tenCty = CFG.LIEN_HE_TEN || CFG.TEN_APP || '', ten = s ? String(s.name || '').trim() : '';
      c = S.anhCfg = { vai: vai, pb: 2, chan: true,
        tenCH: !s ? tenCty : laNoiBoAnh() ? (ten && ten.toLowerCase().indexOf(tenCty.toLowerCase()) < 0 ? tenCty + ' – ' + ten : ten || tenCty) : (s.tenCty || ten),
        sdtCH: !s ? (CFG.LIEN_HE_SDT || '') : laNoiBoAnh() ? (sdtTK(s.sdt) || CFG.LIEN_HE_SDT || '') : (sdtTK(s.sdt) || s.sdt || '') };
    }
    return c;
  }
  function doiTuongAnh() { return laNoiBoAnh() && GA.dt === 'dl' ? 'dl' : 'le'; }
  function datLaiGA(giuTienDo) { // giỏ / đối tượng / chất lượng đổi -> bỏ ảnh đã chuẩn bị, chuẩn bị lại
    GA.vong++; GA.san = null; GA.cache = {}; if (!giuTienDo) { GA.tienDo = 0; GA.luot = GA_LUOT_MAC_DINH; }
    clearTimeout(GA.hen); GA.hen = setTimeout(gaNen, 350);
  }
  function luuGioAnh() { LS.set('gioanh', S.gioAnh); veThanhAnh(); if ($('sheet').getAttribute('data-loai') === 'anh' && !$('sheet').hidden) datLaiGA(); }
  function themAnh(ma) {
    var i = S.gioAnh.indexOf(ma);
    if (i >= 0) { S.gioAnh.splice(i, 1); luuGioAnh(); return false; }
    if (!anhCua(ma).length) { toast('Mã ' + ma + ' chưa có ảnh trong Sheet'); return false; }
    if (S.gioAnh.length >= GA_TOI_DA) { toast('Giỏ ảnh tối đa ' + GA_TOI_DA + ' sản phẩm'); return false; }
    S.gioAnh.push(ma); luuGioAnh(); return true;
  }
  function veThanhAnh() { // nút nổi "🖼️ Giỏ ảnh (N)"
    var t = $('gio-anh-nut');
    if (!t) { t = document.createElement('button'); t.type = 'button'; t.id = 'gio-anh-nut'; t.setAttribute('data-act', 'gio-anh'); document.body.appendChild(t); }
    t.hidden = !S.gioAnh.length || !$('login').hidden || ($('sheet').getAttribute('data-loai') === 'anh' && !$('sheet').hidden);
    t.innerHTML = '🖼️ Giỏ ảnh <b>' + S.gioAnh.length + '</b>';
  }
  function thongTinAnh(p, dt) {
    var c = cfgAnh(), gia = [], dv = p.dvt ? '/' + p.dvt : ''; // đơn vị đúng theo sản phẩm (m², viên, bao, bộ…)
    if (p.ny > 0) gia.push({ nhan: 'Giá niêm yết', so: tien(p.ny) + dv + (p.m2Vien && p.nyV > 0 ? '  ·  ' + tien(p.nyV) + '/viên' : ''), mau: 'gia' });
    if (dt === 'dl' && p.dl > 0) gia.push({ nhan: 'Giá đại lý', so: tien(p.dl) + dv + (p.m2Vien && p.dlV > 0 ? '  ·  ' + tien(p.dlV) + '/viên' : ''), mau: 'dl' });
    return { ma: p.ma, kc: p._kc || '', gia: gia, ghi: dt === 'dl' && p.dg ? p.dg : '',
      chan: c.chan ? [c.tenCH, c.sdtCH].filter(String).join(' · ') : '', logo: c.chan && (laNoiBoAnh() || !S.sess) ? CFG.LOGO : '' };
  }
  function tinNhanAnh(ds) {
    var dt = doiTuongAnh(), c = cfgAnh();
    return ds.map(function (p, i) {
      var t = (ds.length > 1 ? (i + 1) + ') ' : '') + p._ten + '\nMã: ' + p.ma + (p._kc ? ' · KT ' + p._kc : '');
      t += '\nGiá niêm yết: ' + (p.ny > 0 ? tien(p.ny) + (p.dvt ? '/' + p.dvt : '') + (p.m2Vien && p.nyV > 0 ? ' (≈ ' + tien(p.nyV) + '/viên)' : '') : 'liên hệ');
      if (dt === 'dl' && p.dl > 0) t += '\nGiá đại lý: ' + tien(p.dl) + (p.dvt ? '/' + p.dvt : '');
      return t;
    }).join('\n\n') + (c.chan && (c.tenCH || c.sdtCH) ? '\n\n' + [c.tenCH, c.sdtCH].filter(String).join(' – ') : '');
  }
  // ---------- Chuẩn bị ngầm đợt kế tiếp ----------
  function khoaGA(ma) { return ma + '|' + doiTuongAnh() + '|' + GA.cl + '|' + JSON.stringify(cfgAnh()); }
  function gaNen() {
    if (!laDienThoai() || !S.gioAnh.length) { capNutAnh(); return; }
    var vong = GA.vong, cua = S.gioAnh.slice(GA.tienDo, GA.tienDo + GA.luot), giu = {};
    cua.forEach(function (m) { giu[khoaGA(m)] = 1; });
    Object.keys(GA.cache).forEach(function (k) { if (!giu[k]) delete GA.cache[k]; }); // không giữ ảnh ngoài đợt kế tiếp (đỡ nặng máy)
    var hang = cua.filter(function (m) { var c = GA.cache[khoaGA(m)]; return !c || (c.st !== 'xong' && c.st !== 'loi' && c.st !== 'dang'); });
    var cl = window.ANH_GUI.CHAT_LUONG[GA.cl], dt = doiTuongAnh();
    function mot() {
      if (vong !== GA.vong) return Promise.resolve();
      var m = hang.shift(); if (!m) return Promise.resolve();
      var p = S.byMa[m], k = khoaGA(m); GA.cache[k] = { st: 'dang' };
      if (!p) { GA.cache[k] = { st: 'loi' }; return mot(); }
      return window.ANH_GUI.taiAnh(anhCua(m)[0], cl.s).then(function (b) { return window.ANH_GUI.veAnh(b, thongTinAnh(p, dt), { px: cl.px, q: cl.q }); })
        .then(function (jpg) { if (vong === GA.vong) GA.cache[k] = { st: 'xong', file: new File([jpg], String(m).replace(/[^\w.-]+/g, '_') + '.jpg', { type: 'image/jpeg' }) }; })
        .catch(function (e) { if (vong === GA.vong) GA.cache[k] = { st: 'loi', loi: e.message }; })
        .then(function () { capNutAnh(); return mot(); });
    }
    capNutAnh();
    var luong = []; for (var i = 0; i < GA_LUONG; i++) luong.push(mot()); // 3 ảnh song song, không hơn (Google trả 429)
    Promise.all(luong).then(function () {
      if (vong !== GA.vong) return;
      var files = [], mb = 0, xuLy = 0;
      for (var j = 0; j < cua.length; j++) { // gom vào đợt, dừng khi tổng ≥ ~20 MB
        var c = GA.cache[khoaGA(cua[j])];
        if (!c || c.st === 'loi') { xuLy++; continue; }
        if (c.st !== 'xong') break;
        var s = c.file.size / 1048576;
        if (files.length && mb + s > GA_MB) break;
        files.push(c.file); mb += s; xuLy++;
      }
      GA.san = { files: files, xuLy: xuLy, mb: mb };
      if (!files.length && xuLy) { toast('Không tải được ' + xuLy + ' ảnh – bỏ qua'); GA.tienDo += xuLy; GA.san = null; if (GA.tienDo < S.gioAnh.length) gaNen(); else xongGA(); return; }
      capNutAnh();
    });
  }
  function demDot() {
    var cua = S.gioAnh.slice(GA.tienDo, GA.tienDo + GA.luot), xong = cua.filter(function (m) { var c = GA.cache[khoaGA(m)]; return c && (c.st === 'xong' || c.st === 'loi'); }).length;
    return { xong: xong, tong: cua.length };
  }
  function nutGuiAnh() {
    var n = S.gioAnh.length;
    if (!n) return '';
    if (!laDienThoai()) return GA.taiVe ? '<button type="button" class="btn btn-chinh" disabled>⏳ Đang tạo ảnh ' + GA.taiVe.xong + '/' + GA.taiVe.tong + '…</button>'
      : '<button type="button" class="btn btn-chinh" data-act="ga-tai">⬇ Tải ' + n + ' ảnh rồi gửi qua Zalo</button>';
    if (GA.san && GA.san.files.length) return '<button type="button" class="btn btn-chinh nhap-nhay" data-act="ga-gui">📤 Gửi ' + GA.san.files.length + ' ảnh qua Zalo (đã gửi ' + GA.tienDo + '/' + n + ')</button>';
    var d = demDot();
    return '<button type="button" class="btn btn-chinh" disabled>⏳ ' + (GA.tienDo ? 'Đang chuẩn bị đợt tiếp theo: ' + d.xong + '/' + d.tong + ' (đã gửi ' + GA.tienDo + '/' + n + ')' : 'Đang chuẩn bị ảnh: ' + d.xong + '/' + d.tong) + '</button>';
  }
  function capNutAnh() { var e = $('ga-nut'); if (e) e.innerHTML = nutGuiAnh(); }
  function xongGA() {
    toast('Đã gửi xong ' + S.gioAnh.length + ' ảnh');
    GA.tienDo = 0; GA.san = null; GA.cache = {}; GA.vong++; dongSheet(); veThanhAnh();
  }
  function gaGui() { // gọi share() NGAY trong lúc chạm – ảnh đã chuẩn bị sẵn
    var san = GA.san; if (!san || !san.files.length) return;
    var data = { files: san.files };
    if (S.gioAnh.length === 1) { // chỉ 1 sản phẩm: kèm chữ + link ảnh gốc (nhiều ảnh mà kèm chữ thì Zalo Android chỉ nhận 1 ảnh)
      var p = S.byMa[S.gioAnh[0]], id = window.ANH_GUI.idDrive(anhCua(S.gioAnh[0])[0]);
      data.text = tinNhanAnh([p]) + (id ? '\nBấm xem hình ảnh chi tiết: https://drive.google.com/file/d/' + id + '/view' : '');
    }
    if (navigator.canShare && !navigator.canShare(data)) { giamDot(san); return; }
    navigator.share(data).then(function () {
      GA.tienDo += san.xuLy; GA.san = null;
      Object.keys(GA.cache).forEach(function (k) { if (GA.cache[k].file && san.files.indexOf(GA.cache[k].file) >= 0) delete GA.cache[k]; });
      if (GA.tienDo >= S.gioAnh.length) xongGA(); else { capNutAnh(); gaNen(); }
    }).catch(function (e) {
      if (e && e.name === 'AbortError') return; // tự đóng bảng chia sẻ: giữ ảnh, bấm gửi lại được
      giamDot(san);
    });
  }
  function giamDot(san) { // máy không chịu nổi -> tự giảm số ảnh/đợt
    if (san.files.length <= 1) { toast('Ảnh quá nặng – chọn chất lượng Nhanh hoặc Chuẩn rồi thử lại'); return; }
    GA.luot = Math.max(1, Math.floor(san.files.length / 2));
    toast('Ảnh nặng, tự giảm còn ' + GA.luot + ' ảnh/đợt');
    GA.san = null; GA.vong++; gaNen();
  }
  // ---------- Bảng giỏ ảnh ----------
  function moGioAnh() {
    var ds = S.gioAnh.map(function (m) { return S.byMa[m]; }).filter(Boolean), c = cfgAnh(), dt = doiTuongAnh();
    if (ds.length !== S.gioAnh.length) { S.gioAnh = ds.map(function (p) { return p.ma; }); LS.set('gioanh', S.gioAnh); }
    var html = dauSheet('Giỏ ảnh đã chọn (' + ds.length + ')') + '<div class="sh-body">';
    if (!ds.length) html += '<div class="trong">' + ic('anh') + '<b>Giỏ ảnh trống</b>Ở danh sách sản phẩm, bấm nút <b>+</b> ở góc trên bên phải ảnh để chọn (tối đa ' + GA_TOI_DA + ' sản phẩm).</div>';
    else {
      html += '<button type="button" class="btn btn-vien btn-nho ga-them-ds" data-act="anh-chon-het">+ Thêm cả danh sách đang xem</button>';
      html += '<p class="mo ga-ghi">Chọn bao nhiêu mẫu cũng được. Bấm <b>Gửi</b> → bảng chia sẻ hiện ra → chọn <b>Zalo</b> → chọn người nhận. App tự chia thành từng đợt tối đa ' + GA_LUOT_MAC_DINH + ' ảnh và chuẩn bị sẵn đợt kế tiếp.</p>';
      if (laNoiBoAnh()) html += '<div class="sec">Gửi cho</div><div class="chips">' + [['le', 'Khách lẻ'], ['dl', 'Đại lý']].map(function (x) { return '<button type="button" class="chip' + (dt === x[0] ? ' on' : '') + '" data-ga-dt="' + x[0] + '">' + x[1] + '</button>'; }).join('') + '</div>' +
        (dt === 'dl' ? '<p class="mo canh-dl">⚠️ Ảnh có giá đại lý – chỉ gửi cho đại lý.</p>' : '<p class="mo ga-ghi">Ảnh chỉ in giá niêm yết.</p>');
      if (laDienThoai()) html += '<div class="sec">Chất lượng ảnh</div><div class="chips">' + Object.keys(window.ANH_GUI.CHAT_LUONG).map(function (k) { return '<button type="button" class="chip' + (GA.cl === k ? ' on' : '') + '" data-ga-cl="' + k + '">' + window.ANH_GUI.CHAT_LUONG[k].ten + '</button>'; }).join('') + '</div>';
      html += '<label class="ck" style="margin-top:10px"><input type="checkbox" data-ga-cfg="chan"' + (c.chan ? ' checked' : '') + '> Ghi tên cửa hàng + SĐT ở chân ảnh</label>' +
        (c.chan ? '<div class="form"><div class="hang2" style="margin-top:6px"><label>Tên cửa hàng<input data-ga-cfg="tenCH" value="' + esc(c.tenCH || '') + '"></label><label>SĐT<input data-ga-cfg="sdtCH" inputmode="tel" value="' + esc(c.sdtCH || '') + '"></label></div></div>' : '') +
        '<div class="sec">Sản phẩm</div><div class="ga-ds">' + ds.map(function (p, i) {
          return '<div class="ga-dong' + (i < GA.tienDo ? ' da-gui' : '') + '">' + oAnh(p) + '<span><b>' + esc(p._ten) + '</b><small>' + esc(p.ma) + (i < GA.tienDo ? ' · đã gửi' : '') + '</small></span><button type="button" class="ga-bo" data-ga-bo="' + esc(p.ma) + '" aria-label="Bỏ khỏi giỏ">✕</button></div>';
        }).join('') + '</div>';
    }
    if (ds.length) html += htmlMoTrinhDuyet() + (laDienThoai() ? '' : '<div class="ga-zalo ga-tai-ghi">Trình duyệt này không gửi thẳng ảnh sang Zalo được. Bấm <b>Tải ảnh</b> → mở Zalo → chọn các ảnh vừa tải (thư mục Tải xuống) để gửi.' +
      '<span id="ga-mo-zalo" hidden><a class="btn btn-chinh btn-nho" href="' + (laAndroid() || /iphone|ipad/i.test(navigator.userAgent) ? 'https://zalo.me/' : 'https://chat.zalo.me/') + '" target="_blank" rel="noopener">Mở Zalo</a></span></div>');
    html += '</div>';
    if (ds.length) html += '<div class="sh-foot"><button type="button" class="btn btn-vien" data-act="ga-xoa-het">Xóa hết</button><span id="ga-nut" class="ga-nut">' + nutGuiAnh() + '</span></div>';
    var cuon = $('sheet').getAttribute('data-loai') === 'anh' ? $('sheet').scrollTop : 0, moMoi = $('sheet').hidden || $('sheet').getAttribute('data-loai') !== 'anh';
    moSheet(html, 'anh'); $('sheet').scrollTop = cuon; veThanhAnh();
    if (moMoi && ds.length) { GA.dt = 'le'; datLaiGA(true); } // mỗi lần mở: mặc định Khách lẻ
  }
  // ---------- Trình duyệt không gửi được ảnh (mở trong Zalo / máy cũ) ----------
  function trongZalo() { return /zalo/i.test(navigator.userAgent || ''); }
  function laAndroid() { return /android/i.test(navigator.userAgent || ''); }
  function htmlMoTrinhDuyet() {
    if (!trongZalo()) return '';
    var link = location.href.split('#')[0];
    return '<div class="ga-zalo"><b>Bạn đang mở app bên trong Zalo</b> – Zalo không cho app gửi ảnh. ' +
      (laAndroid() ? '<a class="btn btn-chinh btn-nho" href="intent://' + esc(link.replace(/^https?:\/\//, '')) + '#Intent;scheme=https;package=com.android.chrome;end">Mở bằng Chrome</a>'
        : 'Bấm <b>⋯</b> ở góc trên → <b>Mở bằng trình duyệt</b> (Safari) rồi gửi lại.') + '</div>';
  }
  // Tải tất cả ảnh (đã đóng dấu) về máy rồi mở Zalo để gửi.
  function taiVaMoZalo() {
    var ds = S.gioAnh.map(function (m) { return S.byMa[m]; }).filter(Boolean), cl = window.ANH_GUI.CHAT_LUONG.chuan, dt = doiTuongAnh();
    GA.taiVe = { xong: 0, tong: ds.length }; capNutAnh();
    var buoc = Promise.resolve(), loi = 0;
    ds.forEach(function (p, i) {
      buoc = buoc.then(function () {
        return window.ANH_GUI.taiAnh(anhCua(p.ma)[0], cl.s).then(function (b) { return window.ANH_GUI.veAnh(b, thongTinAnh(p, dt), { px: cl.px, q: cl.q }); })
          .then(function (jpg) { var a2 = document.createElement('a'); a2.href = URL.createObjectURL(jpg); a2.download = String(p.ma).replace(/[^\w.-]+/g, '_') + '.jpg'; document.body.appendChild(a2); a2.click(); setTimeout(function () { a2.remove(); }, 2000); })
          .catch(function () { loi++; }).then(function () { GA.taiVe.xong = i + 1; capNutAnh(); return new Promise(function (r) { setTimeout(r, 400); }); });
      });
    });
    buoc.then(function () {
      GA.taiVe = null; capNutAnh();
      var b = $('ga-mo-zalo'); if (b) b.hidden = false;
      toast('Đã tải ' + (ds.length - loi) + ' ảnh' + (loi ? ' (lỗi ' + loi + ')' : '') + ' – mở Zalo, chọn ảnh vừa tải để gửi');
    });
  }


  // ============================================================
  // IN TEM GIÁ (đại lý / nhân viên): giỏ tem -> chọn khổ -> in (hoặc Lưu PDF).
  // Tem: logo Hiển Nga, tên, mã, kích thước, giá đã VAT, QR -> trang xem mẫu (#xem=MÃ&ch=…&dt=…).
  // Giỏ tem + cấu hình chỉ lưu trên máy này (giá sửa trên tem không gửi lên hệ thống).
  // ============================================================
  var KHO_TEM = {
    the: { ten: 'Thẻ 90×55 mm', w: 90, h: 55 },
    nho: { ten: 'Tem nhiệt 50×30 mm', w: 50, h: 30 },
    a4: { ten: 'Giấy A4 · 10 tem', w: 95, h: 54, a4: true },
    tuy: { ten: 'Tự nhập kích thước', w: 60, h: 40 }
  };
  S.gioTem = LS.get('giotem') || [];   // [{ma, so, gia}]  gia = '' -> dùng giá niêm yết
  S.temCfg = LS.get('temcfg') || { kho: 'the', w: 60, h: 40 };
  S.daIn = LS.get('tem_dain') || {};   // ma -> {gia, ngay}: để nhắc in lại khi giá đổi
  function luuTem() { LS.set('giotem', S.gioTem); LS.set('temcfg', S.temCfg); }
  function themTem(ma, so) {
    var it = S.gioTem.filter(function (x) { return x.ma === ma; })[0];
    if (it) it.so += so || 1; else S.gioTem.push({ ma: ma, so: so || 1, gia: '' });
    luuTem();
  }
  function giaTem(it) { var p = S.byMa[it.ma]; return it.gia !== '' && it.gia != null ? Number(it.gia) || 0 : (p ? p.ny || 0 : 0); }
  function khoTem() { var k = KHO_TEM[S.temCfg.kho] || KHO_TEM.the; return S.temCfg.kho === 'tuy' ? { ten: k.ten, w: Number(S.temCfg.w) || 60, h: Number(S.temCfg.h) || 40 } : k; }
  function linkXem(ma) {
    var ch = S.temCfg.tenCH || '', dt = String(S.temCfg.sdtCH || '').replace(/[^\d+]/g, '');
    return location.origin + location.pathname + '#xem=' + encodeURIComponent(ma) + (ch ? '&ch=' + encodeURIComponent(ch) : '') + (dt ? '&dt=' + dt : '');
  }
  function qrSvg(text) { try { return window.QR ? window.QR.svg(text, 2) : ''; } catch (e) { return ''; } }
  function giaTemChu(it) { var g = giaTem(it); return g > 0 ? Number(g).toLocaleString('vi-VN') : 'Liên hệ'; }

  // Một tem: dựng ở khổ gốc (90×55 hoặc 50×30) rồi phóng/thu cho vừa khổ thật.
  function htmlTem(it, kho) {
    var p = S.byMa[it.ma] || { ma: it.ma, _ten: it.ma, kc: '', dvt: '', _vt: '', _cap: '' };
    var lon = kho.h >= 40, bw = lon ? 90 : 50, bh = lon ? 55 : 30;
    var tl = Math.min(kho.w / bw, kho.h / bh), dv = p.dvt ? 'đ/' + p.dvt : 'đ';
    // Tem lớn: logo đầy đủ (có chữ HIENNGA); tem nhỏ: chỉ biểu tượng cho khỏi nhòe chữ.
    var logo = '<img class="t-logo" src="' + esc((lon ? CFG.LOGO_DAY_DU : CFG.LOGO) || CFG.LOGO || '') + '" alt="">';
    var qr = '<div class="t-qr">' + qrSvg(linkXem(p.ma)) + '</div>';
    var ngay = new Date(), ngayIn = ('0' + ngay.getDate()).slice(-2) + '/' + ('0' + (ngay.getMonth() + 1)).slice(-2) + '/' + ngay.getFullYear();
    var noi = lon
      ? '<div class="t-dau">' + logo + '<div class="t-ten">' + esc(p._ten) + '</div>' + qr + '</div>' +
        '<div class="t-dong"><span>Mã số / Code:</span><b class="t-ke">' + esc(p.ma) + '</b></div>' +
        '<div class="t-dong"><span>Kích thước:</span><b class="t-ke">' + esc(p._kc || '—') + '</b>' + (p._vt ? '<span class="t-phu">' + p._vt + ' viên/thùng</span>' : '') + (p._cap ? '<span class="t-cap">Loại ' + p._cap + '</span>' : '') + '</div>' +
        '<div class="t-dong t-gia-dong"><span>Giá đã gồm VAT:</span><b class="t-ke t-gia">' + giaTemChu(it) + '</b><span class="t-dv">' + (giaTem(it) > 0 ? esc(dv) : '') + '</span></div>' +
        '<div class="t-chan">' + esc(CFG.TEN_APP || '') + ' · Quét mã QR xem mẫu · In ' + ngayIn + '</div>'
      : '<div class="t-nho-trai">' + logo + '<div class="t-ten">' + esc(p._ten) + '</div><div class="t-ma">' + esc(p.ma) + (p._kc ? ' · ' + esc(p._kc) : '') + '</div>' +
        '<div class="t-gia">' + giaTemChu(it) + '<small>' + (giaTem(it) > 0 ? esc(dv) : '') + '</small></div></div>' + qr;
    return '<div class="tem-o" style="width:' + kho.w + 'mm;height:' + kho.h + 'mm"><div class="tem ' + (lon ? 'tem-lon' : 'tem-nho') + '" style="width:' + bw + 'mm;height:' + bh + 'mm;transform:scale(' + tl + ')">' + noi + '</div></div>';
  }
  function danhSachTemIn() {
    var ds = [];
    S.gioTem.forEach(function (it) { for (var i = 0; i < Math.max(0, it.so | 0); i++) ds.push(it); });
    return ds;
  }
  function maDoiGia() {
    return Object.keys(S.daIn).filter(function (m) { var p = S.byMa[m]; return p && p.ny > 0 && S.daIn[m].ny != null && Number(S.daIn[m].ny) !== p.ny; });
  }

  function moGioTem() {
    var cfg = S.temCfg;
    // Lần đầu: liên hệ trên trang QR lấy theo tài khoản đang đăng nhập (đại lý = cửa hàng của họ).
    if (cfg.tenCH === undefined && S.sess) { cfg.tenCH = S.sess.tenCty || S.sess.name || ''; cfg.sdtCH = S.sess.sdt || ''; luuTem(); }
    var kho = khoTem(), tong = danhSachTemIn().length, doi = maDoiGia();
    var html = dauSheet('Giỏ in tem giá') + '<div class="sh-body">' +
      '<details class="tem-hd"' + (S.gioTem.length ? '' : ' open') + '><summary>Cách in tem</summary><ol>' +
      '<li>Thêm mã: mở sản phẩm → nút 🏷, hoặc ở danh sách bấm <b>"In tem cả danh sách"</b>, hoặc gõ mã ở ô bên dưới.</li>' +
      '<li>Chọn <b>khổ tem</b> đúng giấy của máy in (hoặc "Tự nhập kích thước").</li>' +
      '<li>Kiểm tra <b>tên cửa hàng + số điện thoại</b> – khách quét QR sẽ thấy số này.</li>' +
      '<li>Sửa <b>giá in</b> nếu muốn (chỉ in ra tem, không đổi giá trên hệ thống) và <b>số tem</b> mỗi mã.</li>' +
      '<li>Bấm <b>In</b> → chọn máy in tem, khổ giấy = khổ tem, lề = Không, tỉ lệ 100%. Điện thoại / máy in Bluetooth: chọn <b>Lưu PDF</b> rồi mở bằng app của máy in.</li>' +
      '<li>Giá thay đổi: giỏ tem tự báo mã cần in lại.</li></ol></details>';
    if (doi.length) html += '<div class="tem-canh">' + ic('refresh', 'ic-sm') + '<span>' + doi.length + ' mã đã đổi giá so với tem in trước</span><button type="button" class="btn btn-chinh btn-nho" data-act="tem-doi-gia">Thêm vào giỏ</button></div>';
    html += '<div class="sec">Khổ tem</div><div class="chips wrap">' + Object.keys(KHO_TEM).map(function (k) {
      return '<button type="button" class="chip' + (cfg.kho === k ? ' on' : '') + '" data-tem-kho="' + k + '">' + KHO_TEM[k].ten + '</button>';
    }).join('') + '</div>';
    if (cfg.kho === 'tuy') html += '<div class="tem-cd"><label>Rộng (mm)<input type="number" min="25" max="150" data-tem-cfg="w" value="' + esc(cfg.w) + '"></label><label>Cao (mm)<input type="number" min="15" max="120" data-tem-cfg="h" value="' + esc(cfg.h) + '"></label></div>';
    html += '<div class="sec">Khi khách quét QR – hiện liên hệ của</div><div class="tem-cd"><label>Tên cửa hàng<input data-tem-cfg="tenCH" value="' + esc(cfg.tenCH || '') + '" placeholder="Cửa hàng VLXD Minh Phát"></label><label>Số điện thoại<input data-tem-cfg="sdtCH" inputmode="tel" value="' + esc(cfg.sdtCH || '') + '" placeholder="09…"></label></div>';
    html += '<div class="sec">Mã cần in (' + S.gioTem.length + ' mã · ' + tong + ' tem)</div>' +
      '<div class="tem-them"><input id="tem-ma" placeholder="Gõ mã để thêm, vd GHT.BC6600T" autocapitalize="characters"><button type="button" class="btn btn-vien btn-nho" data-act="tem-them-ma">Thêm</button></div>';
    if (!S.gioTem.length) html += '<p class="mo" style="margin:10px 0">Chưa có mã nào. Mở sản phẩm → bấm nút ' + ic('tag', 'ic-sm') + ', hoặc ở danh sách bấm "In tem cả danh sách".</p>';
    html += '<div class="tem-ds">' + S.gioTem.map(function (it, i) {
      var p = S.byMa[it.ma];
      return '<div class="tem-dong"><div class="tem-dong-ten"><b>' + esc(p ? p._ten : it.ma) + '</b><small>' + esc(it.ma) + (p && p.ny ? ' · niêm yết ' + tien(p.ny) : '') + '</small></div>' +
        '<label class="tem-gia">Giá in<input inputmode="numeric" data-tem-gia="' + i + '" value="' + esc(it.gia !== '' && it.gia != null ? it.gia : (p && p.ny ? p.ny : '')) + '"></label>' +
        '<div class="tem-sl"><button type="button" data-tem-sl="' + i + '" data-d="-1" aria-label="Bớt">−</button><span>' + it.so + '</span><button type="button" data-tem-sl="' + i + '" data-d="1" aria-label="Thêm">＋</button></div></div>';
    }).join('') + '</div>';
    if (S.gioTem.length) html += '<div class="sec">Xem trước</div><div class="tem-xem">' + htmlTem(S.gioTem[0], kho) + '</div>' +
      '<p class="mo" style="margin-top:8px">Bấm In → chọn máy in tem (hoặc "Lưu dưới dạng PDF"). Khổ giấy trong hộp thoại in đặt đúng ' + kho.w + '×' + kho.h + ' mm' + (kho.a4 ? ' – ở đây là giấy A4' : '') + ', lề = Không.</p>';
    html += '</div><div class="sh-foot"><button type="button" class="btn btn-vien" data-act="tem-xoa-het">Xóa hết</button><button type="button" class="btn btn-chinh" data-act="tem-in"' + (tong ? '' : ' disabled') + '>' + ic('tag') + 'In ' + tong + ' tem</button></div>';
    var cuon = $('sheet').getAttribute('data-loai') === 'tem' ? $('sheet').scrollTop : 0;
    moSheet(html, 'tem');
    $('sheet').scrollTop = cuon;
  }

  function inTem() {
    var kho = khoTem(), ds = danhSachTemIn();
    if (!ds.length) return;
    var vung = $('vung-in'), html;
    if (kho.a4) {
      var trang = [];
      for (var i = 0; i < ds.length; i += 10) trang.push('<div class="in-a4">' + ds.slice(i, i + 10).map(function (it) { return htmlTem(it, kho); }).join('') + '</div>');
      html = trang.join('');
      $('kieu-in').textContent = '@page{size:A4;margin:0}';
    } else {
      html = ds.map(function (it) { return '<div class="in-mot">' + htmlTem(it, kho) + '</div>'; }).join('');
      $('kieu-in').textContent = '@page{size:' + kho.w + 'mm ' + kho.h + 'mm;margin:0}';
    }
    vung.innerHTML = html; vung.hidden = false;
    document.body.classList.add('dang-in');
    var ngay = new Date().toISOString();
    S.gioTem.forEach(function (it) { S.daIn[it.ma] = { gia: giaTem(it), ny: (S.byMa[it.ma] || {}).ny || 0, ngay: ngay }; });
    LS.set('tem_dain', S.daIn);
    var xong = function () { document.body.classList.remove('dang-in'); vung.hidden = true; vung.innerHTML = ''; window.removeEventListener('afterprint', xong); };
    window.addEventListener('afterprint', xong);
    // Chờ ảnh logo tải xong rồi mới mở hộp thoại in.
    var anh = vung.querySelectorAll('img'), con = anh.length, mo = function () { setTimeout(function () { window.print(); }, 150); };
    if (!con) mo(); else anh.forEach(function (im) { if (im.complete) { if (--con === 0) mo(); } else im.onload = im.onerror = function () { if (--con === 0) mo(); }; });
  }

  // ---------- Trang xem mẫu (quét QR trên tem) ----------
  function veXemMau() {
    $('topbar').innerHTML = ''; $('bottom-nav').innerHTML = '';
    var p = S.byMa[S.xem];
    if (!p) { $('main').innerHTML = S.items.length ? '<div class="trong">' + ic('search') + '<b>Không tìm thấy mã ' + esc(S.xem) + '</b></div>' : khungTai(); return; }
    document.title = p._ten;
    var anh = anhCua(p.ma), idx = Math.min(S.anhIdx || 0, Math.max(anh.length - 1, 0)), lg = p.hang ? logoHang(p.hang) : '';
    var tt = [['Hãng', p.hang ? tenHang(p.hang) : ''], ['Mã sản phẩm', p.ma], ['Kích cỡ / Quy cách', p._kc], ['Loại', p.loai], ['Đóng gói', p.dg], ['Trọng lượng', kgChu(p)], ['Màu', p.mau], ['Công năng', p.congNang],
      ['Tính năng', p.tinhNang], ['Hoa văn', p.hoaVan], ['Men / bề mặt', p.men], ['Dung tích', p.dungTich]].filter(function (r) { return r[1]; });
    var dt = String(S.xemDT || '').replace(/[^\d+]/g, '') || (S.xemCH ? '' : String(CFG.LIEN_HE_SDT || '').replace(/[^\d+]/g, ''));
    var chX = S.xemCH || (dt ? CFG.TEN_DAY_DU || CFG.LIEN_HE_TEN || '' : '');
    var html = '<div class="xem">' +
      '<div class="anh-o xem-anh' + (anh.length ? '' : ' chua-anh') + '">' + (anh.length ? '<img class="anh" alt="" src="' + esc(coAnh(anh[idx], 1400)) + '" data-icon="' + iconNhom(p) + '">' : ic(iconNhom(p))) +
      (anh.length > 1 ? '<button type="button" class="anh-nav trai" data-anh="-1" aria-label="Ảnh trước">' + ic('chevL') + '</button><button type="button" class="anh-nav phai" data-anh="1" aria-label="Ảnh sau">' + ic('chevR') + '</button><span class="anh-so">' + (idx + 1) + '/' + anh.length + '</span>' : '') + '</div>' +
      '<div class="xem-than">' + nutVideo(p) + (lg ? '<img class="xem-logo" src="' + esc(lg) + '" alt="">' : '') +
      '<h1 class="ct-ten">' + esc(p._ten) + '</h1><div class="ct-tags">' + nhanCap(p) + (p._kc ? '<span class="tag">' + esc(p._kc) + '</span>' : '') + '</div>' +
      '<div class="box xem-gia"><div class="gia-chinh"><span>Giá bán lẻ</span><span>' + (p.ny > 0 ? '<span class="gia">' + tien(p.ny) + '</span>' + (p.dvt ? '<span class="dvt"> /' + esc(p.dvt) + '</span>' : '') : '<span class="gia-lh">Liên hệ báo giá</span>') + '</span></div>' +
        (p.m2Vien && p.nyV > 0 ? '<div class="gia-vien"><span>Giá theo viên</span><span>' + (p.nyVTu ? '≈ ' : '') + tien(p.nyV) + '<span class="dvt"> /viên</span></span></div>' : '') + '</div>' +
      (tt.length ? '<div class="box" style="margin-top:14px"><table class="tt">' + tt.map(function (r) { return '<tr><td>' + r[0] + '</td><td>' + esc(r[1]) + '</td></tr>'; }).join('') + '</table></div>' : '') +
      (chX || dt ? '<div class="xem-lh"><div><small>Liên hệ mua hàng</small><b>' + esc(chX) + '</b>' + (dt ? '<span>' + esc(dt) + '</span>' : '') + '</div>' +
        (dt ? '<a class="lh-btn lh-zalo" href="https://zalo.me/' + dt + '" target="_blank" rel="noopener">' + ic('chat', 'ic-sm') + 'Zalo</a><a class="lh-btn lh-goi" href="tel:' + dt + '">' + ic('phone', 'ic-sm') + 'Gọi</a>' : '') + '</div>' : '') +
      '</div></div>';
    $('main').innerHTML = html;
  }

  // ---------- Bấm (một chỗ xử lý cho cả app) ----------
  document.addEventListener('click', function (e) {
    var el = e.target.closest('[data-act],[data-sp],[data-nhom],[data-nav],[data-hang],[data-hang-home],[data-loc],[data-sort],[data-anh],[data-user],[data-tem-kho],[data-tem-sl],[data-loc-kc],[data-gio-sl],[data-don-ht],[data-huy-don],[data-don-loai],[data-don-ngay],[data-xin-mo],[data-xin-ngay],[data-gio-tab],[data-dn],[data-dat-lai],[data-anh-tick],[data-ga-dt],[data-ga-cl],[data-ga-bo]');
    var menu = $('acct-menu');
    if (!menu.hidden && !e.target.closest('#acct-menu') && !(el && el.getAttribute('data-act') === 'menu')) menu.hidden = true;
    if (!el) { if (e.target.id === 'sheet-nen') dongSheet(); return; }
    var a = el.getAttribute('data-act');
    if (el.hasAttribute('data-anh-tick')) { // ô vuông ở góc ảnh: thêm / bỏ khỏi giỏ ảnh (không mở chi tiết)
      e.preventDefault(); themAnh(el.getAttribute('data-anh-tick'));
      var co = S.gioAnh.indexOf(el.getAttribute('data-anh-tick')) >= 0;
      el.classList.toggle('co', co); el.textContent = co ? '✓' : '+'; el.setAttribute('aria-checked', co);
      var vo = el.closest('.row,.card'); if (vo) vo.classList.toggle('chon', co);
      return;
    }
    if (el.hasAttribute('data-ga-dt')) { GA.dt = el.getAttribute('data-ga-dt'); datLaiGA(); moGioAnh(); return; }
    if (el.hasAttribute('data-ga-cl')) { GA.cl = el.getAttribute('data-ga-cl'); LS.set('ga_cl', GA.cl); datLaiGA(); moGioAnh(); return; }
    if (el.hasAttribute('data-ga-bo')) { themAnh(el.getAttribute('data-ga-bo')); moGioAnh(); return; }
    if (el.hasAttribute('data-sp')) { S.moTuApp = true; var h = docHash(); h.sp = el.getAttribute('data-sp'); ghiHash(h); return; }
    if (el.hasAttribute('data-nhom')) return diToi(el.getAttribute('data-nhom'), '');
    if (el.hasAttribute('data-nav')) return diToi(el.getAttribute('data-nav'), '');
    if (el.hasAttribute('data-hang-home')) return diToi('all', el.getAttribute('data-hang-home'));
    if (el.hasAttribute('data-hang')) { S.hang = el.getAttribute('data-hang'); S.trang = 1; S.loc = {}; var hh = docHash(); hh.h = S.hang; ghiHash(hh, true); veTrang(); return; }
    if (el.hasAttribute('data-gio-sl')) { var gi = S.gio[Number(el.getAttribute('data-gio-sl'))]; if (gi) themGio(gi.ma, gi.sl + Number(el.getAttribute('data-d'))); moGioHang(); return; }
    if (el.hasAttribute('data-don-ht')) { var fn = LS.get('don_nhap') || {}; fn.hinhThuc = el.getAttribute('data-don-ht'); LS.set('don_nhap', fn); moGioHang(); return; }
    if (el.hasAttribute('data-gio-tab')) { S.gioTab = el.getAttribute('data-gio-tab'); moGioHang(); $('sheet').scrollTop = 0; return; }
    if (el.hasAttribute('data-dn')) { var mdn = el.getAttribute('data-dn'); S.donMo = S.donMo === mdn ? '' : mdn; moGioHang(); return; }
    if (el.hasAttribute('data-dat-lai')) {
      var dl0 = (S.donToi || []).filter(function (d) { return d.ma === el.getAttribute('data-dat-lai'); })[0], them = 0;
      if (dl0) dl0.items.forEach(function (x) { if (S.byMa[x.ma]) { themGio(x.ma, x.sl); them++; } });
      toast(them ? 'Đã thêm ' + them + ' mã vào giỏ' : 'Các mã của đơn này không còn trong bảng giá'); if (them) moGioHang('gio'); return;
    }
    if (el.hasAttribute('data-don-loai') || el.hasAttribute('data-don-ngay')) {
      var fl = LS.get('don_nhap') || {};
      if (el.hasAttribute('data-don-loai')) fl.loai = el.getAttribute('data-don-loai'); else fl.soNgay = Number(el.getAttribute('data-don-ngay'));
      LS.set('don_nhap', fl); moGioHang(); return;
    }
    if (el.hasAttribute('data-xin-mo')) {
      var mx = el.getAttribute('data-xin-mo');
      el.parentNode.innerHTML = '<div class="mo">Xin giữ thêm:</div><div class="chips">' + S.chuaCfg.map(function (c) { return '<button type="button" class="chip" data-xin-ngay="' + esc(mx) + '|' + c.ngay + '">' + c.ngay + ' ngày</button>'; }).join('') + '</div>';
      return;
    }
    if (el.hasAttribute('data-xin-ngay')) {
      var px = el.getAttribute('data-xin-ngay').split('|');
      api('xinGiaHan', { ma: px[0], soNgay: Number(px[1]) }, true).then(function (r) { toast(r && r.status === 'ok' ? r.msg : 'Chưa gửi được: ' + (r && r.msg)); moDonCuaToi(); });
      return;
    }
    if (el.hasAttribute('data-huy-don')) {
      if (!confirm('Hủy đơn ' + el.getAttribute('data-huy-don') + '?')) return;
      api('capNhatDon', { ma: el.getAttribute('data-huy-don'), tt: 'huy' }, true).then(function (r) { toast(r && r.status === 'ok' ? 'Đã hủy đơn' : 'Không hủy được: ' + (r && r.msg)); moDonCuaToi(); });
      return;
    }
    if (el.hasAttribute('data-loc-kc')) { var kc = el.getAttribute('data-loc-kc'); S.loc.kc = S.loc.kc === kc ? '' : kc; S.trang = 1; veTrang(); return; }
    if (el.hasAttribute('data-tem-kho')) { S.temCfg.kho = el.getAttribute('data-tem-kho'); luuTem(); moGioTem(); return; }
    if (el.hasAttribute('data-tem-sl')) {
      var ti = S.gioTem[Number(el.getAttribute('data-tem-sl'))];
      if (ti) { ti.so += Number(el.getAttribute('data-d')); if (ti.so <= 0) S.gioTem.splice(S.gioTem.indexOf(ti), 1); luuTem(); moGioTem(); }
      return;
    }
    if (el.hasAttribute('data-sort')) { S.sort = el.getAttribute('data-sort'); S.trang = 1; veTrang(); moLoc(); return; }
    if (el.hasAttribute('data-loc')) { S.loc[el.getAttribute('data-loc')] = el.getAttribute('data-v'); S.trang = 1; veTrang(); moLoc(); return; }
    if (el.hasAttribute('data-anh')) {
      var n = anhCua(S.xem || S.sp).length; S.anhIdx = (S.anhIdx + Number(el.getAttribute('data-anh')) + n) % n;
      if (S.xem) veXemMau(); else moChiTiet(true);
      return;
    }
    if (el.hasAttribute('data-user')) { formUser(dsUser[Number(el.getAttribute('data-user'))]); return; }
    switch (a) {
      case 'home': S.qHome = ''; diToi('', ''); break;
      case 'menu': moMenu(); break;
      case 'dong': dongSheet(); break;
      case 'them': S.trang++; veKetQua(); break;
      case 'loc': moLoc(); break;
      case 'xoa-loc': S.loc = {}; S.chiConHang = false; veTrang(); moLoc(); break;
      case 'con-hang': S.chiConHang = !S.chiConHang; S.trang = 1; veTrang(); break;
      case 'xem-video': moVideo(el.getAttribute('data-ma'), el.getAttribute('data-vi')); break;
      case 'them-tem': themTem(el.getAttribute('data-ma')); toast('Đã thêm vào giỏ tem (' + S.gioTem.length + ' mã) – ' + (S.sess && S.sess.role !== 'khachhang' ? 'in ở Trang quản trị → In tem giá' : 'mở ở menu tài khoản')); break;
      case 'tem-ds': {
        var dsIn = dsHienThi().slice(0, 300);
        dsIn.forEach(function (p) { themTem(p.ma); });
        toast('Đã thêm ' + dsIn.length + ' mã vào giỏ tem'); moGioTem(); break;
      }
      case 'gio-tem': menu.hidden = true; moGioTem(); break;
      case 'gio-anh': menu.hidden = true; moGioAnh(); break;
      case 'anh-chon-het': { var truoc = S.gioAnh.length; dsHienThi().filter(function (p) { return anhCua(p.ma).length && S.gioAnh.indexOf(p.ma) < 0; }).slice(0, Math.max(0, GA_TOI_DA - S.gioAnh.length)).forEach(function (p) { S.gioAnh.push(p.ma); }); luuGioAnh(); veLai(); if (!$('sheet').hidden) { datLaiGA(); moGioAnh(); } toast(S.gioAnh.length > truoc ? 'Đã thêm ' + (S.gioAnh.length - truoc) + ' sản phẩm vào giỏ ảnh (' + S.gioAnh.length + ')' : 'Không có thêm sản phẩm có ảnh' + (S.gioAnh.length >= GA_TOI_DA ? ' – giỏ đã đủ ' + GA_TOI_DA : '')); break; }
      case 'ga-xoa-het': if (confirm('Bỏ hết ' + S.gioAnh.length + ' sản phẩm khỏi giỏ ảnh?')) { S.gioAnh = []; LS.set('gioanh', S.gioAnh); GA.vong++; GA.san = null; GA.cache = {}; GA.tienDo = 0; dongSheet(); veThanhAnh(); veLai(); } break;
      case 'ga-gui': gaGui(); break;
      case 'ga-tai': taiVaMoZalo(); break;
      case 'them-anh': { var ok1 = themAnh(el.getAttribute('data-ma')); el.classList.toggle('on', S.gioAnh.indexOf(el.getAttribute('data-ma')) >= 0); if (ok1) toast('Đã thêm vào giỏ ảnh (' + S.gioAnh.length + ' mã)'); break; }
      case 'gio-hang': menu.hidden = true; moGioHang(); break;
      case 'don-cua-toi': menu.hidden = true; moDonCuaToi(); break;
      case 'mo-quan-tri': location.href = 'quan-tri.html'; break;
      case 'gui-don': guiDon(el); break;
      case 'them-gio': {
        var o = $('dh-sl'), slg = o ? Number(String(o.value).replace(',', '.')) : 0;
        themGio(el.getAttribute('data-ma'), slg);
        toast(slg > 0 ? 'Đã có trong giỏ hàng (' + S.gio.length + ' mã)' : 'Đã bỏ khỏi giỏ'); moChiTiet(true); break;
      }
      case 'tem-doi-gia': maDoiGia().forEach(function (m) { if (!S.gioTem.some(function (x) { return x.ma === m; })) themTem(m); }); moGioTem(); break;
      case 'tem-xoa-het': S.gioTem = []; luuTem(); moGioTem(); break;
      case 'tem-in': inTem(); break;
      case 'tem-them-ma': {
        var go = ($('tem-ma').value || '').trim(), kq = S.byMa[go] ? [S.byMa[go]] : timKiem(S.items, go);
        if (!go || !kq.length) { toast('Không tìm thấy mã ' + go); break; }
        themTem(kq[0].ma); moGioTem(); break;
      }
      case 'chep-ma': chep(el.getAttribute('data-ma'), function () { toast('Đã chép mã ' + el.getAttribute('data-ma')); }); break;
      case 'doi-kieu': S.kieu = S.kieu === 'luoi' ? 'dong' : 'luoi'; LS.set('kieu', S.kieu); veTrang(); break;
      case 'chep': chep(baoGia(S.byMa[el.getAttribute('data-ma')]), function () { toast('Đã chép báo giá – dán gửi khách'); }); break;
      case 'zalo':
        // zalo.me không nhận nội dung soạn sẵn: chép thông tin mã trước, mở Zalo, anh/chị dán vào.
        chep(baoGia(S.byMa[el.getAttribute('data-ma')]), function () { toast('Đã chép thông tin mã – dán vào khung chat Zalo'); });
        window.open('https://zalo.me/' + sdt(), '_blank', 'noopener');
        break;
      case 'thu-lai': menu.hidden = true; taiDuLieu(); break;
      case 'dang-nhap': menu.hidden = true; hienDangNhap(); break;
      case 'dong-dang-nhap': hienApp(); break;
      case 'dang-xuat': menu.hidden = true; dangXuat(); break;
      case 'quan-ly': menu.hidden = true; moQuanLy(); break;
      case 'user-moi': formUser(null); break;
      case 'user-ds': veQuanLy(); break;
      case 'lam-moi-may-chu':
        menu.hidden = true;
        api('clearCache').then(function (r) { if (!r || r.status !== 'ok') throw new Error(r && r.msg); toast('Đã xóa đệm máy chủ, đang tải lại…'); taiDuLieu(); })
          .catch(function (err) { toast('Không làm mới được: ' + loiDeHieu(err)); });
        break;
    }
  });
  // Ô nhập trong giỏ tem: lưu ngay, vẽ lại phần xem trước khi rời ô.
  document.addEventListener('change', function (e) {
    var t = e.target;
    if (t.hasAttribute && t.hasAttribute('data-tem-gia')) { var it = S.gioTem[Number(t.getAttribute('data-tem-gia'))]; if (it) { it.gia = String(t.value).replace(/[^\d]/g, ''); luuTem(); moGioTem(); } }
    else if (t.hasAttribute && t.hasAttribute('data-ga-cfg')) { var ka = t.getAttribute('data-ga-cfg'); cfgAnh()[ka] = t.type === 'checkbox' ? t.checked : t.value.trim(); LS.set('anhcfg', S.anhCfg); datLaiGA(); if (t.type === 'checkbox') moGioAnh(); }
    if (t.hasAttribute && t.hasAttribute('data-don')) { var fd = LS.get('don_nhap') || {}; fd[t.getAttribute('data-don')] = t.value; LS.set('don_nhap', fd); }
    else if (t.hasAttribute && t.hasAttribute('data-gio-o')) { var go = S.gio[Number(t.getAttribute('data-gio-o'))]; if (go) themGio(go.ma, Number(String(t.value).replace(',', '.'))); moGioHang(); }
    else if (t.hasAttribute && t.hasAttribute('data-tem-cfg')) { S.temCfg[t.getAttribute('data-tem-cfg')] = t.value.trim(); luuTem(); moGioTem(); }
  });
  document.addEventListener('input', function (e) {
    if (e.target.id === 'dh-sl') {
      var pd = S.byMa[S.sp], v = Number(String(e.target.value).replace(',', '.')) || 0, kq = $('dh-kq');
      if (pd && kq && giaDon(pd) > 0) { var td = tienDong(pd, v); kq.innerHTML = v > 0 ? 'Thành tiền ≈ <b>' + tien(td.tien) + '</b>' + (td.qd ? ' (' + td.qd + ')' : '') : 'Đơn giá ' + tien(giaDon(pd)); }
      return;
    }
    if (e.target.id === 'tk-home') { S.qHome = e.target.value; veKetQua(); }
    else if (e.target.id === 'tk-list') { S.q = e.target.value; S.trang = 1; veKetQua(); }
  });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && !$('sheet').hidden) dongSheet(); });
  window.addEventListener('popstate', theoHash);
  window.addEventListener('resize', function () { var t = $('topbar'); if (t) document.documentElement.style.setProperty('--top-h', t.offsetHeight + 'px'); });
  $('login-form').addEventListener('submit', dangNhap);

  // ---------- Thương hiệu từ config.js ----------
  function logoHtml() { return CFG.LOGO ? '<img src="' + esc(CFG.LOGO) + '" alt="">' : esc(CFG.VIET_TAT || ''); }
  function apThuongHieu() {
    var r = document.documentElement.style;
    if (CFG.MAU_CHINH) { r.setProperty('--c', CFG.MAU_CHINH); document.querySelector('meta[name=theme-color]').content = CFG.MAU_CHINH; }
    if (CFG.MAU_DAM) r.setProperty('--c2', CFG.MAU_DAM);
    if (CFG.MAU_NHAN) r.setProperty('--do', CFG.MAU_NHAN);
    $('login-logo').innerHTML = CFG.LOGO_DAY_DU ? '<img src="' + esc(CFG.LOGO_DAY_DU) + '" alt="' + esc(CFG.TEN_DAY_DU || '') + '">' : logoHtml();
    $('login-back-ic').innerHTML = ic('back', 'ic-sm');
    $('login-ten').textContent = CFG.TEN_APP || '';
    $('login-sub').textContent = CFG.KHAU_HIEU || '';
    document.title = 'Bảng giá ' + (CFG.TEN_APP || '');
    $('login-foot').innerHTML = DEMO ? 'Dùng thử: tài khoản <b>admin</b>, <b>nv</b> hoặc <b>daily</b>, mật khẩu bất kỳ.'
      : (sdt() ? 'Chưa có tài khoản / quên mật khẩu? <a href="https://zalo.me/' + sdt() + '" target="_blank" rel="noopener">Liên hệ ' + esc(CFG.LIEN_HE_TEN || '') + ' · ' + sdtDep() + '</a>' : '');
  }

  // Điện thoại hay giữ index.html cũ (GitHub Pages đệm 10 phút, app "thêm vào màn hình chính" còn lâu hơn):
  // đọc index.html mới nhất, thấy số phiên bản app.js khác bản đang chạy thì tải lại một lần.
  function kiemTraBanMoi() {
    var dangChay = ((document.querySelector('script[src*="app.js"]') || {}).src || '').match(/v=(\d+)/);
    if (!dangChay || !window.fetch) return;
    fetch('index.html?t=' + Date.now(), { cache: 'no-store' }).then(function (r) { return r.text(); }).then(function (html) {
      var moi = html.match(/app\.js\?v=(\d+)/);
      if (!moi || moi[1] === dangChay[1]) return;
      try { if (sessionStorage.getItem('hn_da_tai_lai') === moi[1]) return; sessionStorage.setItem('hn_da_tai_lai', moi[1]); } catch (e) { }
      location.reload();
    }).catch(function () { });
  }
  // Mở app là vào thẳng bảng giá; đăng nhập chỉ khi cần giá đại lý / tồn kho.
  function batDau() { apThuongHieu(); hienApp(); if (!DEMO) kiemTraBanMoi(); }
  document.addEventListener('visibilitychange', function () { if (!document.hidden && !DEMO) kiemTraBanMoi(); });
  if (DEMO) {
    var sc = document.createElement('script');
    sc.src = 'demo-data.js?v=24'; sc.onload = batDau;
    sc.onerror = function () { document.body.innerHTML = '<p style="padding:20px">Chưa cấu hình APPS_URL trong config.js.</p>'; };
    document.head.appendChild(sc);
  } else batDau();
})();
