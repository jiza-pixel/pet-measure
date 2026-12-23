// node test.cjs - renders the printed sheet through a known virtual iPhone camera, then measures it back.
const assert = require('assert'), M = require('../app/measure.js'), cv = require('@techstark/opencv-js');
const rad = d => d * Math.PI / 180, W = 4032, HH = 3024, F35 = 26;
const f = M.focalFrom35(F35, W, HH), cam = { f, cx: W / 2, cy: HH / 2 };

// True plane->image homography for a camera `dist` mm away, tilted, looking at plane point (px,py).
function camera(dist, pitch, yaw, roll, px, py) {
  const [cx, sx, cy, sy, cz, sz] = [Math.cos(rad(pitch)), Math.sin(rad(pitch)), Math.cos(rad(yaw)), Math.sin(rad(yaw)), Math.cos(rad(roll)), Math.sin(rad(roll))];
  const R = M.mul([cz, -sz, 0, sz, cz, 0, 0, 0, 1], M.mul([1, 0, 0, 0, cx, -sx, 0, sx, cx], [cy, 0, sy, 0, 1, 0, -sy, 0, cy]));
  const at = d => { // plane shifted d mm toward the camera
    const t = [0, 1, 2].map(i => -(R[i * 3] * px + R[i * 3 + 1] * py) + (i === 2 ? dist : 0) - d * R[i * 3 + 2]);
    return M.mul([f, 0, cam.cx, 0, f, cam.cy, 0, 0, 1], [R[0], R[1], t[0], R[3], R[4], t[1], R[6], R[7], t[2]]);
  };
  return at;
}
function render(H, ids) { // sheet texture at S px/mm with 40 mm white margin, warped, blurred, noisy
  const S = 5, mar = 40, boards = ids.map(i => M.MARKERS[i]), w = (Math.max(...boards.map(b => b.x + b.size)) + 2 * mar) * S, h = (Math.max(...boards.map(b => b.y + b.size)) + 2 * mar) * S;
  const sheet = new cv.Mat(h, w, cv.CV_8U, new cv.Scalar(235)), dict = cv.getPredefinedDictionary(cv.DICT_4X4_50);
  for (const i of ids) { const b = M.MARKERS[i], m = new cv.Mat(); dict.generateImageMarker(i, b.size * S, m, 1); const roi = sheet.roi(new cv.Rect((b.x + mar) * S, (b.y + mar) * S, b.size * S, b.size * S)); m.copyTo(roi); roi.delete(); m.delete(); }
  const T = M.mul(H, [1 / S, 0, 0.5 / S - mar, 0, 1 / S, 0.5 / S - mar, 0, 0, 1]); // texture px centre -> mm -> image
  const hm = cv.matFromArray(3, 3, cv.CV_64F, T), out = new cv.Mat();
  cv.warpPerspective(sheet, out, hm, new cv.Size(W, HH), cv.INTER_LINEAR, cv.BORDER_CONSTANT, new cv.Scalar(120));
  cv.GaussianBlur(out, out, new cv.Size(0, 0), 1.2);
  const rgba = new Uint8ClampedArray(W * HH * 4), g = out.data; let s = 7;
  for (let i = 0; i < g.length; i++) { s = (s * 1103515245 + 12345) & 0x7fffffff; const v = g[i] * 0.8 + 15 + ((s >> 16) % 13) - 6; rgba[i * 4] = rgba[i * 4 + 1] = rgba[i * 4 + 2] = v; rgba[i * 4 + 3] = 255; }
  [sheet, dict, hm, out].forEach(o => o.delete());
  return { data: rgba, width: W, height: HH };
}

