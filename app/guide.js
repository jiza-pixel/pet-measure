// Shooting guide: where the marker sheet and the animal belong in the picture, like the frame for photographing an ID card.
// Everything is laid out in real millimetres at the recommended distance, so the frame is right for any lens or screen shape.
const SIZES = { s: 'เล็ก ยาวไม่เกิน 45 ซม.', m: 'กลาง ยาวไม่เกิน 70 ซม.', l: 'ใหญ่ ยาวไม่เกิน 120 ซม.' };
// room: [camera distance, width, height, distance at 2x] kept for the animal. sheet: which side of the picture the sheet stands on.
// From twice as far a wrong offset does half the harm, and at 2x the picture is as large as before. The 2x distance is the smallest at which both photos of a pair fit, held upright or, for the longer sides, sideways; none where that would be too far.
const LAYOUT = {
  left: { board: 'big', sheet: 1, floor: true, label: 'น้องอยู่ในกรอบ หัวทางซ้าย', room: { s: [1050, 450, 420, 2050], m: [1500, 700, 620, 2100], l: [2300, 1200, 900] } },
  right: { board: 'big', sheet: -1, floor: true, label: 'น้องอยู่ในกรอบ หัวทางขวา', room: { s: [1050, 450, 420, 2050], m: [1500, 700, 620, 2100], l: [2300, 1200, 900] } },
  back: { board: 'big', sheet: 1, floor: true, label: 'หันหลังให้กล้อง', room: { s: [900, 250, 420, 1500], m: [1200, 400, 620, 2000], l: [1900, 550, 900, 2350] } },
  body: { board: 'big', sheet: 1, floor: true, label: 'หันหน้าให้กล้อง เห็นถึงเท้า', room: { s: [900, 250, 420, 1500], m: [1200, 400, 620, 2000], l: [1900, 550, 900, 2350] } },
  front: { board: 'face', sheet: 1, label: 'ใบหน้าอยู่ในกรอบ', room: { s: [550, 140, 170, 900], m: [700, 220, 260, 1050], l: [900, 300, 340, 1250] } },
  top: { board: 'big', sheet: 1, label: 'หัวอยู่ด้านบน', room: { s: [1100, 220, 520, 1500], m: [1400, 350, 800, 1750], l: [1800, 500, 1250] } },
};
const PAGE = { big: [-15, -23, 210, 297], face: [-10, -10, 90, 90] }; // printed sheet around its markers: x, y, width, height
const pageOf = board => PAGE[board] || [0, 0, MARKERS[board.slice(1)].size, MARKERS[board.slice(1)].size]; // single markers have no sheet of their own

// Ideal first photo: camera square on, sheet beside the animal. Rectangles are in board millimetres. far = the frame for 2x, null where there is none.
function guideFor(view, size, far) {
  const { board, sheet, floor, label, room } = LAYOUT[view], [near, w, h, away] = room[size], dist = far ? away : near; if (!dist) return null;
  const [px, py, pw, ph] = PAGE[board], gap = board === 'face' ? 30 : 50, half = (w + gap + pw) / 2;
  const t = [(sheet > 0 ? half - pw : -half) - px, (floor ? h / 2 - ph : -ph / 2) - py, dist];
  return { board, label, dist, page: PAGE[board], animal: [(sheet > 0 ? -half : half - w) - t[0], -h / 2 - t[1], w, h], pose: { axes: [[1, 0, 0], [0, 1, 0], [0, 0, 1]], normal: [0, 0, 1], t } };
}
// How far round the second photo should go. The margin falls with the angle, but spots turn out of sight; 40 is the smallest round one that is within 10% of the best up to 42 with everything still in the picture, for every view, size and lens
// (dev/quality.cjs, second). Always to the side the sheet is on: from the other side the numbers would be a little better still, but there the body comes in front of the sheet.
const AWAY = 40;
// The same camera after walking round what it was looking at; positive = to the right.
function swing(P, degrees) {
  const a = degrees * Math.PI / 180, c = Math.cos(a), s = Math.sin(a), pivot = dot(P.normal, P.t) / P.normal[2], turn = v => [c * v[0] + s * v[2], v[1], c * v[2] - s * v[0]];
  const axes = P.axes.map(turn), t = turn([P.t[0], P.t[1], P.t[2] - pivot]); t[2] += pivot;
  return { axes, normal: axes[2], t };
}
const outline = (P, cam, [x, y, w, h]) => [[x, y], [x + w, y], [x + w, y + h], [x, y + h]].map(([X, Y]) => project(P, cam, [X, Y, 0]));

