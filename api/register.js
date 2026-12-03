'use strict';
/*
 * POST /api/register — người chơi nhập tên + tên Threads trước khi vào game.
 * Body: { ten, threads, dongY }
 * Trả:  { ok, token, id, conLuot }   token dùng khi gửi điểm, hạn 6 giờ.
 */
const L = require('./_lib');

module.exports = async (req, res) => {
  L.cors(res);
  if (req.method === 'OPTIONS') { res.statusCode = 204; return res.end(); }
  if (req.method !== 'POST') return L.send(res, 405, { ok: false, error: 'method' });

  const ip = L.clientIp(req);
  if (!L.rateLimit('reg:' + ip, 20, 60000)) return L.send(res, 429, { ok: false, error: 'rate_limited' });

  let b;
  try { b = await L.readJson(req, 16 * 1024); }
  catch (e) { return L.send(res, e.status || 400, { ok: false, error: 'bad_json' }); }

  const ten = L.name(b.ten);
  const th = L.threads(b.threads);
  if (!ten) return L.send(res, 400, { ok: false, error: 'ten' });
  if (!th) return L.send(res, 400, { ok: false, error: 'threads' });
  if (!b.dongY) return L.send(res, 400, { ok: false, error: 'chua_dong_y' });

  const row = [L.nowVN(), L.cell(ten, 40), L.cell(th, 32),
               'Có', L.ipHash(ip), L.cell(req.headers['user-agent'], 120)];

  /* Đếm số lượt đã chơi của số này rồi mới ghi — quá giới hạn thì không cho vào game. */
  const r = await L.callGas({
    action: 'append', sheet: 'NguoiChoi', header: L.SHEETS.NguoiChoi, rows: [row],
    dedupeKey: 'reg-' + th + '-' + L.nowVN().slice(0, 13),
    gioiHan: { sheet: 'DiemSo', cot: 'Tên Threads', giaTri: th, max: L.GIOI_HAN_LUOT },
  }, 20000);

  const token = L.signToken(ten, th);
  const id = L.idChoi(th);

  if (r.ok && r.boQua) {
    return L.send(res, 200, { ok: false, error: 'het_luot',
      daChoi: r.daChoi, gioiHan: L.GIOI_HAN_LUOT });
  }
  /* Chưa nối được Sheet thì vẫn cho chơi — điểm sẽ thử lưu lại sau. */
  if (!r.ok) return L.send(res, 200, { ok: true, token, id, luu: false, error: r.error });

  const daChoi = Number.isFinite(r.daChoi) ? r.daChoi : 0;
  return L.send(res, 200, { ok: true, token, id, luu: true,
    daChoi, conLuot: Math.max(0, L.GIOI_HAN_LUOT - daChoi), gioiHan: L.GIOI_HAN_LUOT });
};
