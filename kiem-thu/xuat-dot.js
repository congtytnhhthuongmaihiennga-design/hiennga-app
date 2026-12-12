// Kiểm thử "Xuất từng đợt" (đơn chừa, khách lấy dần). Chạy: node kiem-thu/xuat-dot.js
const G = 'GHT.BC6600T', L = 'L284';
const T = require('./gia-lap.js')({
  'Giá': [['Hãng', 'Nhóm hàng', 'Mã hàng', 'Tên hàng', 'Kích cỡ / Quy cách', 'Đơn vị', 'Đóng gói', 'Giá niêm yết', 'Giá đại lý'],
    ['HT', 'Gạch ốp lát', G, 'Gạch HT 60x60 (4v/th)', '60x60', 'm²', '4 viên/thùng · 1,44 m²/thùng', 258000, 215000], ['Inax', 'Thiết bị vệ sinh', L, 'Chân lavabo', '', 'cái', '', 700000, 650000]],
  'Tồn kho': [['Mã vật tư', 'Tên vật tư', 'ĐVT', 'Tồn', 'Kho'], [G, 'Gạch HT 60x60 (4v/th)', 'vien1.44', 100, 'K1'], [L, 'Chân lavabo', 'cái', 10, 'K1']],
  'Ảnh': [['Mã sản phẩm', 'Tên sản phẩm', 'Link Drive hình ảnh']],
  'Users': [['Username', 'Họ tên', 'Vai trò', 'Mật khẩu mới', 'PasswordHash', 'Tên công ty', 'SĐT', 'Địa chỉ', 'Khóa', 'Quyền', 'Gmail'],
    ['admin', 'Linh', 'admin', 'thu12345', '', '', '', '', '', '', ''], ['0909111222', 'Đại lý 1', 'khachhang', 'thu12345', '', 'VLXD A', '0909111222', 'LX', '', '', ''],
    ['kho', 'Thủ kho', 'nv', 'thu12345', '', '', '', '', '', 'giao', ''], ['sale', 'Sale', 'nv', 'thu12345', '', '', '', '', '', 'don', '']]
});
const { post, ok, tabs } = T, vao = u => post({ action: 'login', username: u, password: 'thu12345' }).token;
const ad = vao('admin'), dl = vao('0909111222'), kho = vao('kho'), sale = vao('sale');
const ymd = n => { const d = new Date(Date.now() + n * 864e5); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };
const ton = ma => post({ action: 'getTonKho', t: ad }).data[ma] || {}, don = ma => post({ action: 'dsDon', t: ad }).data.find(d => d.ma === ma);
const dan = (ma, sl) => { tabs['Tồn kho'].find(r => r[0] === ma)[3] = sl; T.chay("demXoa('tonkho')"); };
const chua = items => { const r = post({ action: 'taoDon', t: dl, loai: 'chua', soNgay: 7, hinhThuc: 'nhan', items }); post({ action: 'capNhatDon', t: ad, ma: r.ma, tt: 'giu' }); return r.ma; };

