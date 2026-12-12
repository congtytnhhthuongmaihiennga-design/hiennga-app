// Giả lập Apps Script + Google Sheet để chạy code backend/ trên máy (dữ liệu bịa, không đụng Sheet thật).
const fs = require('fs'), path = require('path'), vm = require('vm'), crypto = require('crypto');
// Sheet thật: chuỗi bắt đầu bằng ' giữ dạng chữ; chuỗi toàn số -> số (mất số 0 đầu).
const nhap = v => typeof v !== 'string' ? v : v[0] === "'" ? v.slice(1) : /^\d{1,15}$/.test(v) ? Number(v) : v;
module.exports = function (tabs) {
  const cache = {}, prop = {}, mail = [], trig = [];
  const sheet = ten => {
    const t = () => tabs[ten];
    const rong = () => Math.max(0, ...t().map(r => r.length));
    const rg = (r, c, n = 1, m = 1) => {
      const o = {
        getValue: () => ((t()[r - 1] || [])[c - 1] ?? ''), setValue: v => { while (t().length < r) t().push([]); t()[r - 1][c - 1] = nhap(v); return o; },
        getValues: () => Array.from({ length: n }, (_, i) => Array.from({ length: m }, (_, j) => ((t()[r - 1 + i] || [])[c - 1 + j] ?? ''))),
        setValues: v => { v.forEach((row, i) => { while (t().length < r + i) t().push([]); row.forEach((x, j) => { t()[r - 1 + i][c - 1 + j] = nhap(x); }); }); return o; }
      };
      ['setFontWeight', 'setBackground', 'setNumberFormat', 'setWrap', 'setNote', 'setFontColor', 'setFontSize', 'setDataValidation', 'setFormula'].forEach(k => { o[k] = () => o; });
      return o;
    };
    return { getName: () => ten, getLastRow: () => t().length, getLastColumn: rong, getRange: rg, getDataRange: () => rg(1, 1, Math.max(1, t().length), Math.max(1, rong())),
      appendRow: r => t().push(r.map(nhap)), deleteRow: r => t().splice(r - 1, 1), deleteRows: (r, n) => t().splice(r - 1, n), setFrozenRows() { }, setColumnWidth() { }, insertColumnsAfter() { }, getParent: () => ss, getMaxRows: () => 1000, autoResizeColumns() { } };
  };
  const ss = { getSheetByName: n => tabs[n] ? sheet(n) : null, getSheets: () => Object.keys(tabs).map(sheet), insertSheet: n => { tabs[n] = []; return sheet(n); }, toast() { }, getId: () => 'x' };
  const ngay = (d, f) => { const p = n => String(n).padStart(2, '0'); return f.replace('yyyy', d.getFullYear()).replace('yy', String(d.getFullYear()).slice(2)).replace('MM', p(d.getMonth() + 1)).replace('dd', p(d.getDate())).replace('HH', p(d.getHours())).replace('mm', p(d.getMinutes())); };
  const bam = (v, k) => [...(k === undefined ? crypto.createHash('sha256').update(String(v)) : crypto.createHmac('sha256', String(k)).update(String(v))).digest()].map(x => x > 127 ? x - 256 : x);
  const ctx = {
    console, Logger: { log: m => { if (/lỗi|Error/i.test(m)) console.log('  LOG', m); } },
    SpreadsheetApp: { getActiveSpreadsheet: () => ss, openById: () => ss, flush() { } },
    CacheService: { getScriptCache: () => ({ get: k => cache[k] ?? null, put: (k, v) => { cache[k] = String(v); }, remove: k => { delete cache[k]; }, getAll: ks => Object.fromEntries(ks.filter(k => k in cache).map(k => [k, cache[k]])), putAll: m => Object.assign(cache, m), removeAll: ks => ks.forEach(k => delete cache[k]) }) },
    PropertiesService: { getScriptProperties: () => ({ getProperty: k => prop[k] ?? null, setProperty: (k, v) => { prop[k] = String(v); }, deleteProperty: k => { delete prop[k]; }, getProperties: () => ({ ...prop }) }) },
    LockService: { getScriptLock: () => ({ waitLock() { }, tryLock: () => true, releaseLock() { } }) },
    Utilities: { formatDate: (d, z, f) => ngay(d, f), getUuid: () => crypto.randomUUID(), DigestAlgorithm: { SHA_256: 1 }, Charset: { UTF_8: 1 }, computeDigest: (a, v) => bam(v), computeHmacSha256Signature: (v, k) => bam(v, k), base64Encode: b => Buffer.from(b.map(x => x & 255)).toString('base64'), sleep() { } },
    ContentService: { MimeType: { JSON: 1, JAVASCRIPT: 2 }, createTextOutput: s => ({ setMimeType: () => s }) },
    MailApp: { sendEmail: o => mail.push(o) }, UrlFetchApp: { fetch() { throw new Error('không gọi mạng khi thử'); } },
    ScriptApp: { getProjectTriggers: () => trig, newTrigger: f => { const o = {}; ['timeBased', 'everyDays', 'everyMinutes', 'atHour', 'inTimezone'].forEach(k => { o[k] = () => o; }); o.create = () => trig.push({ getHandlerFunction: () => f }); return o; } },
    Session: { getActiveUser: () => ({ getEmail: () => '' }), getScriptTimeZone: () => 'Asia/Ho_Chi_Minh' }
  };
  vm.createContext(ctx);
  const dir = process.argv[2] || path.join(__dirname, '../backend');
  fs.readdirSync(dir).filter(f => f.endsWith('.js') && f !== 'Rieng.js').forEach(f => vm.runInContext(fs.readFileSync(path.join(dir, f), 'utf8'), ctx, { filename: f }));
  const khoa = vm.runInContext('APP_KEY', ctx);
  let loi = 0, dat = 0;
  return { ctx, mail, tabs, chay: js => vm.runInContext(js, ctx),
    post: o => JSON.parse(ctx.doPost({ postData: { contents: JSON.stringify({ k: khoa, ...o }) } })),
    ok: (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); c ? dat++ : loi++; }, xong: () => { console.log(loi ? loi + ' LỖI' : 'TẤT CẢ ĐẠT', '(' + dat + ' đạt)'); process.exit(loi ? 1 : 0); } };
};
