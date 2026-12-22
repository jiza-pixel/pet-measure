// Pure measuring maths. Loaded by index.html (script tag), worker.js (importScripts) and dev/*.cjs (require).
// Units: millimetres on the marker plane (x right, y down), pixels in the photo.

// Every printed marker. Size and position come from the ID, so nobody can type the wrong size.
// Markers sharing a `board` are printed on one rigid sheet and solved together: a longer baseline
// means a far steadier tilt estimate than one small square.
const MARKERS = {};
const add = (board, size, list) => list.forEach(([id, x, y]) => (MARKERS[id] = { board, size, x, y }));
add('big', 50, [[0, 0, 0], [1, 130, 0], [2, 130, 200], [3, 0, 200]]);
add('face', 20, [[4, 0, 0], [5, 50, 0], [6, 50, 50], [7, 0, 50]]);
[[8, 20], [9, 20], [10, 30], [11, 30], [12, 50], [13, 50], [14, 100], [15, 100]]
  .forEach(([id, size]) => add('m' + id, size, [[id, 0, 0]]));
const BOARD_NAMES = { big: 'บอร์ดใหญ่ A4', face: 'บอร์ดเล็ก (ใบหน้า)' };
const boardName = b => BOARD_NAMES[b] || `แผ่นเดี่ยว ${MARKERS[b.slice(1)].size} มม. (ID ${b.slice(1)})`;

const planeCorners = ({ x, y, size: s }) => [{ x, y }, { x: x + s, y }, { x: x + s, y: y + s }, { x, y: y + s }];

function solveLinear(A, b) {
  const n = b.length;
  for (let c = 0; c < n; c++) {
    let p = c;
    for (let r = c + 1; r < n; r++) if (Math.abs(A[r][c]) > Math.abs(A[p][c])) p = r;
    [A[c], A[p]] = [A[p], A[c]]; [b[c], b[p]] = [b[p], b[c]];
    if (Math.abs(A[c][c]) < 1e-12) return null;
    for (let r = c + 1; r < n; r++) {
      const k = A[r][c] / A[c][c];
      for (let j = c; j < n; j++) A[r][j] -= k * A[c][j];
      b[r] -= k * b[c];
    }
  }
  for (let r = n - 1; r >= 0; r--) {
    for (let j = r + 1; j < n; j++) b[r] -= A[r][j] * b[j];
    b[r] /= A[r][r];
  }
  return b;
}

const mul = (A, B) => A.map((_, i) => { const r = i / 3 | 0, c = i % 3; return A[r * 3] * B[c] + A[r * 3 + 1] * B[c + 3] + A[r * 3 + 2] * B[c + 6]; });
const apply = (H, p) => { const w = H[6] * p.x + H[7] * p.y + H[8]; return { x: (H[0] * p.x + H[1] * p.y + H[2]) / w, y: (H[3] * p.x + H[4] * p.y + H[5]) / w }; };
function invert(m) {
  const [a, b, c, d, e, f, g, h, i] = m, A = e * i - f * h, B = f * g - d * i, C = d * h - e * g, D = a * A + b * B + c * C;
  return [A, c * h - b * i, b * f - c * e, B, a * i - c * g, c * d - a * f, C, b * g - a * h, a * e - b * d].map(v => v / D);
}

// Least-squares homography src -> dst (4+ points), with the usual centring/scaling for conditioning.
function homography(src, dst) {
  const norm = pts => {
    const n = pts.length, cx = pts.reduce((s, p) => s + p.x, 0) / n, cy = pts.reduce((s, p) => s + p.y, 0) / n;
    const k = Math.SQRT2 * n / pts.reduce((s, p) => s + Math.hypot(p.x - cx, p.y - cy), 0);
    return [k, 0, -k * cx, 0, k, -k * cy, 0, 0, 1];
  };
  const Ts = norm(src), Td = norm(dst), N = Array.from({ length: 8 }, () => Array(8).fill(0)), v = Array(8).fill(0);
  src.forEach((p, i) => {
    const s = apply(Ts, p), d = apply(Td, dst[i]);
    for (const [row, y] of [[[s.x, s.y, 1, 0, 0, 0, -d.x * s.x, -d.x * s.y], d.x], [[0, 0, 0, s.x, s.y, 1, -d.y * s.x, -d.y * s.y], d.y]])
      for (let a = 0; a < 8; a++) { v[a] += row[a] * y; for (let b = 0; b < 8; b++) N[a][b] += row[a] * row[b]; }
  });
  const h = solveLinear(N, v);
  return h && mul(invert(Td), mul([...h, 1], Ts));
}

