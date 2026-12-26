# Kiểm thử — Imagefold

Hướng dẫn cho bốn tool MVP và công cụ được giao bổ sung, gộp từ các file `*-testing.md` cũ. Tiến độ sản phẩm nằm ở [master plan](master-plan.md); tài liệu này giữ cách chạy, bằng chứng và nội dung UAT. Chưa có kết quả kiểm chứng trên điện thoại thật.

## Nén theo KB, ghép ảnh, làm mờ/che ảnh — local 25/12/2026

- `compress-size.spec.ts` (kiểm file tải về bằng sharp): JPG 1600×1200 nhiễu nhẹ xuống dưới 200 KB và 100 KB, vẫn trên 80% giới hạn và giữ kích thước pixel; giới hạn 5 KB báo không đạt được và không có link tải, chỉ giảm kích thước sau khi đánh dấu cho phép; PNG chỉ thành JPG khi cho phép, vùng trong suốt thành trắng; file đã dưới giới hạn tải lại giống từng byte; giá trị nhập sai bị chặn; loạt 3 ảnh và ZIP; ảnh xoay; trang FR nhập `99,5` và hiện "ko".
- `merge.spec.ts`: thứ tự, khoảng cách, tổng kích thước và màu tại từng vị trí ở file xuất; đổi thứ tự bằng bàn phím giữ focus; xếp dọc giữ kích thước gốc kèm căn phải và màu nền; nền trong suốt ở PNG, trắng ở JPG; ảnh có EXIF Orientation đứng đúng chiều và mất EXIF; kết quả 18.000 px được thu dưới 16.383 px kèm thông báo; cần hai ảnh, file hỏng, quá 20 ảnh, thả thêm ảnh; tên file tiếng Tây Ban Nha.
- `blur.spec.ts`: trên ảnh sọc 4 px, mọi pixel ngoài vùng giữ nguyên và không pixel nào trong vùng còn gần đen/trắng; pixelate ra khối đều; cover ghi đúng một màu đục tới sát mép; vẽ/di chuyển/đổi cỡ/xoá bằng chuột và bàn phím; cả ảnh; preview khớp; JPG mất EXIF/GPS; tối đa 20 vùng; trang FR. `mobile.spec.ts` thêm ba ca cảm ứng cho ba tính năng.
- Chrome hệ thống, toàn bộ 356 test: 350 đạt, 1 bỏ qua (thiếu `IMAGEFOLD_TEST_PHOTO`), 5 trượt ở lượt chạy 3 luồng khi máy đang quá tải (load 130–225). Năm ca đó gồm một câu chữ cũ trong `compress-batch.spec.ts` (đã sửa), một ca cố định cổng 4333 trong khi lượt này dùng cổng khác, và ba ca quá 30 giây; chạy lại riêng mỗi ca 3 lần trên cổng 4333: 15/15 đạt.
- Sau khi đặt lại lên `main` có PR #26 (`b230e2c`): `pnpm validate` đạt; 146 test liên quan 144 đạt, 1 bỏ qua, 1 trượt ở `interface.spec.ts` ("keeps image actions compact", chờ hộp chọn file sau phím Enter). Ca này chập chờn sẵn trên Chrome của máy: chạy lặp trượt 2/32 lượt trên nhánh và 3/48 lượt trên `main` chưa sửa.
- Không cuộn ngang ở 320/390/768/1024/1280 px trên ba trang, đủ bốn ngôn ngữ; menu "More tools" với 11 tool cao 398–418 px. `pnpm validate` đạt.
- Chưa chạy Firefox và WebKit (máy không cài trình duyệt của Playwright; CI chạy cả ba khi mở pull request). Chưa thử điện thoại thật; chưa có người bản ngữ đọc lại.

## Phát hành blog đa ngôn ngữ + menu More tools — deployed 27/11/2026 (`e71bdb0`)

- Menu "More tools": 9 tool chia 3 cột theo nhóm (Chỉnh sửa, Chuyển đổi, Tạo), cao 316 px (tiếng Pháp 336 px) thay vì khoảng 620 px; vừa màn hình ở 1024–1440 px cả 4 ngôn ngữ. Chromium + WebKit (header, meme, mobile, interface, localization) 146 đạt.
- CI local `--deploy` chạy song song hai lần trên `19dbcda` đều hỏng vì quá 60 giây ở các test nặng khác nhau mỗi lần (lần 1: 1 test mỗi trình duyệt; lần 2: 4/6/2), máy đang tải 17–24 trên 10 CPU do ứng dụng khác. Ba test của lần 1 chạy lại riêng 2 lần trên Chromium và WebKit đều đạt. Thêm `scripts/local-ci.sh --sequential` (`e71bdb0`): Chromium 311 (10,0 phút), Firefox 297 (12,1 phút), WebKit 308 (13,6 phút) đạt. Wrangler version `7e448c83-f17b-45e9-b3f8-284525e2b279`.
- Live: 12 bài (4 ngôn ngữ × 3) và 4 trang danh sách trả 200, ảnh chia sẻ của cả 12 bài trả 200; `/es/blog/heic-to-jpg/` có hreflang en/fr/es/pt-BR/x-default; sitemap 104 URL; menu live có 3 nhóm và cao 316/336 px như bản local; `/pt-br/` có link `/pt-br/blog/`.
- Còn chờ: người bản ngữ đọc lại, chủ dự án gửi lại sitemap trên Search Console.

## Blog tiếng Pháp, Tây Ban Nha, Bồ Đào Nha — local 26/11/2026

- `blog.spec.ts`: mỗi ngôn ngữ có test riêng cho trang danh sách và 3 bài: `lang`, một H1, tiêu đề ≤ 65 ký tự, mô tả ≤ 160, canonical, hreflang EN/FR/ES/PT-BR/x-default, ảnh chia sẻ `cover-<locale>`, `inLanguage`, FAQ khớp dữ liệu có cấu trúc, kích thước file từ file đo viết theo kiểu từng nước, link trong bài giữ tiền tố ngôn ngữ và trả 200. Test cũ "không hiện blog ở tiếng Pháp" đổi thành kiểm tra link Blog và thẻ bài mới nhất ở `/fr/`. `conversions.spec.ts`: trang chuyển đổi tiếng Pháp trỏ tới mục `#webp` của bài tiếng Pháp. Sitemap 104 URL.
- Local: Chromium toàn bộ 311 đạt, 1 bỏ qua (8,0 phút). WebKit: blog, localization, localization-interactions, conversions, interface, mobile, seo-content 85 đạt, 1 bỏ qua. `pnpm validate` đạt.
- 12 trang blog dịch không cuộn ngang ở 320/390/1440 px; xem ảnh chụp bài tiếng Pháp (máy tính), danh sách tiếng Tây Ban Nha và bài tiếng Bồ Đào Nha, bảng tiếng Pháp trên điện thoại. Rà toàn bộ chữ: chỉ trùng bản tiếng Anh ở tên riêng, phần mở rộng file, kiểu MIME và vài từ giống nhau (Blog, Guide, Contact).
- Header: thêm link Blog làm nhãn "Más herramientas"/"Todas las herramientas" (và bản Bồ Đào Nha) xuống hai dòng ở 1024–1536 px; thu khoảng đệm link (px-3 → px-2.5, vạch ngăn mx-2 → mx-1), đo lại không còn nhãn nào xuống dòng ở 1024–1536 px cho cả 4 ngôn ngữ.
- Chưa có người bản ngữ đọc lại.

## Phát hành Mockup + tiếng Tây Ban Nha + Bồ Đào Nha — deployed 26/11/2026 (`13c836b`)

- CI local `scripts/local-ci.sh --deploy` trên `13c836b`: validate đạt; Chromium 308, Firefox 294, WebKit 305 đạt. Wrangler version `2ea3ff32-c806-4a50-8f51-80cc3e57f2cd`.
- Live: `/`, `/notes-app-mockup/`, `/fr/notes-app-mockup/`, `/es/`, `/es/notes-app-mockup/`, `/pt-br/`, `/pt-br/compress-image/`, `/pt-br/notes-app-mockup/`, `og-image-es.png`, `og-image-pt-br.png` trả 200; `/pt-br/` có `lang="pt-BR"` và hreflang en/es/fr/pt-BR/x-default; sitemap 92 URL.
- Tải file thật trên production (Chromium): Compressor PT-BR và ES → `live-comprimida.jpg` (634.888 → 234.083 byte), Mockup PT-BR → `mockup-nota.png`, Mockup EN → `note-mockup.png`.
- Còn chờ: người bản ngữ đọc lại ES/PT-BR, điện thoại thật, chủ dự án gửi lại sitemap trên Search Console.

## Tiếng Bồ Đào Nha (Brazil) — local 26/11/2026

- `localization.spec.ts` thêm `pt-br` vào vòng kiểm tra toàn trang (`lang="pt-BR"`, hreflang `pt-BR`, `og-image-pt-br.png`, không lộ message tiếng Anh); sitemap 92 URL; test tải file `-recortada.png` và `mockup-nota.png`.
- Local: Chromium toàn bộ 308 đạt, 1 bỏ qua (7,9 phút). WebKit: localization, localization-interactions, meme, mockup, mobile, interface, seo-content 80 đạt. 22 trang `/pt-br/` không cuộn ngang ở 320/390 px trên WebKit và Chromium; đã xem ảnh Home và Compress ở 320 px.
- Rà `dist/pt-br`: câu trùng với trang EN chỉ là tên ngôn ngữ, tên hoạ sĩ và nhãn kích thước "Post"/"Story" (dùng nguyên ở Brazil).
- Chưa có người bản ngữ đọc lại. Firefox và deploy: xem mục phát hành phía trên.

## Tiếng Tây Ban Nha — local 26/11/2026

- `localization.spec.ts`: kiểm tra toàn bộ trang không JavaScript nay chạy riêng cho `fr` và `es` (22 trang mỗi ngôn ngữ: `lang`, canonical, hreflang EN/FR/ES/x-default, `og-image-<code>.png`, không lộ message tiếng Anh, chỉ link chuyển ngôn ngữ mới trỏ ra ngoài tiền tố); test sitemap riêng 70 URL; test ES tải ảnh crop `-recortada.png` và mockup `maqueta-nota.png`, trạng thái "Imagen guardada". Các test bấm link ngôn ngữ dùng link đầu tiên vì menu nay có hai ngôn ngữ khác.
- Local: Chromium toàn bộ 306 đạt, 1 bỏ qua (8,1 phút). WebKit: localization, localization-interactions, meme, mockup, mobile, interface, seo-content 78 đạt.
- Rà `dist/es`: không câu tiếng Anh nào trùng với trang EN ngoài tên riêng (tên meme, Legal, Memes, Full HD). 22 trang ES không cuộn ngang ở 320/390 px trên WebKit và Chromium; nút "Todas las herramientas" ở header xuống hai dòng ở 320 px nhưng vẫn đọc được.
- Chưa có người bản ngữ đọc lại. Firefox và deploy: xem mục phát hành phía trên.

