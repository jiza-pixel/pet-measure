// node accuracy.cjs            - scores app/measure.js on a fixed set of measurements and fails when it got worse than accuracy.json
// node accuracy.cjs --accept   - keeps today's scores as the ones to beat (accuracy.json; its git history is the record of every release)
// node accuracy.cjs <commit>   - scores the maths of an older commit beside today's
// The set is made up (geometry-reference.cjs plus noise), so it tells which release is better, not how far off a real photo is.
// Real photos: give scoreDataset() records of the same shape, { group, shot, mm: taped length }.
const assert = require('assert'), fs = require('fs'), path = require('path'), { generateReference, altered, load, dice } = require('./geometry-reference.cjs');
const SIZE = { big: 308, face: 99, m14: 141 }; // mm, corner to corner
const KEPT = path.join(__dirname, 'accuracy.json'), WORSE = { mm: 0.5, max: 5, refused: 5, held: 5 }, HELD = 93; // reported from here on: mm, percentage points. HELD: the margin is called 95%, so the truth has to lie inside it at least this often

// Assumed errors, 1 sigma: corner 0.3 px, finger 2 px, lens 1%, typed offset 5 mm, animal moving 2 mm between two photos.
// Spots lie within three sheet sizes of the sheet; further out a small sheet says little, and a few wild answers would drown the rest.
// The bad ones must get no number: a line of about 500 mm measured with the 20 mm marker, two markers that moved on the sheet, a lens nobody knows (nothing in the file, or a cropped picture), another spot marked in photo 2.
function madeUp(n, seed) {
  const d = dice(seed), out = [];
  for (const mode of ['plane', 'offset', 'pair']) for (const kind of ['exact', 'noisy', 'bad']) for (let i = 0; i < (kind === 'bad' ? n / 5 : n);) {
    const { shot, truth, board } = generateReference(d, mode), m = shot.measures[0]; if (kind !== 'exact' && [truth.a, truth.b].some(p => Math.hypot(...p) > 3 * SIZE[board]) || kind === 'bad' && board === 'm14') continue; // a lone marker cannot tell that it is bent
    i++; out.push({ group: `${mode} ${kind}`, shot, mm: truth.mm }); if (kind === 'exact') continue;
    const near = (p, s) => { p.x += d.bell(s); p.y += d.bell(s); }, photos = [shot, shot.second].filter(Boolean), lens = 1 + d.bell(0.01);
    for (const p of photos) { p.markers.forEach(k => k.corners.forEach(c => near(c, 0.3))); p.f *= lens; }
    for (const e of ['a', 'b', 'a2', 'b2']) if (m[e]) { near(m[e], e[1] ? Math.hypot(2, 2 * photos[1].f / truth.tape[1]) : 2); m[e].s = 2; }
    if (mode === 'offset') m.offset += d.bell(5); if (mode === 'plane') m.offsetErr = 0; // on the sheet for certain; the offset lines leave it to the app
    if (kind === 'bad') { if (mode === 'plane') [60, -60].forEach((by, j) => shot.markers[j].corners.forEach(c => { c.x += by; })); else if (mode === 'offset') i % 2 ? (shot.f35 = null) : (shot.whole = false); else { m.b2.x += 150; m.b2.y += 150; } }
  }
  for (let i = 0; i < 40;) { const { shot, truth } = generateReference(d, 'plane', 'm8'); if (Math.abs(truth.mm - 500) < 50) { i++; shot.markers[0].corners.forEach(c => { c.x += d.bell(0.3); c.y += d.bell(0.3); }); out.push({ group: 'small marker bad', shot, mm: truth.mm }); } }
  // the first group again, as cropped pictures (the lens is left out), and with one marker misread by 3 to 10 px at one corner
  for (const { shot, mm } of out.filter(r => r.group === 'plane noisy')) out.push({ group: 'plane cropped noisy', shot: { ...structuredClone(shot), whole: false }, mm });
  for (const { group, shot, mm } of out.filter(r => r.group === 'plane noisy' && r.shot.markers.length > 3)) { const s = structuredClone(shot), c = d.pick(d.pick(s.markers).corners), t = d.from(0, 7), r = d.from(3, 10); c.x += r * Math.cos(t); c.y += r * Math.sin(t); out.push({ group: 'plane misread noisy', shot: s, mm }); }
  return out;
}

