'use strict';
/* Test gas/Code.gs bằng một bộ Apps Script giả. Chạy: node tests/gas.test.js
   Bắt các lỗi chỉ lộ ra khi chạy thật trên Google, ví dụ bảng xếp hạng lấy từ
   cache thì mất ảnh. */
const fs = require('fs');
const vm = require('vm');
const path = require('path');
const assert = require('assert');

const ANH1 = 'data:image/jpeg;base64,' + 'A'.repeat(200);
const ANH2 = 'data:image/jpeg;base64,' + 'B'.repeat(200);

function moiTruong(tabs) {
  const store = {};                       // CacheService
  const sheets = {};
  for (const ten in tabs) sheets[ten] = tabs[ten].map(r => r.slice());

  const dinhDangCot = {};
  function tab(ten) {
    if (!sheets[ten]) return null;
    const rows = sheets[ten];
    const dinhDang = dinhDangCot[ten] || (dinhDangCot[ten] = {});
    const api = {
      getLastRow: () => rows.length,
      getLastColumn: () => rows.reduce((m, r) => Math.max(m, r.length), 0),
      getMaxRows: () => Math.max(rows.length, 1000),
      setFrozenRows() {},
      getRange(r, c, nr, nc) {
        nr = nr || 1; nc = nc || 1;
        const rng = {
          getValues() {
            const out = [];
            for (let i = 0; i < nr; i++) {
              const src = rows[r - 1 + i] || [];
              const line = [];
              for (let j = 0; j < nc; j++) line.push(src[c - 1 + j] === undefined ? '' : src[c - 1 + j]);
              out.push(line);
            }
            return out;
          },
          getValue() { return (rows[r - 1] || [])[c - 1] || ''; },
          setValues(v) {
            for (let i = 0; i < v.length; i++) {
              while (rows.length < r - 1 + i + 1) rows.push([]);
              for (let j = 0; j < v[i].length; j++) rows[r - 1 + i][c - 1 + j] = v[i][j];
            }
            return rng;
          },
          setFontWeight() { return rng; },
          setNumberFormat(f) { dinhDang[c] = f; return rng; },
          clearContent() {
            for (let j = 0; j < nc; j++) if (rows[r - 1]) rows[r - 1][c - 1 + j] = '';
          },
        };
        return rng;
      },
    };
    return api;
  }

  const ss = {
    getSheetByName: ten => tab(ten),
    insertSheet(ten) { sheets[ten] = []; return tab(ten); },
  };
  const ctx = {
    SpreadsheetApp: { getActiveSpreadsheet: () => ss },
    CacheService: {
      getScriptCache: () => ({
        get: k => (k in store ? store[k] : null),
        put: (k, v) => { store[k] = String(v); },
        remove: k => { delete store[k]; },
      }),
    },
    PropertiesService: { getScriptProperties: () => ({ getProperty: () => 'S3CRET' }) },
    LockService: { getScriptLock: () => ({ waitLock() {}, releaseLock() {} }) },
    ContentService: {
      MimeType: { JSON: 'json' },
      createTextOutput: t => ({ _t: t, setMimeType() { return this; }, getContent() { return this._t; } }),
    },
    Logger: { log() {} },
    console,
  };
  vm.createContext(ctx);
  vm.runInContext(fs.readFileSync(path.join(__dirname, '..', 'gas', 'Code.gs'), 'utf8'), ctx);
  ctx.__sheets = sheets;
  ctx.__dinhDang = dinhDangCot;
  ctx.__store = store;
  ctx.goi = payload => JSON.parse(
    ctx.doPost({ postData: { contents: JSON.stringify(Object.assign({ secret: 'S3CRET' }, payload)) } })._t);
  return ctx;
}

const HEAD_DIEM = ['Thời gian', 'Họ tên', 'Tên Threads', 'Điểm', 'Táo còn', 'Vòng đã qua',
  'Số giây', 'Độ chính xác (%)', 'Combo', 'Mòng hạ', 'Kết thúc', 'Cảnh báo', 'Xác thực', 'IP (băm)'];
