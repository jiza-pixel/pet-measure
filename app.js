'use strict';
const VIEWS = {
  top: { name: 'มุมสูง', cell: '1/2', flat: true,
    place: 'วางบอร์ดใหญ่บนพื้นข้างตัวน้อง ถือกล้องขนานพื้น สูงอย่างน้อย 1.5 เมตร แล้ววัดความสูงของหลังจากพื้นไว้ใส่ในช่อง “ใกล้กล้องกว่าแผ่น”',
    care: 'ระวังเงาตัวเองบัง Marker', presets: ['ความกว้างหัว', 'ความกว้างไหล่', 'ความกว้างสะโพก', 'ความยาวหลัง'] },
  left: { name: 'ด้านซ้าย', cell: '2/1',
    place: 'ตั้งบอร์ดใหญ่ให้ฉากกับพื้น ในระนาบเดียวกับลำตัว ถอยห่างอย่างน้อย 1.5 เมตร กล้องสูงเท่ากึ่งกลางลำตัว',
    care: 'ให้เห็นปลายเท้าครบและน้องยืนขนานกับบอร์ด', presets: ['ความสูงหัวถึงเท้า', 'ความยาวลำตัว', 'ความลึกอก'] },
  front: { name: 'หน้าตรง', cell: '2/2',
    place: 'ตั้งบอร์ดเล็กข้างศีรษะ ห่างจากกล้องเท่ากับดวงตา ถอยห่างประมาณ 60–100 ซม. แล้วซูม 2x ดีกว่าเข้าไปใกล้',
    care: 'อย่าให้ขนหรือหูบังมุม Marker', presets: ['ความกว้างหัว', 'ระยะห่างระหว่างตา', 'ขนาดตาซ้าย', 'ขนาดตาขวา', 'ความสูงช่วงอก'] },
  right: { name: 'ด้านขวา', cell: '2/3',
    place: 'ตั้งบอร์ดใหญ่ให้ฉากกับพื้น ในระนาบเดียวกับลำตัว ถอยห่างอย่างน้อย 1.5 เมตร กล้องสูงเท่ากึ่งกลางลำตัว',
    care: 'ให้เห็นปลายเท้าครบและน้องยืนขนานกับบอร์ด', presets: ['ความสูงหัวถึงเท้า', 'ความยาวลำตัว', 'ความลึกอก'] },
  back: { name: 'ด้านหลัง', cell: '3/2',
    place: 'ตั้งบอร์ดใหญ่ข้างสะโพก ห่างจากกล้องเท่ากับสะโพก กล้องสูงเท่าสะโพก',
    care: 'อย่าติด Marker บนหางหรือขน', presets: ['ความกว้างสะโพก', 'ความกว้างไหล่', 'กึ่งกลางถึงซ้าย', 'กึ่งกลางถึงขวา'] },
};
const MAX_PIXELS = 12.6e6;                 // iOS refuses canvases over 16.7 MP
const DEFAULT_F35 = { file: 26, live: 29 }; // used when a photo has no EXIF; corrected by the camera-distance field
const mmText = v => (Math.abs(v) < 1000 ? v.toFixed(1) : Math.round(v).toLocaleString('th-TH'));

// ---------- small helpers ----------
const app = document.getElementById('app');
function el(tag, props, ...kids) { // text always goes in as text nodes, never as HTML
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(props || {})) k in e && !k.includes('-') ? (e[k] = v) : e.setAttribute(k, v);
  e.append(...kids.flat().filter(x => x != null && x !== false));
  return e;
}
const button = (text, onclick, className = '') => el('button', { type: 'button', onclick, className }, text);
const show = (...nodes) => { app.replaceChildren(...nodes.flat()); scrollTo(0, 0); };
const setting = (k, v) => { if (v === undefined) return +localStorage.getItem(k) || null; localStorage.setItem(k, v); };
function dialog(...kids) {
  const d = el('dialog', { className: 'stack' }, ...kids);
  d.addEventListener('close', () => d.remove());
  document.body.append(d); d.showModal(); return d;
}
const tell = (title, text) => { const d = dialog(el('h2', {}, title), el('p', {}, text), button('ตกลง', () => d.close(), 'main')); };
async function busy(text, work) {
  const b = el('div', { className: 'busy', role: 'status' }, text); document.body.append(b);
  try { return await work(); } catch (e) { console.error(e); tell('ทำรายการนี้ไม่สำเร็จ', String(e?.message ?? e)); } finally { b.remove(); }
}

// ---------- storage: pet records and photo files kept apart so an edit never rewrites photos ----------
const db = new Promise((ok, no) => {
  const r = indexedDB.open('pet-measure', 1);
  r.onupgradeneeded = () => { r.result.createObjectStore('pets', { keyPath: 'id' }); r.result.createObjectStore('photos'); };
  r.onsuccess = () => ok(r.result); r.onerror = () => no(new Error('เปิดที่เก็บข้อมูลไม่ได้ ถ้าใช้โหมดส่วนตัวของ Safari ให้ปิดก่อน'));
});
async function store(name, mode, act) {
  const tx = (await db).transaction(name, mode), req = act(tx.objectStore(name));
  return new Promise((ok, no) => { tx.oncomplete = () => ok(req?.result); tx.onerror = tx.onabort = () => no(new Error(tx.error?.name === 'QuotaExceededError' ? 'พื้นที่ในเครื่องเต็ม ลบรูปหรือแอปที่ไม่ใช้แล้วลองใหม่' : `บันทึกข้อมูลไม่ได้ (${tx.error?.name || 'ไม่ทราบสาเหตุ'})`)); });
}
const allPets = () => store('pets', 'readonly', s => s.getAll());
const getPet = id => store('pets', 'readonly', s => s.get(id));
const savePet = pet => store('pets', 'readwrite', s => s.put(pet)).catch(e => tell('บันทึกไม่สำเร็จ', e.message));
// raw bytes, not Blobs: Safari refuses to store a Blob in private tabs
const getPhoto = async key => { const p = await store('photos', 'readonly', s => s.get(key)); return p && new Blob([p.bytes], { type: p.type }); };
const putPhoto = async (key, blob) => { const bytes = await blob.arrayBuffer(); return store('photos', 'readwrite', s => s.put({ type: blob.type, bytes }, key)); };