const middle = pts => ({ x: pts.reduce((s, p) => s + p.x, 0) / pts.length, y: pts.reduce((s, p) => s + p.y, 0) / pts.length });
const reach = (pts, c) => Math.sqrt(pts.reduce((s, p) => s + (p.x - c.x) ** 2 + (p.y - c.y) ** 2, 0) / pts.length);

// Does the room kept for the animal fall inside the picture this camera really takes?
const inPicture = (seen, rect) => outline(seen.pose, seen.cam, rect).every(p => Math.abs(p.x / seen.cam.cx - 1) <= 1 && Math.abs(p.y / seen.cam.cy - 1) <= 1);

// Do the frames of these poses still fit when a camera of focal length cam.f enlarges twice? A little is left free all round.
const fitsTwice = (poses, rects, cam) => poses.every(pose => rects.every(r => inPicture({ pose, cam: { ...cam, f: cam.f * 2 * 1.04 } }, r)));

// Compare the sheet as seen with the frame. view = solveView() of the live picture (null if the sheet is not seen).
function judgeFirst(guide, seen, level) {
  if (!seen) return { ok: false, text: `วาง${boardName(guide.board)} ให้อยู่ในกรอบ` };
  const total = onBoard(guide.board), count = seen.pts.img.length / 4;
  const want = seen.pts.mm.map(p => project(guide.pose, seen.cam, [p.x, p.y, 0])), c = middle(seen.pts.img), w = middle(want), scale = reach(seen.pts.img, c) / reach(want, w), tolerance = guide.page[2] * 0.35 * seen.cam.f / guide.dist;
  const from = c, to = w, no = text => ({ ok: false, text, from, to });
  if (count < total) return no(`เห็น Marker ${count} จาก ${total} อย่าให้อะไรบังแผ่น`);
  if (scale < 0.8) return no('เข้าไปใกล้อีกนิด ให้แผ่นเต็มกรอบ');
  if (scale > 1.25) return no('ถอยออกอีกนิด ให้แผ่นพอดีกรอบ');
  if (Math.hypot(c.x - w.x, c.y - w.y) > tolerance) return no('ขยับกล้องให้แผ่นตรงกรอบ');
  if (seen.pose.tilt > 10) return no(`หันแผ่นให้ตรงกับกล้อง เอียงอยู่ ${seen.pose.tilt.toFixed(0)}°`);
  if (!inPicture(seen, guide.animal)) return no('ถอยออกหรือขยับกล้อง กรอบตัวน้องยังล้นขอบภาพ');
  if (level > 4) return no(`ตั้งกล้องให้ได้ระดับ เอียงอยู่ ${level.toFixed(0)}°`);
  return { ok: true, text: 'ตรงกรอบแล้ว รอน้องนิ่งแล้วกดถ่าย' };
}
const enough = board => Math.min(3, onBoard(board)); // markers a saved photo needs, so that a bent sheet still shows
// side: 1 = the frame asks to walk to the right, -1 = left. animal: its rectangle on the board, null when not known.
function judgeSecond(target, side, first, board, seen, animal) {
  if (!seen) return { ok: false, text: `ต้องเห็น${boardName(board)} เหมือนรูปแรก` };
  const need = enough(board), count = seen.pts.img.length / 4; // one square of four is too short a ruler
  if (count < need) return { ok: false, text: `เห็น Marker ${count} ต้องเห็นอย่างน้อย ${need} อย่าให้อะไรบังแผ่น` };
  const a = apart(first, seen), way = side * dot(seen.pose.eye.map((v, i) => v - first.pose.eye[i]), first.pose.axes.map(v => v[0])), from = middle(seen.pts.img), to = middle(seen.pts.mm.map(p => project(target, seen.cam, [p.x, p.y, 0])));
  if (a > 6 && way < 0) return { ok: false, text: `ผิดฝั่ง ให้ก้าวไปทาง${side > 0 ? 'ขวา' : 'ซ้าย'}`, from, to };
  if (a < 18) return { ok: false, text: `ก้าวไปทาง${side > 0 ? 'ขวา' : 'ซ้าย'}อีก มุมต่าง ${a.toFixed(0)}° (ให้ได้ราว ${AWAY}°)`, from, to };
  if (a > 45) return { ok: false, text: `มุมต่าง ${a.toFixed(0)}° มากไป ขยับกลับเล็กน้อย`, from, to };
  if (animal && !inPicture(seen, animal)) return { ok: false, text: 'ถอยออกหรือหันกล้อง ตัวน้องอาจล้นขอบภาพ', from, to };
  return { ok: true, text: a < AWAY - 10 ? `มุมต่าง ${a.toFixed(0)}° ใช้ได้ ก้าวต่อถึง ${AWAY}° จะแม่นขึ้น` : `มุมต่าง ${a.toFixed(0)}° พอดีแล้ว กดถ่ายได้` };
}

