# Tiêu Gọn

*Tên cũ: Ngày 50k. Kho mã vẫn tên `ngay-50k` và các khoá lưu dữ liệu vẫn bắt đầu bằng `ngay50k:` để máy đang dùng không mất dữ liệu.*

Ứng dụng web ghi chi tiêu hằng ngày, đặt một hạn mức cho mỗi ngày và theo dõi xem hôm nay còn tiêu được bao nhiêu. Cài lên màn hình chính của iPhone hay Android là chạy như một app bình thường, dùng được cả khi không có mạng.

**Dữ liệu chỉ nằm trên máy của bạn.** Không có tài khoản, không có máy chủ chung. Tính năng tuỳ chọn Tự ghi từ thông báo dùng một trạm Cloudflare do chính bạn triển khai, chỉ giữ thông báo trong lúc chờ app lấy.

---

## Chạy thử

Mở `https://<tên-github-của-bạn>.github.io/ngay-50k/`

Cài lên iPhone: mở bằng **Safari** → nút chia sẻ → **Thêm vào Màn hình chính**.
Cài lên Android: mở bằng **Chrome** → menu → **Cài đặt ứng dụng**.

Muốn chạy trên máy tính để sửa:

```bash
python3 -m http.server 8765
# rồi mở http://127.0.0.1:8765
```

Phải mở qua một máy chủ web, không mở thẳng bằng `file://`, vì service worker cần `http` hoặc `https`.

---

## Làm được gì

**Chat** (tab đầu, mở mặc định) — Kể chi tiêu bằng lời như nhắn tin. `parse-vi.js` (chạy trên máy, không gửi dữ liệu đi) tách câu thành các khoản, mỗi khoản là một thẻ xác nhận sửa được; bấm Ghi mới lưu, có Hoàn tác. Trả lời câu hỏi nhanh từ dữ liệu trên máy. Đổi màn hình mở đầu sang Ví trong Cài đặt. Tuỳ chọn **Trợ lý AI**: người dùng dán khoá API (Claude, ChatGPT, Gemini) trong Cài đặt, khoá lưu ở `localStorage["ngay50k:ai"]` trên máy, không bao giờ nằm trong kho này; app gọi thẳng API từ trình duyệt, AI chỉ trả JSON các khoản/câu hỏi, app kiểm tra lại rồi hiện thẻ xác nhận; lỗi thì quay về `parse-vi.js`.

**Ví** — Số dư hiện tại: số bạn nhập ở lần đối chiếu gần nhất, cộng trừ tiếp mọi khoản ghi sau lúc đó (quẹt thẻ chỉ cộng vào nợ thẻ, tới khi ghi Trả thẻ). Danh sách biến động kèm số dư sau từng khoản, lịch sử đối chiếu và trả thẻ.

**Tổng quan** — Dòng tiền ròng của tháng: thu vào trừ chi thường trừ chi thẻ. Khoản vay để riêng vì tiền vay không phải thu nhập và tiền trả nợ không phải chi tiêu. Chọn được tính gồm chi thường, chi thẻ hay cả hai; thống kê theo tag đi theo lựa chọn đó. Biểu đồ so sánh thu chi và thống kê theo tag nằm trong bảng Phân tích tháng.

**Thẻ** — Quản lý chi tiêu thẻ tín dụng, không tính vào hạn mức mỗi ngày. Nhập nhanh bằng cách dán thông báo ngân hàng hoặc chọn ảnh chụp màn hình: app đọc chữ trong ảnh, tách ra từng giao dịch, tự gán vào đúng thẻ theo 6 số đầu và 4 số cuối, rồi để bạn tick chọn khoản đúng trước khi ghi. Biểu đồ theo ngày và theo 12 tháng. Mỗi thẻ khai được ngày sao kê, mỗi khoản gắn được nhóm.

**Tài khoản** (trước gọi là Giao dịch) — Thẻ *Hôm nay còn được tiêu* với thanh tiến độ, chuyển đỏ khi vượt hạn mức. Ghi tay (chi tiền mặt hoặc chuyển khoản theo số tài khoản), thêm khoản thu, nhập nhanh 5k–30k, nút 000. Gắn tag cho từng khoản, ghi bù ngày trước, sửa và xoá. Biểu đồ 7 ngày gần nhất kèm mức chi trung bình, và lịch tháng tô màu theo số tiền chi mỗi ngày.

**Khoản vay** — Theo dõi khoản mình đi vay và mình cho vay. Một khoản ghi được nhiều lần vay thêm và nhiều lần trả, lịch sử gộp theo thời gian. Cảnh báo quá hạn.

