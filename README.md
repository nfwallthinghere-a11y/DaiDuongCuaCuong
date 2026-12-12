# Cùng Minh Cương Tiến Tới Đại Dương

Mini game *Cướp Biển Giữ Táo* cho sự kiện **Cùng Minh Cương Tiến Tới Đại Dương**.

Mini game bắn mòng biển: thuyền chở một giỏ táo đi qua hết đảo này tới đảo khác,
mòng biển lao xuống cướp táo, hết táo là hết lượt. Càng đi xa càng khó.

Một file `index.html` gồm **trang chủ + form đăng ký + game + bảng xếp hạng**.
Backend nhỏ trên Vercel (`/api`) ghi tên, tài khoản Threads và điểm ra **Google Sheets**
qua một Google Apps Script.

## Luật chơi

| | |
|---|---|
| Giỏ táo | Bắt đầu **3 quả**, tối đa 8. Mỗi con mòng đáp xuống khoang = mất 1 quả. Hết táo là hết lượt. |
| Mòng trắng | 10 điểm |
| Mòng cướp (xám) | 20 điểm, lao thẳng xuống khoang ngay khi xuất hiện |
| Mòng béo | 25 điểm, chịu 2 phát |
| Mòng vàng | **100 điểm** — bay nhanh nhất, không trả lại táo |
| Chim đen | **−100 điểm** và mất combo — đừng bắn. Không xuất hiện trong phút đầu |
| Combo | Bắn trúng liên tiếp nhân điểm tới ×5; một phát rơi xuống biển là về ×1 |
| Qua một vòng (60 giây) | **+1 táo** (cách duy nhất có thêm táo), +150 × số vòng điểm |
| Cập Đảo Kho Báu (cứ 4 vòng một lần) | **+1.000 điểm**, trời quang mây tạnh trọn vòng đó |
| Giới hạn | Mỗi tài khoản Threads chơi tối đa **3 lượt** |

## Hải trình — mỗi đảo một vòng 60 giây, không có vòng cuối

| Vòng | Đảo | Trong game |
|---|---|---|
| 1 | **Đảo Thiên Đường** | bãi cát sáng, hàng dừa, hoa đỏ. Chưa có chim đen |
| 2 | **Vùng Đất Câm Lặng** | đá xám, cây khô, không một bóng người |
| 3 | **Vùng Nói Dối** | biển chỉ đường xiêu vẹo — **bắt đầu đêm bão** |
| 4 | **Đảo Kho Báu** | vỏ sò ngọc trai toả sáng, **+1.000 điểm**, trời quang mây tạnh |
| 5, 6, 7… | lặp lại bốn đảo trên | độ khó tiếp tục tăng, không có trần |

**Không có vòng cuối.** Hết vòng 4 thì vòng 5 quay lại Đảo Thiên Đường, độ khó tiếp tục
tăng chứ không reset. Lượt chơi chỉ kết thúc khi **hết táo**, hoặc khi người chơi bấm tạm
dừng rồi *Kết thúc lượt*. Bảng xếp hạng vì thế xếp theo ai trụ được lâu và ăn điểm giỏi.

Nhịp bão theo chu kỳ 4 vòng: vòng 3 bão, vòng 4 quang, vòng 5–7 bão, vòng 8 quang, và cứ
thế. **Vòng Kho Báu là quãng nghỉ duy nhất** — trời quang, không gió, chim đen thưa hẳn.

### Độ khó — lên một bậc mỗi 20 giây

`Dif = số bậc × DOC_KHO`, với một bậc = 20 giây **chơi thật** (tạm dừng thì đồng hồ đứng,
nên dừng lâu không làm game khó thêm). Không có trần — chơi càng lâu càng khó.
`DOC_KHO = 0.26`.

Trong mỗi bậc nhịp chơi đứng yên — người chơi kịp quen tay rồi mới khó thêm. Mỗi bậc:
mòng sinh mau hơn, bay nhanh hơn, trần số con cùng lúc trên màn nhích lên, và về sau có
thêm mòng béo, mòng cướp.

| Vòng | Dif | Trần cùng lúc trên màn | Nhịp sinh |
|---|---|---|---|
| 1 | 0,26 | 8 | 1,71 s |
| 3 | 1,82 | 9 | 1,44 s |
| 4 | 2,60 | 9 | 1,31 s |
| 6 | 4,16 | 10 | 1,04 s |
| 8 | 5,72 | 11 | 0,78 s |
| 12 | 8,84 | 13 | 0,55 s |

Đo thực tế số con trên màn: vòng 4 trung bình **5,8 con, cao nhất 9**; vòng 8 là 7,2 và 10.

**Ba nút vặn độ đông**, theo thứ tự ảnh hưởng: `capL` (trần số con cùng lúc — quan trọng
nhất, vì chim đen và chim bom bay ngang hết màn mới biến mất nên nằm lại lâu),
`GS.spawn` (nhịp sinh), rồi `DOC_KHO` (dốc chung).

### Từ vòng 3 — đêm bão

