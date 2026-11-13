# Master Plan — Imagefold

Đối chiếu mã nguồn và kết quả làm việc ngày **13/11/2026**. Đây là nơi duy nhất theo dõi phạm vi đang làm và tiến độ tổng thể.

## Hiện trạng và bước tiếp theo

| Hạng mục                                     | Trạng thái                                                                               |
| -------------------------------------------- | ---------------------------------------------------------------------------------------- |
| Nền tảng Astro static                        | Đã có                                                                                    |
| Compress → Convert → Resize → Crop           | 4/4 đã triển khai, Available trên Home/All tools                                         |
| Index và sitemap                             | Cả bốn route có trong bản build; không đồng nghĩa đã xuất hiện trên Google               |
| UX hiện tại                                  | Icon đổi ảnh/reset trên ảnh; tên file và thông số dưới ảnh; mobile xem ảnh trước cài đặt |
| Người dùng duyệt chất lượng và thiết bị thật | Còn chờ; lệnh làm tool tiếp không thay cho xác nhận UAT                                  |
| Ra mắt                                       | Đã online tại imagefold.site; lượt auto-deploy từ GitHub main đã thành công              |
| Ngôn ngữ                                     | Chỉ tiếng Anh; đã có kế hoạch, chưa có i18n                                              |
| Công cụ sau MVP                              | Chưa được chọn; xem [backlog](backlog.md)                                                |

