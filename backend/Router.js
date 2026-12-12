// ============================================================
// ROUTER – điểm vào duy nhất của Web App. Phân quyền theo TOKEN.
// GET  ?action=...&k=APP_KEY&t=token[&callback=fn]
// POST body JSON {action, k, t, ...}  (đăng nhập, lưu tài khoản)
// ============================================================

function doGet(e) { return traVe(xuLy(e && e.parameter || {}), e && e.parameter && e.parameter.callback); }
function doPost(e) {
  var p = {};
  try { p = JSON.parse(e.postData.contents || '{}'); } catch (err) { }
  return traVe(xuLy(p), '');
}

function traVe(obj, cb) {
  var json = JSON.stringify(obj);
  if (cb && /^[\w$.]{1,60}$/.test(cb)) {
    return ContentService.createTextOutput(cb + '(' + json + ')').setMimeType(ContentService.MimeType.JAVASCRIPT);
  }
  return ContentService.createTextOutput(json).setMimeType(ContentService.MimeType.JSON);
}

function xuLy(p) {
  try {
    if (p.k !== APP_KEY) return { status: 'error', msg: 'unauthorized' };
    khoiTaoLanDau();
    var a = p.action || '', ti = tokInfo(p.t);
    var laAdmin = !!(ti && ti.role === 'admin');
    var cam = { status: 'error', msg: 'forbidden' };
    switch (a) {
      // Chẩn đoán: tên tab + số dòng/cột (không có dữ liệu giá nào).
      case 'ping':
        var tenTab = function (ss) { return ss.getSheets().map(function (s) { return s.getName() + ' (' + s.getLastRow() + 'x' + s.getLastColumn() + ')'; }); };
        var ton;
        try { ton = SHEET_TON_RIENG() ? tenTab(ssTon()) : 'dùng tab trong Sheet chính'; } catch (e) { ton = 'LỖI: ' + e.message; }
        var anh;
        try { anh = typeof SHEET_ANH_ID === 'string' && SHEET_ANH_ID ? tenTab(SpreadsheetApp.openById(SHEET_ANH_ID)) : 'dùng tab trong Sheet chính'; } catch (e) { anh = 'LỖI: ' + e.message; }
        return { status: 'ok', role: ti ? ti.role : '', tabs: tenTab(SpreadsheetApp.getActiveSpreadsheet()), tonKho: ton, anh: anh };
      case 'getAll':    return getAll(ti);
      case 'getTonKho': return ti ? getTonKho(ti) : { status: 'error', msg: 'need_login' };
      case 'login':     return login(p);
      case 'logout':    xoaToken(p.t); return { status: 'ok' };
      case 'listUsers': return laAdmin ? listUsers() : cam;
      case 'luuUser':   return laAdmin ? luuUser(p, ti) : cam;
      case 'clearCache': if (!laAdmin) return cam; xoaDem(); return { status: 'ok' };
      // Đơn hàng (GĐ1)
      case 'taoDon':     return ti ? taoDon(p, ti) : { status: 'error', msg: 'need_login' };
      case 'donCuaToi':  return ti ? donCuaToi(ti) : { status: 'error', msg: 'need_login' };
      case 'dsDon':      return ti && (ti.role === 'admin' || ti.role === 'nv') ? dsDon(p, ti) : cam;
      case 'capNhatDon': return ti ? capNhatDon(p, ti) : { status: 'error', msg: 'need_login' };
      // Chừa hàng (GĐ2)
      // Xuất từng đợt (đơn chừa, khách lấy dần)
      case 'luuDot':     return coQuyen(ti, 'giao') ? luuDot(p, ti) : cam;
      case 'xoaDot':     return coQuyen(ti, 'giao') ? xoaDot(p, ti) : cam;
      case 'khoDaTru':   return coQuyen(ti, 'giao') || coQuyen(ti, 'nhapton') ? khoDaTru(p, ti) : cam;
      case 'nhaConLai':  return coQuyen(ti, 'chua') ? nhaConLai(p, ti) : cam;
      case 'xinGiaHan':  return ti ? xinGiaHan(p, ti) : { status: 'error', msg: 'need_login' };
      // Phân quyền + nhật ký + báo cáo (GĐ3)
      case 'dsNhanVien': return laAdmin ? dsNhanVien() : cam;
      case 'luuQuyen':   return laAdmin ? luuQuyen(p, ti) : cam;
      case 'nhatKy':     return ti && (ti.role === 'admin' || ti.role === 'nv') && (p.maDon || coQuyen(ti, 'nhatky')) ? nhatKy(p) : cam;
      case 'baoCao':     return coQuyen(ti, 'baocao') ? baoCao(p) : cam;
      case 'suaGia':     return coQuyen(ti, 'nhapgia') ? suaGia(p, ti) : cam;
      case 'docSanPham': return coQuyen(ti, 'sanpham') ? docSanPham(p) : cam;
      case 'luuSanPham': return coQuyen(ti, 'sanpham') ? luuSanPham(p, ti) : cam;
      case 'dsSanPhamAn': return coQuyen(ti, 'sanpham') ? dsSanPhamAn() : cam;
      case 'maKhoThieuGia': return coQuyen(ti, 'sanpham') ? maKhoThieuGia() : cam;
      case 'themHangLoat': return coQuyen(ti, 'sanpham') ? themHangLoat(p, ti) : cam;
      // Báo giá (nháp)
      case 'xoaHetDon':  return laAdmin ? xoaHetDonWeb(p, ti) : cam;
      case 'xoaDon':     return laAdmin ? xoaDon(p, ti) : cam;   // xóa từng đơn đã chọn – chỉ quản trị
      case 'dsBaoGia':   return coQuyen(ti, 'baogia') ? dsBaoGia() : cam;
      case 'luuBaoGia':  return coQuyen(ti, 'baogia') ? luuBaoGia(p, ti) : cam;
      case 'xoaBaoGia':  return coQuyen(ti, 'baogia') ? xoaBaoGia(p, ti) : cam;
      case 'thongTinTon': return coQuyen(ti, 'nhapton') ? thongTinTon() : cam;
      case 'lamMoiTon':  return coQuyen(ti, 'nhapton') ? lamMoiTon(ti) : cam;
      // Nhập kho (phiếu nhập trên trang quản trị)
      case 'dsPhieuNhap':  return coQuyen(ti, 'nhapton') ? dsPhieuNhap() : cam;
      case 'luuPhieuNhap': return coQuyen(ti, 'nhapton') ? luuPhieuNhap(p, ti) : cam;
      case 'xoaPhieuNhap': return coQuyen(ti, 'nhapton') ? xoaPhieuNhap(p, ti) : cam;
      case 'ghiNgayNhap':  return coQuyen(ti, 'nhapton') ? ghiNgayNhap(p, ti) : cam;
      // Sửa tồn / kiểm kho (lệch kho)
      case 'dsDieuChinh':  return coQuyen(ti, 'nhapton') ? dsDieuChinh() : cam;
      case 'luuDieuChinh': return coQuyen(ti, 'nhapton') ? luuDieuChinh(p, ti) : cam;
      case 'xongDieuChinh': return coQuyen(ti, 'nhapton') ? xongDieuChinh(p, ti) : cam;
    }
    return { status: 'error', msg: 'Unknown action: ' + a };
  } catch (err) {
    return { status: 'error', msg: String(err && err.message || err) };
  }
}
