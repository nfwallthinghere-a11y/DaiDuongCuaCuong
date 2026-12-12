'use strict';
/* Kiểm tra bằng browser thật: luồng ảnh đại diện của top 3, từ lúc bấm nút
   cho tới lúc ảnh hiện trong khung WANTED ngoài trang chủ.
   Chạy: node tests/photo.e2e.js      (tự bật dev-server, tự tắt)
   Cần: npm i playwright   — thiếu playwright thì test tự bỏ qua, không báo trượt.
   Có file này vì lỗi "chụp xong ảnh không lên bảng" đã lọt lưới hai lần:
   một lần do cache Apps Script, một lần do ảnh vượt trần ô Google Sheets. */
const { spawn } = require('child_process');
const path = require('path');
const fs = require('fs');

let chromium;
try { chromium = require('playwright').chromium; }
catch (e) { console.log('Bỏ qua photo.e2e: chưa cài playwright (npm i playwright)'); process.exit(0); }

const B = 'http://localhost:5173';
const ANH = path.join(__dirname, 'anh-thu.jpg');
let pass = 0, fail = 0;
const ok = (n, c, note) => c ? (pass++, console.log('  ok   ' + n + (note ? ' — ' + note : '')))
                             : (fail++, console.log('  FAIL ' + n + (note ? ' — ' + note : '')));

/* Ảnh thử: JPEG nhỏ tự sinh, để repo không phải mang theo file nhị phân. */
function taoAnhThu() {
  if (fs.existsSync(ANH)) return;
  /* 2x2 JPEG hợp lệ, phóng to trong canvas vẫn cho ra ảnh thật. */
  fs.writeFileSync(ANH, Buffer.from(
    '/9j/4AAQSkZJRgABAQEAYABgAAD/2wBDAAgGBgcGBQgHBwcJCQgKDBQNDAsLDBkSEw8UHRofHh0a' +
    'HBwgJC4nICIsIxwcKDcpLDAxNDQ0Hyc5PTgyPC4zNDL/wAALCAACAAIBAREA/8QAHwAAAQUBAQEB' +
    'AQEAAAAAAAAAAAECAwQFBgcICQoL/8QAtRAAAgEDAwIEAwUFBAQAAAF9AQIDAAQRBRIhMUEGE1Fh' +
    'ByJxFDKBkaEII0KxwRVS0fAkM2JyggkKFhcYGRolJicoKSo0NTY3ODk6Q0RFRkdISUpTVFVWV1hZ' +
    'WmNkZWZnaGlqc3R1dnd4eXqDhIWGh4iJipKTlJWWl5iZmqKjpKWmp6ipqrKztLW2t7i5usLDxMXG' +
    'x8jJytLT1NXW19jZ2uHi4+Tl5ufo6erx8vP09fb3+Pn6/9oACAEBAAA/APn+v//Z', 'base64'));
}

function doi(ms) { return new Promise(r => setTimeout(r, ms)); }