**Yêu cầu hiện tại:** deploy Cloudflare và tự deploy từ GitHub `main` với domain `imagefold.site`. Domain đã active, bản đầu đã deploy thủ công và smoke test cả bốn tool trên site thật đạt. CI đã đạt cả ba browser và tự deploy thành công; `develop`/PR chỉ kiểm tra. UAT thiết bị thật và các hạng mục phát hành khác còn chờ. Quy trình ở [README](../README.md#deployment).

## Tra cứu và cách cập nhật

- [Kiểm thử và UAT](testing.md): lệnh chạy, phạm vi, kết quả và các ca cần thử tay.
- [Ngôn ngữ](language-plan.md): thứ tự 15 locale, URL, SEO và tiêu chí phát hành từng bản dịch.
- [Backlog](backlog.md): danh mục và checklist chi tiết đợt 2–4; chưa phải phạm vi được duyệt.
- `README.md`: cài đặt, kiến trúc, chạy local và deploy. `AGENTS.md`: quy tắc làm việc.

`[x]` là có triển khai/bằng chứng; `[ ]` là chưa làm hoặc chưa xác minh. Không tick UAT/thiết bị thật từ kết quả desktop giả lập. Khi code đổi làm mất điều kiện đạt, bỏ tick liên quan. Giữ mã D1/D2/D3/D4 ổn định khi giao việc. Không tạo thêm một file plan hoặc một bộ trạng thái song song cho cùng công việc.

## Phạm vi và quyết định đã chốt

- MVP gồm đúng bốn tool, mỗi lần một ảnh tĩnh **JPG, PNG, WebP**, xử lý hoàn toàn trong trình duyệt. Không upload, tài khoản, quảng cáo, popup, backend, batch/ZIP hoặc tool AI.
- Thứ tự phát triển đã thực hiện: nền tảng (Phase 0) → Compressor (1) → Converter (2) → Resizer (3) → Cropper (4). **Phase 5 ra mắt còn chờ**, không coi việc có đủ tool là đã phát hành.
- Giới hạn chung: **25 MiB/file** (UI ghi 25 MB), **64.000.000 pixel**, **16.383 px/cạnh**; kiểm tra trước và sau decode. 64 MP không bảo đảm mọi điện thoại đủ bộ nhớ.
- Ảnh trên 16 MP dùng preview tối đa 1.200 px; Download vẫn lấy pixel ảnh gốc/đầu ra thật. 16 MP là ngưỡng thumbnail, không còn là trần nhận ảnh.
- Áp EXIF orientation trước tính kích thước/toạ độ. Encode lại bỏ EXIF/GPS; profile màu có thể thay đổi. Bản gốc tải khi không nén nhỏ hơn giữ nguyên byte và metadata.
- Chặn PNG/WebP động, PNG 16-bit, file lỗi và quá giới hạn; kiểm tra MIME encoder, không tạo PNG mang đuôi JPG/WebP. WebP phụ thuộc encoder của trình duyệt.
- Compressor mặc định 80%, các tool còn lại 90%; chỉ JPG/WebP có quality 10–100%. PNG native không có thanh chất lượng. Compressor chỉ tải bản nén nếu nhỏ hơn; nếu không thì báo rõ và cho tải bản gốc.
- Đã chọn **cropper tự viết** bằng Pointer Events, không dùng thư viện. Free/1:1/4:3/16:9; X/Y/width/height tính theo ảnh gốc đã orientation. Reset crop lấy vùng 80% ở giữa; phím mũi tên 1 px, Shift 10 px.
- **Đã bỏ Copy** vì PNG clipboard có thể lớn hơn file nén. Download là cách lấy đúng file; không tự thêm Copy vào tool sau.
- Logic ảnh trong `src/lib/image/`, không import React. Chỉ tool island hydrate; layout, header/footer và cards giữ Astro tĩnh. Chưa cần codec/WASM hay dependency xử lý ảnh mới.

## Phase 0 — Nền tảng và UX chung

Bằng chứng: `src/config/`, `src/layouts/`, `src/styles/global.css`, `src/components/`, `astro.config.mjs`, `wrangler.jsonc`, `tests/interface.spec.ts`.

- [x] Astro static, TypeScript strict, Tailwind v4, React islands, pnpm và Node 24.
- [x] Home, All tools, bốn route tool, trang 404; metadata/canonical và sitemap theo `isAvailable`.
- [x] Cloudflare Static Assets, robots và response headers; cấu hình không chứng minh đã deploy.
- [x] Logo người dùng, Geist và bộ bốn SVG tool riêng với token màu nhất quán.
- [x] Home ưu tiên chọn tool; hướng dẫn/giới hạn/file details trong native disclosure.
- [x] Icon Change image/Reset nằm trên ảnh, có nhãn hover/focus và vùng bấm 44 px.
- [x] Bỏ hàng tên file ở đầu workspace; thông tin nguồn dưới ảnh, file dài không gây tràn ngang. Preview đứng trước cài đặt trên mobile.
- [x] Kiểm tra tự động responsive 320 px trở lên, bàn phím/focus, metadata, Home/index/sitemap; đã xem screenshot desktop/mobile.
- [x] `pnpm validate`: type check, lint, format và production build.
- [ ] Kiểm tra zoom/pinch, screen reader và Safari iOS/Chrome Android trên thiết bị thật; xem [UAT](testing.md#kiểm-thử-thủ-công-còn-chờ).

## Phase 1–4 — Bốn công cụ MVP

D1-01 → D1-02 → D1-03 → D1-04 đã triển khai theo yêu cầu từng lần. Checklist dưới đây theo dõi tính năng, tách khỏi việc duyệt chất lượng và ra mắt.

### D1-01 — Image Compressor

**Phụ thuộc:** nền tảng đợt 0. **Đầu ra:** một JPG/PNG/WebP giữ nguyên kích thước. **Giới hạn bản local:** 25 MiB/file, 64.000.000 pixel, tối đa 16.383 px mỗi cạnh. Chất lượng mặc định 80%, PNG native. **Available trên production; kiểm tra thiết bị thật còn chờ.** Bằng chứng triển khai: `src/lib/image/compress.ts`, `src/components/tool/CompressorWorkspace.tsx`, `tests/compressor.spec.ts`; kiểm thử tại [testing](testing.md#phạm-vi-tự-động).

- [x] Có route `/compress-image/`, metadata và slot workspace: `src/pages/compress-image.astro`, `src/config/tools.ts`.
- [x] Chốt giới hạn file/pixel, chất lượng mặc định và chính sách PNG: bản đầu dùng native, báo không giảm được nếu kết quả không nhỏ hơn.
- [x] Tạo `src/lib/image/` cho validation, giải mã có hướng ảnh, encode và định dạng dung lượng; không phụ thuộc React.
- [x] Xây workspace React nhận một file qua chọn file/kéo thả; hiển thị tên, định dạng, dung lượng và kích thước gốc.
- [x] Chỉnh chất lượng JPEG/WebP; không hiển thị thanh chất lượng giả cho PNG. Kiểm tra đúng MIME đầu ra và khả năng encode WebP.
- [x] Hiển thị kết quả, dung lượng trước/sau và phần trăm giảm; giữ nguyên chiều rộng/chiều cao.
- [x] Khi không giảm được, báo rõ; không âm thầm đưa file lớn hơn bản gốc hoặc tự đổi định dạng. Chỉ link gợi ý Converter khi công cụ đó đã hoạt động.
- [x] Tải file thật, đổi ảnh/reset, giải phóng tài nguyên; xử lý file hỏng, ảnh quá lớn và thao tác liên tiếp.
- [x] Kiểm thử tự động chức năng, file xuất, lỗi, tài nguyên và responsive trên Chromium/Firefox/WebKit. Bằng chứng và giới hạn tại [testing](testing.md#kết-quả-đã-ghi-nhận).
- [x] Bỏ Copy khỏi Compressor theo quyết định UAT: PNG clipboard có thể lớn hơn file gốc; Download giữ đúng file nén.
- [ ] Kiểm chứng ảnh điện thoại thật có EXIF và chất lượng thị giác trên Safari iOS/Chrome Android. Test tự động và fixture EXIF không thay thế kiểm thử thiết bị thật.
- [x] Bật Available trên Home/All tools, bỏ noindex và thêm vào sitemap; kiểm tra thiết bị thật được theo dõi riêng.

### D1-02 — Image Converter

**Phụ thuộc:** Compressor và pipeline decode/encode. **Đầu ra:** JPG, PNG hoặc WebP; không HEIC/GIF/SVG/PDF/AVIF trong MVP.

- [x] Có route `/convert-image/`, metadata và workspace: `src/pages/convert-image.astro`, `src/config/tools.ts`.
- [x] Tách file picker/đổi ảnh/reset, validation/decode/encode và preview so sánh dùng chung; giữ tên file, quyết định kết quả và link Download riêng vì khác hành vi giữa hai công cụ.
- [x] Nhận diện định dạng đầu vào; chọn đầu ra và chất lượng ở định dạng hỗ trợ; không cho chọn codec trình duyệt không encode được.
- [x] Cho chọn màu nền khi xuất JPG từ ảnh trong suốt, mặc định trắng; preview phản ánh đúng màu nền.
- [x] Encode thật và tạo tên file/MIME đúng; nêu rõ đầu ra có thể lớn hơn đầu vào.
- [x] Kiểm chứng sáu chiều JPG↔PNG, JPG↔WebP, PNG↔WebP ở engine hỗ trợ encode; engine không encode WebP phải vô hiệu đúng lựa chọn. Giữ alpha ở PNG/WebP; nền JPG đúng màu.
- [x] Kiểm thử tự động chức năng, file xuất, lỗi, tài nguyên và responsive trên Chromium/Firefox/WebKit. Bằng chứng và giới hạn tại [testing](testing.md#kết-quả-đã-ghi-nhận).
- [x] Bật Available cho Converter trên Home/All tools và index/sitemap; đã có trên production.
- [ ] Người dùng duyệt chất lượng/UX Converter và kiểm chứng trên điện thoại thật.

### D1-03 — Image Resizer

**Phụ thuộc:** pipeline và các thành phần dùng chung đã chạy. **Đầu ra:** ảnh đúng số pixel nhập, giữ định dạng gốc khi được hỗ trợ.

- [x] Có route `/resize-image/`, metadata và workspace: `src/pages/resize-image.astro`, `src/config/tools.ts`.
- [x] Hiển thị kích thước gốc; nhập width/height là số nguyên dương với giới hạn rõ ràng.
- [x] Khoá tỉ lệ mặc định, cho mở khoá; quy định bên đang nhập làm giá trị gốc để tránh sai số làm tròn tích luỹ.
- [x] Thu nhỏ với chất lượng nội suy phù hợp; cho phóng lớn kèm cảnh báo sẽ không tạo thêm chi tiết.
- [x] Preview, xuất file và báo định dạng không encode được; không tự đổi định dạng mà không nói rõ.
- [x] Kiểm thử tự động chức năng, file xuất, lỗi, tài nguyên và responsive trên Chromium/Firefox/WebKit. Bằng chứng và giới hạn tại [testing](testing.md#kết-quả-đã-ghi-nhận).
- [x] Bật Available cho Resizer, bỏ noindex và thêm vào sitemap; đã có trên production.
- [ ] Người dùng duyệt chất lượng/UX Resizer và kiểm chứng trên điện thoại thật.

### D1-04 — Image Cropper

**Phụ thuộc:** decode/encode và preview đã ổn định. **Đầu ra:** vùng cắt theo toạ độ ảnh gốc, không theo độ phân giải preview.

- [x] Có route `/crop-image/`, metadata và workspace: `src/pages/crop-image.astro`, `src/config/tools.ts`.
- [x] Đã tự viết vùng chọn chữ nhật bằng Pointer Events; chưa cần thư viện crop.
- [x] Vẽ và di chuyển vùng cắt, kéo cạnh/góc; giữ vùng trong ảnh và không cho diện tích bằng 0.
- [x] Hỗ trợ freeform, 1:1, 4:3, 16:9; giữ tỉ lệ khi kéo và quy đổi chính xác từ preview về ảnh gốc.
- [x] Dùng Pointer Events cho chuột/cảm ứng; bàn phím di chuyển và đổi kích thước vùng cắt, có hướng dẫn phím.
- [x] Preview kết quả, reset vùng cắt và tải file; giữ alpha khi định dạng hỗ trợ.
- [x] Kiểm thử tự động chức năng, file xuất, lỗi, tài nguyên và responsive trên Chromium/Firefox/WebKit. Bằng chứng và giới hạn tại [testing](testing.md#kết-quả-đã-ghi-nhận).
- [x] Bật Available cho Cropper trên Home/All tools và index/sitemap; đã có trên production.
- [ ] Người dùng test trên điện thoại thật, cảm ứng/đổi hướng màn hình và chất lượng thị giác. Dừng chờ lệnh trước Phase 5.

## Phase 5 / D1-05 — Hoàn thiện và ra mắt

**Đã được yêu cầu phần domain/deploy/CI/CD.** Các hạng mục khác tiếp tục theo dõi riêng, không tự triển khai toàn bộ phase. Không cần hoàn thành i18n để phát hành tiếng Anh.

- [ ] Người dùng duyệt bốn tool và UX; hoàn tất ma trận thiết bị thật trong [testing](testing.md).
- [ ] Rà nội dung hướng dẫn/FAQ theo chức năng thật; không còn mô tả "sắp có" cho tool đã hoạt động.
- [ ] Viết Privacy và Terms đúng cách xử lý dữ liệu, tạo route và link footer thật.
- [ ] Bổ sung `og:image`, icon cần cho chia sẻ/thiết bị và kiểm tra hiển thị link.
- [ ] Audit accessibility/zoom, Lighthouse, link/heading/metadata/canonical/noindex toàn site; lưu môi trường và kết quả.
- [x] Bộ kiểm thử CI đủ ba engine đạt 199 pass, 5 skip có lý do; smoke test production bốn tool không ghi nhận upload ảnh.
- [x] Người dùng đã mua `imagefold.site`; đồng bộ site config, canonical/sitemap, robots và Cloudflare custom-domain route.
- [x] Thêm workflow GitHub: validate + E2E ba engine + Wrangler dry-run; chỉ main deploy.
- [x] Cloudflare zone active; GitHub có `CLOUDFLARE_ACCOUNT_ID` và `CLOUDFLARE_API_TOKEN`.
- [x] Auto-deploy main thành công từ commit `5281109`: [GitHub Actions](https://github.com/dinhtintran/imagefold/actions/runs/43401582539), cả ba job browser và deploy đều đạt.
- [x] Theo yêu cầu, validate và deploy bản đầu lên `https://imagefold.site`; kiểm tra HTTPS, route, metadata và file tải của bốn tool. Đã xem screenshot desktop/mobile giả lập.
- [x] Sitemap/robots production dùng đúng imagefold.site, liệt kê sáu URL hoạt động.
- [ ] Thiết lập Search Console và gửi sitemap khi có quyền.
- [ ] Chỉ đánh dấu **đã ra mắt MVP** khi các điều kiện phát hành trên đạt; Available local không thay cho bước này.

## Sau MVP và ngôn ngữ

| Luồng                            | Điều kiện bắt đầu                                            | Tài liệu                                                                     |
| -------------------------------- | ------------------------------------------------------------ | ---------------------------------------------------------------------------- |
| Đợt 2: mở rộng pipeline          | Chọn từng tool, xác minh nhu cầu/phạm vi                     | [Backlog đợt 2](backlog.md#đợt-2--mở-rộng-trên-pipeline-đã-có)               |
| Đợt 3: codec/công cụ chuyên biệt | Phụ thuộc đã chạy, đánh giá kỹ thuật và giấy phép            | [Backlog đợt 3](backlog.md#đợt-3--công-cụ-chuyên-biệt-codec-và-nhiều-đầu-ra) |
| Đợt 4: AI trên thiết bị          | Duyệt mở rộng, benchmark và giấy phép model                  | [Backlog đợt 4](backlog.md#đợt-4--ai-chạy-hoàn-toàn-trên-thiết-bị)           |
| Ngôn ngữ                         | Yêu cầu riêng; làm Việt thử nghiệm trước, sau đó từng locale | [Language plan](language-plan.md)                                            |

Các lựa chọn này chưa phải lệnh triển khai. Chi tiết tương lai chỉ giữ ở backlog/language plan; tiến độ MVP chỉ cập nhật ở tài liệu này.
