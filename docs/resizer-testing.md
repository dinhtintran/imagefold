# Image Resizer — kiểm thử và bàn giao local

Compressor, Converter và Resizer có trạng thái **Available** trên Home/All tools và card liên quan; có index và sitemap build. Cropper vẫn Coming soon, noindex và ngoài sitemap. Chưa deploy; dừng cho người dùng test Resizer trước khi có lệnh tiếp theo.

## Phạm vi và quyết định

- Một ảnh tĩnh JPG, PNG hoặc WebP, tối đa 25 MiB. Kiểm tra header, animation, độ sâu PNG và kích thước bằng pipeline dùng chung.
- Width/height nhập pixel, là số nguyên dương. Giới hạn đầu vào/đầu ra: 16.383 px/cạnh, 64.000.000 pixel tổng. Từ chối rỗng, âm, số thập phân, ký pháp mũ và giá trị vượt giới hạn; không âm thầm clamp kích thước lớn.
- Khóa tỉ lệ mặc định: luôn tính từ width/height gốc sau áp EXIF orientation; làm tròn cạnh còn lại tới pixel gần nhất, tối thiểu 1 px. Không lấy tỉ lệ từ hai ô đã làm tròn. Khi bật khóa lại, cạnh người dùng sửa gần nhất là cạnh giữ nguyên.
- Mở khóa cho kích thước độc lập và báo có thể kéo giãn hình. Phóng lớn được phép trong giới hạn, báo mềm ảnh và không thêm chi tiết.
- Canvas resize có `imageSmoothingEnabled = true`, `imageSmoothingQuality = 'high'`. JPG/WebP chất lượng 10–100%, mặc định 90%; PNG không có thanh quality.
- Giữ định dạng gốc, alpha PNG/WebP. Nếu browser không encode được, báo lỗi thay vì đổi sang PNG mang đuôi khác. Tên file chứa kích thước thực tế.
- Không encode nếu chưa thay kích thước. Thay thông số xóa kết quả/link cũ; resize theo nút hoặc Enter. Preview ghi rõ Original/Resized và kích thước; ảnh khác tỉ lệ không dùng vạch so sánh chồng hai khung sai tỉ lệ.
- Preview ảnh lớn tối đa 1.200 px; Download giữ đúng output width/height. Số byte có thể tăng và được báo rõ. EXIF/GPS bị bỏ; profile màu có thể thay đổi.
- Không upload, Copy hoặc batch; không thêm dependency. Reset/đổi ảnh/unmount giải phóng Object URL và bitmap; tác vụ cũ không ghi đè ảnh mới.

## Chạy lại

Node 24 và pnpm. `pnpm format`, `pnpm validate`, rồi `pnpm test:e2e`. Dùng cấu hình browser/Firefox như `docs/compressor-testing.md`. Test ảnh local tùy chọn chỉ đọc file được người dùng chỉ định, không đưa ảnh vào source hoặc upload.

`tests/resizer.spec.ts` kiểm tra JPG/PNG/WebP, pixel/định dạng/tên file/alpha, tỉ lệ lẻ và chống lệch do làm tròn, mở khóa/phóng lớn, nhập sai và giới hạn tổng pixel, file lỗi/ảnh động, drop nhiều file, encoder sai MIME, reset/race/resource cleanup, EXIF orientation, ảnh 20 MP và thu nhỏ mạnh stripe pattern, keyboard Enter, responsive và status/index/sitemap. Khi WebP encoder không được hỗ trợ, test kiểm tra lỗi rõ và không có download giả.

## Kết quả tự động

- [x] Type check, lint, format và build ban đầu đạt.
- [x] 135/135 E2E pass, 0 skip, 0 fail (45/engine) trên Chromium/Firefox/WebKit: 39 ca Resizer, 96 ca hồi quy Compressor/Converter gồm ảnh local đã được chỉ định. Với WebP encoder không hỗ trợ, kiểm chứng lỗi rõ và không download giả.
- [x] Đã xem screenshot desktop 1.280 px/mobile 390 px. E2E kiểm tra không tràn ngang 320/390/640/1.280 px, Home/index/sitemap đúng và không có lỗi JavaScript trong luồng layout.

## Người dùng test tiếp

- [ ] `/resize-image/`: nhập width rồi height khi khóa; thử mở khóa và bật lại, kiểm tra pixel file tải bằng ứng dụng xem ảnh.
- [ ] JPG điện thoại có orientation, ảnh dọc/ngang, PNG trong suốt và WebP trong trình duyệt thường dùng.
- [ ] Thu nhỏ mạnh: chữ/đường mảnh/ảnh chụp; xem file tải ở 100%, không chỉ preview co trong khung.
- [ ] Phóng lớn và kéo giãn: cảnh báo đúng, UX dễ hiểu; chất lượng hình phù hợp.
- [ ] Safari iOS/Chrome Android thật, ảnh lớn, bộ nhớ, zoom, bàn phím và reset/đổi file liên tiếp.
- [ ] Duyệt UX/chất lượng trước khi yêu cầu triển khai Cropper. E2E desktop không thay cho các kiểm tra này.