Vào Vùng Nói Dối là khung cảnh đổi hẳn, trời tối dần trong khoảng 2 giây, và **giữ bão
tới hết vòng 4** cho tới lúc cập bến kho báu:

- **Đêm**: trời chuyển xanh đen, mặt trời mờ đi và **mặt trăng** hiện lên đúng chỗ đó,
  có sao nhấp nháy, mây xám, mặt nước sẫm lại, vệt lấp lánh đổi sang ánh trăng.
- **Gió bão**: mưa nặng hạt hơn, sóng lớn hơn, thuyền lắc mạnh hơn, và **gió thổi lệch
  đường đạn** theo hai nhịp giật lệch nhau nên không lần nào giống lần nào.
  Đường ngắm chấm chấm **có tính cả gió**, nên vẫn ngắm chuẩn được — chỉ là phải nhìn
  đường ngắm chứ không bắn theo thói quen.
- **Chim đen dày lên** hẳn so với lúc trời sáng.

### Mòng vàng — mục tiêu ưu tiên có hẹn giờ

Con đáng giá nhất (100 điểm) và cũng khó bắn nhất. Nó **không đi theo tuyến nào**: hai nhịp
lượn lệch tần số cộng với một cú đảo hướng bất chợt mỗi 0,3–0,75 giây. Hệ số tốc độ ngang
rơi vào khoảng −0,5 đến 1,35 nên có lúc **nó lùi lại một nhịp rồi mới đi tiếp** — đó là thứ
làm người chơi bắn hụt nhiều nhất.

**Quá `GOLD_SEC` = 5 giây chưa bị hạ, nó tự bổ nhào xuống cướp táo**, có chữ báo và tiếng
kêu khi chuyển trạng thái. Khác mọi loài khác ở chỗ nó không chờ bay tới ngang tàu mới lao.

Tốc độ đã hạ từ 1,5 xuống 1,15 lần so với mòng thường: nó lắt léo sẵn rồi, giữ tốc độ cũ
nữa thì gần như không bắn trúng.

Đo thực tế: **2–5 con mỗi phút**. Nếu bỏ qua hết thì mất chừng đó quả táo mỗi phút, nhưng
vì nó đáng 100 điểm nên hầu như ai cũng ưu tiên bắn — bot chạy thử có số táo bị cướp không
đổi so với trước khi thêm luật này. Muốn nới thì tăng `GOLD_SEC`, muốn ít đi thì giảm
`pGold` trong `spawnGull()`.

### Chim mang bom

Mòng trắng ôm một quả bom đen có ngòi cháy nhấp nháy dưới bụng — khác hẳn mòng trắng
thường, nhìn là biết. Nó **bay thẳng ngang, không bổ nhào cướp táo**, nhưng khi tới ngang
tàu thì nhả bom rồi bay tiếp.

- **Bắn hạ trước khi thả**: +30 điểm, quả bom nổ trên không, vô hại.
- **Để nó thả rồi**: bom rơi theo trọng lực. Vẫn còn một cơ hội — **bắn trúng quả bom đang
  rơi là gỡ được**, +50 điểm (nhân combo). Đây là cú khó nhất trong game.
- **Bom chạm khoang tàu**: nổ, **−300 điểm và −1 quả táo**, màn hình rung mạnh.
  Hết táo vì bom thì lượt kết thúc ngay tại đó.
- **Bom rơi chệch ra ngoài thân tàu**: chỉ tõm xuống biển, không mất gì.

Xuất hiện từ phút thứ hai, tỷ lệ `min(.08, .03 + .008 × (số bậc − 3))`, khoảng **9 con mỗi
4 phút**. Cả lượt người chơi chỉ có 3 quả táo cộng 1 mỗi vòng, mà mòng cướp đã ăn gần hết
rồi, nên tỷ lệ phải để thấp: ở mức 14% thì bỏ lọt một nửa là mất 7 quả, chết chắc.
Muốn chỉnh thì sửa `pBom` trong `spawnGull()`.

### Chim đen

Thân đen, mắt đỏ, to hơn mòng thường một chút. Nó **bay thẳng ngang, không bao giờ bổ nhào
xuống cướp táo**, nên để yên là vô hại. **Bắn trúng là mất 100 điểm và mất combo**
(điểm không xuống dưới 0).

**Phân biệt với chim mang bom:** cả hai đều bay thẳng ngang, nên *không* được dạy người chơi
"con nào không bổ nhào thì đừng bắn" — luật đó sai từ khi có chim bom. Dấu hiệu đúng là
**màu thân**: đen thì tha, trắng ôm bom thì phải bắn.

**Phút đầu hoàn toàn không có chim đen** — người chơi có trọn vòng 1 để quen tay. Từ giây 60
trở đi tỷ lệ là `min(.24, (bão ? .12 : .05) + .015 × số bậc)`, tức thưa lúc trời sáng và
dày hơn hẳn khi vào bão.

### Vòng Đảo Kho Báu

Cập Đảo Kho Báu là **+1.000 điểm** kèm một đoạn nhạc ngắn, nhưng **không ngắt mạch chơi**:
không có bảng hỏi, không có màn kết. Thuyền sang thẳng vòng sau.