const focalFrom35 = (f35, w, h) => f35 / 43.2666 * Math.hypot(w, h); // 35mm-equivalent is defined on the diagonal

// markers: [{id, corners:[4 points]}] -> image points and plane points of one board
function boardPoints(markers, board, printScale = 1) {
  const img = [], mm = [];
  for (const m of markers) if (MARKERS[m.id]?.board === board) {
    img.push(...m.corners);
    mm.push(...planeCorners(MARKERS[m.id]).map(p => ({ x: p.x * printScale, y: p.y * printScale })));
  }
  return { img, mm };
}

const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], unit = v => { const l = Math.hypot(...v); return v.map(q => q / l); };
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];

// Where the camera stood relative to the marker plane. axes = board x, y and normal (away from camera) in camera space,
// t = board origin in camera space, eye = camera in board space, k = scale between H and millimetres.
function pose(H, { f, cx, cy }) {
  const col = i => [(H[i] - cx * H[i + 6]) / f, (H[i + 3] - cy * H[i + 6]) / f, H[i + 6]];
  let a = col(0), b = col(1), t = col(2);
  const k = 2 * (Math.sign(t[2]) || 1) / (Math.hypot(...a) + Math.hypot(...b));
  [a, b, t] = [a, b, t].map(v => v.map(q => q * k));
  const u = unit(a.map((v, i) => v + b[i])), d = a.map((v, i) => v - b[i]), w = unit(d.map((v, i) => v - dot(u, d) * u[i])); // nearest true right angle
  a = u.map((v, i) => (v + w[i]) * Math.SQRT1_2); b = u.map((v, i) => (v - w[i]) * Math.SQRT1_2);
  const normal = cross(a, b), axes = [a, b, normal];
  return { axes, t, k, normal, eye: axes.map(v => -dot(v, t)), distance: dot(normal, t), tilt: Math.acos(Math.min(1, Math.abs(normal[2]))) * 180 / Math.PI };
}

// Homography of the plane parallel to the markers but `offset` mm nearer the camera.
// This is the blueprint's s*(H - dh)/H, generalised to tilted cameras and to all five views.
function shiftPlane(H, cam, offset) {
  if (!offset) return H;
  const { normal: r, k } = pose(H, cam), { f, cx, cy } = cam, o = offset / k, G = H.slice();
  G[2] -= o * (f * r[0] + cx * r[2]); G[5] -= o * (f * r[1] + cy * r[2]); G[8] -= o * r[2];
  return G;
}

const CORNER_SIGMA = 0.3; // pixels, 1 sigma. Endpoints carry their own in `s` (depends on zoom), 1 px if absent

// Length A-B in mm plus a 95% margin propagated from corner and finger placement noise.
// The margin does NOT include a wrong offset or a marker standing at the wrong depth.
function measure(pts, cam, a, b, offset = 0) {
  const len = (img, A, B) => {
    const H = homography(pts.mm, img); if (!H) return NaN;
    const inv = invert(shiftPlane(H, cam, offset)), p = apply(inv, A), q = apply(inv, B);
    return Math.hypot(p.x - q.x, p.y - q.y);
  };
  const mm = len(pts.img, a, b);
  let v = 0;
  const bump = (p, k, e) => ({ ...p, [k]: p[k] + e });
  for (const k of ['x', 'y']) {
    pts.img.forEach((p, i) => { const im = pts.img.slice(); im[i] = bump(p, k, CORNER_SIGMA); v += (len(im, a, b) - mm) ** 2; });
    v += (len(pts.img, bump(a, k, a.s || 1), b) - mm) ** 2 + (len(pts.img, a, bump(b, k, b.s || 1)) - mm) ** 2;
  }
  return { mm, margin: 2 * Math.sqrt(v) };
}