const HEAD_ANH = ['Thời gian', 'Họ tên', 'Tên Threads', 'Ảnh', 'Xác thực', 'IP (băm)'];
const HEAD_NC = ['Thời gian', 'Họ tên', 'Tên Threads', 'Đồng ý liên hệ', 'IP (băm)', 'Trình duyệt'];

function diem(ten, sdt, d, vong) {
  return ['2026-12-01 10:00:00', ten, sdt, d, 3, vong || 2, 120, 40, 3, 20, 'Hết táo', '', 'Có', 'abc'];
}

let pass = 0, fail = 0;
function T(name, fn) {
  try { fn(); pass++; console.log('  ok   ' + name); }
  catch (e) { fail++; console.log('  FAIL ' + name + '\n       ' + e.message); }
}
console.log('\nCướp Biển Giữ Táo — gas/Code.gs\n');

T('top: sắp giảm dần, mỗi số chỉ một dòng với điểm cao nhất', () => {
  const E = moiTruong({ DiemSo: [HEAD_DIEM,
    diem('Anh', '@anh01', 100), diem('Anh', '@anh01', 900), diem('Bình', '@binh02', 500)] });
  const r = E.goi({ action: 'top', n: 20 });
  assert.strictEqual(r.top.length, 2);
  assert.strictEqual(r.top[0].sdt, 'anh01', 'trả về dạng chuẩn: bỏ @, chữ thường');
  assert.strictEqual(r.top[0].diem, 900, 'lấy điểm cao nhất, không phải dòng cuối');
  assert.strictEqual(r.top[1].diem, 500);
});

T('top: gắn ảnh cho 3 hạng đầu', () => {
  const E = moiTruong({
    DiemSo: [HEAD_DIEM, diem('Anh', '@anh01', 900), diem('Bình', '@binh02', 500)],
    Anh: [HEAD_ANH, ['t', 'Anh', '@anh01', ANH1, 'Có', 'x']],
  });
  const r = E.goi({ action: 'top', n: 20 });
  assert.strictEqual(r.top[0].anh, ANH1);
  assert.strictEqual(r.top[1].anh, undefined, 'ai không gửi ảnh thì bỏ trống');
});

T('top: lấy từ cache VẪN phải có ảnh — đây là lỗi đã từng lọt', () => {
  const E = moiTruong({
    DiemSo: [HEAD_DIEM, diem('Anh', '@anh01', 900)],
    Anh: [HEAD_ANH, ['t', 'Anh', '@anh01', ANH1, 'Có', 'x']],
  });
  const lan1 = E.goi({ action: 'top', n: 20 });
  assert.strictEqual(lan1.anh || lan1.top[0].anh, ANH1, 'lần đầu phải có ảnh');
  assert.ok(E.__store['cbgt-top'], 'đã cache bảng điểm');
  assert.ok(!E.__store['cbgt-top'].includes(ANH1), 'cache không ôm theo ảnh cho nhẹ');
  const lan2 = E.goi({ action: 'top', n: 20 });
  assert.strictEqual(lan2.top[0].anh, ANH1,
    'lần hai lấy từ cache mà mất ảnh thì bảng xếp hạng sẽ trống ảnh suốt 60 giây');
});

T('top: ảnh mới nhất của một số sẽ thắng ảnh cũ', () => {
  const E = moiTruong({
    DiemSo: [HEAD_DIEM, diem('Anh', '@anh01', 900)],
    Anh: [HEAD_ANH, ['t', 'Anh', '@anh01', ANH1, 'Có', 'x'], ['t', 'Anh', '@anh01', ANH2, 'Có', 'x']],
  });
  assert.strictEqual(E.goi({ action: 'top', n: 20 }).top[0].anh, ANH2);
});

