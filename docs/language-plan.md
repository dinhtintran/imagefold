# Kế hoạch đa ngôn ngữ cho Imagefold

Imagefold hướng đến người dùng toàn cầu, với tiếng Anh làm bản gốc và các bản dịch đầy đủ cho những thị trường ưu tiên. Triển khai theo từng đợt để giữ giao diện dễ dùng, nội dung đúng và chi phí bảo trì phù hợp với một dự án nhỏ.

**Trạng thái:** kế hoạch, chưa triển khai. Site hiện chỉ có tiếng Anh. Chỉ bắt đầu thực hiện khi người dùng yêu cầu; không thay đổi thứ tự bốn công cụ trong `mvp-plan.md`.

## 1. Ngôn ngữ và thứ tự ưu tiên

Danh sách mục tiêu ban đầu gồm 15 ngôn ngữ. Thứ tự dưới đây là lựa chọn sản phẩm, không phải bảng xếp hạng dân số, doanh thu hay nhu cầu tìm kiếm đã được xác nhận cho Imagefold.

| Đợt        | Ngôn ngữ                | Locale    | Nhãn trong bộ chọn | Vai trò                                                                |
| ---------- | ----------------------- | --------- | ------------------ | ---------------------------------------------------------------------- |
| Nền tảng   | Tiếng Anh               | `en`      | English            | Bản gốc, dùng chung cho các thị trường nói tiếng Anh                   |
| Thử nghiệm | Tiếng Việt              | `vi`      | Tiếng Việt         | Kiểm chứng quy trình dịch và UX bằng ngôn ngữ chủ dự án có thể rà soát |
| Ưu tiên 1  | Tiếng Tây Ban Nha       | `es`      | Español            | Bản dùng chung cho Tây Ban Nha và Mỹ Latinh                            |
| Ưu tiên 1  | Tiếng Bồ Đào Nha Brazil | `pt-BR`   | Português (Brasil) | Tập trung Brazil; không quảng bá như bản dành riêng cho Bồ Đào Nha     |
| Ưu tiên 1  | Tiếng Pháp              | `fr`      | Français           | Phục vụ các thị trường nói tiếng Pháp                                  |
| Ưu tiên 1  | Tiếng Đức               | `de`      | Deutsch            | Ưu tiên thị trường nói tiếng Đức                                       |
| Ưu tiên 1  | Tiếng Nhật              | `ja`      | 日本語             | Mở rộng sang Nhật và kiểm chứng bố cục CJK                             |
| Ưu tiên 2  | Tiếng Trung giản thể    | `zh-Hans` | 简体中文           | Một bản theo hệ chữ; không mặc định hỗ trợ Trung phồn thể              |
| Ưu tiên 2  | Tiếng Hindi             | `hi`      | हिन्दी             | Bổ sung lựa chọn bản địa bên cạnh tiếng Anh tại Ấn Độ                  |
| Ưu tiên 2  | Tiếng Indonesia         | `id`      | Bahasa Indonesia   | Mở rộng tại Đông Nam Á                                                 |
| Ưu tiên 2  | Tiếng Hàn               | `ko`      | 한국어             | Mở rộng sang Hàn Quốc                                                  |
| Ưu tiên 2  | Tiếng Ả Rập             | `ar`      | العربية            | Bản Ả Rập tiêu chuẩn hiện đại; cần kiểm chứng RTL trước khi phát hành  |
| Ưu tiên 2  | Tiếng Nga               | `ru`      | Русский            | Phục vụ người dùng nói tiếng Nga                                       |
| Ưu tiên 2  | Tiếng Ý                 | `it`      | Italiano           | Mở rộng tại châu Âu                                                    |
| Ưu tiên 2  | Tiếng Thổ Nhĩ Kỳ        | `tr`      | Türkçe             | Mở rộng sang thị trường nói tiếng Thổ Nhĩ Kỳ                           |