// ---------- two photos: the same spot seen from two places gives its position in 3D, no shared plane needed ----------
// view = { pts, cam } of one photo; board space is millimetres with z pointing away from the camera.
const viewPose = ({ pts, cam }) => { const H = homography(pts.mm, pts.img); return H && pose(H, cam); };
const sight = (P, { f, cx, cy }, p) => { const v = [(p.x - cx) / f, (p.y - cy) / f, 1]; return unit(P.axes.map(a => dot(a, v))); };
const project = (P, { f, cx, cy }, X) => { const [x, y, z] = [0, 1, 2].map(i => P.axes[0][i] * X[0] + P.axes[1][i] * X[1] + P.axes[2][i] * X[2] + P.t[i]); return { x: f * x / z + cx, y: f * y / z + cy }; };

// Degrees between two camera positions, seen from the middle of the marker board.
function apart(v1, v2) {
  const n = v1.pts.mm.length, c = [v1.pts.mm.reduce((s, p) => s + p.x, 0) / n, v1.pts.mm.reduce((s, p) => s + p.y, 0) / n, 0], [a, b] = [v1, v2].map(v => unit(v.pose.eye.map((q, i) => q - c[i])));
  return Math.acos(Math.min(1, dot(a, b))) * 180 / Math.PI;
}
function solveView(photo, board, printScale) { // null when the board is not in the photo
  const pts = boardPoints(photo.markers, board, printScale), cam = { f: photo.f, cx: photo.w / 2, cy: photo.h / 2 }, H = pts.img.length ? homography(pts.mm, pts.img) : null;
  return H && { pts, H, cam, pose: pose(H, cam), focalSigma: photo.f35 ? 0.01 : 0.06 };
}

// Closest approach of the two lines of sight: gap says how badly they miss, angle how far apart the photos were taken.
function meet(o1, d1, o2, d2) {
  const w = o1.map((v, i) => v - o2[i]), b = dot(d1, d2), k = 1 - b * b, s = (b * dot(d2, w) - dot(d1, w)) / k, t = (dot(d2, w) - b * dot(d1, w)) / k;
  const p = o1.map((v, i) => v + s * d1[i]), q = o2.map((v, i) => v + t * d2[i]);
  return { at: p.map((v, i) => (v + q[i]) / 2), gap: Math.hypot(...p.map((v, i) => v - q[i])), angle: Math.acos(Math.min(1, Math.abs(b))) * 180 / Math.PI };
}

// Length between two spots marked in both photos (a, b in the first, a2, b2 in the second), with the same 95% margin as
// measure() plus the uncertainty of each focal length (view.focalSigma, a fraction).
function measure3d(v1, v2, m) {
  const solve = (v1, v2, m) => {
    const P = viewPose(v1), Q = viewPose(v2); if (!P || !Q) return null;
    const A = meet(P.eye, sight(P, v1.cam, m.a), Q.eye, sight(Q, v2.cam, m.a2)), B = meet(P.eye, sight(P, v1.cam, m.b), Q.eye, sight(Q, v2.cam, m.b2));
    return { mm: Math.hypot(...A.at.map((v, i) => v - B.at[i])), a: A.at, b: B.at, gap: Math.max(A.gap, B.gap), angle: Math.min(A.angle, B.angle) };
  };
  const base = solve(v1, v2, m); if (!base) return null;
  let v = 0;
  const off = (...args) => { v += ((solve(...args)?.mm ?? NaN) - base.mm) ** 2; }, bump = (p, k, e) => ({ ...p, [k]: p[k] + e });
  [v1, v2].forEach((w, n) => {
    const put = nw => (n ? off(v1, nw, m) : off(nw, v2, m));
    for (const k of ['x', 'y']) w.pts.img.forEach((p, i) => { const img = w.pts.img.slice(); img[i] = bump(p, k, CORNER_SIGMA); put({ ...w, pts: { ...w.pts, img } }); });
    put({ ...w, cam: { ...w.cam, f: w.cam.f * (1 + (w.focalSigma || 0.01)) } });
  });
  for (const e of ['a', 'b', 'a2', 'b2']) for (const k of ['x', 'y']) off(v1, v2, { ...m, [e]: bump(m[e], k, m[e].s || 1) });
  return { ...base, margin: 2 * Math.sqrt(v) };
}

// Boards in view, widest-spread corners first: the longer the baseline, the better the reference.
function boardsIn(markers) {
  const spread = {};
  for (const { id } of markers) if (MARKERS[id]) {
    const b = MARKERS[id].board, pts = boardPoints(markers, b).img;
    spread[b] ??= Math.max(...pts.flatMap(p => pts.map(q => Math.hypot(p.x - q.x, p.y - q.y))));
  }
  return Object.keys(spread).sort((x, y) => spread[y] - spread[x]);
}