// Animal silhouettes from plain shapes in a 0..1 box: e = ellipse [x, y, rx, ry], p = polygon, l = thick line [x1, y1, x2, y2, width], o = hole.
const GHOST = {
  side: [['e', .56, .42, .33, .18], ['p', .14, .2, .3, .14, .42, .36, .3, .52], ['e', .17, .2, .11, .12], ['e', .075, .245, .075, .055], ['p', .15, .11, .21, 0, .27, .15],
    ['l', .29, .5, .28, .98, .06], ['l', .38, .5, .375, .98, .055], ['l', .74, .5, .76, .98, .06], ['l', .83, .44, .845, .98, .06], ['l', .87, .34, .98, .12, .045]],
  front: [['e', .5, .5, .34, .33], ['p', .17, .42, .16, .02, .44, .22], ['p', .83, .42, .84, .02, .56, .22], ['e', .5, .98, .36, .2], ['o', .36, .46, .055, .05], ['o', .64, .46, .055, .05], ['o', .5, .62, .06, .035]],
  body: [['e', .5, .5, .3, .24], ['e', .5, .17, .21, .16], ['p', .3, .14, .22, 0, .42, .05], ['p', .7, .14, .78, 0, .58, .05], ['l', .33, .6, .32, .97, .14], ['l', .67, .6, .68, .97, .14]],
  back: [['e', .5, .42, .34, .27], ['e', .5, .14, .2, .12], ['p', .32, .12, .34, 0, .46, .06], ['p', .68, .12, .66, 0, .54, .06], ['l', .3, .55, .28, .97, .16], ['l', .7, .55, .72, .97, .16], ['l', .5, .4, .66, .2, .07]],
  top: [['e', .5, .57, .3, .3], ['e', .5, .33, .24, .1], ['e', .5, .15, .24, .11], ['e', .5, .05, .11, .05], ['e', .25, .17, .08, .045], ['e', .75, .17, .08, .045], ['l', .5, .84, .62, .98, .08]],
};
// Side views that measure wrong, drawn from the right one: head down, back bent, legs bent, standing at an angle.
const WRONG = { down: 'ก้มหัว ความสูงหัวและความยาวผิด', hunch: 'หลังโก่ง ลำตัวสั้นลง อกลึกขึ้น', crouch: 'ย่อขา ความสูงทุกค่าต่ำลง', turned: 'ยืนเฉียงกับแผ่น ความยาวสั้นลง' };
{
  const [body, , skull, nose, ear, ...legs] = GHOST.side, down = ([kind, ...v], by) => [kind, ...v.map((n, i) => (i % 2 && !(kind === 'e' && i > 1) ? n + by : n))];
  GHOST.down = [body, ['p', .16, .56, .26, .44, .5, .3, .34, .54], ...[skull, nose, ear].map(s => down(s, .4)), ...legs];
  GHOST.hunch = [['e', .5, .36, .24, .25], ...GHOST.side.slice(1, 5), ['l', .34, .5, .34, .98, .06], ['l', .42, .5, .44, .98, .055], ['l', .6, .5, .58, .98, .06], ['l', .66, .44, .67, .98, .06], ['l', .7, .34, .8, .6, .045]];
  GHOST.crouch = [...GHOST.side.slice(0, 5).map(s => down(s, .24)), ['l', .29, .7, .2, .86, .06], ['l', .2, .86, .3, .98, .055], ['l', .83, .66, .94, .84, .06], ['l', .94, .84, .84, .98, .06], ['l', .87, .58, .98, .4, .045]];
  GHOST.turned = GHOST.side.map(([kind, ...v]) => [kind, ...v.map((n, i) => (kind === 'e' && i === 2 ? n * .55 : i % 2 || i > 3 && kind === 'l' || kind === 'e' && i > 1 ? n : .22 + n * .55))]);
}
// The same animal sitting and lying down; a view that looks much the same in every pose has no picture of its own.
Object.assign(GHOST, {
  'side-sit': [['p', .33, .15, .47, .26, .73, .52, .93, .8, .9, .97, .58, .97, .44, .78, .24, .66, .18, .46, .19, .3], ['e', .74, .78, .19, .2], ['e', .22, .2, .12, .11], ['e', .115, .25, .08, .055], ['p', .2, .12, .26, 0, .32, .16], ['l', .29, .6, .27, .97, .06], ['l', .37, .6, .36, .97, .055], ['l', .57, .965, .78, .96, .055], ['l', .9, .94, .97, .92, .04]],
  'side-lie': [['p', .25, .42, .4, .5, .52, .6, .5, .95, .3, .9, .25, .7, .17, .56], ['e', .6, .76, .34, .2], ['e', .2, .46, .11, .11], ['e', .1, .51, .075, .055], ['p', .18, .38, .24, .26, .3, .42], ['l', .42, .93, .14, .95, .055], ['l', .9, .88, .69, .95, .07], ['l', .92, .84, .97, .94, .045]],
  'body-sit': [['e', .5, .56, .29, .3], ['e', .25, .84, .14, .13], ['e', .75, .84, .14, .13], ['e', .5, .17, .21, .16], ['p', .3, .14, .22, 0, .42, .05], ['p', .7, .14, .78, 0, .58, .05], ['l', .36, .6, .35, .97, .13], ['l', .64, .6, .65, .97, .13]],
  'body-lie': [['e', .5, .8, .39, .19], ['e', .5, .5, .22, .19], ['p', .29, .46, .22, .3, .42, .36], ['p', .71, .46, .78, .3, .58, .36], ['l', .34, .85, .34, .96, .13], ['l', .66, .85, .66, .96, .13]],
  'back-sit': [['e', .5, .7, .36, .29], ['e', .5, .42, .26, .26], ['e', .5, .14, .2, .12], ['p', .32, .12, .34, 0, .46, .06], ['p', .68, .12, .66, 0, .54, .06], ['l', .5, .94, .74, .96, .06]],
});
const ghosts = {};
function ghost(view, pose) { // drawn once, opaque, so overlapping shapes read as one figure when faded
  const side = view === 'left' || view === 'right' ? 'side' : view, shape = pose && GHOST[`${side}-${pose}`] ? `${side}-${pose}` : side, kept = view + shape; if (ghosts[kept]) return ghosts[kept];
  const c = document.createElement('canvas'), N = c.width = c.height = 480, g = c.getContext('2d'), mirror = view === 'right';
  if (mirror) { g.translate(N, 0); g.scale(-1, 1); }
  g.fillStyle = g.strokeStyle = '#fff'; g.lineCap = 'round';
  for (const [kind, ...v] of GHOST[shape]) {
    const q = v.map(n => n * N); g.globalCompositeOperation = kind === 'o' ? 'destination-out' : 'source-over'; g.beginPath();
    if (kind === 'p') { for (let i = 0; i < q.length; i += 2) g.lineTo(q[i], q[i + 1]); g.fill(); }
    else if (kind === 'l') { g.lineWidth = q[4]; g.moveTo(q[0], q[1]); g.lineTo(q[2], q[3]); g.stroke(); }
    else { g.ellipse(q[0], q[1], q[2], q[3], 0, 0, 7); g.fill(); }
  }
  return (ghosts[kept] = c);
}
const shape = (view, pose) => { const c = document.createElement('canvas'); c.width = c.height = 480; c.getContext('2d').drawImage(ghost(view, pose), 0, 0); return c; }; // a copy for the page: the one kept is drawn over the camera

