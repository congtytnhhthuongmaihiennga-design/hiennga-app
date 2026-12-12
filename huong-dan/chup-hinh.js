// Chụp hình cho trang hướng dẫn (dữ liệu thử, có khoanh đỏ + số khớp với số bước trong noi-dung.js).
// Cần app chế độ thử ở cổng 3460. Chạy: node huong-dan/chup-hinh.js [mã hình cần chụp lại]
const { moChrome } = require('./nguon-video-3/cdp.js'), path = require('path'), fs = require('fs');
const OUT = path.join(__dirname, 'hinh'), CHI = process.argv.slice(2); fs.mkdirSync(OUT, { recursive: true });
const G = 'http://localhost:3460/', w = ms => `await new Promise(r => setTimeout(r, ${ms}));`;
const AD = { token: 'demo', role: 'admin', username: 'admin', name: 'Quản trị' }, NV = { token: 'demo', role: 'nv', username: 'nv', name: 'NV Lan', sdt: '0909000222' }, DL = { token: 'demo', role: 'khachhang', username: 'daily', name: 'Đại lý mẫu', tenCty: 'Cửa hàng VLXD Mẫu', sdt: '0909000111' };
const GACH = 'GM6001200001', CHUA = 'HN261128-002';
const go = (s, v) => `{ const o = document.querySelector(${JSON.stringify(s)}); o.value = ${JSON.stringify(v)}; o.dispatchEvent(new Event('input', { bubbles: true })); o.dispatchEvent(new Event('change', { bubbles: true })); }`;
const bam = (s, ms) => `{ const o = document.querySelector(${JSON.stringify(s)}); if (!o) throw new Error('không thấy ' + ${JSON.stringify(s)}); o.click(); } ${w(ms || 500)}`;
const giua = s => `document.querySelector(${JSON.stringify(s)}).scrollIntoView({ block: 'center' }); ${w(150)}`, dau = s => `document.querySelector(${JSON.stringify(s)}).scrollIntoView({ block: 'start' }); ${w(150)}`;
const ngan = { ngan: 1 }, sp = `location.hash = 'n=gach&sp=${GACH}'; ${w(900)}`;
const qt = t => bam(`[data-qt=${t}]`, 1700), moDon = ma => `location.hash = ''; ${qt('don')} ${bam(`[data-don="${ma}"]`, 1400)}`;
// [mã hình, tài khoản, việc cần làm, [[số bước, ô cần khoanh]…], tùy chọn]
const APP = [
  ['tim', null, `location.hash = 'n=gach'; ${w(900)}`, [[1, 'input[type=search]'], [2, '.chip[data-act=loc]'], [3, '[data-act=doi-kieu]']]],
  ['loc', null, `location.hash = 'n=gach'; ${w(900)} ${bam('.chip[data-act=loc]')}`, []],
  ['chitiet', null, sp, [[1, '.anh-lon'], [2, '.ct-video'], [3, '.gia-chinh']]],
  ['thung', null, `${sp} ${go('#qd-m2', '25')} ${giua('#qd-m2')}`, [[4, '#qd-m2']]],
  ['dangnhap', null, `location.hash = ''; ${bam('[data-act=dang-nhap]')}`, []],
  ['dathang', DL, `${sp} ${go('#dh-sl', '12')} ${giua('#dh-sl')}`, [[1, '#dh-sl'], [2, '[data-act=them-gio]']]],
  ['giohang', DL, `${bam('[data-act=gio-hang]', 700)}`, [[3, '.tem-sl'], [4, '[data-act=gui-don]']], { gio: 1 }],
  ['chua', DL, `${bam('[data-act=gio-hang]', 700)} ${bam('[data-don-loai=chua]')} ${go('[data-don=chuaCho]', 'Anh Tâm – nhà phố Bình Khánh')} ${giua('.chua-box')}`, [[1, '[data-don-loai=chua]'], [2, '.chua-box .chips'], [3, '[data-don=chuaCho]'], [4, '[data-act=gui-don]']], { gio: 1 }],
  ['donuatoi', DL, `${bam('[data-act=gio-hang]', 600)} ${bam('[data-gio-tab=dang]', 1000)} ${bam(`[data-dn="${CHUA}"]`)}`, [[1, '[data-gio-tab=dang]'], [2, '.dn .tt'], [3, '.dn-dot'], [4, '[data-xin-mo]']]],
  ['guilink', NV, sp, [[2, '[data-act=chep]']]],
  ['khachxem', null, `location.hash = 'xem=${GACH}&ch=' + encodeURIComponent('Hiển Nga – NV Lan') + '&dt=0909000222'; ${w(900)}`, []],
  ['gioanh', NV, `location.hash = 'n=gach'; ${w(900)} document.querySelectorAll('[data-anh-tick]')[0].click(); document.querySelectorAll('[data-anh-tick]')[2].click(); ${w(400)}`, [[1, '[data-anh-tick]'], [2, '#gio-anh-nut']]],
  ['gioanh2', NV, `location.hash = 'n=gach'; ${w(900)} document.querySelectorAll('[data-anh-tick]')[0].click(); document.querySelectorAll('[data-anh-tick]')[2].click(); ${w(300)} ${bam('#gio-anh-nut', 2500)}`, [[3, '[data-ga-dt=le]'], [4, '#ga-nut']]],
  ['tonnv', NV, `${sp} ${giua('.ton-giu')}`, [[1, '.ton-lon'], [2, '.ton-giu']]],
  ['menu', NV, `location.hash = ''; ${w(400)} ${bam('[data-act=menu]')}`, [[1, '[data-act=mo-quan-tri]']]],
];
const QT = [
  ['tong', qt('tong'), [[1, '.qt-the, .qt-so']]],
  ['don', qt('don'), [[1, '.qt-loc'], [2, '.qt-nguoi-chua'], [3, 'tr[data-don]']]],
  ['duyetdon', moDon('HN261104-007'), [[4, '[data-qt-tt=xacnhan]']], ngan],
  ['duyetchua', `${moDon('HN261029-003')} ${giua('.qt-gh')}`, [[2, '.qt-coc'], [3, '.qt-gh'], [4, '[data-qt-tt=xacnhan]'], [5, '[data-qt-tt=huy]']], ngan],
  ['xuatdot', `${moDon(CHUA)} ${dau('#dx-khung')}`, [[1, '[data-dx^=moi]'], [5, '.dx-cho'], [6, '[data-dx^=nha]']], ngan],
  ['xuatdot2', `${moDon(CHUA)} ${bam('[data-dx^=moi]')} ${go('[data-dx-sl]', '5')} ${go('[data-dx-o=nhan]', 'Xe 67C-123.45')} ${dau('.dx-form')}`, [[2, '[data-dx-o=ngay]'], [3, '.dx-nhap'], [4, '[data-dx^=luu]']], ngan],
  ['giao', `await window.DEMO_API('capNhatDon', { ma: 'HN261104-007', tt: 'xacnhan' }, ${JSON.stringify(AD)}); ${bam('[data-qt-act=lam-moi]', 1500)} ${qt('giao')}`, [[1, 'tr[data-don]']], { truoc: qt('don') }],
  ['giao2', `await window.DEMO_API('capNhatDon', { ma: 'HN261104-007', tt: 'xacnhan' }, ${JSON.stringify(AD)}); ${bam('[data-qt-act=lam-moi]', 1500)} ${bam('[data-don="HN261104-007"]', 1200)}`, [[2, '[data-qt-tt=danggiao]'], [3, '[data-qt-tt=dagiao]']], { ngan: 1, truoc: qt('don') }],
  ['baogia', `${qt('baogia')} ${bam('[data-bg]', 1500)}`, [[2, '[data-bg-f=khach]'], [3, '#qt-bg-tim'], [4, '[data-bg-dvt], .bg-bang'], [5, '[data-qt-act=bg-luu]'], [6, '[data-qt-act=bg-in]']]],
  ['xoadon', `${qt('don')} document.querySelectorAll('[data-chon-don]')[0].click(); ${w(300)}`, [[1, '[data-chon-don]'], [2, '[data-qt-act=xoa-don-chon]']]],
  ['sanpham', qt('sanpham'), [[1, '[data-qt-act=sp-moi]'], [2, '[data-qt-act=sp-thieu]'], [3, 'button[data-sp-sua]'], [4, '[data-sp-an]']]],
  ['sanpham2', `${qt('sanpham')} ${bam('[data-sp-sua]', 900)} ${dau('[data-ds-link=anh]')} document.getElementById('qt-ngan').scrollTop -= 90;`, [[5, '[data-them-link=anh]'], [6, '[data-them-link=video]'], [7, '[data-qt-act=luu-sp]']], ngan],
  ['gia', qt('gia'), [[1, '#qt-gia-q'], [2, 'tbody tr input'], [3, '[data-gia-luu]']]],
  ['ton', `${qt('ton')} document.querySelector('details.qt-ton-hd').open = true; ${dau('details.qt-ton-hd')}`, [[1, '.qt-ton-hd a.btn'], [3, '[data-qt-act=lam-moi-ton]']]],
  ['phieunhap', `${qt('ton')} ${bam('[data-qt-act=pn-moi]', 700)} ${go('#pn-kho', 'Kho chính')} ${go('#pn-ncc', 'Viglacera – HĐ 0009876')} ${go('#pn-tim', 'GM6006')} ${w(200)} ${bam('#pn-kq [data-pn-them]')} ${go('[data-pn-sl="0"]', '40')}`, [[2, '#pn-ngay'], [3, '#pn-tim'], [4, '[data-pn-sl="0"]'], [5, '[data-qt-act=pn-luu]']], ngan],
  ['tuoiton', `${qt('ton')} document.querySelector('.qt-tuoi-loc').closest('.qt-khung').scrollIntoView(); ${w(200)}`, [[1, '.qt-tuoi-loc'], [2, '[data-tuoi-loc=chua]'], [3, '[data-tuoi-sua]']]],
  ['suaton', `${qt('ton')} ${bam('[data-qt-act=dc-moi]', 600)} ${go('#dc-tim', 'GM600600003')} ${w(200)} ${bam('[data-dc-chon]')} ${go('#dc-thuc', '60')} ${bam('[data-dc-lydo]')}`, [[2, '#dc-thuc'], [3, '[data-dc-lydo].on'], [4, '[data-qt-act=dc-luu]']], ngan],
  ['soton', `${qt('ton')} ${giua('.qt-so-ton')}`, [[1, '#qt-nguong'], [2, '[data-qt-act=tai-so-ton]']]],
  ['tem', `${qt('tem')} ${bam('[data-tem-kho=the]')} document.querySelectorAll('[data-tem-them]')[0].click(); ${w(300)} document.querySelectorAll('[data-tem-them]')[2].click(); ${w(400)}`, [[1, '[data-tem-them]'], [2, '.tm-phai .tm-chip'], [4, '[data-qt-act=tem-in]']], { rong: 1180, cao: 900 }],
  ['temnhiet', `${qt('tem')} ${bam('[data-tem-kho=nho]')} document.querySelectorAll('[data-tem-them]')[0].click(); ${w(400)} ${bam('[data-qt-act=tem-anh]', 1500)}`, [[3, '#tm-gui, #tm-tai']], ngan],
  ['baocao', qt('baocao'), [[1, '[data-bc-ky]'], [2, '[data-qt-act=xuat-bc]']]],
  ['nhatky', qt('nhatky'), [[1, '#qt-nk-q']]],
  ['taikhoan', qt('taikhoan'), [[1, '[data-qt-act=tk-moi]']]],
  ['taikhoan2', `${qt('taikhoan')} ${bam('[data-qt-act=tk-moi]', 600)}`, [[3, '[data-qt-act=luu-tk]']], ngan],
  ['nhanvien', qt('nhanvien'), [[1, '.qt-main input[type=checkbox]'], [2, '[data-nv-luu]']]],
];
// Ảnh minh họa: mặt gạch tự vẽ (ảnh mẫu trên Drive không tải được ở localhost)
const GACH_GIA = `(() => { const ve = i => { const c = document.createElement('canvas'); c.width = c.height = 600; const g = c.getContext('2d'); const M = [['#d9d2c3','#c4bba8'],['#cfd4d8','#b9c0c6'],['#d8c3a5','#c3a87f'],['#e6e1d8','#d2cbbd']][i % 4];
    g.fillStyle = M[0]; g.fillRect(0, 0, 600, 600); g.strokeStyle = M[1]; let r = 7 + i; const n = () => (r = (r * 9301 + 49297) % 233280) / 233280;
    for (let k = 0; k < 34; k++) { g.lineWidth = 1 + n() * 5; g.globalAlpha = .25 + n() * .5; g.beginPath(); let x = n() * 600, y = n() * 600; g.moveTo(x, y); for (let j = 0; j < 4; j++) { x += n() * 190 - 70; y += n() * 120 - 40; g.lineTo(x, y); } g.stroke(); }
    g.globalAlpha = 1; g.strokeStyle = '#fff'; g.lineWidth = 6; g.strokeRect(3, 3, 594, 594); g.beginPath(); g.moveTo(300, 0); g.lineTo(300, 600); g.moveTo(0, 300); g.lineTo(600, 300); g.stroke(); return c.toDataURL('image/jpeg', .8); };
  const kho = [ve(0), ve(1), ve(2), ve(3)]; let dem = 0; const thay = () => document.querySelectorAll('img').forEach(im => { const u = im.getAttribute('src') || ''; if (/drive\\.google|lh3\\.googleusercontent/.test(u)) im.src = kho[dem++ % 4]; });
  addEventListener('DOMContentLoaded', () => { new MutationObserver(thay).observe(document.documentElement, { subtree: true, childList: true, attributes: true, attributeFilter: ['src'] }); thay(); }); })();`;