Trên đảo, ảnh **vỏ sò ngọc trai với quả táo** (`treasure.webp`) nằm giữa bãi cát, có quầng
sáng, 10 tia sáng xoay chậm và các hạt lấp lánh. Suốt vòng đó trời quang mây tạnh: mưa và
bão tắt hẳn (`clear` kéo `gloom` về 0), mặt trăng nhường chỗ cho mặt trời.

Cột *Kết thúc* trong sheet chỉ còn hai giá trị: *Hết táo* và *Tự dừng*.

### Đảo Thiên Đường — mốc 30.000 điểm, cứu Huy Suzy

Chạm **30.000 điểm** (hằng số `MOC_HUY` ở đầu file) là lượt chơi dừng lại giữa chừng và
thuyền cập **Đảo Thiên Đường**. Màn này chạy một lần duy nhất trong mỗi lượt (`GS.quaHien`).

Ba chặng nối nhau, đo bằng `QUA.t`:

| chặng | diễn ra | chạm vào thì |
|---|---|---|
| `den` | ~1,3 giây — đảo cát trôi vào giữa màn, hộp quà hạ xuống, trời sáng bừng | không ăn (tránh bấm vụt qua) |
| `cho` | hộp nảy nhẹ trong quầng sáng thở, hiện lời mời chạm | **mở hộp** |
| `no` | nắp bay, 140 mảnh giấy màu + pháo bông nổ liên tiếp ~4 giây, Huy Suzy bật lên khỏi hộp, rồi hiện lời chúc | sau 1,9 giây thì **chơi tiếp**, Huy Suzy lên thuyền |

Lời chúc: *Chúc mừng pháo thủ đã giải cứu thành công Huy Suzy!* (hằng số `CHUC_HUY`).

Quan trọng: **đồng hồ lượt chơi đứng yên** suốt màn này, vì `update()` thoát sớm khi `ST`
khác `'play'`. Người chơi không mất giây nào, không mất táo nào; lúc quay lại còn được
1,4 giây miễn bị cướp. Mòng và đạn đang bay bị dọn sạch lúc vào màn, nếu không thì vừa
chơi lại là chúng rơi thẳng vào giỏ.

Trời bị **ép quang hẳn** trong màn này (`night` về 0, `clear` về 1, nhanh gấp ba bình
thường) kể cả khi đang giữa vòng bão.

**Cứu xong thì Huy Suzy lên thuyền đi tiếp.** Đóng màn quà là `GS.huyTren` bật, và từ đó
anh ấy đứng trên boong — sau giỏ táo, bên trái nhân vật (`LAY.huy`) — cho tới hết lượt, nhún
nhẹ lệch nhịp với thuyền. Vẽ ngay sau cột buồm, tức là **trước** giỏ táo và thân thuyền, nên
hai thứ đó tự che phần dưới, kể cả chỗ ảnh gốc bị cắt ngang ở ngực — chỗ này không cần loang
đáy như lúc bật ra khỏi hộp.

> Thử đặt ở khoảng boong trống ngoài mũi trái (dx 26) trước, nhưng anh ấy lấn ra ngoài mạn và
> cằm chìm dưới be thuyền, nhìn như thò đầu qua lỗ. Giữa boong mới đúng.

Chơi lượt mới thì `resetRun()` xoá cờ — phải cứu lại từ đầu.

Ảnh `huy.webp` (520×636, nền trong suốt) được dựng lại một lần với **đáy loang dần** rồi
nhớ trong `ANH_HUY`. Ảnh gốc bị cắt ngang ở ngực nên nếu vẽ thẳng thì đáy là một đường
thẳng cứng, nhìn như bị xén; loang đáy thì trông như đang nhô lên khỏi hộp.

> **Mốc 30.000 có với tới được không?** Kỷ lục thật trên site tính tới 12/12/2026 là
> **26.200 điểm** (6 vòng); hạng 2 được 20.695. Bot ngắm đạn đạo chỉ tới 10.000–12.400.
> Nghĩa là **chưa ai chạm 30.000 bao giờ**. Để nguyên thì đây là phần thưởng hiếm, cả
> buổi có khi không ai mở được hộp. Muốn nhiều người thấy thì hạ `MOC_HUY` — 18.000 thì
> khoảng một nửa top 12 hiện tại đã với tới.

### Độ khó thực tế

Bot ngắm đạn đạo (~30–36% trúng, bắn cả chim đen) đi tới **vòng 6–8, khoảng 6,6–8,2 phút**,
được 6.800–17.200 điểm. Tức là độ khó vẫn đuổi kịp và dừng được cả người chơi giỏi.

Người chơi thật chậm tay hơn nhiều và chỉ có 3 quả táo, nên một lượt ở booth thường rơi vào
**2–4 phút**. Nếu thấy hàng chờ dài quá thì tăng `DOC_KHO` cho lượt ngắn lại.

## Giới hạn 3 lượt mỗi tài khoản Threads

