# Image Converter — kiểm thử và bàn giao local

Compressor, Converter và Resizer có trạng thái **Available** trên Home, All tools và card liên quan. `isAvailable: true` cũng bỏ noindex và đưa ba route vào sitemap build. Chưa deploy. Cropper vẫn Coming soon. Người dùng đã yêu cầu triển khai Resizer; không tự chuyển sang Cropper.

## Phạm vi

- Một ảnh tĩnh JPG, PNG hoặc WebP; nhận diện bằng nội dung file, không chỉ đuôi/MIME.
- Chọn định dạng khác nguồn; xuất JPG, PNG, WebP khi trình duyệt encode được. Kiểm tra khả năng encode và vô hiệu lựa chọn không hỗ trợ, vẫn kiểm tra MIME đầu ra thực tế.
- JPG/WebP có chất lượng 10–100%, mặc định 90%. PNG không có thanh chất lượng.
- JPG thay vùng alpha bằng màu nền người dùng chọn, mặc định trắng; PNG/WebP giữ alpha.
- Giữ kích thước sau áp EXIF orientation. Preview ảnh trên 16 MP tối đa 1.200 px; Download luôn giữ đủ độ phân giải.
- Hiển thị định dạng và dung lượng trước/sau, nói rõ nếu file lớn hơn. Chuyển sang PNG không khôi phục chi tiết đã mất.
- Tối đa 25 MiB, 64 MP, 16.383 px/cạnh; loại APNG/WebP động, PNG 16-bit và file lỗi. Ảnh lớn vẫn có thể vượt bộ nhớ thiết bị.
- Không upload, không Copy, không batch. Xuất lại bỏ EXIF/GPS; profile màu có thể thay đổi.

## Cấu trúc

- `src/lib/image/image.ts`: kiểm tra file, decode có orientation, preview giới hạn kích thước, encode và bỏ EXIF JPEG.
- `src/lib/image/convert.ts`: kiểm tra encoder, chuyển đổi và tên file; `compress.ts` giữ logic riêng của Compressor.
- `ImageFileWorkspace.tsx`: chọn/kéo file, đổi ảnh/reset, phục hồi focus. `ImagePreview.tsx`: vạch so sánh bằng chuột/chạm/bàn phím, giữ nhãn riêng của từng tool.
- Workspace giữ thuật toán xử lý ngoài React, giải phóng bitmap/Object URL khi đổi/reset/unmount, bỏ tác vụ cũ sau đổi ảnh.

## Chạy kiểm thử

Dùng Node 24 và pnpm. Chạy `pnpm format`, `pnpm validate`, sau đó `pnpm test:e2e`. Cấu hình server/binary và Firefox dùng chung hướng dẫn trong `docs/compressor-testing.md`. Không dùng Safari/WebKit desktop để thay kết quả thiết bị thật.

Bộ kiểm thử Converter bao gồm sáu chiều chuyển đổi, chữ ký/tên file/kích thước file tải, alpha, nền trắng và nền tùy chọn JPG, invalid/empty/oversize/animated input, nhiều file, encoder trả sai MIME, chất lượng đổi làm mất link cũ, reset khi encode chưa xong, tài nguyên, ảnh 20 MP, EXIF, layout 320/390/640/1280 px, không upload và trạng thái card Home/All tools. Hồi quy Compressor chạy lại toàn bộ.

WebP output chỉ chạy khi engine encode được; engine không hỗ trợ phải vô hiệu WebP và báo rõ. Sáu chiều không đồng nghĩa mọi engine đều có codec WebP. Không tự trả PNG mang đuôi WebP.

## Kết quả tự động

- [x] Type check, lint, format và build: pass, 0 lỗi/cảnh báo type check.
- [x] 96/96 E2E pass (32/engine), 0 skip, 0 fail trên Chromium, Firefox, WebKit: 42 kiểm thử Converter và 54 hồi quy Compressor, gồm ảnh local `IMG_0130.jpg`. Với engine không encode WebP, kiểm chứng lựa chọn bị vô hiệu thay cho giả định có codec.
- [x] Đã xem screenshot Converter desktop 1.280 px và mobile 390 px; E2E kiểm tra không tràn ngang ở 320/390/640/1.280 px.

## Người dùng test tiếp

- [ ] Mở `/convert-image/` từ Home; chọn ảnh, định dạng và Convert, kiểm tra file tải mở được và đuôi đúng.
- [ ] PNG trong suốt → JPG: thử trắng và màu khác; kéo so sánh và mở file trong ứng dụng xem ảnh.
- [ ] Thử WebP trên trình duyệt dùng hằng ngày; nếu không hỗ trợ xuất, lựa chọn phải bị vô hiệu.
- [ ] Đánh giá chất lượng 90%, mức thấp hơn và dung lượng thực tế; thử ảnh điện thoại có orientation.
- [ ] Điện thoại thật Safari iOS/Chrome Android, xoay màn hình, file lớn, zoom/bàn phím và reset nhiều lần.
- [ ] Xác nhận UX/chất lượng Converter trên thiết bị thật. Người dùng đã yêu cầu triển khai Resizer; không tự coi các mục thủ công là đã đạt từ lệnh tiếp tục này.