// ---------- marker detection worker ----------
let worker, jobs = new Map(), jobId = 0;
function detect(image) {
  if (!worker) {
    worker = new Worker('worker.js');
    const fail = m => { jobs.forEach(j => j.no(new Error(m))); jobs.clear(); worker = null; };
    worker.onmessage = ({ data }) => { const j = jobs.get(data.id); jobs.delete(data.id); data.error ? j?.no(new Error(data.error)) : j?.ok(data.markers); };
    worker.onerror = () => fail('โหลดตัวตรวจ Marker ไม่ได้ ตรวจอินเทอร์เน็ตแล้วลองใหม่');
  }
  return new Promise((ok, no) => {
    const id = ++jobId, { width, height } = image, buffer = image.data.buffer;
    jobs.set(id, { ok, no }); worker.postMessage({ id, buffer, width, height }, [buffer]);
  });
}

async function photoCanvas(blob) {
  const url = URL.createObjectURL(blob), img = new Image();
  try {
    img.src = url;
    await img.decode().catch(() => { throw new Error('เปิดรูปนี้ไม่ได้ ใช้ไฟล์ JPEG, PNG หรือรูปจากแอปรูปภาพ'); });
    const k = Math.min(1, Math.sqrt(MAX_PIXELS / (img.naturalWidth * img.naturalHeight)));
    const c = el('canvas', { width: Math.round(img.naturalWidth * k), height: Math.round(img.naturalHeight * k) });
    c.getContext('2d', { willReadFrequently: false }).drawImage(img, 0, 0, c.width, c.height);
    return c;
  } finally { URL.revokeObjectURL(url); }
}

// ---------- home ----------
async function home() {
  const pets = (await allPets()).sort((a, b) => b.created - a.created);
  const installed = matchMedia('(display-mode: standalone)').matches || navigator.standalone;
  const file = el('input', { type: 'file', accept: '.json,application/json', hidden: true, onchange: e => e.target.files[0] && restore(e.target.files[0]) });
  show(
    el('header', { className: 'mat home' }, el('h1', {}, 'วัดตัวน้อง'), el('p', {}, 'วัดสัดส่วนหมาแมวจากรูปถ่าย 5 มุม เทียบขนาดกับแผ่น Marker')),
    el('main', { className: 'wrap' },
      pets.length
        ? el('ul', { className: 'pets' }, pets.map(p => {
          const shots = Object.values(p.shots), t = (p.shots.front || shots[0])?.thumb;
          return el('li', {}, el('button', { type: 'button', onclick: () => (location.hash = '/' + p.id) },
            t ? el('img', { className: 'thumb', src: t, alt: '' }) : el('div', { className: 'thumb' }),
            el('span', {}, p.name, el('small', {}, `${p.species} ถ่ายแล้ว ${shots.length} จาก 5 มุม`))));
        }))
        : el('section', { className: 'stack' }, el('h2', {}, 'เริ่มวัดครั้งแรก'), el('ol', { className: 'steps' },
          el('li', {}, 'พิมพ์แผ่น Marker ที่ขนาดจริง 100% ลงกระดาษด้าน แล้วติดบนแผ่นแข็ง'),
          el('li', {}, 'เพิ่มโปรไฟล์น้อง แล้วเลือกมุมที่จะถ่าย'),
          el('li', {}, 'วาง Marker ให้ห่างจากกล้องเท่ากับจุดที่จะวัด ถ่ายรูป แล้วลากปลายสายวัดไปที่จุดนั้น'))),
      el('div', { className: 'row' }, button('เพิ่มสัตว์เลี้ยง', addPet, 'main'), el('a', { className: 'btn', href: 'markers.pdf', target: '_blank' }, 'แผ่น Marker (PDF)')),
      isSecureContext && !installed && el('p', { className: 'note' }, 'ก่อนเพิ่มสัตว์เลี้ยง แตะปุ่มแชร์ใน Safari แล้วเลือก “เพิ่มไปยังหน้าจอโฮม” แล้วเปิดแอปจากไอคอนนั้นเสมอ เพราะข้อมูลใน Safari แยกกัน และอาจถูกล้างเมื่อไม่ได้เปิดใช้ 7 วัน'),
      el('details', {}, el('summary', {}, 'เครื่องพิมพ์และสำรองข้อมูล'), el('div', { className: 'stack' },
        el('label', {}, 'เส้น 100 มม. บนกระดาษ วัดด้วยไม้บรรทัดได้กี่ มม.', el('input', { type: 'text', inputMode: 'decimal', value: String((setting('printScale') || 1) * 100), onchange: e => {
          const v = parseFloat(e.target.value); if (v >= 80 && v <= 120) setting('printScale', v / 100); e.target.value = String(+((setting('printScale') || 1) * 100).toFixed(2));
        } })),
        el('small', {}, 'ใช้กับรูปที่ถ่ายหลังจากนี้ รูปเก่าแก้ได้ในหน้าวัดของรูปนั้น'),
        el('div', { className: 'row' }, button('สำรองข้อมูลทั้งหมด', backup), button('นำเข้าไฟล์สำรอง', () => file.click())), file,
        el('small', {}, 'รูปและค่าทั้งหมดอยู่ในเครื่องนี้เท่านั้น ไม่ถูกส่งออกไปไหน')))));
}

function addPet() {
  const name = el('input', { required: true, maxLength: 60, autocomplete: 'off' }), species = el('select', {}, ['สุนัข', 'แมว', 'อื่น ๆ'].map(s => el('option', {}, s)));
  const d = dialog(el('h2', {}, 'เพิ่มสัตว์เลี้ยง'), el('form', { className: 'stack', onsubmit: async e => {
    e.preventDefault(); if (!name.value.trim()) return;
    const pet = { id: Date.now().toString(36) + Math.random().toString(36).slice(2, 6), name: name.value.trim(), species: species.value, note: '', created: Date.now(), shots: {} };
    await savePet(pet); navigator.storage?.persist?.(); d.close(); location.hash = '/' + pet.id;
  } }, el('label', {}, 'ชื่อ', name), el('label', {}, 'ชนิด', species), el('div', { className: 'row' }, el('button', { className: 'main' }, 'เพิ่มสัตว์เลี้ยง'), button('ยกเลิก', () => d.close(), 'quiet'))));
}