**Tự ghi từ thông báo** (trong Cài đặt) — automation của Phím tắt chuyển thông báo biến động số dư sang app qua **trạm Cloudflare của chính người dùng** (`worker/`, cài bằng nút Deploy to Cloudflare). App đang mở thì nhận qua WebSocket nên giao dịch hiện ngay. Trạm không lưu trữ: app nhận là xoá, không ai lấy thì tự xoá sau 3 ngày. Không có trạm thì dán bộ nhớ tạm hoặc chọn tệp `TieuGon.txt`.

**Thư viện nội dung** (trong Cài đặt, từ v158) — quy tắc đổi nội dung khó đọc của thông báo ngân hàng thành chữ gọn và tự gắn tag. Khớp trên máy bằng `quy-tac.js`; quy tắc nằm ở `state.thuvien`, đi theo file sao lưu. Cú pháp xem đầu file `quy-tac.js` hoặc mục *Cách viết từ khoá* trong app.

**Người nhận** (trong Cài đặt) — Lưu người hay chuyển tiền để lần sau điền sẵn.

**Lần đầu mở** (máy chưa có dữ liệu): màn hình chào 4 bước (hạn mức, ngân hàng hay dùng, thẻ tín dụng, mã PIN) và nút xem thử với dữ liệu mẫu. Mọi khoản mẫu có mã bắt đầu bằng `demo_` để xoá sạch; cờ ở `localStorage` là `ngay50k:welcome`, `ngay50k:demo`, ngân hàng chọn ở `ngay50k:bank`.

Chữ giải thích trên giao diện được giữ ở mức tối thiểu; phần dài hơn nằm sau nút **ⓘ** cạnh tiêu đề.

**Cài đặt** — Giao diện tự động/sáng/tối/pastel/mận, hạn mức mỗi ngày, quản lý tag, sao lưu và đồng bộ, dung lượng đang dùng.

---

## Dữ liệu nằm ở đâu

Dữ liệu chính nằm trong **IndexedDB** của trình duyệt: cơ sở dữ liệu `ngay50k` (phiên bản 2), bảng `kv`, khoá `ngay50k:v1` (bản để hoàn tác lần nhập file nằm ở khoá `ngay50k:beforeImport`). Giá trị là chuỗi JSON theo **schema 2** (từ v199, xem đầu file `du-lieu.js`): mọi biến động tiền nằm chung bảng `tx`, ví và thẻ ở `accounts`, khoản vay ở `loans` + `tx`. Phần `data` của file sao lưu có cùng cấu trúc. Trong bộ nhớ app vẫn dùng dạng cũ (`days`, `income`, `cardTx`…); `N50KData.fromV2` / `toV2` đổi lúc đọc lên và lúc ghi xuống. Từ v199 dữ liệu chính nằm ở khoá `ngay50k:v2`. Khoá cũ `ngay50k:v1` (dạng cũ, chụp lúc chuyển) được giữ 60 ngày rồi tự xoá. Trang bản cũ chỉ đọc và ghi khoá cũ; có gì mới hơn ở đó thì `loadLocal` gộp vào (`mergeStates` + `dedupeRecur`). Vài cài đặt nhỏ (giao diện, kiểu quét QR, lần sao lưu gần nhất) vẫn để trong `localStorage`. Không có API, không có cookie, không có thống kê truy cập.

Khi mở, app đọc hết dữ liệu vào bộ nhớ một lần (`N50K.ready`), rồi mới chạy phần còn lại. Mỗi lần lưu được ghi xuống IndexedDB ngay; các lần ghi dồn dập được gộp lại. Từ bản v46 trở về trước dữ liệu nằm trong `localStorage`; lần mở đầu tiên ở v47 tự chép sang, đọc lại để kiểm tra rồi xoá bản cũ. IndexedDB chưa mở xong sau 4 giây thì app chạy luôn bằng `localStorage` nhưng vẫn chờ tiếp; mở được lúc nào thì chuyển sang lúc đó (`adopt`), lấy bản có `updated` mới hơn. Mở lỗi thì app tự thử lại mỗi lần quay lại app, và trang Dung lượng ghi lý do (`N50K.why()`) kèm nút thử lại (`N50K.retry()`).