Chốt ở **máy chủ**, không phải ở trình duyệt:

- Apps Script đếm số dòng của số đó trong tab `DiemSo` **ngay trong cùng một lock** với lúc
  ghi, nên hai máy gửi cùng lúc cũng không lách qua được.
- `/api/register` đếm trước khi cho vào game. Đủ 3 lượt thì trả `het_luot`, **không phát
  token**, và không ghi thêm dòng đăng ký nào.
- `/api/score` đếm lại lần nữa trước khi ghi. Lượt thứ 4 bị từ chối và **không vào Sheet**,
  kể cả khi ai đó sửa trình duyệt để chơi tiếp.
- Trình duyệt chỉ hiển thị: nút cuối bảng ghi "Chơi lại · còn N/3 lượt", hết thì đổi thành
  lời cảm ơn.
- Mất mạng thì đếm tạm trong `localStorage` của máy đó.

Đổi con số: `GIOI_HAN_LUOT` trong `api/_lib.js` và `GIOI_HAN` trong `index.html`.

> **Đổi từ số Zalo sang tên Threads:** cột định danh trong cả ba tab đổi tên thành
> *Tên Threads*. Dữ liệu cũ (số điện thoại) nằm dưới cột đã đổi tên nên không còn đúng nghĩa
> — chạy `setup()` để sửa header, rồi **xoá các dòng cũ** trước khi mở cho khách chơi.

### Tên Threads viết nhiều kiểu

Người chơi lúc gõ `@Anh01`, lúc `anh01`, lúc `ANH01`. Nếu đối chiếu theo chuỗi thô thì thành
ba người khác nhau: giới hạn 3 lượt vô hiệu, bảng xếp hạng tách làm ba dòng, và ảnh selfie
dò không ra. Vì vậy mọi chỗ đối chiếu (đếm lượt, dò ảnh, gom bảng xếp hạng, sinh mã ẩn danh)
đều quy về dạng chuẩn `chuanTen` — bỏ `@`, hạ chữ thường.

`setup()` cũng ép cột *Tên Threads* của cả ba tab về **định dạng văn bản** (`@`), để Sheets
không tự diễn giải lại những tên toàn chữ số hoặc có dấu chấm thành số hay ngày tháng.

### Trần 50.000 ký tự của một ô Sheets

Một ô Google Sheets chứa tối đa 50.000 ký tự. Vượt là Sheets **cắt cụt âm thầm** — base64
đứt giữa chừng nên ảnh hỏng mà không có thông báo lỗi nào. Ảnh selfie vì thế được ép xuống
dưới 44.000 ký tự: hạ chất lượng JPEG trước, vẫn chưa đủ thì thu nhỏ khung rồi thử lại
(tối đa 4 vòng). Máy chủ chặn thêm một lần ở 48.000 (`MAX_ANH` trong `api/photo.js`).

## Điều khiển

- **Điện thoại**: **kéo ngón để ngắm** (đường chấm hiện trước đường đạn), **chạm để bắn**.
  Phân biệt bằng quãng ngón đã trượt: trượt quá 10px là đang ngắm, không bắn; chạm rồi nhấc
  tại chỗ (kể cả giữ lâu) là bắn một phát. Trước đây nhấc tay là bắn, nên không thể vừa rà
  ngón tìm góc vừa giữ đạn — mỗi lần chỉnh góc là mất một viên.
- **Máy tính**: di chuột để ngắm, giữ chuột hoặc `SPACE` để bắn. `P`/`Esc` tạm dừng, `M` tắt tiếng.
- Ba nút góc phải: tạm dừng · âm thanh · toàn màn hình.

Game tự co giãn kín màn hình ở mọi kích thước, cả dọc và ngang. Nằm ngang chơi dễ hơn.

## Cấu trúc

```
index.html              trang chủ + đăng ký + game + bảng xếp hạng (một file)
ship.webp               thân thuyền (layer Ship trong PSD)
cannon.webp             pháo
wheel.webp              bánh lái
basket.webp             giỏ đựng táo
apple.webp              quả táo — trong giỏ và icon HUD
mast.webp               cột buồm + cờ PMC (ảnh thật)
pirate.webp             nhân vật Minh Cương, đã tách nền
ribbon.webp             ruy băng "Phùng Minh Cương's Ship"
wanted.webp             khung WANTED cho top 3 (ô trong đã đục trong)
treasure.webp           vỏ sò ngọc trai + táo, trên Đảo Kho Báu và ở màn kết
pmc1-3.webp             ảnh Minh Cương làm avatar mặc định cho top 1, 2, 3
bg-wide.jpg             phông nền trang chủ — 3 tấm backdrop ghép ngang (4,57 × 3 m)
bg-tall.jpg             phông nền cho màn hình dọc — cắt quanh tấm giữa
title.png               typo tiêu đề sự kiện, nền trong suốt
api/_lib.js             helper chung: validate, rate limit, băm IP, chặn formula injection, ký token
api/register.js         POST /api/register    — lưu tên + tài khoản Threads, trả token
api/score.js            POST /api/score       — lưu kết quả một lượt
api/leaderboard.js      GET  /api/leaderboard — top điểm, không kèm tên Threads
api/photo.js            POST /api/photo       — ảnh đại diện của người lọt top 3
api/health.js           GET  /api/health      — kiểm tra đã nối Google Sheets chưa
gas/Code.gs             Google Apps Script (dán vào Sheet)
tests/game.test.js      60 test logic game, chạy thẳng mã trong index.html
tests/build-harness.js  bóc <script> trong index.html thành module Node + móc __api
tests/dom-stub.js       DOM giả tối thiểu để chạy game trong Node
tests/api.test.js       31 test API với Apps Script giả
tests/gas.test.js       23 test gas/Code.gs với Apps Script giả (Sheet + Cache trong RAM)
tests/photo.e2e.js      22 test luồng ảnh top 3, chạy Chromium thật
tests/dev-server.js     chạy local như Vercel
vercel.json             cache header
```