function run() {
  const cases = [
    ['big board, 1.5 m, straight', 1500, 0, 0, 0, [0, 1, 2, 3], 90, 125, 400],
    ['big board, 1.5 m, tilted 8/6', 1500, 8, 6, 3, [0, 1, 2, 3], 90, 125, 400],
    ['big board, 2.5 m, tilted 15', 2500, 15, -5, -2, [0, 1, 2, 3], 90, 125, 500],
    ['face board, 0.6 m, tilted 7', 600, 7, 5, 0, [4, 5, 6, 7], 35, 35, 120],
    ['single 100 mm, 1.5 m, tilted 8', 1500, 8, 6, 0, [14], 50, 50, 250],
    ['single 20 mm, 0.6 m, tilted 8', 600, 8, 6, 0, [8], 10, 10, 60],
  ];
  for (const [name, dist, p, y, r, ids, px, py, L] of cases) {
    const at = camera(dist, p, y, r, px, py), img = render(at(0), ids), t0 = Date.now(), found = M.detectMarkers(cv, img), ms = Date.now() - t0;
    assert.deepEqual(found.map(m => m.id).sort((a, b) => a - b), ids, name + ': markers found');
    const rms = Math.sqrt(found.reduce((s, m) => s + M.planeCorners(M.MARKERS[m.id]).reduce((q, c, i) => { const t = M.apply(at(0), c); return q + (t.x + .5 - m.corners[i].x) ** 2 + (t.y + .5 - m.corners[i].y) ** 2; }, 0), 0) / found.length / 4);
    const board = M.boardsIn(found)[0], pts = M.boardPoints(found, board), H = M.homography(pts.mm, pts.img), ps = M.pose(H, cam);
    const truth = d => [M.apply(at(d), { x: px - 20, y: py - 10 }), M.apply(at(d), { x: px - 20 + L, y: py - 10 })];
    const off = dist * 0.1, [a, b] = truth(0), [c, e] = truth(off);
    const flat = M.measure(pts, cam, a, b), up = M.measure(pts, cam, c, e, off), upRaw = M.measure(pts, cam, c, e, 0);
    const co = found[0].corners, scalar = Math.hypot(a.x - b.x, a.y - b.y) * M.MARKERS[found[0].id].size / Math.hypot(co[0].x - co[1].x, co[0].y - co[1].y);
    console.log(`${name.padEnd(32)} true ${L} | plane ${flat.mm.toFixed(2)} ±${flat.margin.toFixed(2)} | offset ${off} mm: ${up.mm.toFixed(2)} (uncorrected ${upRaw.mm.toFixed(1)}) | blueprint mm/px ${scalar.toFixed(2)} | cam ${ps.distance.toFixed(0)} mm | corner rms ${rms.toFixed(2)} px | ${ms} ms`);
    if (ids.length === 4) { assert(Math.abs(flat.mm / L - 1) < 0.005, name + ' plane'); assert(Math.abs(up.mm / L - 1) < 0.01, name + ' offset'); }
    assert(Math.abs(flat.mm - L) < 1.5 * flat.margin + 0.1, name + ' near its stated margin'); // one draw each; how often margins hold is counted below
    assert(Math.abs(ps.distance / (dist * Math.cos(rad(p)) * Math.cos(rad(y))) - 1) < 0.03, name + ' camera distance');
  }
  // blueprint formula agrees for a straight-down camera
  const at = camera(1000, 0, 0, 0, 0, 0), H = at(0), i = M.invert(M.shiftPlane(H, cam, 200)), A = M.apply(i, { x: 1000, y: 1000 }), B = M.apply(i, { x: 2000, y: 1000 });
  assert(Math.abs(B.x - A.x - 1000 * (1000 / f) * (1000 - 200) / 1000) < 1e-6, 's*(H-dh)/H');
  // two boards: the wide one is the reference even when the single marker looks bigger, and a nearer plane is reported
  const px = (id, k, dx) => ({ id, corners: M.planeCorners(M.MARKERS[id]).map(p => ({ x: p.x * k + dx, y: p.y * k })) }), two = [px(14, 1.1, 900), px(0, 1, 0), px(1, 1, 0), px(3, 1, 0)];
  assert.deepEqual(M.boardsIn(two), ['big', 'm14']);
  assert(Math.abs(M.quality(two, 'big', () => 1).others[0].error - 0.1) < 1e-9 && M.quality(two, 'big', () => 1).bendPx < 1e-9, 'cross-check');
  // two photos: exact points off the sheet come back at their true distance, for any framing
  Object.assign(global, M); const G = require('../app/guide.js'), g0 = G.guideFor('left', 'm'), cam2 = { f: 1476, cx: 540, cy: 960 };
  const photo = (P, ids = [0, 1, 2, 3]) => ({ w: 1080, h: 1920, f: 1476, f35: 29, source: 'file', whole: true, markers: ids.map(id => ({ id, corners: M.planeCorners(M.MARKERS[id]).map(p => M.project(P, cam2, [p.x, p.y, 0])) })) });
  const look = (P, ids) => photo(P, ids), solveIn = (p, board) => M.solveView(p, board, 1), solve = p => solveIn(p, 'big'), [v1, v2] = [g0.pose, G.swing(g0.pose, 28)].map(P => solve(look(P))), X = [-600, 30, -70], Y = [-100, 60, 40], see = (v, p) => M.project(v.pose, cam2, p);
  const r3 = M.measure3d(v1, v2, { a: see(v1, X), b: see(v1, Y), a2: see(v2, X), b2: see(v2, Y) }), L3 = Math.hypot(500, 30, 110); assert(Math.abs(r3.mm - L3) < 0.05 && r3.gap < 0.05, 'measure3d');
  // the shooting frame fits the picture for every view and size, held upright or sideways, and accepts a camera that is exactly on it
  for (const view in G.LAYOUT) for (const size of ['s', 'm', 'l']) for (const [w, h] of [[1080, 1920], [1920, 1080]]) {
    const g = G.guideFor(view, size), c = { f: 1476, cx: w / 2, cy: h / 2 };
    for (const box of [g.page, g.animal]) for (const p of G.outline(g.pose, c, box)) assert(p.x > 5 && p.x < w - 5 && p.y > 5 && p.y < h - 5, `frame ${view} ${size} ${w}x${h} leaves the picture: ${p.x.toFixed(0)},${p.y.toFixed(0)}`);
  }
  assert(G.judgeFirst(g0, v1, 0).ok && !G.judgeFirst(g0, null, 0).ok && !G.judgeFirst(g0, solve(look({ ...g0.pose, t: g0.pose.t.map((t, i) => t + (i ? 0 : 150)) })), 0).ok && !G.judgeFirst(g0, v2, 0).ok && !G.judgeFirst(g0, v1, 9).ok, 'judgeFirst');
  const zoomed = k => ({ ...g0.pose, t: [g0.pose.t[0] * k + 90 * (k - 1), g0.pose.t[1] * k + 125 * (k - 1), g0.pose.t[2] * k] }); // nearer, sheet still in the middle of its frame
  assert(!G.judgeFirst(g0, solve(look(zoomed(1 / 1.24))), 0).ok && G.judgeFirst(g0, solve(look(zoomed(1.1))), 0).ok, 'first photo must hold the whole animal');
  const second = (d, ids, animal = g0.animal, P = G.swing(g0.pose, d)) => G.judgeSecond(v2.pose, 1, v1, 'big', solve(look(P, ids)), animal).ok, aside = G.swing(g0.pose, 28); aside.t[0] -= 250;
  assert(!second(5) && second(28) && !second(70) && !second(-28) && !second(28, [0]) && second(28, [0, 1, 3]) && !second(28, [0, 0, 0, 1]) && !second(0, undefined, g0.animal, aside) && second(0, undefined, null, aside), 'judgeSecond');
  // results that must not be used carry a reason and no number
  const spots = { a: see(v1, X), b: see(v1, Y), a2: see(v2, X), b2: see(v2, Y), offset: 0 }, lone = (m, V) => { const { a2, b2, stereo, lost, ...one } = { ...spots, ...m }; M.value(one, V); return one; }, off = { ...spots, b2: { ...spots.b2, y: spots.b2.y + 200 } }, near = solve(look(G.swing(g0.pose, 4))), same = { ...spots, a2: see(near, X), b2: see(near, Y) };
  M.value(spots, [v1, v2]); M.value(off, [v1, v2]); M.value(same, [v1, near]);
  assert(spots.stereo && !spots.bad && Math.abs(spots.mm - L3) < 0.05 && off.bad === 'gap' && off.mm === null && off.margin === null && same.bad === 'angle' && same.mm === null, 'value');
  const moved = (...list) => { const p = photo(g0.pose); list.forEach((x, i) => p.markers[i].corners.forEach(q => { q.x += x; })); return solve(p); }, bent = moved(15, -15), one = moved(0, 15), blind = p => ({ ...photo(p), f35: null }), half = { ...spots };
  assert(lone({}, [v1]).mm > 400 && lone({ a: { ...spots.a, auto: true } }, [v1]).bad === 'ends' && lone({}, [bent]).bad === 'sheet' && lone({}, [bent]).mm === null && one.pts.odd === 1 && Math.abs(lone({}, [one]).mm - lone({}, [v1]).mm) < 0.01, 'value: ends, sheet, one marker left out'); M.value(half, [v1, bent]); assert(half.bad === 'sheet', 'bent second sheet');
  assert(lone({}, [solve(blind(g0.pose))]).mm > 400 && lone({ offset: 50 }, [solve(blind(g0.pose))]).bad === 'lens' && lone({ offset: 50 }, [solve({ ...blind(g0.pose), known: 1 })]).mm > 300 && lone({ offset: 50 }, [solve({ ...photo(g0.pose), whole: false })]).bad === 'lens' && lone({}, [solve({ ...photo(g0.pose), whole: false })]).mm > 400, 'value: unknown lens');
  assert([{}, { w: 3024, h: 4032 }, { w: 4099, h: 3074 }, { w: 4032, h: 2268 }, { w: 4099, h: 3074, whole: true }].map(p => M.isWhole({ w: 1080, h: 1920, ...p })).join() === 'false,true,false,false,true', 'isWhole');
  { const m = { ...spots }; M.value(m, [v1, null]); assert(m.bad === 'second' && m.mm === null && !m.stereo, 'a pair never turns into one photo in silence'); }
  assert(lone({ offset: 900 }, [v1]).mm > 0 && lone({ offset: 900 }, [solve({ ...photo(g0.pose), f: 720 })]).bad === 'offset', 'value: offset beyond the camera');
  assert(Math.abs(M.lensDistance(solve(photo(g0.pose, [2]))) - M.lensDistance(v1)) < 0.01 && Math.abs(M.lensDistance(v1) - Math.hypot(g0.pose.t[0] + 90, g0.pose.t[1] + 125, 1500)) < 0.01, 'distance is to the middle of the printed sheet');
  // the reference has to be strong enough for the line: always so inside the app's own frames, with one photo or two, one marker hidden or none; never with one small marker beside a body
  for (const [w, h, f, three] of [[2160, 3840, 2952, true], [1080, 1920, 1476, false]]) for (const view in G.LAYOUT) for (const size of ['s', 'm', 'l']) for (const count of three ? [4, 3] : [4]) {
    const g = G.guideFor(view, size), c = { f, cx: w / 2, cy: h / 2 }, [x, y, W, H] = g.animal, ids = Object.keys(M.MARKERS).filter(i => M.MARKERS[i].board === g.board).slice(0, count), at = P => solveIn({ w, h, f, f35: 29, source: 'live', markers: ids.map(id => ({ id: +id, corners: M.planeCorners(M.MARKERS[id]).map(p => M.project(P, c, [p.x, p.y, 0])) })) }, g.board), V = [at(g.pose), at(G.swing(g.pose, 28))], mark = (i, X) => ({ ...M.project(V[i].pose, c, X), s: 1 });
    for (const [A, B] of [[[x, y + H / 2, 0], [x + W, y + H / 2, 0]], [[x + W / 2, y, 0], [x + W / 2, y + H, 0]]]) { const one = { a: mark(0, A), b: mark(0, B), offset: 0 }, two = { ...one, a2: mark(1, A), b2: mark(1, B) }; M.value(one, [V[0]]); M.value(two, V); assert(one.mm > 0 && two.mm > 0, `frame ${view} ${size} ${w} px ${count} markers: ${one.bad} ${two.bad}`); }
  }
  // the lines the app itself offers, at the places of the drawn animal, the ends at different depths: one photo always gives a number, two photos do with a sharp picture and hardly ever fail with a small one
  for (const [w, h, f, most] of [[2160, 3840, 2952, 0], [1080, 1920, 1476, 0.15]]) for (const [view, lines] of Object.entries({ left: [[.3, .02, .3, .98, 40], [.27, .4, .92, .38, 60], [.36, .26, .36, .6, 40]], right: [[.7, .02, .7, .98, 40], [.73, .4, .08, .38, 60], [.64, .26, .64, .6, 40]], front: [[.16, .5, .84, .5, 15], [.36, .46, .64, .46, 6], [.31, .46, .41, .46, 4]], back: [[.16, .45, .84, .45, 20], [.2, .3, .8, .3, 20], [.5, .45, .84, .45, 20]], top: [[.26, .15, .74, .15, 20], [.26, .33, .74, .33, 20], [.24, .6, .76, .6, 20], [.5, .24, .5, .85, 20]] })) for (const size of ['s', 'm', 'l']) for (const [i, [p, q, r, s, deep]] of lines.entries()) {
    const g = G.guideFor(view, size), c = { f, cx: w / 2, cy: h / 2 }, [x, y, W, H] = g.animal, ids = Object.keys(M.MARKERS).filter(i => M.MARKERS[i].board === g.board), at = P => solveIn({ w, h, f, f35: 29, source: 'live', markers: ids.map(id => ({ id: +id, corners: M.planeCorners(M.MARKERS[id]).map(p => M.project(P, c, [p.x, p.y, 0])) })) }, g.board); let no = 0, n = 0;
    for (const small of [.75, 1]) for (const turn of [20, 28, 38]) for (const [za, zb] of [[0, 0], [deep, -deep], [-deep, deep], [-deep, -deep]]) {
      const V = [at(g.pose), at(G.swing(g.pose, (M.project(g.pose, c, [90, 125, 0]).x < c.cx ? -1 : 1) * turn))], S = v => .5 + (v - .5) * small, mark = (i, X) => ({ ...M.project(V[i].pose, c, X), s: 1 }), A = [x + S(p) * W, y + S(q) * H, za], B = [x + S(r) * W, y + S(s) * H, zb], one = { a: mark(0, A), b: mark(0, B), offset: 0 }, two = { ...one, a2: mark(1, A), b2: mark(1, B) }; M.value(one, [V[0]]); M.value(two, V); assert(one.mm > 0, `${view} ${size} ${w} line ${i}: ${one.bad}`); n++; if (two.bad) { assert.equal(two.bad, 'weak'); no++; }
    }
    assert(no / n <= most, `${view} ${size} ${w} px line ${i}: two photos refuse ${no} of ${n}`);
  }
  // the 20 mm marker is no ruler for 500 mm, wherever it lies along the line
  for (const y of [-40, -10, 10, 30, 50]) for (const x of [-600, -490, -240, 0]) { const P = { ...g0.pose, t: [0, 0, 850] }, c = { f: 5592, cx: 2016, cy: 1512 }, v = solveIn({ w: 4032, h: 3024, f: 5592, f35: 48, source: 'file', markers: [{ id: 8, corners: M.planeCorners(M.MARKERS[8]).map(p => M.project(P, c, [p.x, p.y, 0])) }] }, M.MARKERS[8].board), m = { a: { ...M.project(P, c, [x, y, 0]), s: 1 }, b: { ...M.project(P, c, [x + 500, y, 0]), s: 1 }, offset: 0 }; M.value(m, [v]); assert.equal(m.bad, 'weak', `20 mm marker, line from ${x} at ${y}: ${m.mm}`); }
  // a lone marker is good for ten times its edge, the limit itself included
  for (const [id, size] of [[13, 50], [14, 100]]) for (const extra of [-1, 0, 1]) for (let y = 0; y <= 100; y += 10) { const at = MARKERS[id], P = { ...g0.pose, t: [-size / 2, -size / 2, 1500] }, c = { f: 5592, cx: 2016, cy: 1512 }, v = solveIn({ w: 4032, h: 3024, f: 5592, f35: 48, source: 'file', markers: [{ id, corners: M.planeCorners(at).map(p => M.project(P, c, [p.x, p.y, 0])) }] }, at.board), L = size * (10 + extra * 0.02), A = [size / 2 - L / 2, y, 0], B = [size / 2 + L / 2, y, 0], m = { a: { ...M.project(P, c, A), s: 1 }, b: { ...M.project(P, c, B), s: 1 }, offset: 0 }, r = M.measure(v.pts, v.cam, m.a, m.b); M.value(m, [v]); assert.equal(!!m.bad, extra > 0 || r.bySheet > 0.05 * L, `${size} mm marker, ${L} mm: ${m.bad}`); }
  { const P = { ...g0.pose, t: [0, 0, 1000] }, lone = (id, A, B) => { const v = solveIn(photo(P, [id]), M.MARKERS[id].board), m = { a: see(v, A), b: see(v, B), offset: 0 }; M.value(m, [v]); return m; }; assert(lone(8, [-200, 10, 0], [300, 10, 0]).bad === 'weak' && lone(8, [-200, 10, 0], [300, 10, 0]).mm === null && lone(14, [150, 50, 0], [650, 50, 0]).bad === 'weak' && lone(14, [-20, 50, 0], [120, 50, 0]).mm > 0 && lone(8, [0, 10, 0], [20, 10, 0]).mm > 0, 'one marker: ' + JSON.stringify([lone(14, [-20, 50, 0], [120, 50, 0]), lone(8, [0, 10, 0], [20, 10, 0])])); }
  // lens from a taped distance: found again when wrong by half, refused when no lens could do it
  const shot = photo(v2.pose), taped = M.lensDistance(M.solveView(shot, 'big', 1));
  assert(Math.abs(M.focalAt({ ...shot, f: 2900 }, 'big', 1, taped) - 1476) < 5 && M.focalAt(shot, 'big', 1, taped / 20) === null && M.focalAt(shot, 'big', 1, taped * 1000) === null && M.focalAt({ ...shot, markers: [] }, 'big', 1, taped) === null, 'focalAt');
  cover(G, g0, cam2); trust();
  // print scale
  const sq = [{ id: 14, corners: [[0, 0], [100, 0], [100, 100], [0, 100]].map(([x, y]) => ({ x, y })) }];
  assert(Math.abs(M.measure(M.boardPoints(sq, 'm14', 0.97), cam, { x: 0, y: 0 }, { x: 200, y: 0 }).mm - 194) < 1e-6, 'print scale');
  // EXIF, both byte orders, plus rubbish input
  for (const le of [true, false]) {
    const b = new ArrayBuffer(80), d = new DataView(b), u16 = (o, v) => d.setUint16(o, v, le), u32 = (o, v) => d.setUint32(o, v, le);
    d.setUint16(0, 0xFFD8); d.setUint16(2, 0xFFE1); d.setUint16(4, 74); d.setUint32(6, 0x45786966); d.setUint16(12, le ? 0x4949 : 0x4D4D); u16(14, 42); u32(16, 8);
    u16(20, 1); u16(22, 0x8769); u16(24, 4); u32(26, 1); u32(30, 26); u16(38, 1); u16(40, 0xA405); u16(42, 3); u32(44, 1); u16(48, 26);
    assert.equal(M.exifFocal35(b), 26);
  }
  assert.equal(M.exifFocal35(new ArrayBuffer(3)), null);
  console.log('all checks passed');
  process.exit(0);
}
// Counts how often the true length lies inside the stated margin: random spots, finger, corner and lens errors as large as the app assumes.
function cover(G, g0, cam) {
  let s = 1; const rnd = () => (s = s * 16807 % 2147483647) / 2147483647, gauss = () => Math.sqrt(-2 * Math.log(rnd())) * Math.cos(2 * Math.PI * rnd()), N = 300, mm = [0, 1, 2, 3].flatMap(i => M.planeCorners(M.MARKERS[i]));
  for (const lens of [0.01, 0.06]) for (const finger of [1, 4]) {
    const n = { flat: 0, offset: 0, two: 0, refused: 0 };
    for (let i = 0; i < N; i++) {
      const guess = { ...cam, f: cam.f * (1 + lens * gauss()) }, near = (p, q) => ({ x: p.x + q * gauss(), y: p.y + q * gauss(), s: finger }), P = G.swing(g0.pose, 3 * gauss()), Q = G.swing(g0.pose, 20 + 20 * rnd()), see = (P, X) => near(M.project(P, cam, X), finger);
      const [v, w] = [P, Q].map(P => ({ pts: { mm, img: mm.map(p => near(M.project(P, cam, [p.x, p.y, 0]), 0.3)) }, cam: guess, focalSigma: lens })), far = d => [-600 + d + 150 * rnd(), 200 * rnd(), 160 * rnd() - 80], A = far(0), B = far(450), z = 300 * rnd() - 100;
      const r = M.measure3d(v, w, { a: see(P, A), b: see(P, B), a2: see(Q, A), b2: see(Q, B) }), flat = (z, C = [-500, 100, -z], D = [-100, 60, -z]) => { const r = M.measure(v.pts, guess, see(P, C), see(P, D), z, lens); return Math.abs(r.mm - Math.hypot(400, 40)) <= r.margin; };
      n.flat += flat(0); n.offset += flat(z); n.two += Math.abs(r.mm - Math.hypot(...A.map((q, i) => q - B[i]))) <= r.margin; n.refused += !!r.bad;
    }
    console.log(`lens ${lens * 100}% finger ${finger} px: true length inside the margin, sheet plane ${(n.flat / N * 100).toFixed(0)}% offset ${(n.offset / N * 100).toFixed(0)}% two photos ${(n.two / N * 100).toFixed(0)}% | good pairs refused ${(n.refused / N * 100).toFixed(1)}%`);
    assert(Math.min(n.flat, n.offset, n.two) >= 0.91 * N && n.refused < 0.04 * N, 'margins do not hold');
  }
}
// What must never get a number, what may, and what to leave out of it. Scenes from geometry-reference.cjs, 0.3 px noise at every corner, 1 px at the spots.
function trust() {
  const { generateReference, dice } = require('./geometry-reference.cjs'), d = dice(11), scene = (only, ids = 4) => { for (;;) { const { shot, truth, board } = generateReference(d, 'plane', only); if (ids > 1 && board === 'm14') continue; shot.whole = true; shot.measures[0].offsetErr = 0; const near = (p, s) => { p.x += d.bell(s); p.y += d.bell(s); }, m = shot.measures[0]; shot.markers.forEach(k => k.corners.forEach(p => near(p, 0.3))); near(m.a, 1); near(m.b, 1); return { shot, truth, m }; } };
  const push = (p, r, t = d.from(0, 2 * Math.PI)) => { p.x += r * Math.cos(t); p.y += r * Math.sin(t); }, misread = m => push(d.pick(m.corners), d.from(3, 10));
  const n = { found: 0, held: 0, given: 0, alarm: 0, few: 0, two: 0, half: 0 }, N = 1000; for (let i = 0; i < N; i++) {
    const good = scene().shot; n.alarm += M.solveView(good, good.board, good.printScale).pts.odd != null;
    const { shot, truth, m } = scene(), bad = d.pick(shot.markers); misread(bad); const [v] = M.remeasure(shot); n.found += v.pts.odd === bad.id && !v.bent; if (m.mm !== null) { n.given++; n.held += Math.abs(m.mm - truth.mm) <= m.margin; }
    const three = scene(), two = scene(); three.shot.markers.splice(Math.floor(d.next() * 4), 1); misread(d.pick(three.shot.markers)); M.remeasure(three.shot); n.few += three.m.mm !== null; // two are too few to go by
    const [p, q] = [0, 2].map(j => two.shot.markers[j]); [p, q].forEach((k, j) => (i % 2 ? misread(k) : k.corners.forEach(c => push(c, 25, j * Math.PI)))); const [w] = M.remeasure(two.shot); n.half += w.pts.odd != null && !w.bent; n.two += two.m.mm !== null && Math.abs(two.m.mm - two.truth.mm) > two.m.margin; // two small slips look like a soft photo: the margin has to hold them
  }
  console.log(`one marker misread by 3-10 px: found in ${n.found} of ${N}, number given in ${n.given}, inside the margin ${(100 * n.held / n.given).toFixed(1)}% | good sheets that lost a marker ${n.alarm} | number given all the same with one of three misread ${n.few}, outside the margin with two misread or moved ${n.two}, only one of the two noticed ${n.half}`);
  assert(n.found >= 0.99 * N && n.held >= 0.93 * n.given && n.given > 0.8 * N && n.alarm <= 0.01 * N && n.few <= 0.01 * N && n.two <= 0.01 * N && n.half <= 0.02 * N, 'misread marker');
  // corners no camera could have seen, and spots beyond the horizon of the sheet
  const line = (c, k = 0) => c.forEach((p, i) => { p.x = c[0].x + i * 40 + k; p.y = c[0].y + i * 25; }), wreck = { 'all on one line': s => s.markers.forEach((m, j) => line(m.corners, j * 9)), 'all in one spot': s => s.markers.forEach(m => m.corners.forEach(p => Object.assign(p, { x: 500, y: 500 }))), 'crossed over': s => s.markers.forEach(({ corners: c }) => { [c[0], c[1]] = [c[1], c[0]]; }), mirrored: s => s.markers.forEach(m => m.corners.forEach(p => { p.x = s.w - p.x; })), 'not numbers': s => { s.markers[0].corners[2].x = NaN; }, 'two corners the same': s => s.markers.forEach(m => { m.corners[1] = { ...m.corners[0] }; }), 'one corner inside the other three': s => s.markers.forEach(({ corners: c }) => { c[2] = { x: (c[0].x * 2 + c[1].x + c[3].x) / 4, y: (c[0].y * 2 + c[1].y + c[3].y) / 4 }; }) }, names = Object.keys(wreck);
  for (let i = 0; i < 10000; i++) { const name = names[i % names.length], { shot, m } = scene(i % 2 ? 'm14' : 'big', 1); shot.whole = i % 4 > 1; wreck[name](shot); const [v] = M.remeasure(shot); assert(m.mm === null && m.margin === null && (name !== 'mirrored' || !v), `${name}: ${m.mm}`); }
  for (let i = 0; i < 500; i++) { const { shot, m } = scene('big'), [v] = M.remeasure(shot), inv = M.invert(v.H), side = p => inv[6] * p.x + inv[7] * p.y + inv[8], here = side(shot.markers[0].corners[0]), k = -(inv[8] + here * d.from(0.05, 2)) / (inv[6] ** 2 + inv[7] ** 2); m.a = { x: k * inv[6], y: k * inv[7], s: 1 }; M.remeasure(shot); assert(m.mm === null && m.bad === 'weak', `beyond the horizon: ${m.mm}`); }
  // a cropped picture says something wrong about its lens and its middle: they must not touch a line on the sheet's plane, noted as cropped or known by its size; nor in a whole one whose lens the corners deny
  for (let i = 0; i < 300; i++) { const { shot, truth } = generateReference(d, 'plane'), all = [shot, ...shot.markers.flatMap(m => m.corners), shot.measures[0].a, shot.measures[0].b].slice(1), by = 0.12 * shot.w; if (shot.board === 'm14') continue; all.forEach(p => { p.x -= by; }); shot.w -= by; shot.f *= 0.9; if (i % 2) shot.whole = false; else delete shot.whole; M.remeasure(shot); const r = M.measure(...['pts', 'cam'].map(k => M.solveView(shot, shot.board, shot.printScale)[k]), shot.measures[0].a, shot.measures[0].b); assert(Math.abs(r.mm - truth.mm) < 1e-3, `cropped: ${r.mm} for ${truth.mm}`); }
  // a lens guessed wrong by as much as phones differ, and a cropped picture with a typed distance: the margin has to hold the truth
  const holds = (mode, spoil) => { let n = 0, held = 0, no = 0; while (n < 300) { const { shot, truth, board } = generateReference(d, mode), m = shot.measures[0]; if (board === 'm14' || [truth.a, truth.b].some(p => Math.hypot(...p) > 3 * { big: 308, face: 99 }[board])) continue; n++; m.offsetErr = 0; [shot, shot.second].forEach((p, i) => { if (!p) return; const ends = i ? [m.a2, m.b2] : [m.a, m.b], near = (c, s) => { c.x += d.bell(s); c.y += d.bell(s); }; p.markers.forEach(k => k.corners.forEach(c => near(c, 0.3))); ends.forEach(c => near(c, 1)); spoil(p, [...p.markers.flatMap(k => k.corners), ...ends], (f => M.focalAt({ ...p, f }, board, shot.printScale, truth.tape[i] + d.bell(5)))); }); M.remeasure(shot); m.mm === null ? no++ : held += Math.abs(m.mm - truth.mm) <= m.margin; } return [100 * held / (n - no), 100 * no / n]; };
  for (const mode of ['offset', 'pair']) for (const [name, spoil] of [...[24, 26, 34].map(f35 => [`live, really ${f35} mm, taken for 29`, p => { p.f *= 29 / f35; p.source = 'live'; p.f35 = null; delete p.whole; }]), ['cropped by a quarter, distance typed', (p, spots, lens) => { const by = 0.25 * p.w; p.w -= by; spots.forEach(c => { c.x -= by; }); p.whole = false; p.f = lens(p.f * 0.8); p.known = 1; }]]) { const [held, no] = holds(mode, spoil); console.log(`${mode.padEnd(6)} ${name.padEnd(40)} inside the margin ${held.toFixed(0)}%, refused ${no.toFixed(0)}%`); assert(held >= 93 && no < 15, name); }
  // cut to a quarter less, yet saved at a full picture's size with the old lens data: the markers of a tilted sheet deny that lens, and lines off the sheet get no number. An untouched picture is never refused.
  for (const keep of [1, 0.75]) { const c = { f: 3029 / keep, cx: 1512, cy: 2016 }; let no = 0; for (let i = 0; i < 200; i++) { const rx = 0.35, ry = d.bell(0.3), P = { axes: [[Math.cos(ry), 0, -Math.sin(ry)], [Math.sin(rx) * Math.sin(ry), Math.cos(rx), Math.sin(rx) * Math.cos(ry)], [Math.cos(rx) * Math.sin(ry), -Math.sin(rx), Math.cos(rx) * Math.cos(ry)]], t: [-90, -120, 1500 / keep] }, near = (X, s) => { const p = M.project(P, c, X); return { x: p.x + d.bell(s), y: p.y + d.bell(s), s: 1 }; };
    const shot = { w: 3024, h: 4032, f: 3029, f35: 26, whole: true, source: 'file', board: 'big', printScale: 1, markers: [0, 1, 2, 3].map(id => ({ id, corners: M.planeCorners(M.MARKERS[id]).map(p => near([p.x, p.y, 0], 0.5)) })), measures: [{ a: near([-100, 100, -200], 1), b: near([300, 100, -200], 1), offset: 200, offsetErr: 0 }] }; M.remeasure(shot); no += shot.measures[0].bad === 'lens'; } console.log(`lens data ${keep === 1 ? 'true' : 'of the uncut picture'}: refused ${no} of 200`); assert(keep === 1 ? !no : no > 140, 'denied lens'); }
  // a distance typed for a photo with one marker: how sure the lens is goes along, in that photo and, only when it is good, in the next one
  for (const [id, D] of [[8, 600], [10, 600], [14, 1000], [14, 2000]]) { const S = M.MARKERS[id].size, c = { f: 1476, cx: 540, cy: 960 }, n = { given: 0, held: 0, given2: 0, held2: 0, kept: 0 }, N = 150; for (let i = 0; i < N; i++) {
    const scene = (D, ids, board) => { const rx = d.bell(0.12), ry = d.bell(0.12), P = { axes: [[Math.cos(ry), 0, -Math.sin(ry)], [Math.sin(rx) * Math.sin(ry), Math.cos(rx), Math.sin(rx) * Math.cos(ry)], [-Math.sin(ry) * -1 * Math.cos(rx), -Math.sin(rx), Math.cos(rx) * Math.cos(ry)]], t: [d.bell(0.05) * D, d.bell(0.05) * D, D] }, near = (X, s) => { const p = M.project(P, c, X); return { x: p.x + d.bell(s), y: p.y + d.bell(s), s: 1 }; }; return { P, near, shot: { w: 1080, h: 1920, f: 1476 * 1.05, f35: null, source: 'live', board, printScale: 1, markers: ids.map(k => ({ id: k, corners: M.planeCorners(M.MARKERS[k]).map(p => near([p.x, p.y, 0], 0.3)) })), measures: [] } }; };
    const A = scene(D, [id], 'm' + id), B = scene(1500, [0, 1, 2, 3], 'big'), eye = [0, 1, 2].map(k => A.P.t[k] + A.P.axes[0][k] * S / 2 + A.P.axes[1][k] * S / 2), mm = Math.hypot(...eye), f = M.focalAt(A.shot, 'm' + id, 1, mm); if (!f) continue; const err = M.focalErr(A.shot, 'm' + id, 1, mm); if (err <= M.LENS_GUESS) Object.assign(A.shot, { f, known: 1 }); // as applyTaped() and carryLens() do
    if (err <= M.LENS_SURE) { n.kept++; Object.assign(B.shot, { f, known: 2 }); }
    A.shot.measures.push({ a: A.near([-S, S / 2, -0.25 * D], 1), b: A.near([2 * S, S / 2, -0.25 * D], 1), offset: 0.25 * D, offsetErr: 0 }); B.shot.measures.push({ a: B.near([-300, 100, -150], 1), b: B.near([100, 100, -150], 1), offset: 150, offsetErr: 0 }); M.remeasure(A.shot); M.remeasure(B.shot); const [a, b] = [A, B].map(s => s.shot.measures[0]); if (a.mm !== null) { n.given++; n.held += Math.abs(a.mm - 3 * S) <= a.margin; } n.given2++; n.held2 += b.mm !== null && Math.abs(b.mm - 400) <= b.margin; }
    console.log(`distance typed to one ${S} mm marker at ${D} mm: inside the margin ${n.held} of ${n.given}, in the next photo ${n.held2} of ${n.given2}, lens kept ${n.kept}`); assert(n.held >= 0.93 * n.given && n.held2 >= 0.93 * n.given2 && (id === 14 && D === 1000 ? n.kept > 0.5 * N : !n.kept), 'typed distance, one marker'); }
  // the spots up to 10 mm nearer or further than said, and a lens nobody knows: how much 10 mm count for depends on that lens too, and a phone has the same wrong lens in every photo
  for (const [name, source, taken, real, offset = 0, always] of [['50 mm before it, always 9 more, really 24 mm', 'live', 29, 24, 50, 9], ['on the sheet, always 9 before it, really 24 mm', 'live', 29, 24, 0, 9], ['in-app, really 24 mm', 'live', 29, 24], ['50 mm before the sheet, really 24 mm', 'live', 29, 24, 50], ['50 mm behind it, really 24 mm', 'live', 29, 24, -50], ['50 mm before it, really 34 mm', 'live', 29, 34, 50], ['no lens data, 1x', 'file', 26, 26], ['no lens data, 0.5x', 'file', 26, 13], ['no lens data, always 9 before the sheet, 0.5x', 'file', 26, 13, 0, 9]]) { let held = 0; const N = 250, D = (always ? 1500 : 700) * real / 26; for (let i = 0; i < N; i++) {
    const F = M.focalFrom35(real, 3024, 4032), rx = d.bell(0.06), ry = d.bell(0.06), P = { axes: [[Math.cos(ry), 0, -Math.sin(ry)], [Math.sin(rx) * Math.sin(ry), Math.cos(rx), Math.sin(rx) * Math.cos(ry)], [Math.cos(rx) * Math.sin(ry), -Math.sin(rx), Math.cos(rx) * Math.cos(ry)]], t: [-90, -120, d.from(0.6 * D, 1.4 * D)] }, z = (always ? -always : d.from(-10, 10)) - offset, near = (X, s) => { const p = M.project(P, { f: F, cx: 1512, cy: 2016 }, X); return { x: p.x + d.bell(s), y: p.y + d.bell(s), s: 1 }; };
    const shot = { w: 3024, h: 4032, f: M.focalFrom35(taken, 3024, 4032), f35: null, source, board: 'big', printScale: 1, markers: [0, 1, 2, 3].map(id => ({ id, corners: M.planeCorners(M.MARKERS[id]).map(p => near([p.x, p.y, 0], 0.3)) })), measures: [{ a: near([-60, 100, z], 1), b: near([190, 150, z], 1), offset }] }; M.remeasure(shot); const [m] = shot.measures; held += m.mm !== null && Math.abs(m.mm - Math.hypot(250, 50)) <= m.margin; }
    console.log(`lens not known, ${name}: inside the margin ${held} of ${N}`); assert(held >= 0.95 * N, 'unknown lens'); }
  // the least favourable places a wide search found, everything but chance fixed: a line far from the markers, and two photos by one phone whose lens is wrong in both
  for (const [name, ids, board, D, z, cx, cy, ang, tilt, turn, offset] of [['far below two markers', [0, 1], 'big', 1500, -109, 90, 330, 0, 0, 0, 100], ['far from the face sheet', [4, 5, 6, 7], 'face', 1000, -109, 90, 330, 0, 0, 0, 100], ['two photos, face sheet', [4, 5, 6, 7], 'face', 1500, 117, 88, 81, 2.7, 0.1, 0.8]]) { const d = dice(8), N = 400, L = turn ? 300 : 280, W = 2160, H = 3840, c = { f: M.focalFrom35(24, W, H), cx: W / 2, cy: H / 2 }; let held = 0, given = 0;
    const from = y => { const C = Math.cos(y), S = Math.sin(y), c = Math.cos(tilt), s = Math.sin(tilt), R = [[C, 0, S], [s * S, c, -s * C], [-c * S, s, c * C]], axes = [0, 1].map(k => R.map(r => r[k])); return { axes, normal: R.map(r => r[2]), t: R.map((r, k) => -90 * r[0] - 125 * r[1] + (k === 2 ? D : 0)) }; };
    const eyes = [from(0), ...(turn ? [from(turn)] : [])], see = (P, X, s) => { const p = P.t.map((v, k) => v + P.axes[0][k] * X[0] + P.axes[1][k] * X[1] + P.normal[k] * X[2]); return { x: c.cx + c.f * p[0] / p[2] + d.bell(s), y: c.cy + c.f * p[1] / p[2] + d.bell(s), s: 1 }; }, [A, B] = [-1, 1].map(e => [cx + e * Math.cos(ang) * L / 2, cy + e * Math.sin(ang) * L / 2, z]);
    for (let i = 0; i < N; i++) { const photo = P => ({ w: W, h: H, f: M.focalFrom35(29, W, H), f35: null, source: 'live', markers: ids.map(id => ({ id, corners: M.planeCorners(M.MARKERS[id]).map(p => see(P, [p.x, p.y, 0], 0.3)) })) }), shot = { ...photo(eyes[0]), board, printScale: 1, measures: [{ a: see(eyes[0], A, 1), b: see(eyes[0], B, 1), offset: offset || 0 }] }, m = shot.measures[0]; if (turn) { shot.second = photo(eyes[1]); m.a2 = see(eyes[1], A, 1); m.b2 = see(eyes[1], B, 1); } M.remeasure(shot); if (m.mm !== null) { given++; held += Math.abs(m.mm - L) <= m.margin; } }
    console.log(`least favourable, ${name}: inside the margin ${held} of ${given}`); assert(given > 0.9 * N && held >= 0.94 * given, 'least favourable'); }
  // the same photo, but the line is measured from the big sheet beside the marker the distance was typed for: there the doubt about that lens counts
  { let given = 0, held = 0, wider = 0; for (let i = 0; i < 200; i++) { const c = { f: 3029, cx: 1512, cy: 2016 }, rx = d.bell(0.12), ry = d.bell(0.12), P = { axes: [[Math.cos(ry), 0, -Math.sin(ry)], [Math.sin(rx) * Math.sin(ry), Math.cos(rx), Math.sin(rx) * Math.cos(ry)], [Math.cos(rx) * Math.sin(ry), -Math.sin(rx), Math.cos(rx) * Math.cos(ry)]], t: [-120, -120, 600] }, near = (X, s) => { const p = M.project(P, c, X); return { x: p.x + d.bell(s), y: p.y + d.bell(s), s: 1 }; }, S = M.MARKERS[10].size, mm = Math.hypot(...[0, 1, 2].map(k => P.t[k] + P.axes[0][k] * (200 + S / 2) + P.axes[1][k] * S / 2));
    const shot = { w: 3024, h: 4032, f: 3029, f35: 26, whole: true, source: 'file', board: 'big', printScale: 1, markers: [0, 1, 2, 3, 10].map(id => ({ id, corners: M.planeCorners(M.MARKERS[id]).map(p => near([p.x + (id === 10 ? 200 : 0), p.y, 0], 0.8)) })), measures: [{ a: near([-100, 100, -120], 1), b: near([300, 100, -120], 1), offset: 120, offsetErr: 0 }] }, f = M.focalAt(shot, 'm10', 1, mm), err = f && M.focalErr(shot, 'm10', 1, mm); if (!f || err > M.LENS_GUESS) continue; Object.assign(shot, { f, known: 1, focalErr: err, taped: { board: 'm10', mm } }); M.remeasure(shot); const m = shot.measures[0]; if (m.mm === null) continue; const same = structuredClone(shot); same.taped.board = 'big'; M.remeasure(same); wider += err > 0.05 && m.margin > 1.3 * same.measures[0].margin; given++; held += Math.abs(m.mm - 400) <= m.margin; }
    console.log(`distance typed to one 30 mm marker, line on the big sheet: inside the margin ${held} of ${given}, wider for it ${wider}`); assert(given > 100 && held >= 0.95 * given && wider > 0.1 * given, 'typed for another sheet'); }
  assert.deepEqual(['98.5', '98,5', '1,800', '1,800.5', '๒๐', '.5', ' 20. ', 0].map(M.amount), [98.5, 98.5, 1800, 1800.5, 20, 0.5, 20, 0]); assert(['2x', '', '-20', '1 800', '12,34,56', 'abc', '1.2.3'].every(t => Number.isNaN(M.amount(t))));
  // Astra's case: 20 mm in front of the face sheet, then the big sheet 20 mm nearer the camera becomes the reference. The old offset would give 390 +-1 for 400.
  { const c = { f: 3029, cx: 1512, cy: 2016 }, at = (x, y, z) => ({ x: c.f * x / z + c.cx, y: c.f * y / z + c.cy, s: 1 }), shot = { w: 3024, h: 4032, f: 3029, f35: 26, whole: true, source: 'file', board: 'big', printScale: 1, markers: [0, 1, 2, 3, 4, 5, 6, 7].map(id => ({ id, corners: M.planeCorners(M.MARKERS[id]).map(p => at(p.x + (id < 4 ? -250 : 100), p.y - 100, id < 4 ? 800 : 820)) })), measures: [{ a: at(-200, 50, 800), b: at(200, 50, 800), offset: 20, offsetErr: 1, sheet: 'face' }] }, m = shot.measures[0]; M.remeasure(shot); assert(m.mm === null && m.bad === 'moved', JSON.stringify(m)); shot.board = 'face'; M.remeasure(shot); assert(Math.abs(m.mm - 400) < 0.01 && !m.bad, JSON.stringify(m)); shot.board = 'big'; delete m.sheet; m.offset = 0; M.remeasure(shot); assert(Math.abs(m.mm - 400) < 0.01 && !m.bad, JSON.stringify(m));
    // the big sheet printed at 98%, the other at 100%, side by side: each is read with its own scale, also when they check each other
    shot.markers = [0, 1, 2, 3, 4, 5, 6, 7].map(id => ({ id, corners: M.planeCorners(M.MARKERS[id]).map(p => id < 4 ? at(p.x * 0.98 - 250, p.y * 0.98 - 100, 800) : at(p.x + 100, p.y - 100, 800)) })); shot.scales = { big: 0.98, face: 1 }; for (const b of ['big', 'face']) { shot.board = b; M.remeasure(shot); assert(Math.abs(m.mm - 400) < 0.01, b + JSON.stringify(m)); assert(M.quality(shot.markers, b, q => M.scaleOf(shot, q)).others.every(o => Math.abs(o.error) < 1e-6)); } assert(M.scaleOf({ board: 'big', printScale: 0.9 }) === 0.9 && M.scaleOf({ board: 'm14', printScale: 0.9, scales: { big: 1 } }) === 0.9); }
  // one marker by itself looks much the same tilted either way: no answer may rest on the wrong one of the two
  for (const id of [8, 14]) for (const [w, h, f, source] of [[3024, 4032, 3029, 'file'], [1080, 1920, 1476, 'live']]) { const S = M.MARKERS[id].size, c = { f, cx: w / 2, cy: h / 2 }; let given = 0, held = 0, most = 0; for (let i = 0; i < 400; i++) { const D = S * d.from(12, 40), rx = d.bell(0.2), ry = d.bell(0.2), P = { axes: [[Math.cos(ry), 0, -Math.sin(ry)], [Math.sin(rx) * Math.sin(ry), Math.cos(rx), Math.sin(rx) * Math.cos(ry)], [0, 0, 1]], t: [d.from(-0.1, 0.1) * D, d.from(-0.1, 0.1) * D, D] }, see = (x, y, s) => { const p = M.project(P, c, [x, y, 0]); return { x: p.x + d.bell(s), y: p.y + d.bell(s), s: 1 }; }, L = S * d.from(0.8, 5), t = d.from(0, 7), x = d.from(-1, 2) * S, y = d.from(-1, 2) * S;
    const shot = { w, h, f: f * (1 + d.bell(source === 'file' ? 0.01 : 0.06)), f35: source === 'file' ? 26 : null, source, board: 'm' + id, printScale: 1, markers: [{ id, corners: M.planeCorners(M.MARKERS[id]).map(p => see(p.x, p.y, 0.3)) }], measures: [{ a: see(x, y, 1), b: see(x + L * Math.cos(t), y + L * Math.sin(t), 1), offset: 0, offsetErr: 0 }] }, m = shot.measures[0]; M.remeasure(shot); if (m.mm === null) continue; const miss = Math.abs(m.mm - L); given++; held += miss <= m.margin; most = Math.max(most, miss / S); }
    console.log(`one ${S} mm marker, ${source}: number in ${(given / 4).toFixed(0)}%, inside the margin ${(100 * held / given).toFixed(0)}%, worst miss ${(100 * most).toFixed(0)}% of its edge`); assert(given > 100 && held >= 0.95 * given && most < 0.25, 'lone marker'); }
  console.log('10000 impossible sheets, 500 spots beyond the horizon: no number; cropped pictures: the lens is left out');
}
// The offline copy is replaced as one set, and only when its name changes: the name has to follow the files.
function release() {
  const fs = require('fs'), path = require('path'), root = path.join(__dirname, '../app'), sw = fs.readFileSync(path.join(root, 'sw.js'), 'utf8'), hash = require('crypto').createHash('sha256');
  for (const f of JSON.parse(sw.match(/FILES = (\[.*?\])/s)[1].replace(/'/g, '"'))) { const b = fs.readFileSync(path.join(root, f === './' ? 'index.html' : f)); hash.update(/\.(js|webmanifest)$|\/$/.test(f) ? b.toString().replace(/\r/g, '') : b); }
  const id = hash.digest('hex').slice(0, 8); assert(sw.match(/CACHE = '(.*?)'/)[1].endsWith(id), `app files changed: the name in app/sw.js must end in ${id}`);
}
const start = () => { try { release(); run(); } catch (e) { console.error(typeof e === 'number' ? 'cv exception ' + e : e); process.exit(1); } };
cv.Mat ? start() : (cv.onRuntimeInitialized = start);