**Chat tự học (từ v119).** `state.learn`: câu đã học, mỗi câu có `key` (khuôn câu: bỏ dấu, số tiền thành `#`), các khoản hoặc câu hỏi đúng, vị trí số tiền (`ai`) hoặc tỉ lệ (`aj`, `ar`) và độ lệch ngày (`dd`). `state.miss`: câu máy chưa hiểu kèm lý do. Hàm học nằm trong `thu-vien-cau.js` (`khuon`, `hocTao`, `hocTim`, `hocChoAI`). Hai mảng này là một phần của dữ liệu chính nên đi theo file sao lưu và gộp theo `id` như các bản ghi khác.

**Khoá app (`lock.js`, từ v77).** Khi bật mã PIN, các khoá dữ liệu (`ngay50k:v1`, `ngay50k:beforeImport`, `ngay50k:chat`, `ngay50k:ai`) được ghi xuống dạng `enc1:<iv>:<bản mã>` (AES-GCM 256). Khoá dữ liệu là 32 byte ngẫu nhiên, được bọc bằng khoá sinh từ mã PIN (PBKDF2-SHA256, 600.000 vòng) và, nếu bật Face ID, bọc thêm một bản bằng bí mật PRF của passkey. Thông tin này nằm ở `ngay50k:lock` (không chứa mã PIN). Trong bộ nhớ vẫn là dữ liệu thường; chỉ lúc ghi mới mã hoá. Chưa mở khoá thì `N50K` không ghi các khoá dữ liệu. Thứ tự khởi động: `N50K.ready` → `N50KLock.gate` → `startNgay50k`.

Hệ quả cần biết:

- Xoá app khỏi màn hình chính, hoặc xoá dữ liệu trang web trong cài đặt trình duyệt, là **mất sạch**. Nhớ xuất file sao lưu. Ngoài file JSON còn xuất được CSV để mở bằng Excel.
- Dữ liệu không tự đồng bộ giữa iPhone và máy tính. Muốn chuyển thì **Cài đặt → Sao lưu và đồng bộ → Xuất file**, mang file sang máy kia rồi **Nhập từ file**. Khi nhập có hai lựa chọn **Gộp** hoặc **Thay toàn bộ**, đều xem trước được thay đổi và hoàn tác được.
- Sao lưu nhanh: `navigator.share` một file `ngay50k-yyyy-MM-dd.json`; người dùng chạm vào phím tắt của mình (bật Hiện trong Bảng chia sẻ, nhận Tệp, Lưu tệp vào iCloud Drive) ngay trong bảng chia sẻ, không rời app. Phím tắt không đọc được dữ liệu của app web, nên lượt nào cũng phải bắt đầu từ nút trong app.
- Dữ liệu được giữ vô thời hạn; app không tự xoá khoản cũ.
- Khoá API của Trợ lý AI nằm trên máy người dùng, không có trong kho này. Từ v113 khoá **có đi theo file sao lưu** (cùng mọi cài đặt và lịch sử Chat, trừ mã PIN / Face ID), nên bật mật khẩu file. **Đừng bao giờ dán khoá vào mã nguồn.**
- File sao lưu là JSON có chứa số tài khoản, tên người nhận, khoá API AI và Thư viện nội dung (có thể có tên người). **Đừng bao giờ tải file đó lên GitHub** — kho này công khai.
- **Mã nguồn không chứa dữ liệu cá nhân.** Mọi ví dụ (thông báo mẫu, tên, số tài khoản trong bài thử) là giả. Quy tắc Thư viện nội dung thật chỉ nằm trong app và file sao lưu.

---

## Cấu trúc kho