// g is already scaled to CSS pixels; S maps photo pixels to the screen; area = the picture's rectangle on screen.
function drawGuide(g, S, area, { view, pose, sheet, animal, label, sheetLabel, verdict }) {
  const box = animal && { x: Math.min(...animal.map(p => S(p).x)), y: Math.min(...animal.map(p => S(p).y)), r: Math.max(...animal.map(p => S(p).x)), b: Math.max(...animal.map(p => S(p).y)) };
  const path = () => { g.beginPath(); sheet.map(S).forEach(p => g.lineTo(p.x, p.y)); g.closePath(); }, frame = () => { g.beginPath(); g.rect(box.x, box.y, box.r - box.x, box.b - box.y); };
  if (box) { g.save(); g.fillStyle = '#0009'; g.fillRect(...area); g.globalCompositeOperation = 'destination-out'; g.fillStyle = '#000'; path(); g.fill(); frame(); g.fill(); g.restore(); } // dim all but the two frames
  const good = verdict.ok, colour = good ? '#3BE08B' : '#fff';
  if (box) {
    g.globalAlpha = 0.3; g.drawImage(ghost(view, pose), box.x, box.y, box.r - box.x, box.b - box.y); g.globalAlpha = 1;
    g.lineWidth = 3; g.strokeStyle = colour; frame(); g.stroke();
  }
  g.lineWidth = good ? 6 : 4; g.strokeStyle = colour; g.setLineDash(good ? [] : [12, 8]); path(); g.stroke(); g.setLineDash([]);
  g.font = '600 14px Bai,sans-serif'; g.textBaseline = 'middle';
  const tag = (text, x, y) => { const w = g.measureText(text).width + 14, X = Math.max(area[0] + 4, Math.min(area[0] + area[2] - w - 4, x - w / 2)); g.fillStyle = good ? colour : '#fff'; g.fillRect(X, y - 13, w, 26); g.fillStyle = '#14211D'; g.fillText(text, X + 7, y + 1); };
  const pts = sheet.map(S), mid = middle(pts); tag(good ? '✓ ' + sheetLabel : sheetLabel, mid.x, Math.max(...pts.map(p => p.y)) + 20);
  if (box) tag(label, (box.x + box.r) / 2, box.y - 18);
  if (verdict.from) { // arrow from where the sheet is to where it belongs
    const a = S(verdict.from), b = S(verdict.to), L = Math.hypot(b.x - a.x, b.y - a.y);
    if (L > 24) { const t = Math.atan2(b.y - a.y, b.x - a.x); g.strokeStyle = g.fillStyle = '#FFCE3A'; g.lineWidth = 5; g.beginPath(); g.moveTo(a.x, a.y); g.lineTo(b.x - 12 * Math.cos(t), b.y - 12 * Math.sin(t)); g.stroke();
      g.beginPath(); for (const [r, o] of [[0, 0], [20, 2.7], [20, -2.7]]) g.lineTo(b.x + r * Math.cos(t + o), b.y + r * Math.sin(t + o)); g.fill(); }
  }
}

if (typeof module === 'object') module.exports = { LAYOUT, AWAY, fitsTwice, guideFor, swing, outline, judgeFirst, judgeSecond };