## Notes app mockup — local 25/11/2026

- `tests/mockup.spec.ts`: gõ tiêu đề/nội dung tiếng Việt và ngày → PNG 1700 × 1122 (cửa sổ 760 × 471 ở 2×, khoảng trống 8%), góc là màu nền đã chọn, giữa cửa sổ trắng, vùng tiêu đề có chữ; không có request ngoài GET; trạng thái "Image saved"; Remove date xoá ngày. Chưa gõ gì: nút tải bị khoá, không đánh dấu có dữ liệu cục bộ. Nền tối + Story + JPG → 1080 × 1920, giữa cửa sổ #1e1e1f. 40 dòng ở Header X → cảnh báo chữ nhỏ; 125 dòng, một đoạn rất dài, hay từ rất dài → báo quá dài (gắn với ô nhập qua `aria-describedby`) và khoá tải; 400 ký tự liền nhau vẫn tải được. Trang FR: tên file `maquette-note.png`, nền trong suốt giữ alpha 0.
- `tests/mobile.spec.ts`: thêm luồng mockup trên điện thoại (gõ, chọn Dark và Story, tải PNG, không cuộn ngang).
- Local Chromium + WebKit: mockup, mobile, screenshot, interface, seo-content, localization, localization-interactions, conversions: 158 đạt, 2 bỏ qua. `pnpm validate` đạt. Xem ảnh chụp desktop 1280 px và iPhone 13 giả lập: chữ tiếng Việt, emoji, URL dài xuống dòng đúng; sửa ô ngày trên WebKit bị đẩy chữ lên trên.
- Firefox đạt trong CI local lúc phát hành `13c836b`; chưa thử trên điện thoại thật.

## Kiểm tra trên điện thoại giả lập và spotlight metadata — deployed 25/11/2026 (`88cbfd4`)

- Release qua CI local: lần 1 Firefox trượt ca cũ "reset khi đang nén" của Compressor (cú bấm Reset rơi đúng lúc kết quả nén hiện ra, không liên quan thay đổi); chạy lại: Chromium 298, Firefox 285, WebKit 295 đạt, 28 phút. Wrangler version `9cf73f6c-6d58-4e56-a9b1-4224dca255d9`. Live trên iPhone 13/Pixel 7 giả lập: 15 trang (gồm `/remove-metadata/`) trả 200, không lỗi JS, không cuộn ngang, nút chọn ảnh bật.

Chủ dự án báo mấy hôm trước vào site trên điện thoại "không tương thích gì hết", nhưng chưa nói rõ máy, trình duyệt hay màn hình nào lỗi.

- Site live trên iPhone 13 (WebKit) và Pixel 7 (Chromium) giả lập, 15 trang: tất cả trả 200, không lỗi JS, không cuộn ngang, nút chọn ảnh bật được. Lỗi 404 duy nhất là beacon `/cdn-cgi/rum/` của Cloudflare, không ảnh hưởng trang.
- Rà bundle: CSS Tailwind v4 cần Safari 16.4+; menu "More tools" trên header dùng popover (Safari 17+). Trên trình duyệt không hỗ trợ popover, menu sẽ là một lớp trong suốt cố định trên trang và chặn chạm. Đã ẩn bằng `@supports not selector(:popover-open)`; điện thoại vẫn dùng nút All tools.
- `tests/mobile.spec.ts` mới (Chromium + WebKit; Firefox không giả lập mobile được): màn 390 px có cảm ứng, thao tác bằng tap, ảnh 4032×3024 có EXIF Orientation 6 và GPS. Compress, Resize, Crop, Convert, Rotate, Watermark, Meme, Metadata và Screenshot đều chạy hết luồng tới file tải về, không cuộn ngang ở 390/320 px, không lỗi trang. Spotlight Home dẫn tới tool metadata, menu header bị ẩn trên điện thoại. Local: 20 đạt.
- `isNew` chuyển sang Remove metadata; spotlight có chữ và demo riêng (ảnh minh hoạ phẳng, ba dòng EXIF bị gạch, "Pixels unchanged"). Đã xem ở 320 px. FAQ Home sửa câu "All ten tools" thành không ghi số, nêu cả Compressor và Converter xử lý tối đa 20 ảnh.
- Chưa có kết quả trên điện thoại thật; giả lập không tái hiện giới hạn bộ nhớ canvas của iOS Safari, trình duyệt trong app hay iOS cũ.

## Xem và xoá metadata — deployed 25/11/2026 (`88cbfd4`)

- `tests/metadata.spec.ts` (fixture do sharp tạo, file tải về cũng kiểm bằng sharp): JPG có EXIF máy ảnh/ngày/GPS, XMP, ICC P3, Orientation 6, comment và dữ liệu sau EOI: giao diện hiện máy ảnh, ngày kèm múi giờ, thông số, toạ độ, cảnh báo vị trí; bản sạch không còn XMP/IPTC, EXIF ≤ 32 byte chỉ có Orientation 6, ICC giữ nguyên, không còn chuỗi Apple/Jane Doe/comment/dữ liệu thừa, kết thúc bằng FFD9, pixel giải mã giống hệt, dung lượng nhỏ hơn; bảng mọi trường có GPSLatitude và XMP; không có request ngoài GET, không lỗi trang. PNG: tEXt/tIME/iTXt bị bỏ, iCCP còn, eXIf chỉ còn hướng xoay, các chunk IDAT giống từng byte. WebP: không còn EXIF/XMP, kích thước RIFF đúng, pixel giống hệt. EXIF hỏng: vẫn liệt kê và xoá được (bắt được lỗi: EXIF không đọc được trường nào từng bị coi là "chỉ có orientation"). Ảnh không metadata: "Nothing to remove". GIF bị từ chối. Trang FR và tên file `-sans-metadonnees`.
- Số tool trên Home 11 → 12 (`interface`, `conversions`, `seo-content`), sitemap 44 → 46 URL (`localization`); Home "Which image tool should I use?" có link tool mới.
- Local: metadata Chromium + WebKit 12 đạt; seo-content, interface, home, localization, conversions đạt trên Chromium (và seo/interface/home trên WebKit). Thử bằng Node trên fixture sharp: JPG/PNG/WebP đều bỏ hết metadata, giữ ICC và Orientation, pixel giống hệt.

## CI local — 25/11/2026

- Release đầu tiên bằng CI local: `d3eda8a` (gồm thanh so sánh lần 2), Chromium 282, Firefox 279, WebKit 279 đạt, 23 phút; deploy Wrangler version `1eca3bab-22b8-4446-927f-ab17b54d61b6`, đẩy lên `main` không kích hoạt GitHub Actions. Hai lần chạy trước bị chặn bởi timeout WebKit: đã cho test 60 s trong CI local và sửa ca ảnh blog (ảnh lazy bị bỏ sót được chuyển sang tải ngay). Live (Pixel 7 giả lập): kéo ngang có rung từ ngoài vạch 50 → 91; vuốt dọc cuộn trang 151 px, vạch đứng yên. 25/11/2026: chủ dự án xác nhận trên điện thoại thật đã kéo được thanh so sánh.
- GitHub Actions hết 2.000 phút/tháng của repo private (mỗi release ~115 phút: develop + main, 3 trình duyệt). `scripts/local-ci.sh` chạy cùng kiểm tra trên máy: `pnpm validate`, rồi Chromium, Firefox, WebKit song song trong container Linux (image Playwright đúng phiên bản + Node `.nvmrc` + pnpm ghim), mỗi container clone `HEAD` đủ lịch sử, 1 worker; `--deploy` chỉ deploy khi cả ba đạt. Firefox chạy được trong container dù không mở được trên macOS 27 ("Could not find profile folder").
- Lần chạy thử trên `9c99743` (24 phút): Chromium 281 đạt, Firefox 277, WebKit 277; chỉ `meme.spec.ts` "captions are baked into full PNG output" quá 30 s (ba lần chuyển ~1 triệu giá trị pixel mất 6–11 s mỗi lần khi ba container chạy cùng lúc). Đã thêm `test.slow()` cho ca đó.

## Thanh so sánh trên điện thoại, lần 2 — local 24/11/2026

- Sau deploy `9c99743`, chủ dự án thử trên điện thoại thật: vẫn không kéo được. Bản đó chỉ dựa vào `touch-action`, mà trình duyệt trong app có thể bỏ qua (như lỗi Crop 18/11).
- Sửa `ImagePreview.tsx` theo cách của Crop: ngón tay dùng listener `touchstart`/`touchmove` không passive thay cho pointer event. Kéo từ dải quanh đường chia luôn kéo vạch; chỗ khác trên ảnh, sau 8 px quyết định: nghiêng ngang thì kéo vạch (chặn cuộn), rõ ràng dọc (dy > 1,5·dx) thì cuộn trang; chạm thì vạch nhảy tới chỗ chạm. Pointer handler bỏ qua `pointerType === 'touch'` (touch có implicit capture nên trước đây vuốt dọc cũng kéo vạch).
- `tests/compressor.spec.ts` (Chromium, touch qua CDP): kéo từ vạch lệch 14 px xuống; kéo ngang có rung từ chỗ khác trên ảnh; vuốt dọc thì trang cuộn và vạch đứng yên. Local: compressor, converter, conversions, HEIC: Chromium + WebKit 99 đạt, 3 bỏ qua. Chưa kiểm tra trên điện thoại thật.

## Sửa kéo thanh so sánh trước/sau trên điện thoại — deployed 24/11/2026 (`9c99743`, chưa đủ trên điện thoại thật)