const VE = ds => `document.querySelectorAll('.hd-o').forEach(x => x.remove()); const thieu = []; ${JSON.stringify(ds)}.forEach(([n, s]) => {
  const e = [...document.querySelectorAll(s)].find(x => x.getBoundingClientRect().width > 0); if (!e) { thieu.push(s); return; }
  const r = e.getBoundingClientRect(); if (r.bottom < 0 || r.top > innerHeight) { thieu.push(s + ' (ngoài khung)'); return; }
  const d = document.createElement('div'); d.className = 'hd-o'; d.style.cssText = 'position:fixed;z-index:9999;pointer-events:none;border:3px solid #E00000;border-radius:10px;left:' + Math.max(2, r.left - 4) + 'px;top:' + Math.max(2, r.top - 4) + 'px;width:' + Math.min(innerWidth - 4 - Math.max(2, r.left - 4), r.width + 8) + 'px;height:' + Math.min(innerHeight - 4 - Math.max(2, r.top - 4), r.height + 8) + 'px;box-sizing:border-box';
  d.innerHTML = '<b style="position:absolute;' + (r.left < 20 ? 'left:4px' : 'left:-14px') + ';top:' + (r.top < 20 ? '4px' : '-14px') + ';min-width:26px;height:26px;border-radius:13px;background:#E00000;color:#fff;font:700 16px/26px Arial;text-align:center;box-shadow:0 0 0 2px #fff">' + n + '</b>'; document.body.appendChild(d); });
  const t = document.getElementById('toast'); if (t) t.style.visibility = 'hidden'; const b = document.getElementById('demo-bar'); if (b) b.hidden = true; return thieu;`;
