// ============================================================
// XUẤT TỪNG ĐỢT – đơn chừa hàng, khách lấy dần nhiều lần.
// Tab "Xuất từng đợt" (Sheet chính): mỗi dòng = 1 mặt hàng của 1 phiếu xuất (PX…).
//  • Phần còn chừa = số chừa − tổng đã xuất. Lấy hết thì đơn tự sang "Đã giao".
//  • Hàng vừa xuất mà Sheet Tồn kho CHƯA trừ thì app vẫn trừ thay (nếu không số này hiện lại thành hàng bán được).
//    Nhớ số tồn trong Sheet lúc ghi phiếu; số của mã đó đổi (kế toán dán tồn mới) thì thôi trừ thay.
//    Ghi bù cho lần xuất cũ: người ghi đánh dấu "kho đã trừ" nên không trừ lần nữa.
// ============================================================
var TAB_DX = 'Xuất từng đợt';
var TD_DX = ['Mã phiếu', 'Mã đơn', 'Ngày xuất', 'Mã hàng', 'Tên hàng', 'Số lượng', 'Đơn vị', 'Quy đổi m²', 'Người nhận / xe', 'Ghi chú',
  'Người ghi', 'Lúc ghi', 'Tồn Sheet lúc ghi', 'Kho đã trừ'];
var TT_LAY_DAN = ['giu', 'xacnhan', 'danggiao']; // còn lấy hàng được

function soM2(qd) { return parseFloat(String(qd || '').replace(',', '.')) || 0; }

function docDot() {
  var sh = layTab(TAB_DX, false);
  if (!sh || sh.getLastRow() < 2) return [];
  var rows = sh.getDataRange().getValues(), h = rows[0].map(chu), c = {}, ds = [], tkGoc = taoTkGoc();
  TD_DX.forEach(function (t) { c[t] = h.indexOf(t); });
  for (var i = 1; i < rows.length; i++) {
    var r = rows[i], o = function (t) { return c[t] < 0 ? '' : r[c[t]]; };
    if (!chu(o('Mã phiếu')) || !chu(o('Mã hàng'))) continue;
    ds.push({ id: chu(o('Mã phiếu')), don: chu(o('Mã đơn')), ngay: isoNgay(o('Ngày xuất')), ma: chu(o('Mã hàng')), ten: chu(o('Tên hàng')), sl: Number(o('Số lượng')) || 0,
      dv: chu(o('Đơn vị')), m2: Number(o('Quy đổi m²')) || 0, nhan: chu(o('Người nhận / xe')), ghiChu: chu(o('Ghi chú')), nguoi: tkGoc(o('Người ghi')),
      luc: o('Lúc ghi') instanceof Date ? o('Lúc ghi').toISOString() : chu(o('Lúc ghi')), tonLuc: o('Tồn Sheet lúc ghi'), daTru: !!chu(o('Kho đã trừ')), _dong: i + 1 });
  }
  return ds;
}

// Gắn vào mỗi đơn: d.dot = các phiếu xuất (cũ trước), item.xuat = số đã lấy.
function ganDot(dsDon, dots) {
  var theoDon = {};
  (dots || docDot()).forEach(function (x) { (theoDon[x.don] = theoDon[x.don] || []).push(x); });
  dsDon.forEach(function (d) {
    var phieu = {}, tong = {};
    d.dot = [];
    (theoDon[d.ma] || []).forEach(function (x) {
      var p = phieu[x.id];
      if (!p) { p = phieu[x.id] = { id: x.id, ngay: x.ngay, nhan: x.nhan, ghiChu: x.ghiChu, nguoi: x.nguoi, luc: x.luc, daTru: true, items: [] }; d.dot.push(p); }
      p.items.push({ ma: x.ma, sl: x.sl, dv: x.dv }); if (!x.daTru) p.daTru = false;
      tong[x.ma] = lam3((tong[x.ma] || 0) + x.sl);
    });
    d.dot.sort(function (a, b) { return a.ngay < b.ngay ? -1 : a.ngay > b.ngay ? 1 : (a.id < b.id ? -1 : 1); });
    d.items.forEach(function (x) { var n = Math.min(Number(x.sl) || 0, tong[x.ma] || 0); x.xuat = lam3(n); if (tong[x.ma]) tong[x.ma] = lam3(tong[x.ma] - n); });
  });
  return dsDon;
}
function conLai(x) { return lam3(Math.max(0, (Number(x.sl) || 0) - (x.xuat || 0))); }
function daLayHet(d) { return d.items.every(function (x) { return conLai(x) <= 0; }); }