// [length, margin] or null when the app gives no number
function answer(M, shot) {
  const m = shot.measures[0]; if (M.remeasure) { shot.scaleErr = 0; M.remeasure(shot); return m.mm === null ? null : [m.mm, m.margin]; }
  // release 8e8c7df did this inside app.js
  const V = [shot, shot.second].map(s => s && M.solveView(s, shot.board, shot.printScale)), r = V[1] ? M.measure3d(...V, m) : V[0] && M.measure(V[0].pts, V[0].cam, m.a, m.b, m.offset);
  return r && Number.isFinite(r.mm) && Number.isFinite(r.margin) ? [r.mm, r.margin] : null;
}
// Per group: bias = mean error with its sign, mae, rmse, p95 and max of its size, all in mm; refused and held (truth inside the stated margin) in percent.
function scoreDataset(M, records) {
  const groups = {}; for (const { group, shot, mm } of structuredClone(records)) { const r = answer(M, shot); (groups[group] ??= []).push(r && [r[0] - mm, r[1]]); }
  return Object.fromEntries(Object.entries(groups).map(([g, all]) => {
    const got = all.filter(Boolean), n = got.length, size = got.map(([e]) => Math.abs(e)).sort((a, b) => a - b), mean = f => got.reduce((s, r) => s + f(r), 0) / n;
    const row = { n: all.length, refused: 100 * (1 - n / all.length), ...(n && { bias: mean(([e]) => e), mae: mean(([e]) => Math.abs(e)), rmse: Math.sqrt(mean(([e]) => e * e)), p95: size[Math.ceil(0.95 * n) - 1], max: size[n - 1], held: 100 * mean(([e, m]) => +(Math.abs(e) <= m + 1e-6)) }) };
    return [g, Object.fromEntries(Object.entries(row).map(([k, v]) => [k, +v.toFixed(3)]))];
  }));
}
// What got worse. A bias counts when it moves either way: a new systematic error can hide an old one.
function worse(now, before) {
  const out = []; for (const g in before) {
    const a = now[g], b = before[g]; if (!a || a.n !== b.n || a.id !== b.id) { out.push(`${g}: not the same set`); continue; } if (g === 'set') continue;
    if ((a.refused - b.refused) * (/bad$/.test(g) ? -1 : 1) >= WORSE.refused) out.push(`${g}: refused ${b.refused}% -> ${a.refused}%`); 
    if (a.max - (b.max || 0) >= WORSE.max) out.push(`${g}: largest error ${b.max || 0} -> ${a.max} mm`); if (/bad$/.test(g)) continue; // of the bad ones only how many got through, and how wrong
    if (!(b.held - a.held < WORSE.held)) out.push(`${g}: inside the margin ${b.held}% -> ${a.held}%`);
    for (const k of ['bias', 'mae', 'rmse', 'p95']) if (!((k === 'bias' ? Math.abs(a[k] - b[k]) : a[k] - b[k]) < WORSE.mm - 0.002)) out.push(`${g}: ${k} ${b[k]} -> ${a[k]} mm`);
  }
  return out;
}
const table = (title, { set, ...s }) => { console.log(`\n${title}`); console.table(s); };

if (require.main === module) {
  const M = require('../app/measure.js'), set = madeUp(300, 1), now = { set: { n: set.length, id: require('crypto').createHash('sha256').update(JSON.stringify(set, (k, v) => (typeof v === 'number' ? +v.toFixed(4) : v))).digest('hex').slice(0, 16) }, ...scoreDataset(M, set) }, arg = process.argv[2]; table('app/measure.js now, mm and %', now);
  if (arg === '--accept') { fs.writeFileSync(KEPT, JSON.stringify(now, null, 1) + '\n'); console.log('kept as the scores to beat'); return; }
  if (arg) { const old = { set: now.set, ...scoreDataset(load(require('child_process').execFileSync('git', ['show', `${arg}:app/measure.js`], { cwd: __dirname, encoding: 'utf8' })), set) }; table(`app/measure.js at ${arg}`, old); console.log('now worse than', arg + ':', worse(now, old).join('\n') || 'nothing'); return; }
  assert.deepEqual({ set: now.set, ...scoreDataset(M, madeUp(300, 1)) }, now, 'the same set gave other numbers');
  for (const g in now) if (/noisy$/.test(g)) assert(now[g].held >= HELD, `${g}: only ${now[g].held}% inside the margin`);
  const found = worse(now, JSON.parse(fs.readFileSync(KEPT, 'utf8'))); assert(!found.length, 'less accurate than the kept scores:\n' + found.join('\n'));
  assert(worse({ ...now, set: { ...now.set, id: 'x' } }, now).join() === 'set: not the same set', 'another set was taken for the same');
  assert(worse({ set: now.set, ...scoreDataset(altered('Math.max(Math.hypot(2 * Math.sqrt(v + ref), byOffset), reach + Math.sqrt(own))', '2 * Math.sqrt(v + ref)'), set) }, now).some(t => /^offset noisy: inside/.test(t)), 'a margin without the doubt about the offset was not noticed');
  assert.equal(now['small marker bad'].refused, 100, 'a 500 mm line from the 20 mm marker got a number');
  // a release that is off by 1 mm has to be noticed whatever the set, the sign or the mode
  const LINE = 'mm: ok ? r.mm : null', OK = 'const ok = !bad &&', plant = { '+1 mm': [LINE, 'mm: ok ? r.mm + 1 : null'], '-1 mm': [LINE, 'mm: ok ? r.mm - 1 : null'], '1 mm to either side': [LINE, 'mm: ok ? r.mm + (r.mm * 1e3 % 2 < 1 ? 1 : -1) : null'], '+1 mm with two photos only': [LINE, 'mm: ok ? r.mm + pair : null'], '+0.5 mm': [LINE, 'mm: ok ? r.mm + 0.5 : null'], '1 in 8 good ones refused': [OK, OK + ' r.mm % 8 > 1 &&'], 'offset ignored': ['o = offset / k', 'o = 0 / k'], 'weak sheets accepted': ["weak(r, used) ? 'weak'", "false ? 'weak'"], 'mismatched photos accepted': ["miss.includes(true) ? 'gap'", "false ? 'gap'"] };
  const spoilt = Object.entries(plant).map(([name, change]) => [name, altered(...change)]);
  for (let seed = 2; seed < 22; seed++) { const s = madeUp(30, seed), good = scoreDataset(M, s); assert(!worse(good, good).length); for (const [name, bad] of spoilt) assert(worse(scoreDataset(bad, s), good).length, `not noticed in set ${seed}: ${name}`); }
  console.log(`\nnoticed in 20 of 20 other sets: ${Object.keys(plant).join(', ')}\nall checks passed`);
}
module.exports = { scoreDataset, worse };