const A = chua([{ ma: G, sl: 50 }, { ma: L, sl: 4 }]);
ok(don(A).tt === 'giu' && ton(G).tong === 50 && ton(L).tong === 6, 'chừa 50 thùng + 4 cái: được bán 50 / 6');
const x1 = { action: 'luuDot', ma: A, ngay: ymd(0), items: [{ ma: G, sl: 20 }], nhan: '67C-123.45' };
ok(post({ ...x1, t: sale }).msg === 'forbidden' && post({ ...x1, t: dl }).msg === 'forbidden', 'sale không có quyền kho / đại lý: không ghi được');
ok(/chỉ còn chừa 50/.test(post({ ...x1, t: kho, items: [{ ma: G, sl: 51 }] }).msg), 'xuất quá số còn chừa: từ chối');
ok(post({ ...x1, t: kho, ngay: ymd(1) }).status === 'error' && post({ ...x1, t: kho, items: [] }).status === 'error' && post({ ...x1, t: kho, items: [{ ma: 'LA', sl: 1 }] }).status === 'error', 'ngày mai / không số lượng / mã lạ: từ chối');
const r1 = post({ ...x1, t: kho });
ok(r1.status === 'ok' && don(A).items[0].xuat === 20 && don(A).dot.length === 1 && don(A).dot[0].nhan === '67C-123.45', 'đợt 1 xuất 20: ' + r1.msg);
let t = ton(G);
ok(t.tong === 50 && t.tonGoc === 80 && t.giu === 30 && t.choTru === 20, 'Sheet chưa dán tồn mới: được bán VẪN 50 (tồn thực 80, còn chừa 30)');
dan(G, 80); t = ton(G);
ok(t.tong === 50 && t.giu === 30 && !t.choTru, 'kế toán dán tồn mới 80: được bán 50, không trừ 2 lần');
dan(G, 100); ok(ton(G).tong === 70 && !ton(G).choTru, 'sau đó nhập thêm 20 (về lại số 100): không trừ nhầm đợt cũ');
dan(G, 80);
const r2 = post({ action: 'luuDot', t: kho, ma: A, ngay: ymd(-7), items: [{ ma: G, sl: 10 }], daTru: true });
ok(r2.status === 'ok' && ton(G).giu === 20 && ton(G).tong === 60 && don(A).dot[0].id === r2.id, 'ghi bù đợt tuần trước (kho đã trừ): còn chừa 20, xếp đúng thứ tự ngày');
ok(/Nhả phần còn lại/.test(post({ action: 'capNhatDon', t: ad, ma: A, tt: 'huy' }).msg) && don(A).tt === 'giu', 'đã lấy một phần: không hủy cả đơn');
const cua = post({ action: 'donCuaToi', t: dl }).data.find(d => d.ma === A);
ok(cua.items[0].xuat === 30 && cua.dot.length === 2 && !('ghiChu' in cua.dot[0]) && !('daTru' in cua.dot[0]), 'đại lý thấy đã lấy 30, không thấy ghi chú nội bộ');
const s1 = post({ action: 'luuDot', t: kho, ma: A, id: r1.id, ngay: ymd(0), items: [{ ma: G, sl: 15 }, { ma: L, sl: 1 }] });
ok(s1.status === 'ok' && don(A).items[0].xuat === 25 && don(A).items[1].xuat === 1 && don(A).dot.length === 2, 'sửa đợt 1 thành 15 thùng + 1 cái: không nhân đôi');
ok(post({ action: 'xoaDot', t: kho, id: r1.id }).status === 'ok' && don(A).items[0].xuat === 10 && don(A).items[1].xuat === 0, 'xóa đợt 1');
let bc = post({ action: 'baoCao', t: ad, tu: ymd(-1), den: ymd(0) }).data;
ok(bc.doanhSo === Math.round(50 * 1.44 * 215000 * 10 / 50), 'báo cáo: đơn đang lấy dần tính doanh số phần đã lấy (' + bc.doanhSo + ')');
// lấy hết -> tự đóng
const r3 = post({ action: 'luuDot', t: kho, ma: A, ngay: ymd(0), items: [{ ma: G, sl: 40 }, { ma: L, sl: 4 }] });
ok(/lấy hết/.test(r3.msg) && don(A).tt === 'dagiao', 'lấy hết: đơn tự sang Đã giao');
ok(ton(G).tong === 40 && ton(G).choTru === 40 && !ton(G).giu, 'đơn đã đóng mà Sheet chưa trừ: vẫn không bán lại 40 thùng vừa xuất');
ok(post({ action: 'khoDaTru', t: kho, id: r3.id }).status === 'ok' && ton(G).tong === 80, 'bấm "Kho đã trừ": theo số Sheet');
ok(/đợt/.test(post({ action: 'capNhatDon', t: ad, ma: A, tt: 'moi' }).msg) && don(A).tt === 'dagiao', 'đơn đóng bằng đợt xuất: không đổi trạng thái tay');
ok(/mở lại/.test(post({ action: 'xoaDot', t: kho, id: r3.id }).msg) && don(A).tt === 'giu' && ton(G).giu === 40, 'xóa đợt cuối: đơn mở lại, chừa tiếp 40');
// nhả phần còn lại
ok(post({ action: 'nhaConLai', t: kho, ma: A }).msg === 'forbidden', 'thủ kho không có quyền nhả');
const tong0 = don(A).tong, n1 = post({ action: 'nhaConLai', t: ad, ma: A }); let a = don(A);
ok(n1.status === 'ok' && a.tt === 'dagiao' && a.items[0].sl === 10 && a.items[0].qd === '14.4 m²' && a.tong === 14.4 * 215000 && a.items[1].sl === 0 && ton(G).tong === 80, 'nhả phần còn lại: đơn chốt 10 thùng = ' + a.tong + ', tồn trả đủ');
ok(tabs['Chi tiết đơn'].filter(r => r[0] === A)[0][5] === 10, 'tab Chi tiết đơn khớp số chốt');
post({ action: 'luuDot', t: kho, ma: A, id: r2.id, ngay: ymd(-7), items: [{ ma: G, sl: 12 }], daTru: true }); a = don(A);
ok(a.tt === 'giu' && a.items[0].sl === 50 && a.items[0].xuat === 12 && a.tong === tong0, 'sửa đợt của đơn đã nhả: mở lại đủ 50 thùng, tổng tiền như cũ');
// chuyển thành đơn giao phần còn lại
T.chay("PropertiesService.getScriptProperties().setProperty('EMAIL_KHO','kho@thu.test')");
post({ action: 'capNhatDon', t: ad, ma: A, tt: 'xacnhan' });
ok(/GHT\.BC6600T – 38 thùng/.test(T.mail[T.mail.length - 1].body) && ton(G).giu === 38, 'chuyển đơn giao: báo kho đúng phần còn lại 38');
post({ action: 'capNhatDon', t: kho, ma: A, tt: 'dagiao' }); a = don(A);
ok(a.tt === 'dagiao' && a.dot.length === 2 && a.items[0].xuat === 50 && ton(G).tong === 42 && ton(G).choTru === 38, 'bấm Đã giao: tự ghi đợt cuối 38 thùng, tồn vẫn trừ tới khi dán mới');
// kiểm kho khi còn hàng chờ trừ: Sheet 80, thực tế 42
ok(/không lệch/.test(post({ action: 'luuDieuChinh', t: ad, ma: G, thuc: 42, lyDo: 'Đếm sai' }).msg), 'kiểm kho: 42 = 80 − 38 vừa xuất → không báo lệch');
post({ action: 'luuDieuChinh', t: ad, ma: G, thuc: 40, lyDo: 'Hàng vỡ / hỏng' });
ok(ton(G).tong === 40 && ton(G).dc.lech === -2, 'đếm còn 40: chỉ lệch −2'); dan(G, 42); ok(ton(G).tong === 40, 'dán tồn mới 42: vẫn 40');
// xóa đơn dọn luôn đợt xuất
post({ action: 'xoaDon', t: ad, ds: [A] }); ok(tabs['Xuất từng đợt'].length === 1, 'xóa đơn: dọn luôn các đợt xuất');
const B = chua([{ ma: L, sl: 2 }]); post({ action: 'capNhatDon', t: ad, ma: B, tt: 'huy' }); ok(don(B).tt === 'huy', 'đơn chưa lấy đợt nào: Nhả hàng như cũ');
ok(post({ action: 'luuDot', t: kho, ma: B, ngay: ymd(0), items: [{ ma: L, sl: 1 }] }).status === 'error', 'đơn đã hủy: không ghi đợt xuất');
ok(post({ action: 'nhatKy', t: ad }).data.some(x => x.hd === 'Xuất 1 đợt'), 'nhật ký có ghi đợt xuất');
T.xong();