```
index.html              toàn bộ app: giao diện, CSS và JavaScript trong một file
lock.js                 khoá app bằng mã PIN, mã hoá dữ liệu, Face ID (passkey PRF), sao lưu có mật khẩu
native.js               nối với bản iOS đóng gói (Face ID gốc, Phím tắt, widget, thông báo, chia sẻ); trên web không làm gì
ios-app/                bản iOS (Capacitor + Swift: plugin, tác vụ Phím tắt, widget), xem ios-app/README.md
parse-vi.js             bộ hiểu câu tiếng Việt cho màn Trò chuyện (chạy trên máy)
du-lieu.js              cấu trúc dữ liệu schema 2: đổi qua lại dạng lưu / dạng trong bộ nhớ, lớp đọc thống nhất allTx
tests-du-lieu.js        bài thử khứ hồi schema 2: node tests-du-lieu.js
doc-so-tk.js            đọc ảnh chụp màn hình sổ tiết kiệm / CDs (chữ từ bộ đọc chữ) → thông tin sổ (v208)
doc-khoan-vay.js        hiểu lãi suất / hạn trả trong câu chat và đọc ảnh chụp màn hình khoản vay, thấu chi → thẻ Đi vay (v232)
tich-luy.js             hiểu câu Chat về tiết kiệm & đầu tư: gửi sổ, mua / bán vàng, quỹ, cổ phiếu, cập nhật giá (v211)
mua-duoc.js             hiểu câu Chat "mua … được không?" (v252); bài thử: node tests-mua-duoc.js
tests-so-tk.js          bài thử đọc màn sổ tiết kiệm: node tests-so-tk.js
quy-tac.js              Thư viện nội dung: khớp quy tắc làm gọn thông báo ngân hàng, giải thích cú pháp, gợi ý (không chứa quy tắc của ai)
tests-quy-tac.js        bài thử Thư viện nội dung (dữ liệu giả): node tests-quy-tac.js
worker/                 trạm trung chuyển thông báo trên Cloudflare (Durable Object, không lưu trữ), xem worker/README.md
thu-vien-cau.js         thư viện câu hỏi – trả lời: câu mẫu theo ngữ cảnh, câu trả lời trò chuyện/hướng dẫn, câu mẫu cho AI
tests-thu-vien.js       chạy mọi câu mẫu của thư viện: node tests-thu-vien.js
kho-cau-mau.js          kho câu mẫu sinh tự động (~4.300 câu) + câu viết tay + nhánh hội thoại, chỉ dùng để thử
tests-kho-cau.js        chạy kho câu mẫu, in tỉ lệ máy tự hiểu đúng theo nhóm: node tests-kho-cau.js [-v] [nhóm]
tests-parse-vi.js       bộ câu mẫu: node tests-parse-vi.js
tests-notif.js          bộ thông báo ngân hàng mẫu (MB, VCB, TCB, ACB, TPBank, VPBank, BIDV…) cho parseNotif trong index.html: node tests-notif.js
sw.js                   service worker, giữ app chạy được khi mất mạng
manifest.webmanifest    tên, icon, màu, chế độ standalone, ảnh chụp cho trang cài đặt
privacy.html            chính sách quyền riêng tư (link cho Google Play)
store/                  ảnh chụp màn hình và ảnh nổi bật cho trang Google Play
fonts/                  font Plus Jakarta Sans dạng woff2 (từ v176)
icons/                  icon app
HUONG-DAN.md            hướng dẫn đưa lên GitHub Pages và cài lên máy
IN-THIS-VERSION.md      có gì mới ở hai bản gần nhất, kèm danh sách tính năng
```

App không tải gì từ bên ngoài khi chạy. Riêng chức năng đọc chữ trong ảnh cần tải thư viện Tesseract.js từ CDN ở lần dùng đầu tiên; không có mạng thì app báo rõ và bạn dùng cách chép chữ sẵn có của iPhone rồi dán vào.

---

## Sửa và phát hành bản mới

1. Sửa code.
2. Tăng số phiên bản ở **ba chỗ**, cùng một số:
   - `sw.js` → `const V = "NN";`
   - `index.html` → các thẻ `<script src="…?v=NN">` (parse-vi, thu-vien-cau, quy-tac, du-lieu, doc-so-tk, doc-khoan-vay, tich-luy, mua-duoc, native, lock), và dòng `Phiên bản vNN` trong phần Cài đặt (cùng `VER` trong đoạn lưới an toàn đầu trang).
   - Lệnh gợi ý: `sed -i 's/const V = "OLD"/const V = "NN"/' sw.js && sed -i 's/?v=OLD/?v=NN/g; s/Phiên bản vOLD/Phiên bản vNN/; s/VER = "vOLD"/VER = "vNN"/' index.html`
3. Ghi lại thay đổi vào `IN-THIS-VERSION.md`.
4. Đẩy lên GitHub.

**Vì sao phải gắn số phiên bản cho script:** từ v83, service worker chỉ lấy script đúng địa chỉ có `?v=` trong bộ nhớ đệm của chính bản đó, và lấy trang chính từ mạng (chờ tối đa 3,5 giây) rồi mới tới bản đã lưu. Nhờ vậy trang và script luôn cùng một bản. Trước v83, trang và script được cập nhật lệch nhau nên app có lúc đơ ngay khi mở. Quên tăng `?v=` thì máy vẫn có thể dùng script cũ.

**Lưới an toàn khi khởi động** (đoạn script đầu `index.html`): mọi lỗi được ghi vào `localStorage["ngay50k:errlog"]` (30 dòng gần nhất), xem và sao chép ở Cài đặt → Dung lượng. Các bước khởi động được đánh dấu (`html` → `store` → `lock` → `app` → `started`); quá 9 giây chưa tới `started` (mà không phải đang chờ nhập mã PIN) thì hiện nút Tải lại và Tải bản mới nhất.

