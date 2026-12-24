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
const onBoard = board => Object.values(MARKERS).filter(m => m.board === board).length;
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

// A print scale is one number, or [across, down] when the printer stretched the paper differently in its two directions.
const perAxis = scale => (Array.isArray(scale) ? scale : [scale, scale]);
// markers: [{id, corners:[4 points]}] -> image points and plane points of one board.
// An ID seen twice (a second sheet, a mirror) says nothing about which one is real, so both are left out.
function boardPoints(markers, board, printScale = 1) {
  const img = [], mm = [], ids = [], [kx, ky] = perAxis(printScale); // four corners per id
  for (const m of markers) if (MARKERS[m.id]?.board === board && markers.filter(o => o.id === m.id).length === 1) {
    img.push(...m.corners);
    mm.push(...planeCorners(MARKERS[m.id]).map(p => ({ x: p.x * kx, y: p.y * ky }))); ids.push(m.id);
  }
  return { img, mm, ids };
}

// Chance of a ratio this large between two variances of a and b degrees of freedom (a even) when nothing is wrong.
function chance(F, a, b) { const z = b / (b + a * F); let s = 0, c = 1; for (let i = 0; i < a / 2; i++) { s += c; c *= (b / 2 + i) / (i + 1) * (1 - z); } return z ** (b / 2) * s; }
// One marker read wrong (a reflection, a shadow, a finger, a corner that curls) pulls the whole sheet askew and hardly shows in the average miss.
// Each corner and each marker is left out in turn: when the rest then agree far better, and the one left out lies off by more than `least` pixels,
// its marker is not used (odd = its id). Three markers must be left and agree among themselves; if not, nothing can be trusted (torn).
function sift(pts, least) {
  const n = pts.img.length, k = n / 4; if (k < 2) return pts;
  const part = keep => ({ mm: pts.mm.filter((_, i) => keep(i)), img: pts.img.filter((_, i) => keep(i)), ids: pts.ids.filter((_, i) => keep(i * 4)) });
  const miss = (H, i) => { const q = apply(H, pts.mm[i]); return Math.hypot(q.x - pts.img[i].x, q.y - pts.img[i].y); }, all = pts.img.map((_, i) => i), whole = homography(pts.mm, pts.img); if (!whole) return pts;
  const sum = all.reduce((s, i) => s + miss(whole, i) ** 2, 0), wrong = out => { // out = corners left out
    const H = homography(...['mm', 'img'].map(w => pts[w].filter((_, i) => !out.includes(i)))); if (!H) return { left: Infinity };
    const left = all.reduce((s, i) => s + (out.includes(i) ? 0 : miss(H, i) ** 2), 0), free = 2 * (n - out.length) - 8;
    return { left, bad: Math.max(...out.map(i => miss(H, i))) > least && chance((sum - left) / (2 * out.length) / Math.max(left / free, 0.01), 2 * out.length, free) < 1e-4 };
  };
  const markers = k > 2 ? pts.ids.map((_, j) => wrong([0, 1, 2, 3].map(i => j * 4 + i))) : [];
  if (!all.some(i => wrong([i]).bad) && !markers.some(m => m.bad)) return pts;
  const j = markers.reduce((b, m, i) => (m.left < markers[b].left ? i : b), 0), rest = part(i => i >> 2 !== j);
  return k < 4 || sift(rest, least) !== rest ? { ...pts, torn: true } : { ...rest, odd: pts.ids[j] };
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

// Four corners always fit: a lone marker cannot show how soft the picture or how bent the paper is, so it counts as a poor one.
// ponytail: 0.8 is what a soft photo needs in simulation; set it from real photos once there are some.
const LONE_SIGMA = 0.8;
const CORNER_SIGMA = 0.3; // pixels, 1 sigma, at best. Endpoints carry their own in `s` (depends on zoom), 1 px if absent
// How well the corners fit one flat, rigid sheet. bend = typical miss in pixels, sigma = corner noise to reckon with; a lone marker cannot tell.
function fit({ mm, img }, H = homography(mm, img)) {
  const n = mm.length; if (!H || n <= 4) return { bend: 0, sigma: LONE_SIGMA };
  const sum = mm.reduce((s, p, i) => { const q = apply(H, p); return s + (q.x - img[i].x) ** 2 + (q.y - img[i].y) ** 2; }, 0);
  return { bend: Math.sqrt(sum / n), sigma: Math.max(CORNER_SIGMA, Math.sqrt(sum / (2 * n - 8))) };
}

const turned = (v, w) => { const t = Math.hypot(w[0], w[1], w[2]); if (!t) return v; const k = [w[0] / t, w[1] / t, w[2] / t], c = Math.cos(t), s = Math.sin(t), x = cross(k, v), d = dot(k, v) * (1 - c); return v.map((q, i) => q * c + x[i] * s + k[i] * d); };
// The sheet as a flat thing in front of a real camera: 3 numbers for how it is turned, 3 for where it is, and the lens and the middle of the picture,
// which are known beforehand to prior.sf (share) and prior.sc (share of the long side) and corrected by what the corners say. Gauss-Newton on the misses
// in pixels. A free homography has more freedom than any camera, so small errors at the corners tilt it several times as much.
// spread = this solution moved by one standard deviation in each of 9 independent directions: all it is unsure of, corners and lens together.
// A small sheet looks nearly the same tilted one way or the other. Both are worked out; when the corners do not settle it, the spread holds the other one too.
// Misses beyond what reading a corner costs come from paper that is not flat. They move whole markers and look like a tilt, so they count three times.
// ponytail: 3 keeps the margin at least as honest as before on curled, folded and lifted paper in simulation; set it from real photos once there are some.
function posed({ mm, img }, prior, sigma) {
  const H = homography(mm, img); if (!H) return null;
  const P = pose(H, prior), D = Math.hypot(...P.t), W = 2 * Math.max(prior.cx, prior.cy), N = [0, 1, 2, 3, 4, 5, 6, 7, 8];
  const move = (s, d) => ({ a: turned(s.a, d), b: turned(s.b, d), t: s.t.map((v, i) => v + d[3 + i] * D), f: s.f * Math.exp(d[6]), cx: s.cx + d[7] * W, cy: s.cy + d[8] * W });
  const view = ({ a, b, t, f, cx, cy }) => { const col = v => [f * v[0] + cx * v[2], f * v[1] + cy * v[2], v[2]], [p, q, r] = [a, b, t].map(col); return { H: [p[0], q[0], r[0], p[1], q[1], r[1], p[2], q[2], r[2]], cam: { f, cx, cy, prior } }; };
  const misses = s => { const { H } = view(s), r = [Math.log(s.f / prior.f) / prior.sf, (s.cx - prior.cx) / W / prior.sc, (s.cy - prior.cy) / W / prior.sc]; mm.forEach((p, i) => { const q = apply(H, p); r.push((q.x - img[i].x) / sigma, (q.y - img[i].y) / sigma); }); return r; };
  const e = 1e-6, solve = (s, L) => { const back = b => { const x = b.slice(); for (let i = 8; i >= 0; i--) { for (let j = i + 1; j < 9; j++) x[i] -= L[j][i] * x[j]; x[i] /= L[i][i]; } return x; }; let r = misses(s), step;
  for (let round = 0; round < 15; round++) {
    const J = N.map(k => misses(move(s, N.map(i => (i === k ? e : 0)))).map((v, i) => (v - r[i]) / e)), sum = (p, q) => p.reduce((t, v, i) => t + v * q[i], 0); L = N.map(() => Array(9).fill(0));
    for (const i of N) for (let j = 0; j <= i; j++) { let v = sum(J[i], J[j]); for (let k = 0; k < j; k++) v -= L[i][k] * L[j][k]; L[i][j] = i === j ? Math.sqrt(v) : v / L[j][j]; }
    const y = J.map(row => -sum(row, r)); for (const i of N) { for (let k = 0; k < i; k++) y[i] -= L[i][k] * y[k]; y[i] /= L[i][i]; }
    const d = back(y); s = move(s, d); r = misses(s); step = Math.max(...d.map(Math.abs)); if (!(step > 1e-9)) break;
  }
  // still moving after 15 rounds = no answer
  const cost = r.reduce((t, v) => t + v * v, 0), wide = mm.length > 4 ? Math.hypot(CORNER_SIGMA, 3 * Math.sqrt(Math.max(0, sigma ** 2 - CORNER_SIGMA ** 2))) / sigma : 1;
  return Number.isFinite(cost) && step < 1e-6 ? { ...view(s), cost, near: () => N.map(k => ({ ...view(move(s, back(N.map(i => (i === k ? wide / 100 : 0))))), gain: 1e4 })) } : null; }; // a hundredth of the way, scaled up: a whole step can turn a small sheet right over
  const [a, b] = P.axes, x = mm.reduce((t, p) => t + p.x, 0) / mm.length, y = mm.reduce((t, p) => t + p.y, 0) / mm.length, centre = P.t.map((v, i) => v + a[i] * x + b[i] * y), way = unit(centre), over = v => v.map((q, i) => q - 2 * dot(v, way) * way[i]), start = (a, b) => ({ a, b, t: centre.map((v, i) => v - a[i] * x - b[i] * y), f: prior.f, cx: prior.cx, cy: prior.cy });
  const [best, other] = [start(a, b), start(over(a), over(b))].map(s => solve(s)).filter(Boolean).sort((p, q) => p.cost - q.cost);
  return best ? { ...best, spread: () => ({ corners: [...best.near(), ...(other && other.cost < best.cost + 9 ? [other] : [])], lens: [] }) } : null;
}
// The sheet's plane in one photo. cam.prior = the lens can be relied on (see solveView), else any homography will do and the lens is taken as it is.
// Kept for as long as the corners are: while a spot is dragged only the spot changes, and this is 95% of the work.
const planes = new WeakMap();
function plane(pts, cam, focalSigma = 0) {
  const had = planes.get(pts); if (had && had.cam === cam && had.focalSigma === focalSigma) return had.best;
  const best = findPlane(pts, cam, focalSigma), spread = best?.spread; let all; if (best) best.spread = () => (all ??= spread()); planes.set(pts, { cam, focalSigma, best }); return best;
}
function findPlane(pts, cam, focalSigma) {
  const { sigma } = fit(pts), best = cam.prior && posed(pts, cam.prior, sigma); if (best) return best;
  const H = homography(pts.mm, pts.img); if (!H) return null;
  return { H, cam, spread: () => ({ lens: [{ H, cam: { ...cam, f: cam.f * (1 + focalSigma) } }], corners: pts.img.flatMap((p, i) => ['x', 'y'].map(k => { const im = pts.img.slice(); im[i] = { ...p, [k]: p[k] + sigma }; return { H: homography(pts.mm, im) || H.map(() => NaN), cam }; })) }) };
}

// Length A-B in mm plus a 95% margin propagated from corner and finger placement noise and, where the lens matters
// (offset lines), from the focal length: focalSigma is its 1-sigma uncertainty as a fraction.
// offsetErr = how many mm the offset may be wrong either way. The length changes in a straight line with the offset, so one end of that
// range tells both; byOffset is that change. The margin is never smaller. bySheet is the part of the margin that comes from the sheet as the photo shows it.
// apart = how far end b lies from the sheet when it was given on its own, even if it is the same as for a; each end may then be wrong its own way.
function measure(pts, cam, a, b, offset = 0, focalSigma = 0, offsetErr = 0, apart = null) {
  const offsetB = apart ?? offset, best = plane(pts, cam, focalSigma), len = (view, A, B, [ea, eb] = [0, 0]) => {
    if (!view) return NaN;
    const [oa, ob] = [offset + ea * offsetErr, offsetB + eb * offsetErr], [ia, ib] = [oa, ob].map(o => invert(shiftPlane(view.H, view.cam, o))), p = apply(ia, A), q = apply(ib, B), side = (inv, c) => (inv[6] * c.x + inv[7] * c.y + inv[8]) * (inv[6] * pts.img[0].x + inv[7] * pts.img[0].y + inv[8]);
    return side(ia, A) > 0 && side(ib, B) > 0 ? Math.hypot(p.x - q.x, p.y - q.y, oa - ob) : NaN; // beyond the horizon of the sheet's plane there is nothing to measure
  };
  const mm = len(best, a, b);
  const { corners, lens } = best ? best.spread() : { corners: [], lens: [] }, off = views => views.reduce((s, w) => s + (w.gain || 1) * (len(w, a, b) - mm) ** 2, 0), bump = (p, k, e) => ({ ...p, [k]: p[k] + e });
  // 10 mm count for more the nearer the camera was, and how near depends on the lens. 2 sigma of the lens
  // (where the corners were asked: of what they leave open) for that change alone. And a phone's lens is wrong by the same amount in every photo, and somebody's
  // eye for the offset may be too: nothing evens out. So the margin reaches at least as far as both wrong together, the offset by offsetErr and the lens by 1.5 sigma, which for the
  // in-app camera is all of 24 to 34 mm, and on top of that what chance does to corners and spots (own): 1.65 sigma of the spots, 95% one way, and 3 of the sheet, because
  // far from the markers its sigma hangs on how it happened to be read and may come out at half of what it is.
  const doubt = best?.cam.prior ? Math.sqrt(corners.reduce((s, w) => s + (w.gain || 1) * (w.cam.f / best.cam.f - 1) ** 2, 0)) : focalSigma, wide = by => best && { H: best.H, cam: { ...best.cam, f: best.cam.f * Math.max(0.5, 1 + by * doubt) } };
  const ends = apart == null ? [[-1, -1], [1, 1]] : [[-1, -1], [1, 1], [-1, 1], [1, -1]], most = (by, ways, from) => Math.max(...by.flatMap(k => ways.map(e => Math.abs(len(wide(k), a, b, e) - from))));
  const byOffset = most([-2], ends, len(wide(-2), a, b)), reach = most([-1.5, 1.5], ends, mm), byLens = most([-1.5, 1.5], [[0, 0]], mm), ref = off(corners);
  let v = off(lens);
  for (const k of ['x', 'y']) v += (len(best, bump(a, k, a.s || 1), b) - mm) ** 2 + (len(best, a, bump(b, k, b.s || 1)) - mm) ** 2;
  const own = 2.7 * (v - off(lens)) + 9 * off(corners.map(w => ({ ...w, cam: best.cam })));
  return { mm, margin: Math.max(Math.hypot(2 * Math.sqrt(v + ref), byOffset), reach + Math.sqrt(own)), byOffset, byLens, bySpots: 2 * Math.sqrt(v - off(lens)), bySheet: 2 * Math.sqrt(ref) };
}

// ---------- two photos: the same spot seen from two places gives its position in 3D, no shared plane needed ----------
// view = { pts, cam } of one photo; board space is millimetres with z pointing away from the camera.
const posture = ({ H, cam }) => ({ ...pose(H, cam), cam }), viewPose = ({ pts, cam }) => { const p = plane(pts, cam); return p && posture(p); };
const sight = (P, { f, cx, cy }, p) => { const v = [(p.x - cx) / f, (p.y - cy) / f, 1]; return unit(P.axes.map(a => dot(a, v))); };
const project = (P, { f, cx, cy }, X) => { const [x, y, z] = [0, 1, 2].map(i => P.axes[0][i] * X[0] + P.axes[1][i] * X[1] + P.axes[2][i] * X[2] + P.t[i]); return { x: f * x / z + cx, y: f * y / z + cy }; };

// Middle of the printed board, whichever of its markers happen to be visible.
const centreOf = (board, scale) => { const c = Object.values(MARKERS).filter(m => m.board === board).flatMap(planeCorners); return ['x', 'y'].map((k, i) => perAxis(scale)[i] * c.reduce((s, p) => s + p[k], 0) / c.length); };
const toLens = ({ centre: [x, y], pose: { eye } }) => [eye[0] - x, eye[1] - y, eye[2]]; // from there to the lens, in board space
const lensDistance = v => Math.hypot(...toLens(v)); // what a tape measure from lens to sheet reads
// Degrees between two camera positions, seen from the middle of the marker board.
function apart(v1, v2) {
  const [a, b] = [v1, v2].map(v => unit(toLens({ centre: v1.centre, pose: v.pose })));
  return Math.acos(Math.min(1, dot(a, b))) * 180 / Math.PI;
}
// The in-app camera does not name its lens: 24 to 34 mm is possible, depending on the phone and how much of the picture the video keeps.
const LENS_GUESS = 0.12;
const LENS_UNKNOWN = 1 / 3; // a picture without lens data, sent through a chat app say: it may as well come from the 0.5x camera, which stands twice as near. 1.5 sigma is half, see measure()
const OTHER_LENS = 0.05; // the focal length in the files of other cameras: a round number, and a zoom lens draws in a little when it focuses near
const CROPPED = 0.06; // share of the long side by which the middle of a cropped picture may be off; with a typed camera distance that is all there is to go by
function solveView(photo, board, printScale) { // null when the board is not in the photo
  const seen = boardPoints(photo.markers, board, printScale); if (!seen.img.length) return null;
  const size = Math.hypot(photo.w, photo.h) / 5040, pts = sift(seen, Math.max(1, 1.5 * size)), H = homography(pts.mm, pts.img), depth = H && pts.mm.map(p => H[6] * p.x + H[7] * p.y + H[8]);
  const live = photo.source === 'live', { bend, sigma } = fit(pts, H), whole = isWhole(photo), focalSigma = photo.known ? Math.hypot(whole || photo.source === 'live' ? 0.02 : 0.04, photo.known === 2 ? LENS_SURE : photo.taped && photo.taped.board !== board ? photo.focalErr || 0 : 0) : photo.f35 ? (photo.other ? OTHER_LENS : 0.01) : live ? LENS_GUESS : LENS_UNKNOWN, given = { f: photo.f, cx: photo.w / 2, cy: photo.h / 2 };
  if (!H || !depth.every(w => w * depth[0] > 0) || !(pose(H, given).distance > 0)) return null; // corners no camera could have seen: on one line, crossed over, mirrored
  // The lens helps to find the plane when the picture is as the camera took it, or when the camera distance was typed in. After cropping, neither the lens in
  // the file nor the middle is right, and a line on the sheet's plane, which needs neither, would be spoilt. When the corners flatly deny the lens (a chance of 1 in 10,000 or less), it is not used either,
  // and offset lines, which cannot do without one, wait for a typed distance (files) or get the margin of a guess.
  const prior = { ...given, sf: focalSigma, sc: live ? 0.01 : whole ? 0.005 : CROPPED }, tight = (live || photo.known || (whole && photo.f35)) && posed(pts, prior, sigma), denied = tight && !(tight.cost - bend ** 2 * pts.img.length / sigma ** 2 < 25), { H: best, cam } = tight && !denied ? tight : { H, cam: given };
  // guessed = an imported photo that says nothing about its lens (1x or 5x look the same), or something that no longer holds because the picture was cropped. known = worked out from a measured camera distance
  return { board, pts, H: best, cam, pose: pose(best, cam), centre: centreOf(board, printScale), bend, bent: !!pts.torn || bend > Math.max(1.5, 2.5 * size), from: photo.known === 1 ? 'taped' : photo.known ? 'kept' : photo.f35 && whole ? 'file' : 'guess', scale: printScale, guessed: photo.source === 'file' && !photo.known && (denied || !(photo.f35 && whole)), focalSigma: denied ? Math.max(focalSigma, LENS_GUESS) : focalSigma };
}
// As large as an iPhone saves its photos. photo.whole is noted when a photo comes in, because larger ones are made smaller, cropped or not; without it only the smallest size can be told.
// OTHERS = what the other cameras of this workshop save uncropped: POCO F7 (12 and 50 MP) and Sony A7C at 3:2 (L, M, S and the smallest with only the middle of the sensor in use). Another camera: add its sizes here.
const WHOLE = [[4032, 3024], [5712, 4284], [8064, 6048]].map(String), OTHERS = [[4096, 3072], [8192, 6144], [6000, 4000], [3936, 2624], [3008, 2000], [1968, 1312]].map(String), isWhole = ({ w, h, whole }) => whole ?? WHOLE[0] === String([Math.max(w, h), Math.min(w, h)]);
// Focal length in pixels that puts the lens `mm` from the middle of the sheet; null when no real lens would.
function focalAt(photo, board, printScale, mm) {
  const v = solveView({ ...photo, source: 'file', whole: false, known: 0 }, board, printScale); // the lens is what is looked for, so it may not help
  if (!v) return null;
  let f = photo.f; const off = () => lensDistance({ ...v, pose: pose(v.H, { ...v.cam, f }) }) / mm;
  for (let i = 0; i < 40; i++) f /= off();
  const f35 = f / focalFrom35(1, photo.w, photo.h);
  return Math.abs(off() - 1) < 0.002 && f35 > 10 && f35 < 250 ? f : null;
}

// By what share that focal length moves when the corners do (1 sigma): next to nothing with the big board, 10% and more with one small marker,
// whose tilt says little about itself. Up to LENS_SURE it is good enough for other photos taken with the same lens.
// On the sheet the distance was typed for, it needs no wider margin: that distance holds the errors of lens and tilt together. On another sheet it does.
const LENS_SURE = 0.02;
function focalErr(photo, board, printScale, mm) {
  const f = focalAt(photo, board, printScale, mm), { sigma } = fit(boardPoints(photo.markers, board, printScale)), markers = structuredClone(photo.markers); let v = 0;
  for (const m of markers) if (MARKERS[m.id].board === board) for (const p of m.corners) for (const k of ['x', 'y']) { p[k] += sigma; const g = focalAt({ ...photo, markers }, board, printScale, mm); p[k] -= sigma; v += g ? (g / f - 1) ** 2 : 1; }
  return Math.min(1, Math.sqrt(v));
}

// Closest approach of the two lines of sight: gap (signed) says how badly they miss, angle how far apart the photos were
// taken, ahead whether they meet in front of both cameras.
function meet(o1, d1, o2, d2) {
  const w = o1.map((v, i) => v - o2[i]), b = dot(d1, d2), k = 1 - b * b, s = (b * dot(d2, w) - dot(d1, w)) / k, t = (dot(d2, w) - b * dot(d1, w)) / k;
  const p = o1.map((v, i) => v + s * d1[i]), q = o2.map((v, i) => v + t * d2[i]);
  return { p, q, gap: dot(w, unit(cross(d1, d2))), ahead: s > 0 && t > 0, angle: Math.acos(Math.min(1, Math.abs(b))) * 180 / Math.PI };
}

// Length between two spots marked in both photos (a, b in the first, a2, b2 in the second), with the same 95% margin as
// measure() plus the uncertainty of each focal length (view.focalSigma, a fraction).
// The margin also holds that a spot on fur is never found again exactly in photo 2; such a slip along the line of sight shows nowhere else.
// One phone has the same wrong lens in both photos, so the two do not even out but add up: the margin takes them the way measure() takes the lens.
// ponytail: 2 mm, set it from real photos once there are some.
const SAME_SPOT = 2;
// bad says why the pair must not be used: 'angle' = photos taken from nearly the same place, 'gap' = not the same spot in both.
// Two lines of sight hardly ever meet. The spot is on the shortest way from one to the other, nearer to the line that is known better: that is where the misses in both pictures, each in units of its own
// error, are smallest (dev/geometry-reference.cjs has the long way round and gets the same). share = 0: on the line of photo 1, 1: on that of photo 2.
const nearer = (P, Q, p, q, s, s2) => { const e = (V, X, s) => ((s.s || 1) * Math.hypot(...X.map((v, i) => v - V.eye[i])) / V.cam.f) ** 2, a = e(P, p, s), b = e(Q, q, s2) + SAME_SPOT ** 2; return a / (a + b); };
function measure3d(v1, v2, m) {
  const best = [v1, v2].map(v => plane(v.pts, v.cam, v.focalSigma || 0.01)); if (!best[0] || !best[1]) return null;
  const [P, Q] = best.map(posture), solve = (P, Q, m) => {
    const [A, B] = ['a', 'b'].map(e => meet(P.eye, sight(P, P.cam, m[e]), Q.eye, sight(Q, Q.cam, m[e + '2']))), [a, b] = [[A, m.a, m.a2], [B, m.b, m.b2]].map(([{ p, q }, s, s2]) => { const share = nearer(P, Q, p, q, s, s2); return p.map((v, i) => v + share * (q[i] - v)); });
    return { mm: Math.hypot(...a.map((v, i) => v - b[i])), a, b, gaps: [A.gap, B.gap], ahead: A.ahead && B.ahead, angle: Math.min(A.angle, B.angle) };
  };
  const base = solve(P, Q, m);
  let v = 0, ref = 0, both = 0, alone = 0; const g = [0, 0];
  const off = (P, Q, m, gain = 1) => { const o = solve(P, Q, m); v += gain * (o.mm - base.mm) ** 2; g.forEach((_, i) => { g[i] += gain * (o.gaps[i] - base.gaps[i]) ** 2; }); return o.mm - base.mm; }, bump = (p, k, e) => ({ ...p, [k]: p[k] + e });
  best.forEach((view, n) => {
    let doubt = 0, along = 0; const { corners, lens } = view.spread(), before = v;
    const put = w => { const by = w.cam.f / view.cam.f - 1, gain = w.gain || 1; along += gain * by * (n ? off(P, posture(w), m, gain) : off(posture(w), Q, m, gain)); doubt += gain * by * by; };
    corners.forEach(put); ref += v - before; lens.forEach(put);
    if (doubt) { along /= Math.sqrt(doubt); both += along; alone += along ** 2; } // what 1 sigma of this photo's lens does to the length, everything that goes with it included
  });
  const sheets = v;
  for (const e of ['a', 'b', 'a2', 'b2']) for (const k of ['x', 'y']) off(P, Q, { ...m, [e]: bump(m[e], k, m[e].s || 1) });
  const miss = base.gaps.map((q, i) => Math.abs(q) > Math.max(4, 3 * Math.sqrt(g[i]))); // beyond what noise explains; 4 mm is a breath
  for (const e of ['a2', 'b2']) for (const k of ['x', 'y']) off(P, Q, { ...m, [e]: bump(m[e], k, SAME_SPOT * Q.cam.f / Math.hypot(...base[e[0]].map((v, i) => v - Q.eye[i]))) }); // after miss: it must not make a wrong spot look right
  return { ...base, gap: Math.max(...base.gaps.map(Math.abs)), margin: Math.max(2 * Math.sqrt(v), 1.5 * Math.abs(both) + Math.sqrt(9 * Math.max(0, sheets - alone) + 2.7 * (v - sheets))), byLens: 1.5 * Math.abs(both), bySpots: 2 * Math.sqrt(v - sheets), bySheet: 2 * Math.sqrt(ref), bad: !(base.angle >= 10) ? 'angle' : !base.ahead || miss.includes(true) ? 'gap' : null };
}

// ---------- one shot: { photo 1 fields, board, printScale, measures, second: photo 2 fields } ----------
const MOST_OFFSET = 0.8; // of the camera distance
// Is the reference too weak for this line? Few or small markers, or spots far away from them, all show up as one thing: how much the length
// moves when the corners do. That may be 10% of the length, which a photo taken inside any frame of guide.js keeps, and 5% for a lone marker,
// whose margin nothing can check; 4 mm is always fine, 3 mm for a lone marker (an eye measured from two small pictures needs that much). A lone marker is also no ruler for a line many times its own edge: a slip in printing,
// or paper that is not flat, grows with it and shows nowhere.
// ponytail: 10 times, set it from real photos once there are some.
const LONE_REACH = 10, alone = v => v.pts.img.length <= 4, edge = ({ pts: { mm: [p, q] } }) => Math.hypot(p.x - q.x, p.y - q.y);
const weak = (r, V) => r.bySheet > (V.some(alone) ? Math.max(3, 0.05 * r.mm) : Math.max(4, 0.1 * r.mm)) || V.some(v => alone(v) && r.mm > LONE_REACH * edge(v) + 1e-6);
const offsetErr = m => m.offsetErr ?? 10; // mm; nobody lines a spot on an animal up with the sheet better than this by eye. 0 = the spot is known to lie there
// How far the number may be used. 'pass' = the 95% margin is within 5 mm, which is what this workshop asks of the camera (10 mm of its own hand), 10% for lines under 50 mm: 5 mm on an eye of 20 say nothing. And nothing is left unchecked: four corners of a lone marker
// always fit, a marker that had to be left out says the picture has a fault, and a spot in photo 2 that slid along the line of sight of photo 1 shows nowhere in the maths, so somebody has to have said that the two are the same (see alike).
// 'rough' = a number to go by, no more. 'no' = no number. main = what to put right first: that fault, or the largest part of the margin.
// m.seen = { a, b }: what somebody said is in the way of that spot (UNSEEN in app.js), nothing = seen plainly.
// A spot of photo 2 found by sameSpot() or compared by eye carries `like` = where the spot of photo 1 was at that moment. Moving either of them ends it.
const alike = m => ['a', 'b'].every(e => { const l = m[e + '2']?.like; return l && l[0] === m[e].x && l[1] === m[e].y; });
const PASS = mm => Math.min(5, 0.1 * mm);
function accept(m, r, used) {
  m.parts = null; if (m.mm == null) return { level: 'no', main: m.bad || 'ends' };
  const fault = used.map(v => v.flaw).find(Boolean) || (m.seen?.a || m.seen?.b ? 'unseen' : used.some(v => v.unruled) ? 'print' : used.some(v => v.pts.odd != null) ? 'odd' : used.some(alone) ? 'lone' : m.stereo && !alike(m) ? 'alike' : null), parts = { offset: r.byOffset || 0, lens: r.byLens, spots: r.bySpots, sheet: r.bySheet, print: r.byPrint }, most = Object.keys(parts).reduce((a, b) => (parts[b] > parts[a] ? b : a)); m.parts = parts;
  return m.margin <= PASS(m.mm) && !fault ? { level: 'pass', main: null } : { level: 'rough', main: fault || most };
}
// Goes up whenever the same photo and spots may give another number than before. Lines saved by the releases before this one carry none.
const FORMULA = 4;
// Works out one line from its marked spots. A result that must not be used gets no number, only the reason in m.bad:
// 'second' = marked in two photos but photo 2 no longer fits (never fall back to one photo in silence), 'ends' = not placed yet, 'sheet' = bent or shifted, 'moved' = its offset was given for another sheet (m.sheet, set when the reference changes), 'lens' = needs a lens nobody knows, 'offset' = beyond the camera, 'gap' / 'angle' = see measure3d(), 'weak' = see weak().
// In a soft picture nobody can point better than a third of the way from dark to light.
const clear = (p, v) => (v?.blur > 3 * (p.s || 1) ? { ...p, s: v.blur / 3 } : p);
function value(m, V) {
  // lost = once measured from two photos, spots of photo 2 gone (retaken: set by onePhoto, whatever sheet was chosen then; or a record of the first release): no number until they are marked again.
  // Only the person can turn it into a one-photo line (oneLine); it stays on the line and counts whenever the pair is not complete.
  if (m.stereo === true && !m.a2 && !m.b2) m.lost = true;
  const pair = !!(V[0] && V[1] && m.a2 && m.b2), used = V.slice(0, pair ? 2 : 1).filter(Boolean), r3 = pair ? measure3d(V[0], V[1], { a: clear(m.a, V[0]), b: clear(m.b, V[0]), a2: clear(m.a2, V[1]), b2: clear(m.b2, V[1]) }) : null, r = r3 || (V[0] ? measure(V[0].pts, V[0].cam, clear(m.a, V[0]), clear(m.b, V[0]), m.offset, V[0].focalSigma, offsetErr(m), m.offsetB) : {});
  r.byPrint = 1.5 * (V[0]?.scaleErr || 0) * r.mm; r.margin += r.byPrint; // the same ruler in every photo: nothing evens out, so it comes on top
  const bad = m.a.auto || m.b.auto ? 'ends' : V[0] && !pair && (m.lost || (m.a2 && m.b2)) ? 'second' : used.some(v => v.bent) ? 'sheet' : V[0] && !pair && m.sheet && m.sheet !== V[0].board ? 'moved' : (pair || m.offset || offsetB(m)) && used.some(v => v.guessed) ? 'lens' : !pair && V[0] && Math.max(m.offset, offsetB(m)) + offsetErr(m) > MOST_OFFSET * V[0].pose.distance + 1e-6 ? 'offset' : r.bad || (V[0] && !Number.isFinite(r.mm + r.margin) || weak(r, used) ? 'weak' : null);
  const ok = !bad && Number.isFinite(r.mm) && Number.isFinite(r.margin);
  Object.assign(m, { stereo: pair, bad, mm: ok ? r.mm : null, margin: ok ? r.margin : null, by: V[0] ? { v: FORMULA, lens: V[0].from, scale: V[0].scale, board: V[0].board, edition: V[0].edition } : { v: FORMULA } });
  Object.assign(m, accept(m, r, used)); return r3;
}
const offsetB = m => m.offsetB ?? m.offset; // end b on another depth than a
const oneLine = m => { delete m.a2; delete m.b2; delete m.lost; m.stereo = false; };
// What somebody typed, as a whole or not at all (NaN): 98.5, 98,5, 1,800 and Thai digits are numbers, "2x" is not 2.
function amount(text) {
  let t = String(text).trim().replace(/[๐-๙]/g, d => d.charCodeAt(0) - 0xE50); if (/^[1-9]\d{0,2}(,\d{3})+(\.\d*)?$/.test(t)) t = t.replace(/,/g, '');
  return /^(\d+([.,]\d*)?|[.,]\d+)$/.test(t) ? +t.replace(',', '.') : NaN;
}
// Sheets printed on different days need not have the same size: shot.scales = { sheet: scale }, filled in when the reference changes; shot.printScale is for all sheets not in it.
const scaleOf = (shot, board = shot.board) => shot.scales?.[board] ?? shot.printScale;
// A number that comes out different although nobody touched the line is not simply replaced: m.was keeps the old one, newest first, with how it was worked out and why it changed.
// why: 'app' = another release worked it out, 'scale' / 'lens' = the ruler or the lens was put right, 'sheet' = another sheet chosen as reference.
// One direction of a sheet measured with a ruler, best three times: readings that differ by more than SPREAD mm mean that one of them is wrong.
const SPREAD = 0.5;
function scaleFrom(readings, length) { // null = nothing that could be that length
  const good = readings.filter(v => v >= 0.8 * length && v <= 1.2 * length); if (!good.length || good.length < readings.length) return null;
  return { scale: median(good) / length, spread: Math.max(...good) - Math.min(...good) };
}
// 1 sigma of the print scale, as a fraction: a sheet nobody has measured (printed at full size, that is: "fit to page" takes off 3 to 6 %, so such a number is only one to go by, see unruled), the 100 mm line read with a ruler (it says nothing about the other direction), or both long sides of the big board.
const SCALE_ERR = { none: 0.005, line: 0.004, sides: 0.0017 };
const untold = scale => (scale === 1 ? SCALE_ERR.none : SCALE_ERR.line); // the releases before this one kept only the size: exactly as designed may as well mean that nobody measured it
const scaleErrOf = (shot, board = shot.board) => (shot.scales?.[board] != null ? shot.scaleErrs?.[board] ?? untold(shot.scales[board]) : shot.scaleErr ?? untold(shot.printScale));
const solveShot = shot => [shot, shot.second].map(s => { const v = s && solveView(s, shot.board, scaleOf(shot)); return v ? { ...v, blur: s.blur, flaw: s.flaw || (shot.level?.length && quality(s.markers, shot.board, b => scaleOf(shot, b), v).others.some(o => shot.level.includes(o.board) && o.differs) ? 'sheets' : undefined), scaleErr: scaleErrOf(shot), unruled: scaleErrOf(shot) >= SCALE_ERR.none, edition: shot.paper?.edition } : null; }); // the camera of each photo, null = reference sheet not in it
// the margin as shown: rounded up, and wide enough for the rounding of the length beside it
const spreadText = m => { const step = Math.abs(m.mm) < 1000 ? 10 : 1; return (Math.ceil((m.margin + Math.abs(Math.round(m.mm * step) / step - m.mm)) * 10 - 1e-6) / 10).toFixed(1); };
const lengthText = v => (Math.abs(v) < 1000 ? v.toFixed(1) : Math.round(v).toLocaleString('th-TH'));
// On the summary: no tenths behind a number that is only known to a few mm
const briefText = m => (m.margin < 2 ? [lengthText(m.mm), spreadText(m)] : [Math.round(m.mm).toLocaleString('th-TH'), String(Math.ceil(m.margin + Math.abs(Math.round(m.mm) - m.mm) - 1e-6))]);
const everyText = m => [lengthText(m.mm), spreadText(m), ...briefText(m)].join(); // all that any screen shows of it
const KEEP = 20; // old numbers of one line
function remeasure(shot, why = 'app') {
  const V = solveShot(shot);
  for (const m of shot.measures) {
    const { mm, margin, bad, by } = m; value(m, V); if (mm == null) continue; // it had no number before
    if (m.mm == null || everyText(m) !== everyText({ mm, margin })) m.was = [{ mm, margin, by, at: Date.now(), why }, ...(m.was || [])].slice(0, KEEP);
  }
  return V;
}

// The same thing measured in several rounds, each with its own photo. Middle value, because one round in which the animal stood crooked must not pull it along.
// out = rounds too far from the rest: more than 3 robust sigmas (1.4826 MAD) and more than 10 mm or 3%, the smallest difference that is more than an animal breathing and shifting its weight.
// With two rounds nobody can say which one is wrong: both stay and split is set. The margin never gets smaller than that of one round, because sheet, lens and habit are the same in all of them.
// ponytail: 10 mm / 3%, set it from repeated photos of the same animal once there are some.
const median = v => { const s = [...v].sort((a, b) => a - b), n = s.length >> 1; return s.length % 2 ? s[n] : (s[n - 1] + s[n]) / 2; };
function aggregateSessions(rounds) { // [{ mm, margin }], all of one pose and one kind of surface
  const good = rounds.map((r, i) => ({ ...r, i })).filter(r => r.mm != null); if (!good.length) return null;
  const mid = median(good.map(r => r.mm)), spread = 1.4826 * median(good.map(r => Math.abs(r.mm - mid))), far = Math.max(3 * spread, 10, 0.03 * mid), kept = good.length > 2 ? good.filter(r => Math.abs(r.mm - mid) <= far) : good;
  const mm = median(kept.map(r => r.mm)), chance = 1.4826 * median(kept.map(r => Math.abs(r.mm - mm))), split = good.length === 2 && Math.abs(good[0].mm - good[1].mm) > Math.max(10, 0.03 * mid);
  return { mm, margin: Math.hypot(median(kept.map(r => r.margin)), split ? Math.abs(good[0].mm - good[1].mm) / 2 : 2 * 1.2533 * chance / Math.sqrt(kept.length)), n: kept.length, out: good.filter(r => !kept.includes(r)).map(r => r.i), split };
}

// Boards in view, widest-spread corners first: the longer the baseline, the better the reference.
function boardsIn(markers) {
  const spread = {};
  for (const { id } of markers) if (MARKERS[id]) {
    const b = MARKERS[id].board, pts = boardPoints(markers, b).img;
    if (pts.length) spread[b] ??= Math.max(...pts.flatMap(p => pts.map(q => Math.hypot(p.x - q.x, p.y - q.y))));
  }
  return Object.keys(spread).sort((x, y) => spread[y] - spread[x]);
}

// Independent checks: how flat the sheet is, and how far every other board reads from its true size.
// error = by what share it looks larger than it is, sigma = how well that is known, differs = more than chance and more than two careful printings. That says the two do not fit together, not why: a sheet printed
// 1% too large and one 1% nearer to the camera look the same from one place. fine = small enough an error would show, 1% that is.
function quality(markers, board, scale, view) { // scale = print scale of a sheet by its name, view = what solveView() found for this board
  const pts = view?.pts || boardPoints(markers, board, scale(board)), H = view?.H || homography(pts.mm, pts.img), views = view ? plane(pts, view.cam, view.focalSigma)?.spread().corners || [] : [];
  const bendPx = fit(pts, H).bend;
  const others = boardsIn(markers).filter(b => b !== board).map(b => {
    const own = boardPoints(markers, b, scale(b)), n = own.mm.length, mid = v => v.reduce((s, p) => ({ x: s.x + p.x / n, y: s.y + p.y / n }), { x: 0, y: 0 }), c = mid(own.mm), size = own.mm.reduce((s, p) => s + (p.x - c.x) ** 2 + (p.y - c.y) ** 2, 0);
    const ratio = (H, img = own.img) => { const inv = invert(H), q = img.map(p => apply(inv, p)), d = mid(q); let u = 0, w = 0; own.mm.forEach((p, i) => { const [x, y, X, Y] = [p.x - c.x, p.y - c.y, q[i].x - d.x, q[i].y - d.y]; u += x * X + y * Y; w += x * Y - y * X; }); return Math.hypot(u, w) / size; }; // best turn, shift and size of the true outline onto what is seen
    const now = ratio(H), one = own.img.reduce((s, p, i) => s + ['x', 'y'].reduce((t, k) => { const im = own.img.slice(); im[i] = { ...p, [k]: p[k] + CORNER_SIGMA }; return t + (ratio(H, im) - now) ** 2; }, 0), 0), sigma = Math.sqrt(one + views.reduce((s, w) => s + (w.gain || 1) * (ratio(w.H) - now) ** 2, 0));
    return { board: b, error: now - 1, sigma, differs: Math.abs(now - 1) > Math.max(0.005, 2 * sigma), fine: sigma < 0.0035 };
  });
  return { bendPx, others };
}

// The other sheets seen from two places: how far each really stands in front of the reference (mm) and how large it really is, which one photo cannot tell apart.
function otherSheets(photos, V, scaleBy) {
  return boardsIn(photos[0].markers).filter(b => b !== V[0].board).flatMap(b => {
    const [p, q] = photos.map(s => boardPoints(s.markers.filter(m => photos.every(o => o.markers.some(k => k.id === m.id))).sort((m, k) => m.id - k.id), b, scaleBy(b))); if (!p.img.length) return [];
    const X = p.img.map((s, i) => { const m = meet(V[0].pose.eye, sight(V[0].pose, V[0].cam, s), V[1].pose.eye, sight(V[1].pose, V[1].cam, q.img[i])); return m.p.map((v, k) => (v + m.q[k]) / 2); }), wide = v => { const c = v[0].map((_, k) => v.reduce((s, x) => s + x[k], 0) / v.length); return Math.sqrt(v.reduce((s, x) => s + x.reduce((t, a, k) => t + (a - c[k]) ** 2, 0), 0)); };
    return [{ board: b, nearer: -X.reduce((s, x) => s + x[2], 0) / X.length, error: wide(X) / wide(p.mm.map(({ x, y }) => [x, y])) - 1 }];
  });
}

// Is the printed sheet flat? photos = three or more of the sheet alone from different sides. Every corner is placed in space from each two of them; what is left after the best plane is how far it stands out (mm).
// null = not enough to go by. lift = the largest, id = the marker that has it, sure = how much of that may be noise.
const FLAT = 1; // mm; a corner 5 mm up reads 1.3 to 2.6, because the camera positions come from the same bent sheet, a flat one 0.2 with sharp corners (dev/quality.cjs, health)
function boardHealth(photos, board, scale) {
  const whole = photos.filter(p => new Set(p.markers.filter(m => MARKERS[m.id].board === board).map(m => m.id)).size === onBoard(board)), sets = whole.map(p => ({ v: solveView(p, board, scale), img: boardPoints([...p.markers].sort((a, b) => a.id - b.id), board, scale) })).filter(s => s.v);
  const found = []; for (let i = 0; i < sets.length; i++) for (let j = 0; j < i; j++) { const [a, b] = [sets[i], sets[j]]; if (apart(a.v, b.v) < 15) continue; found.push(a.img.img.map((p, k) => { const m = meet(a.v.pose.eye, sight(a.v.pose, a.v.cam, p), b.v.pose.eye, sight(b.v.pose, b.v.cam, b.img.img[k])); return m.p.map((v, n) => (v + m.q[n]) / 2); })); }
  if (sets.length < 3 || found.length < 3) return null;
  const n = found[0].length, ids = [...new Set(whole[0].markers.filter(m => MARKERS[m.id].board === board).map(m => m.id))].sort((a, b) => a - b), at = Array.from({ length: n }, (_, k) => [0, 1, 2].map(i => median(found.map(f => f[k][i])))), mid = [0, 1, 2].map(i => at.reduce((s, p) => s + p[i], 0) / n);
  let xx = 0, yy = 0, xy = 0, xz = 0, yz = 0; for (const p of at) { const [x, y, z] = p.map((v, i) => v - mid[i]); xx += x * x; yy += y * y; xy += x * y; xz += x * z; yz += y * z; } const det = xx * yy - xy * xy, gx = (xz * yy - yz * xy) / det, gy = (yz * xx - xz * xy) / det;
  const out = at.map(p => -(p[2] - mid[2] - gx * (p[0] - mid[0]) - gy * (p[1] - mid[1]))), most = out.reduce((b, v, i) => (Math.abs(v) > Math.abs(out[b]) ? i : b), 0); return { lift: Math.abs(out[most]), id: ids[most >> 2], flat: Math.abs(out[most]) <= FLAT, photos: sets.length };
}

// Which camera of the phone a picture of the in-app camera comes from: its name, the size of the picture (another size may be another part of the sensor) and the zoom. A typed camera distance is reused only for the same key.
const lensKey = ({ label, w, h, zoom }) => `${label || 'camera'} ${Math.min(w, h)}x${Math.max(w, h)}${zoom && Math.abs(zoom - 1) > 0.005 ? ' z' + zoom.toFixed(2) : ''}`;
// What a JPEG says about itself: f35 = FocalLengthIn35mmFilm, w x h = the size it was taken at, zoom = how far the camera enlarged the middle itself, by = the program that saved it. Null when it says nothing.
function exif(buf) {
  try {
    const d = new DataView(buf);
    if (d.getUint16(0) !== 0xFFD8) return null;
    for (let o = 2; o + 4 < d.byteLength && d.getUint8(o) === 0xFF; o += 2 + d.getUint16(o + 2)) {
      if (d.getUint8(o + 1) !== 0xE1 || d.getUint32(o + 4) !== 0x45786966) continue;
      const t = o + 10, le = d.getUint16(t) === 0x4949;
      const find = (ifd, tag) => { for (let i = 0, n = d.getUint16(t + ifd, le); i < n; i++) { const e = t + ifd + 2 + i * 12; if (d.getUint16(e, le) === tag) return e + 8; } }, number = at => (at ? (d.getUint16(at - 6, le) === 3 ? d.getUint16(at, le) : d.getUint32(at, le)) || null : null);
      const main = d.getUint32(t + 4, le), at = find(main, 0x8769), sub = at && d.getUint32(at, le), near = sub && find(sub, 0xA404), part = near && t + d.getUint32(near, le), soft = find(main, 0x131), long = soft ? d.getUint32(soft - 4, le) : 0, text = long > 4 ? t + d.getUint32(soft, le) : soft;
      return { f35: sub ? number(find(sub, 0xA405)) : null, w: sub ? number(find(sub, 0xA002)) : null, h: sub ? number(find(sub, 0xA003)) : null, zoom: (part && d.getUint32(part, le) / d.getUint32(part + 4, le)) || 1, by: String.fromCharCode(...new Uint8Array(buf, long ? text : 0, Math.min(long, 60))).replace(/\0.*/s, '') };
    }
  } catch { /* truncated or odd EXIF: caller falls back to a default focal length */ }
  return null;
}
// Is this picture as the camera took it? 'whole' = yes: a size an iPhone takes, and nothing in the file speaks against it. 'other' = yes, by one of the other cameras: its file has to say so itself, and that nothing was
// enlarged, because not every phone puts its zoom into the focal length. 'cut' = certainly not: it was taken in another shape. '' = cannot be told: another size, or saved by
// a program that can crop. Only a whole picture has its middle where the lens looks and a focal length that is still true. Turned pictures are fine: sides are compared by length.
function origin(info, w, h) {
  const long = v => [...v].sort((a, b) => b - a), now = long([w, h]), then = info?.w && info.h ? long([info.w, info.h]) : null;
  if (then && Math.abs(now[0] / now[1] / (then[0] / then[1]) - 1) > 0.005) return 'cut';
  const same = then && String(then) === String(now), size = WHOLE.includes(String(now)) && (!then || same) ? 'whole' : OTHERS.includes(String(now)) && same && info.f35 && Math.abs(info.zoom - 1) < 0.005 ? 'other' : '';
  return size && !/photoshop|lightroom|snapseed|picsart|gimp|canva|photoroom|vsco|pixelmator|affinity|facetune|meitu|b612|instagram/i.test(info?.by || '') ? size : '';
}

// The same spot in the other photo, or null when that cannot be said for sure. from, to = (x, y) => brightness in the photo that has the spot and in the other one, V, W = their camera solutions, p = the spot.
// It can only lie on the line of sight of p as the other photo sees it. Step by step along that line a small square around p, bent the way a surface at that depth would look from there, is compared with what is really there.
// Sure = it looks alike, nowhere else on the line does (not fur or a pattern that repeats), and searching back from there leads to p again.
function sameSpot(from, to, V, W, p, back = true) {
  const R = 10, grid = []; for (let y = -R; y <= R; y += 2) for (let x = -R; x <= R; x += 2) grid.push([x, y]);
  const level = v => { const m = v.reduce((s, x) => s + x, 0) / v.length, l = Math.sqrt(v.reduce((s, x) => s + (x - m) ** 2, 0)); return { l, v: v.map(x => (x - m) / l) }; }, own = level(grid.map(([x, y]) => from(p.x + x, p.y + y))); if (!(own.l / Math.sqrt(grid.length) > 6)) return null;
  const eye = V.pose.eye, ray = q => sight(V.pose, V.cam, q), d = ray(p), reach = -eye[2] / d[2], see = k => { const z = eye[2] + d[2] * reach * k, hit = q => { const r = ray(q), s = (z - eye[2]) / r[2]; return project(W.pose, W.cam, eye.map((v, i) => v + r[i] * s)); }, c = hit(p), a = hit({ x: p.x + R, y: p.y }), b = hit({ x: p.x, y: p.y + R }); return { c, a: [(a.x - c.x) / R, (a.y - c.y) / R], b: [(b.x - c.x) / R, (b.y - c.y) / R] }; };
  const [first, last] = [0.6, 1.3].map(k => see(k).c), L = Math.hypot(last.x - first.x, last.y - first.y), ux = (last.x - first.x) / L, uy = (last.y - first.y) / L, n = Math.min(4000, Math.ceil(1.5 * L)); if (!(n > 10)) return null;
  const like = ({ c, a, b }, along, across, wide) => { const x0 = c.x + ux * along - uy * across, y0 = c.y + uy * along + ux * across; let s = 0, t = 0, u = 0; for (let i = 0; i < grid.length; i++) { let [x, y] = grid[i]; [x, y] = [a[0] * x + b[0] * y, a[1] * x + b[1] * y]; const g = (wide - 1) * (x * ux + y * uy), v = to(x0 + x + g * ux, y0 + y + g * uy); s += v; t += v * v; u += v * own.v[i]; } return u / Math.sqrt(t - s * s / grid.length); }; // wide: a surface that turns away looks narrower from there, or wider
  const line = Array.from({ length: n + 1 }, (_, i) => { const at = see(0.6 + 0.7 * i / n); let best = { s: -1, at }; for (const across of [-1.5, 0, 1.5]) for (const wide of [0.78, 1, 1.28]) { const s = like(at, 0, across, wide); if (s > best.s) best = { s, at, across, wide }; } return best; });
  let top = line.reduce((a, b) => (b.s > a.s ? b : a)); const far = Math.max(-1, ...line.filter(q => Math.hypot(q.at.c.x - top.at.c.x, q.at.c.y - top.at.c.y) > 6).map(q => q.s)); if (!(top.s > 0.8 && far < top.s - 0.12)) return null;
  let along = 0; for (const step of [1, 0.5, 0.25, 0.12]) for (let moved = true; moved;) { moved = false; for (const [x, y, w] of [[step, 0, 1], [-step, 0, 1], [0, step, 1], [0, -step, 1], [0, 0, 1 + step / 10], [0, 0, 1 - step / 10]]) { const s = like(top.at, along + x, top.across + y, top.wide * w); if (s > top.s + 1e-6 && Math.abs(along + x) < 4 && Math.abs(top.across + y) < 3) { top = { ...top, s, across: top.across + y, wide: top.wide * w }; along += x; moved = true; } } }
  const { c } = top.at, q = { x: c.x + ux * along - uy * top.across, y: c.y + uy * along + ux * top.across }; if (!(top.s > 0.88) || Math.max(like(top.at, along - 3, top.across, top.wide), like(top.at, along + 3, top.across, top.wide)) > top.s - 0.05) return null;
  if (back) { const r = sameSpot(to, from, W, V, q, false); if (!r || Math.hypot(r.x - p.x, r.y - p.y) > 1.5) return null; } return q;
}

// Brightness between the pixels of a picture, NaN outside.
const reader = ({ data, width, height }) => (x, y) => { x -= 0.5; y -= 0.5; const i = Math.floor(x), j = Math.floor(y), u = x - i, v = y - j, k = j * width + i; return i < 0 || j < 0 || i + 1 >= width || j + 1 >= height ? NaN : (data[k] * (1 - u) + data[k + 1] * u) * (1 - v) + (data[k + width] * (1 - u) + data[k + width + 1] * u) * v; };
// The clearest edge near a spot, for the person to take or leave: { x, y } or null when there is none worth offering. It lies straight across the edge from the spot, never along it. r = how far to look, in pixels.
// Offered only when one direction rules (not fur), one step stands out from all others within reach (not stripes) and it is not cut off by the end of the search.
function suggestEdge(grey, p, r) {
  const at = reader(grey); let xx = 0, yy = 0, xy = 0; for (let y = -r; y <= r; y++) for (let x = -r; x <= r; x++) { if (x * x + y * y > r * r) continue; const gx = at(p.x + x + 1, p.y + y) - at(p.x + x - 1, p.y + y), gy = at(p.x + x, p.y + y + 1) - at(p.x + x, p.y + y - 1); if (!Number.isFinite(gx + gy)) return null; xx += gx * gx; yy += gy * gy; xy += gx * gy; }
  const clear = Math.hypot(xx - yy, 2 * xy) / (xx + yy || 1), way = Math.atan2(2 * xy, xx - yy) / 2, nx = Math.cos(way), ny = Math.sin(way); if (!(clear > 0.55)) return null;
  const step = 0.5, n = Math.round(r / step), side = Math.max(2, Math.round(r / 3)), line = Array.from({ length: 2 * n + 5 }, (_, i) => { const t = (i - n - 2) * step; let s = 0; for (let u = -side; u <= side; u++) s += at(p.x + nx * t - ny * u, p.y + ny * t + nx * u); return s / (2 * side + 1); });
  const rise = line.slice(4).map((v, i) => Math.abs(v - line[i])); let best = 0; rise.forEach((v, i) => { if (v > rise[best]) best = i; }); // rise[i]: over 2 px around (i - n) * step
  if (!(best > 1 && best < rise.length - 2 && rise[best] > 14)) return null;
  const mean = [...rise].sort((a, b) => a - b)[rise.length >> 1]; if (rise.some((v, i) => Math.abs(i - best) * step > 3 && v > 0.55 * rise[best]) || rise[best] < 4 * mean) return null;
  const [a, b, c] = [rise[best - 1], rise[best], rise[best + 1]], t = (best - n + (a - c) / (2 * (a - 2 * b + c) || 1)) * step; return { x: p.x + nx * t, y: p.y + ny * t };
}

// A picture stores brightness the way eyes see it. Blur mixes light, so where a side lies has to be asked of the light: LIGHT[stored value], and shade() the other way round.
const LIGHT = Float64Array.from({ length: 256 }, (_, i) => 255 * (i / 255 <= 0.04045 ? i / 255 / 12.92 : ((i / 255 + 0.055) / 1.055) ** 2.4)), shade = l => 255 * (l / 255 <= 0.0031308 ? l / 255 * 12.92 : 1.055 * (l / 255) ** (1 / 2.4) - 0.055);
// What the picture says along the four sides of one marker. grey = { data, width, height }, one byte a pixel; corners in canvas coordinates (pixel centre = +0.5), near the real ones.
// Each side is crossed some 40 times. Where black turns to white is the balance point of the change, which blur does not move; a line through these points, without the ones that do not fit, is a side,
// and two sides meet in a corner. blur = pixels from 10% to 90% of the change, white = its level on the darkest side, black = the level that a tenth of the crossings exceed: light seldom shines on a whole marker.
function markerEdges({ data, width, height }, corners) {
  const at = (x, y) => { x -= 0.5; y -= 0.5; const i = Math.floor(x), j = Math.floor(y), u = x - i, v = y - j, k = j * width + i; return i < 0 || j < 0 || i + 1 >= width || j + 1 >= height ? NaN : (LIGHT[data[k]] * (1 - u) + LIGHT[data[k + 1]] * u) * (1 - v) + (LIGHT[data[k + width]] * (1 - u) + LIGHT[data[k + width + 1]] * u) * v; };
  const mid = corners.reduce((s, p) => ({ x: s.x + p.x / 4, y: s.y + p.y / 4 }), { x: 0, y: 0 }), lines = [], rises = [], blacks = [], whites = [];
  for (let i = 0; i < 4; i++) {
    const p = corners[i], q = corners[(i + 1) % 4], L = Math.hypot(q.x - p.x, q.y - p.y), ux = (q.x - p.x) / L, uy = (q.y - p.y) / L, out = uy * (mid.x - p.x) - ux * (mid.y - p.y) > 0 ? -1 : 1, nx = uy * out, ny = -ux * out;
    const R = Math.max(2, Math.min(8, L / 6 * 0.75)), n = Math.max(8, Math.min(40, Math.round(L / 3))), step = 0.25, m = Math.round(2 * R / step) + 1, spots = [], sum = new Float64Array(m), levels = []; let used = 0; // R: the black border and the white one around it are one cell wide
    for (let k = 0; k < n; k++) {
      const t = L * (0.08 + 0.84 * k / (n - 1)), v = Array.from({ length: m }, (_, j) => at(p.x + ux * t + nx * (j * step - R), p.y + uy * t + ny * (j * step - R))), few = Math.max(2, Math.round(m * 0.12)), black = v.slice(0, few).reduce((s, x) => s + x, 0) / few, white = v.slice(-few).reduce((s, x) => s + x, 0) / few;
      if (black >= 0) blacks.push(black); if (!(shade(white) - shade(black) > 15)) continue;
      spots.push([t, R - v.reduce((s, x) => s + Math.min(1.2, Math.max(-0.2, (x - black) / (white - black))), 0) * step + step / 2]); v.forEach((x, j) => { sum[j] += (x - black) / (white - black); }); used++; levels.push(white);
    }
    if (spots.length < 6) return null; whites.push(median(levels));
    let keep = spots, a = 0, b = 0; for (let round = 0; round < 4; round++) {
      const c = keep.length, mt = keep.reduce((s, [t]) => s + t, 0) / c, mo = keep.reduce((s, [, o]) => s + o, 0) / c; b = keep.reduce((s, [t, o]) => s + (t - mt) * (o - mo), 0) / keep.reduce((s, [t]) => s + (t - mt) ** 2, 0); a = mo - b * mt;
      const off = spots.map(([t, o]) => Math.abs(o - a - b * t)), lim = Math.max(0.1, 3 * 1.4826 * median(off)), next = spots.filter((_, j) => off[j] <= lim); if (next.length < 6 || next.length === keep.length) break; keep = next;
    }
    lines.push([0, L].map(t => ({ x: p.x + ux * t + nx * (a + b * t), y: p.y + uy * t + ny * (a + b * t) })));
    const where = level => { const j = sum.findIndex(x => x / used >= level); return j < 1 ? 0 : j - 1 + (level * used - sum[j - 1]) / (sum[j] - sum[j - 1] || 1); }; rises.push((where(0.9) - where(0.1)) * step);
  }
  const meet = ([p, q], [r, s]) => { const d = (q.x - p.x) * (s.y - r.y) - (q.y - p.y) * (s.x - r.x), t = ((r.x - p.x) * (s.y - r.y) - (r.y - p.y) * (s.x - r.x)) / d; return { x: p.x + t * (q.x - p.x), y: p.y + t * (q.y - p.y) }; };
  return { corners: [0, 1, 2, 3].map(i => meet(lines[(i + 3) % 4], lines[i])), blur: median(rises), black: shade(blacks.sort((a, b) => a - b)[Math.floor(blacks.length * 0.9)]), white: shade(Math.min(...whites)) };
}

// How a camera turns light into stored values is not quite LIGHT, and ink spreads on paper: all markers of a picture then look the same few tenths of a pixel too large or too small. A sheet with three markers or more says how
// much, because how far apart they stand does not change with it. evenOut() moves every side by that much; more than half a pixel and 0.4 mm on 50 mm is no such thing and is left alone, for fit() to report.
const grown = (corners, by) => corners.map((p, i) => [3, 1].reduce((q, k) => { const o = corners[(i + k) % 4], l = Math.hypot(p.x - o.x, p.y - o.y); return { x: q.x + by * (p.x - o.x) / l, y: q.y + by * (p.y - o.y) / l }; }, p));
function evenOut(markers) {
  const all = [...new Set(markers.map(m => MARKERS[m.id].board))].map(b => markers.filter(m => MARKERS[m.id].board === b)).filter(v => v.length >= 3); let up = 0, down = 0;
  for (const v of all) {
    const miss = by => { const { mm, img } = boardPoints(v.map(m => ({ ...m, corners: grown(m.corners, by) })), MARKERS[v[0].id].board), H = homography(mm, img); return H && mm.flatMap((p, i) => { const q = apply(H, p); return [q.x - img[i].x, q.y - img[i].y]; }); }, r = miss(0), s = miss(1); if (!r || !s) continue;
    r.forEach((x, i) => { up -= x * (s[i] - x); down += (s[i] - x) ** 2; });
  }
  const by = down ? up / down : 0; return Math.abs(by) > 0.5 + 0.008 * Math.max(0, ...all.flat().map(({ corners: [p, q] }) => Math.hypot(p.x - q.x, p.y - q.y))) ? markers : markers.map(m => ({ ...m, corners: grown(m.corners, by) }));
}

// One byte a pixel instead of four. A 12 MP photo is 50 MB in colour, and the phone has to hold the photo itself at the same time.
function toGrey(rgba, out = new Uint8Array(rgba.length / 4), from = 0) { for (let i = 0, k = from; i < rgba.length; i += 4, k++) out[k] = (rgba[i] * 77 + rgba[i + 1] * 150 + rgba[i + 2] * 29 + 128) >> 8; return out; }
// Is the picture itself good enough? null, or what is wrong with it: 'blur' = more than 4.2 px from black to white at the sides of a marker, 'dark' = too little light on the sheet or most of the picture black,
// 'bright' = light shining on the sheet washes the black out, or most of the picture is burnt out. found = markers with what markerEdges() saw.
function assessImage({ data }, found) {
  let low = 0, high = 0, n = 0; for (let i = 0; i < data.length; i += 37) { n++; if (data[i] <= 6) low++; else if (data[i] >= 252) high++; }
  const seen = found.filter(m => m.blur != null), any = f => seen.some(f);
  return any(m => m.white < 85 || m.white - m.black < 55) || low > 0.6 * n ? 'dark' : any(m => m.black > 105) || high > 0.5 * n ? 'bright' : seen.length && median(seen.map(m => m.blur)) > 4.2 ? 'blur' : null;
}
// image: { data, width, height }, one byte a pixel or RGBA. Corners come back in canvas coordinates (pixel centre = +0.5).
function detectMarkers(cv, image) {
  const { width, height } = image, plain = { data: image.data.length === width * height ? image.data : toGrey(image.data), width, height }, grey = new cv.Mat(height, width, cv.CV_8U), corners = new cv.MatVector(), ids = new cv.Mat(), rejected = new cv.MatVector();
  const dict = cv.getPredefinedDictionary(cv.DICT_4X4_50), par = new cv.aruco_DetectorParameters(), ref = new cv.aruco_RefineParameters(10, 3, true);
  par.cornerRefinementMethod = 1; par.cornerRefinementWinSize = 9; par.relativeCornerRefinmentWinSize = 0.5; // CORNER_REFINE_SUBPIX, best of the settings tried in dev/test.cjs
  par.minMarkerPerimeterRate = 0.015;
  par.errorCorrectionRate = 0; // exact codes only: 4x4 codes are short, and a false marker would be a false scale
  const det = new cv.aruco_ArucoDetector(dict, par, ref);
  try {
    const out = [];
    // White runs into black where a picture is soft, and in stored shades more so than in light: small cells close up. So when a sheet comes out incomplete, the picture is looked at a second time as light.
    // In simulation that reads 119 instead of 82 of 120 markers of 35-60 px in soft pictures (dev/pixels.cjs, soft).
    for (const light of [false, true]) if (!light || !out.length || boardsIn(out).some(b => new Set(out.filter(m => MARKERS[m.id].board === b).map(m => m.id)).size < onBoard(b))) {
      grey.data.set(light ? plain.data.map(v => LIGHT[v]) : plain.data);
      det.detectMarkers(grey, corners, ids, rejected); const had = new Set(out.map(m => m.id));
      for (let i = 0; i < ids.rows; i++) {
        const c = corners.get(i), f = c.data32F;
        if (MARKERS[ids.data32S[i]] && !had.has(ids.data32S[i])) {
          const near = [0, 2, 4, 6].map(k => ({ x: f[k] + 0.5, y: f[k + 1] + 0.5 })), side = Math.hypot(near[0].x - near[2].x, near[0].y - near[2].y) / 1.414, e = markerEdges(plain, near), fine = e && e.corners.every((p, k) => Math.hypot(p.x - near[k].x, p.y - near[k].y) < Math.max(2.5, 0.03 * side)); // sides that lead elsewhere were not the sides; in a soft picture the first corners are 1.5 px too far in
          out.push({ id: ids.data32S[i], corners: fine ? e.corners : near, ...(e && { blur: e.blur, black: e.black, white: e.white }) });
        }
        c.delete();
      }
    }
    return evenOut(out);
  } finally { [grey, corners, ids, rejected, dict, par, ref, det].forEach(o => o.delete()); }
}

if (typeof module === 'object') module.exports = { median, lengthText, spreadText, briefText, KEEP, perAxis, SPREAD, scaleFrom, SCALE_ERR, scaleErrOf, solveShot, accept, FORMULA, PASS, aggregateSessions, offsetB, amount, scaleOf, oneLine, offsetErr, weak, MARKERS, onBoard, boardName, dot, unit, planeCorners, homography, apply, invert, mul, focalFrom35, boardPoints, pose, viewPose, posed, plane, sift, chance, isWhole, WHOLE, focalErr, LENS_SURE, LENS_GUESS, sight, project, meet, apart, lensDistance, focalAt, solveView, shiftPlane, measure, measure3d, value, remeasure, boardsIn, quality, otherSheets, boardHealth, lensKey, exif, origin, suggestEdge, reader, sameSpot, alike, evenOut, detectMarkers, markerEdges, toGrey, assessImage, LIGHT, shade };
