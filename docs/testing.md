# Kiểm thử — Imagefold

Hướng dẫn chung cho bốn công cụ, gộp từ các file `*-testing.md` cũ. Tiến độ sản phẩm nằm ở [master plan](master-plan.md); tài liệu này giữ cách chạy, bằng chứng và nội dung UAT. Chưa có kết quả kiểm chứng trên điện thoại thật.

## Kiểm chứng phát hành SEO — 14/11/2026

[Pipeline main](https://github.com/dinhtintran/imagefold/actions/runs/43546034775), commit `ab5f4f6`: Chromium 67 đạt/1 bỏ qua, Firefox và WebKit mỗi engine 66 đạt/2 bỏ qua. Tổng 199 đạt, 5 bỏ qua theo cấu hình fixture/touch hiện có, không lỗi. Validate và dry-run Cloudflare đều đạt; deploy version `d295e3f4-99d7-4637-9b84-bf4538e131e7` thành công.

Live HTTP kiểm chứng sáu route indexable trả 200 và canonical đúng; favicon `/favicon.png` là PNG 96×96, apple-touch-icon là PNG 180×180; title mới và `WebSite` JSON-LD chỉ có trên Home. Robots và hai sitemap trả 200. Không xác nhận Google đã recrawl hoặc đã hiển thị favicon/sitelinks. Không thay thế UAT thiết bị thật.

## Phát hành trang thông tin, logo và GTM — 14/11/2026

- Commit `286658e`, [CI develop](https://github.com/dinhtintran/imagefold/actions/runs/43607183453): Chromium 67 đạt/1 bỏ qua, Firefox và WebKit mỗi engine 66 đạt/2 bỏ qua; tổng 199 đạt, 5 bỏ qua theo cấu hình, không lỗi. Local `pnpm validate` đạt.
- CI main cùng commit bị gián đoạn tại WebKit và kẹt Complete job; gửi cancel/force-cancel. Sau khi đủ ba engine trên develop đạt, deploy trực tiếp theo yêu cầu người dùng. Cloudflare version `5bff305d-7f04-47e4-9627-ae7c16b6a76d`. Không ghi CI main auto-deploy thành công.
- Live Home/About/Privacy/Contact trả 200, canonical và footer ba nhóm đúng ở 390/1440 px; Contact mailto đúng email được cung cấp, sitemap chứa ba route mới. Favicon 96×96 có alpha, không có pixel nền trắng đục. Header có PNG 1×/2×/3×.
- Smoke production bốn tool đều xử lý/tải file thật đúng định dạng và pixel; compressor giảm dung lượng; không ghi nhận upload ảnh hoặc lỗi JavaScript.
- Live GTM tạo request GA4 tới `G-38ZYR59W1W`; localhost không nạp GTM. Kiểm tra trình duyệt chặn request analytics, gồm endpoint dự phòng `www.google.com/g/collect`, để hạn chế traffic test vào báo cáo. Không xác minh dashboard GA4 hoặc custom conversion.

## Chạy kiểm thử

Node 24 (`nvm use`), pnpm và browser binary Playwright:

```sh
nvm use
pnpm install
pnpm exec playwright install chromium firefox webkit
pnpm format
pnpm validate
pnpm test:e2e
```

`validate` gồm type check, lint, format check và build; E2E cần bản build mới nhất. Playwright tự phục vụ `dist/` tại `127.0.0.1:4333`, chạy Chromium/Firefox/WebKit với một worker theo `playwright.config.ts`. Không dùng một preview server cũ ở cổng này cho source mới chưa build.

Chạy riêng khi thay đổi có phạm vi nhỏ:

```sh
pnpm test:e2e tests/compressor.spec.ts
pnpm test:e2e tests/converter.spec.ts
pnpm test:e2e tests/resizer.spec.ts
pnpm test:e2e tests/crop.spec.ts
pnpm test:e2e tests/interface.spec.ts
```

Browser binary có thể đặt ở thư mục khác bằng `PLAYWRIGHT_BROWSERS_PATH`. Trong môi trường kiểm thử local đã dùng:

```sh
PLAYWRIGHT_BROWSERS_PATH=/private/tmp/imagefold-playwright CFFIXED_USER_HOME=/private/tmp/imagefold-firefox-home pnpm test:e2e
```

Đây là đường dẫn tạm của máy phát triển, không phải cấu hình bắt buộc cho máy khác. `CFFIXED_USER_HOME` chỉ tách app data của Firefox test, không đổi `$HOME`.

Firefox profile test tắt viewer nội bộ qua `browser.download.viewableInternally.enabledTypes` để tránh navigation của viewer WebP headless giữ sự kiện download. Không thay đổi Firefox cá nhân; tải file với cấu hình mặc định vẫn cần thử tay.

Screenshot/trace nằm trong `test-results/` hoặc thư mục `--output` được chỉ định; không đưa vào source. Trace chỉ lưu khi lỗi. Playwright là dev dependency, không tải vào site người dùng.

### Regression ảnh điện thoại được chỉ định

`IMAGEFOLD_TEST_PHOTO` là tùy chọn, chỉ dùng cho đúng fixture `IMG_0130.jpg` mà người dùng đã cho phép: 6.436.181 byte, 4.284 × 5.712 px (24.470.208 pixel).

```sh
IMAGEFOLD_TEST_PHOTO=/duong/dan/IMG_0130.jpg pnpm test:e2e tests/compressor.spec.ts
```

Không đưa ảnh cá nhân vào repository hoặc upload. Không trỏ biến này tới ảnh khác vì assertion gắn với kích thước fixture cụ thể. Test này không chạy khi thiếu biến; vì vậy ghi rõ có/không fixture khi báo số test.

Giới hạn 16 MP cũ đã được nâng thành 64 MP sau UAT; 16 MP hiện là ngưỡng tạo preview nhỏ. File tải phải giữ đủ pixel, không lấy từ thumbnail. Ở lượt full regression đã ghi nhận, JPG 80% tạo ra Chromium 3.361.081 byte, Firefox 3.458.310 byte, WebKit 6.161.864 byte; khác biệt codec native là dự kiến, không lấy một mức giảm cố định cho mọi engine.

## Phạm vi tự động

| Suite                                     | Những gì được kiểm chứng                                                                                                                                                                      |
| ----------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| [Compressor](../tests/compressor.spec.ts) | JPG/WebP giữ định dạng và pixel; PNG alpha/metadata; chỉ cho bản nén nhỏ hơn, fallback gốc khớp byte; quality, vạch so sánh chuột/phím/touch tap; ảnh 48 MP và fixture local tùy chọn         |
| [Converter](../tests/converter.spec.ts)   | Sáu chiều JPG/PNG/WebP khi có encoder; alpha, nền trắng/màu tùy chọn khi xuất JPG; quality, MIME/đuôi, file có thể lớn hơn và preview                                                         |
| [Resizer](../tests/resizer.spec.ts)       | Pixel đầu ra chính xác, khóa tỉ lệ không lệch tích lũy, mở khóa/khóa lại, phóng lớn/cảnh báo, giá trị nhập sai, ảnh 20 MP, thu nhỏ mạnh stripe pattern                                        |
| [Cropper](../tests/crop.spec.ts)          | Pixel vùng nguồn và alpha; preset, X/Y/width/height, tám handle, biên/ratio/làm tròn; mouse/keyboard/touch Chromium; EXIF, ảnh 20 MP, Edit crop và reset                                      |
| [Interface](../tests/interface.spec.ts)   | Home Available, native disclosure, focus Download, icon đổi ảnh/reset và file chooser bàn phím, nguồn dưới ảnh, tên file dài, preview trước cài đặt trên mobile, không tràn ở 320/390/1280 px |

Các suite chức năng còn kiểm tra: file rỗng/giả/hỏng/quá giới hạn, animation/PNG 16-bit, drop nhiều file, encoder sai MIME, EXIF orientation, reset khi encode, stale results, đóng bitmap/thu hồi URL, không upload ảnh, route/index/sitemap và responsive. Fixture tạo cục bộ; kiểm tra file tải bằng byte/chữ ký/MIME/kích thước/pixel, không chỉ nhìn thumbnail.

WebP không encode được phải báo lỗi hoặc vô hiệu lựa chọn tương ứng, không coi như có codec. WebKit desktop không chứng minh Safari iOS đạt. Crop native touch dùng CDP trên Chromium; hai ca tương ứng Firefox/WebKit được skip có chủ đích, không được ghi là touch đã pass ở hai engine này. Reflow 640 px không thay cho zoom/pinch thật.

## Kết quả đã ghi nhận

Các lượt dưới đây đã chạy trong phiên phát triển ngày **13/11/2026**. Là bằng chứng của từng mốc, không phải lời khẳng định tất cả đều vừa chạy lại sau một thay đổi docs.

| Mốc                                  | Kết quả                      | Phạm vi/giới hạn                                                                   |
| ------------------------------------ | ---------------------------- | ---------------------------------------------------------------------------------- |
| Bốn tool + icon thao tác trên ảnh    | **202 pass, 2 skip, 0 fail** | Full 204 test, ba engine, có `IMG_0130.jpg`; skip là native touch Firefox/WebKit   |
| Đưa preview lên trước cài đặt mobile | **27/27 pass**               | Interface trên ba engine, screenshot và vùng bấm 44 px                             |
| Đưa tên/thông số xuống dưới ảnh      | **30/30 pass**               | Interface + regression chọn lại/reset Compressor trên ba engine; tên dài và 320 px |
| Validation tại các mốc trên          | **Đạt**                      | Type check, lint, format check, production build                                   |

Các số 51/54/96/135/150 trước đây thuộc các bộ test tại mốc cũ, đã được thay bằng các bằng chứng tổng hợp ở trên để tránh đọc nhầm thành kết quả hiện tại. Không cộng số test của các lượt có phạm vi trùng nhau. Code test trong repository là nơi xem các kịch bản hiện hành.

## Kiểm chứng CI và production

Ngày 13/11/2026, đã validate và deploy bản đầu lên `https://imagefold.site`. Smoke test Chromium trên site thật đã nén, chuyển JPG→PNG, resize và crop; file tải đúng chữ ký/MIME và kích thước (640×480 hoặc 320×240 theo thao tác), Compressor giảm byte. Không ghi nhận request upload hay lỗi JavaScript; đã xem screenshot Home desktop và Crop mobile giả lập.

HTTPS, Home/All tools/bốn tool, robots/sitemap và 404 trả đúng; canonical dùng domain mới. Home không có script, asset hash có cache immutable và header nosniff/referrer-policy được áp dụng. Khi chạy automation qua mạng, đợi Astro island hydrate xong trước khi gửi file; DOM SSR xuất hiện trước handler React.

Trong lần đưa lên GitHub đã sửa đồng bộ test bàn phím: đợi Download nhận focus sau auto-compress trước khi thử icon Reset/Change image, kiểm chứng với encoder chậm. Trace WebKit 48 MP còn `Compressing` ở mốc chờ cũ 10 giây; ca ảnh lớn nay có 45 giây chờ kết quả, 90 giây tổng, vẫn kiểm tra đủ pixel, preview và giới hạn 64 MP. CI tách ba engine sang runner riêng, một worker/engine; trace lỗi giữ ba ngày. Đây là cấu hình kiểm thử, không đổi giới hạn hay thuật toán xử lý ảnh.

[Pipeline main thành công](https://github.com/dinhtintran/imagefold/actions/runs/43401582539) tại commit `5281109`: Chromium 67 pass/1 skip, Firefox 66 pass/2 skip, WebKit 66 pass/2 skip; tổng **199 pass, 5 skip, 0 fail**. Ba skip là fixture ảnh cá nhân không có trên runner, hai skip là native touch Firefox/WebKit. Mỗi job validate/build và Wrangler dry-run đạt; job deploy dùng GitHub Secrets đã triển khai lên custom domain thành công trong 36 giây. Toàn bộ workflow hoàn tất khoảng 7 phút.

Smoke test desktop/giả lập không thay cho kiểm chứng điện thoại thật bên dưới.

## Kiểm thử thủ công còn chờ

Chạy dev server bằng `pnpm exec astro dev --background`, lấy URL thật qua `pnpm exec astro dev status`; cổng có thể khác 4321 khi đã có tiến trình khác. Xem log/dừng bằng `pnpm exec astro dev logs` và `pnpm exec astro dev stop`.

Để thử trên điện thoại cùng mạng, chạy dev server với `--host` và dùng IP LAN của máy phát triển; localhost trên điện thoại không trỏ tới máy phát triển. Không cần domain/deploy cho bước này.

| Khu vực               | Ca cần thử và tiêu chí                                                                                                                                  |
| --------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Chung                 | Safari iOS/Chrome Android thật: ảnh điện thoại có EXIF, ảnh dọc/ngang, PNG alpha, WebP; file tải mở được trong ứng dụng xem ảnh, đúng hướng và pixel    |
| Chất lượng Compressor | So 80%/50%/10% ở 100% zoom trên tóc/chữ/chuyển màu; PNG đã tối ưu báo không giảm, tải gốc giữ nguyên; người dùng chấp nhận đánh đổi dung lượng/chi tiết |
| Converter             | PNG trong suốt → JPG trắng và màu khác, sáu chiều khi trình duyệt hỗ trợ, kiểm tra đuôi/MIME và file mở được                                            |
| Resizer               | Sửa width/height khi khóa, mở/khóa lại; thu nhỏ mạnh ảnh chụp/chữ/đường mảnh, phóng lớn/kéo giãn có cảnh báo; file đúng pixel                           |
| Cropper               | Kéo move/cạnh/góc, sát biên/ra ngoài ảnh, đổi hướng màn hình, fixed ratio và Free; file xuất khớp vùng nhìn và tọa độ gốc                               |
| Bộ nhớ/tài nguyên     | Ảnh lớn gần giới hạn, đổi ảnh/reset liên tiếp và giữa lúc xử lý; trang phục hồi, không trắng ảnh/treo hoặc kết quả cũ quay lại                          |
| Khả năng truy cập     | Bàn phím, screen reader khi có, zoom 200%/pinch, focus/tooltip/error/status, cuộn dọc không xung đột kéo ảnh                                            |
| Download              | Chrome/Safari/Firefox với cấu hình mặc định, đặc biệt WebP Firefox; tên/đuôi đúng, download mở được                                                     |
| UX mới                | Icon đổi/reset dễ hiểu và bấm được, filename/thông số dưới ảnh đọc được, thao tác chính không bị che ở màn hình hẹp                                     |

Khi test tay, ghi **thiết bị + OS + browser/version + ảnh/ca thử + kết quả + lỗi còn lại** vào bảng dưới. Chỉ cập nhật checkbox UAT tương ứng trong master plan khi có xác nhận, không suy ra từ lệnh tiếp tục công việc.

| Thiết bị / browser                          | Ca thử | Kết quả | Người xác nhận / ngày |
| ------------------------------------------- | ------ | ------- | --------------------- |
| Chưa có kết quả thiết bị thật được ghi nhận | —      | Còn chờ | —                     |
