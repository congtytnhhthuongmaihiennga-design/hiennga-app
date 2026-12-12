// Rà toàn bộ thao tác (dữ liệu thử): bấm mọi nút / ô chọn, gõ giá trị sai vào ô nhập; bắt lỗi chạy + chỗ tràn ngang.
// Cần app chế độ thử ở cổng 3460. Chạy: node kiem-thu/ui-ra-soat.js [app|qt] [rộng] [cao]
const { moChrome } = require('../huong-dan/nguon-video-3/cdp.js');
const G = 'http://localhost:3460/', w = ms => `await new Promise(r => setTimeout(r, ${ms}));`;
const NHOM = process.argv[2] || 'app', RONG = Number(process.argv[3]) || 360, CAO = Number(process.argv[4]) || 740;
const AD = { token: 'demo', role: 'admin', username: 'admin', name: 'Quản trị' }, NV = { token: 'demo', role: 'nv', username: 'nv', name: 'Trâm' }, DL = { token: 'demo', role: 'khachhang', username: 'daily', name: 'Đại lý mẫu tên rất dài để thử', tenCty: 'Cửa hàng Vật liệu xây dựng Mẫu Tên Rất Dài', sdt: '0909000111' };
const BAT = `window.__loi = []; addEventListener('error', e => { if (e.message) __loi.push(e.message + ' @' + (e.filename || '').split('/').pop() + ':' + e.lineno); }, true);
  addEventListener('unhandledrejection', e => __loi.push('promise: ' + (e.reason && e.reason.message || e.reason))); const _ce = console.error; console.error = (...a) => { __loi.push('console: ' + a.join(' ')); _ce(...a); };
  window.print = () => {}; window.open = () => null; navigator.clipboard && (navigator.clipboard.writeText = () => Promise.resolve()); navigator.share = () => Promise.resolve(); navigator.canShare = () => true;`;
// phần đang thấy trên cùng: ngăn/sheet nếu mở, không thì cả trang
const VUNG = `const vung = [document.querySelector('.video-nen'), document.getElementById('qt-ngan'), document.getElementById('sheet')].find(x => x && !x.hidden) || document.body;`;
const SOAT = `${VUNG} const kq = [], W = document.documentElement.clientWidth;
  if (document.documentElement.scrollWidth > W + 2) kq.push('trang cuộn ngang ' + (document.documentElement.scrollWidth - W) + 'px');
  if (vung !== document.body && vung.scrollWidth > vung.clientWidth + 2) kq.push('ngăn cuộn ngang ' + (vung.scrollWidth - vung.clientWidth) + 'px');
  const trongCuon = e => { for (let p = e.parentElement; p && p !== document.body; p = p.parentElement) { const s = getComputedStyle(p).overflowX; if ((s === 'auto' || s === 'scroll' || s === 'hidden') && p !== vung) return true; } return false; };
  for (const e of vung.querySelectorAll('*')) { const r = e.getBoundingClientRect(); if (!r.width || !r.height) continue; if ((r.right > W + 2 || r.left < -2) && !trongCuon(e)) { kq.push('tràn: ' + (e.className || e.tagName).toString().slice(0, 40) + ' "' + (e.innerText || '').trim().slice(0, 25).replace(/\\s+/g, ' ') + '"'); break; } }
  const t = vung.innerText || ''; const rac = t.match(/undefined|NaN|\\[object|Invalid Date|\\bnull\\b/); if (rac) kq.push('chữ lạ "' + rac[0] + '": …' + t.slice(Math.max(0, rac.index - 40), rac.index + 30).replace(/\\s+/g, ' '));
  const loi = window.__loi.splice(0); return kq.concat(loi);`;
