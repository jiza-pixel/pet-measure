// node webkit.cjs [url] - full flow in Safari's engine at iPhone size: add pet, load photo, detect, drag, save, reload, offline.
const { webkit, devices } = require('playwright'), assert = require('assert'), http = require('http'), fs = require('fs'), path = require('path');
const root = path.resolve(__dirname, '../app'), types = { '.html': 'text/html', '.js': 'text/javascript', '.webmanifest': 'application/manifest+json', '.woff2': 'font/woff2', '.png': 'image/png', '.pdf': 'application/pdf' };
const server = http.createServer((q, r) => { let f = path.join(root, decodeURIComponent(new URL(q.url, 'http://x').pathname)); if (f.endsWith(path.sep)) f += 'index.html'; fs.readFile(f, (e, b) => { r.writeHead(e ? 404 : 200, { 'content-type': types[path.extname(f)] || 'application/octet-stream' }); r.end(b); }); });
(async () => {
  await new Promise(r => server.listen(8124, '127.0.0.1', r));
  const browser = await webkit.launch(), ctx = await browser.newContext({ ...devices['iPhone 15 Pro'] }), page = await ctx.newPage(), errors = [];
  page.on('pageerror', e => errors.push(e.message)); page.on('console', m => m.type() === 'error' && errors.push(m.text())); page.on('dialog', d => d.accept()); page.setDefaultTimeout(20000);
  await page.goto(process.argv[2] || 'http://localhost:8124/'); console.log('testing', page.url(), 'secure', await page.evaluate(() => isSecureContext));
  await page.getByRole('button', { name: 'เพิ่มสัตว์เลี้ยง' }).click(); await page.locator('dialog input').fill('ทดสอบ'); await page.locator('dialog button.main').click();
  await page.locator('.unfold button', { hasText: 'ด้านซ้าย' }).click(); const t = Date.now();
  await page.locator('dialog input[type=file]').setInputFiles(path.join(__dirname, 'test-photo.jpg')); await page.locator('.view').waitFor({ timeout: 15000 }).catch(async e => { console.log(errors, await page.locator('body').innerText()); await page.screenshot({ path: 'webkit.png' }); throw e; }); console.log('photo to measuring screen', Date.now() - t, 'ms');
  await page.getByRole('button', { name: '+ ความยาวลำตัว' }).click();
  const box = await page.locator('.view').boundingBox(), W = 4032, H = 3024, z = Math.min(box.width / W, box.height / H), at = (x, y) => [box.x + (box.width - W * z) / 2 + x * z, box.y + (box.height - H * z) / 2 + y * z];
  const half = Math.min(box.width * .2 / z, W * .2), drag = async (a, b) => { await page.mouse.move(...a); await page.mouse.down(); await page.mouse.move(...b, { steps: 5 }); };
  await drag(at(W / 2 - half, H / 2), at(1839.2, 1455.4)); await page.mouse.up(); await drag(at(W / 2 + half, H / 2), at(2545, 1470.4)); await page.waitForTimeout(200); await page.screenshot({ path: 'webkit.png' }); await page.mouse.up();
  const v = await page.locator('.m output').innerText(); console.log('true 400 mm, WebKit reads', v); assert(Math.abs(parseFloat(v) - 400) < parseFloat(v.split('±')[1])); // unzoomed: WebKit rounds the pointer to whole screen pixels, about 6 mm here
  // two photos of the same scene, 28 degrees apart; the end points stand 70 mm in front of and 40 mm behind the sheet, 615.8 mm apart
  const T = [[[531.6, 1717.4], [1782.9, 1869.2]], [[699.9, 1755.4], [1797.8, 1862.9]]]; await page.getByRole('button', { name: '‹ กลับ' }).click(); await page.locator('.unfold button', { hasText: 'ด้านขวา' }).click();
  await page.locator('dialog input[type=file]').setInputFiles([1, 2].map(n => path.join(__dirname, `test-pair-${n}.jpg`))); await page.locator('.tabs').waitFor(); await page.getByRole('button', { name: '+ ความยาวลำตัว' }).click();
  const b2 = await page.locator('.view').boundingBox(), k = Math.min(b2.width / 3024, b2.height / 4032), on = (x, y) => [b2.x + (b2.width - 3024 * k) / 2 + x * k, b2.y + (b2.height - 4032 * k) / 2 + y * k], ends = async () => page.evaluate(async () => { const m = (await allPets())[0].shots.right.measures[0]; return [m.a, m.b, m.a2, m.b2]; });
  let [a, b] = await ends(); await drag(on(a.x, a.y), on(...T[0][0])); await page.mouse.up(); await drag(on(b.x, b.y), on(...T[0][1])); await page.mouse.up();
  const one = parseFloat(await page.locator('.m output').innerText()); await page.getByRole('button', { name: 'รูปที่ 2', exact: true }).click(); await page.waitForTimeout(800);
  const guess = await page.evaluate(async () => { const s = (await allPets())[0].shots.right, [v, w] = [s, s.second].map(p => solveView(p, s.board, s.printScale)); return ['a', 'b'].map(e => apply(w.H, apply(invert(v.H), s.measures[0][e]))); });
  await drag(on(guess[0].x, guess[0].y), on(...T[1][0])); await page.waitForTimeout(200); await page.screenshot({ path: 'webkit.png' }); await page.mouse.up(); await drag(on(guess[1].x, guess[1].y), on(...T[1][1])); await page.mouse.up(); await page.waitForTimeout(200);
  const two = await page.locator('.m output').innerText(), said = (await page.locator('.m .note').allInnerTexts()).join(' '); console.log('true 615.8 mm off the sheet: one photo', one, '| two photos', two, '|', said); assert(Math.abs(parseFloat(two) - 615.8) < parseFloat(two.split('±')[1]) && said.includes('3 มิติ') && /มุมต่างกันแค่ 26° ถ้าถ่ายรูปที่ 2 ใหม่ ให้ก้าวไปทางขวาไกลกว่าเดิมอีกราว \d+ ซม\./.test(said), said);
  await page.goBack(); await page.goBack(); await page.locator('.m output').waitFor();
  await page.evaluate(() => navigator.serviceWorker?.ready.then(() => 1)); await page.waitForTimeout(500); server.close(); server.closeAllConnections(); if (process.argv[2]) await ctx.setOffline(true);
  let offline = 'offline reload ok'; try { await page.reload(); await page.locator('.m output').waitFor(); assert.equal(await page.locator('.m output').innerText(), v); } catch (e) { offline = 'OFFLINE FAILED ' + e.message.slice(0, 200); }
  console.log(offline); console.log('errors', errors); await browser.close(); process.exit(errors.length || offline.includes('FAILED') ? 1 : 0);
})().catch(e => { console.error(e.message); process.exit(1); });
