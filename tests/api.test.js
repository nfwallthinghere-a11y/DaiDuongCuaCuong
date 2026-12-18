'use strict';
/* Test API với một Apps Script giả. Chạy: node tests/api.test.js
   Chỉ kiểm tra đăng ký, lưu điểm và hàm dùng chung khi thiếu các API khác:
   node tests/api.test.js --gameplay-only */
const http = require('http');
const assert = require('assert');

const JPEG = 'data:image/jpeg;base64,' + Buffer.alloc(900, 'A').toString();
let appended = [];          // các lần gọi action=append
let failNext = false;
const gameplayOnly = process.argv.includes('--gameplay-only');

const gas = http.createServer((req, res) => {
  let body = '';
  req.on('data', c => body += c);
  req.on('end', () => {
    const p = JSON.parse(body || '{}');
    const reply = o => { res.writeHead(200, { 'Content-Type': 'application/json' });
                         res.end(JSON.stringify(o)); };
    if (p.secret !== 'S3CRET') return reply({ ok: false, error: 'unauthorized' });
    if (failNext) { failNext = false; return reply({ ok: false, error: 'gas_boom' }); }
    if (p.action === 'ping') return reply({ ok: true });
    if (p.action === 'append') {
      appended.push(p);
      return reply({ ok: true, n: p.rows.length });
    }
    if (p.action === 'top') return reply({ ok: true, top: [
      { ten: 'Ngọc Anh', sdt: 'ngocanh', diem: 4200, dao: 5, anh: JPEG },
      { ten: 'Minh',     sdt: 'minh_k', diem: 3100, dao: 4, anh: 'javascript:alert(1)' },
      { ten: 'Lan',      sdt: 'lan', diem: 2900, dao: 3 },
      { ten: 'Tú',       sdt: 'tu', diem: 2000, dao: 2, anh: JPEG },
    ] });
    reply({ ok: false, error: 'bad_action' });
  });
});

function mockRes() {
  return { statusCode: 0, _h: {}, _b: '',
    setHeader(k, v) { this._h[k] = v; }, writeHead(s) { this.statusCode = s; },
    end(s) { this._b = s || ''; this.done = true; },
    json() { return JSON.parse(this._b || '{}'); } };
}
function mockReq(method, body, url) {
  return { method, url: url || '/', headers: { 'user-agent': 'test-agent',
    'x-forwarded-for': '203.0.113.' + Math.floor(Math.random() * 250) }, body,
    socket: { remoteAddress: '203.0.113.9' } };
}
const run = (h, req) => { const res = mockRes(); return h(req, res).then(() => res); };

let pass = 0, fail = 0;
function t(name, fn) {
  return fn().then(() => { pass++; console.log('  ok   ' + name); },
                   e => { fail++; console.log('  FAIL ' + name + '\n       ' + e.message); });
}

let skipped = 0;
const fullTest = gameplayOnly ? async () => { skipped++; } : t;

