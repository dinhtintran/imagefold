# Kiểm thử Image Compressor và bàn giao local

**Trạng thái hiện tại:** Compressor đã bật `isAvailable: true` theo yêu cầu người dùng, Home hiển thị Available; route được index và có trong sitemap. Converter cũng đã được triển khai. Hồi quy sau tách phần dùng chung: 54/54 kiểm thử Compressor pass trong lượt 96/96 E2E cùng Converter trên Chromium/Firefox/WebKit. Các mốc noindex/local review bên dưới là lịch sử trước quyết định này. Chưa deploy; kiểm tra điện thoại thật còn chờ.

Compressor đã có pipeline nén trong trình duyệt và workspace React thật. Bản này dành cho người dùng test local và chưa deploy. Domain chưa được mua, không cần domain để dùng bản local.

## Phạm vi bản đang test

- Một ảnh tĩnh JPG, PNG hoặc WebP; không upload hoặc gọi dịch vụ xử lý ảnh.
- Giới hạn 25 MiB/file (giao diện ghi 25 MB), 64.000.000 pixel, tối đa 16.383 pixel mỗi cạnh. Giới hạn được kiểm tra trước giải mã và sau giải mã.
- Tự thử nén khi chọn ảnh ở chất lượng 80%. JPEG/WebP chỉnh 10–100%, bấm Compress image để áp dụng thay đổi; PNG không có thanh chất lượng.
- Giữ nguyên định dạng và kích thước sau khi áp hướng EXIF. Chỉ cung cấp file nén khi byte nhỏ hơn gốc; nếu không, báo rõ và cung cấp bản gốc không thay đổi.
- Preview gốc/kết quả, dung lượng trước/sau, phần trăm giảm, tải file thật, đổi ảnh và reset. Với ảnh trên 16 MP, preview dùng bản raster nhỏ tối đa 1.200 px để tránh giữ nhiều bản giải mã toàn độ phân giải; file tải vẫn dùng ảnh đầy đủ kích thước.
- Từ chối ảnh động PNG/WebP, 16-bit PNG, loại file không hỗ trợ, ảnh hỏng/quá giới hạn. Không tự đổi định dạng để giả thành công.
- Re-encode có thể mất chi tiết với JPEG/WebP và thay profile màu. JPEG xuất được loại khối APP1 để không còn EXIF; bản tải có nhãn “original” giữ byte và metadata gốc.

## Chạy lại kiểm thử

Yêu cầu Node 24, pnpm và các browser binary của Playwright. Playwright chỉ là dependency phát triển, không được tải xuống trình duyệt của người dùng site.

```sh
nvm use
pnpm install
pnpm exec playwright install chromium firefox webkit
pnpm format
pnpm validate
pnpm test:e2e
```

`pnpm test:e2e` dùng production build trong `dist/`, tự khởi động Astro preview ở `127.0.0.1:4333` nếu chưa có server. Sau khi sửa mã nguồn, chạy `pnpm build` hoặc `pnpm validate` trước khi chạy test. Config dùng `--ignore-lock` để Playwright quản lý tiến trình preview ở foreground, thay vì Astro tự chuyển sang background trong môi trường agent.

Ở phiên kiểm thử này, browser được tải vào thư mục tạm và Firefox dùng thư mục dữ liệu ứng dụng riêng để không truy cập profile cá nhân. macOS 27 có thể chặn app-data mặc định của Firefox khi chạy headless; không cần cấp Full Disk Access hoặc tắt sandbox để chạy cách này:

```sh
mkdir -p /private/tmp/imagefold-firefox-home
PLAYWRIGHT_BROWSERS_PATH=/private/tmp/imagefold-playwright \
CFFIXED_USER_HOME=/private/tmp/imagefold-firefox-home \
pnpm test:e2e
```

Lệnh trên dùng browser binary đã tải trong phiên này. Nếu thư mục tạm đã bị dọn, cài lại bằng `PLAYWRIGHT_BROWSERS_PATH=/private/tmp/imagefold-playwright pnpm exec playwright install chromium firefox webkit` trước.

Profile Firefox kiểm thử tắt viewer nội bộ qua `browser.download.viewableInternally.enabledTypes` để kiểm tra tải file thay vì bị giữ ở navigation của viewer WebP headless. Đây là cấu hình profile test, không thay đổi Firefox cá nhân hay cấu hình của khách truy cập. Hành vi tải WebP trên Firefox với thiết lập mặc định của người dùng vẫn cần kiểm tra thủ công.

## Các kịch bản tự động

Bộ test nằm ở `tests/compressor.spec.ts`: 17 kịch bản mặc định trên mỗi engine Chromium, Firefox và WebKit, cộng một regression tùy chọn cho ảnh local khi đặt `IMAGEFOLD_TEST_PHOTO`. Engine WebKit không thay thế Safari iOS trên thiết bị thật.