Không phát hành cả một đợt cùng lúc nếu chưa đủ nguồn lực rà soát. Sau nhóm đầu, dùng dữ liệu quốc gia và truy vấn từ Search Console, phản hồi người dùng và khả năng kiểm tra bản dịch để điều chỉnh thứ tự. Quốc gia chỉ là tín hiệu về thị trường, không đồng nghĩa với ngôn ngữ người dùng muốn dùng.

Tiếng Trung phồn thể, Ba Lan, Hà Lan và Thái là ứng viên xem xét sau; chưa đưa vào phạm vi triển khai ban đầu. Không chia thêm `en-US`, `en-GB`, `es-ES`, `es-MX` khi chưa có khác biệt nội dung thực sự.

## 2. Thời điểm triển khai

1. **Trong các phase công cụ:** tiếp tục làm công cụ bằng tiếng Anh theo kế hoạch MVP. Giữ logic xử lý ảnh độc lập với câu chữ giao diện; không tạo trước hệ thống i18n chỉ để phục vụ tương lai.
2. **Khi được yêu cầu bắt đầu đa ngôn ngữ, sớm nhất sau Compressor chạy thật:** tạo nền tảng locale, chuyển nội dung tiếng Anh vào từ điển và làm tiếng Việt để kiểm chứng toàn bộ luồng chọn ảnh → lỗi → xử lý → xem trước → tải về.
3. **Sau khi bản thử nghiệm đạt tiêu chí:** thêm từng ngôn ngữ ưu tiên 1. Dịch cùng phạm vi trang và công cụ đã hoạt động; không mở rộng số công cụ.
4. **Sau khi có dữ liệu sử dụng và tìm kiếm:** chọn từng ngôn ngữ ưu tiên 2. Tiếng Ả Rập chỉ phát hành sau một lượt kiểm tra riêng về RTL.

Đa ngôn ngữ không phải điều kiện bắt buộc mới để hoàn thành MVP tiếng Anh. Không trì hoãn một công cụ chạy tốt chỉ vì chưa dịch đủ 15 ngôn ngữ.

## 3. URL và điều hướng

- Giữ nguyên tiếng Anh ở URL hiện có: `/`, `/tools/`, `/compress-image/`. Không chuyển sang `/en/` và không tạo bản trùng ở `/en/`.
- Các ngôn ngữ khác dùng thư mục riêng: `/vi/`, `/es/`, `/pt-br/`, `/zh-hans/`; mọi route vẫn có trailing slash.
- Giữ slug công cụ thống nhất: `/vi/compress-image/`, `/es/resize-image/`. Chưa dịch slug để giảm số quy tắc định tuyến và tránh đổi URL sau này.
- Mã locale và URL prefix có thể khác cách viết: locale `pt-BR` dùng prefix `pt-br`, locale `zh-Hans` dùng prefix `zh-hans`. Lưu ánh xạ ở cấu hình tập trung.
- Link nội bộ giữ ngôn ngữ đang xem. Bộ chọn ngôn ngữ chuyển sang đúng trang tương ứng khi bản dịch đã phát hành.
- Chỉ liệt kê ngôn ngữ có bản trang tương ứng. Nếu URL dịch chưa tồn tại, không dựng trang giả bằng nội dung tiếng Anh; hiển thị 404 phù hợp và link về trang chủ locale hoặc bản tiếng Anh.
- Dùng nhãn ngôn ngữ bản địa, không dùng cờ quốc gia để đại diện ngôn ngữ. Bộ chọn có thể truy cập bằng bàn phím, có tên truy cập và đánh dấu lựa chọn hiện tại.
- URL quyết định ngôn ngữ. Không tự chuyển trang theo IP hoặc ngôn ngữ trình duyệt, không popup bắt chọn ngôn ngữ. Bản đầu không cần cookie hay lưu lựa chọn.
- Khi đổi ngôn ngữ trên workspace đang có ảnh, nói rõ thao tác điều hướng sẽ làm mất phiên xử lý; không upload ảnh hoặc lưu ảnh để giữ phiên. Chưa xây cơ chế chuyển locale giữ nguyên ảnh trong bộ nhớ.

## 4. Kiến trúc dự kiến

Chỉ tạo các thành phần dưới đây khi bắt đầu thực hiện, không scaffold trong bước lập kế hoạch.