// ---------- pet profile ----------
const symmetry = shot => {
  const v = n => shot.measures.find(m => m.label === n)?.mm, l = v('กึ่งกลางถึงซ้าย'), r = v('กึ่งกลางถึงขวา');
  return l > 0 && r > 0 ? Math.round(Math.min(l, r) / Math.max(l, r) * 100) : null;
};
async function petScreen(id) {
  const pet = await getPet(id); if (!pet) return (location.hash = '');
  const measured = Object.entries(VIEWS).filter(([k]) => pet.shots[k]?.measures.length);
  show(
    el('header', { className: 'mat' }, button('‹ กลับ', () => (location.hash = ''), 'quiet'), el('h1', {}, pet.name)),
    el('div', { className: 'mat unfold' }, Object.entries(VIEWS).map(([k, v]) => {
      const s = pet.shots[k];
      return el('button', { type: 'button', className: s ? 'done' : '', style: `grid-area:${v.cell}`, onclick: () => (s ? (location.hash = `/${id}/${k}`) : capture(pet, k)) },
        s && el('img', { src: s.thumb, alt: '' }), el('span', {}, v.name, el('small', {}, !s ? 'ถ่ายรูป' : s.measures.length ? `วัดแล้ว ${s.measures.length} ค่า` : 'ยังไม่ได้วัด')));
    })),
    el('main', { className: 'wrap' },
      measured.length ? measured.map(([k, v]) => el('table', {}, el('caption', {}, v.name), el('tbody', {},
        pet.shots[k].measures.map(m => el('tr', {}, el('td', {}, m.label), el('td', {}, m.mm == null ? '-' : [mmText(m.mm), el('small', {}, ` ±${m.margin.toFixed(1)} มม.`)]))),
        symmetry(pet.shots[k]) && el('tr', {}, el('td', {}, 'สมมาตรซ้ายขวา'), el('td', {}, symmetry(pet.shots[k]) + '%')))))
        : el('p', {}, 'เลือกมุมด้านบนเพื่อถ่ายรูปแรก ค่าที่วัดได้จะมารวมกันตรงนี้'),
      measured.length > 0 && el('small', {}, '± คือความคลาดเคลื่อนจากการอ่าน Marker และการวางจุด ไม่รวมกรณีวาง Marker ผิดระยะหรือขนฟู'),
      el('label', {}, 'บันทึกเพิ่มเติม', el('textarea', { rows: 3, value: pet.note, onchange: e => { pet.note = e.target.value; savePet(pet); } })),
      el('div', { className: 'row' },
        measured.length > 0 && button('แชร์ค่าที่วัดได้', () => shareText(pet), 'main'),
        button('เปลี่ยนชื่อ', async () => { const n = prompt('ชื่อใหม่', pet.name)?.trim(); if (n) { pet.name = n.slice(0, 60); await savePet(pet); petScreen(id); } }),
        button('ลบโปรไฟล์', async () => {
          if (!confirm(`ลบ ${pet.name} พร้อมรูปและค่าที่วัดทั้งหมด? กู้คืนไม่ได้`)) return;
          for (const k in pet.shots) await store('photos', 'readwrite', s => s.delete(`${id}/${k}`));
          await store('pets', 'readwrite', s => s.delete(id)); location.hash = '';
        }, 'danger'))));
}
async function shareText(pet) {
  const text = `${pet.name} (${pet.species})\n` + Object.entries(VIEWS).filter(([k]) => pet.shots[k]?.measures.length).map(([k, v]) =>
    `\n${v.name}\n` + pet.shots[k].measures.map(m => `${m.label}: ${m.mm == null ? '-' : `${mmText(m.mm)} มม. (±${m.margin.toFixed(1)})`}`).join('\n')).join('\n');
  if (navigator.share) return navigator.share({ text }).catch(() => {});
  const d = dialog(el('h2', {}, 'ค่าที่วัดได้'), el('textarea', { rows: 12, readOnly: true, value: text }), button('ปิด', () => d.close(), 'main'));
}

// ---------- capture ----------
function capture(pet, key) {
  const v = VIEWS[key];
  if (pet.shots[key]?.measures.length && !confirm('ถ่ายใหม่จะลบรูปเดิมและค่าที่วัดในมุมนี้ ถ่ายใหม่เลยไหม')) return;
  const input = el('input', { type: 'file', accept: 'image/jpeg,image/png', hidden: true, onchange: () => { const f = input.files[0]; if (f) { d.close(); newShot(pet, key, f, 'file'); } } });
  const d = dialog(el('h2', {}, `ถ่าย${v.name}`), el('p', {}, v.place), el('p', { className: 'note' }, v.care),
    navigator.mediaDevices?.getUserMedia && button('เปิดกล้องพร้อมเส้นระดับ', () => { d.close(); liveCamera(pet, key); }, 'main'),
    button('ใช้กล้อง iPhone หรือเลือกรูป', () => input.click(), navigator.mediaDevices?.getUserMedia ? '' : 'main'),
    el('small', {}, 'กล้อง iPhone ให้รูปละเอียดกว่า ใช้เลนส์ 1x หรือ 2x ห้ามใช้ 0.5x'), input, button('ยกเลิก', () => d.close(), 'quiet'));
}

async function newShot(pet, key, blob, source) {
  await busy('กำลังหา Marker…', async () => {
    const canvas = await photoCanvas(blob), { width: w, height: h } = canvas;
    const f35 = source === 'file' ? exifFocal35(await blob.slice(0, 262144).arrayBuffer()) : null;
    const markers = await detect(canvas.getContext('2d').getImageData(0, 0, w, h));
    const k = 240 / Math.min(w, h), t = el('canvas', { width: 240, height: 240 });
    t.getContext('2d').drawImage(canvas, (240 - w * k) / 2, (240 - h * k) / 2, w * k, h * k);
    const shot = { w, h, markers, source, f35, board: boardsIn(markers)[0] || null, printScale: setting('printScale') || 1, taken: Date.now(), thumb: t.toDataURL('image/jpeg', 0.8), measures: [],
      f: f35 ? focalFrom35(f35, w, h) : (setting('focal-' + source) || DEFAULT_F35[source] / 43.2666) * Math.hypot(w, h) };
    canvas.width = t.width = 0; // hand the memory back before the next screen decodes the photo
    await putPhoto(`${pet.id}/${key}`, blob); pet.shots[key] = shot; await savePet(pet);
    const to = `#/${pet.id}/${key}`; location.hash === to ? route() : (location.hash = to);
  });
}