T('lưu ảnh xong là bảng xếp hạng thấy ngay, không phải chờ cache hết hạn', () => {
  const E = moiTruong({
    DiemSo: [HEAD_DIEM, diem('Anh', '@anh01', 900)],
    Anh: [HEAD_ANH],
  });
  assert.strictEqual(E.goi({ action: 'top', n: 20 }).top[0].anh, undefined, 'chưa có ảnh');
  E.goi({ action: 'append', sheet: 'Anh', header: HEAD_ANH,
    rows: [['t', 'Anh', '@anh01', ANH1, 'Có', 'x']], bust: 'top' });
  assert.strictEqual(E.goi({ action: 'top', n: 20 }).top[0].anh, ANH1, 'phải thấy ngay lượt sau');
});

/* ---- Cùng một tài khoản Threads viết nhiều kiểu ----
   Người chơi lúc gõ "@Anh01", lúc "anh01", lúc "ANH01". Nếu đối chiếu theo chuỗi thô
   thì thành ba người khác nhau: giới hạn 3 lượt vô hiệu và bảng xếp hạng tách làm ba. */

T('viết hoa thường hay thêm @ vẫn là một tài khoản: đếm lượt đúng', () => {
  const E = moiTruong({ DiemSo: [HEAD_DIEM,
    diem('Anh', '@Anh01', 100), diem('Anh', 'anh01', 200), diem('Anh', 'ANH01', 300)] });
  assert.strictEqual(E.goi({ action: 'luot', ten: '@anh01' }).daChoi, 3,
    'ba kiểu viết phải gộp làm một');
  const r = E.goi({ action: 'append', sheet: 'DiemSo', header: HEAD_DIEM,
    rows: [diem('Anh', '@anh01', 999)],
    gioiHan: { sheet: 'DiemSo', cot: 'Tên Threads', giaTri: 'Anh01', max: 3 } });
  assert.strictEqual(r.boQua, true, 'đủ 3 lượt thì chặn, không ghi tiếp');
  assert.strictEqual(E.__sheets.DiemSo.length, 4);
});

T('viết kiểu nào cũng chỉ một dòng trên bảng xếp hạng', () => {
  const E = moiTruong({ DiemSo: [HEAD_DIEM,
    diem('Anh', '@Anh01', 500), diem('Anh', 'anh01', 900)] });
  const r = E.goi({ action: 'top', n: 20 });
  assert.strictEqual(r.top.length, 1, 'cùng một người, một dòng');
  assert.strictEqual(r.top[0].diem, 900);
  assert.strictEqual(r.top[0].sdt, 'anh01', 'khoá trả về đã chuẩn hoá');
});

T('ảnh lưu kiểu viết khác vẫn dò ra', () => {
  const E = moiTruong({
    DiemSo: [HEAD_DIEM, diem('Anh', '@anh01', 900)],
    Anh: [HEAD_ANH, ['t', 'Anh', 'ANH01', ANH1, 'Có', 'x']],
  });
  assert.strictEqual(E.goi({ action: 'top', n: 20 }).top[0].anh, ANH1);
});

/* Chuyện thật trên site: ba dòng "Khánh An" cạnh nhau trông như gộp hỏng, nhưng
   là ba tài khoản Threads khác nhau trùng tên hiển thị. Đã chốt giữ nguyên cách
   này — mỗi tài khoản một dòng — nên phải có test canh, kẻo sau này ai đó "sửa
   lỗi trùng tên" bằng cách gộp theo tên và nhập nhầm hai người thật làm một. */
T('trùng TÊN HIỂN THỊ nhưng khác tài khoản thì phải để riêng', () => {
  const E = moiTruong({ DiemSo: [HEAD_DIEM,
    diem('Khánh An', '@khanhan',   19270),
    diem('Khánh An', '@khanh.an',  18315),
    diem('Khánh An', '@khanhan99', 18210)] });
  const r = E.goi({ action: 'top', n: 20 });
  assert.strictEqual(r.top.length, 3, 'ba tài khoản thì ba dòng, dù trùng tên');
  assert.deepStrictEqual(r.top.map(x => x.sdt), ['khanhan', 'khanh.an', 'khanhan99']);
  assert.deepStrictEqual(r.top.map(x => x.diem), [19270, 18315, 18210]);
});