## Biến môi trường (Vercel > Settings > Environment Variables)

> **`IP_SALT` nên đặt.** Thiếu nó thì code dùng muối mặc định `'cbgt'`, nên mã ẩn danh `id`
> trên bảng xếp hạng **đoán ngược được**: ai biết cách chỉ cần đoán một tên Threads, tính mã
> rồi so với bảng là biết người đó có chơi không, hạng mấy — đúng thứ mà mã ẩn danh sinh ra
> để tránh. Đặt `IP_SALT` là một chuỗi ngẫu nhiên dài rồi Redeploy. Mã cũ đổi hết nhưng
> không sao: mã chỉ dùng để trình duyệt tự tô đậm dòng của chính mình.

| Biến | Bắt buộc | Ý nghĩa |
|---|---|---|
| `GAS_URL` | có | URL `/exec` của Apps Script web app |
| `GAS_SECRET` | có | Trùng script property `SECRET` trong Apps Script |
| `PLAYER_SECRET` | không | Khoá ký token người chơi (thiếu thì dùng `GAS_SECRET`) |
| `IP_SALT` | không | Muối để băm IP trong sheet |

Thiếu `GAS_URL`/`GAS_SECRET`: game vẫn chơi được bình thường, điểm lưu trong máy người chơi
(`localStorage`) và bảng xếp hạng chỉ hiện điểm của máy đó.

## Cài Google Sheets (một lần)

1. Tạo Google Sheet mới → **Tiện ích mở rộng › Apps Script** → dán `gas/Code.gs`.
2. **Cài đặt dự án › Thuộc tính tập lệnh**: thêm `SECRET` = chuỗi ngẫu nhiên dài.
3. Chạy hàm `setup()` trong editor để tạo ba tab và cấp quyền.
   Chạy lại được bất cứ lúc nào — tab nào đã có mà header lệch thì nó sửa lại dòng 1
   cho khớp (chỉ dòng tiêu đề, không đụng dữ liệu bên dưới) và báo rõ đã làm gì.
   **Phải chạy lại sau mỗi lần đổi cột**, nếu không dữ liệu mới sẽ ghi lệch cột.
4. **Triển khai › Bản triển khai mới › Ứng dụng web**: Thực thi với tư cách *Tôi*,
   Ai có quyền truy cập *Bất kỳ ai*. Chép URL `/exec`.
5. Vercel: đặt `GAS_URL`, `GAS_SECRET` → **Redeploy**. Mở `/api/health` phải thấy `"sheets":true`.

### `/api/health` tự chẩn đoán

Mở `https://<tên-app>.vercel.app/api/health` là biết đang kẹt ở đâu:

| Trả về | Nghĩa là | Làm gì |
|---|---|---|
| `"sheets":true` | xong, đang ghi được vào Sheet | — |
| `"error":"chua_cau_hinh"` kèm `"thieu":[...]` | Vercel chưa có biến được liệt kê | Đặt biến đó, tích cả **Production**, rồi **Redeploy** — biến chỉ có hiệu lực với bản build mới |
| `"error":"unauthorized"` | `GAS_SECRET` không khớp `SECRET` trong Apps Script | Sửa cho khớp một trong hai bên |
| `"error":"gas_bad_response"` | Apps Script trả HTML — thường là web app đang để "Chỉ mình tôi" nên bị chuyển sang trang đăng nhập | Triển khai lại với *Ai có quyền truy cập: Bất kỳ ai* |
| `"error":"gas_timeout"` / `"gas_unreachable"` | không gọi tới được | Kiểm tra link `/exec` còn sống |

Mỗi trường hợp còn kèm một câu `mach` nói luôn phải sửa ở đâu. Endpoint chỉ cho biết
biến **có được đặt hay chưa**, không bao giờ in ra giá trị.

Hai tab được tạo:

- **NguoiChoi** — Thời gian · Họ tên · Tên Threads · Đồng ý liên hệ · IP (băm) · Trình duyệt
- **Anh** — Thời gian · Họ tên · Tên Threads · Ảnh · Xác thực · IP (băm)
- **DiemSo** — Thời gian · Họ tên · Tên Threads · Điểm · Táo còn · Vòng đã qua · Số giây ·
  Độ chính xác · Combo · Mòng hạ · Kết thúc · Cảnh báo · Xác thực · IP (băm)

