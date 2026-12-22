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
    assert(Math.abs(flat.mm - L) < 1.5 * flat.margin + 0.1, name + ' stays inside its stated margin');
    assert(Math.abs(ps.distance / (dist * Math.cos(rad(p)) * Math.cos(rad(y))) - 1) < 0.03, name + ' camera distance');
  }
  // blueprint formula agrees for a straight-down camera
  const at = camera(1000, 0, 0, 0, 0, 0), H = at(0), i = M.invert(M.shiftPlane(H, cam, 200)), A = M.apply(i, { x: 1000, y: 1000 }), B = M.apply(i, { x: 2000, y: 1000 });
  assert(Math.abs(B.x - A.x - 1000 * (1000 / f) * (1000 - 200) / 1000) < 1e-6, 's*(H-dh)/H');
  // two boards: the wide one is the reference even when the single marker looks bigger, and a nearer plane is reported
  const px = (id, k, dx) => ({ id, corners: M.planeCorners(M.MARKERS[id]).map(p => ({ x: p.x * k + dx, y: p.y * k })) }), two = [px(14, 1.1, 900), px(0, 1, 0), px(1, 1, 0), px(3, 1, 0)];
  assert.deepEqual(M.boardsIn(two), ['big', 'm14']);
  assert(Math.abs(M.quality(two, 'big', 1).others[0].error - 0.1) < 1e-9 && M.quality(two, 'big', 1).bendPx < 1e-9, 'cross-check');
  // two photos: exact points off the sheet come back at their true distance, for any framing
  Object.assign(global, M); const G = require('../app/guide.js'), g0 = G.guideFor('left', 'm'), cam2 = { f: 1476, cx: 540, cy: 960 };
  const look = P => { const mm = Object.values(M.MARKERS).filter(m => m.board === 'big').flatMap(m => M.planeCorners(m)); return { pts: { mm, img: mm.map(p => M.project(P, cam2, [p.x, p.y, 0])) }, cam: cam2, pose: P, focalSigma: 0.01 }; };
  const solve = v => ({ ...v, pose: M.pose(M.homography(v.pts.mm, v.pts.img), cam2) }), [v1, v2] = [g0.pose, G.swing(g0.pose, 28)].map(P => solve(look(P))), X = [-600, 30, -70], Y = [-100, 60, 40], see = (v, p) => M.project(v.pose, cam2, p);
  const r3 = M.measure3d(v1, v2, { a: see(v1, X), b: see(v1, Y), a2: see(v2, X), b2: see(v2, Y) }), L3 = Math.hypot(500, 30, 110); assert(Math.abs(r3.mm - L3) < 0.05 && r3.gap < 0.05, 'measure3d');
  // the shooting frame fits the picture for every view and size, held upright or sideways, and accepts a camera that is exactly on it
  for (const view in G.LAYOUT) for (const size of ['s', 'm', 'l']) for (const [w, h] of [[1080, 1920], [1920, 1080]]) {
    const g = G.guideFor(view, size), c = { f: 1476, cx: w / 2, cy: h / 2 };
    for (const box of [g.page, g.animal]) for (const p of G.outline(g.pose, c, box)) assert(p.x > 5 && p.x < w - 5 && p.y > 5 && p.y < h - 5, `frame ${view} ${size} ${w}x${h} leaves the picture: ${p.x.toFixed(0)},${p.y.toFixed(0)}`);
  }
  assert(G.judgeFirst(g0, v1, 0).ok && !G.judgeFirst(g0, null, 0).ok && !G.judgeFirst(g0, solve(look({ ...g0.pose, t: g0.pose.t.map((t, i) => t + (i ? 0 : 150)) })), 0).ok && !G.judgeFirst(g0, v2, 0).ok && !G.judgeFirst(g0, v1, 9).ok, 'judgeFirst');
  const second = d => G.judgeSecond(v2.pose, 1, v1, 'big', solve(look(G.swing(g0.pose, d)))).ok; assert(!second(5) && second(28) && !second(70), 'judgeSecond');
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
const start = () => { try { run(); } catch (e) { console.error(typeof e === 'number' ? 'cv exception ' + e : e); process.exit(1); } };
cv.Mat ? start() : (cv.onRuntimeInitialized = start);
