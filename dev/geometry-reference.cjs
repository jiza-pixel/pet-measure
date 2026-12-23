// node geometry-reference.cjs - checks app/measure.js against answers worked out another way.
// A pin-hole camera, a sheet and the spots stand anywhere in one 3D world (y up). A picture is made by following the straight line
// from each spot through the lens to the picture plane: no homography, pose or projection of the app takes part in the answers.
// Not covered here: noise (accuracy.cjs), lens distortion, finding markers in pixels (test.cjs).
const assert = require('assert'), fs = require('fs'), path = require('path');
const SHEETS = { // as printed, typed in again on purpose: [marker, left, top, side] in mm, and the middle of the sheet
  big: { markers: [[0, 0, 0, 50], [1, 130, 0, 50], [2, 130, 200, 50], [3, 0, 200, 50]], middle: [90, 125], far: [900, 2600] },
  face: { markers: [[4, 0, 0, 20], [5, 50, 0, 20], [6, 50, 50, 20], [7, 0, 50, 20]], middle: [35, 35], far: [350, 1000] },
  m14: { markers: [[14, 0, 0, 100]], middle: [50, 50], far: [700, 1800] },
};
const SMALL = { markers: [[8, 0, 0, 20]], middle: [10, 10], far: [700, 1500] }; // the smallest marker, for lines it should never be used for
const plus = (a, b, k = 1) => a.map((v, i) => v + k * b[i]), minus = (a, b) => plus(a, b, -1), inner = (a, b) => a.reduce((s, v, i) => s + v * b[i], 0), size = a => Math.sqrt(inner(a, a)), one = a => a.map(v => v / size(a));
const outer = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], about = (v, k, deg) => { const t = deg * Math.PI / 180; return plus(plus(v.map(q => q * Math.cos(t)), outer(k, v), Math.sin(t)), k, inner(k, v) * (1 - Math.cos(t))); };
function dice(seed) { let s = seed >>> 0; const next = () => { s = s + 0x6D2B79F5 >>> 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; return { next, from: (a, b) => a + (b - a) * next(), pick: list => list[Math.floor(next() * list.length)], bell: s => s * Math.sqrt(-2 * Math.log(1 - next())) * Math.cos(2 * Math.PI * next()) }; }

// A camera at `eye` looking at `target`. see(X) = where X falls in the picture, after the file was turned by quarter turns and resized.
function camera({ eye, target, roll, f35, w, h, turn = 0, resize = 1 }) {
  const ahead = one(minus(target, eye)), right = about(one(outer(ahead, [0, 1, 0])), ahead, roll), down = outer(ahead, right), f = f35 * Math.sqrt(w * w + h * h) / 43.2666, middle = plus(eye, ahead, f);
  const flip = turn % 2, W = (flip ? h : w) * resize, H = (flip ? w : h) * resize;
  const see = X => {
    const line = minus(X, eye), depth = inner(line, ahead); if (depth <= 0) return null;
    const hit = minus(plus(eye, line, f / depth), middle); let x = inner(hit, right), y = inner(hit, down); // on the picture plane, from its middle
    for (let i = 0; i < turn; i++) [x, y] = [-y, x];
    return { x: x * resize + W / 2, y: y * resize + H / 2 };
  };
  return { eye, see, inside: p => p && p.x > 0 && p.x < W && p.y > 0 && p.y < H, photo: markers => ({ w: W, h: H, f: f * resize, f35, source: 'file', whole: true, markers }) };
}

// One random scene with its true answer. mode: 'plane' = spots on the sheet's plane, 'offset' = on a parallel plane, 'depths' = each spot on its own, up to 200 mm apart, 'pair' = anywhere, two photos.
function generateReference(d, mode, only, stretched) { // only: this sheet. stretched: some sheets printed with a scale of its own in each direction
  for (;;) {
    const board = only || d.pick(Object.keys(SHEETS)), sheet = SHEETS[board] || SMALL, [near, far] = sheet.far, dist = d.from(near, far), printScale = d.pick([1, 1, 0.93, 0.985, 1.04, ...(stretched ? [[1, 1.01], [0.99, 1.005], [1.03, 0.97]] : [])]), [across1, down1] = [printScale].flat().concat(printScale).slice(0, 2);
    // the sheet: any place, any direction, any way up
    const origin = [d.from(-3000, 3000), d.from(-3000, 3000), d.from(-3000, 3000)], away = one([d.bell(1), d.bell(1) * 0.7, d.bell(1)]); if (Math.abs(away[1]) > 0.8) continue;
    const across = about(one(outer(away, [0, 1, 0])), away, d.from(0, 360)), downward = outer(away, across), at = (x, y, z) => plus(plus(plus(origin, across, x), downward, y), away, z), middle = at(sheet.middle[0] * across1, sheet.middle[1] * down1, 0);
    const place = (side, slope) => { const v = about(about(away, downward, side), across, slope), eye = plus(middle, v, -dist * d.from(0.85, 1.15)), [w, h] = d.pick([[4032, 3024], [3024, 4032], [1080, 1920], [3840, 2160]]); return camera({ eye, target: plus(middle, [d.bell(1), d.bell(1), d.bell(1)], dist * 0.08), roll: d.from(-180, 180), f35: d.pick([24, 26, 29, 48, 52]), w, h, turn: d.pick([0, 1, 2, 3]), resize: d.pick([1, 1, 0.5, 0.794]) }); };
    const start = d.from(-40, 40), cams = [place(start, d.from(-35, 35))]; if (mode === 'pair') cams.push(place(start + d.pick([-1, 1]) * d.from(18, 50), d.from(-35, 35)));
    const z = mode === 'plane' ? 0 : mode === 'offset' || mode === 'depths' ? -d.pick([-1, 1, 1]) * d.from(0.01, mode === 'depths' ? 0.25 : 0.4) * dist : null, zB = mode === 'depths' ? z + d.from(-200, 200) : z, spot = z => at(d.from(-0.45, 0.45) * dist, d.from(-0.45, 0.45) * dist, z ?? d.from(-0.35, 0.3) * dist), A = spot(z), B = spot(zB), seen = cams.map(c => [A, B].map(c.see));
    const corners = cams.map(c => sheet.markers.map(([id, x, y, s]) => ({ id, corners: [[x, y], [x + s, y], [x + s, y + s], [x, y + s]].map(([p, q]) => c.see(at(p * across1, q * down1, 0))) })));
    // what a person could photograph: everything in the picture, the sheet not edge-on, two photos from different places
    if (size(minus(A, B)) < 40 || (mode === 'depths' && -zB > 0.6 * dist) || !cams.every((c, i) => seen[i].every(c.inside) && corners[i].every(m => m.corners.every(c.inside)) && inner(minus(middle, c.eye), away) > 0.5 * size(minus(middle, c.eye)))) continue;
    const angle = (X, [p, q]) => { const u = one(minus(p.eye, X)), v = one(minus(q.eye, X)); return Math.atan2(size(outer(u, v)), inner(u, v)) * 180 / Math.PI; }; if (mode === 'pair' && !(angle(A, cams) > 12 && angle(B, cams) > 12)) continue;
    const [first, second] = cams.map((c, i) => c.photo(corners[i])), onSheet = X => { const v = minus(X, origin); return [inner(v, across), inner(v, downward), inner(v, away)]; };
    const line = { a: seen[0][0], b: seen[0][1], ...(second && { a2: seen[1][0], b2: seen[1][1] }), offset: z ? -z : 0, ...(mode === 'depths' && { offsetB: -zB }) };
    return { mode, board, shot: { ...first, board, printScale, measures: [line], ...(second && { second }) }, truth: { mm: size(minus(A, B)), a: onSheet(A), b: onSheet(B), eyes: cams.map(c => onSheet(c.eye)), tape: cams.map(c => size(minus(c.eye, middle))), apart: second && angle(middle, cams) } };
  }
}

// Worst miss in mm of every quantity the app gives, over n scenes per mode. angle: degrees. refused: scenes without a number.
function verifyGeometry(M, n = 1000, seed = 1) {
  const d = dice(seed), worst = {}, note = (mode, what, v) => { const k = `${mode} ${what}`; worst[k] = Math.max(worst[k] || 0, Number.isFinite(v) ? v : Infinity); };
  for (const mode of ['plane', 'offset', 'depths', 'pair']) for (let i = 0; i < n; i++) {
    const { shot, truth, board } = generateReference(d, mode, null, true), m = shot.measures[0]; for (const p of [shot, shot.second]) if (p) { note(mode, 'lens from the photo file', Math.abs(M.focalFrom35(p.f35, p.w, p.h) / p.f - 1) * truth.mm); p.f = M.focalFrom35(p.f35, p.w, p.h); if (i % 3 === 1) Object.assign(p, { whole: false, known: 1 }); if (i % 3 === 2 && mode === 'plane') p.whole = false; } // the app's own way from what the file says to pixels; every third as a cropped picture with a typed distance, or without one
    const V = M.remeasure(shot), raw = m => (m.a2 ? M.measure3d(...V, m) : M.measure(V[0].pts, V[0].cam, m.a, m.b, m.offset, 0, 0, m.offsetB)).mm, miss = (p, q) => (p && q ? Math.hypot(...p.map((v, j) => v - q[j])) : Infinity);
    note(mode, 'length', Math.abs((V[0] && m.bad === 'weak' ? raw(m) : m.bad ? NaN : m.mm) - truth.mm)); // a weak reference gets no number in the app, but the maths behind it has to be right
    if (V[0] && (mode === 'plane' || mode === 'offset')) { // the same two lines of sight cut by a plane e mm nearer or further: the margin has to reach both, and hold nothing else but the other errors: 2 sigma of them side by side with the change, or 1.65 of the spots and 3 of the sheet on top of it, whichever is more
      const e = d.from(1, 40), high = truth.a[2] - truth.eyes[0][2], ends = [high - e, high + e].map(h => truth.mm * h / high), [wide, sure] = [e, 0].map(err => M.measure(V[0].pts, { ...V[0].cam, prior: undefined }, m.a, m.b, m.offset, 0, err)), by = ends[1] - truth.mm, sheet = (sure.bySheet / 2) ** 2, spots = Math.min(sure.margin ** 2 / 4 - sheet, (sure.margin ** 2 - 9 * sheet) / 2.7); // the lens is right here; test.cjs has the doubtful ones
      note(mode, 'beyond the margin at either end of the offset', Math.max(0, ...ends.map(x => Math.abs(x - wide.mm) - wide.margin))); note(mode, 'share of the offset in the margin', Math.abs(wide.margin - Math.max(Math.hypot(2 * Math.sqrt(sheet + spots), by), by + Math.sqrt(9 * sheet + 2.7 * spots))));
    }
    [shot, shot.second].filter(Boolean).forEach((photo, j) => {
      note(mode, 'camera place', miss(V[j]?.pose.eye, truth.eyes[j])); note(mode, 'tape to sheet', Math.abs((V[j] ? M.lensDistance(V[j]) : NaN) - truth.tape[j]));
      const f = V[j] && M.focalAt({ ...photo, f: photo.f * 1.3 }, board, shot.printScale, truth.tape[j]); note(mode, 'lens from tape', f ? Math.abs(f / photo.f - 1) * truth.tape[j] : Infinity); // started 30% wrong
    });
    if (mode !== 'pair') continue;
    if (V[0] && V[1]) { // the same lens error in both photos adds up: worked out here from the length with one photo's lens moved at a time
      const by = 0.05, look = (s, ...f) => M.measure3d(...V.map((v, n) => ({ pts: v.pts, cam: { ...v.cam, f: v.cam.f * (1 + f[n]), prior: undefined }, focalSigma: s })), m), sure = look(1e-12, 0, 0), wide = look(by, 0, 0), [p, q] = [look(by, by, 0), look(by, 0, by)].map(x => x.mm - sure.mm);
      const sheet = (sure.bySheet / 2) ** 2, spots = Math.min(sure.margin ** 2 / 4 - sheet, (sure.margin ** 2 - 9 * sheet) / 2.7); note(mode, 'share of both lenses in the margin', Math.abs(wide.margin - Math.max(2 * Math.sqrt(sheet + spots + p * p + q * q), 1.5 * Math.abs(p + q) + Math.sqrt(9 * sheet + 2.7 * spots))));
    }
    const r = V[0] && V[1] && M.measure3d(...V, m); note(mode, 'spot place', Math.max(miss(r?.a, truth.a), miss(r?.b, truth.b))); note(mode, 'angle between photos', V[0] && V[1] ? Math.abs(M.apart(...V) - truth.apart) : Infinity);
    const { second, measures, board: b, printScale, ...first } = shot, back = { ...second, board: b, printScale, second: first, measures: [{ a: m.a2, b: m.b2, a2: m.a, b2: m.b, offset: 0 }] }; const W = M.remeasure(back); note(mode, 'length, photos the other way round', Math.abs((W[0] && W[1] && back.measures[0].bad === 'weak' ? M.measure3d(...W, back.measures[0]).mm : back.measures[0].mm ?? NaN) - truth.mm));
  }
  return worst;
}

const load = text => { const module = { exports: {} }; new Function('module', text)(module); return module.exports; };
// app/measure.js with one piece of its text replaced
const SOURCE = fs.readFileSync(path.join(__dirname, '../app/measure.js'), 'utf8').replace(/\r\n/g, '\n');
function altered(from, to) { assert.equal(SOURCE.split(from).length, 2, 'not found once: ' + from); return load(SOURCE.replace(from, () => to)); }

if (require.main === module) {
  const LIMIT = 0.01, n = +process.argv[2] || 1000, worst = verifyGeometry(require('../app/measure.js'), n);
  for (const [k, v] of Object.entries(worst)) console.log(`${k.padEnd(42)} worst of ${n}: ${v.toExponential(1)} ${/angle/.test(k) ? 'degrees' : 'mm'}`);
  assert(Object.values(worst).every(v => v <= LIMIT), 'the app disagrees with the reference');
  // the reference has to notice when the maths is wrong
  const spoilt = {
    'axes swapped in the line of sight': ['[(p.x - cx) / f, (p.y - cy) / f, 1]', '[(p.y - cy) / f, (p.x - cx) / f, 1]'], 'axes swapped on the sheet': ['p => ({ x: p.x * kx, y: p.y * ky })', 'p => ({ x: p.y * kx, y: p.x * ky })'],
    'offset the wrong way': ['o = offset / k', 'o = -offset / k'], 'sheet normal the wrong way': ['normal = cross(a, b)', 'normal = cross(b, a)'],
    'scale +1%': ['p => ({ x: p.x * kx, y: p.y * ky })', 'p => ({ x: p.x * kx * 1.01, y: p.y * ky * 1.01 })'], 'scale -1%': ['p => ({ x: p.x * kx, y: p.y * ky })', 'p => ({ x: p.x * kx * 0.99, y: p.y * ky * 0.99 })'], 'scale +1% across only': ['x: p.x * kx,', 'x: p.x * kx * 1.01,'],
    'two lenses even out': ['1.5 * Math.abs(both) +', '1.5 * Math.sqrt(alone) +'], 'offset doubt halved': ['[offset + ea * offsetErr, offsetB + eb * offsetErr]', '[offset + ea * offsetErr / 2, offsetB + eb * offsetErr / 2]'], 'offset doubt left out': ['Math.max(Math.hypot(2 * Math.sqrt(v + ref), byOffset), reach + Math.sqrt(own))', '2 * Math.sqrt(v + ref)'],
    'print scale ignored': ['p => ({ x: p.x * kx, y: p.y * ky })', 'p => ({ x: p.x, y: p.y })'], 'sheet middle not scaled': ['perAxis(scale)[i] * c.reduce', 'c.reduce'], 'two directions of the paper swapped': ['[kx, ky] = perAxis(printScale)', '[ky, kx] = perAxis(printScale)'], 'end b on the depth of a': ['[offset + ea * offsetErr, offsetB + eb * offsetErr]', '[offset + ea * offsetErr, offset + eb * offsetErr]'], 'depth between the ends left out': ['p.y - q.y, oa - ob)', 'p.y - q.y)'],
    'wrong film width': ['f35 / 43.2666', 'f35 / 40'], 'focal length +1%': ['given = { f: photo.f,', 'given = { f: photo.f * 1.01,'], 'picture middle off by 5 px': ['cx: photo.w / 2', 'cx: photo.w / 2 + 5'], 'width used as height': ['cy: photo.h / 2', 'cy: photo.w / 2'], 'marker moved 1 mm on the sheet': ['[1, 130, 0]', '[1, 131, 0]'],
  };
  for (const [name, change] of Object.entries(spoilt)) { const bad = Object.entries(verifyGeometry(altered(...change), 40)).filter(([, v]) => v > LIMIT); assert(bad.length, 'not noticed: ' + name); console.log(`noticed  ${name.padEnd(36)} ${bad.length} quantities, length off by ${Math.max(...bad.filter(([k]) => /length$/.test(k)).map(([, v]) => v), 0).toFixed(2)} mm`); }
  console.log('all checks passed');
}
module.exports = { generateReference, verifyGeometry, altered, load, dice };