- Lỗi chủ dự án gặp khi test Compressor trên điện thoại: thanh so sánh không kéo được. Tái hiện trên Pixel 7 giả lập (live): kéo thẳng ngang chạy 50 → 76, nhưng kéo hơi lệch xuống trước (như ngón cái thật) chỉ tới 53 vì `touch-pan-y` để trình duyệt nhận cử chỉ thành cuộn trang và hủy pointer.
- Sửa `ImagePreview.tsx` (dùng chung Compressor, Converter, bốn trang cặp chuyển đổi, HEIC/SVG/GIF): dải rộng 56 px quanh đường chia là `touch-action: none`, phần còn lại của ảnh vẫn cuộn trang và chạm để nhảy vạch.
- `tests/compressor.spec.ts`: ca thanh so sánh kiểm tra dải có `touch-action: none` (Chromium + WebKit) và, trên Chromium, kéo touch thật qua CDP lệch 14 px xuống trước khi sang ngang phải đưa vạch về ≤ 26%. Local: compressor, converter, conversions, HEIC: Chromium + WebKit 99 đạt, 3 bỏ qua. Cần thử lại trên điện thoại thật sau deploy.

## SEO theo Search Console, `.hif` và bài blog 3 — 23/11/2026

- `tests/heic.spec.ts`: ca mới, ô chọn file nhận `.hif`; HEIC đổi tên `camera.HIF` (không có MIME type) chuyển ra `camera.jpg` 320×240.
- `tests/blog.spec.ts`: ca mới cho `/blog/reduce-image-pixel-size/` (một H1, tiêu đề ≤ 65 ký tự, canonical; năm dung lượng và bản nén q16 hiện đúng trên trang, kể cả các số FAQ lặp lại; dung lượng giảm dần theo cỡ; bản nén không lớn hơn bản resize và PSNR thấp hơn; link tool trả 200; BlogPosting/FAQPage/BreadcrumbList). Thẻ "Latest guide" ở Home giờ là bài này; `lastmod` của bài định dạng ảnh lấy `updatedAt` 23/11 (từ 15/12/2026 là 14/12).
- `tests/blog.spec.ts` (16/12/2026): ca mới cho `/blog/remove-metadata-from-photos/` (một H1, tiêu đề ≤ 65 ký tự, canonical; dung lượng gốc, bản sạch, bản lưu lại và khối EXIF hiện đúng; bản sạch 0 trường, không vị trí, pixel giống hệt; nguồn Apple, Google, IPTC; link tool trả 200; BlogPosting/FAQPage/BreadcrumbList). Trang blog mỗi ngôn ngữ có 4 thẻ; thẻ "Latest guide" ở Home là bài này.
- `tests/blog.spec.ts` (18/12/2026): ca mới cho `/blog/webp-to-jpg/` (một H1, tiêu đề ≤ 65 ký tự; dung lượng WebP, JPG 90, JPG 80 hiện đúng; JPG lớn hơn WebP, PSNR JPG 90 lệch < 1 dB, logo mất kênh alpha; nguồn Google, Apple, Microsoft Store; link tool trả 200; trang WebP to JPG link về bài; BlogPosting/FAQPage/BreadcrumbList). Trang blog mỗi ngôn ngữ có 5 thẻ; "Latest guide" ở Home là bài này. `tests/conversions.spec.ts`: link hướng dẫn của trang WebP to JPG trỏ tới bài mới. `tests/localization.spec.ts`: sitemap 116 URL.
- 19/12/2026: `tests/heic.spec.ts` kiểm tra tiêu đề bước "How to convert HEIC to JPG" (EN, ES); `tests/rotator.spec.ts` kiểm tra FAQ đầu tiên ở /es/rotate-image/ là "¿Cómo girar una foto?"; `tests/conversions.spec.ts` kiểm tra link JPG to PNG dưới H1 trang Convert image (PT, EN).
- 20/12/2026: `tests/blog.spec.ts` theo tiêu đề mới của bài định dạng ảnh và lastmod 2026-12-20 trong sitemap; `tests/meme.spec.ts` H1 tiếng Pháp "Créer un meme en ligne"; `tests/compressor.spec.ts` kiểm tra FAQ đầu tiên của /pt-br/compress-image/ là "Como compactar uma imagem?".
- 21/12/2026: `tests/format-tools.spec.ts` kiểm tra FAQ đầu và tiêu đề bước của SVG to PNG (EN, PT); `tests/rotator.spec.ts` kiểm tra H1 /pt-br/rotate-image/.
- `tests/blog.spec.ts` (21/12/2026): ca mới cho `/blog/instagram-image-sizes/` (một H1, tiêu đề ≤ 65 ký tự; mỗi chiều cao là 1080 chia tỉ lệ và có trong bài; nguồn trợ giúp Instagram và Meta; link tool trả 200; BlogPosting/FAQPage/BreadcrumbList). Trang blog mỗi ngôn ngữ có 6 thẻ; "Latest guide" ở Home là bài này. `tests/localization.spec.ts`: sitemap 120 URL.
- 22/12/2026: `tests/heic.spec.ts` kiểm tra H2 "How to convert HEIC to JPG" và 3 H3 bước; `tests/crop.spec.ts` kiểm tra link tới bài Instagram từ /crop-image/ và /pt-br/resize-image/; `tests/format-tools.spec.ts` kiểm tra câu hỏi thứ hai ở /fr/svg-to-png/.
- 23/12/2026: `tests/seo-content.spec.ts` kiểm tra H1 /pt-br/remove-metadata/ và /pt-br/meme-generator/, tiêu đề /pt-br/jpg-to-png/ (≤ 65 ký tự); `tests/meme.spec.ts` H1 tiếng Pháp "Créer des memes en ligne".
- 23/12/2026 (blog lật ảnh): `tests/blog.spec.ts` kiểm tra bài lật ảnh (số đo, nguồn Apple/Google, link công cụ, schema), Home hiện bài mới nhất, 7 bài mỗi ngôn ngữ; `tests/localization.spec.ts` sitemap 124 trang; `tests/rotator.spec.ts` trang Xoay và lật liên kết tới bài theo ngôn ngữ.
- 23/12/2026 (rà nguyên tắc Google): `tests/rotator.spec.ts` H1 tiếng Bồ Đào Nha "Espelhar, girar e inverter imagem online".
- 24/12/2026: `tests/seo-content.spec.ts` H1 /pt-br/remove-metadata/ "Remover metadados de fotos".
- 25/12/2026: `tests/seo-content.spec.ts` kiểm tra tiêu đề và H1 trang cắt ảnh EN, ES, PT-BR (≤ 65 ký tự, không ghép từ đồng nghĩa).
- 26/12/2026: `tests/seo-content.spec.ts` kiểm tra H1 trang Ghép ảnh EN/PT, H1 xoay ảnh ES, mô tả trang chủ và Tools (≤ 160 ký tự, có Ghép ảnh và Làm mờ).
- 25/12/2026 (blog watermark): `tests/blog.spec.ts` kiểm tra bài watermark (số đo, nguồn Apple và Copyright Office, link công cụ, schema), Home hiện bài mới nhất, 8 bài mỗi ngôn ngữ; `tests/localization.spec.ts` sitemap 128 trang; `tests/watermark.spec.ts` trang Watermark liên kết tới bài theo ngôn ngữ.
- 17/12/2026: `tests/conversions.spec.ts` thêm `/jpg-to-png/` vào danh sách trang cặp (chuyển đổi thật, từ chối PNG, link Convert) và vào "Popular conversions"; `tests/localization.spec.ts` sitemap 112 URL (23 trang tool/thông tin và 5 trang blog mỗi ngôn ngữ).
- 18/12/2026: `tests/conversions.spec.ts` H1 mới "Convert PNG to JPG" và "Convertir WebP en JPG"; `tests/meme.spec.ts` H1 FR "Créer un mème en ligne".
- `tests/conversions.spec.ts`: ca mới, bốn trang cặp chuyển đổi đều có mục "About converting …" 4 ý với tiêu đề khác nhau; link hướng dẫn trỏ tới `/blog/image-file-formats/` và anchor có thật; trang FR có 4 ý nhưng không link blog. Local: conversions, SEO content, blog, localization: Chromium + WebKit 83 đạt, 1 bỏ qua; ca mới đạt trên cả hai.
- `tests/resize-percentage.spec.ts`: ca 50%/thập phân/200% đánh dấu `test.slow()` sau khi Firefox CI một lần vượt 30 s.
- Local: blog, HEIC, Resize, Resize %, SEO content, Convert, Home: Chromium + WebKit 117 đạt. Firefox không khởi động được trên máy này (57 ca lỗi khởi chạy trình duyệt), chạy trên CI.

## Sửa kéo khung Crop trên điện thoại — local 18/11/2026

- Lỗi chủ dự án báo: trên điện thoại không kéo/đổi cỡ được khung crop. Nguyên nhân tái hiện được: thao tác kéo bị huỷ khi cửa sổ đổi kích thước (thanh địa chỉ mobile ẩn/hiện); ngoài ra trình duyệt trong app có thể bỏ qua `touch-action` và cuộn trang thay vì kéo.
- Sửa `CropSelection.tsx`: không huỷ kéo khi resize, đo lại khung ảnh ở mỗi lần di chuyển; chặn cuộn/zoom bằng listener `touchstart`/`touchmove` không passive chỉ trên tay cầm và khung crop.
- Test mới trong `tests/crop.spec.ts` (Chromium, chạm qua CDP, đổi viewport giữa cú kéo): code cũ lệch 85 px, code mới đạt. Crop/inline rotation/interface: 82 đạt trên Chromium + WebKit. Chưa kiểm tra trên iPhone/Android thật.

## Screenshot Beautifier — deployed 19/11/2026 (release `ab44bbd`, CI run 44495929196: Chromium 278, Firefox 275, WebKit 275 passed; live check: beautifier download, batch compress ZIP, batch convert)

- `tests/screenshot.spec.ts` (9 ca): cỡ theo nền tảng chia nhóm (Instagram 4 cỡ, Story 1080×1920, chọn Facebook vuông vẫn giữ Facebook, file 1080×1080); chọn nền và bo góc nền trước khi có ảnh (nút Download bị khoá đến khi có ảnh), góc file tải trong suốt, cạnh đúng màu nền; ảnh 400×300 ra 458×358 với lề 8%, góc đúng màu nền đã chọn, tâm đúng màu ảnh, không request ra ngoài; nền Mesh 2 có vệt sáng #ff2d78 đúng tâm trong file tải; cỡ X 1600×900 có thanh tiêu đề macOS ở đúng vị trí và cảnh báo phóng to 2,3×; nền trong suốt giữ alpha 0 ở PNG, thành trắng ở JPG; dán bằng bàn phím và Copy ra clipboard đúng kích thước (chỉ Chromium); FR dịch nhãn và từ chối nhiều file; có trên Home và sitemap.