- Giữ Astro prerender, Cloudflare Static Assets và React islands. Không thêm SSR, middleware dịch phía server hay dịch vụ dịch ở thời gian chạy.
- `src/config/locales.ts`: locale, prefix, tên bản địa, hướng chữ và trạng thái phát hành. `tools.ts` tiếp tục giữ ID, route và `isAvailable` của công cụ; metadata được dịch theo cùng tool ID, không nhân bản logic công cụ.
- `src/i18n/`: từ điển TypeScript theo locale và hàm tra cứu nhỏ. Tách nhóm nội dung dùng chung, nội dung trang, từng công cụ và thông báo lỗi; dùng tiếng Anh làm chuẩn cho key và cấu trúc.
- Astro tạo HTML đã dịch ở thời điểm build. Workspace React chỉ nhận chuỗi của công cụ và locale hiện tại, không tải toàn bộ từ điển mọi ngôn ngữ xuống trình duyệt.
- Hàm xử lý ảnh trả mã lỗi có kiểu; UI ánh xạ sang thông báo đã dịch. Không để hàm xử lý ảnh phụ thuộc từ điển hay React.
- Key thiếu phải làm kiểm tra trước phát hành thất bại. Có thể dùng tiếng Anh làm fallback trong phát triển, nhưng không dùng fallback để công bố một bản dịch chưa hoàn chỉnh.
- Dùng `Intl.NumberFormat` cho số và phần trăm. Quy ước đơn vị dung lượng và pixel nhất quán; tên file do người dùng cung cấp không bị dịch.
- Dịch cả câu với biến có tên, không ghép mảnh câu. Với số nhiều, dùng `Intl.PluralRules` nếu phát sinh nhu cầu; chưa thêm thư viện i18n lớn khi từ điển có kiểu đã đủ.

## 5. Nội dung cần dịch

Một bản dịch không chỉ gồm homepage. Phạm vi phải bao phủ toàn bộ hành trình có thể truy cập từ locale đó:

- Header, footer, thẻ công cụ, breadcrumb, bộ chọn ngôn ngữ, trạng thái “Coming soon”, trang 404.
- Tiêu đề trang, mô tả, heading, hướng dẫn, câu hỏi thường gặp và metadata Open Graph.
- Label nút và trường nhập, kéo thả, trợ giúp, trạng thái đang xử lý, xem trước, tải về và reset.
- Lỗi loại file, dung lượng, số pixel, giải mã, định dạng không được hỗ trợ; cảnh báo ảnh lớn hơn bản gốc, PNG không giảm dung lượng, metadata bị loại bỏ và mất phiên khi điều hướng.
- Nội dung cho trình đọc màn hình, nhãn vùng, mô tả phím tắt và thông báo trạng thái.
- Privacy và Terms khi các trang này được viết trong Phase 5; bản dịch phải phản ánh cùng chính sách thực tế.

Giữ nguyên Imagefold và các tên định dạng JPG, PNG, WebP. Viết theo cách người dùng địa phương gọi tác vụ, dùng chung bảng thuật ngữ cho nén, đổi kích thước, cắt và đổi định dạng. Dịch máy có thể tạo bản nháp; nội dung tác vụ, lỗi, riêng tư và pháp lý cần người có khả năng ngôn ngữ đó rà soát trước khi phát hành.

## 6. SEO đa ngôn ngữ