Cột **Kết thúc** nhận ba giá trị: *Về đích*, *Hết táo* và *Tự dừng*.

Muốn nhắn cho ai thì mở `threads.net/@<tên>` với tên ở cột *Tên Threads*.

## Chạy local & test

```
node tests/game.test.js       # 60 test logic game (chạy thẳng mã trong index.html)
node tests/api.test.js        # 31 test API
node tests/gas.test.js        # 23 test gas/Code.gs
node tests/photo.e2e.js       # 22 test ảnh top 3, chạy browser thật (cần: npm i playwright)
node tests/dev-server.js      # http://localhost:5173, in ra các dòng sẽ ghi vào sheet

Dev server chạy đủ cả `/api/photo` và một Apps Script giả có đếm lượt, có gắn ảnh cho top 3
— tức là thử được trọn luồng chụp ảnh và giới hạn 3 lượt ngay trên máy, không cần Google.

`game.test.js` không chép lại mã game: `build-harness.js` bóc phần `<script>` trong
`index.html` ra thành module Node rồi gắn móc `__api`, nên test luôn chạy đúng mã đang chạy
thật. `dom-stub.js` là DOM giả tối thiểu (canvas là một Proxy nuốt mọi lệnh vẽ). Thời gian
do test bơm vào từng khung một nên kết quả lặp lại được, không phụ thuộc máy nhanh chậm.

> **Test ngẫu nhiên phải đo rồi mới đặt ngưỡng.** Mòng vàng lùi lại là chuyện xác suất, nên
> test "phải lùi" trên một con sẽ lúc xanh lúc đỏ. Đo 200 lần thả: 90,5% số con có lùi —
> vì thế test kiểm trên 12 con và đòi ít nhất 6. Ngoài ra lúc đo phải **chặn sinh mòng mới**
> (`GS.spawn=99`), nếu không `find(kind==='golden')` bắt nhầm con vừa sinh ở mép phải và số
> đo loạn hết.

`photo.e2e.js` tự bật dev server, mở Chromium thật và đi hết đường: đăng ký → vào top 3 →
chọn ảnh → nén → `POST /api/photo` → bảng xếp hạng trả ảnh → khung WANTED vẽ ảnh đó. Nó
tồn tại vì lỗi "chụp xong ảnh không lên bảng" đã lọt lưới **hai lần**: một lần do cache
Apps Script trả bảng không kèm ảnh, một lần do ảnh vượt trần 50.000 ký tự của ô Sheets.
Thiếu playwright thì test tự bỏ qua chứ không báo trượt.
```

## Art trong game — thuyền lấy từ Frame_Game.psd, trời biển chim vẽ tay

Phần **thuyền và nhân vật** dựng từ các layer của `Frame_Game.psd` (2400×1350, 16:9).
Phần **trời, biển và chim** vẽ bằng canvas như bản trước.

| File | Layer gốc | Dùng ở đâu |
|---|---|---|
| `ship.webp` | Ship | thân thuyền |
| `cannon.webp` | Cannon | pháo, xoay theo hướng ngắm |
| `wheel.webp` | Wheel | bánh lái |
| `basket.webp` | Basket | giỏ đựng táo |
| `apple.webp` | Apple | táo trong giỏ và icon trên HUD |
| `mast.webp` | Sail Pole | cột buồm + cờ PMC |
| `pirate.webp` | Photo PMC | nhân vật (bản tách nền từ ảnh gốc độ phân giải cao) |

**Bố cục lấy đúng từ PSD.** PSD vẽ thân thuyền rộng 715px; trong game thân thuyền rộng
`SHIP_W = 340` đơn vị, nên mọi toạ độ PSD chỉ việc nhân với `PS = 340/715`. Nhờ đó vị trí
pháo, bánh lái, giỏ táo, cột buồm và nhân vật khớp y bản thiết kế, và đổi `SHIP_W` là cả
cụm tự co giãn theo.

**Thứ tự chồng lớp** cũng theo PSD (dưới lên trên): cột buồm → nhân vật → bánh lái → pháo →
táo → giỏ → **thân thuyền nằm trên cùng**. Nhờ vậy mạn thuyền che chân nhân vật và đáy giỏ.

**Mớn nước.** Ảnh thân thuyền trong PSD có cả phần chìm (mớn nước ở dòng 149/326), nên khi
vẽ lên mặt biển vẽ tay, code cắt ảnh đúng mớn nước bằng một đường gợn sóng, rồi phủ lên
mép cắt một dải bọt trắng mềm, dày ở mũi và lái. Thuyền vì thế trông nổi trên nước chứ
không bị cắt ngang bằng một đường thẳng.

**Pháo** trong ảnh đã nghiêng sẵn −23,5°; code đo tâm xoay và đầu nòng theo tỉ lệ ảnh
(`CAN_PIV`, `CAN_MUZ`), bù lại góc nghiêng đó khi xoay, và đạn bay ra đúng từ miệng nòng.