(async () => {
  const ch = await moChrome(9360); let loi = 0;
  const lam = async (ma, sess, url, js, dsO, o, kh) => {
    if (CHI.length && !CHI.includes(ma)) return;
    const p = await ch.trang(); await p.khung(...kh);
    await p.truocKhiMo('localStorage.clear();' + (sess ? 'localStorage.setItem("hn_sess", ' + JSON.stringify(JSON.stringify(sess)) + ');' : '') + (o && o.gio ? 'localStorage.setItem("hn_giohang", ' + JSON.stringify(JSON.stringify([{ ma: GACH, sl: 12 }, { ma: 'VS001', sl: 1 }])) + ');' : '') + GACH_GIA);
    await p.mo(url, 1700);
    try { await p.chay('const b = document.getElementById("demo-bar"); if (b) b.hidden = true;'); if (o && o.truoc) await p.chay(o.truoc); await p.chay(js); const t = await p.chay(VE(dsO)); if (t.length) { console.log('THIẾU', ma, t.join(' | ')); loi++; } }
    catch (e) { console.log('LỖI', ma, e.message.split('\n')[0]); loi++; }
    let v = null; if (kh[3] !== true) v = o && o.ngan ? { x: kh[0] - 620, width: 620 } : { x: 230, width: kh[0] - 230 };
    await p.chup(path.join(OUT, ma + '.webp'), v); await p.dong();
  };
  for (const [ma, s, js, ds, o] of APP) await lam(ma, s, G + '?demo=1', js, ds, o, [390, 780, 2, true]);
  for (const [ma, js, ds, o] of QT) await lam(ma, AD, G + 'quan-tri.html?demo=1', js, ds, o, [(o && o.rong) || 1060, (o && o.cao) || 720, 1.5]);
  await ch.dong(); console.log(loi ? loi + ' hình cần xem lại' : 'Chụp xong, đủ ô khoanh');
})().catch(e => { console.error(e); process.exit(1); });