async function liveCamera(pet, key) {
  const view = VIEWS[key], video = el('video', { playsInline: true, muted: true, autoplay: true }), over = el('canvas'), msg = el('div', { className: 'msg', role: 'status' }, 'กำลังเปิดกล้อง…');
  let stream, alive = true, markers = [], up = null, loaded = false;
  // iOS only grants motion access from inside the tap, so ask before anything is awaited
  const motion = typeof DeviceOrientationEvent !== 'undefined' && DeviceOrientationEvent.requestPermission ? DeviceOrientationEvent.requestPermission().catch(() => {}) : null;
  const onTilt = e => { if (e.beta == null) return; const b = e.beta * Math.PI / 180, g = e.gamma * Math.PI / 180; up = [-Math.cos(b) * Math.sin(g), Math.sin(b), Math.cos(b) * Math.cos(g)]; }; // "up" in phone axes
  const close = () => { alive = false; stream?.getTracks().forEach(t => t.stop()); removeEventListener('deviceorientation', onTilt); removeEventListener('hashchange', close); box.remove(); };
  const shutter = el('button', { type: 'button', className: 'shutter', 'aria-label': 'ถ่ายรูป', disabled: true, onclick: () => {
    const c = el('canvas', { width: video.videoWidth, height: video.videoHeight }); c.getContext('2d').drawImage(video, 0, 0);
    c.toBlob(b => { close(); newShot(pet, key, b, 'live'); }, 'image/jpeg', 0.95);
  } });
  const box = el('div', { className: 'cam' }, video, over, msg, el('div', { className: 'bar' }, button('ปิด', close, 'quiet'), shutter));
  document.body.append(box); addEventListener('hashchange', close);
  try {
    stream = await navigator.mediaDevices.getUserMedia({ audio: false, video: { facingMode: 'environment', width: { ideal: 3840 }, height: { ideal: 2160 } } });
    if (!alive) return stream.getTracks().forEach(t => t.stop());
    video.srcObject = stream; await video.play();
  } catch (e) { close(); return tell('เปิดกล้องไม่ได้', e.name === 'NotAllowedError' ? 'อนุญาตกล้องในการตั้งค่า Safari ของเว็บนี้ หรือใช้ปุ่ม “ใช้กล้อง iPhone หรือเลือกรูป” แทน' : 'ใช้ปุ่ม “ใช้กล้อง iPhone หรือเลือกรูป” แทน'); }
  shutter.disabled = false; await motion; addEventListener('deviceorientation', onTilt);

  (async () => { // look for markers a few times a second on a small copy of the frame
    const c = el('canvas'), g = c.getContext('2d', { willReadFrequently: true });
    while (alive) {
      const k = Math.min(1, 1280 / Math.max(video.videoWidth, video.videoHeight)); c.width = video.videoWidth * k; c.height = video.videoHeight * k;
      if (!c.width) { await new Promise(r => setTimeout(r, 100)); continue; }
      g.drawImage(video, 0, 0, c.width, c.height);
      try { markers = (await detect(g.getImageData(0, 0, c.width, c.height))).map(m => ({ ...m, corners: m.corners.map(p => ({ x: p.x / k, y: p.y / k })) })); loaded = true; }
      catch (e) { msg.textContent = e.message; return; }
      await new Promise(r => setTimeout(r, 120));
    }
  })();

  const deg = v => Math.asin(Math.max(-1, Math.min(1, v))) * 180 / Math.PI;
  (function draw() {
    if (!alive) return;
    const W = over.clientWidth, H = over.clientHeight, dpr = devicePixelRatio, g = over.getContext('2d');
    if (over.width !== Math.round(W * dpr) || over.height !== Math.round(H * dpr)) { over.width = Math.round(W * dpr); over.height = Math.round(H * dpr); }
    g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, W, H);
    const k = Math.min(W / video.videoWidth, H / video.videoHeight), ox = (W - video.videoWidth * k) / 2, oy = (H - video.videoHeight * k) / 2;
    g.lineWidth = 3; g.strokeStyle = '#FFCE3A';
    for (const m of markers) { g.beginPath(); m.corners.forEach(p => g.lineTo(ox + p.x * k, oy + p.y * k)); g.closePath(); g.stroke(); }
    let level = null;
    if (up) {
      const cx = W / 2, cy = H / 2;
      if (view.flat) { // looking straight down: a bubble that must sit in the ring
        const t = (screen.orientation?.angle || 0) * Math.PI / 180, ux = deg(up[0]), uy = deg(up[1]), x = ux * Math.cos(t) - uy * Math.sin(t), y = ux * Math.sin(t) + uy * Math.cos(t); level = Math.hypot(x, y);
        const c = level < 1.5 ? '#FFCE3A' : '#fff', r = Math.min(1, 20 / (level || 1)); g.strokeStyle = g.fillStyle = c; g.lineWidth = 2;
        g.beginPath(); g.arc(cx, cy, 26, 0, 7); g.stroke(); g.beginPath(); g.arc(cx + x * r * 5, cy - y * r * 5, 12, 0, 7); g.fill();
      } else { // horizon: turns with sideways tilt, slides with up/down tilt
        const a = Math.atan2(up[0], up[1]) * 180 / Math.PI, roll = a - Math.round(a / 90) * 90, pitch = deg(up[2]); level = Math.max(Math.abs(roll), Math.abs(pitch));
        const c = level < 1.5 ? '#FFCE3A' : '#fff'; g.strokeStyle = c; g.lineWidth = 2;
        for (const s of [-1, 1]) { g.beginPath(); g.moveTo(cx + s * 78, cy); g.lineTo(cx + s * 110, cy); g.stroke(); }
        g.save(); g.translate(cx, cy - Math.max(-90, Math.min(90, pitch * 5))); g.rotate(roll * Math.PI / 180); g.beginPath(); g.moveTo(-70, 0); g.lineTo(70, 0); g.stroke(); g.restore();
      }
    }
    const b = boardsIn(markers)[0];
    msg.textContent = (!loaded ? 'กำลังโหลดตัวตรวจ Marker…' : b ? `เห็น${boardName(b)} ${markers.length} Marker` : 'ยังไม่เห็น Marker') + (level == null ? '' : level < 1.5 ? ' ได้ระดับแล้ว' : ` เอียง ${level.toFixed(1)}°`);
    requestAnimationFrame(draw);
  })();
}