(async () => {
  taoAnhThu();
  const srv = spawn(process.execPath, [path.join(__dirname, 'dev-server.js')],
    { stdio: 'ignore', env: Object.assign({}, process.env, { GAS_URL: '' }) });
  const dong = () => { try { srv.kill(); } catch (e) {} };
  process.on('exit', dong);

  /* chờ dev-server sẵn sàng */
  let san = false;
  for (let i = 0; i < 40 && !san; i++) {
    await doi(250);
    try { const r = await fetch(B + '/api/health'); san = r.ok; } catch (e) {}
  }
  if (!san) { console.log('  FAIL dev-server không lên'); dong(); process.exit(1); }

  const br = await chromium.launch();
  const ctx = await br.newContext({ viewport: { width: 420, height: 880 } });
  const pg = await ctx.newPage();
  const posts = [], errs = [];
  pg.on('request', r => { if (r.url().includes('/api/photo')) posts.push(r.postData() || ''); });
  pg.on('pageerror', e => errs.push(e.message));

  async function dangKy(ten, th) {
    await pg.goto(B, { waitUntil: 'networkidle' });
    await pg.evaluate(() => localStorage.clear());
    await pg.goto(B, { waitUntil: 'networkidle' });
    await pg.click('#bStart');
    await pg.waitForSelector('#fTen', { timeout: 5000 });
    await pg.fill('#fTen', ten); await pg.fill('#fTh', th);
    await pg.check('#fOk'); await pg.click('#bGo');
    await doi(1500);
  }
  async function ketThuc(diem) {
    await pg.evaluate(d => {
      if (typeof startGame === 'function' && ST !== 'play') startGame();
      GS.score = d; GS.apples = 5; GS.legs = 3; GS.tp = 200;
      GS.hits = 50; GS.shots = 60; GS.bestCombo = 5;
      endRun('test');
    }, diem);
    await doi(2500);
  }

  console.log('Ảnh đại diện top 3 (browser thật)');

  /* ---- người thứ nhất: chọn ảnh từ thư viện ---- */
  await dangKy('Nguoi Mot', '@alice.test');
  await ketThuc(9999);

  const btns = await pg.evaluate(() => [...document.querySelectorAll('#topBox button')].map(x => x.id));
  ok('vào top 3 thì hiện đủ 3 lựa chọn ảnh', btns.join(',') === 'pShot,pLib,pDef', btns.join(','));

  await pg.evaluate(() => {
    window.__capt = [];
    const real = HTMLInputElement.prototype.click;
    HTMLInputElement.prototype.click = function () {
      if (this.type === 'file') window.__capt.push(this.getAttribute('capture'));
      return real.apply(this, arguments);
    };
  });

  let fc = pg.waitForEvent('filechooser');
  await pg.click('#pShot'); await (await fc).setFiles(ANH); await doi(900);
  ok('nút chụp ảnh đặt capture=user (mở thẳng camera trước)',
     (await pg.evaluate(() => window.__capt[0])) === 'user');

  await pg.click('#pRetry'); await doi(400);
  fc = pg.waitForEvent('filechooser');
  await pg.click('#pLib'); await (await fc).setFiles(ANH); await doi(900);
  ok('nút thư viện KHÔNG đặt capture (có capture là điện thoại giấu thư viện)',
     (await pg.evaluate(() => window.__capt[1])) === null);

  const prev = await pg.evaluate(() => {
    const i = document.querySelector('#topBox .wphoto img');
    return i ? { s: i.src.slice(0, 23), len: i.src.length } : null;
  });
  ok('hiện ảnh xem trước trong khung WANTED', !!prev && prev.s === 'data:image/jpeg;base64,');
  ok('ảnh nén dưới 44.000 ký tự (trần một ô Google Sheets là 50.000)',
     !!prev && prev.len < 44000, prev ? prev.len + ' ký tự' : '-');

  await pg.click('#pSave'); await doi(2500);
  ok('đã gọi POST /api/photo', posts.length === 1);
  const body = JSON.parse(posts[0] || '{}');
  ok('gửi kèm tên Threads đã chuẩn hoá', body.threads === 'alice.test', String(body.threads));
  ok('gửi kèm token xác thực', !!body.token);
  ok('máy chủ báo lưu xong',
     /Đã lưu ảnh/i.test(await pg.evaluate(() => ($('#topBox .topnote') || {}).textContent || '')));

  /* ---- bảng xếp hạng phải trả ảnh về, và trả ổn định ---- */
  const l1 = await pg.evaluate(async () => (await (await fetch('/api/leaderboard?n=4')).json()).top);
  ok('bảng xếp hạng trả kèm ảnh cho hạng 1', typeof l1[0].anh === 'string');
  const l2 = await pg.evaluate(async () =>
    (await (await fetch('/api/leaderboard?n=4&lan=2')).json()).top);
  ok('gọi lần hai vẫn còn ảnh (lỗi cache cũ làm mất đúng ở lần này)',
     typeof l2[0].anh === 'string');

  /* ---- bục WANTED ngoài trang chủ ---- */
  await pg.evaluate(async () => {
    if (typeof toLanding === 'function') toLanding();
    const j = await (await fetch('/api/leaderboard?n=12')).json();
    if (j.ok) { window.LB = j.top; drawLB(); }
    if (typeof closeSheet === 'function') closeSheet();
  });
  await doi(900);
  const pod = await pg.evaluate(() => [...document.querySelectorAll('#podium .wphoto img')]
    .map(i => ({ s: i.src.indexOf('data:') === 0 ? 'data:' + i.src.slice(5, 20)
                : i.src.replace(/^.*\//, ''), w: i.naturalWidth })));
  ok('bục luôn đủ 3 khung', pod.length === 3);
  ok('hạng 1 vẽ ảnh người chơi', pod[0].s.indexOf('data:image/jpeg') === 0, pod[0].s);
  ok('ảnh hạng 1 giải mã được, không phải base64 đứt', pod[0].w > 0, pod[0].w + 'px');
  ok('hạng 2 và 3 rơi về ảnh Minh Cương mặc định',
     pod[1].s === 'pmc2.webp' && pod[2].s === 'pmc3.webp', pod[1].s + ' , ' + pod[2].s);

  /* ---- người thứ hai: chọn ảnh mặc định ---- */
  posts.length = 0;
  await dangKy('Nguoi Hai', '@bob.test');
  await ketThuc(8888);
  const b2 = await pg.evaluate(() => [...document.querySelectorAll('#topBox button')].map(x => x.id));
  ok('người thứ hai cũng được mời chọn ảnh', b2.join(',') === 'pShot,pLib,pDef');
  await pg.click('#pDef'); await doi(2200);
  ok('chọn ảnh Minh Cương vẫn gọi /api/photo', posts.length === 1);
  ok('gửi ảnh rỗng, không gửi ảnh nào', JSON.parse(posts[0] || '{}').anh === '');
  ok('báo đúng là sẽ dùng ảnh Minh Cương',
     /ảnh Minh Cương/i.test(await pg.evaluate(() => ($('#topBox .topnote')||{}).textContent||'')));
  const l3 = await pg.evaluate(async () =>
    (await (await fetch('/api/leaderboard?n=4&lan=3')).json()).top);
  ok('người chọn mặc định không có ảnh trong bảng xếp hạng',
     typeof l3.find(x => x.ten === 'Nguoi Hai').anh !== 'string');

  /* ---- người thứ ba lấp nốt hạng 3, người thứ tư phải rớt khỏi top ---- */
  await dangKy('Nguoi Ba', '@carol.test');
  await ketThuc(7777);
  await pg.click('#pDef'); await doi(1800);

  await dangKy('Nguoi Bon', '@dave.test');
  await ketThuc(1);
  const b3 = await pg.evaluate(() => ($('#topBox') || {}).innerHTML || '');
  ok('đứng ngoài top 3 thì không hiện phần chọn ảnh', b3.indexOf('pShot') < 0,
     b3.replace(/<[^>]*>/g, ' ').trim().slice(0, 70));

  ok('không có lỗi JS nào trên trang', errs.length === 0, errs.join(' | ').slice(0, 160));

  await br.close(); dong();
  console.log('\n' + pass + ' ok, ' + fail + ' fail');
  process.exit(fail ? 1 : 0);
})().catch(e => { console.log('CRASH ' + e.message); process.exit(2); });
