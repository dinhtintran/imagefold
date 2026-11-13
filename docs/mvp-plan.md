# Kế hoạch MVP — Imagefold

Trạng thái: Compressor, Converter và Resizer đã được triển khai và bật Available trên Home/All tools theo yêu cầu người dùng. Chưa deploy; chờ người dùng test Resizer và các kiểm tra thiết bị thật. Crop vẫn Coming soon. Domain chưa được mua, không chặn phát triển hoặc kiểm thử local.

Theo dõi phần đã làm/chưa làm tại [checklist tiến độ trong master plan](master-plan.md#3-lộ-trình-chi-tiết-và-checklist-tiến-độ). Tài liệu MVP giữ đặc tả; master plan giữ checkbox và bằng chứng hoàn thành, tránh hai bộ trạng thái khác nhau.

## Tóm tắt

- **MVP có 4 công cụ:** Image Compressor, Image Converter, Image Resizer, Image Cropper.
- **Làm từng công cụ một**, mỗi công cụ là một phase riêng và phải chạy thật trước khi sang công cụ kế tiếp.
- **Công cụ đầu tiên là Image Compressor.** Đây là công cụ có nhu cầu tìm kiếm lớn nhất và nó buộc phải xây toàn bộ phần dùng chung (chọn file, kiểm tra file, xem trước, tải về).
- Có thể đưa site lên domain ngay sau Phase 1 với một công cụ; ba công cụ còn lại vẫn hiện "Coming soon" và `noindex` cho tới khi xong.

## Thứ tự thực hiện

| Phase | Nội dung             | Lý do xếp ở vị trí này                                                                  |
| ----- | -------------------- | --------------------------------------------------------------------------------------- |
| 0     | Nền tảng dự án       | Đã xong                                                                                 |
| 1     | Image Compressor     | Nhu cầu cao nhất; tạo ra pipeline giải mã → canvas → mã hoá và các phần UI dùng chung   |
| 2     | Image Converter      | Dùng lại gần như toàn bộ pipeline của Phase 1, chỉ thêm chọn định dạng và nền cho JPEG  |
| 3     | Image Resizer        | Thêm logic kích thước và tỉ lệ lên pipeline sẵn có                                      |
| 4     | Image Cropper        | Tương tác phức tạp nhất (kéo thả bằng chuột và cảm ứng), nên làm khi phần còn lại đã ổn |
| 5     | Hoàn thiện để ra mắt | Nội dung SEO, trang pháp lý, kiểm thử trình duyệt, domain                               |

Thứ tự này khác thứ tự liệt kê trong brief (compress, resize, crop, convert). Converter được đẩy lên thứ hai vì nó gần như miễn phí sau khi có Compressor, nên site có hai công cụ dùng được sớm hơn.

## Quy tắc chung cho mọi phase

- Ảnh xử lý hoàn toàn trong trình duyệt, không upload.
- Logic xử lý nằm trong `src/lib/image/`, không phụ thuộc React. Component React chỉ lo giao diện.
- Ưu tiên API có sẵn của trình duyệt: `createImageBitmap`, Canvas / `OffscreenCanvas`, `toBlob` / `convertToBlob`, Object URL.
- Chỉ tách phần dùng chung thành component riêng khi công cụ thứ hai thật sự cần đến nó.
- Compressor dùng Download để giữ đúng file nén. Chỉ cân nhắc Copy cho công cụ sau nếu hữu ích với mục đích của công cụ; không bắt buộc thêm.
- Chức năng đã triển khai và kiểm thử được bật `isAvailable: true` để Home phản ánh Available theo yêu cầu người dùng. Ghi riêng các kiểm tra thiết bị thật/chất lượng còn chờ; không tự coi WebKit desktop là Safari iOS. Chỉ bắt đầu tool kế tiếp theo lệnh người dùng, không tự deploy.

### Các vấn đề kỹ thuật đã biết, áp dụng cho cả 4 công cụ

- **Hướng ảnh EXIF:** ảnh chụp từ điện thoại có thể bị xoay sai nếu giải mã không đúng. Dùng `createImageBitmap(file, { imageOrientation: 'from-image' })` và kiểm tra bằng ảnh thật từ iPhone.
- **Giới hạn canvas và bộ nhớ:** kiểm tra kích thước ảnh trước xử lý và báo lỗi rõ thay vì trả về ảnh trắng. Bản Compressor local giới hạn 64 triệu pixel và 16.383 pixel mỗi cạnh; vẫn cần kiểm tra thiết bị thật, không coi đây là bảo đảm mọi điện thoại đều đủ bộ nhớ.
- **Mã hoá WebP:** không phải trình duyệt nào cũng mã hoá được WebP qua canvas; khi không hỗ trợ, trình duyệt lặng lẽ trả về PNG. Phải kiểm tra `blob.type` sau khi mã hoá và ẩn tuỳ chọn WebP nếu không hỗ trợ.
- **Metadata:** mã hoá lại qua canvas sẽ xoá EXIF (vị trí GPS, thông tin máy ảnh). Đây là điểm cộng về riêng tư, nhưng cần ghi rõ cho người dùng.
- **Bộ nhớ:** thu hồi Object URL (`URL.revokeObjectURL`) và đóng `ImageBitmap` (`close()`) khi người dùng đổi ảnh hoặc reset.

## Phase 1 — Image Compressor

**Trạng thái triển khai:** đã có pipeline và workspace; `isAvailable: true`, Home hiển thị Available. Xem [kết quả kiểm tra và hướng dẫn UAT](compressor-testing.md). Kiểm tra thiết bị thật còn chờ.

**Phạm vi**

- Nhận JPG, PNG, WebP qua nút chọn file và kéo thả.
- Kiểm tra loại file và dung lượng, báo lỗi rõ ràng.
- Thanh chỉnh chất lượng cho JPEG và WebP.
- Hiển thị dung lượng gốc, dung lượng sau nén, phần trăm giảm.
- Xem trước kết quả, tải về, nút xoá / làm lại.
- Giữ nguyên kích thước ảnh.

**Phần dùng chung được tạo ra trong phase này**

- `src/lib/image/`: giải mã file thành bitmap, mã hoá bitmap thành blob theo định dạng và chất lượng, kiểm tra file, định dạng dung lượng để hiển thị.
- UI: vùng chọn / kéo thả file, khung xem trước, nút tải về, trạng thái đang xử lý và lỗi.

**Điểm cần quyết định: nén PNG**

Canvas chỉ xuất PNG không mất dữ liệu và không có tham số chất lượng, nên mã hoá lại PNG thường không giảm dung lượng, đôi khi còn tăng. Hai lựa chọn:

1. **Đề xuất cho bản đầu:** với PNG, nếu kết quả không nhỏ hơn bản gốc thì nói thẳng là không nén thêm được và gợi ý chuyển sang WebP. Không thêm thư viện.
2. Thêm thư viện lượng tử hoá màu chạy bằng WebAssembly để nén PNG thật sự. Chất lượng tốt hơn nhưng tăng dung lượng bundle và độ phức tạp. Cân nhắc sau khi bản đầu ổn định.

**Hoàn thành khi:** nén được JPEG và WebP với kết quả nhỏ hơn bản gốc ở mức chất lượng mặc định; không bao giờ đưa cho người dùng file lớn hơn bản gốc mà không báo; trang `/compress-image/` có hướng dẫn ngắn và được index.

## Phase 2 — Image Converter

**Trạng thái triển khai:** đã có workspace và xử lý thật, `isAvailable: true`, Home hiển thị Available. Xem [kiểm thử và UAT Converter](converter-testing.md). Người dùng đã yêu cầu triển khai tiếp Resizer.

**Phạm vi**

- Tự nhận diện định dạng gốc.
- Chọn định dạng đích: JPG, PNG, WebP.
- Khi chuyển ảnh trong suốt sang JPG: cho chọn màu nền (mặc định trắng), vì JPEG không có kênh alpha.
- Xem trước và tải về với đuôi file đúng.

**Dùng lại từ Phase 1:** toàn bộ pipeline giải mã / mã hoá và UI chọn file, xem trước, tải về. Đây là lúc tách các phần đó thành component và hàm dùng chung.

**Hoàn thành khi:** cả 6 chiều chuyển đổi giữa ba định dạng cho ra file mở được; ảnh PNG trong suốt chuyển sang JPG có nền đúng màu đã chọn, không bị nền đen.

## Phase 3 — Image Resizer

**Trạng thái triển khai:** workspace và pipeline resize đã có, `isAvailable: true`, Home/All tools hiển thị Available. Xem [kiểm thử Resizer](resizer-testing.md). Chờ người dùng test; không tự triển khai Cropper.

**Phạm vi**

- Nhập chiều rộng và chiều cao theo pixel.
- Khoá tỉ lệ mặc định; mở khoá để chỉnh độc lập.
- Hiển thị kích thước gốc.
- Xem trước và tải về (giữ định dạng gốc khi Download).

**Lưu ý kỹ thuật**

- Kiểm tra giá trị nhập: số nguyên dương, có giới hạn trên.
- Thu nhỏ nhiều lần bằng canvas có thể bị răng cưa; đặt `imageSmoothingQuality = 'high'` và kiểm tra bằng mắt với ảnh thu nhỏ mạnh.
- Phóng to làm ảnh mờ: cho phép nhưng cảnh báo.

**Hoàn thành khi:** kích thước file xuất ra đúng chính xác số đã nhập; khoá tỉ lệ tính đúng và không lệch do làm tròn.

## Phase 4 — Image Cropper

**Phạm vi**

- Vùng cắt tương tác: kéo để di chuyển, kéo góc và cạnh để đổi kích thước.
- Cắt tự do và các tỉ lệ 1:1, 4:3, 16:9.
- Xem trước và tải vùng đã cắt ở độ phân giải gốc.

**Lưu ý kỹ thuật**

- Dùng Pointer Events để một bộ code xử lý cả chuột và cảm ứng; đặt `touch-action: none` trên vùng cắt để trang không cuộn khi kéo.
- Toạ độ vùng cắt trên màn hình phải quy đổi về toạ độ ảnh gốc, vì ảnh hiển thị đã bị thu nhỏ.
- Hỗ trợ bàn phím (phím mũi tên để di chuyển và đổi kích thước) cho khả năng truy cập.
- **Điểm cần quyết định:** tự viết phần tương tác hay dùng thư viện cắt ảnh có sẵn. Đề xuất tự viết trước vì phạm vi nhỏ (một hình chữ nhật, ba tỉ lệ); chỉ chuyển sang thư viện nếu trải nghiệm cảm ứng không đạt.

**Hoàn thành khi:** kéo mượt trên điện thoại thật; file xuất ra khớp đúng vùng đã chọn; tỉ lệ cố định được giữ khi kéo góc.

## Phase 5 — Hoàn thiện để ra mắt

- Nội dung trên mỗi trang công cụ: hướng dẫn sử dụng ngắn và vài câu hỏi thường gặp. Viết nội dung có ích, không nhồi từ khoá.
- Trang Privacy và Terms, thêm link vào footer.
- Ảnh Open Graph (`og:image`) và các kích thước favicon còn thiếu.
- Kiểm thử thủ công trên Chrome, Safari, Firefox, iOS Safari, Android Chrome với ảnh thật: ảnh điện thoại dung lượng lớn, PNG trong suốt, ảnh rất nhỏ, file sai định dạng.
- Kiểm tra hiệu năng và khả năng truy cập bằng Lighthouse.
- Trỏ domain `imagefold.online` (bỏ comment `routes` trong `wrangler.jsonc`) và gửi sitemap lên Google Search Console.

## Tiêu chí ra mắt MVP

- Cả 4 công cụ chạy đúng trên các trình duyệt nêu trên và đã bật `isAvailable: true`.
- Không còn trang placeholder, link chết hay hành động giả.
- Không có ảnh nào rời khỏi thiết bị người dùng.
- `pnpm validate` pass và site đã deploy trên `https://imagefold.online`.

## Kế hoạch đa ngôn ngữ

Tiếng Anh là bản gốc. Lộ trình global gồm bản thử nghiệm tiếng Việt, nhóm ưu tiên Tây Ban Nha / Bồ Đào Nha Brazil / Pháp / Đức / Nhật và các ngôn ngữ mở rộng sau đó. Xem [kế hoạch đa ngôn ngữ](language-plan.md) để biết thứ tự, URL, SEO, phạm vi dịch và tiêu chí phát hành.

Đây là kế hoạch riêng, chỉ triển khai khi được yêu cầu, sớm nhất sau Compressor chạy thật. Không thay đổi thứ tự các phase công cụ và không bắt buộc hoàn tất đa ngôn ngữ để ra mắt MVP tiếng Anh.

## Ngoài phạm vi MVP

Nén theo dung lượng mục tiêu (ví dụ dưới 100 KB), xử lý hàng loạt và xuất ZIP, HEIC / AVIF / GIF / SVG / PDF, tính năng AI, tài khoản, backend, quảng cáo, dark mode. Danh sách đầy đủ nằm trong `AGENTS.md`.

## Quyết định cho bản Compressor local

- Giới hạn 25 MiB (giao diện ghi 25 MB), 64.000.000 pixel, tối đa 16.383 pixel mỗi cạnh; kiểm tra header trước giải mã và kiểm tra lại kích thước sau giải mã. Đây là giới hạn sản phẩm thận trọng, không phải bảo đảm đủ bộ nhớ trên mọi điện thoại.
- Chất lượng mặc định 80%; JPEG/WebP chỉnh từ 10–100%. PNG giữ chế độ native không thanh chất lượng, không thêm codec.
- Chỉ cho tải kết quả nén khi byte nhỏ hơn gốc; nếu không, báo rõ và chỉ cho tải bản gốc không thay đổi, bao gồm metadata.
- Chỉ ảnh tĩnh; từ chối APNG/WebP động để không âm thầm mất animation. WebP không encode được sẽ báo lỗi, không lặng lẽ đổi thành PNG.
- Chưa mua domain, chưa deploy. Người dùng test Compressor xong và ra lệnh thì mới làm công cụ tiếp theo.

## Các quyết định còn mở

| Quyết định                        | Đề xuất                                         | Cần chốt trước     |
| --------------------------------- | ----------------------------------------------- | ------------------ |
| Đưa site lên domain khi nào       | Sau khi mua domain và người dùng yêu cầu deploy | Sau kiểm thử local |
| Tự viết cropper hay dùng thư viện | Tự viết trước                                   | Phase 4            |
