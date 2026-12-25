# Backlog — Imagefold

Kho ý tưởng sau MVP; **chỉ các mục được người dùng giao rõ ràng mới được triển khai**. Plan đang thực hiện và trạng thái bốn công cụ nằm ở [master plan](master-plan.md); đa ngôn ngữ nằm ở [language plan](language-plan.md).

Giữ nguyên mã D2/D3/D4 để giao việc về sau. Các mã và nhóm chi tiết cũ là nhóm kỹ thuật; **bảng phân bổ thực thi mới dưới đây quyết định ưu tiên**, không suy thứ tự từ tiền tố mã. Checkbox trong tài liệu này là tiêu chí dự kiến, không phải cam kết sẽ làm. Chỉ bắt đầu từng mục khi người dùng chọn; mục ngoài `AGENTS.md` cần được duyệt mở rộng phạm vi trước. Hoàn thành một mục không tự khởi động mục tiếp theo.

**Độ tin cậy:** bảng đối thủ và cột nhu cầu là ghi chú nghiên cứu cũ; riêng danh sách công cụ iLoveIMG được đối chiếu lại ngày 14/11/2026 tại bảng dưới. Không dùng chúng như số liệu thị trường hoặc doanh thu. Phải kiểm chứng nhu cầu, khả năng trình duyệt và giấy phép trước khi chọn một mục.

## Ưu tiên tiếp theo và ý tưởng chủ dự án — 14/11/2026

Bốn tool MVP đã hoàn thành; D2-03 Xoay/lật và D2-16 Watermark đã triển khai, deploy ngày 15/11; UAT còn chờ. Meme D3-38 được giao sau đó và đã deploy EN/FR ngày 16/11; Resize % đã được giao tiếp và triển khai local ngày 16/11; các công cụ khác chưa bắt đầu. Chủ dự án yêu cầu ưu tiên các công cụ iLoveIMG có trong đợt kế tiếp. Thứ tự cũ (nén mục tiêu → resize % → xoay/lật → cắt tròn) được thay bằng:

| Ưu tiên chuẩn bị | Công cụ               | Mã chi tiết | Phạm vi lượt đầu                                             |
| ---------------- | --------------------- | ----------- | ------------------------------------------------------------ |
| 1                | Xoay và lật ảnh       | D2-03       | Xoay 90°/180°/270°, lật ngang/dọc; một ảnh.                  |
| 2                | Watermark             | D2-16       | Chữ hoặc logo, vị trí/kích thước/độ trong suốt.              |
| 3                | Meme Generator        | D3-38       | Đã deploy 16/11: caption theo vùng, 30 template và tìm kiếm. |
| 4                | Resize theo phần trăm | D2-02       | Đã deploy `5138eab`: mode trong Resizer EN/FR; chờ UAT.      |

Không tự làm cả đợt: mỗi công cụ phải được giao việc → triển khai → kiểm thử → cập nhật Home/All tools → chủ dự án test → chờ lệnh tiếp. Người dùng đã giao D2-03, D2-16 và D3-38; D2-02 đã được giao, triển khai và deploy ngày 16/11 (`5138eab`); chờ UAT. Một mode thêm vào tool cũ cập nhật tại tool đó; không tạo card mới chỉ để tăng số lượng.

**Nhóm sáng tạo được chủ dự án yêu cầu ghi nhớ** — muốn có trên Imagefold, chưa duyệt bắt đầu triển khai:

- [x] **Beautiful Screenshot — D3-23:** (deploy 19/11, release `ab44bbd`, tại `/screenshot-beautifier/`, xem master plan) làm đẹp ảnh chụp màn hình với nền, khoảng đệm, bo góc và bố cục xuất gọn; dùng lại mục đã có, không tạo backlog trùng.
- [x] **App Mockup Image — D3-47:** (bản đầu Notes kiểu macOS làm local 25/11/2026, `/notes-app-mockup/`; xem master plan) nhập nội dung để tạo ảnh mockup giao diện app, mẫu đầu theo hướng Notes trên macOS. Đây là công cụ tạo nội dung mới, khác với bọc một screenshot có sẵn.
- [ ] **Progress Card — D3-48:** tạo thẻ tiến độ với thanh %, giá trị hiện tại/mục tiêu và nhãn.
- [ ] **Progress / Before–After Image — D3-49:** tạo ảnh so sánh trước–sau hoặc nhiều mốc tiến trình. Chủ dự án đã xác nhận muốn **cả hai** loại progress; mục này xuất bố cục ảnh chia sẻ, khác D3-22 là công cụ xem/slider so sánh hai ảnh.

**Đổi ưu tiên 19/11/2026 (chủ dự án):** nhóm sáng tạo (đợt 3) được làm **tiếp theo**, trước phần còn lại của 2B (TIFF D3-05, tạo/xử lý GIF D3-33/D3-34), 2C và 2D. Thứ tự trong nhóm giữ nguyên: Beautiful Screenshot → App Mockup Notes → Progress Card → Progress/Before–After. Vẫn làm từng tool một khi chủ dự án giao. Mã mục giữ nguyên để tra cứu. Không có nghiên cứu volume/KD hoặc cam kết traffic cho các ý tưởng mới; giới hạn bản đầu sẽ được chốt trước khi thực thi.

## Phân bổ đợt thực thi — ưu tiên mới theo chủ dự án

Bảng này thay thứ tự triển khai cũ; các phần Đợt 2/3/4 bên dưới giữ vai trò **kho đặc tả theo mã kỹ thuật**. Mỗi mã được phân bổ đúng một nhóm ở đây. Mã gate D2-19/D4-00 là đầu việc quyết định, không tính như công cụ đã làm. Các checkbox chi tiết vẫn giữ nguyên.

| Đợt/chặng thực thi                                  | Mã thuộc đợt                                                                                                                                                                         | Mục tiêu và điều kiện                                                                                                                                                       |
| --------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 2A — Công cụ cơ bản có ở iLoveIMG                   | D2-03, D2-16, D3-38, D2-02                                                                                                                                                           | Xoay/lật → watermark → meme → resize %. Đây là chặng chuẩn bị đầu tiên.                                                                                                     |
| 2B — Định dạng / GIF / batch có ở iLoveIMG          | D3-01, D2-12, D2-13, D3-05, D3-33, D3-34, D2-19, D2-20                                                                                                                               | HEIC/SVG/GIF tĩnh/TIFF, tạo GIF và xử lý GIF; sau đó chốt batch/ZIP. Mỗi codec và nhiều file phải chốt giới hạn/bộ nhớ/giấy phép trước khi code; PSD/RAW vẫn chưa định làm. |
| 2C — Editor và HTML-to-image                        | D3-50, D3-09, D3-10, D3-11, D3-12, D3-13, D3-14, D3-15, D3-51                                                                                                                        | Editor cơ bản/sticker dùng lại các engine; HTML/URL → ảnh đánh giá khả thi, không tự phá quy tắc không upload. Các mục xử lý phụ trợ không bắt buộc có trang riêng.         |
| 2D — AI tương ứng iLoveIMG                          | D4-00, D4-01, D4-04, D4-05, D4-06                                                                                                                                                    | Xoá nền → làm mờ mặt/biển số → upscale, sau gate model/runtime trên thiết bị. Nếu chưa đạt benchmark thì dời riêng nhóm AI, không chặn phát hành các tool thường.           |
| 3 — Nhóm sáng tạo riêng của Imagefold               | D3-23, D3-47, D3-48, D3-49, D3-18, D3-22, D2-04                                                                                                                                      | Beautiful Screenshot → App Mockup Notes → Progress Card → Progress Image; ghép/so sánh/bo góc là logic hỗ trợ có thể dùng lại.                                              |
| 4A — Tiện ích ảnh bổ sung                           | D2-01, D2-05, D2-06, D2-07, D2-08, D2-09, D2-10, D2-11, D2-14, D2-15, D2-17, D2-18, D3-16, D3-17, D3-19, D3-20, D3-21, D3-24, D3-25, D3-26, D3-43, D3-44, D3-45, D3-46, D4-02, D4-03 | Nén mục tiêu, EXIF, mẫu kích thước, màu và các tiện ích khác; không còn tự đứng trước nhóm iLoveIMG.                                                                        |
| 4B — Codec / lập trình viên / định dạng chuyên biệt | D3-02, D3-03, D3-04, D3-06, D3-07, D3-08, D3-27, D3-28, D3-29, D3-30, D3-31, D3-32, D3-35, D3-36, D3-37, D3-39, D3-40, D3-41, D3-42                                                  | Các codec, PDF, icon/dev và tiện ích chuyên biệt; chỉ chọn khi có nhu cầu và phạm vi được duyệt.                                                                            |

**Giới hạn ưu tiên:** “có ở iLoveIMG” là lý do xếp trước, không phải cam kết hỗ trợ đủ mọi format, chất lượng, bulk, cloud hoặc AI ngay trong một bản. Các nhóm 2B/2C/2D phải qua quyết định kỹ thuật riêng; không tự thêm backend, cloud storage, editor nâng cao hoặc AI API. Nếu một mục bất khả thi thì ghi lý do và chuyển mục sẵn sàng tiếp theo, không thay bằng tính năng giả.

- [x] Rà toàn bộ mã hiện có: mỗi mã có một đợt/chặng thực thi, không bỏ sót hoặc xếp hai nhóm.
- [x] D2-03 đã được giao và triển khai local; chờ người dùng test. Watermark đã được giao tiếp theo, không thay cho xác nhận UAT.

## Tra cứu