## Convert mở mọi định dạng — deployed 19/11/2026 (release `ab44bbd`, CI run 44495929196: Chromium 278, Firefox 275, WebKit 275 passed; live check: beautifier download, batch compress ZIP, batch convert)

- `tests/convert-any.spec.ts` (6 ca): HEIC → JPG 320×240 không request ra ngoài, không có menu xoay; SVG 2× → PNG 200×100 giữ alpha; SVG trỏ ảnh ngoài bị từ chối và không tải; GIF động báo 3 khung → JPG 40×30; BMP → PNG 48×32; FR liệt kê đủ định dạng khi file không hỗ trợ; trang PNG→JPG chỉ sang Convert khi nhận SVG.
- Convert nhiều ảnh (3 ca): HEIC + SVG + GIF + BMP + JPG → JPG, ZIP đúng tên/thứ tự, JPG giữ nguyên byte, kích thước từng ảnh đúng; đổi sang PNG xoá kết quả và chạy lại; thêm ảnh từ chế độ một ảnh giữ định dạng đã chọn; trang PNG→JPG thả nhiều file được chỉ sang Convert. Helper đọc ZIP chuyển vào `tests/image-fixtures.ts`.

## Nén nhiều ảnh — deployed 19/11/2026 (release `ab44bbd`, CI run 44495929196: Chromium 278, Firefox 275, WebKit 275 passed; live check: beautifier download, batch compress ZIP, batch convert)

- `tests/compress-batch.spec.ts` (5 ca): JPG + PNG + WebP + file hỏng + file trùng tên → 4/5 sẵn sàng, file hỏng báo lỗi riêng; ZIP đọc lại bằng Node, kiểm CRC từng entry, tên trùng thành " (2)", JPG/WebP giữ kích thước; tải từng file; không request ra ngoài. FR: tiêu đề, trạng thái, tên ZIP/tệp. Dừng giữa chừng giữ ảnh đã xong và ZIP chỉ chứa chúng; đổi chất lượng rồi chạy lại đủ 4. 21 ảnh bị từ chối. Reset quay về ô chọn ảnh.
- Thêm 2 ca: ô chọn trống hiện giới hạn và input `multiple`; thêm ảnh từ chế độ một ảnh (giữ chất lượng 55%) rồi thêm tiếp vào danh sách, ZIP đủ 4 file theo thứ tự. Test chung đổi nhãn nút sang regex vì Compressor dùng "Select images".
- Giới hạn 200 MB không có test tự động (cần tạo >200 MB trong trình duyệt); kiểm bằng code review.

## SVG → PNG và GIF/BMP → JPG — local 18/11/2026

- `tests/format-tools.spec.ts` (16 ca): SVG EN/FR vẽ lại ở 2× (200×100) giữ alpha và màu đúng; JPG nhận màu nền; viewBox không có width/height; width vượt 16.383 bị chặn; từ chối ảnh ngoài, CSS `@import`, `foreignObject`, không kích thước, file không phải SVG mà không phát sinh request ra ngoài; script/`onload` không chạy. GIF động EN/FR hiện thông báo 3 khung và xuất 40×30; GIF tĩnh giữ alpha khi ra PNG; BMP ra JPG đúng kích thước và màu; file khác bị từ chối; Converter liên kết tới hai tool, sitemap có 4 URL mới.
- File mẫu: `tests/fixtures/animated.gif`, `still.gif`, `photo.bmp` (tạo bằng ffmpeg/sharp); SVG được tạo trong test.
- Kết quả: Chromium và WebKit đạt cùng `heic.spec.ts` (HEIC chuyển sang workspace dùng chung). Firefox chỉ chạy được trên CI.

## Blog — local 17/11/2026

- [x] `pnpm validate` đạt (891 message EN/FR, 38 trang).
- [x] `tests/blog.spec.ts`: 9 ca × Chromium/WebKit đạt. Kiểm tra: title ≤ 65 ký tự, description 100–160, canonical, `og:type=article`, `article:published_time`, ảnh chia sẻ tuyệt đối tải được và là PNG 1200×630; JSON-LD có BlogPosting/BreadcrumbList/FAQPage và FAQ khớp từng câu hỏi hiển thị; số dung lượng trong bài khớp `measurements.json` và kết luận (WebP < JPG < PNG) vẫn đúng; 19 ảnh đều có alt, width/height và `naturalWidth > 0` sau khi cuộn; ảnh đầu `fetchpriority=high`, không lazy; mọi link mục lục trỏ tới đúng một heading; không tràn ngang ở 1440/390/320 px; bảng nằm trong vùng cuộn có thể focus; link nội bộ trả 200; link nguồn có `noopener`; Blog hiện ở header/footer/Home EN, không ở FR; sitemap và llms.txt có bài.
- [x] Hồi quy chọn lọc Chromium/WebKit sau khi đổi Header/Footer/Home/BaseLayout/ToolLayout: interface, seo-content, localization, localization-interactions, conversions, heic: 137 đạt, 1 skip có điều kiện. Cập nhật số URL sitemap 34 → 36.
- [x] URL nguồn: 9/10 trả 200 (Google ×3, Chrome, web.dev ×2, Can I use ×3). `w3.org/TR/png/` trả 403 cho mọi trình tải tự động nên chưa xác minh.
- [ ] Toàn bộ suite Chromium và Firefox/WebKit đầy đủ chạy ở CI khi push. Chưa thử đọc bài trên thiết bị thật và bằng screen reader.

## HEIC → JPG/PNG — production 16/11/2026