Mỗi bản dịch dùng URL riêng và nội dung thực sự được dịch, theo [hướng dẫn website đa ngôn ngữ của Google](https://developers.google.com/search/docs/specialty/international/managing-multi-regional-sites).

- Đặt `<html lang>` đúng locale; đặt `dir="rtl"` cho tiếng Ả Rập và `ltr` cho các bản còn lại.
- Canonical của mỗi trang trỏ về chính URL ngôn ngữ đó, không gom bản dịch về tiếng Anh.
- Thêm `hreflang` trong HTML cho các trang tương ứng đã hoàn chỉnh và được phép index: gồm chính trang đó, các bản thay thế và liên kết qua lại. Dùng mã ngôn ngữ/hệ chữ/vùng hợp lệ như `en`, `es`, `pt-BR`, `zh-Hans`.
- Dùng `x-default` trỏ về bản tiếng Anh tương ứng khi bản đó được phép index. Không trỏ mọi trang công cụ về homepage.
- Chọn HTML làm nơi khai báo alternate; sitemap liệt kê URL được index. Không cần duy trì thêm một hệ alternate riêng trong sitemap ở bản đầu.
- Chỉ đưa URL dịch hoàn chỉnh của trang được index vào sitemap. `isAvailable: false` tiếp tục khiến mọi bản ngôn ngữ của công cụ có `noindex` và bị loại khỏi sitemap, kể cả khi bản dịch đã hoàn tất.
- Điều kiện index là **công cụ đã hoạt động và bản dịch trang đã hoàn chỉnh**. Locale hoạt động không được tự bật công cụ; công cụ hoạt động cũng không được tự công bố mọi bản dịch.
- Không thêm bản dịch thiếu, trang lỗi hoặc trang `noindex` vào nhóm alternate dùng cho SEO. Bộ chọn ngôn ngữ vẫn có thể liên kết các trang “Coming soon” đã dịch đầy đủ.

Chi tiết liên kết qua lại, self-reference và `x-default` theo [tài liệu localized versions của Google](https://developers.google.com/search/docs/specialty/international/localized-versions).

## 7. Kiểm tra trước khi phát hành mỗi locale

- Nội dung đầy đủ theo key, đúng thuật ngữ, không lẫn tiếng Anh ngoài thương hiệu, định dạng và tên file.
- Chạy thật mọi công cụ đã hoạt động; kiểm tra cả thành công, lỗi, reset, tải về và thông báo hỗ trợ tiếp cận.
- Không cắt chữ ở chiều rộng 320 px, khi zoom 200%, với câu dài tiếng Đức và chữ CJK. Nút được phép xuống dòng, không ép chiều cao cố định làm mất nội dung.
- Giữ Geist cho các bộ chữ được hỗ trợ; dùng fallback phù hợp cho CJK, Devanagari và Ả Rập. Kiểm tra dấu tiếng Việt và thiếu glyph trước khi cân nhắc thêm font; không tải bộ font lớn cho mọi locale.
- Kiểm tra bàn phím, focus, tên ngôn ngữ và đích link của bộ chọn. Xác nhận cảnh báo mất phiên khi đổi ngôn ngữ trong workspace có ảnh.
- Với RTL: dùng CSS logical properties; kiểm tra thứ tự bố cục và mũi tên điều hướng. Không lật logo, ảnh người dùng hoặc các thao tác trái/phải có nghĩa theo toạ độ ảnh. Tách tên file và số bằng `<bdi>` khi cần.
- Xác minh canonical, `lang`, `dir`, `hreflang` qua lại, `x-default`, sitemap và trạng thái `noindex`.
- Chạy `pnpm format` và `pnpm validate`; kiểm tra trình duyệt desktop/mobile theo ma trận của MVP.

## 8. Căn cứ chọn thị trường và đánh giá lại

[W3Techs](https://w3techs.com/technologies/overview/content_language) cho thấy tiếng Anh, Tây Ban Nha, Đức, Nhật, Pháp và Bồ Đào Nha thuộc nhóm ngôn ngữ nội dung web phổ biến tại thời điểm lập kế hoạch (13/11/2026). Đây là tín hiệu tham khảo về hệ sinh thái web, không đo nhu cầu công cụ ảnh hay số người dùng theo ngôn ngữ.

Tiếng Việt được chọn để kiểm chứng chất lượng trước, còn các ngôn ngữ ưu tiên 2 là hướng mở rộng thị trường. Trước khi thực hiện từng đợt, rà lại nhu cầu từ khoá cho bốn tác vụ, dữ liệu Search Console nếu đã có và người có thể kiểm tra bản dịch. Chưa cam kết tỷ lệ bao phủ người dùng toàn cầu hay doanh thu theo ngôn ngữ.