// ---------- measuring ----------
async function measureScreen(id, key) {
  const pet = await getPet(id), shot = pet?.shots[key], blob = shot && await getPhoto(`${id}/${key}`);
  if (!blob) return (location.hash = pet ? '/' + id : '');
  const here = location.hash, photo = await busy('กำลังเปิดรูป…', () => photoCanvas(blob));
  if (!photo || location.hash !== here) return;
  const view = VIEWS[key], cam = () => ({ f: shot.f, cx: shot.w / 2, cy: shot.h / 2 });
  const cv = el('canvas', { className: 'view mat', tabIndex: 0, 'aria-label': 'รูปและสายวัด ลากปลายสายเพื่อย้ายจุด ใช้ปุ่มลูกศรขยับทีละพิกเซล' }), list = el('div'), info = el('div', { className: 'stack' });
  let pts, H, sel = 0, end = 'b', z = 0, tx = 0, ty = 0, W = 0, Hh = 0, drag = null, queued = false;
  const save = () => savePet(pet);

  function compute() {
    pts = shot.board && boardPoints(shot.markers, shot.board, shot.printScale); H = pts && homography(pts.mm, pts.img);
    if (H) shot.measures.forEach(update);
  }
  function update(m) {
    const r = measure(pts, cam(), m.a, m.b, m.offset), ok = Number.isFinite(r.mm) && Number.isFinite(r.margin);
    m.mm = ok ? r.mm : null; m.margin = ok ? r.margin : null;
    if (m.out?.isConnected) m.out.replaceChildren(...valueNodes(m));
  }
  const valueNodes = m => (m.mm == null ? ['วัดไม่ได้'] : [mmText(m.mm), el('small', {}, ` ±${m.margin.toFixed(1)} มม.`)]);

  // --- canvas ---
  const S = p => ({ x: p.x * z + tx, y: p.y * z + ty });
  const redraw = () => { if (!queued) { queued = true; requestAnimationFrame(() => { queued = false; draw(); }); } };
  function clampView() {
    const fit = Math.min(W / shot.w, Hh / shot.h); z = Math.max(fit, Math.min(10, z));
    const w = shot.w * z, h = shot.h * z, lim = (t, size, room) => (size <= room ? (room - size) / 2 : Math.min(room / 2, Math.max(room / 2 - size, t)));
    tx = lim(tx, w, W); ty = lim(ty, h, Hh);
  }
  function tape(g, m, on) { // a tailor's tape laid along A-B; its edge is the exact line, its ticks are real millimetres
    const a = S(m.a), b = S(m.b), L = Math.hypot(b.x - a.x, b.y - a.y) || 1, ux = (b.x - a.x) / L, uy = (b.y - a.y) / L, side = Math.abs(ux) > Math.abs(uy) ? Math.sign(ux) : -Math.sign(uy), nx = -uy * side, ny = ux * side, wide = on ? 14 : 6;
    g.fillStyle = on ? '#FFCE3A' : '#FFCE3ACC'; g.beginPath(); g.moveTo(a.x, a.y); g.lineTo(b.x, b.y); g.lineTo(b.x + nx * wide, b.y + ny * wide); g.lineTo(a.x + nx * wide, a.y + ny * wide); g.fill();
    g.strokeStyle = '#14211D'; g.lineWidth = 1; g.beginPath(); g.moveTo(a.x, a.y); g.lineTo(b.x, b.y);
    if (on && m.mm) {
      const G = shiftPlane(H, cam(), m.offset), inv = invert(G), p = apply(inv, m.a), q = apply(inv, m.b), step = [1, 5, 10, 50, 100].find(s => L * s / m.mm >= 5) || 500;
      for (let i = 1, d; (d = i * step) < m.mm && i < 400; i++) { const t = d / m.mm, s = S(apply(G, { x: p.x + (q.x - p.x) * t, y: p.y + (q.y - p.y) * t })), len = i % 10 === 0 ? 14 : i % 5 === 0 ? 9 : 5; g.moveTo(s.x, s.y); g.lineTo(s.x + nx * len, s.y + ny * len); }
    }
    g.stroke();
    for (const e of [a, b]) {
      g.lineWidth = 4; g.strokeStyle = '#14211D'; ring(g, e, on ? 13 : 7); g.lineWidth = 2; g.strokeStyle = on ? '#FFCE3A' : '#fff'; ring(g, e, on ? 13 : 7);
      g.fillStyle = '#B3261E'; g.beginPath(); g.arc(e.x, e.y, 1.8, 0, 7); g.fill();
    }
    if (m.mm != null) {
      const t = mmText(m.mm) + (on ? ' มม.' : ''); g.font = `600 ${on ? 17 : 13}px Bai,sans-serif`; const w = g.measureText(t).width + 12, h = on ? 26 : 20;
      const x = Math.max(4, Math.min(W - w - 4, (a.x + b.x) / 2 - nx * (h / 2 + 8 + Math.abs(nx) * w / 2) - w / 2)), y = Math.max(4, Math.min(Hh - h - 4, (a.y + b.y) / 2 - ny * (h / 2 + 8) - h / 2));
      g.fillStyle = '#14211D'; g.fillRect(x, y, w, h); g.fillStyle = '#fff'; g.textBaseline = 'middle'; g.fillText(t, x + 6, y + h / 2 + 1);
    }
  }
  const ring = (g, p, r) => { g.beginPath(); g.arc(p.x, p.y, r, 0, 7); g.stroke(); };
  function draw() {
    const dpr = devicePixelRatio, g = cv.getContext('2d'); g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, W, Hh);
    g.imageSmoothingEnabled = z < 3; g.drawImage(photo, tx, ty, shot.w * z, shot.h * z);
    g.lineWidth = 2;
    for (const m of shot.markers) { g.strokeStyle = MARKERS[m.id].board === shot.board ? '#FFCE3A' : '#fff'; g.beginPath(); m.corners.forEach(p => { const s = S(p); g.lineTo(s.x, s.y); }); g.closePath(); g.stroke(); }
    shot.measures.forEach((m, i) => i !== sel && tape(g, m, false)); if (shot.measures[sel]) tape(g, shot.measures[sel], true);
    if (drag?.m) { // magnifier, on the side away from the finger
      const p = drag.m[drag.end], s = S(p), R = 62, k = Math.max(z * 4, 1.5), cx = s.x < W / 2 ? W - R - 10 : R + 10, cy = R + 10;
      g.save(); g.beginPath(); g.arc(cx, cy, R, 0, 7); g.fillStyle = '#0E4A3C'; g.fill(); g.clip(); g.imageSmoothingEnabled = k < 3; g.drawImage(photo, cx - p.x * k, cy - p.y * k, shot.w * k, shot.h * k);
      const o = drag.m[drag.end === 'a' ? 'b' : 'a']; g.strokeStyle = '#FFCE3A'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(cx, cy); g.lineTo(cx + (o.x - p.x) * k, cy + (o.y - p.y) * k); g.stroke();
      g.strokeStyle = '#B3261E'; g.beginPath(); for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { g.moveTo(cx + dx * 4, cy + dy * 4); g.lineTo(cx + dx * 22, cy + dy * 22); } g.stroke(); g.restore();
      g.lineWidth = 3; g.strokeStyle = '#fff'; ring(g, { x: cx, y: cy }, R);
    }
  }
  const touches = new Map(), at = e => { const r = cv.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; };
  function grab(p) { // selected tape first, then the rest
    const order = [sel, ...shot.measures.keys()].filter((v, i, a) => shot.measures[v] && a.indexOf(v) === i);
    for (const i of order) for (const e of ['a', 'b']) { const s = S(shot.measures[i][e]), d = Math.hypot(s.x - p.x, s.y - p.y), o = S(shot.measures[i][e === 'a' ? 'b' : 'a']); if (d < 30 && d <= Math.hypot(o.x - p.x, o.y - p.y)) return { i, end: e, m: shot.measures[i] }; }
  }
  cv.onpointerdown = e => {
    cv.setPointerCapture(e.pointerId); const p = at(e); touches.set(e.pointerId, p);
    if (touches.size === 1) { const h = grab(p); drag = h ? { ...h, dx: S(h.m[h.end]).x - p.x, dy: S(h.m[h.end]).y - p.y } : { pan: true }; if (h) { end = h.end; if (h.i !== sel) { sel = h.i; rows(); } } }
    else { if (drag?.m) save(); drag = { pinch: true }; }
    redraw();
  };
  cv.onpointermove = e => {
    const old = touches.get(e.pointerId); if (!old) return;
    const p = at(e);
    if (drag?.pinch && touches.size === 2) {
      const [o] = [...touches].filter(([k]) => k !== e.pointerId).map(([, v]) => v), k = Math.hypot(p.x - o.x, p.y - o.y) / (Math.hypot(old.x - o.x, old.y - o.y) || 1);
      zoom(k, { x: (old.x + o.x) / 2, y: (old.y + o.y) / 2 }, { x: (p.x + o.x) / 2, y: (p.y + o.y) / 2 });
    } else if (drag?.pan) { tx += p.x - old.x; ty += p.y - old.y; clampView(); }
    else if (drag?.m) moveTo(drag.m, drag.end, (p.x + drag.dx - tx) / z, (p.y + drag.dy - ty) / z);
    touches.set(e.pointerId, p); redraw();
  };
  cv.onpointerup = cv.onpointercancel = e => { touches.delete(e.pointerId); if (drag?.m) save(); drag = touches.size ? { pan: true } : null; redraw(); };
  function moveTo(m, e, x, y) { m[e] = { x: Math.max(0, Math.min(shot.w, x)), y: Math.max(0, Math.min(shot.h, y)), s: Math.max(1, 1 / z) }; // s: photo pixels one screen pixel covered when placed
    update(m); }
  function zoom(k, from, to = from) { const before = z, ix = (from.x - tx) / z, iy = (from.y - ty) / z; z = Math.max(Math.min(W / shot.w, Hh / shot.h), Math.min(10, before * k)); tx = to.x - ix * z; ty = to.y - iy * z; clampView(); }
  cv.addEventListener('wheel', e => { e.preventDefault(); zoom(Math.exp(-e.deltaY / 400), at(e)); redraw(); }, { passive: false });
  cv.onkeydown = e => { const d = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key], m = shot.measures[sel]; if (!d || !m) return; e.preventDefault(); moveTo(m, end, m[end].x + d[0], m[end].y + d[1]); save(); redraw(); };

  // --- list under the photo ---
  function addMeasure(label) {
    const c = { x: (W / 2 - tx) / z, y: (Hh / 2 - ty) / z }, half = Math.min(W * 0.2 / z, shot.w * 0.2), cl = (v, max) => Math.max(0, Math.min(max, v));
    const m = { label, a: { x: cl(c.x - half, shot.w), y: cl(c.y, shot.h), s: Math.max(1, 1 / z) }, b: { x: cl(c.x + half, shot.w), y: cl(c.y, shot.h), s: Math.max(1, 1 / z) }, offset: shot.measures.at(-1)?.offset || 0 };
    shot.measures.push(m); sel = shot.measures.length - 1; update(m); save(); rows(); redraw();
  }
  function rows() {
    const used = new Set(shot.measures.map(m => m.label));
    list.replaceChildren(
      el('div', { className: 'chips' }, [...view.presets.filter(p => !used.has(p)), 'วัดจุดอื่น'].map(p => button('+ ' + p, () => addMeasure(p)))),
      shot.measures.length ? el('p', { className: 'soft' }, 'ถ่างนิ้วซูมเข้าก่อนลากปลายสาย ค่า ± จะแคบลง') : '',
      ...shot.measures.map((m, i) => {
        const out = el('output', {}, valueNodes(m)); Object.defineProperty(m, 'out', { value: out, configurable: true, enumerable: false }); // not saved
        const far = el('select', { 'aria-label': 'จุดวัดอยู่ใกล้หรือไกลกว่า Marker' }, el('option', { value: 1 }, 'ใกล้กล้องกว่าแผ่น'), el('option', { value: -1, selected: m.offset < 0 }, 'ไกลกล้องกว่าแผ่น'));
        const gap = el('input', { type: 'text', inputMode: 'decimal', value: String(Math.abs(m.offset)), 'aria-label': 'ระยะเหลื่อม มิลลิเมตร' });
        far.onchange = gap.onchange = () => { const v = Math.abs(parseFloat(gap.value)) || 0; m.offset = far.value * Math.min(v, pose(H, cam()).distance * 0.8) || 0; gap.value = String(+Math.abs(m.offset).toFixed(1)); update(m); save(); redraw(); };
        const pick = () => { if (sel !== i) { sel = i; [...list.querySelectorAll('.m')].forEach((r, j) => r.classList.toggle('on', j === i)); redraw(); } };
        return el('div', { className: 'm' + (i === sel ? ' on' : ''), onpointerdown: pick, onfocusin: pick },
          el('div', { className: 'top' }, el('input', { value: m.label, maxLength: 60, 'aria-label': 'ชื่อค่าที่วัด', onchange: e => { m.label = e.target.value.trim() || 'ไม่มีชื่อ'; save(); } }), out),
          el('div', { className: 'off' }, far, gap, el('span', {}, 'มม.')),
          button('ลบเส้นนี้', () => { shot.measures.splice(i, 1); sel = Math.max(0, sel - (i <= sel ? 1 : 0)); save(); rows(); redraw(); }, 'danger'));
      }));
  }

  function status() {
    if (!H) return info.replaceChildren(el('p', { className: 'note bad' }, 'ไม่พบ Marker ในรูปนี้ จึงยังวัดไม่ได้ ถ่ายใหม่โดยให้เห็นขอบขาวรอบ Marker ครบทุกด้าน ไม่มีแสงสะท้อน และไม่เบลอ'), button('ถ่ายใหม่', () => capture(pet, key), 'main'));
    const p = pose(H, cam()), q = quality(shot.markers, shot.board, shot.printScale), notes = [], boards = boardsIn(shot.markers);
    if (shot.f35 && shot.f35 < 20) notes.push('รูปนี้ถ่ายด้วยเลนส์ 0.5x ขอบภาพบิดเบี้ยว ถ่ายใหม่ด้วย 1x หรือ 2x');
    if (p.tilt > 12) notes.push(`กล้องเอียงจากแผ่น Marker ${p.tilt.toFixed(0)}° แอปแก้ให้แล้วเฉพาะจุดที่อยู่ในระนาบเดียวกับแผ่น`);
    if (q.bendPx > 2.5) notes.push('มุม Marker ไม่เรียงเป็นแผ่นเรียบ กระดาษอาจงอหรือถูกตัดแยก');
    for (const o of q.others) if (Math.abs(o.error) > 0.03) notes.push(`${boardName(o.board)} อ่านขนาดเพี้ยนไป ${(o.error * 100).toFixed(1)}% แสดงว่าสองแผ่นอยู่ห่างจากกล้องไม่เท่ากัน เลือกแผ่นอ้างอิงที่อยู่ระยะเดียวกับจุดวัดได้ใน “ปรับเทียบรูปนี้”`);
    const good = q.others.filter(o => Math.abs(o.error) <= 0.03);
    const number = (value, change) => el('input', { type: 'text', inputMode: 'decimal', value, onchange: e => { const v = parseFloat(e.target.value); if (v > 0) change(v); compute(); save(); status(); rows(); redraw(); } });
    const wasOpen = info.querySelector('details')?.open;
    info.replaceChildren(
      el('p', {}, `อ้างอิง${boardName(shot.board)} กล้องห่างประมาณ ${(p.distance / 10).toFixed(0)} ซม. ถ้าจุดวัดเหลื่อมจากแผ่น 10 มม. ค่าจะเพี้ยน ${(1000 / p.distance).toFixed(1)}%`),
      ...notes.map(t => el('p', { className: 'note bad' }, t)),
      good.length ? el('p', { className: 'note' }, `ตรวจทานกับ Marker อีกแผ่น คลาดเคลื่อน ${(Math.max(...good.map(o => Math.abs(o.error))) * 100).toFixed(1)}%`) : '',
      el('details', { open: !!wasOpen }, el('summary', {}, 'ปรับเทียบรูปนี้'), el('div', { className: 'stack' },
        boards.length > 1 ? el('label', {}, 'แผ่นอ้างอิง', el('select', { onchange: e => { shot.board = e.target.value; compute(); save(); status(); rows(); redraw(); } }, boards.map(b => el('option', { value: b, selected: b === shot.board }, boardName(b))))) : '',
        el('label', {}, 'ระยะจากกล้องถึงแผ่น Marker (มม.)', number(p.distance.toFixed(0), v => {
          for (let i = 0; i < 8; i++) shot.f *= v / pose(H, cam()).distance;
          setting('focal-' + shot.source, shot.f / Math.hypot(shot.w, shot.h)); })),
        el('small', {}, shot.f35 ? 'คำนวณจากข้อมูลเลนส์ในรูป มีผลเฉพาะเส้นที่ใส่ระยะเหลื่อม' : 'รูปนี้ไม่มีข้อมูลเลนส์ ค่านี้จึงเป็นการประมาณ ถ้าจะใส่ระยะเหลื่อม ให้วัดระยะจริงแล้วกรอกหนึ่งครั้ง แอปจะจำไว้'),
        el('label', {}, 'เส้น 100 มม. บนกระดาษ วัดได้จริงกี่ มม.', number(String(+(shot.printScale * 100).toFixed(2)), v => { if (v >= 80 && v <= 120) shot.printScale = v / 100; })))));
  }

  show(el('header', { className: 'mat' }, button('‹ กลับ', () => (location.hash = '/' + id), 'quiet'), el('h1', {}, view.name), button('ถ่ายใหม่', () => capture(pet, key), 'quiet')),
    cv, el('main', { className: 'wrap' }, list, info));
  compute(); status(); if (H) rows();
  const ro = new ResizeObserver(() => {
    if (!cv.isConnected) return ro.disconnect();
    const first = !W; W = cv.clientWidth; Hh = cv.clientHeight; cv.width = Math.round(W * devicePixelRatio); cv.height = Math.round(Hh * devicePixelRatio);
    if (first) z = 0; clampView(); draw();
  });
  ro.observe(cv); document.fonts?.ready.then(redraw);
}

