'use strict';
// The felting worksheet: every number at the size of the piece, the photo and the outline printed at that size to lay the piece on, one sheet that says it all, and what to ask a client for.
// Loaded before app.js: el(), dialog(), summary() and the others are looked up there once the page runs. The worker takes cutOut() from here.

// ---------- numbers ----------
// The body under the coat. furs = [a, b], how deep the coat is at each end in mm. FUR_ERR = how far a ruler stood in the coat may be off, 95%.
// ponytail: 3 mm is an assumption, set it from repeated readings once there are some.
const FUR_ERR = 3;
function underFur(r, furs) {
  const deep = (furs || []).filter(v => v > 0), mm = r.mm - deep.reduce((s, v) => s + v, 0);
  return deep.length && mm > 0 ? { mm, margin: Math.hypot(r.margin, ...deep.map(() => FUR_ERR)) } : null;
}
// pet.work = { by, mm, ratio, pose, skip }: by = the row whose length in the piece was given (mm), 'ratio' for 1 to `ratio`, or 'real' for a piece as large as the animal, which is what this workshop mostly makes and what nothing said means. pose = that of the piece, '' = standing. skip = views not to print.
// How much smaller the piece is, k, and how well that is known: a length measured 3% wrong makes everything next to it 3% wrong.
function pieceScale(work, rows) {
  if (!work?.by || work.by === 'real') return { k: 1, err: 0 };
  if (work.by === 'ratio') return work.ratio > 0 ? { k: 1 / work.ratio, err: 0 } : null;
  const r = work.mm > 0 && rows.find(r => r.id === work.by && r.mm > 0 && !r.off); return r ? { k: work.mm / r.mm, err: r.margin / r.mm, of: r.id, rough: r.level !== 'pass' } : null;
}
const scaleText = s => (s.k === 1 ? 'เท่าตัวจริง' : `ย่อ 1 ต่อ ${(1 / s.k).toFixed(2)}`);
const inPiece = (r, s, own) => ({ mm: r.mm * s.k, margin: own === s.of && own ? 0 : r.mm * s.k * Math.hypot(r.margin / r.mm, s.err) }); // own = the row's id: the length that was given is exact
// All rows of a profile, numbered as on the paper. off = why a row stays out of this piece: no number, or measured in another pose than the piece has.
function workRows(pet) {
  const pose = pet.work?.pose || ''; let n = 0;
  return summary(pet).flatMap(({ view, rows }) => rows.map(r => {
    const off = r.mm == null ? r.why : r.pose !== pose && !STILL.has(r.m.code) ? `วัดตอนท่า${POSTURE[r.pose] || 'ยืน'} แต่ชิ้นงานเป็นท่า${POSTURE[pose] || 'ยืน'}` : null;
    return { ...r, view, id: [view, r.m.code || r.label, r.m.on || '', r.pose, ...(r.mm == null ? ['none'] : r.grin ? ['grin'] : [])].join('|'), off, n: off ? 0 : ++n };
  }));
}
const cleanWork = w => ({ ...(w.by && { by: str(w.by, 200) }), ...(w.mm != null && { mm: num(w.mm, 1, 1e5) }), ...(w.ratio != null && { ratio: num(w.ratio, 0.01, 1000) }), ...(['sit', 'lie'].includes(w.pose) && { pose: w.pose }), ...(Array.isArray(w.skip) && { skip: Object.keys(VIEWS).filter(k => w.skip.includes(k)) }) });

// ---------- the photo seen square on ----------
// The plane the animal was measured in, turned so that up is up: { to, from } = photo pixels to millimetres of the animal and back, box = the part worth printing in mm, null = nobody said yet where the animal is.
// A sheet that stands or lies nearly square to the picture says better than the hand what is upright.
function planOf(shot) {
  const V = solveShot(shot), v = V[0], best = v && !v.bent && plane(v.pts, v.cam, v.focalSigma); if (!best) return null;
  const lines = shot.measures.filter(m => m.mm != null), depths = lines.map(m => { const r = m.stereo && V[1] && measure3d(V[0], V[1], m); return r ? -(r.a[2] + r.b[2]) / 2 : (m.offset + offsetB(m)) / 2; });
  const G = shiftPlane(best.H, best.cam, depths.length ? median(depths) : 0), back = invert(G), p = apply(back, { x: shot.w / 2, y: shot.h / 2 }), q = apply(back, { x: shot.w / 2, y: shot.h * 0.48 });
  const lean = Math.atan2(q.x - p.x, p.y - q.y), square = Math.round(lean / (Math.PI / 2)) * Math.PI / 2, a = Math.abs(lean - square) < 0.26 ? square : lean, c = Math.cos(a), s = Math.sin(a);
  const to = mul([c, s, 0, -s, c, 0, 0, 0, 1], back), from = mul(G, [c, -s, 0, s, c, 0, 0, 0, 1]), ends = lines.flatMap(m => [m.a, m.b]);
  const seen = shot.edge ? [...shot.edge.map(([x, y]) => ({ x, y })), ...ends] : shot.room ? [[0, 0], [1, 0], [1, 1], [0, 1]].map(([i, j]) => apply(best.H, { x: shot.room[0] + i * shot.room[2], y: shot.room[1] + j * shot.room[3] })).concat(ends) : ends;
  if (seen.length < 2) return { to, from, box: null };
  const at = seen.map(p => apply(to, p)), [x0, y0, x1, y1] = [Math.min(...at.map(p => p.x)), Math.min(...at.map(p => p.y)), Math.max(...at.map(p => p.x)), Math.max(...at.map(p => p.y))], room = Math.max(x1 - x0, y1 - y0) * (shot.edge || shot.room ? 0.03 : 0.25);
  return { to, from, box: [x0 - room, y0 - room, x1 + room, y1 + room] };
}
// The edge of the animal inside a box, as [[x, y], ...], or null. image = four bytes a pixel, kept small by the caller; not = polygons that are surely something else (the sheets).
function cutOut(cv, { data, width: w, height: h }, [x0, y0, x1, y1], not = []) {
  const made = [], keep = m => (made.push(m), m), inside = (P, x, y) => { let odd = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) if (P[i][1] > y !== P[j][1] > y && x < (P[j][0] - P[i][0]) * (y - P[i][1]) / (P[j][1] - P[i][1]) + P[i][0]) odd = !odd; return odd; };
  try {
    const all = keep(new cv.Mat(h, w, cv.CV_8UC4)), img = keep(new cv.Mat()), mask = keep(new cv.Mat(h, w, cv.CV_8UC1)); all.data.set(data); cv.cvtColor(all, img, cv.COLOR_RGBA2RGB);
    // 0 = surely not the animal, 2 = most likely not: a colour that is common around the box, such as the wall seen between the legs, 3 = most likely the animal
    const seen = new Uint32Array(4096), bin = i => (data[4 * i] >> 4) << 8 | (data[4 * i + 1] >> 4) << 4 | data[4 * i + 2] >> 4; let out = 0;
    for (let y = 0, i = 0; y < h; y++) for (let x = 0; x < w; x++, i++) if (x > x0 && x < x1 && y > y0 && y < y1 && !not.some(P => inside(P, x, y))) mask.data[i] = 3; else { mask.data[i] = 0; seen[bin(i)]++; out++; }
    for (let i = 0; i < w * h; i++) if (mask.data[i] && seen[bin(i)] > out / 500) mask.data[i] = 2; if (!mask.data.includes(3)) return null;
    cv.grabCut(img, mask, new cv.Rect(0, 0, 1, 1), keep(new cv.Mat()), keep(new cv.Mat()), 6, 1); // 1 = go by the mask
    for (let i = 0; i < mask.data.length; i++) mask.data[i] = mask.data[i] & 1 ? 255 : 0;
    // Strips thinner than 7 pixels, a line where floor and wall meet for one, would tie the paws together: they go, then what is left gets its own tips back.
    const [thick, near] = [7, 5].map(n => keep(cv.getStructuringElement(cv.MORPH_ELLIPSE, new cv.Size(n, n)))), core = keep(new cv.Mat()); cv.morphologyEx(mask, core, cv.MORPH_OPEN, thick); cv.dilate(core, core, near); cv.bitwise_and(mask, core, mask);
    const found = keep(new cv.MatVector()), tree = keep(new cv.Mat()); cv.findContours(mask, found, tree, cv.RETR_EXTERNAL, cv.CHAIN_APPROX_NONE);
    let most = 0, best; for (let i = 0; i < found.size(); i++) { const c = keep(found.get(i)), a = cv.contourArea(c); if (a > most) { most = a; best = c; } }
    if (!best || most < 0.05 * (x1 - x0) * (y1 - y0)) return null;
    const few = keep(new cv.Mat()); cv.approxPolyDP(best, few, 0.9, true);
    return Array.from({ length: few.rows }, (_, i) => [few.data32S[2 * i] + 0.5, few.data32S[2 * i + 1] + 0.5]);
  } finally { made.forEach(m => m.delete()); }
}