// Các dòng đã xuất mà Sheet Tồn kho chưa trừ (đệm 10 phút).
function xuatChoTru() {
  var c = demLay('dxcho'); if (c) return c;
  var ds = docDot().filter(function (x) { return !x.daTru; }).map(function (x) { return { id: x.id, ma: x.ma, sl: x.sl, m2: x.m2, tonLuc: x.tonLuc === '' ? null : Number(x.tonLuc) }; });
  demLuu('dxcho', ds, 600);
  return ds;
}
function danhDauDaTru(ds) { // ds: [{id, ma}] – ma trống = cả phiếu
  var sh = layTab(TAB_DX, false); if (!sh) return 0;
  var cot = dauCot(sh).indexOf('Kho đã trừ') + 1, n = 0;
  docDot().forEach(function (x) {
    if (x.daTru || !ds.some(function (y) { return y.id === x.id && (!y.ma || y.ma === x.ma); })) return;
    sh.getRange(x._dong, cot).setValue('x'); n++;
  });
  demXoa('dxcho');
  return n;
}
// Gọi ĐẦU TIÊN trong getTonKho, khi data còn là số nguyên gốc của Sheet Tồn kho.
function truHangDaXuat(data) {
  var xong = [];
  xuatChoTru().forEach(function (x) {
    var d = data[x.ma], goc = d ? (d._goc === undefined ? d.tong : d._goc) : 0;
    if (x.tonLuc === null || Math.abs(goc - x.tonLuc) > 1e-6) { xong.push({ id: x.id, ma: x.ma }); return; }
    if (!d) return;
    d._goc = goc;
    var sl = d.dvt === 'thùng' || !x.m2 ? x.sl : x.m2, con = Math.min(sl, d.tong);
    d.tong = lam3(d.tong - con); d.choTru = lam3((d.choTru || 0) + con);
    ['nhanh', 'mai', 'cho'].forEach(function (t) { var b = Math.min(d.tier[t] || 0, con); d.tier[t] = lam3((d.tier[t] || 0) - b); con -= b; });
  });
  Object.keys(data).forEach(function (m) { delete data[m]._goc; });
  if (!xong.length) return;
  var lock = LockService.getScriptLock(); // ghi nhớ lại: lần sau số có trùng cũng không trừ thay nữa
  if (lock.tryLock(3000)) try { danhDauDaTru(xong); } finally { lock.releaseLock(); }
}
// Số của phần mềm kho sau khi bỏ hàng đã xuất mà Sheet chưa trừ (dùng cho Kiểm kho).
function tonSauXuat(ma) {
  var t = tonPhanMem(ma), cho = 0;
  xuatChoTru().forEach(function (x) { if (x.ma === ma && x.tonLuc !== null && Math.abs(t.sl - x.tonLuc) <= 1e-6) cho += t.dv === 'thùng' || !x.m2 ? x.sl : x.m2; });
  t.sl = lam3(Math.max(0, t.sl - cho));
  return t;
}