// ---------- backup ----------
const dataUrl = blob => new Promise((ok, no) => { const r = new FileReader(); r.onload = () => ok(r.result); r.onerror = () => no(r.error); r.readAsDataURL(blob); });
async function backup() {
  const file = await busy('กำลังรวมรูปและค่าที่วัด…', async () => {
    const pets = await allPets(), parts = [`{"app":"pet-measure","version":1,"pets":${JSON.stringify(pets)},"photos":{`]; let n = 0;
    for (const p of pets) for (const k in p.shots) { const b = await getPhoto(`${p.id}/${k}`); if (b) parts.push(`${n++ ? ',' : ''}${JSON.stringify(`${p.id}/${k}`)}:"${await dataUrl(b)}"`); }
    return new File([...parts, '}}'], `pet-measure-${new Date().toISOString().slice(0, 10)}.json`, { type: 'application/json' });
  });
  if (!file) return;
  // iOS shares only from a fresh tap, so the file is built first and saved from this second button
  const d = dialog(el('h2', {}, 'ไฟล์สำรองพร้อมแล้ว'), el('p', {}, `${file.name} (${(file.size / 1e6).toFixed(1)} MB)`), button('บันทึกไฟล์', async () => {
    if (navigator.canShare?.({ files: [file] })) { try { await navigator.share({ files: [file] }); } catch { return; } }
    else { const a = el('a', { href: URL.createObjectURL(file), download: file.name }); a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 60000); }
    d.close();
  }, 'main'), button('ยกเลิก', () => d.close(), 'quiet'));
}