// ---------- paper ----------
const PER = 10; // pixels to a millimetre of paper: 254 dots per inch
// A PDF of whole-page pictures, each { jpeg, w, h, wide } on A4. /PrintScaling /None asks the printer to leave the size alone.
function pdfOf(pages) {
  const parts = [], at = [], text = s => Uint8Array.from(s, c => c.charCodeAt(0)), put = b => { parts.push(b); size += b.length; }; let size = 0;
  const object = (n, head, body) => { at[n] = size; put(text(`${n} 0 obj\n${head}\n`)); if (body) { put(text('stream\n')); put(body); put(text('\nendstream\n')); } put(text('endobj\n')); };
  put(text('%PDF-1.6\n%\xE2\xE3\xCF\xD3\n')); object(1, '<< /Type /Catalog /Pages 2 0 R /ViewerPreferences << /PrintScaling /None >> >>'); object(2, `<< /Type /Pages /Count ${pages.length} /Kids [${pages.map((_, i) => `${3 + 3 * i} 0 R`).join(' ')}] >>`);
  pages.forEach(({ jpeg, w, h, wide }, i) => {
    const n = 3 + 3 * i, [W, H] = (wide ? [297, 210] : [210, 297]).map(v => (v * 72 / 25.4).toFixed(4)), draw = text(`q ${W} 0 0 ${H} 0 0 cm /I Do Q`);
    object(n, `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${W} ${H}] /Resources << /XObject << /I ${n + 1} 0 R >> >> /Contents ${n + 2} 0 R >>`);
    object(n + 1, `<< /Type /XObject /Subtype /Image /Width ${w} /Height ${h} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${jpeg.length} >>`, jpeg); object(n + 2, `<< /Length ${draw.length} >>`, draw);
  });
  const start = size; put(text(`xref\n0 ${at.length}\n0000000000 65535 f \n${at.slice(1).map(v => `${String(v).padStart(10, '0')} 00000 n \n`).join('')}trailer\n<< /Size ${at.length} /Root 1 0 R >>\nstartxref\n${start}\n%%EOF\n`)); return parts;
}
function paperPage(wide) { // drawn in millimetres
  const c = el('canvas', { width: (wide ? 297 : 210) * PER, height: (wide ? 210 : 297) * PER }), g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); g.scale(PER, PER); g.fillStyle = g.strokeStyle = '#14211D'; g.lineJoin = g.lineCap = 'round'; return { c, g, wide };
}
async function seal({ c, wide }) { const { width: w, height: h } = c, b = await new Promise(ok => c.toBlob(ok, 'image/jpeg', 0.9)); if (!b) throw new Error('สร้างหน้ากระดาษไม่ได้ ปิดแอปอื่นแล้วลองใหม่'); c.width = 0; return { jpeg: new Uint8Array(await b.arrayBuffer()), w, h, wide: !!wide }; }
const face = (g, mm, bold) => { g.font = `${bold ? 600 : 400} ${mm}px Bai,sans-serif`; };
function wrapText(g, text, width) { // Thai has no spaces between words
  const out = []; for (const line of String(text).split('\n')) { let now = ''; for (const { segment } of new Intl.Segmenter('th', { granularity: 'word' }).segment(line)) if (now && g.measureText(now + segment).width > width) { out.push(now); now = segment.trimStart(); } else now += segment; out.push(now); } return out;
}
const write1 = (g, text, x, y, right) => { g.textAlign = right ? 'right' : 'left'; g.fillText(text, x, y); g.textAlign = 'left'; };
const tagWide = (g, n, r) => { face(g, r * 1.25, true); return Math.max(2 * r, g.measureText(n).width + r); };
function tag(g, n, x, y, r) { const w = tagWide(g, n, r); g.fillStyle = '#FFCE3A'; g.strokeStyle = '#14211D'; g.lineWidth = r / 8; g.beginPath(); g.roundRect(x - w / 2, y - r, w, 2 * r, r); g.fill(); g.stroke(); g.fillStyle = '#14211D'; face(g, r * 1.25, true); g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(n, x, y + r * 0.08); g.textAlign = 'left'; g.textBaseline = 'alphabetic'; }
// Measured lines with the numbers they have in the table. S = photo to paper; a number that would cover another one moves along its line.
function drawLines(g, rows, S, r) {
  const taken = []; g.lineCap = 'butt';
  for (const { m } of rows) { const [a, b] = [S(m.a), S(m.b)]; for (const [c, w] of [['#14211D', r * 0.34], ['#FFCE3A', r * 0.18]]) { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); g.moveTo(a.x, a.y); g.lineTo(b.x, b.y); g.stroke(); } for (const p of [a, b]) { g.fillStyle = '#B3261E'; g.beginPath(); g.arc(p.x, p.y, r * 0.3, 0, 7); g.fill(); } }
  for (const { m, n } of rows) { const [a, b] = [S(m.a), S(m.b)], at = t => [a.x + (b.x - a.x) * t, a.y + (b.y - a.y) * t], w = tagWide(g, String(n), r), free = ([x, y]) => taken.every(([p, q, v]) => Math.abs(p - x) > (v + w) / 2 + r / 8 || Math.abs(q - y) > 2.1 * r), p = [0.5, 0.35, 0.65, 0.2, 0.8, 0.05, 0.95].map(at).find(free) || at(0.5); taken.push([...p, w]); tag(g, String(n), ...p, r); }
}
const hideIn = (g, shot, k = 1) => { g.fillStyle = '#000'; for (const [x, y, w, h] of shot.hide || []) g.fillRect(x * k, y * k, w * k, h * k); };
// The photo without what nobody else should see. Drawn anew, so neither the place nor the time it was taken goes along.
async function openPhoto(pet, key, most = MAX_PIXELS) {
  const blob = await getPhoto(photoKey(pet.id, key)); if (!blob) throw new Error(`รูป${nameOf(key)}หายจากเครื่อง ถ่ายใหม่ก่อน`);
  const c = await photoCanvas(blob), shot = pet.shots[key]; hideIn(c.getContext('2d'), shot, c.width / shot.w); const k = Math.sqrt(most / (c.width * c.height)); if (k >= 1) return c;
  const d = el('canvas', { width: Math.round(c.width * k), height: Math.round(c.height * k) }); d.getContext('2d').drawImage(c, 0, 0, d.width, d.height); c.width = 0; return d;
}
// One view on as many A4 pages as it takes at the size of the piece. LAP = what neighbouring pages show both.
const LAP = 10, MOST_PAGES = 24; // 24 = a dog 80 cm high, as large as life
function pagesFor([x0, y0, x1, y1], k) {
  const size = [(x1 - x0) * k, (y1 - y0) * k], ways = [false, true].map(wide => { const area = wide ? [14, 20, 277, 168] : [14, 20, 190, 252], [cols, rows] = [0, 1].map(i => Math.max(1, Math.ceil((size[i] - LAP) / (area[2 + i] - LAP) - 1e-9))); return { wide, area, cols, rows, size }; });
  return ways[1].cols * ways[1].rows < ways[0].cols * ways[0].rows ? ways[1] : ways[0];
}
async function planPages(pet, key, rows, s) {
  const shot = pet.shots[key], plan = planOf(shot), { wide, area: [ax, ay, aw, ah], cols, rows: down, size } = pagesFor(plan.box, s.k), photo = await openPhoto(pet, key, 4e6), { width: w, height: h } = photo, small = w / shot.w, src = photo.getContext('2d').getImageData(0, 0, w, h).data, out = []; photo.width = 0;
  for (let j = 0; j < down; j++) for (let i = 0; i < cols; i++) {
    const page = paperPage(wide), { g, c } = page, fromX = i * (aw - LAP) - Math.max(0, (cols === 1 ? aw - size[0] : 0) / 2), fromY = j * (ah - LAP) - Math.max(0, (down === 1 ? ah - size[1] : 0) / 2), one = 1 / (s.k * PER); // a short view stands in the middle
    const M = mul([small, 0, 0, 0, small, 0, 0, 0, 1], mul(plan.from, [one, 0, plan.box[0] + fromX / s.k, 0, one, plan.box[1] + fromY / s.k, 0, 0, 1])), W = aw * PER, H = ah * PER, d = g.createImageData(W, H), px = d.data, [mx0, my0, mx1, my1] = [-fromX * PER, -fromY * PER, (size[0] - fromX) * PER, (size[1] - fromY) * PER];
    for (let y = 0, o = 0; y < H; y++) for (let x = 0; x < W; x++, o += 4) { // paler than the photo, so that lines and wool show on it
      const q = M[6] * x + M[7] * y + M[8], u = (M[0] * x + M[1] * y + M[2]) / q - 0.5, v = (M[3] * x + M[4] * y + M[5]) / q - 0.5; px[o + 3] = 255;
      if (x < mx0 || x > mx1 || y < my0 || y > my1 || !(u >= 0 && v >= 0 && u < w - 1 && v < h - 1)) { px[o] = px[o + 1] = px[o + 2] = 255; continue; }
      const a = u | 0, b = v | 0, fx = u - a, fy = v - b, p = (b * w + a) * 4, r = p + w * 4; for (let e = 0; e < 3; e++) px[o + e] = 255 - 0.55 * (255 - ((src[p + e] * (1 - fx) + src[p + 4 + e] * fx) * (1 - fy) + (src[r + e] * (1 - fx) + src[r + 4 + e] * fx) * fy));
    }
    g.putImageData(d, ax * PER, ay * PER);
    const S = p => { const q = apply(plan.to, p); return { x: ax + (q.x - plan.box[0]) * s.k - fromX, y: ay + (q.y - plan.box[1]) * s.k - fromY }; };
    g.save(); g.beginPath(); g.rect(ax, ay, aw, ah); g.clip(); g.strokeStyle = '#0E4A3C40'; g.lineWidth = 0.1; g.beginPath(); for (let x = Math.ceil(fromX / 10) * 10; x < fromX + aw; x += 10) { g.moveTo(ax + x - fromX, ay); g.lineTo(ax + x - fromX, ay + ah); } for (let y = Math.ceil(fromY / 10) * 10; y < fromY + ah; y += 10) { g.moveTo(ax, ay + y - fromY); g.lineTo(ax + aw, ay + y - fromY); } g.stroke();
    if (shot.edge) { g.strokeStyle = '#14211D'; g.lineWidth = 0.5; g.beginPath(); shot.edge.forEach(([x, y]) => { const q = S({ x, y }); g.lineTo(q.x, q.y); }); g.closePath(); g.stroke(); }
    drawLines(g, rows, S, 2.4); g.restore();
    g.strokeStyle = '#1769E0'; g.lineWidth = 0.2; g.setLineDash([2, 1.5]); g.beginPath(); for (const [on, x] of [[i > 0, LAP / 2], [i < cols - 1, aw - LAP / 2]]) if (on) { g.moveTo(ax + x, ay); g.lineTo(ax + x, ay + ah); } for (const [on, y] of [[j > 0, LAP / 2], [j < down - 1, ah - LAP / 2]]) if (on) { g.moveTo(ax, ay + y); g.lineTo(ax + aw, ay + y); } g.stroke(); g.setLineDash([]);
    g.fillStyle = '#14211D'; face(g, 5, true); write1(g, `${pet.name} ${nameOf(key)}`, ax, 11); face(g, 3.4); write1(g, `เท่าชิ้นงานจริง (${scaleText(s)}) ช่องละ 1 ซม.` + (cols * down > 1 ? ` แผ่นที่ ${j * cols + i + 1} จาก ${cols * down} (แถว ${j + 1} ช่อง ${i + 1}) ตัดตามเส้นประสีน้ำเงินแล้วต่อกัน` : ''), ax, 16.5);
    const foot = ay + ah + 8; g.strokeStyle = '#14211D'; g.lineWidth = 0.25; g.beginPath(); for (const [x, y, u, v] of [[ax, foot, ax + 100, foot], [ax, foot - 1.5, ax, foot + 1.5], [ax + 100, foot - 1.5, ax + 100, foot + 1.5], [8, 30, 8, 130], [6.5, 30, 9.5, 30], [6.5, 130, 9.5, 130]]) { g.moveTo(x, y); g.lineTo(u, v); } g.stroke();
    face(g, 3); write1(g, 'เส้นนี้และเส้นตั้งริมซ้ายต้องยาว 100 มม. พอดี ถ้าไม่พอดี พิมพ์ใหม่ที่ขนาดจริง 100%', ax, foot + 5.5); if (s.rough || rows.some(r => r.level !== 'pass')) write1(g, 'มีค่าที่เป็นแค่ประมาณการ ดูในใบสรุป', ax + 106, foot + 1);
    out.push(await seal(page));
  }
  return out;
}
// The sheet that says it all: photos with numbered lines, every length of the animal and of the piece, and empty columns for what the piece measures on the way.
async function summaryPages(pet, rows, s, keys) {
  const used = rows.filter(r => !r.off), out = [], columns = [[10, 'ที่'], [19, 'จุดวัด'], [76, 'ตัวจริง (มม.)'], [103, 'ชิ้นงาน (มม.)'], [130, 'ก่อนลงขน'], [150, 'โครงลวด'], [168, 'ที่ทำได้'], [184, 'ระดับ']]; let page = paperPage(), { g } = page, y = 17;
  face(g, 8, true); write1(g, pet.name, 10, y); face(g, 3.6); write1(g, new Date().toLocaleDateString('th-TH', { dateStyle: 'long' }), 200, 12, true); write1(g, `${pet.species} ชิ้นงานท่า${POSTURE[pet.work?.pose] || 'ยืน'}`, 200, 17.5, true);
  const by = s && rows.find(r => r.id === s.of); face(g, 4.4, true); y += 8; write1(g, s ? (by ? `ชิ้นงาน: ${by.label} ${lengthText(pet.work.mm)} มม. ${scaleText(s)}` : `ชิ้นงาน: ${scaleText(s)}`) : 'ยังไม่ได้ใส่ขนาดชิ้นงาน มีเฉพาะขนาดตัวจริง', 10, y); y += 5;
  const wide = keys.length ? (190 - 3 * (keys.length - 1)) / keys.length : 0, tall = Math.min(62, wide * 1.15);
  for (const [i, key] of keys.entries()) {
    const shot = pet.shots[key], mine = used.filter(r => r.key === key), pts = [...(shot.edge || []).map(([x, y]) => ({ x, y })), ...mine.flatMap(r => [r.m.a, r.m.b])], photo = await openPhoto(pet, key, 3e6), k = photo.width / shot.w, xs = pts.map(p => p.x), ys = pts.map(p => p.y), pad = pts.length ? 0.12 * Math.max(Math.max(...xs) - Math.min(...xs), Math.max(...ys) - Math.min(...ys)) : 0;
    let [l, t, r, b] = pts.length ? [Math.min(...xs) - pad, Math.min(...ys) - pad, Math.max(...xs) + pad, Math.max(...ys) + pad] : [0, 0, shot.w, shot.h]; const z = Math.min(wide / (r - l), tall / (b - t)), [cx, cy] = [(l + r) / 2, (t + b) / 2], x = 10 + i * (wide + 3); [l, t] = [cx - wide / z / 2, cy - tall / z / 2]; // the frame is filled with what lies around
    g.save(); g.beginPath(); g.rect(x, y, wide, tall); g.clip(); g.fillStyle = '#E4EDE8'; g.fillRect(x, y, wide, tall); g.drawImage(photo, x - l * z, y - t * z, shot.w * z, shot.h * z); photo.width = 0; drawLines(g, mine, p => ({ x: x + (p.x - l) * z, y: y + (p.y - t) * z }), 2); g.restore(); g.fillStyle = '#14211D'; face(g, 3.2, true); write1(g, nameOf(key), x, y + tall + 4);
  }
  y += keys.length ? tall + 10 : 4;
  const head = () => { g.fillStyle = '#14211D'; face(g, 3.2, true); for (const [x, t] of columns) write1(g, t, x, y); g.strokeStyle = '#14211D'; g.lineWidth = 0.35; g.beginPath(); g.moveTo(10, y + 1.8); g.lineTo(200, y + 1.8); g.stroke(); y += 1.8; };
  const next = async () => { out.push(await seal(page)); page = paperPage(); g = page.g; y = 14; }, tight = Math.max(4.7, Math.min(7.4, (264 - y) / (used.length + 0.85 * new Set(used.map(r => r.view)).size))); head(); let view;
  for (const r of used) {
    if (y + 1.9 * tight > 286) { await next(); head(); view = null; }
    if (r.view !== view) { view = r.view; g.fillStyle = '#E4EDE8'; g.fillRect(10, y, 190, tight * 0.85); g.fillStyle = '#14211D'; face(g, 3.2, true); write1(g, titleOf(view), 12, y + tight * 0.6); y += tight * 0.85; }
    const base = y + tight * 0.64, say = v => briefText(v).join(' ±'); tag(g, String(r.n), 13, y + tight / 2, 2); g.fillStyle = '#14211D'; face(g, 3.4); const name = r.label + (r.surface === SURFACE.fur ? '' : ` (${r.surface})`); let t = name; while (t.length > 1 && g.measureText(t).width > 55) t = t.slice(0, -1); write1(g, t === name ? t : t + '…', 19, base);
    write1(g, say(r), 76, base); if (s) { face(g, 3.7, true); const p = inPiece(r, s, r.id); write1(g, p.margin ? say(p) : `${lengthText(p.mm)} กำหนด`, 103, base); face(g, 3.4); if (r.bare) write1(g, say(inPiece(r.bare, s)), 130, base); } else if (r.bare) write1(g, `จริง ${say(r.bare)}`, 130, base);
    face(g, 3); write1(g, r.level === 'pass' && !s?.rough ? 'ผ่าน' : 'ประมาณ', 184, base); g.strokeStyle = '#B9CBC3'; g.lineWidth = 0.15; g.beginPath(); g.moveTo(10, y + tight); g.lineTo(200, y + tight); for (const x of [148, 166, 182]) { g.moveTo(x, y); g.lineTo(x, y + tight); } g.stroke(); y += tight;
  }
  face(g, 3.4); const rest = [pet.note && `บันทึก: ${pet.note}`, tapedBy(pet), rows.some(r => r.off) && 'ไม่ได้ใช้: ' + rows.filter(r => r.off).map(r => `${titleOf(r.view)} ${r.label} (${r.off})`).join(', '), 'ผ่าน = ใช้ได้ตามค่า ± ประมาณ = ใช้ดูคร่าว ๆ “ก่อนลงขน” คือขนาดใต้ขน ช่องว่างไว้จดค่าที่วัดจากชิ้นงาน'].filter(Boolean); y += 6;
  for (const t of rest) { face(g, 3.4); for (const line of wrapText(g, t, 190)) { if (y > 288) { await next(); face(g, 3.4); g.fillStyle = '#14211D'; } write1(g, line, 10, y); y += 5; } y += 1.5; }
  out.push(await seal(page)); return out;
}