const BO = '[data-act=dang-xuat],[data-qt-act=dang-xuat],[data-act=mo-quan-tri],[data-qt-act=pn-quet],[data-act=thu-lai]';
const DS = `${VUNG} return [...vung.querySelectorAll('button, input[type=checkbox], input[type=radio], tr.dong')].filter(e => e.getBoundingClientRect().width && !e.disabled && !e.matches('${BO}')).map(e => (e.getAttribute('data-act') || e.getAttribute('data-qt-act') || [...e.attributes].filter(a => a.name.startsWith('data-')).map(a => a.name).join() || e.className || e.tagName) + '|' + (e.innerText || '').trim().slice(0, 18).replace(/\\s+/g, ' '));`;
const BAM = i => `${VUNG} const e = [...vung.querySelectorAll('button, input[type=checkbox], input[type=radio], tr.dong')].filter(e => e.getBoundingClientRect().width && !e.disabled && !e.matches('${BO}'))[${i}]; if (e) e.click(); ${w(450)}`;
const PHA = `${VUNG} const sai = ['', '-5', 'abc', '999999999999', '<img src=x onerror=__loi.push("XSS")>', '0', '1,5'];
  for (const gt of sai) { for (const o of vung.querySelectorAll('input:not([type=checkbox]):not([type=radio]):not([type=file]), textarea')) { if (!o.isConnected || !o.getBoundingClientRect().width) continue; o.value = gt; o.dispatchEvent(new Event('input', { bubbles: true })); o.dispatchEvent(new Event('change', { bubbles: true })); } ${w(150)} }
  for (const s of vung.querySelectorAll('select')) for (const op of [...s.options]) { if (!s.isConnected) break; s.value = op.value; s.dispatchEvent(new Event('change', { bubbles: true })); ${w(80)} }`;