- [x] `pnpm format` và `pnpm validate` đạt (746 message EN/FR, 8 dictionary theo tool, build 28 trang).
- [x] `pnpm test:e2e tests/heic.spec.ts --project=chromium --project=webkit`: **10/10 đạt**. Fixture `tests/fixtures/sample.heic` 320×240 do `sips` của macOS mã hoá. Kiểm tra: JPG/PNG tải thật đúng signature, kích thước và tên file ở EN/FR; đổi định dạng xoá download cũ; reset trả focus; file JPG (kể cả đổi tên thành `.heic`) bị từ chối; file HEIC hỏng báo lỗi giải mã, không có download; không lỗi JS, không request ngoài GET.
- [x] Hồi quy chọn lọc Chromium/WebKit sau khi sửa `encodeImage`/`ImageFileWorkspace`: interface, seo-content, localization, localization-interactions, converter, compressor, rotator, watermark và ca header của meme đều đạt (2 skip có điều kiện cũ). Đã cập nhật số tool 7 → 8 và sitemap 24 → 26 trong test.
- Chromium dùng nhánh libheif trong worker; WebKit của Playwright có thể dùng nhánh giải mã sẵn của trình duyệt. Mobile 390 px bản FR không tràn ngang.
- [x] Release `1a554bc`, [CI main](https://github.com/dinhtintran/imagefold/actions/runs/43844075755): lượt đầu WebKit fail `resize-percentage.spec.ts:58` (en) vì **Test timeout of 30000ms exceeded**, không phải sai kết quả; job WebKit chậm 18,6 phút so với Firefox 13,8 phút. Local WebKit `--repeat-each=5` cho ca này: 10/10 đạt, ~9,5 s mỗi lần. Chạy lại job fail: WebKit 213 đạt/2 skip. Tổng **640 đạt, 5 skip, 0 lỗi** sau rerun; deploy thành công, version `d10f92d6-44f8-47f3-9b90-fb30bf3931a6`.
- [x] Live: 26/26 trang EN/FR đạt status/H1/canonical/noindex; sitemap 26 URL; 404 EN/FR; HEIC → JPG (EN) và → PNG (FR) tải thật trên Chromium/WebKit, 320×240, signature đúng, 0 lỗi JS, 0 request ngoài GET, chỉ host `imagefold.site`. Analytics bị chặn trong lượt kiểm tra.
- [ ] Firefox chưa chạy được ở local (sandbox profile); đã đạt trên CI. Chưa có ảnh iPhone thật: xoay `irot`, HDR, Live Photo, 48 MP và bộ nhớ trên điện thoại vẫn cần UAT.

## Resize theo phần trăm — production 16/11/2026

- [x] `pnpm format` và `pnpm validate` đạt sau thêm mode EN/FR, xử lý/validation, helper encode và metadata/help.
- [x] `pnpm test:e2e tests/resize-percentage.spec.ts tests/resizer.spec.ts tests/interface.spec.ts tests/localization.spec.ts tests/seo-content.spec.ts`: **171/171 đạt, 0 skip, 0 lỗi** (6,8 phút), mỗi engine Chromium/Firefox/WebKit 57 ca; 45 ca phần trăm mới.
- [x] `pnpm test:e2e tests/inline-rotation.spec.ts --grep resiz`: **15/15 đạt**, đủ ba engine; gồm target axes, source orientation, đổi ảnh trong lúc xoay và late-focus nhập dimensions. Không tăng timeout/retry hoặc skip.
- Lượt đầu 27/28 Chromium đạt; lỗi còn lại là overflow Pháp khi font 200% ở 390 px. Chẩn đoán xác định header nav, từ dài ở H1/H3/Other tools/footer. Đã sửa min-width/padding header và wrap tại ToolLayout/footer, giữ nguyên nội dung/JS. Bản cuối kiểm tra 200% text EN/FR đều đạt; xem ảnh desktop 1440/mobile 390, không tràn ngang. Đây là regression chọn lọc trước release; toàn bộ suite CI đã đạt khi phát hành như bên dưới.
- 100% PNG so sánh toàn bộ RGBA giữ nguyên nguồn; 100% JPG áp EXIF orientation và bỏ tag. WebP không có encoder phải hiện lỗi, không đổi sang PNG giả nhãn. Source 20 MP preview nhỏ nhưng output 50% là 2500×2000 thật.
- Phần trăm: số dương với tối đa hai số thập phân (cả chấm/phẩy), `Math.round` từng cạnh tối thiểu 1 px. 100% thật sự re-encode cùng kích thước; kiểm chứng PNG giữ nguyên toàn bộ RGBA và alpha. Mode Pixels vẫn chặn no-op như trước.
- Kiểm tra mới bao gồm chuỗi 50% → 12,5% → 200% → 50.25% → 12.50% từ ảnh 641×479, không co theo kết quả trước; bytes/signature/dimensions/tên file thật và không upload. Nhập sai/giới hạn/giá trị cực lớn không được encode; ảnh 20 MP ở 200% bị chặn vì vượt 64 MP, còn 50% tải thật 2500×2000. Xoay/EXIF, đổi mode/draft/lock, stale download, reset khi encode, encoder không hỗ trợ, keyboard và bố cục 320–1440 px/200% text.
- [x] Release `5138eab` trên main/develop, [CI main](https://github.com/dinhtintran/imagefold/actions/runs/43806214242) thành công: Chromium 209 đạt/1 skip, Firefox và WebKit mỗi engine 208 đạt/2 skip. Tổng **625 đạt, 5 skip, 0 lỗi**; cả 45 ca phần trăm mới đạt. Skip cũ: ba fixture ảnh cá nhân thiếu `IMAGEFOLD_TEST_PHOTO`, hai ca CDP touch chỉ chạy Chromium; không retry/bypass. CI develop cũng thành công, không deploy theo thiết kế.
- [x] Cloudflare Worker `imagefold`, version `6862635c-3f71-462c-a8b2-18c4d0cda0ac`. Live `/resize-image/` và `/fr/resize-image/`: HTTP 200, lang/H1/canonical đúng; tám file PNG tải thật từ nguồn 641×479 ở 50% → 321×240, 12,5% → 80×60, 100% → 641×479, 200% → 1282×958; kiểm signature và decode kích thước. Mobile 390 px không tràn, không lỗi JS/upload ảnh; Home EN/FR, robots/llms/sitemap index trả 200, sitemap 24 URL. Analytics bị chặn trong browser kiểm tra. Mốc rollback trước: version `f3400f5e-5509-475b-a8fb-ce068a0bc396`, release `1ae7ca1`.
- [ ] User UAT/thiết bị thật và đánh giá bản ngữ vẫn chờ; phát hành không thay cho xác nhận người dùng.

## Phát hành Meme và footer — production 16/11/2026

- Commit ứng dụng `1ae7ca1`, [CI main](https://github.com/dinhtintran/imagefold/actions/runs/43740777134) thành công: Chromium **194 đạt / 1 skip**, Firefox và WebKit mỗi engine **193 đạt / 2 skip**; tổng **580 đạt, 5 skip, 0 lỗi**. Không retry hoặc bypass. Các ca mới Meme/bố cục đều đạt đủ 138; skip gồm 3 ca ảnh cá nhân cần `IMAGEFOLD_TEST_PHOTO` và 2 ca CDP touch chỉ dành cho Chromium, đã có trước thay đổi này.
- Cloudflare deploy thành công, Worker `imagefold`, version `f3400f5e-5509-475b-a8fb-ce068a0bc396`; cả `main`/`develop` đã nhận commit. Bản khỏe trước là `bd233bd`, Cloudflare version `2aadd005-daf5-4d9e-ac3a-68cabe1929fd`; giữ làm mốc rollback nếu cần.
- Live browser/API request trên `https://imagefold.site`: **24 URL indexable** trả 200, một H1, canonical đúng, lang đúng và đủ EN/FR/x-default. Sitemap có 24 URL; robots, llms, favicon và cả hai OG trả 200. URL lỗi EN/FR trả 404/noindex và HTML đúng ngôn ngữ.
- **60 asset** của 30 template trả 200, đúng MIME và JPEG header. Home EN/FR có đủ bảy card; Facebook đúng page, icon SVG, mở tab mới; footer không tràn ngang ở 320 px.
- **8 download thật** đã giải mã: Compressor JPG 600×400; Converter JPG 600×400; Resizer PNG 300×200; Cropper PNG 300×200; Rotate PNG 400×600; Watermark PNG 600×400; Meme Drake EN JPG 1200×1200; Meme Gru FR JPG 700×449. Ô nhập template lần lượt đúng 2/4; huỷ đổi tiếng giữ caption. Không lỗi JS hoặc request upload ảnh. Chặn telemetry trong browser kiểm tra để không gửi lượt test vào GA4; không suy diễn số analytics từ kiểm tra này.
- `pnpm format`, `pnpm validate`, diff check đạt trước release; không thêm source thay đổi sau commit ứng dụng. Các mục local ngày 15/11 bên dưới là lịch sử triển khai, nay đã được phát hành; UAT/thiết bị thật và đánh giá bản ngữ vẫn cần người dùng xác nhận.

## Vị trí chữ riêng cho từng meme — local 15/11/2026

- [x] Đối chiếu ảnh gốc 26 mẫu; render contact sheet có caption thật cho cả 26, xem lại toàn bộ. Sau lượt đầu, sửa fitter để không cắt ngang từ thường hoặc co quá nhỏ, và giữ mixed case ở Mocking SpongeBob. Cấu hình/số vùng trong backlog D3-38; bốn artwork cũ giữ kiểu cổ điển.
- [x] `pnpm format` / `pnpm validate` đạt sau triển khai. Processing không import React/config/i18n; UI chỉ truyền caption/rect/style, không dựng thuật toán trong component.
- [x] `pnpm test:e2e tests/meme-layouts.spec.ts tests/meme.spec.ts`: **138/138 đạt, 0 skip, 0 lỗi** (3,8 phút), mỗi engine Chromium/Firefox/WebKit 46 ca. Bao gồm 87 ca bố cục (29/engine) và 51 ca Meme cũ. Sau cùng chỉ chỉnh copy/guide để badge nằm ngoài chữ; kiểm tra SEO và luồng preset chọn lọc sau build cuối: **15/15 đạt**, không skip. Validate cuối đạt; đã xem desktop/mobile 320 px cho editor Pháp 5 ô, không tràn ngang.
- `meme-layouts.spec.ts`: 26 ca theo mẫu, mỗi ca nhập lần lượt mọi vùng và kiểm tra từng pixel thay đổi nằm trong đúng vùng đó (kể cả chữ nghiêng); số ô đúng và focus guide khớp index. Kiểm tra label Pháp, đổi 5→1 vùng, không dùng caption bị ẩn để bật Create, đổi màu thật, chuyển sang ảnh riêng/reset, mixed case và từ dài/có dấu. Fixture PNG từ Drake được đổi cỡ 600×600 trong test để so khớp toàn bộ RGBA preview/file, và chứng minh nửa trái không đổi; export JPG Drake gốc 1200×1200 vẫn có ở test gallery cũ.
- Kiểm tra pixel chạy ngay trong browser, chỉ trả số sai lệch; không giảm độ phủ pixel. Lượt harness đầu truyền mảng RGBA lớn qua protocol chậm (Drake gần 30 giây), đã dừng chủ động và thay bằng so sánh trong browser; không tăng timeout/retry/skip. Lượt Chromium trước sửa fitter đạt 45/45; lượt cuối có thêm mixed-case/long-caption nên là 46 ca/engine.
- Hướng dẫn/description/schema text/Home/llms đã đổi theo vùng chữ, không còn nói mọi template dùng top/bottom. Khung/số đánh dấu là DOM-only, không xuất vào file. Ảnh và caption của người dùng không bị tải lên server.
- [ ] User UAT, bàn phím/mobile/thiết bị thật; đã commit/deploy 16/11, xem mục phát hành phía trên. Các kết quả gallery đời trước bên dưới là lịch sử, không thay cho lượt mới.

## Thư viện Meme mở rộng — local 15/11/2026

- [x] Thêm đủ 26 mẫu theo danh sách chủ dự án; tổng 30. Đã kiểm tra contact sheet đúng template và giải mã toàn bộ JPEG gốc/thumbnail. Không cắt panel trong thumbnail, không dùng hotlink hoặc runtime API.
- [x] `pnpm format` + `pnpm validate` đạt sau thay đổi. Search/count/no-result EN/FR, gallery cuộn giới hạn 384 px; tên meme chuẩn giữ nguyên cả hai locale.
- [x] `pnpm test:e2e tests/meme.spec.ts`: **51/51 đạt, 0 skip, 0 lỗi** (2,7 phút), mỗi engine Chromium/Firefox/WebKit 17 ca. Sau chỉnh chiều cao thumbnail responsive, chạy lại riêng 9 ca asset/search/layout EN/FR trên cả ba engine: **9/9 đạt**. Sửa câu đếm Pháp để không dùng số ít với danh từ số nhiều, rồi validate/build cuối đạt.
- Kiểm tra mới: 26 tên trong danh sách, 52 asset JPEG giải mã đúng MIME/header/kích thước; search hoa thường/apostrophe cong, zero-result recovery, đổi template giữ caption, xuất Drake JPG 1200×1200, thumbnail contain và không tràn ở 320 px. Các ca xử lý ảnh/lỗi/SEO Meme cũ vẫn chạy.
- Sau đó đã có yêu cầu và triển khai vùng chữ theo từng template ở mục trên; giới hạn hai caption ở thời điểm lượt gallery này đã được thay thế. Các con số QA phía dưới là lượt trước khi mở rộng gallery.
- [ ] User UAT; đã commit/deploy 16/11, xem mục phát hành phía trên.

## Meme Generator — local 15/11/2026

Phạm vi: tool mới EN/FR, template cục bộ, navigation/Home và metadata liên quan. Chưa commit/deploy; bằng chứng production bên dưới vẫn thuộc release sáu tool.

```sh
pnpm format
pnpm validate
pnpm test:e2e tests/meme.spec.ts tests/interface.spec.ts tests/seo-content.spec.ts tests/localization.spec.ts
```

- [x] `pnpm validate`: kiểm tra bản dịch, type check, lint, format và build đạt. Hai trang Meme mới làm sitemap local có 24 URL indexable (26 HTML gồm hai 404).
- [x] Regression chọn lọc **129/129 đạt, 0 skip, 0 lỗi** (5,4 phút): mỗi engine Chromium/Firefox/WebKit 43 ca, trong đó 14 ca Meme (42 ca Meme tổng cộng). Không tăng timeout/retry hoặc bỏ qua ca lỗi. Sau kiểm tra, bổ sung semantic `role="img"` cho canvas preview và kiểm tra build cuối.
- Meme có 14 ca/engine: PNG overlay EN/FR, so sánh toàn bộ RGBA preview/file xuất, dải trắng giữ nguyên từng pixel nguồn và alpha; JPEG/WebP đúng signature/MIME hoặc lỗi encoder rõ ràng; bốn template same-origin, lỗi fetch, selection race và reset về workspace trống; input không hợp lệ, caption rỗng/tiny image, từ dài/line break/dấu Việt/Pháp/emoji; style, encoder lỗi và reset khi save; font lỗi/retry; ảnh 20 MP; giới hạn chiều cao sau thêm dải trắng và phục hồi về overlay.
- Navigation/SEO/locale: Home đủ bảy card Available, menu More tools native mở/Escape, không tràn ngang 320/390/768/1024/1440 px, footer guard EN/FR giữ caption khi huỷ, SSR không JS, breadcrumb/app schema/canonical/hreflang và sitemap. Các regression sáu workspace cũ tiếp tục tải ảnh thật, không upload ảnh.
- Đã kiểm tra ảnh chụp empty/editor desktop và mobile EN/FR; hai ảnh OG mới đủ bảy icon. Preview có giới hạn 1.200 px, file xuất giữ full resolution; emoji/glyph phụ thuộc máy, không cam kết pixel-identical giữa các hệ điều hành. Test so sánh preview/output trong cùng engine.
- Lượt đầu phát hiện trạng thái preview cũ trong khoảng giữa React render và effect: đã theo dõi image/settings đã vẽ để `aria-busy` không báo ready sớm. Font lỗi có retry thật, không làm mất caption. Audit accessibility sửa label cỡ chữ/quality: `<output>` nằm trong label làm slider mất tên, đã liên kết `htmlFor`/`id` rõ ràng. Assertion noscript chuyển sang phần tử con vì Playwright bỏ text của chính `<noscript>`; nội dung có thật trong HTML không JS.
- Fixture `tests/fixtures/meme-source.webp`: WebP thật 320×240 tạo từ Canvas (màu phẳng, không ảnh người dùng), để kiểm tra đúng lỗi native WebP encoder khi engine chỉ hỗ trợ decode. Fixture 20 MP/ảnh cao được tạo trong test bằng Canvas, không lưu thêm ảnh lớn vào repo.
- [ ] User UAT: nhập caption thật, test bàn phím/mobile/emoji trên máy đang dùng; xác nhận chất lượng và UX.
- [x] Chủ dự án đã yêu cầu và commit/deploy/live check hoàn tất 16/11; xem mục phát hành phía trên. Kiểm tra thiết bị thật vẫn riêng. Đây là regression chọn lọc, chưa chạy lại toàn bộ suite cũ.

## Phát hành tiếng Pháp — production 15/11/2026

Commit `36b265c` đã đẩy lên main/develop theo yêu cầu. [CI main](https://github.com/dinhtintran/imagefold/actions/runs/43684640698) có Chromium/Firefox đạt; WebKit bị runner shutdown, deploy chưa chạy. [CI develop](https://github.com/dinhtintran/imagefold/actions/runs/43684640712) phát hiện một race focus trong Resizer: sau xoay/lật liên tiếp, RAF trả focus có thể chạy giữa focus và nhập width, giữ nguyên kích thước và làm Resize disabled. Trace xác nhận hai thao tác menu đã hoàn tất; không phải lỗi xử lý pixel.

Đã thêm guard tôn trọng control người dùng vừa chuyển sang, vẫn cho Compressor trả focus sau download tự động. Regression giữ riêng RAF trả focus, focus vào Width trước khi nhả callback và kiểm chứng nhập 30×40 rồi tải ảnh thật. Không tăng timeout/retry hoặc skip. Bản sửa `bd233bd` đã qua validate và 93/93 regression local, sau đó qua toàn bộ CI và deploy như dưới đây.

### Kết quả phát hành đã xác minh

- [CI main thành công](https://github.com/dinhtintran/imagefold/actions/runs/43685828144), commit `bd233bd`: Chromium **148 đạt / 1 skip**, Firefox và WebKit mỗi engine **147 đạt / 2 skip**. Tổng **442 đạt, 5 skip, 0 lỗi**; không retry test hoặc bỏ qua ca dịch/focus. Skip do fixture ảnh riêng và CDP touch như trước. Validate/build và dry-run Cloudflare đạt; deploy tự động sau ba job.
- Cloudflare version **`2aadd005-daf5-4d9e-ac3a-68cabe1929fd`**, custom domain `imagefold.site`. Không deploy hai lượt `36b265c` bị chặn ở trên.
- Browser live: 11 EN + 11 FR đều HTTP 200, một H1, không noindex, canonical riêng, đủ en/fr/x-default reciprocal và ảnh OG đúng locale. Sitemap có 22 URL. Robots, llms, sitemap index và OG FR trả 200. URL lỗi EN/FR trả 404 và HTML đúng ngôn ngữ/noindex.
- **12 download thật**, kết quả EN và FR cùng MIME/dimensions/bytes: Compress JPG 320×240 / 48.824 byte; Convert JPG 320×240 / 63.221 byte; Resize PNG 160×120 / 54.618 byte; Crop PNG 100×80 / 22.856 byte; Rotate PNG 240×320 / 241.161 byte; Watermark PNG 320×240 / 217.925 byte. Filename theo locale đúng; Watermark có 979 pixel thay đổi so với source ở cả hai bản. Đã decode file thực và kiểm magic bytes, không chỉ kiểm link.
- Footer live: cancel đổi ngôn ngữ giữ ảnh nguồn, confirm sang đúng trang EN và bắt đầu phiên mới; mobile Home FR 390 px không overflow. Không runtime error/request upload. Chặn GTM/GA/Cloudflare RUM collection trong browser smoke; không xác minh dashboard analytics.
- Evidence tạm: `/private/tmp/imagefold-french-live-results.json`, screenshot `/private/tmp/imagefold-french-live-mobile.png`. Thiết bị thật, biên tập viên bản ngữ và Google recrawl/indexing vẫn chưa xác minh.

## Tiếng Pháp toàn site — 15/11/2026, local chưa deploy

Phạm vi: English + Français cho 11 trang mỗi bản và sáu workspace, cùng 404 Pháp. Bản production vẫn là release EN `7ea8032`; chưa commit/deploy phần i18n.

- Từ điển có **544 key EN/FR**, gồm 34 issue xử lý ảnh và 11 template có tham số có tên. `check:i18n` chạy trong validate/CI: đối chiếu key/placeholder, allowlist chuỗi giống nhau, TypeScript AST cho markup/aria/placeholder hardcode và manifest message từng tool. Probe xóa `download` ở FR bị từ chối; probe thiếu `{ format }` bị TypeScript từ chối. Đã khôi phục đầy đủ sau probe.
- 11 cặp trang được kiểm tra với JavaScript tắt: nội dung Pháp có sẵn trong HTML, một H1, canonical riêng, reciprocal EN/FR/x-default và OG/X Pháp. Breadcrumb và WebApplication khớp locale; sitemap đúng 22 URL. 404 và asset không nằm trong sitemap.
- Sáu file tải thật ở FR: JPEG nén; PNG → JPG; resize 600×400 → 300×200; crop 300×200; rotate 600×400 → 400×600; text/logo watermark 600×400. Kiểm tra MIME/dimensions, suffix, chữ người dùng, thông báo/accessibility và không có request upload. PNG original fallback giữ byte gốc; tên hiển thị/thuộc tính download giữ tên nguồn, kiểm tra suggested filename chuẩn hóa NFC vì WebKit/macOS có thể trả Unicode NFD.
- Lỗi FR có fixture: file giả/rỗng/hỏng/quá 25 Mio/quá cạnh, PNG 16-bit/APNG/WebP động; input số thập phân/exponent/âm/0; encoder null/sai MIME và exception browser không rõ loại; logo không hợp lệ rồi hồi phục. Các failure code khác được rà mapping/key và giữ hồi quy EN của library dùng chung; không gọi đây là force mọi nhánh hiếm của mọi tool ở FR.
- Footer: đổi đúng cả 11 cặp, link native khi JS tắt, mở/đóng bằng phím và Escape; cảnh báo inline khi còn ảnh, cancel giữ download/result, reset xong đi thẳng; Ctrl/Cmd mở tab mới giữ phiên nguồn. Chỉ giữ query `utm_source/medium/campaign/content/term` và hash của phần static tồn tại; bỏ query khác và hash không tồn tại. Không cookie, localStorage, upload hay tự chuyển locale.
- Rà ảnh mobile sáu tool, Home/OG: 320/390/768/1024/1440 px không overflow; tăng font 200% ở 640 px, reflow 320 px tương đương viewport 1280 px ở zoom 400%. Đây là viewport/font emulation, không phải điện thoại thật hoặc OS zoom UAT. Đã sửa thẻ Home co giãn với chữ Pháp dài, placeholder Watermark và accessible name của selector.
- Đã sửa race focus tại input rotation: đợi trigger hết disabled sau đọc/nén rồi mới trả focus, tránh tự nén giành focus sang Download. Có regression riêng cho cả EN và FR trên bốn tool, cùng suite inline rotation kiểm pixel, settings và cleanup.
- Lighthouse 13.6.0 trên build local `/fr/`: **SEO 100, Accessibility 100**; audit label-content-name-mismatch cũng đạt sau sửa tên selector. Không warning. Báo cáo tạm `/private/tmp/imagefold-fr-final-lighthouse.json`. Không có số Performance/CWV mới.
- Kiểm tra bundle Compressor FR: chỉ tải Compressor + shared React/image modules, không tải workspace khác; props khoảng 9,4 KB, không có legal/Home dictionary hoặc message EN. Không thấy nội dung legal dài trong client JS. 22 link EN/FR trong llms trả 200 trên build local.
- Wrangler local tại `localhost:4340`: URL lỗi ngoài prefix trả **404 / lang=en / noindex**, dưới `/fr/` trả **404 / lang=fr / noindex**; cả hai không có head alternate. `dist/fr/404.html` được copy từ Astro view sau build, không thêm SSR/Worker xử lý ảnh.

**Kết quả browser cuối:** **138/138 đạt**, 46 ca mỗi engine Chromium/Firefox/WebKit, không skip/retry. Gồm toàn bộ `localization`, `localization-interactions` và `inline-rotation` trên build sau sửa focus. Lượt rộng trước đó: 396 đạt, 5 skip theo fixture/CDP cũ, một assertion dùng dictionary mới với HTML build cũ; không gọi lượt đó là full suite xanh. Lượt chọn lọc tiếp phát hiện race focus và hai vấn đề helper test: tab nền không phát `page.popup`, WebKit/macOS trả tên Unicode NFD. Đã sửa product/helper theo nguyên nhân, không tăng retry hoặc skip ca dịch.

Lệnh lượt cuối: `pnpm test:e2e tests/localization-interactions.spec.ts tests/localization.spec.ts tests/inline-rotation.spec.ts`. Các ca watermark pixel/alpha/font/large image và SEO Home/breadcrumb đã chạy ở lượt chọn lọc trước; các ca đó đều đạt cả ba engine. Những lần fail helper/mixed build được phân biệt với product bug ở trên.

**Còn chờ:** chủ dự án đọc/test UX và chất lượng dịch, thiết bị thật/screenreader thật; commit/deploy khi được yêu cầu, smoke production EN/FR và Google recrawl/indexing. Rà tiếng Pháp bằng glossary và đọc nội dung/screenshot trong phiên làm việc; chưa có xác nhận của biên tập viên bản ngữ.

## SEO Home và breadcrumb — 15/11/2026, local chưa deploy

Phạm vi: nội dung Home, description Compressor/Converter và breadcrumb/schema sáu tool. Không thay thuật toán xử lý ảnh. Kiểm tra bản production build tại `127.0.0.1:4335`, Playwright phục vụ build tại `127.0.0.1:4333`.

- `pnpm format` và `pnpm validate` đạt. Bổ sung ba ca SEO tích hợp tại `tests/seo-content.spec.ts`; cùng các ca Home/help/menu xoay liên quan, **27/27 đạt**, 9 ca mỗi engine Chromium/Firefox/WebKit, không skip. Không gọi đây là lượt chạy lại toàn bộ suite.
- JavaScript tắt: Home vẫn có đầy đủ HTML hướng dẫn/FAQ, sáu link tool; native details mở/đóng bằng bàn phím/click. Home không có React island. Hero và sáu tool vẫn đứng trước hướng dẫn. Main textContent khoảng 753 từ, riêng hướng dẫn 661 từ; đếm theo khoảng trắng, không dùng làm ngưỡng ranking.
- Sáu tool: breadcrumb visible khớp `BreadcrumbList` trong JSON-LD graph (ba ListItem vị trí 1–3, URL absolute đúng canonical/trailing slash), vẫn có một WebApplication. Description, OG/X description đồng bộ. Compressor 151, Converter 150 ký tự.
- Không overflow tại 320/390/768/1440 px, kể cả mở hết details trên Home; đã xem screenshot Home desktop và breadcrumb Watermark mobile. Các ca menu xoay vẫn đạt sau thay đổi vị trí workspace.
- Lighthouse 13.6.0, Chrome 158, local Home: **SEO 100, Accessibility 100**, không runtime error/run warning. Chỉ đo hai category này; không có số Performance/CWV mới. Báo cáo tạm `/private/tmp/imagefold-seo-content-lighthouse.json`; automated a11y không thay UAT.
- Không chạy Google Rich Results Test cho source chưa deploy; JSON-LD được kiểm tra trong browser. Google hiển thị breadcrumb/rich results, crawl và index vẫn cần theo dõi sau phát hành. GSC do chủ dự án xác nhận hoàn tất thao tác, không phải agent truy cập/xác minh dashboard.

Lệnh kiểm tra chọn lọc: `pnpm test:e2e tests/seo-content.spec.ts tests/interface.spec.ts tests/inline-rotation.spec.ts --grep 'home|breadcrumb|tool help|compact popover'`.

## Release Rotate, Watermark và SEO — production 15/11/2026

- Commit ứng dụng `7ea8032`, [CI main thành công](https://github.com/dinhtintran/imagefold/actions/runs/43632491168): Chromium 114 đạt / 1 skip, Firefox và WebKit mỗi engine 113 đạt / 2 skip. Tổng **340 đạt, 5 skip, 0 lỗi**. Validate/build và dry-run Cloudflare đều đạt; Deploy production thành công tự động.
- Cloudflare version **`c1a0bba9-32e8-4893-8a9b-fd49ff87b9d0`**. Source gồm SEO/sharing, Rotate/Flip, input Rotate bốn tool cũ và Watermark. Lượt `29d7368` không deploy do WebKit phát hiện menu đóng sớm; đã sửa geometry guard và lifecycle listener, không retry/bỏ qua lỗi. Regression menu bổ sung đạt 12/12 local trước CI đầy đủ.
- Live browser check 11 trang indexable: HTTP 200, một H1, canonical production đúng, không noindex, OG image tuyệt đối đúng URL, JSON-LD parse hợp lệ. Home có sáu tool Available. Robots, hai sitemap và OG PNG trả 200, sitemap đủ 11 URL và hai tool mới; route không có thật trả 404.
- Sáu download thật trên production: Compress JPG 320×240 (48.824 byte, nhỏ hơn input), Convert PNG 240×320 sau inline rotate (259.124 byte), Resize JPG 160×120 (12.676 byte), Crop PNG 100×80 (22.856 byte), Rotate PNG 240×320 (241.161 byte), Watermark PNG 320×240 (217.915 byte). Đã decode, kiểm tra magic bytes/dimensions và pixel chữ Watermark khác source thật; không chỉ kiểm tra link tồn tại.
- Không ghi nhận request upload ảnh hoặc lỗi JavaScript. Watermark không overflow tại 320/1440 px. Requests thu thập GA/Cloudflare RUM bị chặn trước khi gửi trong browser check; không xác minh dashboard analytics. Không xác nhận Google đã recrawl, social cache đã refresh hoặc rich result xuất hiện.
- Người dùng kiểm tra UX/chất lượng và Safari iOS/Android trên thiết bị thật vẫn **chưa hoàn thành**. Các mục local bên dưới là bằng chứng trước phát hành, không phải trạng thái production hiện tại.

## Kiểm chứng phát hành SEO — 14/11/2026

[Pipeline main](https://github.com/dinhtintran/imagefold/actions/runs/43546034775), commit `ab5f4f6`: Chromium 67 đạt/1 bỏ qua, Firefox và WebKit mỗi engine 66 đạt/2 bỏ qua. Tổng 199 đạt, 5 bỏ qua theo cấu hình fixture/touch hiện có, không lỗi. Validate và dry-run Cloudflare đều đạt; deploy version `d295e3f4-99d7-4637-9b84-bf4538e131e7` thành công.

Live HTTP kiểm chứng sáu route indexable trả 200 và canonical đúng; favicon `/favicon.png` là PNG 96×96, apple-touch-icon là PNG 180×180; title mới và `WebSite` JSON-LD chỉ có trên Home. Robots và hai sitemap trả 200. Không xác nhận Google đã recrawl hoặc đã hiển thị favicon/sitelinks. Không thay thế UAT thiết bị thật.

## Phát hành trang thông tin, logo và GTM — 14/11/2026

- Commit `286658e`, [CI develop](https://github.com/dinhtintran/imagefold/actions/runs/43607183453): Chromium 67 đạt/1 bỏ qua, Firefox và WebKit mỗi engine 66 đạt/2 bỏ qua; tổng 199 đạt, 5 bỏ qua theo cấu hình, không lỗi. Local `pnpm validate` đạt.
- CI main cùng commit bị gián đoạn tại WebKit và kẹt Complete job; gửi cancel/force-cancel. Sau khi đủ ba engine trên develop đạt, deploy trực tiếp theo yêu cầu người dùng. Cloudflare version `5bff305d-7f04-47e4-9627-ae7c16b6a76d`. Không ghi CI main auto-deploy thành công.
- Live Home/About/Privacy/Contact trả 200, canonical và footer ba nhóm đúng ở 390/1440 px; Contact mailto đúng email được cung cấp, sitemap chứa ba route mới. Favicon 96×96 có alpha, không có pixel nền trắng đục. Header có PNG 1×/2×/3×.
- Smoke production bốn tool đều xử lý/tải file thật đúng định dạng và pixel; compressor giảm dung lượng; không ghi nhận upload ảnh hoặc lỗi JavaScript.
- Live GTM tạo request GA4 tới `G-38ZYR59W1W`; localhost không nạp GTM. Kiểm tra trình duyệt chặn request analytics, gồm endpoint dự phòng `www.google.com/g/collect`, để hạn chế traffic test vào báo cáo. Không xác minh dashboard GA4 hoặc custom conversion.

## SEO ngày 2 — kiểm chứng 14/11/2026

Source mới chưa commit/deploy. Browser audit production build local tại `127.0.0.1:4335`: 9 trang indexable ở 320/1440 px đều có title/description riêng, một H1, canonical sạch, OG/X metadata với ảnh PNG 1200×630 (46.615 byte), không noindex/overflow/link nội bộ hỏng. Home chỉ có WebSite schema; bốn tool có WebApplication đúng URL, miễn phí và không rating giả; trang thông tin không gắn schema app. Schema mô tả nội dung, **chưa đủ điều kiện Google Software App rich result khi không có review/rating thật**. Kiểm tra JSON parse được không thay cho Google Rich Results Test.

404 trả 404 và noindex; query UTM không đi vào canonical; sitemap đủ 9 URL; robots cho crawl nội dung/assets và disallow `/cdn-cgi/`. Tool HTML/hướng dẫn vẫn đọc được khi tắt JavaScript; tool islands hydrate bình thường khi bật. Live HTTP 301 về HTTPS; www chưa resolve DNS, chỉ apex đang phục vụ.

**Lighthouse 13.6.0, Chromium 158, macOS ARM, mobile simulation**: viewport 412×823 DPR 1.75, RTT 150 ms, throughput 1.638,4 Kbps, CPU slowdown ×4. Mỗi trang một lượt đo, ngày 14/11 giờ Việt Nam. Đây là lab, không phải CWV/CrUX hoặc số liệu ranking; automated accessibility không thay kiểm thử người dùng/thiết bị thật.

| Trang / môi trường                   | Performance | Accessibility    | Best Practices   | SEO              | LCP   | TBT    | CLS   |
| ------------------------------------ | ----------- | ---------------- | ---------------- | ---------------- | ----- | ------ | ----- |
| Home / build local                   | 100         | 100              | 100              | 100              | 0,8 s | 0 ms   | 0,001 |
| Compressor / build local             | 100         | 100              | 100              | 100              | 0,8 s | 0 ms   | 0     |
| Home / production trước thay đổi này | 99          | Chưa đo lượt này | Chưa đo lượt này | Chưa đo lượt này | 0,9 s | 110 ms | 0     |

Local không tải GTM do hostname guard. Lượt production tải GTM nhưng chặn collection endpoints Google Analytics, Google fallback và Cloudflare RUM để hạn chế ghi traffic test, nên không tương đương toàn bộ traffic thực. Không có runtime error/run warning. Không sửa tool algorithms trong lượt này.

PageSpeed Insights API trả HTTP 429 (quota), không có điểm PSI hoặc field data mới. HTML/JSON báo cáo lưu tạm ngoài repo: `/private/tmp/imagefold-day2-home-final.report.*`, `imagefold-day2-compress-final.report.*`, `imagefold-day2-live-home.report.*`; có thể mất khi dọn thư mục tạm. Số liệu chính được lưu trong bảng trên.

Lệnh tái kiểm tra (cài Chrome hoặc trỏ `CHROME_PATH` tới Chromium hiện có):

```sh
pnpm build
pnpm exec astro preview --host 127.0.0.1 --port 4335
pnpm dlx lighthouse@13.6.0 http://127.0.0.1:4335/ --only-categories=performance,accessibility,best-practices,seo --chrome-flags="--headless" --output=html --output-path=/tmp/imagefold-lighthouse.html
```

Ảnh OG là asset tĩnh, không thêm route hoặc runtime để tạo ảnh. Sau deploy cần xác nhận URL ảnh tuyệt đối trả 200 và dùng công cụ kiểm tra chia sẻ của nền tảng nếu cache cũ. Google/social crawler có thể chọn cách hiển thị khác; không bảo đảm preview hoặc rich result xuất hiện.

## Rotator D2-03 — 14/11/2026, local

Tool `/rotate-image/` được người dùng giao triển khai riêng; sau đó được yêu cầu tích hợp menu input vào bốn tool cũ; tất cả vẫn chưa commit/deploy. 19 test mới tại `tests/rotator.spec.ts` kiểm tra:

- 11 tổ hợp xoay/lật bằng oracle pixel-index độc lập; so toàn bộ pixel PNG có alpha với file tải, xác minh thứ tự lật rồi xoay và xoay rồi lật, preview đúng kích thước.
- JPEG/WebP: đúng format/MIME/đuôi và pixel, chất lượng mặc định 90%, đổi quality loại kết quả cũ; encoder WebP không hỗ trợ báo lỗi thật, không trả PNG trá hình.
- EXIF orientation áp trước rotate; EXIF không còn ở JPEG tải xuống. Bốn lần xoay, lật hai lần và tổ hợp tương đương identity không encode ảnh vô ích.
- Reset changes giữ ảnh; đổi file xoá transform/result; từ chối nhiều file; lỗi đầu vào hồi phục; reset khi encode không làm kết quả cũ xuất hiện.
- Bàn phím/focus và 320 px; ảnh PNG 20 MP có preview ≤1.200 px trong khi file xuất 4.000×5.000 px thật. Không request upload khi xử lý.

Chromium chạy riêng 19/19 đạt. Full regression Chromium/Firefox/WebKit: **256 đạt, 5 bỏ qua, 0 lỗi** trong 7,4 phút (261 case). Riêng Rotator 19/19 mỗi engine, tổng 57/57 đạt; Chromium toàn suite 86 đạt/1 bỏ qua, Firefox và WebKit mỗi engine 85 đạt/2 bỏ qua. Ba skip do thiếu private photo fixture và hai skip native touch chỉ chạy trên Chromium; không bỏ qua lỗi của Rotator. Browser probe Chromium trên dev xác nhận thay ảnh/reset thu hồi toàn bộ Object URL và đóng cả hai bitmap nguồn. Đã xem screenshot workspace 390/1280 px và kiểm tra không overflow ở 320/768/1440 px. Screenshot dev có Astro toolbar; toolbar không có trên production build.

Native JPEG/WebP re-encode có thể mất chi tiết và file lớn hơn; đây không phải lossless JPEG rotation. PNG bảo toàn pixel đã decode; profile màu có thể thay đổi. Physical-device Safari iOS/Android UAT và người dùng duyệt UX còn chờ. Không dùng desktop/mobile viewport thay cho kết quả thiết bị thật.

Lệnh chạy riêng: `pnpm test:e2e tests/rotator.spec.ts` (build trước). Kiểm tra toàn bộ suite vì `encodeImage` dùng chung được thêm phép biến đổi Canvas; các lời gọi cũ giữ mặc định như trước.

## Menu xoay/lật input — local 14/11/2026

16 test mới tại `tests/inline-rotation.spec.ts` (mỗi engine):

- Cả bốn tool xoay rồi lật, xuất file thật đúng pixel/quadrant/alpha và kích thước. Resizer xác nhận kích thước làm việc mới và file resize thật; không request upload.
- Popover 320 px không bị cắt bởi preview, mở bằng bàn phím, Escape trả focus, click ngoài đóng; restore về đúng kích thước gốc.
- Converter giữ format/nền/quality; Resizer giữ lock/quality/target và đổi trục đúng; Cropper bỏ result cũ và tái tạo crop hợp lệ giữ preset ratio.
- Compressor được ép nhánh encode lớn hơn nguồn trong test: download vẫn đúng hướng, thông báo không giảm kích thước; restore trả raw original khớp byte, không giả file compressed.
- Thay input lúc xoay huỷ kết quả stale, reset dọn Object URL/bitmap. Helper đóng bitmap trung gian và canvas trong cả nhánh thành công/lỗi.

Trace regression đã phát hiện lần chọn file đầu có thể xảy ra trước hydration (Astro island còn `ssr`); sửa Select image disabled tới khi React effect mount. Test mới trong `interface.spec.ts` giữ chunk Converter chưa tải, xác nhận nút disabled, sau release mới enabled và chọn ảnh hoạt động. Không dùng retry để che lỗi.

Probe Chromium với ảnh PNG 20 MP: xoay input 5.000×4.000 thành working image 4.000×5.000, preview 960×1.200; resize/download 2.000×2.500 đúng pixel. Không encode JPEG/WebP trung gian; ảnh nguồn gốc được dùng lại cho mỗi tổ hợp, tránh suy giảm chất lượng tích luỹ.

Menu là native HTML popover trên browser hiện đại; screenshot menu dùng viewport thay vì full-page vì full-page capture có thể gây resize và đóng popover theo thiết kế. Đã xem menu 390 px. Physical-device UAT còn chờ. **Full regression cuối:** 307 đạt, 5 bỏ qua, 0 lỗi (312 case, 8,6 phút). Chromium 103 đạt/1 bỏ qua; Firefox và WebKit mỗi engine 102 đạt/2 bỏ qua. Riêng tích hợp 16×3 = 48 test đạt; hydration test đạt cả ba engine. Các skip vẫn là ba private photo fixture và hai native touch không áp dụng cho Firefox/WebKit. Probe riêng màu nền JPG `#12ab34` sau rotate cũng đạt ba engine: file 60×80, pixel nền sai số ≤1 mỗi kênh RGB.

`pnpm format`, `pnpm validate` và kiểm tra bản build cuối đạt; source chưa commit/deploy. Các thay đổi copy trong Tips & limits được kiểm tra ở build cuối, không thay đổi thuật toán đã chạy regression.

## Watermark D2-16 — 15/11/2026, local

`/watermark-image/` được giao tiếp sau Rotate; chưa commit/deploy. 11 test mới tại `tests/watermark.spec.ts` chạy ba engine:

- Văn bản tiếng Việt thật được bake vào PNG; đối chiếu toàn bộ pixel với canvas preview ở ảnh 600×400 và xác minh vùng ngoài watermark không đổi. Preview composite được vẽ trên canvas off-DOM để tránh typography CSS kế thừa khác nhau giữa các engine.
- Logo có vùng alpha và opacity 50%: pixel nền giữ nguyên ngoài logo/trong phần trong suốt, vùng logo được blend đúng. Logo giữ aspect ratio; chín vị trí và chữ dài không tràn.
- JPG/PNG/WebP giữ format và dimensions; browser không có WebP encoder báo lỗi thật bằng fixture WebP độc lập, không nhận PNG fallback từ fixture generator là WebP.
- Chuột/bàn phím ở viewport 320 px, thay cài đặt bỏ link tải cũ, input trống/logo hỏng có thể hồi phục. Font tải lỗi được báo và không có download giả.
- 20 MP: canvas preview 1.200×960, file thật 5.000×4.000; đối chiếu bounding box watermark sau downsample output với preview (sai số ≤2 px).
- Reset giữa encode, đổi ảnh trong lúc decode logo, bỏ stale result và thu hồi Object URL sau reset.

**Hồi quy bản cuối:** 345 case, **340 đạt, 5 bỏ qua, 0 lỗi** trong 10,5 phút. Chromium 114 đạt/1 bỏ qua; Firefox và WebKit mỗi engine 113 đạt/2 bỏ qua. Riêng Watermark **33/33 đạt**, bao gồm geometry ảnh 20 MP và thông báo lỗi font cuối. Các skip vẫn là ba private-photo fixture và hai native-touch test chỉ áp dụng Chromium, không bỏ qua lỗi Watermark. `pnpm format` / `pnpm validate` đạt; không có dependency mới.

Audit production build local đủ 11 trang indexable: HTTP 200, một H1, canonical đúng, không noindex, sitemap có route, không lỗi JS và nav không overflow. Home/All tools có sáu tool Available. Source vẫn chưa commit/deploy; production chưa có Watermark.

Probe Chromium native touch qua CDP tại 390 px: kéo thực sự thay vị trí, không cuộn thay cho kéo. Không có horizontal overflow tại 320/390/768/1024/1440 px. Đã xem ảnh chụp workspace desktop/mobile và OG sáu công cụ. Probe không thay cho Safari iOS/Android trên thiết bị thật.

- [ ] Người dùng test chữ/logo thực tế, PNG trong suốt, file lớn và thao tác trên điện thoại thật.
- [x] Đã commit/deploy qua CI và kiểm chứng production 15/11; xem bằng chứng phát hành phía trên.

## Release CI — sửa menu xoay sau kiểm chứng Linux, 15/11/2026

Lượt main `43631101745`, commit `29d7368`: Chromium và Firefox đạt; WebKit Linux có một lỗi trong ca menu xoay của Resizer (`boundingBox` thành null sau khi vừa thấy popover). Deploy bị chặn đúng thiết kế; chưa đưa bản này lên production.

Tái hiện trên WebKit local: mở menu rồi gửi scroll notification khi anchor không đổi (`x=223, y=389, 44×44`) vẫn làm menu đóng. Listener trước đây đóng với mọi scroll/resize, bao gồm notification focus/layout đến muộn. Sửa để chỉ dismiss khi anchor hoặc viewport thực sự thay đổi; vẫn bỏ qua scroll bên trong menu. Listener được gắn từ lúc mount, kiểm tra trạng thái native `:popover-open`, tránh bỏ lỡ scroll ngay sau mở khi sự kiện toggle của browser chưa tới React. Bổ sung vào ca keyboard/popover cho cả bốn tool: notification không đổi geometry giữ menu mở, scroll thật và viewport resize thật đóng menu. Không thêm sleep hoặc retry để che lỗi.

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
