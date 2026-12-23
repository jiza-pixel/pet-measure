// node make-markers.cjs - writes app/markers.pdf at true size, from the same marker table the app measures with.
const fs = require('fs'), path = require('path'), { execFileSync } = require('child_process'), { MARKERS } = require('../app/measure.js'), cv = require('@techstark/opencv-js');
const out = path.resolve(__dirname, '../app/markers.pdf'), tmp = path.resolve(__dirname, 'markers.html');
const browser = ['C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', 'C:/Program Files/Google/Chrome/Application/chrome.exe'].find(fs.existsSync);
const EDITION = 2; // the same number in editPaper() of app.js. Marker places and sizes have not changed since edition 1
function go() {
  const dict = cv.getPredefinedDictionary(cv.DICT_4X4_50);
  const marker = (id, X, Y) => { // black square with the white cells cut out as one path
    const s = MARKERS[id].size, c = s / 6, m = new cv.Mat(); dict.generateImageMarker(id, 6, m, 1);
    let d = `M0 0H${s}V${s}H0Z`;
    for (let y = 0; y < 6; y++) for (let x = 0; x < 6; x++) if (m.ucharPtr(y, x)[0] > 127) d += `M${x * c} ${y * c}V${(y + 1) * c}H${(x + 1) * c}V${y * c}Z`;
    m.delete();
    return `<path transform="translate(${X} ${Y})" d="${d}"/>`;
  };
  const board = (ids, X, Y) => ids.map(i => marker(i, X + MARKERS[i].x, Y + MARKERS[i].y)).join('');
  const text = (x, y, t, size = 4, o = '') => `<text x="${x}" y="${y}" font-size="${size}" ${o}>${t}</text>`;
  const cut = (x, y, w, h) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="none" stroke="#999" stroke-width=".2" stroke-dasharray="2 2"/>`;
  const ruler = (x, y) => { let s = `<path d="M${x} ${y}h100" stroke="#000" stroke-width=".3"/>`; for (let i = 0; i <= 100; i++) s += `<path d="M${x + i} ${y}v${i % 10 ? 2 : 5}" stroke="#000" stroke-width=".2"/>`; return s + text(x + 50, y + 10, 'เส้นนี้ต้องยาว 100 มม. พอดี ถ้าไม่ใช่ ให้ใส่ความยาวที่วัดได้ในแอป', 3.6, 'text-anchor="middle"'); };
  // the two long sides of the big board, to be measured with a steel ruler: [180, 250] in RULERS of app.js. The outer black edges of the markers are as far apart, so sheets of edition 1 can be measured too.
  const sides = (x, y, w, h) => `<path d="M${x} ${y + h / 2 + 26}h${w}M${x} ${y + h / 2 + 23}v6M${x + w} ${y + h / 2 + 23}v6M${x + 62} ${y}v${h}M${x + 59} ${y}h6M${x + 59} ${y + h}h6" stroke="#000" stroke-width=".25" fill="none"/>` + text(x + 100, y + h / 2 + 32, `แนวนอน ${w} มม.`, 3.6) + text(x + 65, y + 42, `แนวตั้ง ${h} มม.`, 3.6);
  const single = (id, x, y) => { const s = MARKERS[id].size, q = s === 100 ? 12 : Math.max(5, s / 6); return cut(x - q, y - q, s + 2 * q, s + 2 * q + 4) + marker(id, x, y) + text(x, y + s + q + 1.5, `${s} มม. (ID ${id})`, 3); };
  const mid = 'text-anchor="middle"';
  const pages = [
    board([0, 1, 2, 3], 15, 23) + text(82, 100, 'บอร์ดใหญ่ สำหรับลำตัว ด้านข้าง ด้านหลัง และมุมสูง', 5, ' font-weight="600"') + text(82, 108, 'พิมพ์ที่ขนาดจริง 100% (ห้ามเลือก Fit to page) บนกระดาษด้าน', 4) + text(82, 115, 'ติดบนแผ่นแข็งให้เรียบสนิท ห้ามเคลือบเงา ห้ามตัดแยกมุม', 4) + text(82, 122, 'วัดเส้นยาวสองเส้นด้วยไม้บรรทัดเหล็ก เส้นละ 3 ครั้ง แล้วกรอกในแอป', 4) + sides(15, 23, 180, 250) + text(82, 129, `รุ่น ${EDITION}`, 4),
    cut(20, 15, 90, 90) + board([4, 5, 6, 7], 30, 25) + text(65, 57, 'บอร์ดเล็ก', 3.4, mid + ' font-weight="600"') + text(65, 62, 'หัวและดวงตา', 3, mid) + text(65, 67, 'ห้ามตัดแยก', 3, mid)
      + single(8, 128, 22) + single(9, 165, 22) + single(10, 122, 68) + single(11, 165, 68) + single(12, 30, 128) + single(13, 115, 128) + ruler(55, 215) + text(105, 240, 'ตัดตามเส้นประ เหลือขอบขาวรอบ Marker ไว้เสมอ', 4, mid),
    single(14, 55, 25) + single(15, 55, 155) + `<g transform="translate(0 6)">${ruler(55, 275)}</g>`,
  ];
  fs.writeFileSync(tmp, `<!doctype html><meta charset="utf-8"><title>Marker sheets</title><style>@page{size:210mm 297mm;margin:0}body{margin:0;font-family:"Leelawadee UI",Tahoma,sans-serif}svg{display:block;width:210mm;height:297mm;break-after:page}svg:last-child{break-after:auto}</style>` + pages.map(p => `<svg viewBox="0 0 210 297">${p}</svg>`).join(''));
  fs.rmSync(out, { force: true });
  execFileSync(browser, ['--headless', '--disable-gpu', '--no-pdf-header-footer', '--user-data-dir=' + path.resolve(__dirname, '.edge'), '--print-to-pdf=' + out, 'file:///' + tmp.replace(/\\/g, '/')], { timeout: 50000, stdio: 'ignore' });
  const wait = n => fs.existsSync(out) && fs.statSync(out).size ? (console.log('markers.pdf', fs.statSync(out).size), process.exit(0)) : n ? setTimeout(wait, 250, n - 1) : (console.error('browser wrote no PDF'), process.exit(1));
  wait(60); // Edge can return before the file is on disk
}
cv.Mat ? go() : (cv.onRuntimeInitialized = go);