T('một tài khoản chơi ba lượt thì chỉ còn một dòng, lấy lượt cao nhất', () => {
  const E = moiTruong({ DiemSo: [HEAD_DIEM,
    diem('Khánh An', '@khanhan', 19270),
    diem('Khánh An', '@khanhan', 18315),
    diem('Khánh An', '@khanhan', 18210)] });
  const r = E.goi({ action: 'top', n: 20 });
  assert.strictEqual(r.top.length, 1, 'ba lượt của một người chỉ còn một dòng');
  assert.strictEqual(r.top[0].diem, 19270, 'phải là lượt cao nhất');
});

T('hai tài khoản khác nhau thì vẫn tách riêng', () => {
  const E = moiTruong({ DiemSo: [HEAD_DIEM,
    diem('Anh', '@anh01', 900), diem('Bình', '@anh011', 800)] });
  assert.strictEqual(E.goi({ action: 'top', n: 20 }).top.length, 2,
    'tên gần giống nhau không được gộp');
  assert.strictEqual(E.goi({ action: 'luot', ten: '@anh01' }).daChoi, 1);
});

T('cột Tên Threads được ép về định dạng văn bản khi tạo tab', () => {
  const E = moiTruong({});
  E.setup();
  assert.strictEqual(E.__dinhDang.DiemSo[3], '@', 'cột Tên Threads của DiemSo phải là chữ');
  assert.strictEqual(E.__dinhDang.NguoiChoi[3], '@');
  assert.strictEqual(E.__dinhDang.Anh[3], '@');
});

T('setup chạy lại trên tab cũ cũng ép định dạng cột Tên Threads', () => {
  const E = moiTruong({ DiemSo: [HEAD_DIEM.slice()] });
  E.setup();
  assert.strictEqual(E.__dinhDang.DiemSo[3], '@');
});

T('giới hạn lượt: quá số lần thì không ghi thêm dòng nào', () => {
  const E = moiTruong({ DiemSo: [HEAD_DIEM,
    diem('Anh', '@anh01', 100), diem('Anh', '@anh01', 200), diem('Anh', '@anh01', 300)] });
  const r = E.goi({ action: 'append', sheet: 'DiemSo', header: HEAD_DIEM,
    rows: [diem('Anh', '@anh01', 9999)],
    gioiHan: { sheet: 'DiemSo', cot: 'Tên Threads', giaTri: '@anh01', max: 3 } });
  assert.strictEqual(r.boQua, true);
  assert.strictEqual(r.daChoi, 3);
  assert.strictEqual(E.__sheets.DiemSo.length, 4, 'vẫn 1 header + 3 dòng, không ghi thêm');
});

T('giới hạn lượt: chưa đủ thì ghi và trả về số lượt đã dùng', () => {
  const E = moiTruong({ DiemSo: [HEAD_DIEM, diem('Anh', '@anh01', 100)] });
  const r = E.goi({ action: 'append', sheet: 'DiemSo', header: HEAD_DIEM,
    rows: [diem('Anh', '@anh01', 200)],
    gioiHan: { sheet: 'DiemSo', cot: 'Tên Threads', giaTri: '@anh01', max: 3 } });
  assert.strictEqual(r.ok, true);
  assert.strictEqual(r.boQua, undefined);
  assert.strictEqual(r.daChoi, 2);
  assert.strictEqual(E.__sheets.DiemSo.length, 3);
});

T('giới hạn lượt: đếm theo tài khoản, người khác không bị tính chung', () => {
  const E = moiTruong({ DiemSo: [HEAD_DIEM,
    diem('Anh', '@anh01', 100), diem('Anh', '@anh01', 200), diem('Anh', '@anh01', 300)] });
  const r = E.goi({ action: 'append', sheet: 'DiemSo', header: HEAD_DIEM,
    rows: [diem('Bình', '@binh02', 50)],
    gioiHan: { sheet: 'DiemSo', cot: 'Tên Threads', giaTri: '@binh02', max: 3 } });
  assert.strictEqual(r.ok, true);
  assert.strictEqual(r.daChoi, 1);
});