// Independent checks: how flat the sheet is, and how far every other board reads from its true size.
function quality(markers, board, printScale) {
  const pts = boardPoints(markers, board, printScale), H = homography(pts.mm, pts.img), inv = invert(H);
  const bendPx = pts.img.length > 4 ? Math.sqrt(pts.mm.reduce((s, p, i) => { const q = apply(H, p); return s + (q.x - pts.img[i].x) ** 2 + (q.y - pts.img[i].y) ** 2; }, 0) / pts.mm.length) : 0;
  const others = boardsIn(markers).filter(b => b !== board).map(b => {
    const ms = markers.filter(m => MARKERS[m.id]?.board === b), side = ms.reduce((s, m) => {
      const c = m.corners.map(p => apply(inv, p)); return s + c.reduce((t, p, i) => t + Math.hypot(p.x - c[(i + 1) % 4].x, p.y - c[(i + 1) % 4].y), 0) / 4;
    }, 0) / ms.length;
    return { board: b, error: side / (MARKERS[ms[0].id].size * printScale) - 1 };
  });
  return { bendPx, others };
}

// FocalLengthIn35mmFilm (0xA405) from a JPEG's EXIF; null when absent.
function exifFocal35(buf) {
  try {
    const d = new DataView(buf);
    if (d.getUint16(0) !== 0xFFD8) return null;
    for (let o = 2; o + 4 < d.byteLength && d.getUint8(o) === 0xFF; o += 2 + d.getUint16(o + 2)) {
      if (d.getUint8(o + 1) !== 0xE1 || d.getUint32(o + 4) !== 0x45786966) continue;
      const t = o + 10, le = d.getUint16(t) === 0x4949;
      const find = (ifd, tag) => { for (let i = 0, n = d.getUint16(t + ifd, le); i < n; i++) { const e = t + ifd + 2 + i * 12; if (d.getUint16(e, le) === tag) return e + 8; } };
      const sub = find(d.getUint32(t + 4, le), 0x8769), at = sub && find(d.getUint32(sub, le), 0xA405);
      return at ? d.getUint16(at, le) || null : null;
    }
  } catch { /* truncated or odd EXIF: caller falls back to a default focal length */ }
  return null;
}

// image: {data, width, height} RGBA. Corners come back in canvas coordinates (pixel centre = +0.5).
function detectMarkers(cv, image) {
  const src = cv.matFromImageData(image), grey = new cv.Mat(), corners = new cv.MatVector(), ids = new cv.Mat(), rejected = new cv.MatVector();
  const dict = cv.getPredefinedDictionary(cv.DICT_4X4_50), par = new cv.aruco_DetectorParameters(), ref = new cv.aruco_RefineParameters(10, 3, true);
  par.cornerRefinementMethod = 1; par.cornerRefinementWinSize = 9; par.relativeCornerRefinmentWinSize = 0.5; // CORNER_REFINE_SUBPIX, best of the settings tried in dev/test.cjs
  par.minMarkerPerimeterRate = 0.015;
  par.errorCorrectionRate = 0; // exact codes only: 4x4 codes are short, and a false marker would be a false scale
  const det = new cv.aruco_ArucoDetector(dict, par, ref);
  try {
    cv.cvtColor(src, grey, cv.COLOR_RGBA2GRAY);
    det.detectMarkers(grey, corners, ids, rejected);
    const out = [];
    for (let i = 0; i < ids.rows; i++) {
      const c = corners.get(i), f = c.data32F;
      if (MARKERS[ids.data32S[i]]) out.push({ id: ids.data32S[i], corners: [0, 2, 4, 6].map(k => ({ x: f[k] + 0.5, y: f[k + 1] + 0.5 })) });
      c.delete();
    }
    return out;
  } finally { [src, grey, corners, ids, rejected, dict, par, ref, det].forEach(o => o.delete()); }
}

if (typeof module === 'object') module.exports = { MARKERS, boardName, dot, unit, planeCorners, homography, apply, invert, mul, focalFrom35, boardPoints, pose, viewPose, sight, project, meet, apart, solveView, shiftPlane, measure, measure3d, boardsIn, quality, exifFocal35, detectMarkers };