// ---------- Ghi vào đơn ----------
function ghiDon(d, gt) {
  var sh = tabDon(TAB_DON, TD_DON), head = dauCot(sh);
  Object.keys(gt).forEach(function (t) { var c = head.indexOf(t) + 1; if (c > 0) sh.getRange(d._dong, c).setValue(gt[t]); });
}
// Đổi số lượng các mặt hàng của đơn (tab Đơn hàng + Chi tiết đơn).
function ghiHangDon(d) {
  d.tong = d.items.reduce(function (s, x) { return s + (x.tien || 0); }, 0);
  ghiDon(d, { 'Chi tiết (máy)': JSON.stringify(d.items.map(function (x) { var y = {}; Object.keys(x).forEach(function (k) { if (k !== 'xuat') y[k] = x[k]; }); return y; })), 'Tổng tiền': d.tong });
  var sh = layTab(TAB_CT, false); if (!sh || sh.getLastRow() < 2) return;
  var v = sh.getDataRange().getValues(), h = v[0].map(chu), c = function (t) { return h.indexOf(t); }, k = 0;
  for (var i = 1; i < v.length; i++) {
    if (chu(v[i][c('Mã đơn')]) !== d.ma) continue;
    var x = d.items[k++]; if (!x) break;
    sh.getRange(i + 1, c('Số lượng') + 1).setValue(x.sl); sh.getRange(i + 1, c('Quy đổi') + 1).setValue(x.qd || ''); sh.getRange(i + 1, c('Thành tiền') + 1).setValue(x.tien || 0);
  }
}
// Đơn đã "nhả phần còn lại" -> trả về số chừa ban đầu.
function hoiSoChua(d) {
  var doi = false;
  d.items.forEach(function (x) { if (!x.dat) return; x.sl = x.dat.sl; x.qd = x.dat.qd; x.tien = x.dat.tien; delete x.dat; doi = true; });
  return doi;
}
// Sau khi thêm / sửa / xóa đợt: lấy hết -> Đã giao; đơn đã đóng mà còn hàng -> mở lại "Đang chừa hàng".
function dongBoDot(d, ti) {
  var gt = { 'Người xử lý': "'" + ti.user, 'Cập nhật lúc': new Date() }, kq = '';
  if (d.dot.length && daLayHet(d)) {
    gt['Ngày giao'] = ngayTuIso(d.dot[d.dot.length - 1].ngay);
    if (d.tt !== 'dagiao') { gt['Trạng thái'] = TRANG_THAI.dagiao; kq = 'dong'; }
  } else if (d.tt === 'dagiao') { gt['Trạng thái'] = TRANG_THAI.giu; gt['Ngày giao'] = ''; kq = 'mo'; }
  ghiDon(d, gt);
  return kq;
}
function donTheoMa(ma) { return docDon({ noiBo: true }, 5000).filter(function (x) { return x.ma === ma; })[0]; }
function xoaDemDot() { demXoa('giu'); demXoa('dxcho'); }
function chuHang(items) { return items.map(function (x) { return x.ma + ' ' + x.sl + ' ' + x.dv; }).join(', '); }

// Thêm dòng vào tab. items: [{ma, sl}], cu: các dòng cũ của phiếu (khi sửa).
function themDongDot(d, id, o, items, ti, cu) {
  var sh = tabDon(TAB_DX, TD_DX), head = dauCot(sh), theoMa = {}, luc = new Date();
  d.items.forEach(function (x) { if (!theoMa[x.ma]) theoMa[x.ma] = x; });
  var rows = items.map(function (it) {
    var x = theoMa[it.ma], truoc = (cu || []).filter(function (y) { return y.ma === it.ma && !y.daTru; })[0], ton = '';
    if (!o.daTru) try { ton = truoc ? truoc.tonLuc : tonPhanMem(it.ma).sl; } catch (e) { }
    var gt = { 'Mã phiếu': id, 'Mã đơn': d.ma, 'Ngày xuất': ngayTuIso(o.ngay), 'Mã hàng': "'" + it.ma, 'Tên hàng': x.ten || '', 'Số lượng': it.sl, 'Đơn vị': x.dv || '',
      'Quy đổi m²': soM2(x.qd) && x.sl ? Math.round(soM2(x.qd) / x.sl * it.sl * 100) / 100 : '', 'Người nhận / xe': chuO(o.nhan, 120), 'Ghi chú': chuO(o.ghiChu, 300),
      'Người ghi': "'" + ti.user, 'Lúc ghi': luc, 'Tồn Sheet lúc ghi': ton, 'Kho đã trừ': o.daTru ? 'x' : '' };
    return head.map(function (h) { return gt.hasOwnProperty(h) ? gt[h] : ''; });
  });
  sh.getRange(sh.getLastRow() + 1, 1, rows.length, head.length).setValues(rows);
}
// Chữ người dùng gõ: luôn lưu dạng chữ ("67C-123", "0909…", "=…" không bị Sheet đổi).
function chuO(v, dai) { v = chu(v).slice(0, dai); return v ? "'" + v : ''; }
function xoaDongDot(loc) {
  var sh = layTab(TAB_DX, false), n = 0; if (!sh) return 0;
  docDot().filter(loc).reverse().forEach(function (x) { sh.deleteRow(x._dong); n++; });
  return n;
}
function maPhieuXuat(dots) {
  var dau = 'PX' + Utilities.formatDate(new Date(), 'Asia/Ho_Chi_Minh', 'yyMMdd') + '-', n = 0;
  dots.forEach(function (x) { if (x.id.indexOf(dau) === 0) n = Math.max(n, Number(x.id.slice(dau.length)) || 0); });
  return dau + ('00' + (n + 1)).slice(-3);
}