- [Danh mục ý tưởng](#2-danh-mục-công-cụ)
- [Đợt 2: mở rộng pipeline MVP](#đợt-2--mở-rộng-trên-pipeline-đã-có)
- [Đợt 3: công cụ chuyên biệt](#đợt-3--công-cụ-chuyên-biệt-codec-và-nhiều-đầu-ra)
- [Đợt 4: AI trên thiết bị](#đợt-4--ai-chạy-hoàn-toàn-trên-thiết-bị)
- [Trang biến thể SEO](#4-trang-biến-thể-cho-seo)

## Đối chiếu iLoveIMG — 14/11/2026

Nguồn chính thức: [Home/danh sách công cụ](https://www.iloveimg.com/), [hướng dẫn](https://www.iloveimg.com/help/documentation), [chuyển sang JPG](https://www.iloveimg.com/convert-to-jpg), [Photo Editor](https://www.iloveimg.com/photo-editor), [HTML to Image](https://www.iloveimg.com/html-to-image). Kiểm tra danh mục và mô tả công khai, chưa benchmark kết quả hoặc thử toàn bộ tính năng trong workspace đối thủ. Không coi trang báo lỗi/đang tải trong HTML tĩnh là bằng chứng công cụ bị hỏng.

**Kết luận cập nhật sau phân bổ:** cả 13 nhóm công cụ trong danh mục chính iLoveIMG đều có địa chỉ trong MVP/backlog: 11 nhóm đã có từ trước, Photo Editor bổ sung D3-50 và HTML/URL → ảnh bổ sung D3-51. Hai mục mới đang chuẩn bị/đánh giá, không phải đã hoạt động. Chưa đạt tương đương đầy đủ về tính năng, định dạng, batch hoặc chất lượng.

| Công cụ iLoveIMG  | Mục tương ứng Imagefold            | Độ phủ thực tế / khoảng trống                                                                                                                         |
| ----------------- | ---------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------- |
| Compress IMAGE    | MVP Compressor; D3-03/04, D3-28/34 | Đã chạy JPG/PNG/WebP một ảnh. SVG/GIF và codec nâng cao là backlog, chưa ngang phạm vi đối thủ.                                                       |
| Resize IMAGE      | MVP Resizer; D2-02, D2-20, D3-34   | Pixel và phần trăm đã deploy; batch và GIF còn tương lai.                                                                                             |
| Crop IMAGE        | MVP Cropper; D2-04, D2-20, D3-34   | Cắt một ảnh đã chạy; cắt hàng loạt/ảnh động chưa có.                                                                                                  |
| Convert to JPG    | MVP Converter; D2-12/13, D3-01/05  | PNG/WebP → JPG đã chạy. SVG/GIF/HEIC/TIFF có đề xuất; PSD/RAW đang ghi không định làm.                                                                |
| Convert from JPG  | MVP Converter; D3-33               | JPG → PNG/WebP đã chạy. JPG → GIF/chuỗi ảnh thành GIF chưa triển khai.                                                                                |
| Rotate IMAGE      | D2-03                              | Đã deploy tool riêng và shortcut trong bốn tool MVP ngày 15/11; UAT còn chờ. Batch phụ thuộc quyết định riêng.                                        |
| Watermark IMAGE   | D2-16                              | Đã deploy chữ/logo một lớp ngày 15/11; UAT còn chờ.                                                                                                   |
| Meme generator    | D3-38                              | Đã deploy EN/FR ngày 16/11; chờ user UAT.                                                                                                             |
| Upscale Image     | D4-06                              | Đã ghi AI trên thiết bị; cần benchmark/duyệt phạm vi, chưa có.                                                                                        |
| Remove background | D4-01                              | Đã ghi AI trên thiết bị; D3-16 xoá theo màu là tác vụ khác, không được tính thay AI segmentation.                                                     |
| Blur face         | D4-04/05; D3-13/14                 | Đã ghi tự phát hiện mặt/biển số và công cụ che thủ công riêng. Chưa triển khai.                                                                       |
| Photo editor      | D3-09/10/11/12/13/15 và MVP        | Có ý tưởng chữ/viền/filter/chỉnh màu riêng lẻ; chưa có editor tích hợp, thêm sticker hoặc thao tác layer. Không tương đương chỉ vì có nhiều tool nhỏ. |
| HTML to IMAGE     | D3-51 — đánh giá khả thi           | Đã bổ sung D3-51/chặng 2C; chưa triển khai. URL/HTML → ảnh khác Beautiful Screenshot và mockup Notes, cần kiểm chứng khả thi theo kiến trúc.          |

**Các khoảng trống đã được ghi nhận, chưa trở thành lệnh triển khai:**

- [ ] HTML/URL → ảnh: đánh giá giải pháp xử lý và bảo mật, định dạng đầu ra, khả năng giữ nguyên nguyên tắc không upload; không tự thêm dịch vụ chụp web/backend. Đã phân bổ D3-51 vào chặng 2C để đánh giá; phải chốt phạm vi trước khi triển khai.
- [ ] Photo Editor/sticker: quyết định có làm editor cơ bản và bộ sticker có quyền dùng hay giữ từng tool riêng. Editor nâng cao vẫn ngoài phạm vi `AGENTS.md`; không tự dựng layer/cọ vẽ để chạy theo parity.
- [ ] Định dạng: PSD/RAW hiện chủ động không làm; HEIC/TIFF/SVG/GIF và codec nâng cao mới là backlog. Không quảng bá Converter hỗ trợ chúng ở hiện tại.
- [ ] Batch/ZIP: đã có D2-19/20, nhưng chưa duyệt mở rộng. Google Drive/Dropbox, tài khoản, cloud storage và public API không phải công cụ ảnh mới; các hạng mục này vẫn ngoài phạm vi Imagefold hiện tại.

Không cần sao chép toàn bộ iLoveIMG để chọn tool tiếp theo. Nhóm Beautiful Screenshot/App Mockup/Progress do chủ dự án yêu cầu giữ thành hướng sản phẩm riêng; không đánh dấu chúng là tương đương HTML-to-image hoặc Photo Editor của đối thủ.

## 1. Các web lớn đang có gì

| Web                                      | Thế mạnh                                 | Công cụ chính                                                                                                                                   |
| ---------------------------------------- | ---------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------- |
| iLoveIMG                                 | Bộ công cụ tổng hợp, xử lý nhiều file    | Nén, đổi kích thước, cắt, chuyển sang/từ JPG, xoay, watermark, meme, HTML sang ảnh, xoá nền, phóng to AI, làm mờ khuôn mặt, trình chỉnh sửa ảnh |
| TinyPNG                                  | Nén PNG / JPEG / WebP chất lượng cao     | Nén, chuyển định dạng, API cho lập trình viên                                                                                                   |
| Squoosh                                  | Nén trong trình duyệt, so sánh trước/sau | Nén với nhiều codec (MozJPEG, WebP, AVIF, OxiPNG), đổi kích thước, giảm số màu                                                                  |
| remove.bg                                | Một việc duy nhất, làm rất tốt           | Xoá nền bằng AI                                                                                                                                 |
| ezgif                                    | Mọi thứ về GIF và ảnh động               | Tạo GIF, video sang GIF, cắt, đổi kích thước, tối ưu, tách khung hình, WebP / APNG động                                                         |
| CloudConvert, Convertio                  | Chuyển đổi hàng trăm định dạng           | Chuyển đổi ảnh, tài liệu, video (xử lý trên server)                                                                                             |
| Canva, Adobe Express, Pixlr, Fotor       | Trình thiết kế và chỉnh sửa đầy đủ       | Mẫu thiết kế, chỉnh sửa ảnh, xoá nền, các công cụ AI                                                                                            |
| Photopea                                 | Trình chỉnh sửa kiểu Photoshop trên web  | Chỉnh sửa nâng cao, mở file PSD                                                                                                                 |
| BulkResizePhotos, PicResize, ResizePixel | Đổi kích thước nhanh, hàng loạt          | Đổi kích thước, nén, cắt, chuyển định dạng                                                                                                      |
| PineTools, RedKetchup                    | Rất nhiều tiện ích nhỏ                   | Lật, xoay, tách ảnh, ghép ảnh, lấy màu, tạo favicon, chỉnh màu                                                                                  |

**Nhận xét**

- Phần lớn các web tổng hợp upload ảnh lên server. Xử lý ngay trên thiết bị là điểm khác biệt thật của Imagefold, và Squoosh cho thấy cách làm này khả thi về kỹ thuật.
- Các web chuyên một việc (TinyPNG, remove.bg, ezgif) thắng nhờ làm một việc thật tốt, không phải nhờ có nhiều công cụ.
- Nhiều web cũ có giao diện rối và nhiều quảng cáo. Giao diện sạch là lợi thế dễ thấy ngay.
- Không nên cạnh tranh với Canva hay Photopea về trình chỉnh sửa đầy đủ.

## 2. Danh mục công cụ

**Cột Kỹ thuật**

- **Native:** chỉ dùng API của trình duyệt, làm được trên pipeline sẵn có.
- **Thư viện:** cần một thư viện JavaScript nhỏ.
- **WASM:** cần codec WebAssembly, bundle nặng hơn, phải tải lười.
- **AI trên máy:** chạy mô hình ngay trong trình duyệt; phải tải mô hình hàng chục MB và chậm trên máy yếu.
- **Server:** cần GPU hoặc backend, đi ngược nguyên tắc không upload.

**Cột Đợt trong danh mục cũ:** 1 = MVP, 2 = pipeline, 3 = chuyên biệt, 4 = AI, "Không" = chưa định làm. Đây là nhãn nhóm kỹ thuật theo mã cũ, không phải thứ tự thực thi mới. Ưu tiên và đợt triển khai xem bảng phân bổ ở đầu file; checklist chi tiết giữ tại mục 3.

### 2.1 Tối ưu và kích thước

| Công cụ                                   | Người dùng tìm gì                         | Nhu cầu    | Kỹ thuật    | Đợt |
| ----------------------------------------- | ----------------------------------------- | ---------- | ----------- | --- |
| Nén ảnh                                   | "compress image", "reduce image size"     | Rất cao    | Native      | 1   |
| Đổi kích thước theo pixel                 | "resize image"                            | Rất cao    | Native      | 1   |
| Nén về dung lượng mục tiêu                | "compress image to 100kb", "under 1mb"    | Rất cao    | Native      | 2   |
| Xử lý hàng loạt và tải ZIP                | "bulk resize", "compress multiple images" | Cao        | Thư viện    | 2   |
| Đổi kích thước theo phần trăm             | "reduce image by 50%"                     | Trung bình | Native      | 2   |
| Đổi kích thước theo cm / mm / inch và DPI | "resize image in cm", "change dpi to 300" | Cao        | Native      | 2   |
| Nén PNG có giảm màu                       | "compress png", "tinypng alternative"     | Cao        | WASM        | 3   |
| Nén AVIF, MozJPEG chất lượng cao          | "best image compression"                  | Trung bình | WASM        | 3   |
| Phóng to ảnh bằng AI                      | "upscale image", "enhance photo"          | Rất cao    | AI trên máy | 4   |

### 2.2 Chuyển đổi định dạng

| Công cụ                          | Người dùng tìm gì                          | Nhu cầu    | Kỹ thuật | Đợt   |
| -------------------------------- | ------------------------------------------ | ---------- | -------- | ----- |
| JPG / PNG / WebP qua lại         | "png to jpg", "webp to png", "jpg to webp" | Rất cao    | Native   | 1     |
| JFIF sang JPG                    | "jfif to jpg"                              | Cao        | Native   | 2     |
| SVG sang PNG / JPG               | "svg to png"                               | Cao        | Native   | 2     |
| BMP, GIF tĩnh sang JPG / PNG     | "bmp to jpg", "gif to png"                 | Trung bình | Native   | 2     |
| PNG / JPG sang ICO, tạo favicon  | "png to ico", "favicon generator"          | Cao        | Native   | 2     |
| Ảnh sang Base64 và ngược lại     | "image to base64"                          | Trung bình | Native   | 2     |
| HEIC sang JPG / PNG              | "heic to jpg"                              | Rất cao    | WASM     | 3     |
| AVIF sang JPG / PNG và ngược lại | "avif to jpg"                              | Cao        | WASM     | 3     |
| Ảnh sang PDF                     | "jpg to pdf", "image to pdf"               | Rất cao    | Thư viện | 3     |
| PDF sang ảnh                     | "pdf to jpg", "pdf to png"                 | Rất cao    | Thư viện | 3     |
| TIFF sang JPG / PNG              | "tiff to jpg"                              | Trung bình | Thư viện | 3     |
| PNG / JPG sang SVG (vector hoá)  | "png to svg", "image to vector"            | Cao        | Thư viện | 3     |
| File RAW máy ảnh, PSD            | "cr2 to jpg", "psd to png"                 | Thấp       | WASM     | Không |

### 2.3 Chỉnh sửa cơ bản

| Công cụ                                   | Người dùng tìm gì                             | Nhu cầu    | Kỹ thuật | Đợt   |
| ----------------------------------------- | --------------------------------------------- | ---------- | -------- | ----- |
| Cắt ảnh                                   | "crop image"                                  | Rất cao    | Native   | 1     |
| Xoay và lật                               | "rotate image", "flip image", "mirror"        | Cao        | Native   | 2     |
| Cắt hình tròn, bo góc                     | "circle crop", "round corners"                | Cao        | Native   | 2     |
| Thêm watermark (chữ hoặc logo)            | "add watermark to photo"                      | Cao        | Native   | 2     |
| Thêm chữ lên ảnh                          | "add text to image"                           | Cao        | Native   | 3     |
| Thêm viền, thêm nền                       | "add border to photo", "add white background" | Trung bình | Native   | 3     |
| Đen trắng, đảo màu, sepia                 | "black and white image", "invert colors"      | Trung bình | Native   | 3     |
| Sáng, tương phản, bão hoà                 | "brighten image"                              | Trung bình | Native   | 3     |
| Làm mờ, làm nhoè vùng chọn (pixelate)     | "blur image", "pixelate image", "censor"      | Cao        | Native   | 3     |
| Làm nét ảnh                               | "sharpen image"                               | Trung bình | Native   | 3     |
| Trình chỉnh sửa ảnh đầy đủ (layer, cọ vẽ) | "photo editor online"                         | Rất cao    | Native   | Không |

### 2.4 Riêng tư và thông tin ảnh

Nhóm này hợp nhất với định vị "ảnh không rời khỏi máy bạn", vì người quan tâm tới metadata thường cũng ngại upload.

| Công cụ                                   | Người dùng tìm gì                           | Nhu cầu    | Kỹ thuật    | Đợt |
| ----------------------------------------- | ------------------------------------------- | ---------- | ----------- | --- |
| Xoá metadata / EXIF                       | "remove exif", "remove location from photo" | Cao        | Native      | 2   |
| Xem EXIF và thông tin ảnh                 | "exif viewer", "image size checker"         | Trung bình | Thư viện    | 2   |
| Che thông tin nhạy cảm (tô đen, làm nhoè) | "blur part of image", "redact image"        | Cao        | Native      | 3   |
| Tự làm mờ khuôn mặt                       | "blur faces in photo"                       | Trung bình | AI trên máy | 4   |
| Tự làm mờ biển số xe                      | "blur license plate"                        | Thấp       | AI trên máy | 4   |

### 2.5 Ghép, tách và bố cục

| Công cụ                                       | Người dùng tìm gì                             | Nhu cầu    | Kỹ thuật | Đợt |
| --------------------------------------------- | --------------------------------------------- | ---------- | -------- | --- |
| Ghép ảnh ngang / dọc                          | "merge images", "combine photos side by side" | Cao        | Native   | 3   |
| Ghép ảnh chụp màn hình dài                    | "stitch screenshots"                          | Trung bình | Native   | 3   |
| Tách ảnh thành lưới                           | "split image", "instagram grid maker"         | Cao        | Native   | 3   |
| Collage theo bố cục                           | "photo collage maker"                         | Cao        | Native   | 3   |
| So sánh hai ảnh (thanh trượt, tìm khác biệt)  | "compare images", "image diff"                | Trung bình | Native   | 3   |
| Làm đẹp ảnh chụp màn hình (nền, bo góc, bóng) | "screenshot mockup", "beautify screenshot"    | Trung bình | Native   | 3   |

### 2.6 Kích thước cho mạng xã hội và giấy tờ

Các công cụ này dùng lại cắt và đổi kích thước với thông số đặt sẵn. Vẫn cần kiểm tra quy định từng nền tảng/giấy tờ, chất lượng in, DPI và độ chính xác đầu ra; không coi là đã làm chỉ vì pipeline MVP đã có.

| Công cụ                                   | Người dùng tìm gì                                                         | Nhu cầu    | Kỹ thuật | Đợt |
| ----------------------------------------- | ------------------------------------------------------------------------- | ---------- | -------- | --- |
| Kích thước bài đăng, story, ảnh bìa       | "resize image for instagram", "youtube thumbnail size", "linkedin banner" | Cao        | Native   | 2   |
| Ảnh đại diện                              | "profile picture maker", "whatsapp dp resize"                             | Cao        | Native   | 2   |
| Emoji và sticker (Discord, Slack, Twitch) | "discord emoji resizer"                                                   | Trung bình | Native   | 2   |
| Ảnh thẻ, ảnh hộ chiếu, ảnh visa           | "passport photo maker", "2x2 photo"                                       | Rất cao    | Native   | 3   |
| Ảnh và chữ ký cho hồ sơ trực tuyến        | "resize signature to 20kb", "photo for exam form"                         | Cao        | Native   | 3   |
| In nhiều ảnh thẻ trên một tờ              | "passport photo print sheet"                                              | Trung bình | Native   | 3   |

### 2.7 GIF và ảnh động

| Công cụ                         | Người dùng tìm gì             | Nhu cầu    | Kỹ thuật | Đợt   |
| ------------------------------- | ----------------------------- | ---------- | -------- | ----- |
| Tạo GIF từ nhiều ảnh            | "gif maker", "images to gif"  | Cao        | Thư viện | 3     |
| Nén, đổi kích thước, cắt GIF    | "compress gif", "resize gif"  | Cao        | Thư viện | 3     |
| Tách khung hình GIF             | "gif to frames", "gif to png" | Trung bình | Thư viện | 3     |
| GIF sang WebP động và ngược lại | "gif to webp"                 | Trung bình | WASM     | 3     |
| Video sang GIF                  | "video to gif", "mp4 to gif"  | Rất cao    | WASM     | Không |

### 2.8 Màu sắc và tiện ích cho designer, lập trình viên

| Công cụ                                     | Người dùng tìm gì                                        | Nhu cầu    | Kỹ thuật | Đợt |
| ------------------------------------------- | -------------------------------------------------------- | ---------- | -------- | --- |
| Lấy mã màu từ ảnh                           | "color picker from image"                                | Cao        | Native   | 2   |
| Trích bảng màu                              | "color palette from image"                               | Trung bình | Native   | 3   |
| Xoá nền theo màu (làm trong suốt nền trắng) | "make background transparent", "remove white background" | Cao        | Native   | 3   |
| Đổi một màu thành màu khác                  | "replace color in image"                                 | Trung bình | Native   | 3   |
| Tối ưu SVG                                  | "svg optimizer", "minify svg"                            | Trung bình | Thư viện | 3   |
| Tạo bộ icon cho app và PWA                  | "app icon generator"                                     | Trung bình | Native   | 3   |
| Tạo ảnh placeholder                         | "placeholder image generator"                            | Thấp       | Native   | 3   |
| Tạo bộ ảnh responsive (nhiều kích thước)    | "responsive image generator", "srcset"                   | Thấp       | Native   | 3   |
| Tạo sprite sheet                            | "css sprite generator"                                   | Thấp       | Native   | 3   |

### 2.9 Chữ, mã và nội dung vui

| Công cụ            | Người dùng tìm gì                          | Nhu cầu    | Kỹ thuật | Đợt |
| ------------------ | ------------------------------------------ | ---------- | -------- | --- |
| Ảnh sang chữ (OCR) | "image to text", "extract text from image" | Rất cao    | WASM     | 3   |
| Tạo meme           | "meme generator"                           | Cao        | Native   | 3   |
| Đọc mã QR từ ảnh   | "qr code scanner from image"               | Trung bình | Thư viện | 3   |
| Tạo mã QR          | "qr code generator"                        | Rất cao    | Thư viện | 3   |
| Ảnh sang pixel art | "pixel art converter"                      | Trung bình | Native   | 3   |
| Ảnh sang ASCII     | "image to ascii"                           | Thấp       | Native   | 3   |

Tạo mã QR có nhu cầu rất cao nhưng lệch khỏi định vị "công cụ ảnh" và cạnh tranh rất mạnh; chỉ nên làm nếu dữ liệu từ khoá cho thấy có cơ hội.

### 2.10 Công cụ AI

| Công cụ                         | Người dùng tìm gì                             | Nhu cầu | Kỹ thuật    | Đợt   |
| ------------------------------- | --------------------------------------------- | ------- | ----------- | ----- |
| Xoá nền                         | "remove background", "transparent background" | Rất cao | AI trên máy | 4     |
| Đổi nền, thêm màu nền           | "change background color", "white background" | Cao     | AI trên máy | 4     |
| Làm mờ nền (hiệu ứng chân dung) | "blur background"                             | Cao     | AI trên máy | 4     |
| Xoá vật thể, xoá watermark      | "remove object from photo"                    | Rất cao | Server      | Không |
| Tô màu, phục hồi ảnh cũ         | "colorize photo", "restore old photo"         | Cao     | Server      | Không |
| Tạo ảnh từ chữ, mở rộng ảnh     | "ai image generator", "ai expand image"       | Rất cao | Server      | Không |

Các công cụ cần server bị loại vì phải upload ảnh và tốn chi phí GPU. Nếu sau này muốn làm, đó là một quyết định sản phẩm riêng: phải nói rõ với người dùng là ảnh được gửi đi, và cần có nguồn thu để trả chi phí.

Riêng "xoá watermark" còn có rủi ro bị dùng để gỡ dấu bản quyền của người khác, nên không làm kể cả khi có hạ tầng.

### 2.11 Đóng dấu thời gian và vị trí (kiểu Timemark)

Tham khảo: Timemark và các ứng dụng "timestamp camera", vốn chèn ngày giờ, toạ độ, địa chỉ lên ảnh để làm ảnh báo cáo công việc, chấm công, nghiệm thu công trình, giao hàng.

| Công cụ                                               | Người dùng tìm gì                                      | Nhu cầu    | Kỹ thuật | Đợt   |
| ----------------------------------------------------- | ------------------------------------------------------ | ---------- | -------- | ----- |
| Đóng dấu ngày giờ lên ảnh                             | "add date to photo", "add timestamp to photo"          | Cao        | Thư viện | 2     |
| Dấu thời gian kèm toạ độ GPS và ghi chú               | "add time and location to photo", "gps stamp on photo" | Cao        | Thư viện | 3     |
| Mẫu dấu theo ngành (công trình, giao hàng, chấm công) | "timestamp camera template", "ảnh báo cáo công việc"   | Trung bình | Native   | 3     |
| Đóng dấu hàng loạt nhiều ảnh                          | "batch timestamp photos"                               | Trung bình | Thư viện | 3     |
| Chụp trực tiếp bằng camera trong trình duyệt          | "timestamp camera online"                              | Trung bình | Native   | 3     |
| Hiện địa chỉ và bản đồ thu nhỏ từ toạ độ              | "add address to photo", "photo with map location"      | Cao        | Server   | Không |

**Cách hoạt động**

- Ngày giờ và toạ độ đọc từ EXIF của ảnh, ngay trên máy người dùng. Nếu ảnh không có EXIF (ảnh đã qua mạng xã hội, ảnh chụp màn hình) thì người dùng tự nhập.
- Dấu được vẽ lên ảnh bằng canvas, dùng chung code với công cụ watermark và thêm chữ.
- Chụp trực tiếp dùng camera và định vị của trình duyệt (`getUserMedia`, Geolocation). Cả hai đều phải xin quyền, và chỉ xin khi người dùng bấm chụp.

**Giới hạn cần biết trước**

- **Địa chỉ và bản đồ cần dịch vụ bên ngoài.** Đổi toạ độ thành tên đường hoặc vẽ bản đồ thu nhỏ buộc phải gửi toạ độ tới một dịch vụ bản đồ. Ảnh vẫn ở trên máy, nhưng vị trí thì không, nên mục này xếp "Không" cho tới khi có quyết định riêng. Nếu làm, phải hỏi người dùng trước khi gửi và nói rõ gửi cái gì.
- **Đây là web, không phải app.** Timemark mạnh ở chỗ chụp nhanh ngoài hiện trường và hoạt động như một camera. Bản web hợp với việc đóng dấu lên ảnh đã chụp hơn là thay thế app camera.
- **Dấu không phải bằng chứng.** Người dùng có thể sửa ngày giờ và vị trí trước khi đóng dấu, nên ảnh không chứng minh được thời điểm hay địa điểm chụp. Không quảng bá công cụ là "xác thực" hay "chống giả mạo"; chỉ mô tả là thêm thông tin lên ảnh.

## 3. Lộ trình đề xuất sau MVP

Phụ thuộc D1-01 đến D1-04 tham chiếu các công cụ đã triển khai trong [master plan](master-plan.md). Các điều kiện phát hành sau đây là mẫu dùng khi một mục được chọn, không phải checklist đang chờ làm của MVP.

### Checklist phát hành chung cho mỗi công cụ

Đây là điều kiện bắt buộc cho checkbox “Hoàn thành công cụ” ở mọi đợt. Khi bắt đầu một công cụ, sao chép checklist này vào ghi chú triển khai của mục đó và ghi kết quả cụ thể; không tick checklist chung chỉ vì một công cụ đã pass.

- [ ] Người dùng đã chọn đúng công cụ; phạm vi, đầu vào/đầu ra, giới hạn file/pixel và các quyết định còn mở đã được chốt.
- [ ] Logic xử lý nằm riêng khỏi React; dùng API native trước, chỉ thêm dependency với lý do và giấy phép đã kiểm tra.
- [ ] Luồng chọn ảnh → cấu hình → xử lý → xem trước → tải về → reset chạy thật; có trạng thái rỗng, đang chạy, thành công và lỗi.
- [ ] Download trả đúng file kết quả. Chỉ cân nhắc Copy khi hữu ích với mục đích công cụ; không bắt buộc thêm.
- [ ] Chặn dữ liệu không hợp lệ; lỗi xử lý có thể phục hồi. Thay ảnh/reset trong lúc xử lý không làm kết quả cũ ghi đè ảnh mới.
- [ ] Kết quả có MIME/đuôi file đúng, mở được, đúng kích thước/alpha/hướng ảnh theo đặc tả; ghi rõ ảnh hưởng đến metadata và chất lượng.
- [ ] Không upload ảnh; giải phóng Object URL/bitmap/bộ nhớ sau thay ảnh, reset và rời workspace; codec nặng chỉ tải trên trang cần dùng.
- [ ] Kiểm tra ảnh điện thoại có EXIF, ảnh trong suốt, ảnh nhỏ, ảnh dung lượng/pixel lớn, file hỏng và trường hợp sát giới hạn.
- [ ] Kiểm tra Chrome, Safari, Firefox desktop; Safari iOS và Chrome Android bằng ảnh thật. Ghi thiết bị, phiên bản và kết quả; không suy ra mobile pass từ desktop.
- [ ] Bàn phím, focus, label, thông báo lỗi/trạng thái và bố cục từ 320 px hoạt động; thao tác cảm ứng không xung đột cuộn trang.
- [ ] Có hướng dẫn và giới hạn thực tế; chỉ bật `isAvailable: true` sau kiểm chứng chức năng, rồi xác minh badge, `noindex`, sitemap và link nội bộ.
- [ ] `pnpm format` và `pnpm validate` pass trên trạng thái mã nguồn cuối cùng.
- [ ] Cập nhật README/kế hoạch; ghi bằng chứng và hạn chế. Chỉ commit hoặc deploy khi được yêu cầu; nếu phát hành lên site thật, phải kiểm tra lại bản đã deploy trước khi ghi đã ra mắt.

### Đợt 2 — Mở rộng trên pipeline đã có

**Nhóm đặc tả kỹ thuật.** D2-03 và D2-16 đã deploy; các công cụ khác chưa triển khai. Thứ tự thực thi xem bảng phân bổ mới ở đầu file; không dùng vị trí các mục dưới đây để suy ưu tiên. Mã D2 giữ nguyên để không mất liên kết/lịch sử.

#### 2A — Nâng cấp nén và hình học

##### D2-01 — Nén theo dung lượng mục tiêu

Phụ thuộc Compressor. Giữ kích thước mặc định; không hứa mọi ảnh đều đạt mức KB bất kỳ.

Được giao 24/12/2026, làm local trong Compressor; xem [master plan](master-plan.md#nén-theo-kb-ghép-ảnh-làm-mờche-ảnh--local-25122026-chưa-deploy).

- [x] Chọn mục tiêu KB/MB và trần số lần thử; tìm chất lượng phù hợp cho JPEG/WebP, hiển thị cấu hình và dung lượng thật.
- [x] Báo “không thể đạt” khi chạm chất lượng tối thiểu; PNG theo chính sách đã chọn, không giả vờ quality slider có tác dụng. Chỉ giảm kích thước khi người dùng tự đánh dấu cho phép.
- [x] Hoàn thành công cụ khi file đạt trần byte hoặc báo thất bại rõ ràng; đã thử 5/50/100/200 KB, 1,5 MB và trường hợp bất khả thi trên Chrome. Còn chờ Firefox/WebKit và điện thoại thật.

##### D2-02 — Resize theo phần trăm

Đã được giao triển khai ngày 16/11/2026; bổ sung ngay trong Resizer EN/FR, không tạo route/card mới.

- [x] Nhập phần trăm dương tối đa hai số thập phân, chấm/phẩy; forecast kích thước thật. Mode Pixels mặc định và giữ draft/lock riêng; đổi mode bỏ kết quả đã lưu.
- [x] Mọi kích thước tính từ nguồn đang hiển thị sau EXIF/xoay/lật; làm tròn từng cạnh về số nguyên gần nhất, tối thiểu 1 px. Không tính từ kết quả trước, không nhân lũy tiến.
- [x] Chặn input không hợp lệ và output vượt 64 MP/16.383 px mỗi cạnh trước encode; cảnh báo phóng lớn. 100% encode thật cùng kích thước và hiện chú thích dung lượng có thể thay đổi.
- [x] QA: 171/171 ca chọn lọc và 15/15 regression xoay/focus đạt trên ba engine, không skip; gồm 50%/100%/200%, lẻ/chấm-phẩy, ảnh xoay/EXIF, PNG alpha, JPG/WebP, lỗi/recovery/race, bàn phím/responsive. `pnpm validate` đạt; xem testing.
- [x] Commit/deploy theo yêu cầu: `5138eab`, CI 625 đạt/5 skip/0 lỗi; live tám download phần trăm EN/FR đạt. Chặng 2A là 4/4 đã deploy; không tự làm 2B.
- [ ] User UAT/thiết bị thật.

##### D2-03 — Xoay và lật

Đã được giao triển khai thành công cụ riêng `/rotate-image/` ngày 14/11. Tool và menu Rotate/Flip input trong cả bốn tool MVP đã deploy qua CI ngày 15/11, release `7ea8032`; UAT còn chờ.

- [x] Preview trực tiếp, xoay 90°/180°/270°, lật ngang/dọc theo trục đang hiển thị; reset thay đổi và đổi ảnh/reset toàn bộ.
- [x] Decode áp EXIF trước thao tác; encode full-resolution, hoán đổi width/height đúng, không cắt mép, giữ PNG/WebP alpha và format khi encoder hỗ trợ.
- [x] Test pixel/orientation/tổ hợp/reset/error/race/ảnh lớn và browser automated; không upload, dọn Object URL/bitmap khi thay/reset/unmount.
- [ ] Chủ dự án test UX/chất lượng và thiết bị thật; xem testing cho bằng chứng hiện có. Đợi lệnh commit/deploy hoặc công cụ tiếp theo.

##### D2-04 — Cắt tròn và bo góc

Phụ thuộc Cropper và Converter.

- [ ] Thêm vùng cắt vuông với mặt nạ tròn, hoặc bán kính bo góc có giới hạn; preview đúng vùng giữ lại.
- [ ] Mặc định xuất PNG để giữ góc trong suốt; nếu xuất JPG, yêu cầu màu nền và phản ánh trong preview.
- [ ] Hoàn thành khi kích thước ngoài, đường biên và kênh alpha đúng trên file tải, hỗ trợ touch/bàn phím và pass checklist chung.

#### 2B — Thông tin ảnh và riêng tư

##### D2-05 — Xoá metadata / EXIF

**25/11/2026:** gộp với D2-06 thành tool `/remove-metadata/` (local, xem master plan). Bản thật xoá không encode lại, nên pixel giữ nguyên; chưa deploy, chưa thử ảnh thật từ thiết bị.

Phụ thuộc decode/encode. Bản đầu mô tả đúng là xuất lại ảnh qua pipeline, có thể đổi chất lượng/màu; không tuyên bố xoá dấu nhận dạng nằm trong pixel.

- [x] Chốt loại metadata sẽ loại bỏ và cách kiểm chứng; preview hướng ảnh đúng sau khi bỏ EXIF orientation.
- [x] Hiển thị ảnh hưởng tới chất lượng, profile màu và dung lượng; không quảng bá như thao tác giữ nguyên byte/pixel nếu không đúng.
- [x] Hoàn thành khi bộ đọc metadata độc lập xác minh không còn các trường đã cam kết, đặc biệt GPS; file vẫn mở/hướng đúng và pass checklist chung.

##### D2-06 — Xem EXIF và thông tin ảnh

Phụ thuộc bộ đọc metadata được đánh giá giấy phép/dung lượng; đọc file gốc, không file đã encode lại.

- [x] Hiển thị kích thước, dung lượng, định dạng và trường EXIF có thật; không có dữ liệu thì ghi rõ, không suy đoán ngày chụp.
- [x] Phân biệt DateTimeOriginal, múi giờ khi có, GPS và ngày sửa file; hiển thị văn bản an toàn, không render HTML từ metadata.
- [x] Hoàn thành khi ảnh có/không EXIF và metadata hỏng được xử lý đúng, không gửi GPS ra dịch vụ ngoài và pass checklist chung.

#### 2C — Kích thước theo mục đích

##### D2-07 — Kích thước mạng xã hội

Phụ thuộc Resizer và Cropper; cấu hình đặt sẵn thuộc sản phẩm, không phải tính năng lưu preset cá nhân.

- [ ] Chọn bộ mẫu nhỏ cho bài đăng/story/thumbnail/ảnh bìa; kiểm tra kích thước chính thức khi bắt đầu và ghi nguồn/ngày kiểm tra.
- [ ] Cho chọn cắt vừa khung hoặc thêm nền để giữ toàn ảnh; không kéo méo ảnh khi đổi tỉ lệ.
- [ ] Hoàn thành khi từng mẫu cho file đúng pixel và preview đúng bố cục, tên mẫu rõ trên mobile và pass checklist chung.

##### D2-08 — Ảnh đại diện

Phụ thuộc Cropper, Resizer và cắt tròn.

- [ ] Cắt vuông/tròn và chọn độ phân giải; preview phần có thể bị nền tảng che khi hiển thị avatar tròn.
- [ ] Giữ vùng chọn của người dùng, không tự nhận diện khuôn mặt; chọn nền khi định dạng không hỗ trợ alpha.
- [ ] Hoàn thành khi file đúng pixel, vòng tròn không bị kéo méo và pass checklist chung.

##### D2-09 — Emoji và sticker tĩnh

Phụ thuộc Resizer và nén mục tiêu; chưa hỗ trợ sticker động.

- [ ] Chọn nền tảng/mẫu, kiểm tra giới hạn pixel/byte/định dạng theo nguồn chính thức tại lúc làm.
- [ ] Giữ alpha, thêm lề khi cần, báo khi không thể đạt dung lượng; không cam kết nền tảng chắc chắn chấp nhận.
- [ ] Hoàn thành khi mẫu thử đúng cả pixel và byte, file trong suốt hiển thị đúng và pass checklist chung.

##### D2-10 — Kích thước cm / mm / inch và DPI

Phụ thuộc Resizer. Phân biệt số pixel được tính theo DPI với metadata DPI thật trong file.

- [ ] Nhập kích thước vật lý và DPI để tính pixel; hiển thị cả giá trị vật lý và pixel, quy định làm tròn và giới hạn.
- [ ] Chốt có ghi metadata DPI hay chỉ tính pixel. Nếu chưa ghi được, nói rõ và không dùng nhãn “đổi DPI” như đã ghi metadata.
- [ ] Hoàn thành khi phép quy đổi đúng với ảnh in mẫu và metadata được kiểm tra độc lập nếu cam kết ghi DPI; pass checklist chung.

#### 2D — Mở rộng đầu vào và đầu ra nhẹ

##### D2-11 — JFIF sang JPG

Phụ thuộc Converter; xác minh nội dung JPEG thay vì chỉ nhìn đuôi file.

- [ ] Nhận diện JFIF thực sự; chọn giữ byte JPEG khi chỉ cần đổi đuôi hoặc encode lại khi người dùng đổi chất lượng.
- [ ] Báo file không hợp lệ; không đổi đuôi một file bất kỳ thành JPG để giả chuyển đổi.
- [ ] Hoàn thành khi ảnh mẫu mở được, hướng đúng, đuôi/MIME đúng và pass checklist chung.

##### D2-12 — SVG sang PNG / JPG

**Trạng thái 18/11/2026:** chủ dự án đã chọn; triển khai local EN/FR tại `/svg-to-png/`, chờ commit/deploy và UAT. Chi tiết trong master plan.

Cần duyệt mở rộng SVG. Phụ thuộc Converter; chỉ raster hoá ảnh tĩnh, không cung cấp trình biên tập SVG.

- [ ] Chốt chính sách SVG an toàn: chặn script, nội dung nhúng và tham chiếu tài nguyên bên ngoài; không chèn SVG đầu vào trực tiếp vào DOM trang.
- [ ] Chọn kích thước raster và nền JPG, giới hạn kích thước đầu ra; báo trường hợp SVG không được hỗ trợ thay vì tải tài nguyên ngoài.
- [ ] Hoàn thành khi chữ/hình/alpha đúng trên tập SVG hỗ trợ, không có request ra ngoài từ SVG và pass checklist chung.

##### D2-13 — BMP và GIF tĩnh sang JPG / PNG

**Trạng thái 18/11/2026:** chủ dự án đã chọn; triển khai local EN/FR tại `/gif-to-jpg/`. GIF động: báo rõ số khung và chỉ chuyển khung đầu. Chờ commit/deploy và UAT.

Cần duyệt định dạng mới. Phụ thuộc Converter; GIF động không thuộc mục này.

- [ ] Xác minh hỗ trợ giải mã BMP/GIF tĩnh và giới hạn kích thước; nhận diện ảnh động để từ chối hoặc chỉ rõ chính sách một khung, không âm thầm mất chuyển động.
- [ ] Xuất JPG có màu nền hoặc PNG giữ alpha; báo biến thể BMP không hỗ trợ.
- [ ] Hoàn thành khi tập file mẫu mở đúng, ảnh động không bị xử lý sai cam kết và pass checklist chung.

##### D2-14 — Tạo favicon / ICO

Phụ thuộc Resizer, cắt vuông và bộ ghi ICO nếu native không đủ.

- [ ] Chọn vùng vuông, preview kích thước nhỏ; xuất PNG riêng lẻ trước, xác minh cấu trúc ICO thật nếu hỗ trợ ICO.
- [ ] Chốt bộ kích thước cần dùng, chỉ thêm tải gói ZIP sau khi D2-20 đã chạy và được duyệt.
- [ ] Hoàn thành khi ICO được bộ đọc độc lập/trình duyệt nhận đúng các kích thước, PNG không méo và pass checklist chung.

##### D2-15 — Ảnh sang Base64 và ngược lại

Phụ thuộc validation; xử lý dữ liệu cục bộ, bản đầu chỉ JPG/PNG/WebP.

- [ ] Mã hoá file thành data URL, sao chép và hiển thị độ dài; giải mã data URL về file với MIME hợp lệ.
- [ ] Giới hạn độ dài đầu vào, báo Base64 lỗi; không dùng chuỗi đầu vào làm HTML và không fetch URL bên ngoài.
- [ ] Hoàn thành khi vòng file → Base64 → file khớp byte, copy có phản hồi/lỗi rõ và pass checklist chung.

#### 2E — Dấu, chữ đơn giản và màu

##### D2-16 — Watermark chữ hoặc logo

Đã triển khai và deploy `/watermark-image/` qua CI ngày 15/11, release `7ea8032`; UAT còn chờ. Logo đầu vào chỉ JPG/PNG/WebP trong bản đầu.

- [x] Thêm một lớp chữ hoặc logo, chọn vị trí/kích thước/độ mờ; chỉnh bằng chuột, touch và bàn phím; reset được.
- [x] Xuất đúng vị trí ở ảnh gốc, xử lý logo alpha và thiếu glyph/font; chưa làm layer editor hoặc watermark hàng loạt.
- [x] File xuất khớp preview ở nhiều độ phân giải; 33/33 Watermark và hồi quy 340 đạt/5 skip. Đã deploy 15/11; UAT thiết bị thật còn chờ.

##### D2-17 — Đóng dấu ngày giờ

Phụ thuộc D2-06 và D2-16. Chỉ thêm thông tin hiển thị, không xác thực thời gian chụp.

- [ ] Đọc ngày chụp nếu có; cho nhập/sửa ngày giờ, chọn định dạng và vị trí. Không thay ngày chụp thiếu bằng ngày sửa file mà không nói rõ.
- [ ] Chốt cách hiển thị múi giờ khi EXIF thiếu thông tin, preview dấu rõ trên ảnh sáng/tối; không tự thêm GPS.
- [ ] Hoàn thành khi ảnh có/không EXIF đều có luồng rõ ràng, chữ đúng ở file xuất và pass checklist chung.

##### D2-18 — Lấy mã màu từ ảnh

Phụ thuộc decode và canvas; không cần mở rộng thành trình chỉnh sửa ảnh.

- [ ] Chọn điểm ảnh bằng chuột/touch/bàn phím; quy đổi toạ độ preview về ảnh gốc.
- [ ] Hiển thị HEX/RGB và alpha khi có, sao chép mã; nói rõ giá trị lấy từ ảnh đã giải mã, không hứa đo màu in chính xác.
- [ ] Hoàn thành khi ảnh mẫu có màu biết trước trả đúng giá trị/toạ độ và pass checklist chung.

#### 2F — Xử lý nhiều file, làm sau luồng một file

##### D2-19 — Chuẩn bị quyết định mở rộng batch

Đây là mốc quyết định, chưa phải một công cụ. Batch và ZIP vẫn bị giới hạn bởi `AGENTS.md` cho tới khi được duyệt.

- [x] Chọn công cụ đầu tiên được chạy batch, giới hạn số file/tổng byte/tổng pixel và chính sách lỗi từng file; không mặc định batch cả bốn công cụ. Chốt 19/11: Compressor, 20 ảnh / 200 MB, mỗi ảnh vẫn ≤ 25 MiB / 64 MP, lỗi một file không chặn file khác.
- [ ] Chốt Cropper dùng một vùng cắt chung theo tỉ lệ hay vùng riêng từng ảnh; không áp toạ độ tuyệt đối lên các ảnh khác kích thước.
- [x] Hoàn tất quyết định phạm vi được ghi lại; chưa tạo queue, dịch vụ hay UI batch trước thời điểm này. Cropper chưa chọn, chưa quyết định vùng cắt.

##### D2-20 — Batch và tải ZIP

Phụ thuộc D2-19 và công cụ một file tương ứng. Không gộp ảnh vào bộ nhớ không giới hạn.

- [x] (Compressor và Converter, deploy 19/11) Thêm danh sách file, áp cấu hình rõ ràng, tiến độ từng file, huỷ và tải từng kết quả; xử lý tuần tự hoặc giới hạn đồng thời theo benchmark.
- [x] (Compressor và Converter, deploy 19/11) Tạo ZIP thật với tên không trùng, danh sách lỗi và giới hạn bộ nhớ; giữ các kết quả đã thành công khi một file khác lỗi.
- [ ] Hoàn thành khi bộ file hỗn hợp, file trùng tên, lỗi giữa chừng, huỷ/reset hoạt động; ZIP giải nén đúng và pass checklist chung. Mỗi công cụ batch tiếp theo cần một lượt kiểm chứng riêng.

**Kết thúc đợt 2 theo phạm vi đã chọn:**

- [ ] Các mục được chọn đã đạt; các mục còn lại tiếp tục ở backlog, không tạo trang placeholder mới để lấp danh mục.
- [ ] Kiểm tra hồi quy bốn công cụ MVP, giới hạn bộ nhớ và dung lượng tải của trang; không đưa dependency của công cụ mới vào mọi trang.

### Đợt 3 — Công cụ chuyên biệt, codec và nhiều đầu ra

**Trạng thái:** chưa triển khai. Không phải mọi công cụ ở đợt này đều cần thư viện/WASM; một số chủ yếu phức tạp ở tương tác, định dạng hoặc bộ nhớ. Mỗi mục cần chọn riêng và duyệt phạm vi bị giới hạn trước khi bắt đầu.

#### 3A — Codec và định dạng chuyên biệt

##### D3-01 — HEIC sang JPG / PNG

**Trạng thái 16/11/2026:** chủ dự án đã chọn và duyệt phạm vi; đã deploy EN/FR tại `/heic-to-jpg/` (release `1a554bc`) với `libheif-js` trong Web Worker. Chờ UAT ảnh iPhone thật; xem master plan.

- [ ] Sau khi được duyệt HEIC, đánh giá decoder chạy cục bộ bằng ảnh iPhone thật, giấy phép, dung lượng tải và mức bộ nhớ; xác định chính sách ảnh nhiều khung/HDR.
- [ ] Tích hợp lazy-load, tiến độ và lỗi không hỗ trợ; giữ hướng ảnh, nền JPG đúng, không tự rơi về xử lý server.
- [ ] Hoàn thành khi ảnh HEIC mẫu được giải mã/xuất đúng trên thiết bị mục tiêu và pass checklist chung.

##### D3-02 — AVIF sang JPG / PNG và ngược lại

- [ ] Sau khi được duyệt AVIF, kiểm tra decode/encode native trên ma trận trình duyệt tại thời điểm làm; chỉ thêm codec khi có khoảng trống cụ thể.
- [ ] Cho chọn chất lượng/đầu ra, báo thời gian xử lý; chốt phạm vi ảnh tĩnh, alpha và chính sách HDR/màu.
- [ ] Hoàn thành khi mọi chiều đã công bố tạo đúng MIME và mở đúng, đường xử lý không hỗ trợ có lỗi rõ và pass checklist chung.

##### D3-03 — Nén PNG có giảm màu

- [ ] So sánh codec giảm màu trên ảnh chụp, ảnh UI, chữ nhỏ và alpha; chốt ngưỡng chất lượng, giấy phép và chi phí tải.
- [ ] Thêm chế độ mất dữ liệu được ghi rõ, preview trước/sau; giữ lựa chọn bản gốc khi không có kết quả nhỏ hơn phù hợp.
- [ ] Hoàn thành khi giảm được byte trên bộ mẫu đã chọn mà alpha/chi tiết đạt tiêu chí, không hứa luôn giảm và pass checklist chung.

##### D3-04 — JPEG nâng cao bằng codec chuyên dụng

Phụ thuộc Compressor; AVIF được theo dõi riêng ở D3-02, không tính thành hai công cụ hoàn thành.

- [ ] Benchmark codec JPEG chuyên dụng với native ở chất lượng thị giác tương đương, gồm dung lượng WASM và thời gian xử lý.
- [ ] Chỉ tích hợp chế độ nâng cao nếu có lợi ích được đo; lazy-load và báo lỗi tải codec, không thay đổi chất lượng mặc định âm thầm.
- [ ] Hoàn thành khi bộ ảnh mẫu và benchmark được lưu, kết quả nhỏ/chất lượng tốt theo tiêu chí đã chốt và pass checklist chung.

##### D3-05 — TIFF sang JPG / PNG

- [ ] Chọn decoder có giấy phép phù hợp; chốt biến thể TIFF, độ sâu màu và trang đơn/đa trang được hỗ trợ, giới hạn pixel giải nén.
- [ ] Cho chọn trang khi có hỗ trợ nhiều trang; nói rõ mất thông tin màu/độ sâu khi xuất sang định dạng đích, không âm thầm bỏ các trang còn lại.
- [ ] Hoàn thành khi bộ TIFF có/không hỗ trợ được xử lý đúng chính sách và pass checklist chung.

##### D3-06 — Vector hoá PNG / JPG sang SVG

- [ ] Sau khi được duyệt SVG, chọn thuật toán trace và phạm vi phù hợp cho logo/hình phẳng; không quảng bá như chuyển ảnh chụp thành vector hoàn hảo.
- [ ] Cung cấp mức chi tiết/màu có giới hạn, preview SVG đã sinh; đầu ra không script/tài nguyên bên ngoài.
- [ ] Hoàn thành khi SVG là đường vector thật, mở được trong bộ đọc độc lập và pass checklist chung.

#### 3B — PDF, chỉ khi duyệt mở rộng ngoài công cụ ảnh raster

##### D3-07 — Ảnh sang PDF

Phụ thuộc pipeline và thư viện ghi PDF; đầu vào nhiều ảnh cần duyệt phạm vi nhiều file nhưng không bắt buộc triển khai ZIP.

- [ ] Chọn một/nhiều ảnh, thứ tự trang, khổ giấy, lề, hướng và chế độ vừa trang; chốt giới hạn số trang.
- [ ] Tạo PDF cục bộ, giữ tỉ lệ và xử lý alpha/nền; cho tải PDF thật với thông tin số trang/kích thước.
- [ ] Hoàn thành khi PDF mở và in đúng trong ít nhất hai trình đọc độc lập, thứ tự trang đúng và pass checklist chung.

##### D3-08 — PDF sang ảnh

- [ ] Sau khi được duyệt PDF, chọn bộ render cục bộ; giới hạn trang/pixel và quy định file có mật khẩu/hỏng.
- [ ] Chọn trang, độ phân giải và JPG/PNG; chỉ tải tất cả dạng ZIP khi D2-20 hỗ trợ; chưa OCR trong mục này.
- [ ] Hoàn thành khi nội dung, hướng và kích thước trang render đúng trên tập PDF mẫu, có huỷ tác vụ và pass checklist chung.

#### 3C — Chỉnh sửa ảnh có phạm vi nhỏ

##### D3-09 — Thêm chữ lên ảnh

Phụ thuộc D2-16; tái sử dụng lớp chữ, chưa làm trình soạn thảo layer.

- [ ] Cho nhập chữ nhiều dòng, chọn cỡ, màu, căn lề và vị trí; kiểm tra bộ chữ/font cần dùng.
- [ ] Quy đổi kích thước và vị trí về ảnh gốc; không để font chưa tải làm preview và file xuất khác nhau.
- [ ] Hoàn thành khi dấu tiếng Việt, xuống dòng và vùng chữ khớp file tải, có chỉnh bằng bàn phím và pass checklist chung.

##### D3-10 — Thêm viền và nền

- [ ] Chọn độ dày viền/khoảng đệm và màu nền; phân biệt tăng canvas với cắt ảnh để vừa khung.
- [ ] Preview kích thước đầu ra, giữ ảnh không méo; kiểm tra alpha và giới hạn canvas sau thêm lề.
- [ ] Hoàn thành khi kích thước/viền/nền đúng pixel ở file tải và pass checklist chung.

##### D3-11 — Đen trắng, đảo màu và sepia

- [ ] Thêm các bộ lọc riêng và mức độ khi có ý nghĩa; preview và reset không làm mất ảnh gốc.
- [ ] Xử lý thống nhất trên preview/file xuất, giữ alpha và tránh áp bộ lọc lặp lên kết quả đã lọc khi kéo slider.
- [ ] Hoàn thành khi mẫu màu chuẩn cho hiệu ứng đúng, reset khôi phục ảnh gốc và pass checklist chung.

##### D3-12 — Sáng, tương phản và bão hoà

- [ ] Thêm ba điều khiển với mốc trung tính rõ, preview không phá huỷ ảnh gốc.
- [ ] Chốt thứ tự áp hiệu ứng, giới hạn giá trị; giữ preview và encode dùng cùng thông số.
- [ ] Hoàn thành khi giá trị trung tính không đổi hình, reset đúng và pass checklist chung.

##### D3-13 — Làm mờ / pixelate vùng chọn

Chưa nhận diện mặt tự động. Được giao 24/12/2026, làm local cùng D3-14 thành một tool `/blur-image/`; xem [master plan](master-plan.md#nén-theo-kb-ghép-ảnh-làm-mờche-ảnh--local-25122026-chưa-deploy).

- [x] Chọn hình chữ nhật và cường độ blur/pixelate; tối đa 20 vùng, hoặc cả ảnh.
- [x] Xuất hiệu ứng vào pixel thật, không chỉ lớp phủ CSS; nói rõ blur/pixelate không phải cam kết xoá bí mật an toàn.
- [x] Hoàn thành khi toạ độ vùng và hiệu ứng đúng ở ảnh gốc, ảnh tải không chứa lớp có thể bỏ ra để lộ bản gốc và pass checklist chung.

##### D3-14 — Che thông tin bằng vùng màu đặc

Là lựa chọn Cover trong `/blur-image/` (local 25/12/2026); giao diện khuyên dùng Cover cho mật khẩu, số thẻ và giấy tờ.

- [x] Chọn vùng phủ màu đặc không trong suốt.
- [ ] Hỗ trợ zoom để kiểm tra mép vùng che (chưa có ở bản đầu).
- [x] Làm phẳng vào ảnh xuất, không nhúng bản gốc/thumbnail/metadata nhạy cảm; nêu rõ người dùng phải kiểm tra đã che đủ vùng.
- [x] Hoàn thành khi file xuất chỉ còn pixel đã che và không giữ ảnh gốc đính kèm, kiểm tra metadata và pass checklist chung.

##### D3-15 — Làm nét ảnh

- [ ] Chọn thuật toán/cường độ đơn giản; preview vùng chi tiết để thấy halo và nhiễu.
- [ ] Giữ alpha, giới hạn cường độ, không mô tả như khôi phục chi tiết đã mất hoặc phóng to AI.
- [ ] Hoàn thành khi bộ mẫu chữ/ảnh chụp đạt tiêu chí thị giác đã chốt và pass checklist chung.

##### D3-16 — Xoá nền theo màu

- [ ] Chọn màu cần xoá và dung sai; preview nền alpha, hỗ trợ reset.
- [ ] Chốt cách xử lý vùng màu tương tự trong chủ thể và viền răng cưa; ghi rõ không phải tách chủ thể bằng AI.
- [ ] Hoàn thành khi ảnh nền màu đơn giản cho alpha đúng, file PNG/WebP giữ trong suốt và pass checklist chung.

##### D3-17 — Đổi một màu thành màu khác

- [ ] Chọn màu nguồn/đích và dung sai, hiển thị preview ảnh hưởng.
- [ ] Giữ alpha, giải thích ảnh hưởng tới mọi pixel khớp màu; chưa tự suy luận vùng đối tượng.
- [ ] Hoàn thành khi ảnh màu chuẩn đổi đúng trong/ngoài ngưỡng, reset đúng và pass checklist chung.

#### 3D — Ghép, tách và bố cục

Các mục nhận nhiều ảnh cần duyệt đầu vào nhiều file; không mặc định tái sử dụng một queue batch phức tạp nếu thao tác chỉ cần hai ảnh.

##### D3-18 — Ghép ảnh ngang / dọc

Được giao 24/12/2026, làm local tại `/merge-images/`; xem [master plan](master-plan.md#nén-theo-kb-ghép-ảnh-làm-mờche-ảnh--local-25122026-chưa-deploy).

- [x] Chọn nhiều ảnh, sắp xếp, hướng ghép, khoảng cách và màu nền; chọn giữ kích thước hay đồng nhất một cạnh.
- [x] Tính kích thước tổng trước encode, vượt giới hạn pixel thì thu nhỏ và báo rõ; không tự kéo méo ảnh.
- [x] Hoàn thành khi thứ tự, khoảng cách và kích thước tổng đúng ở file xuất và pass checklist chung.

##### D3-19 — Ghép screenshot dài

Phụ thuộc D3-18; bản đầu cho căn chỉnh phần chồng lặp thủ công, chưa hứa tự nối chính xác mọi ảnh.

- [ ] Nhập/sắp xếp screenshot, chỉnh phần cắt/chồng giữa từng cặp, preview mối nối.
- [ ] Chặn chiều dài quá lớn; giữ độ rộng thống nhất, báo ảnh không phù hợp thay vì tự nối sai.
- [ ] Hoàn thành khi tập screenshot mẫu không mất/lặp nội dung ở mối nối và pass checklist chung.

##### D3-20 — Tách ảnh thành lưới

- [ ] Chọn số hàng/cột, cách xử lý phần dư và thứ tự đánh số ô; hiển thị đường chia trên preview.
- [ ] Xuất từng ô đúng toạ độ; tải ZIP sau khi D2-20 chạy, giới hạn số ô/tổng byte.
- [ ] Hoàn thành khi ghép các ô theo thứ tự tái tạo vùng ảnh đã cam kết mà không hở/lặp pixel và pass checklist chung.

##### D3-21 — Collage theo bố cục

Phụ thuộc D3-18 và Cropper; chỉ một bộ bố cục nhỏ, không layout editor tự do.

- [ ] Chọn bố cục, gán/sắp ảnh, chỉnh vùng cắt từng ô; chọn khoảng cách và nền.
- [ ] Preview toàn bộ, tính kích thước và giới hạn bộ nhớ trước xuất.
- [ ] Hoàn thành khi từng ô đúng ảnh/crop/thứ tự, xuất khớp preview và pass checklist chung.

##### D3-22 — So sánh hai ảnh

- [ ] Nhập hai ảnh, slider trước/sau có hỗ trợ bàn phím; báo kích thước khác nhau và cách căn chỉnh.
- [ ] Chỉ thêm chế độ pixel diff khi đã chốt cùng kích thước/hệ quy chiếu và ngưỡng sai khác; không đánh đồng ảnh khác màu do decode với chỉnh sửa nội dung.
- [ ] Hoàn thành khi slider không đổi ảnh gốc, phần diff khớp mẫu biết trước nếu có và pass các mục checklist chung phù hợp với công cụ xem không có encode.

##### D3-23 — Beautiful Screenshot / Làm đẹp screenshot

Chủ dự án nhắc lại yêu cầu muốn có ngày 14/11. Dùng lại xử lý ảnh, bo góc và nền đã được kiểm chứng; D3-10/D2-04 là nguồn logic có thể tái sử dụng, không bắt buộc phải phát hành hai tool đó trước. Bản đầu giới hạn nền phẳng, lề và bo góc theo design rules hiện tại.

- [ ] Chọn nền, padding, bo góc và kích thước đầu ra; chưa thêm template thiết bị hay thư viện hình trang trí.
- [ ] Giữ screenshot sắc nét, preview đúng alpha và tính cả phần lề vào trần pixel.
- [ ] Hoàn thành khi kích thước/viền/nền khớp file xuất và pass checklist chung.

#### 3E — Hồ sơ và in ấn

##### D3-24 — Ảnh thẻ / hộ chiếu / visa

Phụ thuộc Cropper và D2-10; không AI thay khuôn mặt hoặc tự cam kết đạt hồ sơ.

- [ ] Chọn ít mẫu giấy tờ, kiểm tra quy định chính thức về kích thước/nền/tỉ lệ đầu tại lúc làm, lưu nguồn và ngày.
- [ ] Cung cấp khung căn thủ công, kích thước pixel/vật lý và DPI rõ; không quảng bá được cơ quan chắc chắn chấp nhận.
- [ ] Hoàn thành khi file/in mẫu đúng kích thước theo mẫu đã chọn và pass checklist chung.

##### D3-25 — Ảnh và chữ ký cho hồ sơ online

Phụ thuộc Cropper, Resizer và D2-01.

- [ ] Nhập trần byte, kích thước và định dạng theo yêu cầu hồ sơ; phân biệt ảnh chân dung với chữ ký.
- [ ] Preview độ rõ, báo khi ràng buộc đồng thời không thể đạt; không hạ chất lượng đến không đọc được mà không cảnh báo.
- [ ] Hoàn thành khi file đạt mọi ràng buộc đã công bố hoặc báo không đạt chính xác và pass checklist chung.

##### D3-26 — In nhiều ảnh thẻ trên một tờ

Phụ thuộc D3-24, D2-10; xuất PDF nếu D3-07 đã được duyệt và hoạt động, nếu không chỉ ảnh raster với hướng dẫn in.

- [ ] Chọn khổ giấy, kích thước ảnh, lề và số bản; tính lưới không chồng lấn.
- [ ] Preview kích thước vật lý, thêm hướng dẫn in 100% và không “fit to page”.
- [ ] Hoàn thành khi bản in đo thực tế đúng kích thước trong sai số đã chốt và pass checklist chung.

#### 3F — Tiện ích màu và lập trình viên

##### D3-27 — Trích bảng màu

Phụ thuộc D2-18.

- [ ] Chọn số màu, cách bỏ qua pixel trong suốt và thuật toán lấy mẫu ổn định.
- [ ] Hiển thị swatch, HEX/RGB và sao chép; không hứa màu chủ đạo là chính xác theo thiết kế chủ quan.
- [ ] Hoàn thành khi ảnh màu chuẩn cho bảng màu lặp lại ổn định, không lấy nền alpha thành màu đen và pass checklist chung phù hợp.

##### D3-28 — Tối ưu SVG

Cần duyệt SVG; tách khỏi raster hoá và giữ nguyên ý nghĩa tài liệu.

- [ ] Đánh giá bộ tối ưu, danh sách tối ưu an toàn và cách chặn tài nguyên ngoài/script trong preview.
- [ ] Hiển thị trước/sau và dung lượng; không loại `viewBox`, ID hay thuộc tính làm hỏng trường hợp đã cam kết hỗ trợ.
- [ ] Hoàn thành khi bộ SVG mẫu render tương đương, file đúng XML/SVG và pass checklist chung.

##### D3-29 — Bộ icon cho app / PWA

Phụ thuộc D2-14, Resizer và D2-20 nếu xuất gói.

- [ ] Chọn bộ kích thước theo nền tảng, kiểm tra yêu cầu maskable/safe area khi bắt đầu; không giả hỗ trợ mọi store.
- [ ] Preview vùng an toàn, xuất tên file và danh sách cấu hình tương ứng với đúng tập icon đã tạo.
- [ ] Hoàn thành khi từng file đúng pixel/tên và gói ZIP hợp lệ, pass checklist chung.

##### D3-30 — Tạo ảnh placeholder

Không cần ảnh đầu vào; công cụ này tạo file ảnh thật, không phải trang placeholder của site.

- [ ] Nhập width/height, nền, màu chữ và chữ tuỳ chọn; giới hạn pixel, kiểm tra font và tương phản đọc được.
- [ ] Preview và encode JPG/PNG/WebP hỗ trợ, không cung cấp endpoint server tạo ảnh theo URL.
- [ ] Hoàn thành khi file đúng pixel/nội dung và pass checklist chung áp dụng cho luồng tạo ảnh.

##### D3-31 — Bộ ảnh responsive

Phụ thuộc Resizer và batch/ZIP đã được duyệt.

- [ ] Nhập danh sách chiều rộng, mặc định không upscale; đặt tên file có kích thước, hiển thị đầu ra dự kiến.
- [ ] Xuất nhiều file và đoạn `srcset` khớp tên/width thực tế; giới hạn tổng số biến thể.
- [ ] Hoàn thành khi `srcset` không trỏ file thiếu, mọi ảnh giữ tỉ lệ và pass checklist chung.

##### D3-32 — Sprite sheet

Phụ thuộc ghép nhiều ảnh và đầu ra gói nếu cần.

- [ ] Chọn lưới, padding và thứ tự; chốt xử lý ảnh khác kích thước, không tự cắt mất nội dung.
- [ ] Tạo sheet và metadata toạ độ/CSS khớp từng sprite; giới hạn số ảnh/diện tích.
- [ ] Hoàn thành khi cắt ngược theo metadata thu được đúng từng sprite và pass checklist chung.

#### 3G — GIF và ảnh động

Cần duyệt ảnh động riêng; không xử lý animation như một ảnh tĩnh mà không thông báo.

##### D3-33 — Tạo GIF từ nhiều ảnh

- [ ] Chọn bộ encode cục bộ, giới hạn khung/pixel/thời lượng; sắp xếp ảnh và đặt thời gian mỗi khung/lặp.
- [ ] Chốt palette, alpha và cách căn khung khác kích thước; preview chuyển động và có huỷ encode.
- [ ] Hoàn thành khi GIF tải có đúng thứ tự, thời gian và vòng lặp theo phạm vi đã cam kết, pass checklist chung.

##### D3-34 — Nén / resize / crop GIF

Phụ thuộc pipeline animation D3-33 và decoder phù hợp.

- [ ] Chọn thao tác, giải mã đầy đủ disposal và khung phụ thuộc, giữ timeline; không chỉ xử lý frame đầu.
- [ ] Áp cùng quy tắc resize/crop lên mọi khung, preview chuyển động, nén theo tiêu chí chất lượng đã chốt.
- [ ] Hoàn thành khi GIF mẫu không có bóng khung cũ, timing/loop đúng và pass checklist chung.

##### D3-35 — Tách khung hình GIF

- [ ] Decode thành các khung đã compositing đầy đủ, hiển thị thứ tự và thời gian.
- [ ] Tải PNG từng khung hoặc ZIP sau D2-20; giới hạn số khung và dung lượng giải nén.
- [ ] Hoàn thành khi khung PNG khớp chuyển động gốc ở từng thời điểm, không thiếu nền/disposal và pass checklist chung.

##### D3-36 — GIF ↔ WebP động

Phụ thuộc decode/encode animation; cần duyệt WebP động, không dùng encode WebP tĩnh thay thế.

- [ ] Kiểm tra codec hai chiều, chất lượng, transparency và khả năng phát trên trình duyệt mục tiêu.
- [ ] Preview và chuyển đổi toàn bộ timeline/loop; cảnh báo giới hạn palette/alpha của định dạng đích.
- [ ] Hoàn thành khi output thực sự có animation, timing đạt tiêu chí và pass checklist chung.

#### 3H — OCR, meme và tiện ích nội dung

##### D3-37 — OCR ảnh sang chữ

- [ ] Chọn engine cục bộ, giấy phép và ít ngôn ngữ nhận dạng ban đầu; ngôn ngữ OCR tách khỏi locale giao diện.
- [ ] Lazy-load dữ liệu nhận dạng theo lựa chọn, preview chữ có thể sửa/sao chép/tải TXT; tiến độ, huỷ và lỗi rõ.
- [ ] Hoàn thành khi bộ ảnh rõ/mờ/xoay và nhiều bộ chữ có kết quả được đánh giá, không hứa chính xác tuyệt đối và pass checklist chung phù hợp.

##### D3-38 — Tạo meme

Đã được chủ dự án giao ngày 15/11/2026, deploy ngày 16/11/2026; không cần xây D3-09/editor trước. Caption theo vùng cố định của từng template dùng Canvas riêng, không mở rộng sang multilayer editor.

- [x] 1–5 vùng chữ đúng từng template; ảnh người dùng có chữ trên/dưới hoặc dải trắng; hai font, cỡ/màu/viền/in hoa, tự xuống dòng và thu chữ riêng cho từng vùng template. Mỗi ô tối đa 240 ký tự.
- [x] Ảnh người dùng hoặc 30 template: 26 meme chủ dự án yêu cầu và bốn artwork public domain, lưu trong `public/meme-templates/`; thumbnail nhẹ, tải ảnh đầy đủ chỉ khi chọn. Chuyển template giữ caption, không liên hệ nguồn ngoài.
- [x] EN/FR đầy đủ, Home/All tools Available, icon riêng, sitemap local; xuất JPG/PNG/WebP đúng encoder ở độ phân giải gốc, PNG alpha giữ nguyên ngoài vùng chữ/dải trắng.
- [x] QA tự động: `pnpm validate` và 129/129 regression chọn lọc trên Chromium/Firefox/WebKit, gồm 42 ca Meme; xem testing.
- [ ] User UAT.
- [x] Đã commit/deploy `1ae7ca1` ngày 16/11: CI 580 đạt/5 skip/0 lỗi, live 24 trang/60 asset/8 download thật đạt; xem testing.

**Nghiên cứu 15/11/2026:** tham khảo [iLoveIMG Meme Generator](https://www.iloveimg.com/meme-generator) về ảnh riêng/template và chữ trong/ngoài ảnh; giữ UX Imagefold gọn, một ảnh và các caption theo vùng. Đã xem [KYM tuần 13/11](https://trending.knowyourmeme.com/editorials/meme-review/the-weekly-meme-roundup-jensen-huang-embassy-of-finland-bicep-heart-and-more) và [bình chọn tháng 10/2026](https://knowyourmeme.com/editorials/poll/see-the-winner-of-october-2026s-meme-of-the-month): nhiều trend là video/reaction, không biến chúng thành kho ảnh tĩnh hoặc tuyên bố template hiện tại đang trending. Người dùng có thể tự nhập ảnh meme mới.

**Bổ sung theo danh sách chủ dự án 15/11:** đủ 26 mẫu, lấy tên/URL từ [Imgflip get_memes](https://api.imgflip.com/get_memes), pin JPG gốc vào repo và tạo thumbnail 250 px. Danh sách/tên/link nguồn từng mẫu ở `src/config/meme-templates.ts`; không cần API key hoặc runtime API. Giữ tên meme chuẩn cả EN/FR để tìm; ô search, đếm kết quả và empty state được dịch. Thumbnail hiển thị contain để không cắt panel, gallery cuộn tối đa 384 px. Đã bổ sung tọa độ/nhãn từng panel theo yêu cầu sau đó: 1–5 vùng/mẫu, bảng/bong bóng thoại có màu và góc riêng, focus đánh dấu vùng; ảnh riêng giữ hai caption. Không có trình sửa layer.

**Vùng chữ đã đối chiếu trực tiếp với ảnh gốc (26/26):** tọa độ, góc và style nằm cùng metadata trong `src/config/meme-templates.ts`. Mỗi dòng là cấu hình thật, không suy từ `box_count` của API.

| Mẫu                        | Số ô      | Vị trí / cách dùng                                   | Xong local |
| -------------------------- | --------- | ---------------------------------------------------- | ---------- |
| Drake Hotline Bling        | 2         | Hai khoảng trắng bên phải: từ chối / đồng ý          | [x]        |
| Two Buttons                | 3         | Nhãn hai nút nghiêng và người đang chọn ở panel dưới | [x]        |
| Distracted Boyfriend       | 3         | Cô gái áo đỏ, chàng trai, bạn gái                    | [x]        |
| Bernie asking for support  | 1         | Câu nối dưới dòng in sẵn                             | [x]        |
| UNO Draw 25                | 2         | Điều kiện trên lá bài, người cầm bài                 | [x]        |
| Left Exit 12 Off Ramp      | 3         | Hai lựa chọn trên biển và nhãn xe                    | [x]        |
| Gru’s Plan                 | 4         | Bốn bảng, theo thứ tự đọc                            | [x]        |
| Epic Handshake             | 3         | Hai cánh tay và điểm chung ở giữa                    | [x]        |
| Disaster Girl              | 2         | Caption đầu/cuối kiểu cổ điển                        | [x]        |
| Running Away Balloon       | 5         | Người/bóng panel đầu; vật cản/người/bóng panel sau   | [x]        |
| Sad Pablo Escobar          | 3         | Một caption trong mỗi cảnh chờ                       | [x]        |
| X, X Everywhere            | 2         | Chủ đề đầu ảnh, câu kết cuối ảnh                     | [x]        |
| Marked Safe From           | 1         | Khoảng trắng giữa dòng tiêu đề và Today              | [x]        |
| Change My Mind             | 1         | Phần trắng nghiêng trên bảng, giữ câu in sẵn         | [x]        |
| Y’all Got Any More Of That | 2         | Setup đầu, nội dung cần xin cuối ảnh                 | [x]        |
| Woman Yelling at Cat       | 2         | Hai nửa dải trắng phía trên                          | [x]        |
| Batman Slapping Robin      | 2         | Hai bong bóng thoại                                  | [x]        |
| Mocking SpongeBob          | 2         | Caption đầu/cuối; không ép in hoa để giữ mixed case  | [x]        |
| Ancient Aliens             | 2         | Setup đầu, punchline cuối ảnh                        | [x]        |
| One Does Not Simply        | 2         | Setup đầu, hành động cuối ảnh                        | [x]        |
| Is This a Pigeon           | 3         | Người quan sát, con bướm, câu hỏi ở dưới             | [x]        |
| Oprah You Get A            | 2         | Setup đầu, kết luận cuối ảnh                         | [x]        |
| Bike Fall                  | 3         | Chuẩn bị, tự gây lỗi, đổ lỗi trong ba panel          | [x]        |
| They’re the Same Picture   | 2         | Hai tờ giấy nghiêng, giữ lời thoại in sẵn            | [x]        |
| Expanding Brain            | 4         | Bốn ô trắng bên trái theo mức                        | [x]        |
| Trophy If I Had One        | 2         | Một câu ở đáy mỗi panel                              | [x]        |
| Bốn artwork Commons        | 2 mỗi mẫu | Giữ caption đầu/cuối và dải trắng tùy chọn           | [x]        |

**Bốn artwork gốc:** metadata Commons xác nhận public domain; link/tác giả cũng hiển thị tại Tips & limits. Ảnh JPG 960 px + thumbnail 250 px được tải từ bản Commons, không dùng hotlink/runtime API.

| Template         | Tác giả        | Nguồn                                                                                                                             |
| ---------------- | -------------- | --------------------------------------------------------------------------------------------------------------------------------- |
| The knowing look | Joseph Ducreux | [Self-portrait as a mocker](https://commons.wikimedia.org/wiki/File:Joseph_Ducreux_-_Self-portrait_of_the_artist_as_a_mocker.jpg) |
| The Scream       | Edvard Munch   | [The Scream](https://commons.wikimedia.org/wiki/File:Edvard_Munch_-_The_Scream_-_Google_Art_Project.jpg)                          |
| Space break      | NASA           | [Bruce McCandless II EVA 1984](https://commons.wikimedia.org/wiki/File:Bruce_McCandless_II_during_EVA_in_1984.jpg)                |
| American Gothic  | Grant Wood     | [American Gothic](https://commons.wikimedia.org/wiki/File:Grant_Wood_-_American_Gothic.jpeg)                                      |

Anton được self-host qua Fontsource (SIL OFL), chỉ import ở Meme workspace để font Classic nhất quán giữa máy không có Impact. Clean dùng Geist có sẵn; emoji/glyph khác vẫn phụ thuộc thiết bị. Không thêm thư viện ảnh, backend hay dịch vụ template.

##### D3-39 — Đọc QR từ ảnh

- [ ] Chọn decoder chạy cục bộ; nhập ảnh và hiển thị nội dung dạng văn bản an toàn.
- [ ] Không tự mở URL, thực hiện thanh toán hay gọi mạng theo nội dung QR; cho sao chép và thao tác mở link do người dùng chọn.
- [ ] Hoàn thành khi mẫu QR xoay/nhỏ/không đọc được cho kết quả hoặc lỗi đúng, pass checklist chung phù hợp.

##### D3-40 — Tạo QR

Chỉ chọn nếu dữ liệu cho thấy phù hợp định vị toolkit; QR tĩnh, không tracking hay redirect server.

- [ ] Chọn loại dữ liệu tối thiểu là văn bản/URL, mức sửa lỗi và kích thước; kiểm tra sức chứa và quiet zone.
- [ ] Preview và tải PNG; không thêm logo che mã trong bản đầu.
- [ ] Hoàn thành khi mã tải quét lại đúng payload bằng decoder độc lập và pass checklist chung áp dụng.

##### D3-41 — Ảnh sang pixel art

- [ ] Chọn độ phân giải lưới/số màu, giữ tỉ lệ; không làm upscale AI.
- [ ] Preview phóng lớn theo nearest-neighbor, xuất kích thước và alpha theo lựa chọn.
- [ ] Hoàn thành khi ô pixel đều, không nội suy mờ ngoài ý muốn và pass checklist chung.

##### D3-42 — Ảnh sang ASCII

- [ ] Chọn chiều rộng ký tự và bộ ký tự, xử lý tỉ lệ ô chữ để không làm hình méo.
- [ ] Hiển thị văn bản thuần bằng font monospace, sao chép/tải TXT; không thực thi nội dung văn bản.
- [ ] Hoàn thành khi output đúng số cột, mở TXT giữ bố cục theo hướng dẫn và pass checklist chung phù hợp.

#### 3I — Dấu thời gian và vị trí mở rộng

##### D3-43 — Dấu GPS và ghi chú

Phụ thuộc D2-06 và D2-17; không reverse geocoding hoặc bản đồ.

- [ ] Đọc GPS có sẵn hoặc nhập thủ công, cho chọn độ chính xác và ghi chú; xác nhận nội dung sẽ được ghi trực tiếp lên ảnh.
- [ ] Không tự lấy vị trí thiết bị, không gửi toạ độ đi; phân biệt dữ liệu ảnh với dữ liệu người dùng sửa.
- [ ] Hoàn thành khi dấu ngày giờ/toạ độ/chữ đúng, không quảng bá là bằng chứng xác thực và pass checklist chung.

##### D3-44 — Mẫu dấu theo ngành

Phụ thuộc D3-43; mẫu có sẵn của sản phẩm, không chức năng lưu preset cá nhân.

- [ ] Chọn ít mẫu như báo cáo công trình/giao hàng, xác định trường bắt buộc và trường tuỳ chọn.
- [ ] Thay nội dung dài, ảnh dọc/ngang và nền sáng/tối; không sinh thông tin công việc chưa được nhập.
- [ ] Hoàn thành khi mọi trường hiện đủ trên file xuất và pass checklist chung.

##### D3-45 — Đóng dấu hàng loạt

Phụ thuộc D2-20 và D3-43 hoặc D2-17 theo phạm vi được chọn.

- [ ] Áp mẫu chung nhưng đọc EXIF từng ảnh; cho xem file thiếu thời gian/GPS trước khi chạy.
- [ ] Chốt ghi chú dùng chung/riêng, tên file, xử lý lỗi và tải ZIP; không dùng GPS một ảnh cho cả nhóm mà không chủ động chọn.
- [ ] Hoàn thành khi mẫu hỗn hợp có/không EXIF cho dấu đúng từng ảnh, pass checklist chung và kiểm tra batch.

##### D3-46 — Chụp trực tiếp trong trình duyệt

Phụ thuộc D2-17; không tự bật camera khi vào trang.

- [ ] Chỉ xin camera khi người dùng bấm chụp; quyền vị trí là lựa chọn riêng nếu đã chọn thêm GPS, có luồng từ chối quyền.
- [ ] Preview/chụp/xem lại/tải, chọn camera khi được hỗ trợ, dừng media tracks khi đóng/reset/rời trang.
- [ ] Hoàn thành khi điện thoại thật chụp đúng hướng, không chụp hoặc lấy vị trí ngầm, pass checklist chung phù hợp.

**Kết thúc đợt 3 theo phạm vi đã chọn:**

- [ ] Các công cụ được chọn đạt bộ file mẫu và checklist riêng; công cụ chưa đủ chất lượng giữ trong backlog.
- [ ] Lưu đánh giá giấy phép, dung lượng tải, thời gian xử lý và bộ nhớ của dependency mới; kiểm tra không làm nặng homepage/công cụ khác.

#### 3J — Mockup app và ảnh tiến độ do chủ dự án đề xuất

##### D3-47 — App Mockup Image

Được ghi nhận ngày 14/11; bản đầu nhắm mockup cửa sổ Notes trên macOS. Cần chốt mẫu cụ thể trước triển khai; không làm trình chỉnh sửa đa năng hoặc dựng ứng dụng Notes thực.

- [ ] Nhập tiêu đề và nội dung; chọn một bộ mẫu nhỏ với font/nền/lề nhất quán, preview cập nhật theo nội dung.
- [ ] Chốt các phần giao diện có thể chỉnh (tiêu đề cửa sổ, ngày nếu người dùng nhập, chế độ sáng/tối); không tự tạo nội dung hoặc thời gian người dùng chưa chọn. Bản đầu ưu tiên một mẫu Notes trước khi mở thêm app.
- [ ] Xuất PNG ở kích thước chọn trong giới hạn bộ nhớ; render chữ Unicode/tiếng Việt, xuống dòng, nội dung dài và font đã tải đúng. Không cắt mất nội dung âm thầm.
- [ ] Chốt tiêu chí khi triển khai: file khớp preview, không upload dữ liệu nhập, không thực thi HTML/script từ văn bản, điều khiển dùng được trên mobile/bàn phím và pass checklist chung.

##### D3-48 — Progress Card / Thẻ tiến độ

Chủ dự án xác nhận muốn có cả thẻ tiến độ và ảnh trước–sau; mục này dành riêng cho số liệu/thanh tiến độ.

- [ ] Nhập tên mục tiêu, giá trị hiện tại, tổng mục tiêu và đơn vị; có thể nhập trực tiếp % theo chế độ rõ ràng, không để hai nguồn giá trị mâu thuẫn.
- [ ] Chốt cách tính/làm tròn %, xử lý mục tiêu 0, số âm và vượt 100%; preview thể hiện đúng số liệu, không giả tiến trình đang chạy.
- [ ] Chọn bố cục gọn, màu và kích thước xuất; PNG thật, chữ không tràn, thanh và nhãn khớp dữ liệu. Chưa thêm đồng bộ dữ liệu, lịch sử hoặc dashboard.
- [ ] Hoàn thành khi các mốc 0/50/100% và trường hợp lỗi cho kết quả đúng, không upload nội dung, dùng được trên mobile/bàn phím và pass checklist chung.

##### D3-49 — Progress Image / Ảnh tiến trình trước–sau

Xuất một ảnh tĩnh để chia sẻ: hai ảnh Before/After hoặc nhiều mốc có thứ tự. Khác D3-22 là slider/xem so sánh; không tự mở phạm vi batch/ZIP của D2-20.

- [ ] Chốt giới hạn nhỏ số mốc trước triển khai; chọn ảnh, thứ tự và nhãn/ngày do người dùng nhập cho từng mốc. Đây là ghép vào một ảnh đầu ra, không xử lý hàng loạt nhiều file đầu ra.
- [ ] Chọn bố cục ngang/dọc hoặc lưới nhỏ; quy tắc fit/crop nhất quán, không kéo méo ảnh và cho biết vùng bị cắt.
- [ ] Tính tổng kích thước canvas và bộ nhớ trước decode/xuất; giữ toàn bộ xử lý trong trình duyệt, quản lý/release ảnh khi thay hoặc xoá mốc.
- [ ] Hoàn thành khi thứ tự/nhãn/fit và pixel file tải khớp preview với ảnh khác tỉ lệ; mobile, bàn phím và checklist chung đạt. Không tạo mốc hay trạng thái tiến trình thay người dùng.

#### 3K — Bổ sung khoảng trống đối chiếu iLoveIMG

##### D3-50 — Photo Editor cơ bản và sticker

Được đưa vào đợt thực thi 2C để chuẩn bị sau các tool đơn. Chỉ editor cơ bản; editor nâng cao/layer/cọ vẽ vẫn ngoài phạm vi. Phải chốt phạm vi cụ thể trước triển khai.

- [ ] Chọn bộ thao tác nhỏ: crop/resize/rotate hiện có, text, nền/viền và một số filter; tái sử dụng logic xử lý, không cần phát hành tất cả tool phụ thuộc thành trang riêng trước.
- [ ] Bổ sung sticker từ bộ tài nguyên có quyền phân phối hoặc ảnh do người dùng chọn; hỗ trợ vị trí/kích thước/xoá và thứ tự hiển thị hữu hạn. Không tự thêm kho ảnh cloud, template trả phí hoặc quản lý layer nâng cao.
- [ ] Chốt preview, reset/undo trong phiên và cách flatten thành một ảnh; thử font Unicode, alpha, nội dung dài và trần bộ nhớ.
- [ ] Chỉ hoàn thành khi file xuất khớp preview, không upload, mobile/bàn phím đạt và pass checklist chung. Không quảng bá tương đương toàn bộ editor iLoveIMG khi chưa kiểm chứng.

##### D3-51 — HTML / URL to Image — đánh giá khả thi trước

Đợt thực thi 2C ưu tiên đóng khoảng trống này, nhưng chưa hứa triển khai được URL website bất kỳ trong kiến trúc thuần browser. Khác Beautiful Screenshot (ảnh đầu vào) và App Mockup (mẫu giao diện).

- [ ] Tách hai yêu cầu: render HTML do người dùng cung cấp và chụp website từ URL. Xác định rõ phần khả thi trong trình duyệt, hạn chế tài nguyên ngoài và pixel đầu ra.
- [ ] Đánh giá sandbox, script/tài nguyên bên ngoài, font/ảnh, CORS và khả năng xuất; không cho HTML truy cập dữ liệu ảnh của tool hoặc nguồn gốc trang chính.
- [ ] Nếu URL bất kỳ đòi backend/dịch vụ ngoài, ghi blocked theo kiến trúc và trình quyết định sản phẩm; không upload ảnh/code hoặc âm thầm thêm server. Có thể phát hành phạm vi HTML giới hạn chỉ khi được chọn và ghi rõ khác biệt.
- [ ] Chỉ lên Home/Available khi có luồng nhập → preview → tải file thật và giới hạn đã test. Chưa làm được thì giữ pending, không dựng trang placeholder.

### Đợt 4 — AI chạy hoàn toàn trên thiết bị

**Chưa được duyệt theo `AGENTS.md`.** Không bắt đầu vì đợt 3 đã xong. Không gọi API AI hoặc upload ảnh làm fallback. Ưu tiên xoá nền nếu có yêu cầu; các mục sau phụ thuộc kết quả benchmark, không cam kết thứ tự tuyệt đối.

#### D4-00 — Điều kiện mở đợt AI

- [ ] Có quyết định mở rộng AI và mục tiêu chất lượng cho một công cụ cụ thể.
- [ ] Kiểm tra giấy phép model/runtime, điều kiện phân phối và sử dụng thương mại tại thời điểm chọn.
- [ ] Đo dung lượng tải, thời gian tải/suy luận, bộ nhớ trên desktop và điện thoại tầm trung; chốt thiết bị tối thiểu và hành vi không hỗ trợ.
- [ ] Thiết kế thông báo tải model, tiến độ, huỷ, cache có giới hạn; không hứa offline nếu model chưa có trên máy.
- [ ] Chốt bộ ảnh benchmark và ngưỡng chất lượng, tốc độ/bộ nhớ trước khi tích hợp vào sản phẩm.

#### D4-01 — Xoá nền

- [ ] Chọn model sau D4-00; benchmark tóc, lông, mép sản phẩm, vật trong suốt và nền phức tạp.
- [ ] Preview alpha trước/sau, tải PNG/WebP, cho reset; nói rõ trường hợp tách sai, chưa thêm editor sửa mask phức tạp.
- [ ] Hoàn thành khi đạt bộ benchmark đã chốt trên thiết bị mục tiêu, không có upload và pass checklist chung.

#### D4-02 — Đổi nền và thêm màu nền

Phụ thuộc mask đạt chất lượng của D4-01.

- [ ] Cho chọn màu hoặc ảnh nền người dùng cung cấp; fit/crop nền rõ ràng, không AI tạo nền trong mục này.
- [ ] Giữ kích thước chủ thể, kiểm tra viền alpha và màu nền, preview đúng file xuất.
- [ ] Hoàn thành khi ảnh trong suốt/viền tóc không có lỗi lớn theo benchmark và pass checklist chung.

#### D4-03 — Làm mờ nền

Phụ thuộc D4-01.

- [ ] Dùng mask để giữ chủ thể, chỉnh cường độ nền; reset về ảnh gốc.
- [ ] Kiểm tra viền chủ thể, vùng bị bỏ sót và preview/file xuất dùng cùng mask.
- [ ] Hoàn thành khi bộ ảnh benchmark không có halo đáng kể theo tiêu chí đã chốt và pass checklist chung.

#### D4-04 — Làm mờ khuôn mặt

Phụ thuộc model phát hiện mặt được đánh giá riêng, không mặc định model xoá nền làm được.

- [ ] Hiển thị vùng mặt được phát hiện để người dùng rà soát/thêm/bỏ vùng; không cam kết tự phát hiện đủ mọi mặt.
- [ ] Cho chọn pixelate/blur hoặc phủ kín nếu D3-14 đã chạy; flatten vào file, kiểm tra ảnh nhiều mặt/nhỏ/nghiêng/che một phần.
- [ ] Hoàn thành khi chỉ số bỏ sót và giới hạn được ghi lại, không âm thầm phát hành như bảo đảm ẩn danh và pass checklist chung.

#### D4-05 — Làm mờ biển số

Phụ thuộc detector phù hợp cho thị trường được chọn; không dùng mặc định mô hình mặt.

- [ ] Chốt loại biển số/quốc gia hỗ trợ, kiểm tra biển nhỏ/nghiêng/ban đêm, hiển thị vùng cho người dùng sửa.
- [ ] Làm phẳng hiệu ứng/che kín vào file, cho kiểm tra ở ảnh gốc và báo khả năng bỏ sót.
- [ ] Hoàn thành khi benchmark theo thị trường đạt ngưỡng đã chốt và pass checklist chung.

#### D4-06 — Phóng to ảnh AI

Độc lập với model segmentation; chỉ bắt đầu sau benchmark riêng, không ghép thành tuỳ chọn miễn phí của Resizer khi chưa chạy thật.

- [ ] Chọn model và hệ số phóng ban đầu nhỏ, chốt pixel tối đa; benchmark thời gian, bộ nhớ và cách chia tile nếu cần.
- [ ] Preview vùng chi tiết, huỷ/reset, nói rõ có thể sinh chi tiết không có thật; kiểm tra chữ và khuôn mặt.
- [ ] Hoàn thành khi ảnh ra đúng hệ số, không có đường nối tile rõ theo tiêu chí đã chốt, đạt thiết bị mục tiêu và pass checklist chung.

### Những mục không đưa vào hàng chờ triển khai

Các mục này không dùng checkbox “chưa làm” vì đó không phải lời hứa sẽ làm. Giữ trạng thái **không định làm theo phạm vi hiện tại**:

- Trình chỉnh sửa ảnh đầy đủ với layer/cọ vẽ; RAW máy ảnh và PSD.
- Video sang GIF hoặc bộ công cụ video.
- Xoá vật thể, phục hồi/tô màu ảnh cũ, tạo ảnh từ chữ và mở rộng ảnh theo mô hình server.
- Xoá watermark của người khác.
- Đổi GPS thành địa chỉ và bản đồ thu nhỏ thông qua dịch vụ bên ngoài.
- Backend xử lý ảnh, tài khoản, lưu ảnh cloud, thanh toán/quảng cáo/API công khai và các kiến trúc bị loại trong `AGENTS.md`.

## 4. Trang biến thể cho SEO

Một số truy vấn đi theo cặp định dạng hoặc tác vụ cụ thể. Thứ tự tháng đầu, route và tiêu chí được theo dõi tại [kế hoạch SEO/marketing 30 ngày](master-plan.md#seo-và-marketing--kế-hoạch-30-ngày); các ví dụ dưới đây vẫn là backlog dài hạn, không phải lệnh tạo toàn bộ. Bản đồ từ khóa trong master plan không dựa trên volume/KD đã đo. Một trang chỉ tồn tại khi công cụ tại chỗ thực hiện được đúng điều trang đó hứa.

| Công cụ gốc      | Trang biến thể                                                                                  |
| ---------------- | ----------------------------------------------------------------------------------------------- |
| Chuyển định dạng | Mỗi cặp định dạng một trang: `png-to-jpg`, `webp-to-png`, `heic-to-jpg`                         |
| Nén              | Theo định dạng (`compress-png`, `compress-jpeg`) và theo dung lượng (`compress-image-to-100kb`) |
| Đổi kích thước   | Theo nền tảng (`resize-image-for-instagram`) và theo kích thước phổ biến                        |
| Cắt              | Theo tỉ lệ và hình dạng (`circle-crop`, `crop-image-16-9`)                                      |

**Điều kiện để một trang biến thể được tồn tại**

- Trang mở công cụ với thiết lập khớp đúng tiêu đề (trang "PNG to JPG" phải đặt sẵn đầu ra là JPG).
- Có nội dung riêng trả lời đúng câu hỏi của trang đó, không sao chép và thay từ khoá.
- Không tạo trang cho tổ hợp mà công cụ chưa làm được.

Trang không đạt các điều kiện trên là nội dung mỏng, vi phạm nguyên tắc SEO trong `AGENTS.md` và có thể làm cả site bị đánh giá thấp.

## 5. Điểm khác biệt nên giữ

- **Không upload.** Nói rõ trên từng trang công cụ. Đây là lý do để người dùng chọn Imagefold khi xử lý giấy tờ, ảnh cá nhân, ảnh công việc.
- **Nhanh.** Không chờ upload và tải về, không giới hạn số lượt theo ngày.
- **Sạch.** Không popup, không nút tải giả, không bắt đăng ký.
- **Làm ít nhưng làm đúng.** Mỗi công cụ phải tốt bằng hoặc hơn web chuyên về việc đó trước khi làm công cụ tiếp theo.

## 6. Cách chọn công cụ tiếp theo

Chấm mỗi ứng viên theo 4 câu hỏi, theo thứ tự:

1. **Chạy được trên máy người dùng không?** Nếu cần server thì loại, trừ khi có quyết định sản phẩm riêng.
2. **Có nhu cầu tìm kiếm thật không?** Kiểm tra bằng dữ liệu từ khoá, không đoán.
3. **Dùng lại được bao nhiêu code sẵn có?** Ưu tiên công cụ chỉ cần thêm giao diện.
4. **Có làm tốt bằng đối thủ không?** Nếu kết quả chắc chắn kém hơn thì chưa làm.

## 7. Giả định cần kiểm chứng

- Mức nhu cầu trong tài liệu này là ước lượng. Cần số liệu từ khoá thật theo từng thị trường.
- Danh sách công cụ của đối thủ cần được rà lại trực tiếp trên web của họ.
- Hỗ trợ của trình duyệt cho WebP, AVIF, HEIC, WebGPU thay đổi theo thời gian; kiểm tra lại khi bắt đầu từng công cụ.
- Giấy phép của mọi thư viện và mô hình AI phải được kiểm tra trước khi thêm vào dự án.
- Cách kiếm tiền (quảng cáo không gây phiền, tài trợ, gói trả phí) chưa được quyết định và sẽ ảnh hưởng tới việc có làm các công cụ tốn chi phí hay không.