gas.listen(0, '127.0.0.1', async () => {
  process.env.GAS_URL = 'http://127.0.0.1:' + gas.address().port;
  process.env.GAS_SECRET = 'S3CRET';
  process.env.PLAYER_SECRET = 'P-SECRET';
  process.env.IP_SALT = 'salt';

  const reg = require('../api/register.js');
  const score = require('../api/score.js');
  const lb = gameplayOnly ? null : require('../api/leaderboard.js');
  const photo = gameplayOnly ? null : require('../api/photo.js');
  const health = gameplayOnly ? null : require('../api/health.js');
  const L = require('../api/_lib.js');

  console.log('\nCướp Biển Giữ Táo — API tests\n');

  await t('register: từ chối tên Threads sai', async () => {
    const r = await run(reg, mockReq('POST', { ten: 'Ngọc Anh', threads: 'a', dongY: true }));
    assert.strictEqual(r.statusCode, 400);
    assert.strictEqual(r.json().error, 'threads');
  });

  await t('register: từ chối khi chưa tích đồng ý', async () => {
    const r = await run(reg, mockReq('POST', { ten: 'Ngọc Anh', threads: '@NgocAnh' }));
    assert.strictEqual(r.json().error, 'chua_dong_y');
  });

  await t('register: từ chối tên quá ngắn', async () => {
    const r = await run(reg, mockReq('POST', { ten: 'A', threads: '@NgocAnh', dongY: true }));
    assert.strictEqual(r.json().error, 'ten');
  });

  await t('register: ghi NguoiChoi + trả token, không lưu link Zalo', async () => {
    appended = [];
    const r = await run(reg, mockReq('POST', { ten: '  Ngọc   Anh ', threads: '  @NgocAnh  ', dongY: true }));
    const j = r.json();
    assert.ok(j.ok && j.token, 'phải có token');
    assert.strictEqual(appended.length, 1);
    const row = appended[0].rows[0];
    assert.strictEqual(appended[0].sheet, 'NguoiChoi');
    assert.strictEqual(row[1], 'Ngọc Anh', 'tên phải được chuẩn hoá khoảng trắng');
    assert.strictEqual(row[2], 'ngocanh', 'viết hoa và khoảng trắng phải được chuẩn hoá');
    assert.strictEqual(row[3], 'Có', 'cột sau số là Đồng ý liên hệ, không còn link Zalo');
    assert.ok(/^[0-9a-f]{12}$/.test(row[4]), 'IP phải được băm, không lưu thô');
    assert.ok(!row.some(c => String(c).includes('zalo.me')), 'không lưu link Zalo nữa');
  });

  await t('register: chặn formula injection trong tên', async () => {
    appended = [];
    await run(reg, mockReq('POST', { ten: '=HYPERLINK("http://x")', threads: 'formula_x', dongY: true }));
    assert.ok(appended[0].rows[0][1].startsWith("'="), 'ô phải có dấu nháy dẫn');
  });

  await t('score: ghi DiemSo, tính độ chính xác, xác thực token', async () => {
    appended = [];
    const token = L.signToken('Ngọc Anh', 'ngocanh');
    const r = await run(score, mockReq('POST', { ten: 'Ngọc Anh', threads: 'ngocanh', diem: 4200,
      tao: 6, dao: 5, giay: 240, hits: 150, shots: 300, combo: 5, ketThuc: 'het_tao',
      luc: 1764500000000, token }));
    assert.ok(r.json().ok, 'phan hoi: '+JSON.stringify(r.json()));
    const row = appended[0].rows[0];
    assert.strictEqual(appended[0].sheet, 'DiemSo');
    assert.strictEqual(row[3], 4200);
    assert.strictEqual(row[7], 50, 'độ chính xác 150/300 = 50%');
    assert.strictEqual(row[11], '', 'không cảnh báo');
    assert.strictEqual(row[12], 'Có', 'token hợp lệ');
  });

  await t('score: token giả -> Xác thực = Không', async () => {
    appended = [];
    await run(score, mockReq('POST', { ten: 'Ngọc Anh', threads: '@NgocAnh', diem: 100, tao: 8,
      dao: 0, giay: 30, hits: 5, shots: 9, combo: 2, token: 'abc.def', luc: 1 }));
    assert.strictEqual(appended[0].rows[0][12], 'Không');
  });

  await t('score: điểm vô lý vẫn ghi nhưng bị đánh dấu cảnh báo', async () => {
    appended = [];
    const r = await run(score, mockReq('POST', { ten: 'Minh', threads: 'minh_k', diem: 999999,
      tao: 8, dao: 0, giay: 10, hits: 2, shots: 1, combo: 5, luc: 2 }));
    assert.ok(r.json().ok, 'vẫn nhận');
    const warn = appended[0].rows[0][11];
    assert.ok(/điểm cao bất thường/.test(warn), warn);
    assert.ok(/số phát trúng/.test(warn), warn);
  });

  await t('score: từ chối số liệu không phải số', async () => {
    const r = await run(score, mockReq('POST', { ten: 'Minh', threads: 'minh_k', diem: 'nhiều',
      tao: 1, dao: 1, giay: 1, hits: 1, shots: 1, combo: 1 }));
    assert.strictEqual(r.json().error, 'so_lieu');
  });

  await fullTest('leaderboard: không trả về tên Threads', async () => {
    const r = await run(lb, mockReq('GET', null, '/api/leaderboard?n=4'));
    const j = r.json(), raw = JSON.stringify(j);
    assert.strictEqual(j.top.length, 4);
    assert.strictEqual(j.top[0].sdt, undefined, 'không còn trường định danh');
    assert.ok(!raw.includes('ngocanh'), 'tên Threads không được lọt ra');
    assert.ok(!raw.includes('minh_k'), 'kể cả của người khác');
    assert.ok(j.top[0].diem > j.top[1].diem, 'phải sắp giảm dần');
  });

  await fullTest('leaderboard: mã ẩn danh ổn định và không suy ngược ra số', async () => {
    const r = await run(lb, mockReq('GET', null, '/api/leaderboard?n=4'));
    const j = r.json();
    assert.ok(/^[0-9a-f]{10}$/.test(j.top[0].id), 'id phải là băm hex');
    assert.notStrictEqual(j.top[0].id, j.top[1].id, 'hai số khác nhau cho id khác nhau');
    assert.strictEqual(j.top[0].id, L.idChoi('ngocanh'), 'cùng tài khoản thì cùng id');
    assert.ok(!Buffer.from(j.top[0].id, 'hex').toString().includes('ngocanh'), 'không chứa tên gốc');
  });

  await fullTest('leaderboard: ảnh chỉ cho 3 hạng đầu, loại data URL giả', async () => {
    const r = await run(lb, mockReq('GET', null, '/api/leaderboard?n=4'));
    const j = r.json();
    assert.ok(j.top[0].anh && j.top[0].anh.startsWith('data:image/jpeg'), 'hạng 1 có ảnh');
    assert.strictEqual(j.top[1].anh, undefined, 'javascript: phải bị loại');
    assert.strictEqual(j.top[2].anh, undefined, 'hạng 3 không gửi ảnh thì bỏ trống');
    assert.strictEqual(j.top[3].anh, undefined, 'hạng 4 không được kèm ảnh');
  });

  await fullTest('photo: lưu ảnh của người lọt top', async () => {
    appended = [];
    const token = L.signToken('Ngọc Anh', 'ngocanh');
    const r = await run(photo, mockReq('POST', { ten: 'Ngọc Anh', threads: '@NgocAnh',
      anh: JPEG, token }));
    assert.ok(r.json().ok);
    assert.strictEqual(appended[0].sheet, 'Anh');
    assert.strictEqual(appended[0].bust, 'top', 'phải xoá cache bảng xếp hạng');
    const row = appended[0].rows[0];
    assert.strictEqual(row[2], 'ngocanh');
    assert.ok(row[3].startsWith('data:image/jpeg'));
    assert.strictEqual(row[4], 'Có', 'token hợp lệ');
  });

  await fullTest('photo: không gửi ảnh -> khung dùng ảnh Minh Cương', async () => {
    appended = [];
    const r = await run(photo, mockReq('POST', { ten: 'Minh', threads: 'minh_k', anh: '' }));
    assert.strictEqual(r.json().macDinh, true);
    assert.strictEqual(appended[0].rows[0][3], '(dùng ảnh Minh Cương)');
  });

  await fullTest('photo: từ chối data URL không phải ảnh', async () => {
    const r = await run(photo, mockReq('POST', { ten: 'Minh', threads: 'minh_k',
      anh: 'data:text/html;base64,PHNjcmlwdD4=' }));
    assert.strictEqual(r.statusCode, 400);
    assert.strictEqual(r.json().error, 'anh_khong_hop_le');
  });

  await fullTest('photo: từ chối ảnh quá lớn', async () => {
    const big = 'data:image/jpeg;base64,' + 'A'.repeat(61000);
    const r = await run(photo, mockReq('POST', { ten: 'Minh', threads: 'minh_k', anh: big }));
    assert.strictEqual(r.statusCode, 413);
    assert.strictEqual(r.json().error, 'anh_qua_lon');
  });

  await fullTest('photo: chặn ở dưới trần 50.000 ký tự của một ô Google Sheets', async () => {
    /* Trên 50.000 là Sheets cắt cụt âm thầm, ảnh lưu xuống hỏng mà không báo gì. */
    const sat = 'data:image/jpeg;base64,' + 'A'.repeat(49500);
    const r = await run(photo, mockReq('POST', { ten: 'Minh', threads: 'minh_k', anh: sat }));
    assert.strictEqual(r.statusCode, 413, 'ảnh 49.5k vẫn phải bị chặn');
    const vua = 'data:image/jpeg;base64,' + 'A'.repeat(40000);
    const r2 = await run(photo, mockReq('POST', { ten: 'Minh', threads: 'minh_k', anh: vua }));
    assert.ok(r2.json().ok, 'ảnh 40k thì nhận');
  });

  await t('ten Threads: nhận @, link hồ sơ, hoa thường đều ra một dạng', async () => {
    assert.strictEqual(L.threads('@Hjlion_338'), 'hjlion_338');
    assert.strictEqual(L.threads('hjlion_338'), 'hjlion_338');
    assert.strictEqual(L.threads('https://www.threads.net/@ngoc.anh'), 'ngoc.anh');
    assert.strictEqual(L.threads('threads.com/@abc/'), 'abc');
    assert.strictEqual(L.threads('  @Van_Anh  '), 'van_anh');
  });

  await t('ten Threads: từ chối thứ không phải tên tài khoản', async () => {
    assert.strictEqual(L.threads('a'), null, 'một ký tự thì từ chối');
    assert.strictEqual(L.threads('ngoc anh'), null, 'có khoảng trắng thì từ chối');
    assert.strictEqual(L.threads('ten co@'), null,
      'không được lặng lẽ lấy chữ đầu rồi gán điểm cho tài khoản khác');
    assert.strictEqual(L.threads('x'.repeat(31)), null, 'quá 30 ký tự');
    assert.strictEqual(L.threads(''), null);
  });

  await t('id ẩn danh: viết hoa hay thêm @ vẫn ra cùng một mã', async () => {
    assert.strictEqual(L.idChoi('@Hjlion_338'), L.idChoi('hjlion_338'));
    assert.strictEqual(L.idChoi('HJLION_338'), L.idChoi('hjlion_338'));
    assert.notStrictEqual(L.idChoi('hjlion_338'), L.idChoi('hjlion_339'));
    assert.strictEqual(L.chuanTen('@Hjlion_338'), 'hjlion_338');
  });

  await fullTest('health: báo đã nối Sheets', async () => {
    const r = await run(health, mockReq('GET', null, '/api/health'));
    const j = r.json();
    assert.strictEqual(j.sheets, true);
    assert.strictEqual(j.thieu, undefined, 'đủ biến thì không liệt kê gì');
  });

  await fullTest('health: chỉ ra đúng biến môi trường đang thiếu', async () => {
    const url = process.env.GAS_URL, sec = process.env.GAS_SECRET;
    delete process.env.GAS_SECRET;
    let j = (await run(health, mockReq('GET', null, '/api/health'))).json();
    assert.strictEqual(j.error, 'chua_cau_hinh');
    assert.deepStrictEqual(j.thieu, ['GAS_SECRET'], 'phải nêu đúng biến thiếu');
    assert.ok(/Redeploy/i.test(j.mach), 'phải nhắc redeploy');

    delete process.env.GAS_URL;
    j = (await run(health, mockReq('GET', null, '/api/health'))).json();
    assert.deepStrictEqual(j.thieu, ['GAS_URL', 'GAS_SECRET']);

    process.env.GAS_URL = url; process.env.GAS_SECRET = sec;
  });

  await fullTest('health: GAS_SECRET sai -> mách đúng chỗ', async () => {
    const sec = process.env.GAS_SECRET;
    process.env.GAS_SECRET = 'SAI-ROI';
    const j = (await run(health, mockReq('GET', null, '/api/health'))).json();
    assert.strictEqual(j.sheets, false);
    assert.strictEqual(j.error, 'unauthorized');
    assert.ok(/GAS_SECRET/.test(j.mach), j.mach);
    process.env.GAS_SECRET = sec;
  });

  await fullTest('health: GAS_URL không phải link /exec -> mách đúng chỗ', async () => {
    const url = process.env.GAS_URL;
    process.env.GAS_URL = 'https://docs.google.com/spreadsheets/d/abc/edit';
    const j = (await run(health, mockReq('GET', null, '/api/health'))).json();
    assert.strictEqual(j.sheets, false);
    assert.ok(/\/exec/.test(j.mach), j.mach);
    process.env.GAS_URL = url;
  });

  await t('lỗi Apps Script -> 502, không làm sập API', async () => {
    failNext = true;
    const r = await run(score, mockReq('POST', { ten: 'Minh', threads: 'minh_k', diem: 10,
      tao: 1, dao: 0, giay: 10, hits: 1, shots: 1, combo: 1, luc: 3 }));
    assert.strictEqual(r.statusCode, 502);
    assert.strictEqual(r.json().ok, false);
  });

  function checkUnlimited(res) {
    assert.strictEqual(res.statusCode, 200);
    const j = res.json();
    assert.strictEqual(j.ok, true, JSON.stringify(j));
    for (const key of ['gioiHan', 'conLuot', 'daChoi']) {
      assert.ok(!(key in j), 'Phản hồi không cần trường ' + key);
    }
    return j;
  }

  async function play(threads, luc, token) {
    const r = await run(score, mockReq('POST', {
      ten: 'Ngọc Anh', threads, diem: 100 * luc, tao: 2, dao: 2, giay: 90,
      hits: 10, shots: 30, combo: 3, ketThuc: 'tu_dung', luc, token,
    }));
    const j = checkUnlimited(r);
    assert.strictEqual(j.diem, 100 * luc);
    const p = appended[appended.length - 1];
    assert.strictEqual(p.sheet, 'DiemSo');
    assert.ok(!('gioiHan' in p), 'Không gửi giới hạn lượt sang Apps Script');
    assert.strictEqual(p.rows[0][2], L.threads(threads));
    assert.strictEqual(p.rows[0][3], j.diem);
    assert.strictEqual(p.bust, 'top');
  }

  await t('register: trả token và mã người chơi, không cấp hạn mức', async () => {
    appended = [];
    const j = checkUnlimited(await run(reg, mockReq('POST', {
      ten: 'Ngọc Anh', threads: '@NgocAnh', dongY: true,
    })));
    assert.strictEqual(j.id, L.idChoi('ngocanh'));
    assert.ok(L.verifyToken(j.token, 'Ngọc Anh', 'ngocanh'));
    assert.strictEqual(j.luu, true);
    assert.strictEqual(appended.length, 1);
    assert.strictEqual(appended[0].sheet, 'NguoiChoi');
    assert.ok(!('gioiHan' in appended[0]));
  });

  await t('score: cùng tài khoản ghi đủ 10 ván liên tiếp với các mã lượt khác nhau', async () => {
    appended = [];
    const token = L.signToken('Ngọc Anh', 'ngocanh');
    for (let i = 1; i <= 10; i++) await play('@NgocAnh', i, token);
    assert.strictEqual(appended.length, 10);
    assert.ok(appended.every(p => p.dedupeKey && p.rows[0][12] === 'Có'));
    assert.strictEqual(new Set(appended.map(p => p.dedupeKey)).size, 10);
  });

  await t('score: lượt thứ 4 vẫn được lưu khi đổi cách viết tên Threads', async () => {
    appended = [];
    const names = ['@NgocAnh', 'ngocanh', 'NGOCANH', 'https://threads.net/@NgocAnh'];
    for (const [i, name] of names.entries()) await play(name, i + 1);
    assert.deepStrictEqual(appended.map(p => p.rows[0][2]), Array(4).fill('ngocanh'));
    assert.strictEqual(appended[3].rows[0][3], 400);
  });

  await t('register: đăng ký lại sau nhiều ván và tiếp tục lưu điểm', async () => {
    appended = [];
    for (let i = 1; i <= 5; i++) await play('ngocanh', i);
    const j = checkUnlimited(await run(reg, mockReq('POST', {
      ten: 'Ngọc Anh', threads: '@NgocAnh', dongY: true,
    })));
    assert.strictEqual(j.luu, true);
    assert.ok(L.verifyToken(j.token, 'Ngọc Anh', 'ngocanh'));
    assert.strictEqual(appended[5].sheet, 'NguoiChoi');
    assert.ok(!('gioiHan' in appended[5]));
    await play('ngocanh', 6, j.token);
    assert.strictEqual(appended[6].rows[0][12], 'Có');
  });

  await t('score: hai tài khoản chơi cùng thời điểm có mã lượt riêng', async () => {
    appended = [];
    await play('ngocanh', 9);
    await play('nguoikhac', 9);
    assert.strictEqual(appended.length, 2);
    assert.notStrictEqual(appended[0].dedupeKey, appended[1].dedupeKey);
  });

  await t('register: rate limit theo IP', async () => {
    let limited = false;
    for (let i = 0; i < 24; i++) {
      const req = mockReq('POST', { ten: 'Ngọc Anh', threads: '@NgocAnh', dongY: true });
      req.headers['x-forwarded-for'] = '198.51.100.7';
      const r = await run(reg, req);
      if (r.statusCode === 429) { limited = true; break; }
    }
    assert.ok(limited, 'phải chặn sau ~20 lần/phút');
  });

  console.log('\n' + pass + ' ok, ' + fail + ' fail\n');
  if (skipped) console.log('Đã bỏ qua ' + skipped + ' bài kiểm tra leaderboard, photo và health (--gameplay-only).');
  gas.close();
  process.exit(fail ? 1 : 0);
});