---

## Kiểm thử

Mỗi lần đẩy lên `main`, GitHub Actions (`.github/workflows/kiem-thu.yml`) chạy mọi bài thử dưới đây. Chạy tay:

```bash
for f in tests-*.js; do [ "$f" = tests-trinh-duyet.js ] || node "$f" | tail -1; done   # bài thử Node
npm i --no-save playwright-core && node tests-trinh-duyet.js                            # trình duyệt thật (v215)
```

`tests-trinh-duyet.js` tự mở một máy chủ nhỏ, chạy Chrome có sẵn trên máy (hoặc `CHROME=/đường/dẫn`) ở cỡ 375×740, mở `index.html?test=1` (có lối vào `window.__T`): dữ liệu mẫu, bốn tab không tràn ngang, ghi chi bằng Chat → hoàn tác → còn sau khi tải lại, tiết kiệm / vàng bằng Chat, vay vào ví khác, gộp bản cũ sau khi đổi ngày, báo cáo, không lỗi JavaScript. Thêm luồng mới thì thêm bước vào file này. `tests-gop.js` thử hàm gộp hai máy, `tests-tich-luy.js` thử câu tiết kiệm & đầu tư.

Bộ hiểu câu có các bài thử chạy bằng Node: `node tests-parse-vi.js` và `node tests-parse-vi-2.js`, `node tests-quy-tac.js` (Thư viện nội dung) (hiểu câu, 104 câu gõ không dấu, viết tắt, nhiều khoản), `node tests-assess-vi.js` (câu nào máy tự xử lý, câu nào gửi AI, dùng `N50KParse.assess`) `node tests-wallet-vi.js` (nhiều ví: chi theo ví, chuyển giữa ví, hỏi số dư ví) và `node tests-dinh-ky.js` (hỏi về khoản chi định kỳ, câu kể kèm “định kỳ”).

Vài chỗ dễ vỡ, sửa xong nên thử lại:

- **Số dư ví.** `state.bals` là các lần đối chiếu (lần có `t` lớn nhất là mốc), `state.cardPay` là các lần trả thẻ. `balCalc()` chỉ tính khoản có thời điểm sau mốc và không ở tương lai (khoản ngày tương lai hiện ở mục Sắp tới); thời điểm lấy từ `t` nếu cùng ngày với khoản, không thì 00:00 của ngày đó (`recTime`), để khoản cũ không có giờ trong ngày đối chiếu không bị trừ lại.
- **Bộ hiểu câu.** Sửa `parse-vi.js` xong chạy `node tests-parse-vi.js`, phải ra `FAILED: 0`. Thêm câu mới vào bộ mẫu mỗi khi sửa một lỗi hiểu sai.
- **Kho dữ liệu.** Đọc và ghi dữ liệu chính qua `N50K.get` / `N50K.set` / `N50K.del`, không gọi thẳng `localStorage` cho khoá `ngay50k:v1`. Toàn bộ app nằm trong hàm `startNgay50k()`, chỉ chạy sau khi `N50K.ready` xong.
- **Thứ tự khai báo biến.** `renderAll()` chạy trước khi một số `const`/`let` kịp khởi tạo, nên những biến dùng trong lúc vẽ lần đầu phải là `var` hoặc hàm khai báo kiểu `function`.
- **Bộ đọc thông báo ngân hàng.** Nhiều ngân hàng viết cả giao dịch trên một dòng ngăn bằng dấu `|`; bộ phân tích tách theo từng ô và bỏ qua ô số dư hay hạn mức còn lại. Sửa phần này thì thử lại với cả thông báo dán tay lẫn ảnh chụp màn hình.
- **Lề trên.** iPhone có tai thỏ; phần đầu trang dùng `--safe-top` để không lọt vào vùng thanh trạng thái.

---

## Công nghệ

HTML, CSS và JavaScript thuần, không framework, không bước build. Mở `index.html` ra sửa là chạy.

- [Tesseract.js](https://github.com/naptha/tesseract.js) — đọc chữ trong ảnh, tải từ CDN khi cần
- [Plus Jakarta Sans](https://fonts.google.com/specimen/Plus+Jakarta+Sans) — font (giấy phép SIL Open Font License), đã để sẵn trong `fonts/`

---

## Giấy phép

Dự án cá nhân, dùng tự do.