// p: { ma (đơn), id? (sửa phiếu), ngay 'yyyy-mm-dd', items: [{ma, sl}], nhan, ghiChu, daTru }
function luuDot(p, ti) {
  var items = p.items; if (typeof items === 'string') { try { items = JSON.parse(items); } catch (e) { items = []; } }
  var gop = {}; (items || []).forEach(function (x) { var n = Number(String(x && x.sl).replace(',', '.')); if (x && chu(x.ma) && n > 0) gop[chu(x.ma)] = lam3((gop[chu(x.ma)] || 0) + n); });
  if (!Object.keys(gop).length) return { status: 'error', msg: 'Nhập số lượng xuất của ít nhất 1 mã.' };
  if (!ngayTuIso(p.ngay)) return { status: 'error', msg: 'Chọn ngày xuất.' };
  if (chu(p.ngay) > Utilities.formatDate(new Date(), 'Asia/Ho_Chi_Minh', 'yyyy-MM-dd')) return { status: 'error', msg: 'Ngày xuất không được sau hôm nay.' };
  var o = { ngay: chu(p.ngay), nhan: p.nhan, ghiChu: p.ghiChu, daTru: p.daTru === true || p.daTru === 'true' };
  var id = chu(p.id), sua = !!id, lock = LockService.getScriptLock(), d, kq; lock.waitLock(30000);
  try {
    d = donTheoMa(chu(p.ma));
    if (!d) return { status: 'error', msg: 'Không thấy đơn ' + p.ma };
    if (d.loai !== 'chua') return { status: 'error', msg: 'Chỉ đơn chừa hàng mới xuất từng đợt.' };
    var dots = docDot(), cu = dots.filter(function (x) { return x.id === id && x.don === d.ma; });
    if (sua && !cu.length) return { status: 'error', msg: 'Không thấy phiếu ' + id + ' (có thể đã bị xóa).' };
    if (TT_LAY_DAN.indexOf(d.tt) < 0 && !(sua && d.tt === 'dagiao')) return { status: 'error', msg: 'Đơn đang ở trạng thái "' + TRANG_THAI[d.tt] + '" – không ghi đợt xuất được.' };
    var hoi = hoiSoChua(d);
    ganDot([d], dots.filter(function (x) { return x.id !== id; }));
    var con = {}; d.items.forEach(function (x) { con[x.ma] = lam3((con[x.ma] || 0) + conLai(x)); });
    for (var m in gop) {
      if (con[m] === undefined) return { status: 'error', msg: 'Mã ' + m + ' không có trong đơn.' };
      if (gop[m] > con[m] + 1e-9) return { status: 'error', msg: m + ': chỉ còn chừa ' + con[m] + ', không xuất ' + gop[m] + ' được.' };
    }
    if (!o.daTru) demXoa('tonkho'); // đọc lại Sheet để nhớ đúng số tồn lúc này
    if (sua) xoaDongDot(function (x) { return x.id === id; }); else id = maPhieuXuat(dots);
    themDongDot(d, id, o, Object.keys(gop).map(function (k) { return { ma: k, sl: gop[k] }; }), ti, cu);
    if (hoi) ghiHangDon(d);
    ganDot([d]); kq = dongBoDot(d, ti);
  } finally { lock.releaseLock(); }
  xoaDemDot();
  var ct = Object.keys(gop).map(function (k) { return k + ' ' + gop[k]; }).join(', ');
  ghiNhatKy(ti, sua ? 'Sửa đợt xuất' : 'Xuất 1 đợt', d.ma, id + ' · ngày ' + o.ngay.split('-').reverse().join('/') + ' · ' + ct + (chu(o.nhan) ? ' · nhận: ' + chu(o.nhan) : '') +
    (kq === 'dong' ? ' · khách đã lấy hết → Đã giao' : kq === 'mo' ? ' · mở lại đơn' : ''));
  return { status: 'ok', id: id, msg: (sua ? 'Đã sửa phiếu ' : 'Đã ghi phiếu ') + id + (kq === 'dong' ? ' – khách đã lấy hết, đơn chuyển sang Đã giao' : kq === 'mo' ? ' – đơn mở lại, còn hàng đang chừa' : '') };
}