1. JPEG giảm dung lượng; kéo so sánh gốc/kết quả và dùng phím Home/End/mũi tên; tải đúng tên, chữ ký file và kích thước; không có request upload hoặc request ra ngoài trong luồng.
2. Thay chất lượng bằng bàn phím, bỏ link kết quả cũ và tạo kết quả mới nhỏ hơn ở chất lượng thấp.
3. PNG có metadata lớn: đầu ra nhỏ hơn, bỏ metadata thử nghiệm và giữ alpha.
4. PNG không giảm được: thông báo đúng, không có link “compressed”, bản gốc tải về khớp từng byte.
5. WebP giữ định dạng thật và tải đúng; nếu engine không encode WebP, phải báo không hỗ trợ thay vì trả PNG. Engine hỗ trợ encode được kiểm tra RIFF/WEBP và byte đầu ra.
6. Fixture JPEG có EXIF orientation 6: đổi hướng đúng 80 × 120, bỏ EXIF trong file xuất. Đây là fixture tạo kiểm thử, không phải ảnh iPhone thật.
7. File giả JPG, file rỗng, JPEG hỏng và file hơn 25 MiB bị từ chối; chọn lại ảnh hợp lệ phục hồi được.
8. Từ chối kích thước quá lớn, 16-bit PNG, APNG và WebP động trước khi làm mất animation/độ sâu màu.
9. Kéo thả một file hoạt động, kéo nhiều file bị báo lỗi rõ.
10. Reset lúc đang encode, chọn ảnh mới và chọn lại cùng file; kết quả cũ không quay lại ghi đè.
11. Encoder trả sai MIME: báo lỗi thay vì tạo download sai định dạng.
12. Không tràn ngang ở 320, 390, 640, 1.280 px; 640 px là phép kiểm tra reflow tương đương không gian hiển thị desktop thu hẹp, không phải kiểm chứng zoom/pinch thật. Có screenshot desktop/mobile và kiểm tra lỗi JavaScript.
13. Bảy route vẫn có nội dung và một h1; công cụ Crop chưa làm vẫn có noindex và nút chọn ảnh bị vô hiệu.
14. Thay ảnh/reset thu hồi đúng Object URL và đóng bitmap; số tài nguyên còn giữ sau reset về 0.
15. Xử lý ảnh 48 megapixel, giữ preview tối đa 1.200 px và file tải đủ độ phân giải; từ chối ảnh vượt 64 megapixel.
16. Compressor, Converter và Resizer có index/sitemap; Crop vẫn bị loại.
17. Kéo vạch so sánh bằng chuột, kéo ra ngoài hai mép vẫn giữ trong 0–100%, Shift+mũi tên và reset về giữa khi nén lại. Touch tap trên Chromium/WebKit mobile giả lập; Firefox kiểm tra chuột và bàn phím.

### Kết quả lượt chạy cuối ngày 13/11/2026

- [x] `pnpm format` và `pnpm validate`: type check, ESLint, Prettier và production build pass.
- [x] Hồi quy sau bỏ Copy: 54/54 E2E pass trên Chromium, Firefox và WebKit, gồm ảnh local được người dùng chỉ định; 0 skip, 0 fail. Đã xem screenshot desktop không còn nút Copy.
- [x] Xem screenshot desktop/mobile; sửa vùng tên file trên mobile và đưa điều khiển/tải file trước preview ở màn hình nhỏ.
- [x] Kiểm tra output build: Compressor và Converter có React island riêng; homepage và hai trang công cụ chưa làm không hydrate workspace. Không thêm codec/image library chạy trên site.
- [x] Có hướng dẫn sử dụng, giới hạn PNG/WebP, metadata và noscript; trạng thái index/sitemap cập nhật theo Available.
- [ ] Safari iOS/Chrome Android trên điện thoại thật, Firefox mặc định và ảnh điện thoại thật có EXIF: chờ kiểm tra thủ công.
- [ ] Người dùng duyệt giao diện/chất lượng; giữ công cụ ở local review cho đến lúc đó.

Screenshot/trace phát sinh trong `test-results/` được git-ignore; trace chỉ lưu khi test lỗi. File test tải về được so kích thước, chữ ký, chiều ảnh và byte gốc theo từng kịch bản; ảnh fixture được tạo cục bộ, không tải ảnh cá nhân lên dịch vụ ngoài.

## Những gì vẫn cần người dùng test

Dùng dev server theo `pnpm exec astro dev --background`, xem địa chỉ bằng `pnpm exec astro dev status`. Mở route `/compress-image/`; Home và All tools phải có nhãn **Available** cho Compressor. Khi cần test trên điện thoại cùng mạng, chủ động chạy dev server với `--host` và dùng địa chỉ LAN được in ra; không cần mua domain hoặc deploy. Nếu điện thoại không cùng mạng với máy phát triển thì localhost trên điện thoại không trỏ về máy phát triển.