Ảnh lưu dạng WebP và **nạp trễ** sau khi trang chủ hiện xong. Chưa tải kịp thì game vẽ
hình đơn giản thay thế chứ không để trống chỗ.

**Trời, biển, chim và đảo vẫn vẽ tay bằng canvas:** nền trời chuyển màu theo chặng (sáng →
chiều → đêm), mây trôi, mặt trời lặn dần nhường chỗ mặt trăng và sao; mặt biển là nhiều dải
sóng chồng nhau cộng vệt nắng lấp lánh, sóng mạnh hơn khi vào bão; năm loại chim (trắng,
vàng, béo, cướp, đen) vẽ bằng hình khối nên phân biệt được cả lúc trời tối. Chim trúng đạn
biến mất ngay kèm một chùm lông bay ra.

## Hình nền & typo

Phông nền trang chủ lấy từ ba tấm backdrop in của sự kiện (`Tấm trái 1.285×3m`,
`Tấm giữa 2×3m`, `Tấm phải 1.285×3m`), ghép ngang thành một ảnh 4,57 × 3 m rồi xuất ra web:

- `bg-wide.jpg` (1900 px) — dùng khi màn hình ngang hơn vuông.
- `bg-tall.jpg` (1000 px) — cắt quanh tấm giữa, dùng khi màn hình dọc (`max-aspect-ratio: 1/1`).

Cả hai đặt ở `#bg` (`position:fixed`, `background-size:cover`) nên không bị giật khi cuộn trên
điện thoại, khác với `background-attachment:fixed`.

`title.png` là typo tiêu đề đã tách nền: nền trắng được chuyển thành trong suốt theo độ sáng
(giữ nguyên viền mềm), màu chữ giữ đúng `#53382d`. Ảnh lưu dạng PNG bảng màu 8-bit — mọi ô
bảng màu cùng một màu, chỉ khác độ trong — nên chỉ còn **80 KB** thay vì 331 KB của RGBA.

Muốn đổi phông nền: thay hai file `.jpg` (giữ nguyên tên), không cần sửa code.
Muốn đổi typo: thay `title.png` bằng PNG nền trong suốt, chiều rộng ~1100 px.

## Bảng xếp hạng, top 3 và ảnh đại diện

**Bảng xếp hạng không hiện tên Threads.** Máy chủ không trả tên ra ngoài: mỗi dòng chỉ kèm
một mã băm 10 ký tự (`sha256(muối|id|tên đã chuẩn hoá)`) để trình duyệt tự tô đậm dòng của
chính mình. Bảng chỉ còn ba cột: tên, số vòng, điểm.

> Tên Threads vốn là định danh công khai, không nhạy cảm như số điện thoại — nếu muốn hiện
> `@tên` lên bảng xếp hạng để mọi người tag nhau thì nói, sửa một chỗ là xong.

Ba hạng đầu hiện trong **khung WANTED** ở trang chủ (file `wanted.webp`, ô trong đã đục
trong sẵn; CSS đặt ảnh vào đúng ô: trái 12,83% · trên 24,24% · rộng 75,86% · cao 63,42%).
Hạng 4 trở đi nằm ở bảng bên dưới.

Chơi xong, nếu điểm lọt top 3 thì bảng kết thúc lượt hiện sẵn khung WANTED với ảnh mặc định
và hai lựa chọn:

- **Chụp ảnh của bạn** — `<input type="file" accept="image/*" capture="user">`, trên điện
  thoại mở thẳng camera trước.
- **Chọn ảnh từ thư viện** — cùng input nhưng **không có `capture`**. Đây là điểm mấu chốt:
  chỉ cần có thuộc tính `capture` là điện thoại ép mở camera và giấu luôn lựa chọn ảnh có
  sẵn, nên phải là hai input khác nhau chứ không phải một.

  Ảnh nào cũng được thu về 260×304 (đúng tỉ lệ ô khung) và nén xuống dưới 45.000 ký tự
  base64 để lọt vừa một ô Google Sheets. Người chơi xem thử trong khung rồi mới bấm lưu.
- **Dùng ảnh Minh Cương** — khung để ảnh mặc định: **`pmc1.webp` (chính diện) cho hạng 1**,
  `pmc2.webp` cho hạng 2, `pmc3.webp` cho hạng 3. Ba ảnh này cắt sẵn từ bộ ảnh booth theo
  đúng tỉ lệ ô khung, mỗi file ~20 KB.

Phần chọn ảnh hiện **ngay** khi bảng kết thúc lượt bật lên, dựa trên bảng xếp hạng đã tải
sẵn lúc mở trang, rồi mới lặng lẽ hỏi lại máy chủ và sửa nếu hạng thật khác. Nếu chờ máy chủ
mới vẽ thì người chơi phải đợi hai lượt gọi Apps Script liên tiếp (lưu điểm, rồi tải lại
bảng) — vài giây, đủ để tưởng là hỏng.