T('đăng ký: đếm ở DiemSo nhưng ghi sang NguoiChoi', () => {
  const E = moiTruong({
    DiemSo: [HEAD_DIEM, diem('Anh', '@anh01', 100)],
    NguoiChoi: [HEAD_NC],
  });
  const r = E.goi({ action: 'append', sheet: 'NguoiChoi', header: HEAD_NC,
    rows: [['t', 'Anh', '@anh01', 'Có', 'x', 'ua']],
    gioiHan: { sheet: 'DiemSo', cot: 'Tên Threads', giaTri: '@anh01', max: 3 } });
  assert.strictEqual(r.ok, true);
  assert.strictEqual(r.daChoi, 1, 'ghi NguoiChoi không được làm tăng số lượt chơi');
  assert.strictEqual(E.__sheets.NguoiChoi.length, 2);
});

T('action luot: trả về đúng số lượt đã chơi', () => {
  const E = moiTruong({ DiemSo: [HEAD_DIEM,
    diem('Anh', '@anh01', 100), diem('Anh', '@anh01', 200)] });
  assert.strictEqual(E.goi({ action: 'luot', ten: '@anh01' }).daChoi, 2);
  assert.strictEqual(E.goi({ action: 'luot', ten: '@khongco' }).daChoi, 0);
});

T('sai khoá bí mật thì từ chối', () => {
  const E = moiTruong({ DiemSo: [HEAD_DIEM] });
  const r = JSON.parse(E.doPost({ postData: { contents:
    JSON.stringify({ secret: 'sai', action: 'ping' }) } })._t);
  assert.strictEqual(r.ok, false);
  assert.strictEqual(r.error, 'unauthorized');
});

T('setup: sửa lại header cũ, xoá cột thừa, giữ nguyên dữ liệu bên dưới', () => {
  const cu = ['Thời gian', 'Họ tên', 'Tên Threads', 'Link Zalo', 'Đồng ý liên hệ', 'IP (băm)', 'Trình duyệt'];
  const E = moiTruong({ NguoiChoi: [cu, ['t', 'Anh', '@anh01', 'https://zalo.me/0911', 'Có', 'x', 'ua']] });
  E.setup();
  const h = E.__sheets.NguoiChoi[0];
  assert.deepStrictEqual(h.slice(0, 6), HEAD_NC, 'header mới đúng');
  assert.ok(!h[6], 'cột thứ 7 thừa phải bị xoá');
  assert.strictEqual(E.__sheets.NguoiChoi.length, 2, 'không đụng vào dữ liệu');
  assert.strictEqual(E.__sheets.NguoiChoi[1][1], 'Anh');
});

T('setup: header đã đúng thì không đổi gì', () => {
  const E = moiTruong({ NguoiChoi: [HEAD_NC.slice()] });
  const kq = E.setup();
  assert.ok(/NguoiChoi: header đã đúng/.test(kq), kq);
});

T('append: chặn tên tab lạ', () => {
  const E = moiTruong({ DiemSo: [HEAD_DIEM] });
  const r = E.goi({ action: 'append', sheet: 'Sheet 1; DROP', header: HEAD_DIEM, rows: [[1]] });
  assert.strictEqual(r.ok, false);
  assert.strictEqual(r.error, 'bad_sheet');
});

T('dedupe: gửi lại cùng một lượt thì không ghi hai dòng', () => {
  const E = moiTruong({ DiemSo: [HEAD_DIEM] });
  const body = { action: 'append', sheet: 'DiemSo', header: HEAD_DIEM,
    rows: [diem('Anh', '@anh01', 500)], dedupeKey: 'sc-0911-123' };
  E.goi(body);
  const r2 = E.goi(body);
  assert.strictEqual(r2.dup, true);
  assert.strictEqual(E.__sheets.DiemSo.length, 2, 'chỉ một dòng');
});

console.log('\n' + pass + ' ok, ' + fail + ' fail\n');
process.exit(fail ? 1 : 0);