- [ ] Ảnh JPG chụp điện thoại thật: hướng đúng, chủ thể/chi tiết ổn ở 80%, file tải mở được trong ứng dụng xem ảnh.
- [ ] So sánh 80%, 50%, 10% bằng mắt; xem chữ, tóc, vùng chuyển màu. Xác nhận có chấp nhận đánh đổi chất lượng/dung lượng.
- [ ] PNG trong suốt: mở file tải trên nền khác để kiểm tra alpha; thử PNG đã tối ưu để xem thông báo không giảm.
- [ ] WebP trên Chrome và Firefox mặc định: nén, bấm tải, kiểm tra tên/đuôi và mở file. Safari/WebKit không encode WebP phải báo rõ giới hạn, không tạo PNG trá hình.
- [ ] Ảnh gần giới hạn trên thiết bị thật: thử Safari iOS/Chrome Android; kiểm tra bộ nhớ, khả năng cuộn và phản hồi sau reset. Ảnh 24/48 MP nằm trong phạm vi thử; thiết bị vẫn có thể thiếu bộ nhớ khi giải mã hoặc encode.
- [ ] Đổi ảnh/reset nhiều lần, reset khi đang xử lý, chọn lại cùng file và kéo nhầm nhiều file.
- [ ] Bàn phím, trình đọc màn hình nếu có, zoom trình duyệt 200%, hướng màn hình điện thoại dọc/ngang; nút và nội dung vẫn đọc/bấm được.
- [ ] Người dùng xác nhận giao diện và luồng thao tác đạt; ghi lỗi cụ thể nếu cần sửa.

## Điều kiện bàn giao và bước tiếp theo

Compressor đã có trạng thái Available theo yêu cầu người dùng. Converter là công cụ tiếp theo đã được triển khai, chờ người dùng test. Không triển khai Resizer hoặc deploy nếu chưa có lệnh tiếp theo.

## Sửa giới hạn ảnh điện thoại trong lượt UAT

Ảnh `IMG_0130.jpg` do người dùng chỉ định có kích thước 4.284 × 5.712 (24.470.208 pixel). Giới hạn sản phẩm 16 MP trước đó đã từ chối ảnh trước bước decode, không phải lỗi file. Trần mới là 64 MP và 16.383 px mỗi cạnh, dung lượng tối đa vẫn 25 MiB.

Preview thu nhỏ chỉ phục vụ giao diện; không giảm kích thước file tải xuống. Không coi trần 64 MP là bảo đảm mọi thiết bị đều đủ bộ nhớ. Khi Canvas/encode không đủ tài nguyên, báo lỗi và không trả ảnh trắng/sai định dạng.

Regression tùy chọn dùng `IMAGEFOLD_TEST_PHOTO` trỏ tới bản `IMG_0130.jpg` trên máy người dùng, kiểm tra file tải nhỏ hơn và giữ đủ 4.284 × 5.712 px (cho phép đổi hướng đúng EXIF). Ảnh không được sao chép vào source hoặc tải lên dịch vụ bên ngoài. Không trỏ biến này vào ảnh bất kỳ khác vì kích thước mong đợi thuộc đúng fixture hồi quy này.

### Kết quả hồi quy ảnh lớn

- [x] 51/51 test pass, gồm ảnh fixture 48 MP và `IMG_0130.jpg` trên cả ba engine.
- [x] `IMG_0130.jpg` tải xuống vẫn đủ 4.284 × 5.712 px; preview không vượt 1.200 px. Ảnh gốc 6.436.181 byte; JPEG chất lượng 80% cho kết quả Chromium 3.361.081 byte, Firefox 3.458.310 byte, WebKit 6.161.864 byte. Codec native của các engine cho mức giảm khác nhau.
- [x] File vượt 64 MP bị từ chối; các luồng PNG alpha, EXIF, reset/race và download cũ vẫn pass.
- [ ] Chất lượng nhìn bằng mắt và bộ nhớ trên điện thoại thật vẫn chờ người dùng test; kết quả desktop engine không thay thế kiểm chứng đó.

## Thanh so sánh trong lượt UAT

- [x] Thay nút Original/Compressed bằng vạch kéo trên hai ảnh cùng vị trí/tỉ lệ; có nhãn hai bên, handle 44 px và focus bàn phím.
- [x] Hỗ trợ kéo chuột, chạm, phím mũi tên (1%), Shift+mũi tên (10%), Home/End. Pointer capture giữ thao tác khi ra khỏi khung; vẫn cho cuộn dọc trên touch.
- [x] Chỉ hiện so sánh khi có kết quả nhỏ hơn; đổi chất lượng/reset/đổi ảnh bỏ kết quả cũ và lần nén tiếp theo đặt vạch về 50%. Không thay pipeline hoặc file tải về.
- [x] 54/54 E2E pass với ảnh hồi quy local; type check, lint, format và build pass. Đã xem screenshot desktop.
- [ ] Người dùng thử kéo trên điện thoại thật và đánh giá trải nghiệm, trước khi công bố hoàn tất Compressor.

## Bỏ Copy sau UAT

Người dùng quyết định bỏ Copy: chuyển kết quả JPG/WebP sang PNG clipboard có thể làm tăng dung lượng, không phù hợp mục tiêu nén ảnh. Đã gỡ nút, trạng thái, xử lý clipboard và các bài test Copy. Download giữ đúng file nén. Không bắt buộc Copy cho những công cụ sau.
