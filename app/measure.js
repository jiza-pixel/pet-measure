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

// markers: [{id, corners:[4 points]}] -> image points and plane points of one board.
// An ID seen twice (a second sheet, a mirror) says nothing about which one is real, so both are left out.
function boardPoints(markers, board, printScale = 1) {
  const img = [], mm = [], ids = []; // four corners per id
  for (const m of markers) if (MARKERS[m.id]?.board === board && markers.filter(o => o.id === m.id).length === 1) {
    img.push(...m.corners);
    mm.push(...planeCorners(MARKERS[m.id]).map(p => ({ x: p.x * printScale, y: p.y * printScale }))); ids.push(m.id);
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
function plane(pts, cam, focalSigma = 0) {
  const { sigma } = fit(pts), best = cam.prior && posed(pts, cam.prior, sigma); if (best) return best;
  const H = homography(pts.mm, pts.img); if (!H) return null;
  return { H, cam, spread: () => ({ lens: [{ H, cam: { ...cam, f: cam.f * (1 + focalSigma) } }], corners: pts.img.flatMap((p, i) => ['x', 'y'].map(k => { const im = pts.img.slice(); im[i] = { ...p, [k]: p[k] + sigma }; return { H: homography(pts.mm, im) || H.map(() => NaN), cam }; })) }) };
}

// Length A-B in mm plus a 95% margin propagated from corner and finger placement noise and, where the lens matters
// (offset lines), from the focal length: focalSigma is its 1-sigma uncertainty as a fraction.
// offsetErr = how many mm the offset may be wrong either way. The length changes in a straight line with the offset, so one end of that
// range tells both; byOffset is that change. The margin is never smaller. bySheet is the part of the margin that comes from the sheet as the photo shows it. It does NOT include two ends lying at different depths.
function measure(pts, cam, a, b, offset = 0, focalSigma = 0, offsetErr = 0) {
  const best = plane(pts, cam, focalSigma), len = (view, A, B, o = offset) => {
    if (!view) return NaN;
    const inv = invert(shiftPlane(view.H, view.cam, o)), p = apply(inv, A), q = apply(inv, B), side = c => inv[6] * c.x + inv[7] * c.y + inv[8], here = side(pts.img[0]);
    return side(A) * here > 0 && side(B) * here > 0 ? Math.hypot(p.x - q.x, p.y - q.y) : NaN; // beyond the horizon of the sheet's plane there is nothing to measure
  };
  const mm = len(best, a, b);
  const { corners, lens } = best ? best.spread() : { corners: [], lens: [] }, off = views => views.reduce((s, w) => s + (w.gain || 1) * (len(w, a, b) - mm) ** 2, 0), bump = (p, k, e) => ({ ...p, [k]: p[k] + e });
  // 10 mm count for more the nearer the camera was, and how near depends on the lens. 2 sigma of the lens
  // (where the corners were asked: of what they leave open) for that change alone. And a phone's lens is wrong by the same amount in every photo, and somebody's
  // eye for the offset may be too: nothing evens out. So the margin reaches at least as far as both wrong together, the offset by offsetErr and the lens by 1.5 sigma, which for the
  // in-app camera is all of 24 to 34 mm, and on top of that what chance does to corners and spots (own): 1.65 sigma of the spots, 95% one way, and 3 of the sheet, because
  // far from the markers its sigma hangs on how it happened to be read and may come out at half of what it is.
  const doubt = best?.cam.prior ? Math.sqrt(corners.reduce((s, w) => s + (w.gain || 1) * (w.cam.f / best.cam.f - 1) ** 2, 0)) : focalSigma, wide = by => best && { H: best.H, cam: { ...best.cam, f: best.cam.f * Math.max(0.5, 1 + by * doubt) } };
  const byOffset = Math.abs(len(wide(-2), a, b, offset - offsetErr) - len(wide(-2), a, b)), reach = Math.max(...[-1.5, 1.5].flatMap(by => [-1, 1].map(e => Math.abs(len(wide(by), a, b, offset + e * offsetErr) - mm)))), ref = off(corners);
  let v = off(lens);
  for (const k of ['x', 'y']) v += (len(best, bump(a, k, a.s || 1), b) - mm) ** 2 + (len(best, a, bump(b, k, b.s || 1)) - mm) ** 2;
  const own = 2.7 * (v - off(lens)) + 9 * off(corners.map(w => ({ ...w, cam: best.cam })));
  return { mm, margin: Math.max(Math.hypot(2 * Math.sqrt(v + ref), byOffset), reach + Math.sqrt(own)), byOffset, bySheet: 2 * Math.sqrt(ref) };
}

// ---------- two photos: the same spot seen from two places gives its position in 3D, no shared plane needed ----------
// view = { pts, cam } of one photo; board space is millimetres with z pointing away from the camera.
const posture = ({ H, cam }) => ({ ...pose(H, cam), cam }), viewPose = ({ pts, cam }) => { const p = plane(pts, cam); return p && posture(p); };
const sight = (P, { f, cx, cy }, p) => { const v = [(p.x - cx) / f, (p.y - cy) / f, 1]; return unit(P.axes.map(a => dot(a, v))); };
const project = (P, { f, cx, cy }, X) => { const [x, y, z] = [0, 1, 2].map(i => P.axes[0][i] * X[0] + P.axes[1][i] * X[1] + P.axes[2][i] * X[2] + P.t[i]); return { x: f * x / z + cx, y: f * y / z + cy }; };

// Middle of the printed board, whichever of its markers happen to be visible.
const centreOf = (board, scale) => { const c = Object.values(MARKERS).filter(m => m.board === board).flatMap(planeCorners); return ['x', 'y'].map(k => scale * c.reduce((s, p) => s + p[k], 0) / c.length); };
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
const CROPPED = 0.06; // share of the long side by which the middle of a cropped picture may be off; with a typed camera distance that is all there is to go by
function solveView(photo, board, printScale) { // null when the board is not in the photo
  const seen = boardPoints(photo.markers, board, printScale); if (!seen.img.length) return null;
  const size = Math.hypot(photo.w, photo.h) / 5040, pts = sift(seen, Math.max(1, 1.5 * size)), H = homography(pts.mm, pts.img), depth = H && pts.mm.map(p => H[6] * p.x + H[7] * p.y + H[8]);
  const live = photo.source === 'live', { bend, sigma } = fit(pts, H), whole = isWhole(photo), focalSigma = photo.known ? Math.hypot(whole || photo.source === 'live' ? 0.02 : 0.04, photo.known === 2 ? LENS_SURE : photo.taped && photo.taped.board !== board ? photo.focalErr || 0 : 0) : photo.f35 ? 0.01 : live ? LENS_GUESS : LENS_UNKNOWN, given = { f: photo.f, cx: photo.w / 2, cy: photo.h / 2 };
  if (!H || !depth.every(w => w * depth[0] > 0) || !(pose(H, given).distance > 0)) return null; // corners no camera could have seen: on one line, crossed over, mirrored
  // The lens helps to find the plane when the picture is as the camera took it, or when the camera distance was typed in. After cropping, neither the lens in
  // the file nor the middle is right, and a line on the sheet's plane, which needs neither, would be spoilt. When the corners flatly deny the lens (a chance of 1 in 10,000 or less), it is not used either,
  // and offset lines, which cannot do without one, wait for a typed distance (files) or get the margin of a guess.
  const prior = { ...given, sf: focalSigma, sc: live ? 0.01 : whole ? 0.005 : CROPPED }, tight = (live || photo.known || (whole && photo.f35)) && posed(pts, prior, sigma), denied = tight && !(tight.cost - bend ** 2 * pts.img.length / sigma ** 2 < 25), { H: best, cam } = tight && !denied ? tight : { H, cam: given };
  // guessed = an imported photo that says nothing about its lens (1x or 5x look the same), or something that no longer holds because the picture was cropped. known = worked out from a measured camera distance
  return { board, pts, H: best, cam, pose: pose(best, cam), centre: centreOf(board, printScale), bend, bent: !!pts.torn || bend > Math.max(1.5, 2.5 * size), guessed: photo.source === 'file' && !photo.known && (denied || !(photo.f35 && whole)), focalSigma: denied ? Math.max(focalSigma, LENS_GUESS) : focalSigma };
}
// As large as an iPhone saves its photos. photo.whole is noted when a photo comes in, because larger ones are made smaller, cropped or not; without it only the smallest size can be told.
const WHOLE = [[4032, 3024], [5712, 4284], [8064, 6048]].map(String), isWhole = ({ w, h, whole }) => whole ?? WHOLE[0] === String([Math.max(w, h), Math.min(w, h)]);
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
  return { at: p.map((v, i) => (v + q[i]) / 2), gap: dot(w, unit(cross(d1, d2))), ahead: s > 0 && t > 0, angle: Math.acos(Math.min(1, Math.abs(b))) * 180 / Math.PI };
}

// Length between two spots marked in both photos (a, b in the first, a2, b2 in the second), with the same 95% margin as
// measure() plus the uncertainty of each focal length (view.focalSigma, a fraction).
// The margin also holds that a spot on fur is never found again exactly in photo 2; such a slip along the line of sight shows nowhere else.
// One phone has the same wrong lens in both photos, so the two do not even out but add up: the margin takes them the way measure() takes the lens.
// ponytail: 2 mm, set it from real photos once there are some.
const SAME_SPOT = 2;
// bad says why the pair must not be used: 'angle' = photos taken from nearly the same place, 'gap' = not the same spot in both.
function measure3d(v1, v2, m) {
  const best = [v1, v2].map(v => plane(v.pts, v.cam, v.focalSigma || 0.01)); if (!best[0] || !best[1]) return null;
  const [P, Q] = best.map(posture), solve = (P, Q, m) => {
    const A = meet(P.eye, sight(P, P.cam, m.a), Q.eye, sight(Q, Q.cam, m.a2)), B = meet(P.eye, sight(P, P.cam, m.b), Q.eye, sight(Q, Q.cam, m.b2));
    return { mm: Math.hypot(...A.at.map((v, i) => v - B.at[i])), a: A.at, b: B.at, gaps: [A.gap, B.gap], ahead: A.ahead && B.ahead, angle: Math.min(A.angle, B.angle) };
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
  return { ...base, gap: Math.max(...base.gaps.map(Math.abs)), margin: Math.max(2 * Math.sqrt(v), 1.5 * Math.abs(both) + Math.sqrt(9 * Math.max(0, sheets - alone) + 2.7 * (v - sheets))), bySheet: 2 * Math.sqrt(ref), bad: !(base.angle >= 10) ? 'angle' : !base.ahead || miss.includes(true) ? 'gap' : null };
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
// Works out one line from its marked spots. A result that must not be used gets no number, only the reason in m.bad:
// 'second' = marked in two photos but photo 2 no longer fits (never fall back to one photo in silence), 'ends' = not placed yet, 'sheet' = bent or shifted, 'moved' = its offset was given for another sheet (m.sheet, set when the reference changes), 'lens' = needs a lens nobody knows, 'offset' = beyond the camera, 'gap' / 'angle' = see measure3d(), 'weak' = see weak().
function value(m, V) {
  // lost = once measured from two photos, spots of photo 2 gone (retaken: set by onePhoto, whatever sheet was chosen then; or a record of the first release): no number until they are marked again.
  // Only the person can turn it into a one-photo line (oneLine); it stays on the line and counts whenever the pair is not complete.
  if (m.stereo === true && !m.a2 && !m.b2) m.lost = true;
  const pair = !!(V[0] && V[1] && m.a2 && m.b2), used = V.slice(0, pair ? 2 : 1).filter(Boolean), r3 = pair ? measure3d(V[0], V[1], m) : null, r = r3 || (V[0] ? measure(V[0].pts, V[0].cam, m.a, m.b, m.offset, V[0].focalSigma, offsetErr(m)) : {});
  const bad = m.a.auto || m.b.auto ? 'ends' : V[0] && !pair && (m.lost || (m.a2 && m.b2)) ? 'second' : used.some(v => v.bent) ? 'sheet' : V[0] && !pair && m.sheet && m.sheet !== V[0].board ? 'moved' : (pair || m.offset) && used.some(v => v.guessed) ? 'lens' : !pair && V[0] && m.offset + offsetErr(m) > MOST_OFFSET * V[0].pose.distance + 1e-6 ? 'offset' : r.bad || (V[0] && !Number.isFinite(r.mm + r.margin) || weak(r, used) ? 'weak' : null);
  const ok = !bad && Number.isFinite(r.mm) && Number.isFinite(r.margin);
  Object.assign(m, { stereo: pair, bad, mm: ok ? r.mm : null, margin: ok ? r.margin : null });
  return r3;
}
const oneLine = m => { delete m.a2; delete m.b2; delete m.lost; m.stereo = false; };
// The numbers kept with a shot are only a copy of this. Returns the camera of each photo (null = reference sheet not in it).
// What somebody typed, as a whole or not at all (NaN): 98.5, 98,5, 1,800 and Thai digits are numbers, "2x" is not 2.
function amount(text) {
  let t = String(text).trim().replace(/[๐-๙]/g, d => d.charCodeAt(0) - 0xE50); if (/^[1-9]\d{0,2}(,\d{3})+(\.\d*)?$/.test(t)) t = t.replace(/,/g, '');
  return /^(\d+([.,]\d*)?|[.,]\d+)$/.test(t) ? +t.replace(',', '.') : NaN;
}
// Sheets printed on different days need not have the same size: shot.scales = { sheet: scale }, filled in when the reference changes; shot.printScale is for all sheets not in it.
const scaleOf = (shot, board = shot.board) => shot.scales?.[board] ?? shot.printScale;
function remeasure(shot) {
  const V = [shot, shot.second].map(s => (s ? solveView(s, shot.board, scaleOf(shot)) : null)); shot.measures.forEach(m => value(m, V)); return V;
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
function quality(markers, board, scale, best) { // scale = print scale of a sheet by its name, best = the plane already found for this board
  const pts = boardPoints(markers, board, scale(board)), H = best || homography(pts.mm, pts.img), inv = invert(H);
  const bendPx = fit(pts, H).bend;
  const others = boardsIn(markers).filter(b => b !== board).map(b => {
    const ms = markers.filter(m => MARKERS[m.id]?.board === b), side = ms.reduce((s, m) => {
      const c = m.corners.map(p => apply(inv, p)); return s + c.reduce((t, p, i) => t + Math.hypot(p.x - c[(i + 1) % 4].x, p.y - c[(i + 1) % 4].y), 0) / 4;
    }, 0) / ms.length;
    return { board: b, error: side / (MARKERS[ms[0].id].size * scale(b)) - 1 };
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

if (typeof module === 'object') module.exports = { amount, scaleOf, oneLine, offsetErr, weak, MARKERS, onBoard, boardName, dot, unit, planeCorners, homography, apply, invert, mul, focalFrom35, boardPoints, pose, viewPose, posed, plane, sift, chance, isWhole, WHOLE, focalErr, LENS_SURE, LENS_GUESS, sight, project, meet, apart, lensDistance, focalAt, solveView, shiftPlane, measure, measure3d, value, remeasure, boardsIn, quality, exifFocal35, detectMarkers };