function xoaDot(p, ti) {
  var id = chu(p.id), lock = LockService.getScriptLock(), x, d, kq = ''; lock.waitLock(30000);
  try {
    var dots = docDot(), cu = dots.filter(function (y) { return y.id === id; }); x = cu[0];
    if (!x) return { status: 'error', msg: 'Không thấy phiếu ' + id };
    d = donTheoMa(x.don);
    xoaDongDot(function (y) { return y.id === id; });
    if (d) { if (hoiSoChua(d)) ghiHangDon(d); ganDot([d]); kq = dongBoDot(d, ti); }
    x = { don: x.don, ct: chuHang(cu) };
  } finally { lock.releaseLock(); }
  xoaDemDot();
  ghiNhatKy(ti, 'Xóa đợt xuất', x.don, id + ' · ' + x.ct + (kq === 'mo' ? ' · mở lại đơn' : ''));
  return { status: 'ok', msg: 'Đã xóa phiếu ' + id + (kq === 'mo' ? ' – đơn mở lại "Đang chừa hàng"' : '') };
}

// Khách không lấy nữa: đơn chốt theo số đã lấy, phần chưa lấy trả lại cho khách khác.
function nhaConLai(p, ti) {
  var lock = LockService.getScriptLock(), d, nha = []; lock.waitLock(30000);
  try {
    d = donTheoMa(chu(p.ma));
    if (!d) return { status: 'error', msg: 'Không thấy đơn ' + p.ma };
    if (TT_LAY_DAN.indexOf(d.tt) < 0) return { status: 'error', msg: 'Đơn không còn chừa hàng.' };
    ganDot([d]);
    if (!d.dot.length) return { status: 'error', msg: 'Đơn chưa xuất đợt nào – dùng "Nhả hàng".' };
    d.items.forEach(function (x) {
      var c = conLai(x); if (!c) return;
      nha.push({ ma: x.ma, sl: c, dv: x.dv });
      x.dat = { sl: x.sl, qd: x.qd || '', tien: x.tien || 0 };
      var tl = x.sl ? x.xuat / x.sl : 0;
      x.sl = x.xuat; x.tien = Math.round(x.dat.tien * tl); x.qd = soM2(x.dat.qd) ? Math.round(soM2(x.dat.qd) * tl * 100) / 100 + ' m²' : '';
    });
    ghiHangDon(d); dongBoDot(d, ti);
  } finally { lock.releaseLock(); }
  xoaDemDot();
  ghiNhatKy(ti, 'Nhả phần còn lại', d.ma, 'trả lại ' + chuHang(nha) + ' · đơn chốt ' + tienVN(d.tong));
  return { status: 'ok', msg: 'Đã nhả ' + chuHang(nha) + ' – đơn chốt theo số đã lấy' };
}

function khoDaTru(p, ti) {
  var id = chu(p.id), n, lock = LockService.getScriptLock(); lock.waitLock(20000);
  try { n = danhDauDaTru([{ id: id }]); } finally { lock.releaseLock(); }
  if (!n) return { status: 'error', msg: 'Phiếu ' + id + ' đã đánh dấu từ trước.' };
  ghiNhatKy(ti, 'Đợt xuất: kho đã trừ', '', id);
  return { status: 'ok', msg: id + ': app theo số trong Sheet Tồn kho' };
}