// A backup file can come from anywhere: rebuild every record from checked fields only.
function cleanPet(p) {
  const num = (v, lo, hi) => { v = +v; if (!(v >= lo && v <= hi)) throw 0; return v; }, str = v => String(v ?? '').slice(0, 2000), pt = q => ({ x: num(q.x, -1e5, 1e5), y: num(q.y, -1e5, 1e5), ...(q.s && { s: num(q.s, 1, 1e4) }) });
  const pet = { id: str(p.id), name: str(p.name).slice(0, 60) || 'ไม่มีชื่อ', species: str(p.species).slice(0, 20), note: str(p.note), created: num(p.created, 0, 1e14), shots: {} };
  if (!/^[a-z0-9]{4,24}$/.test(pet.id)) throw 0;
  for (const k in VIEWS) {
    const s = p.shots?.[k]; if (!s) continue;
    if (!/^data:image\/jpeg;base64,[\w+/=]+$/.test(s.thumb)) throw 0;
    const markers = s.markers.filter(m => MARKERS[m.id] && m.corners.length === 4).map(m => ({ id: +m.id, corners: m.corners.map(pt) }));
    pet.shots[k] = { w: num(s.w, 1, 1e5), h: num(s.h, 1, 1e5), markers, source: s.source === 'live' ? 'live' : 'file', f35: s.f35 ? num(s.f35, 1, 2000) : null, board: boardsIn(markers).includes(s.board) ? s.board : boardsIn(markers)[0] || null,
      printScale: num(s.printScale, 0.5, 2), taken: num(s.taken, 0, 1e14), thumb: s.thumb, f: num(s.f, 1, 1e6),
      measures: s.measures.slice(0, 200).map(m => ({ label: str(m.label).slice(0, 60), a: pt(m.a), b: pt(m.b), offset: num(m.offset, -1e5, 1e5), mm: m.mm == null ? null : num(m.mm, 0, 1e7), margin: m.mm == null ? null : num(m.margin, 0, 1e9) })) };
  }
  return pet;
}
async function restore(file) {
  await busy('กำลังนำเข้า…', async () => {
    let data, pets;
    try { data = JSON.parse(await file.text()); if (data.app !== 'pet-measure') throw 0; pets = data.pets.map(cleanPet); } catch { throw new Error('ไฟล์นี้ไม่ใช่ไฟล์สำรองของแอป หรือไฟล์เสียหาย ข้อมูลเดิมไม่ถูกแตะ'); }
    const have = new Set((await allPets()).map(p => p.id)), same = pets.filter(p => have.has(p.id));
    if (same.length && !confirm(`มี ${same.map(p => p.name).join(', ')} ในเครื่องแล้ว แทนที่ด้วยข้อมูลจากไฟล์สำรองไหม`)) pets = pets.filter(p => !have.has(p.id));
    for (const p of pets) {
      for (const k in p.shots) { const u = data.photos?.[`${p.id}/${k}`]; if (/^data:image\/(jpeg|png);base64,/.test(u)) await putPhoto(`${p.id}/${k}`, await (await fetch(u)).blob()); else delete p.shots[k]; }
      await store('pets', 'readwrite', s => s.put(p));
    }
    await home(); tell('นำเข้าแล้ว', `เพิ่มข้อมูล ${pets.length} ตัว`);
  });
}

// ---------- routes: #/petId/view ----------
async function route() {
  const [, id, key] = location.hash.split('/');
  try { await (id && VIEWS[key] ? measureScreen(id, key) : id ? petScreen(id) : home()); }
  catch (e) { console.error(e); show(el('main', { className: 'wrap' }, el('h1', {}, 'เปิดหน้านี้ไม่ได้'), el('p', {}, e.message))); }
}
addEventListener('hashchange', route);
route();
if ('serviceWorker' in navigator && isSecureContext) navigator.serviceWorker.register('sw.js').catch(console.warn);