Ảnh selfie lưu ở tab **Anh** (Thời gian · Họ tên · Tên Threads · Ảnh · Xác thực · IP băm),
mỗi lần chọn ghi một dòng mới, bảng xếp hạng lấy dòng mới nhất theo tài khoản.
API chỉ trả ảnh cho **3 hạng đầu** và chỉ nhận `data:image/(jpeg|png|webp)` — data URL
kiểu khác hoặc SVG đều bị loại ở cả máy chủ lẫn trình duyệt. Không có selfie thì khung
tự rơi về ảnh Minh Cương của hạng đó.

> **Lưu ý về quyền riêng tư:** ảnh selfie này **công khai** — ai mở link trang chủ cũng xem
> được. Màn hình chọn ảnh có nói rõ điều đó trước khi người chơi bấm chụp. Muốn gỡ ảnh của
> ai, xoá dòng của họ ở tab `Anh` (trong vòng 2 phút cache sẽ tự hết hạn).
> Người chơi có thể chọn ảnh bất kỳ trong máy chứ không bắt buộc là ảnh chụp tại chỗ,
> nên nếu có giải thưởng thì nên có người trực kiểm ảnh.

## Dữ liệu cá nhân — cần biết

- Sheet chứa **tên thật và tài khoản Threads**. Đừng bật chia sẻ công khai cho Sheet này,
  và chỉ cấp quyền xem cho người trong ban tổ chức.
- Bảng xếp hạng **không nhận tên Threads** — máy chủ chỉ trả ra một mã băm ẩn danh.
  Trình duyệt người chơi khác không có cách nào lấy tên của nhau.
- IP được băm (SHA-256 + muối), không lưu thô — chỉ dùng để phát hiện spam.
- Form có ô đồng ý, bắt buộc tích mới vào được game. Nếu sau này có người xin xoá dữ liệu,
  xoá dòng của họ ở cả hai tab.

## Về Threads

Tên Threads chỉ được **lưu lại để ban tổ chức chủ động nhắn tin**. Trang web không đăng nhập
Threads của người chơi, không đăng gì lên đó, và **không xác minh được** tài khoản đó có thật
hay có phải của người đang chơi không — ai cũng gõ được tên bất kỳ.
Nếu có giải thưởng thì nên nhắn cho người thắng qua Threads để xác nhận trước khi trao.

Ô nhập nhận cả ba kiểu: `@tenthreads`, `tenthreads`, hoặc dán nguyên link hồ sơ
(`https://www.threads.net/@tenthreads`). Tất cả quy về một dạng chuẩn — bỏ `@`, hạ chữ
thường — nên `@Hjlion_338`, `hjlion_338` và `HJLION_338` là cùng một người, không lách được
giới hạn 3 lượt bằng cách đổi kiểu viết hoa.

Tên lưu xuống sheet **không kèm `@`**: ký tự đó nằm trong danh sách chặn formula injection
nên sẽ bị thêm dấu nháy dẫn, làm ô trong sheet thành `'@ten` khó đọc.

## Rủi ro đã biết

- Điểm do máy người chơi gửi lên nên **không thể tin tuyệt đối**. API có token ký HMAC
  (cột *Xác thực*) và cảnh báo điểm vô lý (cột *Cảnh báo*), nhưng người biết kỹ thuật vẫn
  có thể gửi điểm giả. Giải thưởng lớn thì nên xem lại cột *Cảnh báo* và *Xác thực*,
  hoặc yêu cầu người thắng chơi lại trước mặt / quay video.
- `/api/*` công khai: có validate + rate limit theo IP (best effort, mỗi instance Vercel riêng).
- Apps Script tài khoản thường: ~30 lượt chạy đồng thời. Bảng xếp hạng được cache 60 giây.
- Một người chơi nhiều lượt thì bảng xếp hạng lấy **điểm cao nhất** theo tài khoản Threads.

### Vì sao bảng xếp hạng có tên trùng nhau

Gộp theo **tài khoản Threads**, không theo tên hiển thị. Nên ba dòng *Khánh An* cạnh nhau
trông như gộp hỏng, nhưng thật ra là **ba tài khoản khác nhau trùng tên hiển thị** — kiểm
được bằng mã ẩn danh `id` mà API trả kèm: cùng tài khoản thì cùng mã, ba dòng đó ba mã khác
hẳn nhau.

**Đã chốt giữ nguyên cách này.** Gộp thêm theo tên hiển thị thì hết trùng, nhưng hai người
tên *Khánh An* thật khác nhau sẽ bị nhập làm một — tên Việt trùng nhiều, booth đông thì gần
như chắc chắn xảy ra, cái giá đó đắt hơn cái được. `tests/gas.test.js` có test canh đúng hai
chiều này: trùng tên khác tài khoản thì tách, cùng tài khoản nhiều lượt thì gộp lấy lượt cao
nhất.

Mặt trái: ai cũng lập thêm tài khoản Threads được để chơi quá 3 lượt, vì game **không xác
minh** tài khoản có thật hay không. Trước lúc trao giải nên xem tab `DiemSo` và tự loại các
tài khoản phụ.