const dong = `for (let k = 0; k < 3; k++) { const x = [...document.querySelectorAll('.video-nen [data-dong-video], #qt-ngan:not([hidden]) .sh-x, #sheet:not([hidden]) .sh-x, [data-act=dong-dang-nhap]')].find(e => e.getBoundingClientRect().width); if (!x) break; x.click(); ${w(200)} } const m = document.getElementById('acct-menu'); if (m) m.hidden = true;`;
const c = (s, ms) => `{ const o = document.querySelector(${JSON.stringify(s)}); if (o) o.click(); ${w(ms || 500)} }`;
const ds = h => `${dong} location.hash = ${JSON.stringify(h)}; ${w(700)}`;
const APPMAN = [
  ['Trang chủ', ds('')], ['Danh sách gạch', ds('n=gach')], ['Bộ lọc', `${ds('n=gach')} ${c('.chip[data-act=loc]')}`], ['Chi tiết', ds('n=gach&sp=GM6001200001')],
  ['Gần đây', ds('v=ganday')], ['Tìm kiếm', `${ds('')} const o = document.querySelector('input[type=search]'); o.value = 'gạch zzz <b>'; o.dispatchEvent(new Event('input', { bubbles: true })); ${w(700)}`],
  ['Giỏ hàng', `${ds('n=gach')} ${c('[data-act=gio-hang]', 700)}`], ['Giỏ - chừa', `${ds('n=gach')} ${c('[data-act=gio-hang]', 700)} ${c('[data-don-loai=chua]')}`],
  ['Đơn đang xử lý', `${ds('')} ${c('[data-act=gio-hang]', 500)} ${c('[data-gio-tab=dang]', 900)} ${c('[data-dn]')}`], ['Lịch sử đơn', `${ds('')} ${c('[data-act=gio-hang]', 500)} ${c('[data-gio-tab=xong]', 900)} ${c('[data-dn]')}`],
  ['Menu tài khoản', `${ds('')} ${c('[data-act=menu]')}`], ['Giỏ ảnh', `${ds('n=gach')} document.querySelectorAll('[data-anh-tick]').forEach((x, i) => { if (i < 3 && x.getAttribute('aria-checked') !== 'true') x.click(); }); ${w(300)} ${c('#gio-anh-nut', 1800)}`], ['Đăng nhập', `${ds('')} ${c('[data-act=dang-nhap]')}`],
];
const vao = t => `${dong} ${c(`[data-qt=${t}]`, 1200)}`;
const QTMAN = [
  ['Tổng quan', vao('tong')], ['Đơn hàng', vao('don')], ['Chi tiết đơn mới', `${vao('don')} ${c('[data-don="HN261104-007"]', 900)}`], ['Đơn chừa lấy dần', `${vao('don')} ${c('[data-don="HN261128-002"]', 900)}`], ['Phiếu xuất mới', `${vao('don')} ${c('[data-don="HN261128-002"]', 900)} ${c('[data-dx^=moi]')}`],
  ['Kho & giao', vao('giao')], ['Báo giá', vao('baogia')], ['Sửa báo giá', `${vao('baogia')} ${c('[data-bg]', 900)}`], ['Báo giá mới', `${vao('baogia')} ${c('[data-qt-act=bg-moi]', 700)}`],
  ['In tem', vao('tem')], ['Sản phẩm', vao('sanpham')], ['Sửa sản phẩm', `${vao('sanpham')} ${c('button[data-sp-sua]', 800)}`], ['Mã thiếu giá', `${vao('sanpham')} ${c('[data-qt-act=sp-thieu]', 900)}`], ['Nhập giá', vao('gia')],
  ['Tồn kho', vao('ton')], ['Phiếu nhập', `${vao('ton')} ${c('[data-qt-act=pn-moi]', 700)}`], ['Sửa tồn', `${vao('ton')} ${c('[data-qt-act=dc-moi]', 700)}`],
  ['Báo cáo', vao('baocao')], ['Nhật ký', vao('nhatky')], ['Tài khoản', vao('taikhoan')], ['Thêm tài khoản', `${vao('taikhoan')} ${c('[data-qt-act=tk-moi]')}`], ['Nhân viên & quyền', vao('nhanvien')],
];
(async () => {
  const ch = await moChrome(9370 + (NHOM === 'qt') + RONG % 7), tim = new Map(); let soBam = 0;
  const ghi = (noi, ds) => ds.forEach(x => { if (!tim.has(x)) tim.set(x, noi); });
  const mo = async (sess, url) => { const p = await ch.trang(); await p.khung(RONG, CAO, 1, RONG < 700);
    await p.truocKhiMo('localStorage.clear();' + (sess ? 'localStorage.setItem("hn_sess", ' + JSON.stringify(JSON.stringify(sess)) + '); localStorage.setItem("hn_giohang", ' + JSON.stringify(JSON.stringify([{ ma: 'GM6001200001', sl: 12 }])) + ');' : '') + BAT);
    await p.mo(url, 1800); await p.chay('const b = document.getElementById("demo-bar"); if (b) b.hidden = true;'); return p; };
  const vaiList = NHOM === 'app' ? [['khách', null], ['đại lý', DL], ['nhân viên', NV]] : [['quản trị', AD]];
  for (const [vai, sess] of vaiList) {
    for (const [ten, dung] of NHOM === 'app' ? APPMAN : QTMAN) {
      const noi = vai + ' › ' + ten;
      let p = await mo(sess, G + (NHOM === 'qt' ? 'quan-tri.html' : '') + '?demo=1');
      try {
        await p.chay(dung); ghi(noi, await p.chay(SOAT));
        const nut = await p.chay(DS), daThu = new Set();
        for (let i = 0; i < nut.length && i < 90; i++) {
          const loai = nut[i].split('|')[0]; const n = daThu[loai] = (daThu[loai] || 0) + 1; if (n > 3) continue; // tối đa 3 nút cùng loại
          daThu.add(loai);
          try { await p.chay(dung); await p.chay(BAM(i)); soBam++; ghi(noi + ' › bấm "' + nut[i] + '"', await p.chay(SOAT)); }
          catch (e) { ghi(noi + ' › bấm "' + nut[i] + '"', ['treo/lỗi: ' + e.message.split('\n')[0].slice(0, 160)]); await p.dong(); p = await mo(sess, G + (NHOM === 'qt' ? 'quan-tri.html' : '') + '?demo=1'); }
        }
        await p.chay(dung); await p.chay(PHA); ghi(noi + ' › gõ sai', await p.chay(SOAT));
      } catch (e) { ghi(noi, ['không mở được: ' + e.message.split('\n')[0].slice(0, 160)]); }
      await p.dong(); process.stdout.write('· ' + noi + '\n');
    }
  }
  await ch.dong();
  console.log('\n=== ' + NHOM + ' ' + RONG + 'x' + CAO + ': ' + soBam + ' lần bấm, ' + tim.size + ' vấn đề ===');
  for (const [x, noi] of tim) console.log('- ' + noi + ' => ' + x);
  process.exit(0);
})().catch(e => { console.error(e); process.exit(1); });