// ---------- marking a photo ----------
// kind: 'edge' = the outline of the animal, found in a box drawn around it and put right by hand; 'hide' = boxes over faces, house numbers and number plates.
async function markPhoto(pet, key, kind, done) {
  const shot = pet.shots[key], blob = await getPhoto(photoKey(pet.id, key)); if (!blob) return tell('ไม่มีรูปนี้ในเครื่อง', 'รูปหายจากเครื่อง ถ่ายใหม่ก่อน'); const photo = await busy('กำลังเปิดรูป…', () => photoCanvas(blob)); if (!photo) return;
  const edging = kind === 'edge', past = []; let marks = structuredClone(shot[kind] || []), last = -1, drag = null, box = null, z = 0, tx = 0, ty = 0, W = 0, H = 0, least = 0, pinch = null, working = false;
  const cv = el('canvas', { 'aria-label': edging ? 'รูปและเส้นขอบตัวน้อง' : 'รูปและช่องที่ปิดทึบ' }), msg = el('p', { className: 'msg', role: 'status' }), touches = new Map(), S = ([x, y]) => [x * z + tx, y * z + ty], P = ([x, y]) => [Math.max(0, Math.min(shot.w, (x - tx) / z)), Math.max(0, Math.min(shot.h, (y - ty) / z))];
  const keep = () => { past.push(structuredClone(marks)); if (past.length > 50) past.shift(); }, close = () => { removeEventListener('hashchange', close); wrap.remove(); photo.width = 0; };
  const undo = button('ย้อน', () => { marks = past.pop() || marks; last = -1; draw(); }), cut = button('ลบจุดนี้', () => { keep(); marks.splice(last, 1); last = -1; draw(); }), again = button('ลากกรอบใหม่', () => { keep(); marks = []; last = -1; draw(); }), ok = button('บันทึก', async () => { const was = shot[kind]; if (marks.length) shot[kind] = marks; else delete shot[kind]; if (!await savePet(pet)) { if (was) shot[kind] = was; else delete shot[kind]; return; } close(); done(); }, 'main');
  const wrap = el('div', { className: 'mark', role: 'dialog', 'aria-modal': 'true', 'aria-label': edging ? 'วาดเส้นขอบ' : 'ปิดทึบบางส่วน' }, msg, el('div', { className: 'photo' }, cv), el('div', { className: 'bar' }, button('ยกเลิก', close), undo, edging && cut, edging && again, ok)); addEventListener('hashchange', close); wrap.onkeydown = e => { if (e.key === 'Escape') close(); }; document.body.append(wrap);
  function draw() {
    if (!wrap.isConnected) return; const g = cv.getContext('2d'), dpr = devicePixelRatio; g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, W, H); g.drawImage(photo, tx, ty, shot.w * z, shot.h * z);
    if (edging && marks.length) { for (const [c, w] of [['#14211D', 4], ['#FFCE3A', 2]]) { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); marks.forEach(p => g.lineTo(...S(p))); g.closePath(); g.stroke(); } marks.forEach((p, i) => { g.fillStyle = i === last ? '#B3261E' : '#fff'; g.strokeStyle = '#14211D'; g.lineWidth = 1.5; g.beginPath(); g.arc(...S(p), i === last ? 7 : 2.5, 0, 7); g.fill(); g.stroke(); }); }
    if (!edging) for (const [x, y, w, h] of marks) { g.fillStyle = '#000'; g.fillRect(...S([x, y]), w * z, h * z); g.strokeStyle = '#fff'; g.lineWidth = 1.5; g.strokeRect(...S([x, y]), w * z, h * z); }
    if (box) { g.strokeStyle = '#FFCE3A'; g.lineWidth = 3; g.setLineDash([8, 6]); g.strokeRect(...S(box[0]), (box[1][0] - box[0][0]) * z, (box[1][1] - box[0][1]) * z); g.setLineDash([]); }
    undo.disabled = !past.length; cut.disabled = last < 0 || marks.length < 4; again.disabled = !marks.length; msg.textContent = working ? 'กำลังหาเส้นขอบ…' : !edging ? 'ลากช่องทับหน้าคน เลขที่บ้าน หรือป้ายทะเบียน แตะช่องเดิมเพื่อเอาออก' : marks.length ? 'ลากจุดให้อยู่บนขอบตัวน้อง แตะบนเส้นเพื่อเพิ่มจุด ถ่างนิ้วเพื่อซูม' : 'ลากกรอบรอบตัวน้องทั้งตัว แอปจะหาเส้นขอบให้';
  }
  const fit = () => { if (!cv.isConnected) return size.disconnect(); const whole = z === least; W = cv.clientWidth; H = cv.clientHeight; cv.width = W * devicePixelRatio; cv.height = H * devicePixelRatio; least = Math.min(W / shot.w, H / shot.h); if (whole || z < least) { z = least; tx = (W - shot.w * z) / 2; ty = (H - shot.h * z) / 2; } draw(); }, size = new ResizeObserver(fit);
  const at = e => { const r = cv.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; }, gap = (p, q) => Math.hypot(p[0] - q[0], p[1] - q[1]);
  function grab(p) { // a point under the finger, or a new one on the line there
    let i = -1, d = 24; marks.forEach((m, j) => { const e = gap(S(m), p); if (e < d) { d = e; i = j; } }); if (i >= 0) return i;
    d = 18; let to; marks.forEach((m, j) => { const [a, b] = [S(m), S(marks[(j + 1) % marks.length])], t = Math.max(0, Math.min(1, ((p[0] - a[0]) * (b[0] - a[0]) + (p[1] - a[1]) * (b[1] - a[1])) / (gap(a, b) ** 2 || 1))), e = gap([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t], p); if (e < d) { d = e; to = j + 1; } }); return to ? -1 - to : null;
  }
  cv.onpointerdown = e => {
    if (working) return; if (W !== cv.clientWidth || H !== cv.clientHeight) fit(); // the words above can grow just before a touch, and a cover must land where the finger is
    try { cv.setPointerCapture(e.pointerId); } catch {} touches.set(e.pointerId, at(e)); const p = at(e);
    if (touches.size === 2) { if (drag?.kept) marks = past.pop(); drag = box = null; const [a, b] = [...touches.values()]; pinch = { gap: gap(a, b), mid: [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], z, tx, ty }; return draw(); }
    if (touches.size > 2) return; const i = edging && marks.length ? grab(p) : null;
    if (i != null) { keep(); last = i >= 0 ? i : -1 - i; if (i < 0) marks.splice(last, 0, P(p)); drag = { i: last, kept: true }; } else if (edging && marks.length) drag = { pan: p, tx, ty }; else { box = [P(p), P(p)]; drag = { box: true }; } draw();
  };
  cv.onpointermove = e => {
    if (!touches.has(e.pointerId)) return; touches.set(e.pointerId, at(e)); const p = at(e);
    if (pinch && touches.size >= 2) { const [a, b] = [...touches.values()], mid = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], to = Math.max(least, Math.min(8, pinch.z * gap(a, b) / (pinch.gap || 1))); tx = mid[0] - (pinch.mid[0] - pinch.tx) * to / pinch.z; ty = mid[1] - (pinch.mid[1] - pinch.ty) * to / pinch.z; z = to; }
    else if (drag?.pan) { tx = drag.tx + p[0] - drag.pan[0]; ty = drag.ty + p[1] - drag.pan[1]; } else if (drag?.box) box[1] = P(p); else if (drag) marks[drag.i] = P(p); draw();
  };
  cv.onpointerup = cv.onpointercancel = e => {
    if (!touches.delete(e.pointerId)) return; if (touches.size) return; pinch = null; const b = drag?.box && box, stopped = e.type === 'pointercancel'; if (stopped && drag?.kept) { marks = past.pop(); last = -1; } drag = box = null;
    if (b && !stopped) { const [x, y] = [0, 1].map(i => Math.min(b[0][i], b[1][i])), [w, h] = [0, 1].map(i => Math.abs(b[0][i] - b[1][i]));
      if (w * z > 14 && h * z > 14) { if (edging) return trace(x, y, w, h); keep(); marks.push([x, y, w, h]); } else if (!edging) { const i = marks.findLastIndex(([p, q, u, v]) => x >= p && x <= p + u && y >= q && y <= q + v); if (i >= 0) { keep(); marks.splice(i, 1); } } }
    draw();
  };
  async function trace(x, y, w, h) {
    working = true; draw(); const pad = 0.12 * Math.max(w, h), l = Math.max(0, x - pad), t = Math.max(0, y - pad), r = Math.min(shot.w, x + w + pad), b = Math.min(shot.h, y + h + pad), k = Math.min(1, 360 / Math.max(r - l, b - t)), c = el('canvas', { width: Math.round((r - l) * k), height: Math.round((b - t) * k) }), g = c.getContext('2d'); g.drawImage(photo, l, t, r - l, b - t, 0, 0, c.width, c.height);
    const not = shot.markers.map(({ corners }) => { const m = middle(corners); return corners.map(p => [(m.x + (p.x - m.x) * 1.35 - l) * k, (m.y + (p.y - m.y) * 1.35 - t) * k]); }), image = g.getImageData(0, 0, c.width, c.height), got = await detect({ data: image.data, width: c.width, height: c.height, box: [(x - l) * k, (y - t) * k, (x + w - l) * k, (y + h - t) * k], not }).catch(() => null);
    working = false; if (!wrap.isConnected) return; keep(); marks = got ? got.map(([x, y]) => [x / k + l, y / k + t]) : Array.from({ length: 24 }, (_, i) => [x + w / 2 + w / 2 * Math.cos(i * Math.PI / 12), y + h / 2 + h / 2 * Math.sin(i * Math.PI / 12)]); draw(); if (!got) tell('หาเส้นขอบเองไม่ได้', 'สีตัวน้องอาจใกล้กับพื้นหลังมาก วางวงรีไว้ให้แล้ว ลากจุดไปที่ขอบตัวน้องเอง หรือกด “ลากกรอบใหม่” แล้วลากให้พอดีตัวขึ้น');
  }
  size.observe(cv); fit(); ok.focus();
}
// numbers: every line with its centimetres on it, the way this workshop draws them on a photo by hand
async function sharePhoto(pet, key, numbers) { // the copy others may see
  const file = await busy('กำลังเตรียมรูป…', async () => { const c = numbers ? await numbered(pet, key) : await openPhoto(pet, key), b = await new Promise(ok => c.toBlob(ok, 'image/jpeg', 0.9)); c.width = 0; if (!b) throw new Error('สร้างรูปไม่ได้ ปิดแอปอื่นแล้วลองใหม่'); return new File([b], `${fileName(pet.name)} ${nameOf(key)}${numbers ? ' ขนาด' : ''}.jpg`, { type: 'image/jpeg' }); });
  if (file) giveFile('รูปพร้อมแล้ว', file, pet.shots[key].hide ? [] : ['ยังไม่ได้ปิดทึบอะไรในรูปนี้ ดูก่อนว่ามีหน้าคนหรือเลขที่บ้านไหม']);
}
async function numbered(pet, key) {
  await Promise.all(['400', '600'].map(w => document.fonts.load(`${w} 40px Bai`, 'กA1'))); const rows = summary(pet).flatMap(v => v.rows).filter(r => r.mm != null), c = await openPhoto(pet, key, 4e6), { width: w, height: h } = c, k = w / pet.shots[key].w, r = Math.hypot(w, h) * 0.011, say = q => (q.level === 'pass' ? '' : '~') + cm(q.mm);
  const out = el('canvas', { width: w, height: Math.round(h + 5.4 * r) }), g = out.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, out.width, out.height); g.drawImage(c, 0, 0); c.width = 0; g.lineJoin = 'round'; drawLines(g, rows.filter(q => q.key === key).map(q => ({ m: q.m, n: say(q) })), p => ({ x: p.x * k, y: p.y * k }), r);
  const round = rows.filter(q => q.m.code in GIRTH).map(q => `${q.label} ${say(q)}`).join('   '); g.fillStyle = '#14211D'; face(g, 1.5 * r, true); write1(g, `${pet.name} ${nameOf(key)} (ซม.)   ${new Date(pet.shots[key].taken || Date.now()).toLocaleDateString('th-TH', { dateStyle: 'medium' })}`, r, h + 2.2 * r); face(g, 1.4 * r); write1(g, [round, '~ = ประมาณ'].filter(Boolean).join('   '), r, h + 4.4 * r); return out;
}
const fileName = t => t.replace(/[\\/:*?"<>|\n]/g, ' ').trim() || 'pet';

// ---------- asking a client ----------
const ASK = { left: 'ด้านซ้ายทั้งตัว ยืนตรง กล้องสูงเท่าลำตัว', right: 'ด้านขวาทั้งตัว ยืนตรง กล้องสูงเท่าลำตัว', front: 'หน้าตรง กล้องสูงเท่าดวงตา', body: 'หน้าตรงทั้งตัว เห็นถึงเท้า', back: 'ด้านหลังทั้งตัว เห็นโคนหาง', top: 'มองจากด้านบน เห็นตั้งแต่หัวถึงหาง', eyes: 'ดวงตาใกล้ ๆ ในที่สว่าง ไม่ใช้แฟลช ให้เห็นสีตา', coat: 'ลายหรือปานที่มีเฉพาะตัว ถ่ายใกล้ ๆ', paws: 'เท้า จมูก และปลายหางใกล้ ๆ', pose: 'ท่าที่อยากให้ทำ', size: 'ความสูงถึงหัวไหล่หรือน้ำหนัก และอายุ' };
function askClient(pet) {
  const box = el('div', { className: 'stack' }), left = () => Object.keys(ASK).filter(k => !pet.asked?.[k]), text = () => `ขอรูปน้อง${pet.name}เพิ่ม ดังนี้\n` + left().map((k, i) => `${i + 1}. ${ASK[k]}`).join('\n') + '\n\nถ่ายในที่สว่าง ไม่ใช้แฟลช ไม่ใช้ฟิลเตอร์ ใช้เลนส์ 1x หรือ 2x และส่งเป็นไฟล์ต้นฉบับ';
  box.append(...Object.entries(ASK).map(([k, t]) => el('label', { className: 'tick' }, el('input', { type: 'checkbox', checked: !!pet.asked?.[k], onchange: async e => { const asked = { ...pet.asked }; if (e.target.checked) asked[k] = true; else delete asked[k]; pet.asked = asked; await savePet(pet); send.disabled = !left().length; } }), t)));
  const send = button('ส่งรายการที่ยังขาด', () => { if (navigator.share) return navigator.share({ text: text() }).catch(() => {}); const d = dialog(el('h2', {}, 'ข้อความขอรูป'), el('textarea', { rows: 12, readOnly: true, value: text() }), button('ปิด', () => d.close(), 'main')); }, 'main'); send.disabled = !left().length;
  const d = dialog(el('h2', {}, 'ขอรูปจากลูกค้า'), el('p', {}, 'ติ๊กข้อที่ได้แล้ว แล้วส่งเฉพาะที่ยังขาด'), box, send, button('ปิด', () => d.close()), el('small', {}, 'รูปที่ลูกค้าส่งมาใช้ดูสีและลาย ถ้าไม่มีแผ่น Marker ในรูป จะวัดขนาดไม่ได้'));
}

// ---------- the list this workshop fills in for every animal ----------
const cm = mm => (mm / 10).toFixed(1), cmErr = r => (Math.ceil(r.margin + Math.abs(+cm(r.mm) * 10 - r.mm) - 1e-6) / 10).toFixed(1);
// Lengths that go from small to large on every animal, whatever the breed or the pose: a line that breaks the order was put on the wrong spot, or typed wrong.
const ORDER = ['front.nose front.muzzle front.head', 'front.gap front.muzzle', 'side.muzzle side.face side.nose side.whole', 'side.length side.nose', 'side.withers side.height side.tips', 'side.chin side.height', 'side.foreleg side.withers', 'side.chest side.withers', 'side.hock side.hindleg'].map(q => q.split(' '));
function misfit(rows) { // code -> what is wrong with it. A number of one pose says nothing about one of another
  const said = {}, of = code => { const q = rows.find(q => q.code === code); return q && (q.tape || q.r) ? { mm: q.tape || q.r.mm, err: q.tape ? TAPE_ERR : q.r.margin, pose: q.tape ? null : q.r.pose || '' } : null; };
  for (const line of ORDER) for (let i = 0; i < line.length; i++) for (const more of line.slice(i + 1)) { const a = of(line[i]), b = of(more); if (a && b && (a.pose == null || b.pose == null || a.pose === b.pose) && a.mm > b.mm + a.err + b.err) said[line[i]] ||= `มากกว่า“${labelOf(more)}” ทั้งที่ควรน้อยกว่า ดูว่าจุดหรือเลขของสองค่านี้ผิดไหม`; }
  return said;
}
// One entry per line of SHOP: r = the number the app has, null while there is none, tape = what was read off a tape, in mm.
function shopRows(pet) {
  const rows = summary({ ...pet, tape: {} }).flatMap(v => v.rows).filter(r => r.mm != null);
  return SHOP.map(code => { const all = rows.filter(r => r.m.code === code), best = of => of.find(r => r.level === 'pass') || of[0] || null, shut = best(all.filter(r => !r.grin)), grin = best(all.filter(r => r.grin)); return { code, label: labelOf(code), tape: pet.tape?.[code], r: shut || grin, ...(grin && { grin }) }; }).filter(q => q.r || q.tape || fits(q.code, pet.work?.pose));
}
const tapedBy = pet => (pet.taped ? `สายวัด${pet.taped.who ? `โดย ${pet.taped.who} ` : ''}เมื่อ ${new Date(pet.taped.at).toLocaleDateString('th-TH', { dateStyle: 'medium' })}` : ''); // two people part more on the same leg than one person measuring it twice
const shopText = pet => `${pet.name} (${pet.species}) หน่วยเซนติเมตร\n` + shopRows(pet).filter(q => q.r || q.tape).map(q => `${q.label} ${q.r && !(q.tape && q.r.key === null) ? `${cm(q.r.mm)} ±${cmErr(q.r)}${q.r.level === 'pass' ? '' : ' (ประมาณ)'}${q.tape ? ` สายวัด ${cm(q.tape)}` : ''}` : `${cm(q.tape)} (สายวัด)`}${q.grin ? ` ตอนยิ้ม ${cm(q.grin.mm)} ±${cmErr(q.grin)}` : ''}`).join('\n') + (pet.taped ? '\n' + tapedBy(pet) : '');
async function listScreen(id) {
  const here = location.hash, pet = await getPet(id); if (location.hash !== here) return; if (!pet) return (location.hash = '');
  const main = el('main', { className: 'wrap' }), groups = [['front', 'หน้าตรง'], ['body', 'หน้าเต็มตัว'], ['side', 'ด้านข้าง'], ['top', 'มุมสูง'], ['back', 'ด้านหลัง'], ['girth', 'รอบตัว']], where = group => (group === 'side' ? ['left', 'right'] : [group]).filter(v => VIEWS[v]);
  const go = group => { const views = where(group), key = views.flatMap(v => roundsOf(pet, v)).at(-1); if (key) location.hash = `/${id}/${key}`; else capture(pet, views[0]); };
  function draw() {
    const all = shopRows(pet), wrong = misfit(all), done = all.filter(q => q.r || q.tape).length, shots = Object.keys(VIEWS).flatMap(v => roundsOf(pet, v)).filter(k => pet.shots[k].measures.some(m => m.mm != null));
    main.replaceChildren(el('div', { className: 'stack' }, el('p', {}, `ได้แล้ว ${done} จาก ${all.length} จุด หน่วยเป็นเซนติเมตร`), tape(done / all.length)), el('p', { className: 'soft' }, 'ช่อง “สายวัด” กรอกเมื่อวัดด้วยมือ วัดที่ปลายขน ไม่แนบ ไม่ให้ขนยุบ ใช้แทนจุดที่กล้องวัดไม่ได้ และเทียบว่าแอปตรงแค่ไหน'), el('label', {}, 'ใครเป็นคนวัดสาย', el('input', { value: pet.taped?.who || localStorage.getItem('who') || '', maxLength: 40, autocomplete: 'off', onchange: async e => { const who = e.target.value.trim(); localStorage.setItem('who', who); if (pet.taped) { pet.taped.who = who; await savePet(pet); } } }), pet.taped && el('small', {}, tapedBy(pet))),
      ...groups.map(([group, title]) => el('table', { className: 'work list' }, el('caption', {}, title), el('thead', {}, el('tr', {}, ['จุดวัด', 'แอป', 'สายวัด'].map(t => el('th', { scope: 'col' }, t)))), el('tbody', {}, all.filter(q => q.code.startsWith(group + '.')).map(({ code, label, tape, r, grin }) => {
        const off = r && tape && r.mm - tape, [, wide, deep] = GIRTH[code] || [], lack = !r && wide ? [...new Set([wide, deep])].filter(c => !summary(pet).some(v => v.rows.some(q => q.m.code === c && q.mm != null))).map(labelOf) : [];
        return el('tr', {}, el('td', {}, label, grin && el('small', {}, `ตอนยิ้มหรืออ้าปาก ${cm(grin.mm)} ±${cmErr(grin)}`), wrong[code] && el('small', { className: 'mend' }, wrong[code]), off ? el('small', { className: 'mend' }, `ต่างจากสายวัด ${off > 0 ? '+' : '-'}${cm(Math.abs(off))}${Math.abs(off) <= r.margin + TAPE_ERR ? '' : ' เกินค่า ± ดูว่าวัดจุดเดียวกันและเขียนเลขถูกไหม'}`) : r && r.level !== 'pass' ? el('small', { className: 'mend' }, `${r.why} ${r.mend}`) : lack.length > 0 && el('small', {}, `พันสาย หรือวัด${lack.join('กับ')}ก่อน`)),
          el('td', {}, r ? [cm(r.mm), el('small', {}, ` ±${cmErr(r)}`), el('span', { className: 'lv ' + r.level }, LEVEL[r.level])] : wide ? '-' : button('วัด', () => go(group), 'quiet')),
          el('td', {}, el('input', { type: 'text', inputMode: 'decimal', value: tape ? String(+(tape / 10).toFixed(2)) : '', 'aria-label': `${label} จากสายวัด เซนติเมตร`, onchange: async e => { const t = e.target.value.trim(), v = t ? typed(t) : 0; if (t && !(v >= 0.1 && v <= 1000)) return draw(); const { [code]: gone, ...rest } = pet.tape || {}; pet.tape = v ? { ...rest, [code]: +(v * 10).toFixed(2) } : rest; if (v) pet.taped = { who: (localStorage.getItem('who') || '').slice(0, 40), at: Date.now() }; else if (!Object.keys(rest).length) delete pet.taped; await savePet(pet); draw(); } })));
      })))),
      shots.length > 0 && el('section', { className: 'stack' }, el('h2', {}, 'รูปพร้อมตัวเลข'), el('p', { className: 'soft' }, 'รูปที่มีเส้นและตัวเลขเซนติเมตรทับ แบบที่เคยเขียนเอง'), el('div', { className: 'row' }, shots.map(k => button(nameOf(k), () => sharePhoto(pet, k, true))))) || '',
      el('div', { className: 'row' }, done > 0 && button('ส่งเป็นข้อความ', () => { const text = shopText(pet); if (navigator.share) return navigator.share({ text }).catch(() => {}); const d = dialog(el('h2', {}, 'ใบวัดของร้าน'), el('textarea', { rows: 14, readOnly: true, value: text }), button('ปิด', () => d.close(), 'main')); }, 'main')));
  }
  show(el('header', { className: 'mat' }, button('‹ กลับ', () => (location.hash = '/' + id), 'quiet'), el('h1', {}, `ใบวัด ${pet.name}`)), main); draw();
}

// ---------- the screen ----------
async function workScreen(id) {
  const here = location.hash, pet = await getPet(id); if (location.hash !== here) return; if (!pet) return (location.hash = '');
  const main = el('main', { className: 'wrap' }), keep = async change => { pet.work = { ...pet.work, ...change }; await savePet(pet); draw(); };
  // the round of a view to print: one in the pose of the piece, with numbers in use, as far as there is one
  const roundFor = (view, rows) => { const all = roundsOf(pet, view), fits = all.filter(k => (pet.shots[k].posture || '') === (pet.work?.pose || '')); return rows.findLast(r => r.view === view && !r.off && (!fits.length || fits.includes(r.key)))?.key || (fits.length ? fits : all).at(-1); };
  async function spot(r) { // where on the animal a number was taken
    if (!r.key) return tell(r.label, [`${briefText(r).join(' ±')} มม. ${about(r)}`, r.mend].filter(Boolean).join(' / ')); // round the body: no photo shows it
    const shot = pet.shots[r.key], { a, b } = r.m, c = await busy('กำลังเปิดรูป…', () => openPhoto(pet, r.key)); if (!c) return; const k = c.width / shot.w, side = Math.max(Math.abs(a.x - b.x), Math.abs(a.y - b.y), 60) * 1.5, z = 640 / side, out = el('canvas', { width: 640, height: 640, className: 'spot', role: 'img', 'aria-label': `จุดวัด${r.label}บนรูป` }), g = out.getContext('2d'), [x, y] = [(a.x + b.x) / 2 - side / 2, (a.y + b.y) / 2 - side / 2];
    g.fillStyle = '#0E4A3C'; g.fillRect(0, 0, 640, 640); g.drawImage(c, -x * z, -y * z, shot.w * z, shot.h * z); c.width = 0; drawLines(g, [{ m: r.m, n: r.n || '-' }], p => ({ x: (p.x - x) * z, y: (p.y - y) * z }), 20);
    const d = dialog(el('h2', {}, r.label), out, el('p', {}, `${nameOf(r.key)}: ${r.mm == null ? r.why : `${briefText(r).join(' ±')} มม. ${LEVEL[r.level]}`}`), el('small', {}, about(r)), r.mend && el('p', { className: 'note' }, `${r.why} ${r.mend}`), button('ปิด', () => d.close(), 'main'), button('แก้ในหน้าวัด', () => { d.close(); location.hash = `/${id}/${r.key}`; }));
  }
  async function make(rows, s, views) {
    const file = await busy('กำลังสร้างใบงาน…', async () => {
      await Promise.all(['400', '600'].map(w => document.fonts.load(`${w} 40px Bai`, 'กA1'))); const keys = views.flatMap(v => [...new Set([v.key, ...rows.filter(r => !r.off && r.view === v.view).map(r => r.key)])]), pages = await summaryPages(pet, rows, s, keys);
      if (s) for (const v of views) if (v.print && v.pages) pages.push(...await planPages(pet, v.key, rows.filter(r => !r.off && r.key === v.key), s)); return new File(pdfOf(pages), `ใบงาน ${fileName(pet.name)}.pdf`, { type: 'application/pdf' });
    }); if (file) giveFile('ใบงานพร้อมแล้ว', file, s ? [] : ['ยังไม่ได้ใส่ขนาดชิ้นงาน จึงมีเฉพาะใบสรุปขนาดตัวจริง']);
  }
  function draw() {
    const rows = workRows(pet), set = pet.work || {}, usable = rows.filter(r => !r.off), known = !set.by || ['real', 'ratio'].includes(set.by) || usable.some(r => r.id === set.by), work = known ? set : { ...set, mm: undefined }; // the line the size was given for is gone: never lay its length on another one
    const by = known ? set.by || 'real' : (usable.find(r => r.m.code === 'side.height') || usable[0])?.id || 'real', ratio = by === 'ratio', s = pieceScale({ ...work, by }, rows), base = usable.find(r => r.id === by), cut = s?.k !== 1 && s;
    const views = Object.keys(VIEWS).filter(v => roundsOf(pet, v).length).map(view => { const key = roundFor(view, rows), plan = planOf(pet.shots[key]), n = s && plan?.box && (p => p.cols * p.rows)(pagesFor(plan.box, s.k)), held = pet.shots[key].posture || '', wrong = held === 'bent' || (view !== 'front' && held !== (work.pose || '')) ? held || 'stand' : ''; return { view, key, plan, print: !work.skip?.includes(view), n, wrong, pages: n > 0 && n <= MOST_PAGES && !wrong }; }); // the face is the same in every pose
    const sheets = views.reduce((n, v) => n + (v.print && v.pages ? v.n : 0), 0), size = el('input', { type: 'text', inputMode: 'decimal', placeholder: ratio ? 'เช่น 4' : 'เช่น 15', value: ratio ? String(work.ratio || '') : work.mm ? String(+(work.mm / 10).toFixed(2)) : '', onchange: e => { const v = typed(e.target.value); if (ratio ? v >= 0.01 && v <= 1000 : v >= 0.1 && v <= 1e4) keep(ratio ? { by, ratio: v } : { by, mm: v * 10 }); else draw(); } });
    main.replaceChildren(
      el('section', { className: 'stack' }, el('h2', {}, 'ขนาดชิ้นงาน'),
        el('label', {}, 'ท่าของชิ้นงาน', el('select', { onchange: e => keep({ pose: e.target.value || undefined }) }, [['', 'ยืน'], ['sit', 'นั่ง'], ['lie', 'หมอบ']].map(([k, t]) => el('option', { value: k, selected: k === (work.pose || '') }, t)))),
        el('label', {}, 'กำหนดขนาดจาก', el('select', { onchange: e => keep({ by: e.target.value, mm: undefined }) }, el('option', { value: 'real', selected: by === 'real' }, 'เท่าตัวจริง'), usable.map(r => el('option', { value: r.id, selected: r.id === by }, `${r.label} (${titleOf(r.view)})`)), el('option', { value: 'ratio', selected: ratio }, 'อัตราส่วน'))),
        by !== 'real' && el('label', {}, ratio ? 'ย่อ 1 ต่อ' : `${base.label}ของชิ้นงาน (ซม.)`, size),
        s ? el('p', {}, `ชิ้นงาน${scaleText(s)}`) : el('p', { className: 'note' }, 'ใส่ขนาดชิ้นงานก่อน แล้วทุกจุดจะย่อตามให้เอง'), s?.rough && el('p', { className: 'note' }, `${base.label}ยังเป็นแค่ประมาณการ ขนาดชิ้นงานทุกจุดจึงเป็นประมาณการตาม ${base.mend || ''}`)),
      rows.length ? el('section', { className: 'stack' }, el('h2', {}, 'ขนาดทุกจุด'), el('p', { className: 'soft' }, 'แตะชื่อเพื่อดูจุดวัดบนรูป'), [...Object.keys(VIEWS), 'girth'].filter(v => rows.some(r => r.view === v)).map(v => el('table', { className: 'work' }, el('caption', {}, titleOf(v)), el('thead', {}, el('tr', {}, ['จุดวัด', 'ตัวจริง', cut && 'ชิ้นงาน'].filter(Boolean).map(t => el('th', { scope: 'col' }, t)))), el('tbody', {}, rows.filter(r => r.view === v).map(r => {
        const p = cut && !r.off && inPiece(r, s, r.id), bare = cut && !r.off && r.bare && inPiece(r.bare, s), sure = () => el('span', { className: 'lv ' + (s?.rough ? 'rough' : r.level) }, LEVEL[s?.rough ? 'rough' : r.level]);
        return el('tr', { className: r.off ? 'off1' : '' }, el('td', {}, el('button', { type: 'button', className: 'quiet', onclick: () => spot(r) }, r.n ? `${r.n}. ${r.label}` : r.label), r.off && el('small', {}, `ไม่ใช้ ${r.off}`), !r.off && r.bare && el('small', {}, `ใต้ขน ${briefText(r.bare).join(' ±')}${bare ? ` ก่อนลงขน ${briefText(bare).join(' ±')}` : ''} มม.`)),
          el('td', {}, r.mm == null ? '-' : [briefText(r)[0], el('small', {}, ` ±${briefText(r)[1]}`), !cut && !r.off && sure()]), cut && el('td', {}, !p ? '-' : p.margin ? [briefText(p)[0], el('small', {}, ` ±${briefText(p)[1]}`)] : [lengthText(p.mm), el('small', {}, ' กำหนด')], p && sure()));
      })))), el('small', {}, `หน่วยเป็นมิลลิเมตร${cut ? ' ± ของชิ้นงานรวมความไม่แน่นอนของค่าที่ใช้กำหนดขนาดแล้ว' : ''}`)) : el('p', { className: 'note' }, 'ยังไม่มีค่าที่วัดไว้ กลับไปถ่ายและวัดก่อน'),
      views.length > 0 && el('section', { className: 'stack' }, el('h2', {}, 'แบบเท่าชิ้นงานจริง'), el('p', { className: 'soft' }, 'พิมพ์รูปที่แก้มุมเอียงแล้วเท่าขนาดชิ้นงาน วางเทียบโครงลวดหรือชิ้นงานได้เลย ส่วนที่ยื่นเข้าหากล้องจะใหญ่กว่าจริง ขนาดให้ยึดตัวเลขในตาราง'), views.map(({ view, key, plan, print, n, pages, wrong }) => { const shot = pet.shots[key]; return el('div', { className: 'plan' },
        el('img', { className: 'thumb', src: shot.thumb, alt: '' }), el('div', { className: 'stack' }, el('label', { className: 'tick' }, el('input', { type: 'checkbox', checked: print, onchange: e => keep({ skip: Object.keys(VIEWS).filter(k => (k === view ? !e.target.checked : work.skip?.includes(k))) }) }), `พิมพ์แบบ${nameOf(key)}`),
          el('small', {}, !plan ? 'อ่านแผ่น Marker ในรูปนี้ไม่ได้ จึงทำแบบไม่ได้' : wrong ? `รูปนี้น้องอยู่ท่า${POSTURE[wrong] || 'ยืน'} ไม่ตรงกับท่าของชิ้นงาน จึงไม่พิมพ์แบบด้านนี้` : !plan.box ? 'ลากเส้นขอบก่อน แอปจึงจะรู้ว่าน้องอยู่ตรงไหน' : [shot.edge ? 'มีเส้นขอบแล้ว' : 'ยังไม่มีเส้นขอบ จะพิมพ์เฉพาะรูปจาง ๆ', shot.hide && `ปิดทึบ ${shot.hide.length} จุด`, n && (pages ? `${n} หน้า A4` : `ต้องใช้ ${n} หน้า มากเกิน ${MOST_PAGES} หน้า จึงไม่พิมพ์`)].filter(Boolean).join(', ')),
          el('div', { className: 'row' }, plan && button(shot.edge ? 'แก้เส้นขอบ' : 'วาดเส้นขอบ', () => markPhoto(pet, key, 'edge', draw)), button('ปิดทึบบางส่วน', () => markPhoto(pet, key, 'hide', draw)), button('ส่งรูปนี้', () => sharePhoto(pet, key), 'quiet')))); }),
        el('small', {}, 'ช่องที่ปิดทึบมีผลกับใบงานและรูปที่ส่งออกจากหน้านี้ รูปต้นฉบับในเครื่องและในไฟล์สำรองยังเห็นครบ')),
      el('div', { className: 'row' }, rows.some(r => !r.off) && button(`สร้างใบงาน PDF${sheets ? ` (แบบ ${sheets} หน้า)` : ''}`, () => make(rows, s, views), 'main'), button('ขอรูปจากลูกค้า', () => askClient(pet))));
  }
  show(el('header', { className: 'mat' }, button('‹ กลับ', () => (location.hash = '/' + id), 'quiet'), el('h1', {}, `ใบงาน ${pet.name}`)), main); draw();
}

// ---------- all the way round, for the 3D tool ----------
// Photos of an animal from every side in three rounds: from above, level with it and from close to the floor, where the belly shows. No side is left out: the next round begins, and the file is made, only when this one is whole.
// The phone always points at the animal, so the way it faces says which side it is on and its slope says how high it is held. ponytail: a phone turned on the spot is not told from one carried round; make3d.py works out the true places.
const ROUNDS = [['รอบบน', 'ถือสูงกว่าน้อง ก้มกล้องมองลง', -80, -26], ['รอบกลาง', 'ถือสูงเท่าหลังน้อง', -26, -4], ['รอบล่าง', 'ถือเกือบติดพื้น เงยกล้องขึ้นนิดเดียว', -4, 50]], SIDES = 36, SLOW = 20, SHEETS = 12; // 36 a round: with 24 the 3D tool leaves holes in the model
function facing({ alpha, beta, gamma }) { // degrees: which way the back camera looks from above, and how far up
  const [a, b, c] = [alpha, beta, gamma].map(v => v * Math.PI / 180), x = -(Math.cos(a) * Math.sin(c) + Math.sin(a) * Math.sin(b) * Math.cos(c)), y = -(Math.sin(a) * Math.sin(c) - Math.cos(a) * Math.sin(b) * Math.cos(c)), z = -Math.cos(b) * Math.cos(c);
  return { turn: Math.atan2(y, x) * 180 / Math.PI, slope: Math.asin(Math.max(-1, Math.min(1, z))) * 180 / Math.PI };
}
const pause = ms => new Promise(r => setTimeout(r, ms)), sideOf = (turn, start) => Math.floor((((turn - start + 180 / SIDES) % 360 + 360) % 360) / (360 / SIDES));
// What to do now, or null when a picture can be taken. was = the look before this one, dt seconds ago.
function roundAdvice([, , low, high], { turn, slope }, was, dt) {
  if (slope > high) return 'ยกมือถือสูงขึ้น ให้น้องอยู่กลางภาพ'; if (slope < low) return 'ลดมือถือต่ำลง ให้น้องอยู่กลางภาพ';
  return was && Math.abs(((turn - was.turn) % 360 + 540) % 360 - 180) / dt > SLOW ? 'เดินช้าลง' : null;
}
// Files put into one as they are: a zip without packing, which photos would not get smaller by.
async function zipOf(files) { // [[name, blob], ...], names in plain letters
  const table = Uint32Array.from({ length: 256 }, (_, n) => { for (let k = 0; k < 8; k++) n = n & 1 ? 0xEDB88320 ^ (n >>> 1) : n >>> 1; return n >>> 0; }), body = [], list = []; let at = 0;
  const put = (size, ...fields) => { const v = new DataView(new ArrayBuffer(size)); let i = 0; for (const [bytes, value] of fields) { bytes === 2 ? v.setUint16(i, value, true) : v.setUint32(i, value, true); i += bytes; } return v.buffer; };
  for (const [name, blob] of files) {
    let crc = -1; for (const b of new Uint8Array(await blob.arrayBuffer())) crc = table[(crc ^ b) & 255] ^ (crc >>> 8); crc = ~crc >>> 0;
    const n = new TextEncoder().encode(name), same = [[2, 20], [2, 0], [2, 0], [2, 0], [2, 33], [4, crc], [4, blob.size], [4, blob.size], [2, n.length], [2, 0]];
    body.push(put(30, [4, 0x04034b50], ...same), n, blob); list.push(put(46, [4, 0x02014b50], [2, 20], ...same, [2, 0], [2, 0], [2, 0], [4, 0], [4, at]), n); at += 30 + n.length + blob.size;
  }
  const size = new Blob(list).size; return new Blob([...body, ...list, put(22, [4, 0x06054b50], [2, 0], [2, 0], [2, files.length], [2, files.length], [4, size], [4, at], [2, 0])], { type: 'application/zip' });
}
function askRounds(pet) {
  const picture = el('div'); picture.innerHTML = '<svg viewBox="0 0 320 150" role="img" aria-label="ถ่ายจากสูง ระดับตัว และเกือบติดพื้น" style="width:100%;height:auto;display:block" fill="none" stroke="currentColor" stroke-width="2"><path d="M0 138h320"/><g fill="currentColor" stroke="none"><ellipse cx="225" cy="84" rx="46" ry="20"/><circle cx="180" cy="60" r="16"/><path d="M190 90h12v48h-12zM246 90h12v48h-12zM266 78l22-26 6 5-20 32z"/></g><g stroke-dasharray="4 5"><path d="M66 26l104 48M52 78l106 6M66 128l110-22"/></g><g fill="#FFCE3A"><rect x="38" y="10" width="26" height="14" rx="2" transform="rotate(25 51 17)"/><rect x="22" y="70" width="26" height="14" rx="2"/><rect x="36" y="122" width="26" height="14" rx="2" transform="rotate(-8 49 129)"/></g><g fill="currentColor" stroke="none" font-size="13"><text x="4" y="44">1 บน</text><text x="2" y="104">2 กลาง</text><text x="0" y="134">3 ล่าง</text></g></svg>';
  const d = dialog(el('h2', {}, 'ถ่ายรอบตัว 3 รอบ'), el('p', {}, 'ได้รูปครบทุกด้านสำหรับทำโมเดล 3D บนคอม แล้ววัดรอบคอกับรอบอกจากโมเดลได้ แอปถ่ายให้เองระหว่างเดิน และไม่ให้จบจนกว่าจะครบทั้งสามรอบ'), picture, el('ol', { className: 'steps' },
    el('li', {}, 'วางแผ่นบอร์ดใหญ่ราบบนพื้นข้างตัวน้อง ห้ามขยับจนจบ'), el('li', {}, 'ให้คนช่วยเรียกน้องให้ยืนนิ่ง ถ้าน้องเปลี่ยนท่าให้เริ่มใหม่'), el('li', {}, 'ถือมือถือแนวนอน ห่างน้องราว 1 เมตร หันกล้องเข้าหาน้องตลอด เดินช้า ๆ รอบละราวครึ่งนาที')),
  button('เริ่มถ่าย', () => { d.close(); roundCamera(pet); }, 'main'), button('ยกเลิก', () => d.close(), 'quiet'));
}
async function roundCamera(pet) {
  const video = el('video', { playsInline: true, muted: true, autoplay: true }), over = el('canvas'), msg = el('div', { className: 'msg', role: 'status' }, 'กำลังเปิดกล้อง…'), small = el('canvas'), full = el('canvas'), shots = ROUNDS.map(() => Array(SIDES).fill(null)), count = () => shots.flat().filter(Boolean).length;
  let alive = true, stream, now = null, start = null, at = 0, size = '', lock; const opened = performance.now();
  // iOS only grants motion access from inside the tap, so ask before anything is awaited
  const motion = typeof DeviceOrientationEvent !== 'undefined' && DeviceOrientationEvent.requestPermission ? DeviceOrientationEvent.requestPermission().catch(() => {}) : null, onTilt = e => { if (e.alpha != null) now = facing(e); };
  const speak = text => { try { speechSynthesis.speak(Object.assign(new SpeechSynthesisUtterance(text), { lang: 'th-TH' })); } catch { /* no voice on this phone: the screen says it too */ } }; speak(`${ROUNDS[0][0]} ${ROUNDS[0][1]}`); // the screen cannot be seen from close to the floor
  const close = () => { alive = false; stream?.getTracks().forEach(t => t.stop()); lock?.release().catch(() => {}); removeEventListener('deviceorientation', onTilt); removeEventListener('hashchange', close); box.remove(); };
  const tally = el('div', { className: 'gauge dial' }), box = el('div', { className: 'cam' }, video, over, msg, tally, el('div', { className: 'bar' }, button('ปิด', () => { if (!count() || confirm(`ทิ้งรูปที่ถ่ายไว้ ${count()} รูปเลยไหม`)) close(); }, 'quiet')));
  document.body.append(box); addEventListener('hashchange', close);
  try { stream = await openCamera(); if (!alive) return stream.getTracks().forEach(t => t.stop()); video.srcObject = stream; await video.play(); } catch (e) { close(); return tell('เปิดกล้องไม่ได้', e.name === 'NotAllowedError' ? `อนุญาตกล้องในการตั้งค่า ${BROWSER} ของเว็บนี้` : e.message); }
  await motion; addEventListener('deviceorientation', onTilt); lock = await navigator.wakeLock?.request('screen').catch(() => null); if (!alive) return lock?.release();
  const say = (text, good) => { if (msg.textContent !== text) msg.textContent = text; msg.classList.toggle('good', !!good); };
  const draw = () => { // the rounds seen from above, the outer one from close to the floor, the start at the bottom
    const W = over.clientWidth, H = over.clientHeight, dpr = devicePixelRatio, g = over.getContext('2d'); over.width = W * dpr; over.height = H * dpr; g.scale(dpr, dpr); const x = tally.offsetLeft - 92, y = H - 92, step = 2 * Math.PI / SIDES;
    g.fillStyle = '#000a'; g.beginPath(); g.arc(x, y, 80, 0, 7); g.fill();
    shots.forEach((cells, r) => cells.forEach((c, i) => { g.lineWidth = r === at ? 14 : 6; g.strokeStyle = c ? '#3BE08B' : r === at ? '#fff8' : '#fff3'; g.beginPath(); g.arc(x, y, 28 + 20 * r, Math.PI / 2 - (i + 0.42) * step, Math.PI / 2 - (i - 0.42) * step); g.stroke(); }));
    if (now && start != null) { const a = Math.PI / 2 - (now.turn - start) * Math.PI / 180, r = 28 + 20 * Math.min(at, 2); g.fillStyle = '#FFCE3A'; g.beginPath(); g.arc(x + r * Math.cos(a), y + r * Math.sin(a), 8, 0, 7); g.fill(); }
    tally.textContent = `${ROUNDS[at]?.[0] || ''} ${shots[at]?.filter(Boolean).length ?? ''}/${SIDES}`;
  };
  let was = null, then = 0;
  while (alive && at < ROUNDS.length) {
    await pause(100); if (!alive) return; const track = stream.getVideoTracks()[0]; if (document.hidden) continue;
    if (track.readyState === 'ended' || video.paused) { say('กล้องหยุดไป กำลังเปิดต่อ รูปที่ถ่ายไว้ยังอยู่'); try { if (track.readyState === 'ended') { stream = await openCamera(); if (!alive) return stream.getTracks().forEach(t => t.stop()); video.srcObject = stream; } await video.play(); } catch { await pause(1000); } continue; } // after a call or another app
    const w = video.videoWidth, h = video.videoHeight, t = performance.now(), round = ROUNDS[at]; if (!w) continue; draw();
    if (!now) { if (t - opened < 5000) { say('กำลังอ่านทิศของมือถือ…'); continue; } close(); return tell('อ่านทิศของมือถือไม่ได้', `แอปต้องรู้ว่ามือถือหันไปทางไหนจึงนับรอบได้ ปิดแล้วเริ่มใหม่ และกดอนุญาตเมื่อเครื่องถามเรื่องการเคลื่อนไหว`); }
    const here = now, turnIt = w < h ? 'หมุนมือถือเป็นแนวนอน ถ้าจอไม่หมุนตาม ให้ปิดล็อกการหมุนหน้าจอ' : size && size !== `${w}x${h}` ? 'ถือมือถือแนวนอนเหมือนตอนเริ่ม' : null, todo = turnIt || roundAdvice(round, here, was, (t - then) / 1000); was = here; then = t;
    if (todo) { say(`${round[0]}: ${todo}`); continue; }
    start ??= here.turn; size ||= `${w}x${h}`; const cells = shots[at], i = sideOf(here.turn, start), g = small.getContext('2d', { willReadFrequently: true }); small.width = 1280; small.height = Math.round(1280 * h / w); g.drawImage(video, 0, 0, small.width, small.height);
    const grey = greyOf(g, small.width, small.height), sharp = crispness(grey); say(`${round[0]}: ${round[1]} เดินช้า ๆ ต่อไป`, true);
    if (cells[i] && sharp < 1.15 * cells[i].sharp) continue; // of the pictures taken on one side the sharpest stays
    const k = Math.min(1, 1920 / w); full.width = w * k; full.height = h * k; full.getContext('2d').drawImage(video, 0, 0, full.width, full.height); const blob = await new Promise(r => full.toBlob(r, 'image/jpeg', 0.92)), sheet = at === 0 && (await detect(grey)).length > 0; if (!alive) return; if (!blob) continue;
    cells[i] = { blob, sharp, sheet }; if (!cells.every(Boolean)) continue;
    if (at === 0 && cells.filter(c => c.sheet).length < SHEETS) { cells.fill(null); say('รอบบนแทบไม่เห็นแผ่น Marker ขยับแผ่นให้อยู่ในภาพข้างตัวน้อง แล้วเดินรอบนี้ใหม่'); await pause(4000); continue; }
    at++; draw(); const next = at < ROUNDS.length ? `ครบ${round[0]}แล้ว ต่อไป${ROUNDS[at][0]} ${ROUNDS[at][1]}` : 'ครบสามรอบแล้ว'; speak(next); if (at < ROUNDS.length) { say(next, true); await pause(2500); was = null; }
  }
  if (!alive) return; close(); const file = await busy('กำลังรวมรูปเป็นไฟล์เดียว…', async () => new File([await zipOf(shots.flatMap((cells, r) => cells.map((c, i) => [`${r + 1}-${String(i).padStart(2, '0')}.jpg`, c.blob])))], `${pet.name.replace(/[\\/:*?"<>|\s]+/g, '-')}-3rounds-${new Date().toISOString().slice(0, 10)}.zip`, { type: 'application/zip' }));
  if (file) giveFile('ครบ 3 รอบแล้ว', file, [], ['ส่งไฟล์นี้ไปที่คอม แล้วลากไปวางบน make-3d.cmd', 'บันทึกก่อนปิด แอปไม่ได้เก็บรูปชุดนี้ไว้']);
}
// How much fine detail a grey picture has: less when it was taken while the phone moved. Only for comparing pictures of the same thing.
function crispness({ data, width, height }) {
  let sum = 0, n = 0; for (let y = 2; y < height - 2; y += 3) for (let x = 2, i = y * width + 2; x < width - 2; x += 3, i += 3) { const v = 4 * data[i] - data[i - 2] - data[i + 2] - data[i - 2 * width] - data[i + 2 * width]; sum += v * v; n++; }
  return sum / n;
}

if (typeof module === 'object') module.exports = { facing, sideOf, roundAdvice, ROUNDS, underFur, pieceScale, inPiece, planOf, cutOut, pdfOf, pagesFor, FUR_ERR, LAP, PER };
