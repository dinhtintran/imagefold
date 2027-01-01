# Master Plan — Imagefold

Đối chiếu mã nguồn và kết quả làm việc đến ngày **16/11/2026**. Đây là nơi duy nhất theo dõi phạm vi đang làm và tiến độ tổng thể.

## Hiện trạng và bước tiếp theo

| Hạng mục                                     | Trạng thái                                                                               |
| -------------------------------------------- | ---------------------------------------------------------------------------------------- |
| Nền tảng Astro static                        | Đã có                                                                                    |
| Compress → Convert → Resize → Crop           | 4/4 đã triển khai, Available trên Home/All tools                                         |
| Index và sitemap                             | Production/build: 26 URL Anh/Pháp. Không đồng nghĩa Google đã index                      |
| UX hiện tại                                  | Icon đổi ảnh/reset trên ảnh; tên file và thông số dưới ảnh; mobile xem ảnh trước cài đặt |
| Người dùng duyệt chất lượng và thiết bị thật | Còn chờ; lệnh làm tool tiếp không thay cho xác nhận UAT                                  |
| Ra mắt                                       | Đã online tại imagefold.site; lượt auto-deploy từ GitHub main đã thành công              |
| Ngôn ngữ                                     | English + Français đã deploy, đủ 13 trang và tám tool mỗi bản; bộ chọn ở footer          |
| Công cụ sau MVP                              | Rotate/Flip, Watermark và Meme đã deploy; chờ UAT; xem [backlog](backlog.md)             |

**Kế hoạch SEO/marketing:** chi tiết tại [lộ trình SEO/marketing](#seo-và-marketing--kế-hoạch-30-ngày). Kế hoạch đã được viết, chưa triển khai route/chiến dịch. Production và CI/CD đã hoạt động; kiểm thử thiết bị thật và các hạng mục phát hành khác tiếp tục theo dõi riêng. Quy trình deploy ở [README](../README.md#deployment).

## Nén theo KB, ghép ảnh, làm mờ/che ảnh — local 25/12/2026, chưa deploy

Ngày 24/12 chủ dự án giao cả ba mục (D2-01, D3-18, D3-13 cùng D3-14) trên một nhánh riêng `feat/kb-merge-blur`. Có đủ bốn ngôn ngữ. Số tool 13 → 15, sitemap 124 → 132 URL.

- [x] **Nén về số KB (D2-01), trong Compressor:** thêm lựa chọn Size limit cạnh Quality, nhập KB/MB (1 KB–25 MB, 1 KB = 1.000 byte) hoặc bấm mức có sẵn 20/50/100/200/500 KB, 1 MB. Tìm chất lượng cao nhất còn dưới giới hạn; giữ nguyên kích thước pixel và định dạng trừ khi người dùng đánh dấu cho phép giảm kích thước hoặc lưu PNG thành JPG. Không đạt được thì báo dung lượng nhỏ nhất có thể và không cho tải. File đã dưới giới hạn được giữ nguyên. Dùng được cho cả loạt 20 ảnh (`src/lib/image/target-size.ts`).
- [x] **Ghép ảnh (D3-18), `/merge-images/`, tool thứ 14, nhóm Create:** 2–20 ảnh, 200 MB; ngang hoặc dọc, đổi thứ tự bằng nút (dùng được bàn phím), cùng cạnh hoặc giữ kích thước gốc kèm căn lề, khoảng cách 0–200 px, màu nền hoặc trong suốt, cỡ xuất, JPG/PNG. Kết quả quá 64 MP hoặc 16.383 px được thu nhỏ và báo rõ (`merge.ts`). Một file đầu ra nên không phải batch/ZIP.
- [x] **Làm mờ, pixelate, che (D3-13 + D3-14), `/blur-image/`, tool thứ 15, nhóm Edit:** tối đa 20 vùng hoặc cả ảnh; vẽ, kéo, đổi cỡ bằng chuột, cảm ứng và bàn phím. Hiệu ứng ghi vào pixel của file tải về, không chép EXIF/GPS/thumbnail. Trang nói rõ blur và pixelate có thể bị đảo ngược, khuyên dùng Cover cho mật khẩu và giấy tờ (`blur.ts`; tự tính blur vì Safari không có canvas filter). Không tự tìm khuôn mặt, chưa có zoom.
- [x] Home, All tools, menu, footer, FAQ, dữ liệu có cấu trúc và `llms.txt` đã cập nhật; title EN của Compressor đổi thành "Image Compressor — Reduce Image Size in KB, JPG & PNG".
- [x] `compress-size.spec.ts`, `merge.spec.ts`, `blur.spec.ts` và ba ca trong `mobile.spec.ts`; kết quả ở [testing](testing.md).
- [ ] Firefox và WebKit qua CI khi mở pull request; điện thoại thật; người bản ngữ đọc lại FR/ES/PT-BR.
- [ ] Chủ dự án duyệt giao diện, quyết định deploy và có chuyển `isNew`/spotlight Home sang tool mới không (hiện vẫn ở Remove metadata).

## Blog đa ngôn ngữ — deployed 27/11/2026 (`e71bdb0`)

Chủ dự án yêu cầu blog có ở cả ba ngôn ngữ còn lại. Ba bài đã dịch sang tiếng Pháp, Tây Ban Nha và Bồ Đào Nha, kèm ảnh bìa và ảnh chụp tool riêng; chi tiết ở [kế hoạch ngôn ngữ](language-plan.md#blog-bằng-tiếng-pháp-tây-ban-nha-và-bồ-đào-nha--deployed-27112026-e71bdb0). Sitemap 92 → 104 URL. Header được thu hẹp khoảng đệm để nhãn tiếng Tây Ban Nha và Bồ Đào Nha không xuống dòng khi có thêm link Blog. Menu "More tools" (27/11, theo yêu cầu chủ dự án) chia 9 tool thành các cột theo nhóm của Home (Chỉnh sửa, Chuyển đổi, Tạo), cao khoảng 316 px thay vì khoảng 620 px. Chủ dự án yêu cầu deploy; lên production 27/11 (commit blog `19dbcda`, release `e71bdb0`), bằng chứng ở [testing](testing.md).

## Tiếng Bồ Đào Nha (Brazil) — deployed 26/11/2026 (`13c836b`)

Ngôn ngữ thứ tư (`/pt-br/`), làm ngay sau tiếng Tây Ban Nha theo yêu cầu chủ dự án; chi tiết ở [kế hoạch ngôn ngữ](language-plan.md#tiếng-bồ-đào-nha--brazil-pt-br--deployed-26112026-13c836b).

## Tiếng Tây Ban Nha — deployed 26/11/2026 (`13c836b`, commit `3771bb6`)

Chủ dự án tạm dừng làm tool để thêm tiếng Tây Ban Nha (`/es/`) làm ngôn ngữ thứ ba; chi tiết và checklist ở [kế hoạch ngôn ngữ](language-plan.md#tiếng-tây-ban-nha-es--deployed-26112026-13c836b). Progress Card (D3-48) chờ chủ dự án giao lại.

## Notes app mockup (D3-47) — deployed 26/11/2026 (`13c836b`, commit `2cfc255`)

Chủ dự án chọn App Mockup làm tool tiếp theo của nhóm sáng tạo và duyệt phạm vi bản đầu ngày 25/11. Tool thứ 13, `/notes-app-mockup/` và `/fr/notes-app-mockup/`, nhóm Create.

- [x] Nhập tiêu đề, nội dung và ngày (không bắt buộc, chỉ hiện khi người dùng chọn; định dạng theo ngôn ngữ trang). Chưa nhập gì thì preview hiện chữ ví dụ màu xám và không cho tải.
- [x] Một mẫu cửa sổ notes kiểu macOS, sáng/tối: nút cửa sổ, thanh công cụ đơn giản, ngày canh giữa, tiêu đề đậm, nội dung; không logo hay tên Apple. Font Geist (có bộ chữ tiếng Việt) được tải trước khi đo và vẽ chữ.
- [x] Xuống dòng như trình soạn thảo: giữ nguyên từ, từ quá dài (URL) tách theo ký tự (grapheme); giữ dòng trống. Quá 120 dòng sau khi xuống dòng thì báo rõ và không cho tải, không cắt âm thầm. Với kích thước cố định, cả cửa sổ được thu nhỏ; chữ nội dung dưới 11 px thì có cảnh báo.
- [x] Dùng lại nền, kích thước mạng xã hội, khoảng trống, đổ bóng, PNG/JPG và sao chép ảnh của Screenshot Beautifier. Các nút này tách sang `StyleControls.tsx`; phần vẽ dùng chung trong `screenshot.ts` (`ScreenshotWorkspace.tsx` 688 → 432 dòng). Fit xuất cửa sổ ở 2× cho chữ nét.
- [x] `tests/mockup.spec.ts` và một ca trong `tests/mobile.spec.ts`; số tool trên Home 12 → 13, sitemap 46 → 48 URL.
- [x] Chủ dự án yêu cầu deploy; lên production 26/11 cùng tiếng Tây Ban Nha và Bồ Đào Nha (release `13c836b`), bằng chứng ở [testing](testing.md).
- [ ] Chủ dự án quyết định có chuyển `isNew`/spotlight Home sang tool này không; kiểm tra trên điện thoại thật.

## Xem và xoá metadata (D2-05 + D2-06) — deployed 25/11/2026 (`88cbfd4`)

Chủ dự án gộp D2-05 (xoá metadata) và D2-06 (xem EXIF) thành một tool, làm trước nhóm sáng tạo. Tool thứ 12, `/remove-metadata/` và `/fr/remove-metadata/`, nhóm Edit.

- [x] Đọc metadata không dùng thư viện (`src/lib/image/exif.ts`, `metadata.ts`): EXIF (IFD0, Exif, GPS, Interop, IFD1/thumbnail), XMP, IPTC, profile màu (tên từ thẻ `desc`), comment JPG, tEXt/zTXt/iTXt/tIME của PNG, khối APP lạ, dữ liệu sau điểm kết thúc ảnh (ví dụ video của motion photo), MPF. Mọi offset được kiểm biên, mỗi IFD đọc một lần.
- [x] Hiển thị: cảnh báo khi có GPS; máy ảnh, ống kính, ngày chụp (kèm múi giờ chỉ khi file có), thông số, vị trí (độ thập phân, độ cao), serial, chủ máy, tác giả, bản quyền, mô tả, phần mềm, ngày sửa, thumbnail; danh sách khối metadata; bảng mọi trường EXIF và nội dung XMP trong mục mở rộng. Không gửi vị trí ra bản đồ hay dịch vụ nào.
- [x] Xoá không encode lại: JPG/PNG/WebP chỉ chép lại dữ liệu ảnh, bỏ các khối metadata, nên pixel giữ nguyên. Giữ profile màu và ghi lại một EXIF tối thiểu chỉ có Orientation khi ảnh có xoay. File sạch được đọc lại; còn khối nào cần xoá thì không cho tải.
- [x] Một ảnh JPG/PNG/WebP tĩnh mỗi lần, giới hạn như các tool khác; HEIC hướng dẫn dùng HEIC to JPG. Tên file `-no-metadata` / `-sans-metadonnees`.
- [x] `tests/metadata.spec.ts`, kiểm bằng sharp độc lập: JPG có EXIF/GPS/XMP/ICC/comment/dữ liệu thừa, PNG có tEXt/tIME/eXIf/iTXt, WebP có EXIF/XMP, EXIF hỏng, ảnh không có metadata, GIF bị từ chối, trang FR.
- [x] Chủ dự án duyệt deploy và chuyển `isNew` sang tool này (25/11); spotlight Home có chữ và demo mới cho metadata.
- [x] Kiểm tra điện thoại giả lập cho chín tool và Home (`tests/mobile.spec.ts`); menu popover header được ẩn trên trình duyệt không hỗ trợ popover. Xem testing.
- [ ] Chưa thử ảnh thật từ iPhone/Android/máy ảnh.

## SEO theo Search Console, `.hif` và bài blog 3 — 23/11/2026

Dữ liệu Search Console 11–21/11 (khoảng 150 lượt hiển thị, 3 click): Google thử bài blog HEIC cho các từ khoá "heic to jpg" (vị trí ~81) thay vì trang tool; Resize đứng 18–30 cho nhóm "reduce pixels"; bài định dạng ảnh đứng 67–99 cho "image file extensions/types".

- [x] HEIC: tiêu đề "HEIC to JPG Converter — iPhone Photos to JPG or PNG", mô tả nhắc Windows/Mac (EN + FR); trang tool EN link sang bài hướng dẫn HEIC (bản FR không có vì blog chỉ có tiếng Anh).
- [x] Resize: thêm FAQ "How do I reduce the pixels of an image?" và mô tả có "reduce their pixel size" (EN + FR).
- [x] Bài "Image file formats": mục "Common image file extensions" (13 dòng đuôi file, định dạng, MIME type; đối chiếu MDN và danh sách IANA, thêm hai nguồn), đoạn "đổi tên không phải chuyển đổi", 2 câu FAQ, `updatedAt` 23/11.
- [x] Chủ dự án yêu cầu nhận `.hif` (ảnh HEIF từ máy ảnh): HEIC to JPG và Convert thêm `.hif` vào ô chọn file; nhận diện vẫn theo byte đầu file. Chưa thử file `.hif` thật từ máy ảnh (thường là HEVC 10-bit; libheif có thể không giải mã được một số file, khi đó tool báo lỗi thật).
- [x] Bốn trang cặp chuyển đổi (PNG→JPG, WebP→PNG, WebP→JPG, JPG→WebP): mục "About converting …" trong "Tips & limits" với 4 ý riêng cho từng cặp (khi nào nên đổi, khi nào giữ định dạng cũ, file thay đổi gì, giới hạn), qua component `ConversionDetails.astro`; trang EN link tới mục tương ứng của bài định dạng ảnh (FR không link vì blog chỉ có tiếng Anh). Tiêu đề mới cho WebP→JPG ("Open WebP Images Anywhere") và JPG→WebP ("Lighter Images for the Web"), EN + FR. Bài định dạng ảnh link thêm tới `/jpg-to-webp/`. Mỗi trang EN từ ~550 lên ~750–810 chữ.
- [x] Bài blog 3 `/blog/reduce-image-pixel-size/` "How to reduce the pixel size of an image (and shrink the file)": pixel và DPI, cách giảm pixel bằng Resize, dung lượng theo 5 cỡ, thử nghiệm resize so với nén cùng dung lượng (ảnh cắt phóng 2×), bảng chọn cỡ, lỗi thường gặp, FAQ 6 câu, 5 nguồn. Số liệu từ `scripts/generate-blog-reduce-pixels.mjs`: ảnh NASA public domain 3072×3072 tải từ Wikimedia Commons bằng curl, sharp JPG q85; 1536 px = 273 KiB (−76%), 1080 px = 141 KiB (−88%); cùng ~140 KiB, bản resize PSNR 36,6 dB, bản nén q16 34,7 dB. Script chụp tool Resize trên site live và tạo ảnh bìa.
- [x] Bài blog 4 `/blog/remove-metadata-from-photos/` (16/12/2026, EN/FR/ES/PT-BR) "How to remove metadata from photos (and hide your location)": metadata/EXIF là gì, cách xem, xoá trong trình duyệt bằng Remove metadata, các bước iPhone/Android/Windows/Mac theo trang hỗ trợ Apple, Google, câu trả lời cộng đồng Microsoft Q&A, mạng xã hội nào giữ EXIF (thử nghiệm IPTC 2019), tắt lưu vị trí, FAQ 7 câu, 9 nguồn. Số liệu từ `scripts/generate-blog-remove-metadata.mjs`: ảnh NASA public domain 960×960 có trong repo, gắn EXIF + GPS + thumbnail bằng script, làm sạch bằng chính `stripMetadata` của tool: 21 trường (7 GPS) còn 0, pixel giống hệt, 177.542 → 172.293 byte; lưu lại JPG q90 cũng mất metadata nhưng pixel đổi (PSNR 55,1 dB). Ảnh bìa render không cần trình duyệt; cấu hình bìa đã thêm vào `scripts/generate-blog-covers.mjs` để chạy lại khi có Playwright. Trang tool Remove metadata link tới bài; `llms.txt` thêm bài.
- [x] Bài blog 5 `/blog/webp-to-jpg/` (18/12/2026, EN/FR/ES/PT-BR) "How to convert WebP to JPG on Windows, Mac, iPhone and online": vì sao ảnh tải về là WebP (định dạng Google, header Accept của Chrome/Firefox/Safari theo MDN), đổi online bằng WebP to JPG, Windows (Paint, chỉ có câu trả lời cộng đồng Microsoft; WebP Image Extensions trên Microsoft Store), Mac (Aperçu/Preview và Quick Actions theo trang Apple), iPhone/Android qua trình duyệt, Chrome không có cài đặt lưu JPG, đổi hàng loạt bằng Convert image (20 ảnh, ZIP), so sánh WebP/JPG, FAQ 5 câu, 8 nguồn. Số liệu từ `scripts/generate-blog-webp-to-jpg.mjs`: ảnh 960×960 trong repo, WebP q80 86.120 byte; JPG q90 159.568 byte (PSNR so với gốc 37,7 dB, WebP 38,1 dB); JPG q80 112.256 byte; logo 41% trong suốt thành nền trắng. Ảnh bìa render không cần trình duyệt, cấu hình đã thêm vào `scripts/generate-blog-covers.mjs`. Link "Guide" trên trang WebP to JPG (4 ngôn ngữ) trỏ tới bài; `llms.txt` thêm bài.
- [x] SEO 19/12/2026: trang HEIC to JPG có tiêu đề bước "How to convert HEIC to JPG" (trường `stepsHeading`, 4 ngôn ngữ) và nhắc ảnh iPhone ở bước 1; PT crop thêm "grátis" vào tiêu đề và mô tả; Convert image có link "Convert JPG to PNG" dưới H1 (slot `intro` trong `ToolLayout`, 4 ngôn ngữ) và PT jpg-to-png mở đầu bằng "Converter JPG em PNG"; PT resize tiêu đề "Redimensionar imagem online: pixels ou porcentagem" (không thêm cm vì tool không đổi theo cm); PT rotate mô tả mở đầu "Espelhar imagem online", FAQ "Como espelhar uma imagem online?"; ES/PT remove-metadata mở đầu bằng "Quitar metadatos" / "Remover metadados da foto" (link bài blog đã có ở Tips & limits); ES rotate mô tả và câu mở đầu quanh "girar foto", FAQ mới "How do I rotate a photo?" ở 4 ngôn ngữ, đặt đầu danh sách.
- [x] SEO 20/12/2026: H1 riêng cho Crop (EN "Crop image online", ES "Recortar y cortar imagen online", PT "Recortar foto e cortar imagem online") và Resize PT ("Redimensionar imagem online: mudar os pixels") qua `cropHeading`/`resizeHeading`; PT compress tiêu đề và mô tả có "compactar", FAQ mới "How do I compress an image?" ở 4 ngôn ngữ (PT "Como compactar uma imagem?"), đặt đầu; PT remove-metadata mô tả mở đầu "Removedor de metadados grátis", FAQ đầu đổi thành "Como limpar ou remover os metadados de uma foto?"; FR meme tiêu đề và H1 viết "meme" không dấu; bài định dạng ảnh EN đổi H1 "Image formats explained: types of image files and when to use each", seoTitle "Image Formats Explained: Types and File Extensions", H2 "Types of image files", updatedAt 20/12; bài giảm pixel EN thêm mục iPhone/Windows/Mac (Mac theo trang Apple Preview, Paint theo câu trả lời cộng đồng Microsoft Q&A), updatedAt 20/12; PT rotate mô tả và câu mở đầu có "girar foto" và "espelhar foto".
- [x] SEO 21/12/2026: PT rotate H1 "Espelhar imagem, girar e inverter imagem online", mô tả mở đầu lại bằng "Espelhar imagem online"; FR crop H1 "Recadrer une image ou une photo en ligne"; SVG to PNG (công cụ xuất JPG thật): mô tả EN nhắc JPG trước, tiêu đề bước "How to convert SVG to PNG or JPG" (`stepsHeading`, 4 ngôn ngữ), FAQ đầu mới "How do I convert SVG to JPG?" (PT "Como converter SVG para JPG?"); bài giảm pixel EN H2 "Image pixel reducer: reduce image pixels online" kèm link "reduce image pixels" tới /resize-image/; bài giảm pixel FR seoTitle "Réduire les pixels d’une image et son poids"; Resize FAQ mới về cỡ 128 × 128 và 1200 × 1200 (4 ngôn ngữ); ES meme H1 "Generador de memes: página para hacer memes online".
- [x] Bài blog 6 `/blog/instagram-image-sizes/` (21/12/2026, EN/FR/ES/PT-BR) "Instagram image sizes 2026": bảng kích thước (1:1 1080 × 1080, 4:5 1080 × 1350, 3:4 1080 × 1440, 1.91:1 1080 × 566, Story và Reels 9:16 1080 × 1920; ảnh đại diện: Instagram không công bố cỡ), grid hồ sơ cao hơn (PetaPixel 01/2025; tỉ lệ 3:4 chỉ là báo cáo, Instagram chưa công bố), các bước Crop (Free + gõ Width/Height theo tỉ lệ, vì Crop chỉ có preset 1:1, 4:3, 16:9) rồi Resize về rộng 1080, vì sao ảnh bị mờ hoặc bị cắt, mẹo giữ ảnh nét; FAQ 6 câu. Nguồn: trang trợ giúp Instagram (tới 1080 px), tài liệu Meta for Developers (khoảng 4:5 đến 1.91:1, JPEG, 8 MB, sRGB, tối thiểu 320 px, 9:16 cho Stories và Reels), RouteNote (3:4 theo Mosseri, 05/2025). Không có số liệu dung lượng đo, nên không có script đo. Ảnh bìa render không cần trình duyệt, cấu hình đã thêm vào `scripts/generate-blog-covers.mjs`; `llms.txt` thêm bài.
- [x] SEO 22/12/2026: tiêu đề phần các bước trên mọi trang công cụ là H2 thật (trong `summary`), từng bước là H3; Resize EN câu mở đầu "A picture pixel resizer"; Crop và Resize (4 ngôn ngữ) có link tới bài kích thước ảnh Instagram ở Tips & limits; Crop PT câu mở đầu "Recorte de imagem online"; SVG PT mô tả mở đầu "SVG para JPG ou PNG"; SVG FAQ mới "How do I convert SVG to PNG?" ở 4 ngôn ngữ (FR "Comment convertir un SVG en PNG ?"); Crop ES tiêu đề "Recortar y cortar imagen online gratis"; xoá metadata ES mô tả và câu mở đầu "Quitar metadatos de fotos"; bài định dạng ảnh EN seoTitle "Image Formats and Image File Types Explained".
- [x] SEO 23/12/2026: PT remove-metadata tiêu đề "Removedor de metadados de fotos: ver e apagar EXIF" và H1 "Removedor de metadados de foto"; PT jpg-to-png tiêu đề "Conversor de JPG para PNG grátis: transforme em PNG" (bản gợi ý dài quá 65 ký tự, tiêu đề cũ cũng đã quá); PT rotate mô tả có "rotacionar imagem", FAQ "Como rotacionar uma imagem online?"; PT meme H1 "Gerador de memes: fazer meme online"; PT resize câu mở đầu "Mude os pixels de imagem", FAQ "Como mudar os pixels de uma imagem?"; bài HEIC EN mục 2 đổi tên "Method 2: Save photos as JPG on iPhone" (nội dung giữ nguyên), FAQ mới "How do I convert an iPhone photo to JPG?", updatedAt 23/12; FR meme H1 "Créer des memes en ligne", câu mở đầu "Faire des memes en ligne".
- [x] Blog 23/12/2026: bài "How to flip or mirror a photo on iPhone, Android, Windows and Mac" (`/blog/flip-or-mirror-a-photo/`) bằng 4 ngôn ngữ, bìa riêng, số đo từ `scripts/generate-blog-flip-image.mjs` (ảnh NASA 960 × 960: lật và lưu JPG chất lượng 90, lật lại, PNG lật hai lần giống hệt, lật ngang + dọc = xoay 180°). Bước trên iPhone, Mac theo hướng dẫn Apple; Android theo Google và Samsung; Windows theo Microsoft, Paint theo câu trả lời cộng đồng (ghi rõ). Trang Xoay và lật liên kết tới bài (`flipGuideIntro`). Viết theo các nguyên tắc Google đã rà ngày 23/12.
- [x] Rà theo nguyên tắc Google 23/12/2026 (Search Essentials, chính sách spam cập nhật 23/11/2026, hướng dẫn nội dung hữu ích 05/10/2026, tiêu đề và mô tả): viết lại các câu nhồi từ đồng nghĩa thành câu tự nhiên. PT rotate mô tả và H1 "Espelhar, girar e inverter imagem online", câu mở đầu; PT crop, metadata, resize câu mở đầu bỏ tiền tố từ khoá; PT compress mô tả; ES rotate mô tả và câu mở đầu, ES meme H1 "Generador de memes online", ES metadata H1 "Eliminar metadatos de imagen" và câu mở đầu; FR meme câu mở đầu trở lại "Votre image. Votre légende. Votre chute."; EN resize câu mở đầu; bài pixel EN H2 "How to reduce image pixels online" (không đổi updatedAt vì không đổi nội dung); bài HEIC EN gộp hai FAQ gần trùng về iPhone thành một ("How do I convert an iPhone photo to JPG?").
- [x] SEO 24/12/2026: ES GIF to JPG tiêu đề "Convertir GIF a JPG o PNG online gratis", FR "Convertir un GIF en JPG ou PNG en ligne gratuitement" (bỏ BMP khỏi tiêu đề, mô tả vẫn nói BMP); PT remove-metadata H1 "Remover metadados de fotos"; EN rotate tiêu đề "Flip, Mirror or Rotate an Image Online for Free"; bài pixel PT thêm updatedAt 17/12/2026, ngày thêm mục "Como ver os pixels de imagem" (bài pixel EN và bài định dạng EN đã có updatedAt 20/12 đúng lần đổi nội dung thật; bài pixel FR chỉ đổi seoTitle nên giữ ngày). Không làm cắt hình tròn: đó là mục backlog, chờ chủ dự án chọn.
- [x] SEO 25/12/2026: bỏ lặp chữ và cặp từ đồng nghĩa trong tiêu đề theo nguyên tắc Google. EN crop "Crop an Image Online for Free: JPG, PNG and WebP"; EN resize "Resize an Image by Pixels or Percentage for Free"; PT compress "Comprimir imagem JPG, PNG e WebP online grátis"; PT crop tiêu đề "Recortar foto online grátis, sem upload" (công cụ xử lý trên máy), H1 "Recortar foto online", mô tả thành câu bình thường; ES crop tiêu đề "Recortar una imagen online gratis", H1 "Recortar una imagen online"; PT rotate mô tả nói rõ xoay 90/180 độ và lật ngang hoặc dọc; bài pixel FR seoTitle "Réduire les pixels d’une photo et son poids" (không đổi updatedAt vì nội dung bài không đổi).
- [x] Blog 30/12/2026: bài "How to compress an image to 100 KB (or 50 KB, 20 KB)" (`/blog/compress-image-to-100kb/`) bằng 4 ngôn ngữ, bìa riêng (FR viết "ko" như công cụ). Số đo từ `scripts/generate-blog-compress-to-kb.mjs`, chạy lại cách tìm của `compressToTarget` trên ảnh NASA 960 × 960: chỉ chất lượng thì 100 KB ở chất lượng 73, 50 KB ở 36, 20 KB ở 10 (vỡ khối); cho giảm kích thước thì 50 KB thành 822 × 822 chất lượng 52, 20 KB thành 468 × 468 chất lượng 58; hình so sánh chi tiết là PNG. Ảnh lớn dẫn số đo của bài giảm pixel. KB và KiB theo trang NIST; Aperçu theo hướng dẫn Apple. Thêm hàm `kb()` (1.000 byte, tối đa 2 số lẻ) vào `src/lib/blog.ts`. Trang Nén ảnh liên kết tới bài (`compressLimitGuideIntro`), vẫn giữ link sang bài giảm pixel. Một bài cho cả nhóm từ khoá, không tạo trang "to 50kb"/"to 20kb".
- [x] SEO 01/01/2027: tiêu đề EN trang Rotate "Rotate or Flip an Image Online for Free" (bỏ cặp flip/mirror trùng nghĩa); nhãn "New" có khoảng trắng thật trước/sau tên công cụ (thẻ, menu, link đầu trang, dòng thông báo trang chủ) để tên link không dính thành "imageNew"; câu hỏi Compress và Merge ghi 200 MiB (FR 200 Mio) khớp giới hạn thật 200 × 1024 × 1024; dòng dưới H1 trang Watermark (4 ngôn ngữ) nói rõ thêm chữ hoặc logo, chỉnh vị trí, kích thước, độ mờ; FR "Gratuit"; câu "bốn công cụ gốc" (4 ngôn ngữ) nêu tên Compress, Resize, Crop, Convert. Năm 2027: đã đối chiếu lại tài liệu Meta for Developers (ảnh feed 4:5 đến 1.91:1, rộng 320 đến 1440) và trang Instagram Help, không có gì đổi, nên tiêu đề bài Instagram và câu hỏi AVIF (4 ngôn ngữ) đổi 2026 thành 2027; `updatedAt` giữ nguyên vì nội dung không đổi. Không làm: H3 cho "Tips & limits" (đó là nút mở phần chi tiết như các mục khác, bên trong đã có H2), og:image:alt riêng (ảnh chia sẻ là ảnh chung của site, alt phải tả đúng ảnh đó), alt logo (đã có chữ Imagefold trong link), og:locale FR (đã có đủ en, es, pt), gộp hai câu hỏi Compress (hai ý khác nhau), tên thẻ "GIF en JPG" (cùng tên với trang).
- [x] SEO 30/12/2026: bài định dạng ảnh (4 ngôn ngữ) cập nhật mức hỗ trợ theo Can I use (số liệu StatCounter tháng 11/2026): AVIF từ khoảng 93 lên khoảng 97 %, WebP từ khoảng 96 lên khoảng 97 %; `updatedAt` 2026-12-30 vì số liệu thật sự đổi. Câu hỏi "Should I use AVIF in 2026?" giữ năm 2026 vì vẫn đang là 2026. Bài Instagram: đã đối chiếu lại trang Instagram Help và tài liệu Meta for Developers, không có gì đổi, nên giữ nguyên tiêu đề "2026" và không đặt ngày cập nhật. Tiêu đề EN trang Watermark: "Add Watermark to Photo Online: Text or Logo, Free".
- [x] SEO 31/12/2026: trang Resize (4 ngôn ngữ) thêm một dòng dẫn tới bài nén ảnh xuống 100 KB cho người cần giới hạn KB thay vì số pixel; bài giảm pixel (dòng "An upload form" trong bảng) và bài định dạng ảnh (phần JPEG) mỗi bài thêm đúng một link tới bài đó, không đổi `updatedAt` vì chỉ thêm link. Trang Watermark tiếng Anh có H1 riêng "Add a watermark to a photo", tên trong menu vẫn là "Watermark image"; ES, FR, PT giữ nguyên H1. Tiêu đề ES trang Crop: "Recortar una imagen online gratis: JPG, PNG y WebP" (62 ký tự kể cả tên site).
- [x] SEO 29/12/2026: bài Instagram image sizes (4 ngôn ngữ) thêm một câu link sang bài ghép hai ảnh cạnh nhau, ngay sau câu nhắc Ghép ảnh (bài ghép ảnh đã lên site, 200, có trong sitemap, hreflang đủ, FAQ trong dữ liệu có cấu trúc khớp trang). Không đổi updatedAt. Không rút mô tả 6 bài blog routine đề xuất: đếm theo ký tự chúng chỉ 157–159, đã dưới 160.
- [x] Blog 28/12/2026: bài "How to put two photos side by side" (`/blog/put-two-photos-side-by-side/`) bằng 4 ngôn ngữ, bìa riêng, hai hình từ `scripts/generate-blog-side-by-side.mjs` (hai ảnh cắt từ ảnh NASA 600 × 900 và 960 × 640, ghép Match thành 1387 × 640 và Keep original thành 1560 × 900 với dải nền 130 px; JPG chất lượng 92 nhẹ hơn PNG nhiều). Android theo trang chính thức của Google Photos và Samsung; Apple chỉ nêu tên hành động Combine Images trong Phím tắt nên bài không ghi bước; trang Paint của Microsoft và hướng dẫn Preview của Apple không có cách ghép nên bài nói rõ. Trang Ghép ảnh liên kết tới bài (`mergeSideBySideGuideIntro`), vẫn giữ link sang bài Instagram.
- [x] SEO 28/12/2026: trang SVG to PNG và GIF to JPG (4 ngôn ngữ) liên kết tới mục SVG (`#svg`) và GIF (`#gif`) của bài định dạng ảnh (`svgGuide`, `gifGuide`), bài đó đã link ngược về hai công cụ; tiêu đề ES WebP to JPG "Convertir WebP a JPG: abre tus imágenes donde quieras" (câu cũ "ábrelas" không rõ chỉ gì; bản routine đề xuất dài 70 ký tự nên rút lại).
- [x] SEO 27/12/2026: tiêu đề EN JPG to WebP "JPG to WebP Converter: Smaller Images for the Web" (bỏ lặp từ khoá), FR "Convertir JPG en WebP : des images plus légères", PT-BR JPG to PNG "Conversor de JPG para PNG online, grátis e sem upload" (giữ cụm từ khoá đầu tiêu đề, bỏ phần lặp); mọi tiêu đề công cụ dùng dấu hai chấm thay gạch dài (EN Blur, WebP to JPG, PNG to JPG, Remove metadata, Compress, Convert, Watermark; FR PNG to JPG, WebP to PNG, HEIC, metadata); trang Làm mờ (4 ngôn ngữ) liên kết tới bài xoá metadata (`blurGuideIntro`, nói rõ bản làm mờ không có EXIF nhưng ảnh khác vẫn có thể giữ vị trí), trang Ghép ảnh (4 ngôn ngữ) liên kết tới bài kích thước Instagram (`mergeGuideIntro`).
- [x] SEO 26/12/2026: mô tả trang chủ và trang Tools (4 ngôn ngữ) viết lại ngắn, có Ghép ảnh và Làm mờ; bài xoá metadata (4 ngôn ngữ) thêm câu xoá EXIF không che được những gì thấy trong ảnh, link sang Làm mờ; bài Instagram (4 ngôn ngữ) thêm câu ghép hai ảnh bằng Ghép ảnh; ES rotate tiêu đề "Girar y voltear una imagen online gratis", H1 "Girar y voltear una imagen"; FR meme tiêu đề "Créer des memes en ligne : générateur gratuit", mô tả chỉ nhắc "meme" một lần; trang Ghép ảnh có H1 riêng (`mergeHeading`), tiêu đề EN và FR rút xuống ≤ 65 ký tự; bài pixel EN nhận link từ bài HEIC và bài Instagram EN. Không đổi updatedAt: chỉ thêm một câu, nội dung chính không đổi.
- [x] Blog 25/12/2026: bài "How to add a watermark to a photo (text or logo)" (`/blog/add-watermark-to-photo/`) bằng 4 ngôn ngữ, bìa riêng, số đo từ `scripts/generate-blog-watermark.mjs` (logo 60 % ở góc ảnh NASA: JPG chất lượng 90 ngoài logo 45,8 dB, PNG ngoài logo giữ nguyên nhưng nặng hơn nhiều). Bước có sẵn trên iPhone (Annoter/Marcación/Marcação), Google Photos, Paint, Aperçu theo trang chính thức; không trang nào nói tới độ mờ hay logo nên bài ghi rõ. Bản quyền: Circular 3 và 17 U.S.C. § 1202 của Mỹ, ghi rõ là thông tin chung, chưa xác nhận watermark nhìn thấy có tính là CMI không, không phải tư vấn pháp lý. Ghi rõ công cụ chỉ xử lý từng ảnh. Trang Watermark liên kết tới bài (`watermarkGuideIntro`).
- [x] SEO 17/12/2026: trang cặp chuyển đổi mới `/jpg-to-png/` (EN/FR/ES/PT-BR, dùng lại Converter như bốn trang cặp khác, tự có trong "Popular conversions" của Convert và PNG to JPG); tiêu đề EN mới cho WebP to PNG, SVG to PNG và bài định dạng ảnh; FAQ "How do I convert HEIC to JPG?" (4 ngôn ngữ) đứng đầu trang HEIC và bài giảm pixel EN link tới HEIC to JPG; ES Xoay ảnh thêm "rotar" vào tiêu đề, H1 và mô tả ngắn; PT-BR Xoay ảnh mô tả ngắn "Espelhar imagem online…", PT-BR Nén ảnh đổi H2 và mô tả ngắn; bài PT-BR giảm pixel thêm mục "Como ver os pixels de imagem".
- [x] SEO 18/12/2026: H1 riêng (`heading`) cho HEIC to JPG và năm trang cặp chuyển đổi ở 4 ngôn ngữ ("HEIC to JPG Converter", "Convert PNG to JPG", "Convertir WebP en JPG"…; tên ngắn trong menu giữ nguyên); tiêu đề EN HEIC thêm "HEIC to JPEG"; tiêu đề EN Meme "Meme Caption Generator…"; H1 FR Meme "Créer un mème en ligne"; FAQ "Remover metadados" (4 ngôn ngữ) đứng đầu trang xoá metadata, mô tả ngắn PT-BR mở đầu "Remova os metadados de fotos online"; H1 PT-BR Nén ảnh "Comprimir imagem e diminuir o tamanho"; bài HEIC EN có ô nút "Convert HEIC to JPG now" (`ToolCta.astro`) ngay đầu bài; bài định dạng ảnh EN đổi H2 thành "Picture file types and their extensions" và mô tả thêm "picture file types".

## Screenshot Beautifier (D3-23) — 19/11/2026, deployed (`ab44bbd`)

- [x] Chủ dự án yêu cầu commit/deploy (19/11). Commit `c88c2c0` + hai sửa test CI (`5574e78`: WebKit Linux đổi dấu cách trong tên file tải; `ab44bbd`: Firefox CI đôi khi bỏ qua hộp chọn file mở lại sau 0,3 s). [CI main](https://github.com/dinhtintran/imagefold/actions/runs/44495929196): Chromium 278, Firefox 275, WebKit 275 đạt, deploy thành công. Kiểm tra live: beautifier tải PNG Story, nén 3 ảnh ra ZIP, convert 2 ảnh; không lỗi JS. UAT thiết bị thật còn chờ.

- [x] Chủ dự án chuyển nhóm sáng tạo lên trước và chọn D3-23 (19/11), tham khảo shotmesh.com nhưng làm dần. URL `/screenshot-beautifier/` (EN/FR), tool thứ 11, nhóm `create`.
- [x] Home làm nổi tool mới (19/11, chủ dự án yêu cầu): pill "New" trên tiêu đề, chip 11 tools / không tải lên / miễn phí / không đăng ký trong hero (thay dải bên dưới lưới), khối spotlight trước lưới tool với demo dựng từ mesh preset thật, badge "New" trên thẻ và menu, link nổi bật trên header từ 1280 px. Cờ `isNew` trong `tools.ts`.
- [x] Mở trang là thấy ngay trình chỉnh: chọn nền, cỡ, khung trước rồi mới thêm ảnh (nút chọn ảnh / dán nằm giữa preview, `ImageFileWorkspace` có `promptInPreview`); thanh "Bo góc nền" 0–15% cạnh ngắn, ngoài góc trong suốt ở PNG, trắng ở JPG.
- [x] Bản đầu: nền chia 3 nhóm: 24 gradient (17 chéo, 7 dọc kiểu trời đêm/hoàng hôn), 20 mesh (6 rực, 7 bokeh tối, 7 pastel sáng; màu nền + vệt sáng loang vẽ bằng canvas, không tải ảnh, preset ở `src/lib/image/screenshot-backgrounds.ts`), 5 màu đơn, trong suốt, màu tự chọn và Auto (gradient từ màu nổi bật của ảnh); lề 0–20%, bo góc 0–48 px, bóng Không/Nhẹ/Đậm; khung macOS hoặc trình duyệt sáng/tối; cỡ Vừa ảnh hoặc 31 cỡ chia nhóm (Chung, Instagram, Facebook, Threads, X, LinkedIn, TikTok, YouTube, Pinterest, Portfolio/Product Hunt; chọn theo id vì nhiều nền tảng trùng cỡ); báo khi ảnh bị phóng to. Dán bằng Ctrl/⌘+V, tải PNG/JPG (JPG nền trong suốt thành trắng), Copy ảnh khi trình duyệt cho phép. Preview và file tải dùng chung hàm vẽ `src/lib/image/screenshot.ts`.
- [x] Chưa làm (để sau): khung thiết bị 3D, chú thích/mũi tên, ghép nhiều ảnh, làm mờ thông tin riêng, GIF/MP4, nhiều ảnh cùng lúc.
- [x] Test `tests/screenshot.spec.ts` (6 ca); sitemap 43 URL, Home 11 card.
- [ ] Commit/deploy khi chủ dự án yêu cầu; chủ dự án duyệt giao diện và chất lượng ảnh.

## Convert mở mọi định dạng — 19/11/2026, deployed (`ab44bbd`)

- [x] Chủ dự án duyệt gộp (19/11): `/convert-image/` mở JPG, PNG, WebP, HEIC, SVG, GIF, BMP, nhận dạng từ byte đầu file (`src/lib/image/source.ts`, dùng lại decoder của ba tool riêng). Ba trang HEIC/SVG/GIF giữ nguyên cho SEO. Trang PNG→JPG… vẫn chỉ nhận định dạng của mình; file khác được chỉ sang Convert.
- [x] Ra JPG, PNG hoặc WebP. SVG có chọn 1×/2×/4× và mặc định PNG; GIF động báo chỉ lấy khung đầu; HEIC dùng libheif chỉ khi trình duyệt không tự đọc, link giấy phép trên trang Convert. Menu xoay chỉ có với JPG/PNG/WebP.
- [x] Test `tests/convert-any.spec.ts` (6 ca).
- [x] Bước 2 (19/11): Convert nhiều ảnh trên `/convert-image/` (không áp cho trang PNG→JPG…, các trang này chỉ sang Convert). Tối đa 20 ảnh / 200 MB, trộn định dạng, một định dạng ra + chất lượng + màu nền; ảnh đã đúng định dạng giữ nguyên; SVG vẽ ở kích thước gốc. Phần danh sách/Dừng/ZIP/thêm ảnh tách thành `BatchWorkspace.tsx` dùng chung với Nén ảnh (`CompressBatch`, `ConvertBatch` chỉ còn thiết lập và xử lý từng file). Thêm 3 ca test.
- [ ] Commit/deploy khi chủ dự án yêu cầu.

## Nén nhiều ảnh (D2-19/D2-20) — 19/11/2026, deployed (`ab44bbd`)

- [x] Chủ dự án chốt D2-19 (19/11): batch chỉ cho Image Compressor; tối đa 20 ảnh / 200 MB mỗi lượt; nằm ngay trong trang `/compress-image/`, không thêm URL. AGENTS.md cập nhật phạm vi; các tool khác vẫn một ảnh.
- [x] Chọn/kéo thả nhiều file chuyển sang danh sách (`CompressBatch.tsx`): nén lần lượt từng ảnh với một mức chất lượng (PNG không mất dữ liệu), giải phóng bitmap sau mỗi ảnh; trạng thái từng file; lỗi một file không chặn file khác; ảnh không nhỏ hơn giữ nguyên bản gốc như chế độ một ảnh; nút Dừng giữ các ảnh đã xong; đổi chất lượng xoá kết quả và chạy lại.
- [x] Tải từng file hoặc "Tải tất cả (ZIP)": ZIP kiểu stored tự viết ở `src/lib/zip.ts` (CRC-32, tên UTF-8, tên trùng thêm " (2)"), không thêm dependency; EN/FR.
- [x] Kiểm thử: `tests/compress-batch.spec.ts` (5 ca) + cập nhật ca kéo thả nhiều file trong `compressor.spec.ts`. `pnpm validate` đạt.
- [x] Cho người dùng thấy batch (yêu cầu chủ dự án 19/11): nút "Select images", nhãn "Up to 20 images at once · 200 MiB total" ngay dưới nút, tóm tắt trang/meta description/bước 1 nhắc tới 20 ảnh. Nút "Add more images" ở chế độ một ảnh và trong danh sách: thêm ảnh vào lựa chọn hiện tại (dùng lại ô chọn file chung với cờ append), giữ mức chất lượng đang chọn; kéo thả vẫn thay thế.
- [ ] Commit/deploy khi chủ dự án yêu cầu; UAT trên điện thoại thật với 10–20 ảnh chụp thật.

## SVG → PNG và GIF/BMP → JPG — 18/11/2026, đã deploy 19/11

- [x] Chủ dự án duyệt làm D2-12 và D2-13 (18/11). AGENTS.md cập nhật phạm vi: SVG tự chứa chỉ cho tool SVG; GIF/BMP chỉ cho tool GIF; xuất GIF động, PDF, AVIF vẫn ngoài phạm vi.
- [x] Kiến trúc: `FormatConvertWorkspace` dùng chung cho HEIC, SVG, GIF/BMP (ba nơi dùng thật); mỗi tool là wrapper nhỏ cấp decoder và nhãn. Xử lý ảnh ở `src/lib/image/svg.ts` và `gif-bmp.ts`, không thêm dependency.
- [x] SVG (`/svg-to-png/`, EN/FR): đọc bằng DOMParser, xoá script/thuộc tính `on*`, từ chối `foreignObject`, `href`/`src`/`url()`/`@import` trỏ ra ngoài (trừ `#` và `data:`), báo lỗi khi không có kích thước. Vẽ lại bằng `<img>` + canvas ở độ rộng chọn (mặc định kích thước gốc, nút 1×/2×/4×), giới hạn 16.383 px/cạnh và 64 MP; PNG giữ alpha, JPG có màu nền.
- [x] GIF/BMP (`/gif-to-jpg/`, EN/FR): nhận diện chữ ký file, đếm khung GIF theo cấu trúc block; GIF động hiện thông báo số khung và chỉ chuyển khung đầu. BMP giải mã native; biến thể không mở được có lỗi riêng. PNG giữ alpha, JPG có màu nền.
- [x] Liên kết: thẻ Home/All tools/menu từ `tools.ts`, mục link ở Home, "Popular conversions", FAQ Converter, llms.txt; sitemap 40 URL.
- [x] Deploy 19/11/2026: commit `7966f5a` (crop mobile), `40bc720` (SVG/GIF), `afc5674` (blog HEIC), `79a4c32` (sitemap test 41 URL), `8adc0e2` (CI timeout 20 → 35 phút vì Firefox chạy đủ 254 test nhưng chạm giới hạn). CI run 44362872673: Chromium/Firefox/WebKit đạt, deploy thành công. Live: `/svg-to-png/`, `/gif-to-jpg/`, bản FR, `/blog/heic-to-jpg/` trả 200; sitemap 41 URL; chuyển SVG 2× ra PNG 200×100 và GIF động (báo 3 khung) ra JPG trên site live; request không phải GET duy nhất là beacon Cloudflare Web Analytics `/cdn-cgi/rum`.
- [ ] UAT với file SVG/GIF/BMP thật của chủ dự án; thử kéo khung Crop trên điện thoại thật.

## Bài blog 2: HEIC sang JPG — 18/11/2026, đã deploy 19/11

- [x] Bài `/blog/heic-to-jpg/` "How to convert HEIC to JPG on iPhone, Windows and Mac": vì sao HEIC không mở được, bốn cách (trình duyệt/Imagefold, cài đặt iPhone Most Compatible và Keep Originals, Windows với HEIF + HEVC extensions, Mac với Preview), bảng chọn cách, phần đo chất lượng/dung lượng, những gì mất khi chuyển, FAQ 6 câu, 6 nguồn (Apple, Microsoft, Can I use, libheif).
- [x] Số liệu từ `scripts/generate-blog-heic.mjs` (chỉ chạy trên macOS): ảnh NASA 960×960 mã hoá HEIC bằng `sips` (bộ mã hoá Apple, mặc định), sau đó JPG q90/q80 và PNG bằng sharp; kèm PSNR so với ảnh gốc. Script cũng chụp tool HEIC trên site live và tạo ảnh bìa 1200×630.
- [x] Home "Latest guide" tự chuyển sang bài mới; llms.txt thêm bài. `tests/blog.spec.ts` thêm 1 ca cho bài mới; 20/20 đạt trên Chromium + WebKit.
- [x] Đã deploy cùng release SVG/GIF (xem mục trên). Còn lại cho chủ dự án: yêu cầu lập chỉ mục URL mới trong Search Console.

## Blog và bài đầu tiên — 17/11/2026, đã deploy

- [x] Chủ dự án duyệt làm blog tiếng Anh theo cách file-based (không CMS, không database): MDX trong `src/content/blog/` qua content collection của Astro; build tĩnh, deploy như cũ. Thêm `@astrojs/mdx` và `sharp` (devDependency, vốn đã có do Astro). Giải thích Cloudflare free: đủ cho CMS thật (Workers/D1/R2/Access) nhưng làm mất tính tĩnh và D1 free sẽ lỗi truy vấn khi vượt hạn mức từ 1/9/2026, nên chưa chọn.
- [x] Hạ tầng: `/blog/` (chỉ mục, CollectionPage), `/blog/<slug>/` (BlogPosting + BreadcrumbList + FAQPage do layout sinh, `og:type=article`, ảnh chia sẻ riêng 1200×630 tuyệt đối, mục lục sticky/đóng mở trên mobile, FAQ và nguồn từ front matter); component hình (`Figure`, `Compare`, `SizeBars`, `ScaleDemo`, `JpegPipeline`, `UseCases`, `Callout`, bảng cuộn được). Link Blog ở header/footer và thẻ "Latest guide" ở Home chỉ cho bản EN. Sitemap 36 URL; `lastmod` bài viết lấy từ `updatedAt`/`publishedAt`.
- [x] Bài 1 "Image file formats explained" (~5.700 chữ, 19 ảnh): JPG, PNG, GIF, WebP, AVIF, HEIC/HEIF, SVG, JPEG XL, BMP/TIFF/ICO/RAW; cách hoạt động kỹ thuật, bảng so sánh, lộ trình chọn, tối ưu, lỗi thường gặp, FAQ 6 câu, 10 nguồn. Mọi số liệu dung lượng lấy từ `scripts/generate-blog-image-formats.mjs` (ảnh NASA domain công cộng từ thư viện meme + một thẻ giao diện tự dựng); nêu rõ đây là hai ảnh, không phải benchmark.
- [x] Phát hiện từ phép đo, đã ghi thẳng trong bài: JPG q80 nhẹ hơn PNG lossless trên ảnh đồ hoạ mẫu (43,9 so với 34,5 KiB) nhưng làm bẩn chữ; WebP lossless nhẹ hơn PNG 65% trên ảnh đó, hơn mức trung bình 26% của Google vì ít màu và PNG chưa qua optimizer.
- [x] QA: `pnpm validate` đạt; `tests/blog.spec.ts` 9 ca đạt trên Chromium/WebKit (SEO, schema khớp FAQ, số liệu khớp file đo, mọi ảnh có alt/kích thước và tải được, mục lục, 320/390/1440 px, link nội bộ, sitemap/llms). Kiểm tra mọi URL nguồn: 9/10 trả 200; trang W3C chặn trình tải tự động (403) nên chưa xác minh bằng máy.
- [x] Deploy: release `1d5c54d` (cùng 4 trang chuyển đổi, FAQ từng tool và sửa metadata SEO), CI Chromium/Firefox/WebKit đạt, deploy production thành công 17/11/2026. Kiểm tra live: `/blog/`, `/blog/image-file-formats/`, `/png-to-jpg/`, `/fr/png-to-jpg/`, sitemap, llms.txt đều 200. Còn lại cho chủ dự án: gửi sitemap lên Search Console/Bing và yêu cầu lập chỉ mục URL mới.
- [ ] Chưa commit/deploy. Cần chủ dự án đọc duyệt nội dung (số liệu mức hỗ trợ trình duyệt và JPEG XL thay đổi nhanh, cần kiểm lại ngày đăng), quyết định có làm bản tiếng Pháp hay không, và rà quyền dùng ảnh NASA. Chưa có tác giả cá nhân (byline là "Imagefold"), chưa có RSS.

## Nội dung tool và trang cặp chuyển đổi — mục 6, 7 audit, 17/11/2026, local

- [x] Mục 6: mỗi tool trong tám tool có ba câu hỏi thường gặp riêng (EN/FR) trong phần "Common questions" dạng disclosure dưới tool, cùng JSON-LD `FAQPage` khớp nội dung hiển thị. Google hiện chỉ hiển thị rich result FAQ cho số ít site chính phủ/y tế, nên đây là nội dung cho người dùng và AI search, không kỳ vọng rich result.
- [x] Mục 7 (S05/S06, D08–D12): `/png-to-jpg/`, `/webp-to-png/`, `/webp-to-jpg/`, `/jpg-to-webp/` và bản `/fr/`. `ConverterWorkspace` nhận prop `preset` (nguồn + đích cố định); bộ chọn định dạng ẩn; nguồn kiểm theo header file (đổi tên không qua được); sai nguồn báo lỗi kèm link về Converter chung; JPG→WebP báo rõ khi trình duyệt không mã hoá được WebP. Mỗi trang có title/description/H1/bước dùng và năm câu hỏi riêng. Không thêm ToolId hay thẻ Home; truy cập từ Converter, hàng "Popular conversions" (kèm HEIC) và breadcrumb Home / Convert image / trang.
- [x] Sitemap 34 URL; llms.txt bổ sung. QA: `pnpm validate` đạt; `tests/conversions.spec.ts` 23 đạt + 1 skip có điều kiện (WebKit không tạo được fixture WebP trong suốt; Chromium đã kiểm alpha) trên Chromium/WebKit; hồi quy converter, localization, interface, seo-content, compressor, heic, inline-rotation: 192 đạt, 2 skip cũ. Mobile 390 px không tràn.
- [ ] Chưa có ví dụ đo thật (byte trước/sau trên ảnh mẫu có quyền dùng) như S05 gợi ý; chưa commit/deploy; các bài Guides (S05 P2) chưa làm.

## SEO audit và sửa metadata — 17/11/2026, local

- [x] Audit site live 26 trang (render bằng trình duyệt): crawl/index, canonical, hreflang, H1, JSON-LD, alt, link nội bộ đều đạt; LCP lab 0,3–0,65 s, CLS ~0. Không có lỗi chặn index.
- [x] Chủ dự án đã thêm `www` trên Cloudflare: `http(s)://www.imagefold.site/*` trả 301 về apex, giữ path và query.
- [x] Sửa trong code: title Home theo ý định tìm kiếm ("Free Private Image Tools, No Uploads"), description Home/All tools/About và alt ảnh OG nêu đủ tám tool (meme, HEIC); title About/Contact không lặp tên thương hiệu; Contact EN/FR có title riêng; Home FR có JSON-LD `WebSite` với `inLanguage`; xoá các trường mô tả cũ không dùng trong `site.ts`.
- [x] Sitemap có `lastmod` theo ngày commit gần nhất của view mỗi trang hoặc của message mà trang hiển thị (key trong view, mục của tool trong `tools.ts`, mọi key của trang chuyển đổi), đọc từ lịch sử file dịch của đúng ngôn ngữ (15/12/2026); bỏ trống nếu repo là shallow clone; CI checkout lấy đủ lịch sử. Bài blog dùng `updatedAt`/`publishedAt`, nên khi sửa nội dung bài phải cập nhật `updatedAt` (đã đặt cho heic-to-jpg và image-file-formats). Giới hạn: chữ trong component dùng chung (workspace, layout) không làm đổi `lastmod`.
- [x] QA: `pnpm validate` đạt; seo-content, localization, localization-interactions, interface và heic: 96/96 trên Chromium/WebKit.
- [ ] Chưa commit/deploy. Còn mở từ audit: GSC/Bing (submit sitemap, inspect `/heic-to-jpg/`), redirect 307 → 301 cho URL thiếu `/`, HSTS, nội dung trang tool (D06) và các trang cặp chuyển đổi (S05).

## HEIC → JPG/PNG — D3-01, production 16/11/2026

- [x] Chủ dự án chọn D3-01 làm mục đầu của chặng 2B và duyệt mở phạm vi HEIC/HEIF (chỉ làm đầu vào của tool này). Tool thứ tám tại `/heic-to-jpg/` và `/fr/heic-to-jpg/`, nhóm Convert.
- [x] Bộ giải mã: `libheif-js` 1.23.5 (LGPL-3.0, cập nhật 10/2026), chạy trong Web Worker, khoảng 718 KB gzip, chỉ tải khi trình duyệt không tự đọc được HEIC (Safari đọc sẵn). Trang tool có link mã nguồn/giấy phép libheif. Đã loại `heic2any` (ngừng cập nhật 2023) và `heic-to` (lớp bọc nặng hơn).
- [x] Kiểm tra nội dung file theo brand `ftyp`, không tin phần mở rộng; từ chối AVIF. Giới hạn 25 MiB/64 MP/16.383 px được chặn trước khi cấp phát bộ đệm RGBA. Live Photo/burst chỉ lấy ảnh chính; HDR xuất 8 bit; EXIF không được sao chép.
- [x] Đầu ra JPG (chất lượng 10–100, mặc định 90) hoặc PNG; tên file giữ tên gốc và đổi đuôi. Home, All tools, menu More tools, footer, llms.txt và sitemap (26 URL) đã cập nhật EN/FR.
- [x] QA: `pnpm validate` đạt; `tests/heic.spec.ts` 10/10 trên Chromium/WebKit với file HEIC thật do macOS tạo; hồi quy chọn lọc đạt. Chi tiết ở testing.
- [x] Chủ dự án yêu cầu commit/deploy. Commit `1a554bc` (kèm thiết kế lại Home/header/footer, bộ lọc categories, font tiêu đề và nâng cấp dependency) lên `main`/`develop`. [CI main](https://github.com/dinhtintran/imagefold/actions/runs/43844075755) lượt đầu: WebKit fail đúng một ca cũ `resize-percentage` do quá 30 s (runner chậm; local 10/10 đạt ~9,5 s); chạy lại job fail thì đạt. Tổng: Chromium 214, Firefox 213, WebKit 213 đạt; 5 skip có điều kiện cũ; deploy thành công, Cloudflare version `d10f92d6-44f8-47f3-9b90-fb30bf3931a6`.
- [x] Kiểm tra live: 26 trang EN/FR HTTP 200, một H1, canonical tự trỏ, không noindex; sitemap 26 URL có `/heic-to-jpg/`; 404 EN/FR đúng; llms.txt và link giấy phép libheif có mặt. Chuyển HEIC thật trên production: Chromium và WebKit, EN → JPG, FR → PNG, đều 320×240 đúng signature, không lỗi JS, không request ngoài GET, chỉ gọi `imagefold.site`.
- [ ] Chưa thử ảnh iPhone thật (xoay bằng `irot`, HDR, Live Photo, 48 MP) và bộ nhớ trên điện thoại; chờ UAT của chủ dự án. Ca `resize-percentage` WebKit sát giới hạn 30 s trên CI, theo dõi nếu lặp lại.

## Resize theo phần trăm — D2-02, production 16/11/2026

- [x] Chủ dự án yêu cầu triển khai tiếp để khép lại chặng 2A; thêm mode trong `/resize-image/` và `/fr/resize-image/`, không thêm tool/card/route mới.
- [x] Hai chế độ Pixels/Phần trăm, mặc định Pixels. Phần trăm nhận số dương tối đa hai chữ số thập phân, dấu chấm hoặc phẩy; hiển thị kích thước dự kiến. Mỗi mode giữ draft riêng; đổi mode xoá download cũ.
- [x] Tính trực tiếp từ ảnh nguồn đã áp EXIF/xoay/lật, không tính từ kết quả trước. Hai cạnh dùng `Math.round`, tối thiểu 1 px. Chặn vượt 64 MP/16.383 px mỗi cạnh trước cấp phát; hiện cảnh báo phóng lớn.
- [x] 100% xuất lại file cùng kích thước, dùng encoder thật và gỡ EXIF như pipeline hiện có; UI nói rõ mã hoá lại có thể đổi dung lượng. Pixels giữ cách chặn kích thước không đổi như trước. Giữ format JPG/PNG/WebP và alpha khi encoder hỗ trợ.
- [x] UI/error/help/SEO/Home/About/llms EN/FR cập nhật. Home/All tools vẫn bảy tool Available; sitemap vẫn 24 URL.
- [x] QA: `pnpm validate` đạt; 171/171 ca chọn lọc trên Chromium/Firefox/WebKit (45 ca phần trăm mới), thêm 15/15 regression xoay/focus đạt, không skip. Đã xem desktop/mobile EN/FR; sửa wrap chữ Pháp ở 200% để không tràn trang. Chi tiết ở testing.
- [x] Chủ dự án yêu cầu commit/deploy: `5138eab` đã lên main/develop, [CI main](https://github.com/dinhtintran/imagefold/actions/runs/43806214242) đạt 625 ca/5 skip điều kiện/0 lỗi; deploy Cloudflare version `6862635c-3f71-462c-a8b2-18c4d0cda0ac`. Tám download thật EN/FR ở 50%, 12,5%, 100%, 200% đúng kích thước; không lỗi JS/upload.
- [ ] Chủ dự án duyệt UX/chất lượng và test thiết bị thật.

**Checkpoint 2A:** 4/4 hạng mục đã triển khai và deploy: Rotate/Flip, Watermark, Meme, Resize %. User UAT/thiết bị thật còn chờ. Chặng 2B/2C/2D chưa được bắt đầu.

## Phát hành Meme Generator và footer — production 16/11/2026

- [x] Chủ dự án yêu cầu commit/deploy. Commit `1ae7ca1` đã lên `main` và `develop`; production deploy qua [CI main](https://github.com/dinhtintran/imagefold/actions/runs/43740777134), không bỏ qua gate trình duyệt.
- [x] CI đầy đủ: Chromium 194 đạt/1 skip, Firefox và WebKit mỗi engine 193 đạt/2 skip; tổng **580 đạt, 5 skip, 0 lỗi**. Cả 138 ca Meme/bố cục đều đạt, không skip/retry. Năm skip là ảnh riêng không có fixture trong CI và native-touch CDP chỉ chạy Chromium.
- [x] Cloudflare Worker `imagefold`, version `f3400f5e-5509-475b-a8fb-ce068a0bc396`. Site có bảy tool Available, 30 template, vùng chữ theo từng meme và footer Facebook gọn; EN/FR cùng hoạt động.
- [x] Kiểm tra live: 24 trang, canonical/H1/lang/hreflang; 24 URL sitemap; robots/llms/favicon/OG; 60 file template/thumbnail. Tám download thật đúng kích thước, footer guard giữ caption khi huỷ đổi tiếng, 404 EN/FR đúng status/ngôn ngữ/noindex; không lỗi JS hoặc upload ảnh. Chi tiết tại [testing](testing.md).
- [ ] User UAT/thiết bị thật và native-speaker review tiếp tục theo phản hồi. Deploy không thay cho xác nhận UAT; không tự làm Resize %.

## Liên kết Facebook — 15/11/2026, local

- [x] Footer thêm Facebook dạng icon ở hàng cuối cạnh bản quyền, cùng hàng bộ chọn ngôn ngữ có viền gọn theo ảnh tham khảo; URL page do chủ dự án cung cấp (`61596413108868`), dùng chung EN/FR. Mở tab mới để giữ phiên sửa ảnh; nhãn hỗ trợ tiếp cận dịch đúng locale.
- [x] Đã commit/deploy `1ae7ca1` ngày 16/11; xem bằng chứng phát hành bên trên.

## Bố cục chữ theo từng meme — 15/11/2026, local

- [x] Chủ dự án yêu cầu kiểm tra từng mẫu thay cho áp chung Top/Bottom. Đã mở ảnh gốc của cả 26 meme và cấu hình vùng tọa độ theo đúng file đã lưu, không suy từ tên/template ID.
- [x] Drake 2 ô bên phải; Two Buttons 3 vùng; Distracted Boyfriend 3 nhãn; Bernie 1 câu nối dưới dòng in sẵn; UNO 2 vùng; Exit 3 nhãn; Gru 4 bảng; Handshake 3 nhãn; Balloon 5 vùng; Sad Pablo 3 panel; Marked Safe 1 khoảng trắng; Change My Mind 1 bảng; Woman/Cat 2 ô header; Batman 2 bong bóng; Pigeon 3 nhãn; Bike Fall 3 panel; Same Picture 2 tờ giấy, giữ câu in sẵn; Brain 4 hàng; Trophy 2 panel. Bảy ảnh meme cổ điển giữ caption đầu/cuối phù hợp; Mocking SpongeBob mặc định giữ mixed case. Bốn artwork cũ và ảnh người dùng giữ chế độ cổ điển.
- [x] Ô nhập có tên/đánh số EN/FR; focus đánh dấu đúng vùng trong preview, không in khung/số vào file. Tự tìm cỡ chữ lớn nhất vừa mỗi vùng, giữ từ thường nguyên vẹn; hỗ trợ góc nghiêng trên nút/tờ giấy/bảng, màu nền/chữ/viền phù hợp từng vùng. Không mở editor kéo thả/layer.
- [x] Đổi mẫu áp đúng số ô/style, giữ caption theo thứ tự vùng còn có; không giữ vùng ẩn làm nút Create bật sai. Ảnh tự chọn trở lại hai caption; reset xoá phiên. Preview và file dùng cùng phép dựng hình.
- [x] QA: 138/138 ca Meme/bố cục đạt trên Chromium/Firefox/WebKit, không skip; pixel chỉ đổi đúng vùng, PNG khớp preview, đổi 5→1 vùng/ảnh riêng/reset và mixed case đạt. Bằng chứng ở testing.
- [ ] User UAT/thiết bị thật còn chờ.
- [x] Đã commit/deploy `1ae7ca1` ngày 16/11; xem bằng chứng phát hành bên trên.

## Meme Generator — 15/11/2026, local

- [x] Chủ dự án chọn D3-38 và yêu cầu tham khảo meme thị trường/iLoveIMG; đây là phạm vi đã được giao.
- [x] `/meme-generator/` và `/fr/meme-generator/`: ảnh người dùng hoặc 30 template (26 meme được yêu cầu + bốn artwork cũ), 1–5 vùng chữ theo từng mẫu (240 ký tự/ô), hoặc trên/dưới cho ảnh tự chọn, tự xuống dòng/thu chữ, chữ theo panel/bảng/bong bóng thoại; ảnh riêng có chữ trên ảnh hoặc dải trắng; hai font, cỡ/màu/viền/in hoa và quality JPG/WebP.
- [x] Xử lý trong browser, preview giới hạn 1.200 px và xuất đúng kích thước gốc (dải trắng tăng chiều cao). Giữ JPG/PNG/WebP; lỗi encoder/font/template có cách phục hồi, không tải file giả. Reset/đổi ảnh huỷ kết quả cũ; đổi template giữ caption.
- [x] Template cục bộ, có link nguồn và tác giả khi xác định được trong Tips & limits; bốn artwork Commons là public domain, 26 meme thêm theo danh sách chủ dự án lấy từ Imgflip, không gán public domain cho chúng. Có tìm kiếm không phân biệt hoa/dấu và vùng cuộn để gallery gọn. Đây là starter templates, không quảng cáo là bảng xếp hạng meme đang hot. Nghiên cứu và nguồn ở [backlog D3-38](backlog.md#d3-38--tạo-meme).
- [x] Home/All tools/footer có tool Available và icon SVG cùng bộ. Header desktop gom ba tool phụ trong popover native; mobile cuộn ngang danh sách tool. EN/FR có canonical/hreflang/schema, sitemap local 24 URL và llms/OG cập nhật.
- [x] QA: `pnpm validate` và 129/129 regression chọn lọc đạt trên Chromium/Firefox/WebKit, không skip. Bao gồm 42 ca Meme, pixel preview/output, ảnh 20 MP, lỗi/recovery, navigation/SEO và sáu tool cũ. Sau thêm gallery 30 mẫu, riêng Meme đạt 51/51 trên ba engine; bằng chứng ở [testing](testing.md).
- [ ] Chủ dự án test local và thiết bị thật; native-speaker review tiếng Pháp theo phản hồi.
- [x] Đã commit/deploy `1ae7ca1` ngày 16/11; production nay bảy tool/24 URL. Release sáu tool/22 URL bên dưới là lịch sử. Không tự làm tiếp Resize %.

## Tiếng Pháp toàn site — production 15/11/2026

- [x] Chủ dự án yêu cầu triển khai tiếng Pháp, giữ English và chuyển ngôn ngữ ở footer.
- [x] 11 trang Pháp tương ứng, sáu workspace dùng chung; nội dung, hướng dẫn, legal, thông báo, số/dung lượng, tên file tải xuống, accessibility và metadata được dịch. Ảnh và logo vẫn chỉ được xử lý trong browser.
- [x] Footer đổi đúng trang, menu mở lên trên, Escape/click ngoài; xác nhận inline trước khi mất ảnh/chỉnh sửa, hủy giữ phiên hiện tại. Không cookie/ngôn ngữ tự chuyển.
- [x] Canonical riêng, hreflang EN/FR/x-default, JSON-LD theo locale, ảnh OG Pháp, llms liên kết hai ngôn ngữ và sitemap 22 URL. Wrangler local trả 404 Pháp/Anh đúng prefix, không SSR.
- [x] QA cuối: `pnpm validate` và 138/138 regression đạt trên Chromium/Firefox/WebKit, không skip; Lighthouse FR Home SEO/Accessibility 100. Bằng chứng và giới hạn lượt kiểm tra rộng ở [testing](testing.md).
- [ ] Chủ dự án test local; thiết bị thật/native-speaker review theo phản hồi thực tế.
- [x] Đã commit/deploy `bd233bd`: [CI main](https://github.com/dinhtintran/imagefold/actions/runs/43685828144) 442 đạt / 5 skip / 0 lỗi, Cloudflare version `2aadd005-daf5-4d9e-ac3a-68cabe1929fd`. Live: 22 URL, 12 download thật EN/FR, footer guard và 404 đúng locale; không lỗi JS/upload. Hai lượt đầu bị CI chặn; race focus đã sửa và có regression, không bypass.
- [ ] Theo dõi Google recrawl/indexing và phản hồi thiết bị thật/bản ngữ.

## Phát hành Rotate, Watermark và SEO — 15/11/2026

- [x] Chủ dự án yêu cầu commit và deploy toàn bộ thay đổi hiện có: SEO/sharing, Rotate/Flip, shortcut xoay trong bốn tool MVP và Watermark.
- [x] Trước phát hành: hồi quy local 340 đạt / 5 bỏ qua theo cấu hình / 0 lỗi, đủ Chromium/Firefox/WebKit; `pnpm validate` đạt. Bản cuối chờ ảnh nguồn render trước kiểm tra pixel chữ, test chữ đạt cả ba engine.
- [x] [CI main](https://github.com/dinhtintran/imagefold/actions/runs/43632491168) commit `7ea8032` đạt: Chromium 114/1 skip, Firefox và WebKit mỗi engine 113/2 skip; tổng 340 đạt, 5 skip, không lỗi. Auto-deploy Cloudflare version `c1a0bba9-32e8-4893-8a9b-fd49ff87b9d0`. Lượt `29d7368` bị chặn bởi lỗi menu WebKit; đã sửa listener và bổ sung regression, không bypass CI.
- [x] Production: 11 route 200/canonical đúng, JSON-LD parse được và OG image tuyệt đối; Home có sáu tool Available. Sáu download thật đúng format/dimensions, shortcut rotate Converter và pixel chữ Watermark đúng; robots/sitemaps/OG 200, sitemap đủ 11 URL, route lạ 404. Không upload ảnh hoặc lỗi JS; 320/1440 px không overflow. Chi tiết [testing](testing.md).
- [ ] Người dùng test UX/chất lượng và điện thoại thật; lệnh deploy không thay cho xác nhận UAT.

## Tiếng Pháp đầu tiên — kế hoạch 15/11/2026

- [x] Chủ dự án chọn Français là bản ngôn ngữ đầu tiên, thay thứ tự tiếng Việt thử nghiệm cũ; bộ chọn nằm ở hàng cuối footer, học cách tổ chức của iLoveIMG.
- [x] Cập nhật [language plan](language-plan.md) từ phạm vi MVP cũ sang đủ 11 trang + 404, sáu tool, shared UI, errors/validation, accessibility, số/đơn vị/tên file, OG/llms/SEO và guard mất phiên khi đổi tiếng. Khảo sát source, footer đối thủ và giới hạn hosting đã ghi trong plan.
- [ ] FR0–FR6: inventory, nền tảng/EN regression, nội dung Pháp, UI sáu tool, footer/SEO/404, QA và release. Checkbox chi tiết ở language plan; chưa có route/dictionary/bộ chọn Pháp được triển khai trong lượt lập kế hoạch này.
- [ ] Chỉ đưa Français vào footer production sau khi cả bản dịch và QA hoàn chỉnh; commit/deploy khi được yêu cầu. UAT ngôn ngữ/thiết bị thật và Google indexing theo dõi riêng.

## SEO nội dung Home, descriptions và breadcrumb — 15/11/2026, local

- [x] Chủ dự án xác nhận đã làm mục 1 (GSC), giao tiếp mục 2: cải thiện trang hiện có. Không coi gửi yêu cầu index là Google đã index.
- [x] Giữ hero/lưới sáu tool ở đầu Home. Thêm H2 mô tả “Free online image tools…”, phần chọn đúng tool, ba bước dùng, giải thích xử lý trên thiết bị và bốn FAQ. Nội dung dài ở native details; toàn bộ HTML render sẵn, không thêm React/JS cho Home. Hướng dẫn mới khoảng 661 từ; main HTML khoảng 753 từ, đếm theo khoảng trắng.
- [x] Nội dung mô tả đúng chức năng/giới hạn: JPG/PNG/WebP tĩnh, một ảnh/lần, 25 MB/64 MP/16.383 px, WebP theo encoder, PNG có thể không nhỏ hơn, EXIF/GPS loại khỏi file xử lý nhưng fallback tải bản gốc giữ metadata. Không hứa nén đúng 100 KB hoặc bảo vệ bản quyền tuyệt đối.
- [x] Description Compressor 151 ký tự, Converter 150 ký tự; cùng config cập nhật description/OG/X và app schema. Crop/Resize giữ mô tả đã đủ rõ.
- [x] Sáu tool có breadcrumb nhìn thấy được Home → All image tools → tool hiện tại; schema `BreadcrumbList` khớp nhãn, thứ tự và URL absolute/trailing slash. Giữ `WebApplication` trong cùng JSON-LD graph. Không thêm FAQ rich-result markup vì Google đã ngừng feature này từ 7/5/2026 ([nguồn](https://developers.google.com/search/updates)).
- [x] `pnpm format` / `pnpm validate` đạt; 27 test chọn lọc Chromium/Firefox/WebKit đạt, gồm SSR không JS, bàn phím/disclosures, breadcrumb/schema/meta và responsive/menu xoay. Lighthouse local Home SEO 100, Accessibility 100; đây là lab, không chứng minh ranking/indexing.
- [ ] Chủ dự án xem giao diện/nội dung local; commit/deploy khi được yêu cầu. Source mới chưa lên production.

## Cập nhật hiển thị tìm kiếm — 14/11/2026

- [x] Source: favicon PNG 96×96 tại URL cố định `/favicon.png`, tạo từ logo hiện có với khoảng trống được thu gọn; apple-touch-icon 180×180. Bỏ SVG favicon cũ không sử dụng.
- [x] Source: `WebSite` JSON-LD chỉ trên Home khai báo tên Imagefold và URL canonical; title Home “Imagefold | Free Online Image Tools”, description nêu bốn chức năng, định dạng và xử lý trên thiết bị.
- [x] Commit `ab5f4f6` đã lên `main`/`develop` và deploy ngày 14/11 qua [CI production](https://github.com/dinhtintran/imagefold/actions/runs/43546034775). Cloudflare version `d295e3f4-99d7-4637-9b84-bf4538e131e7`; 199 test đạt, 5 bỏ qua theo cấu hình, không lỗi.
- [x] Kiểm tra live: sáu trang trả 200, canonical đúng, favicon PNG cố định 96×96, apple-touch-icon 180×180, Home có title mới và JSON-LD hợp lệ; robots/sitemap trả 200. Google cập nhật SERP còn chờ.
- [x] Chủ dự án xác nhận ngày 15/11 đã làm mục GSC: submit sitemap và Request Indexing theo trao đổi. Đây là xác nhận thao tác của chủ dự án; agent chưa có quyền xem dashboard và chưa xác minh số URL đã index. Tiếp tục theo dõi recrawl; Google quyết định tên site, favicon, title/snippet và sitelinks.

Baseline S02 dưới đây là ảnh chụp hiện trạng 13/11; mục cập nhật này ghi thay đổi và bằng chứng production sau baseline. Không thêm route mới để tạo sitelinks.

## Trang thông tin — 14/11/2026

- [x] Đã triển khai local `/about/` và `/privacy/`, metadata riêng, footer và sitemap; nội dung khớp bốn tool, xử lý trên thiết bị và Cloudflare analytics.
- [x] Đã triển khai local `/contact/` với email công khai do chủ dự án cung cấp: `cvtrandinhtin@gmail.com`; liên kết mailto thật, footer, sitemap và hướng dẫn báo lỗi. Privacy giải thích riêng dữ liệu người dùng tự gửi qua email. Không có form gửi hoặc backend.
- [x] Chủ dự án cung cấp email và yêu cầu commit/deploy các thay đổi. Terms chưa được yêu cầu trong lượt này.
- [x] Đã deploy commit `286658e` ngày 14/11; live `/about/`, `/privacy/`, `/contact/` trả 200, có metadata/canonical/sitemap và link footer đúng; kiểm tra 390/1440 px đạt.

## Google Tag Manager — phát hành 14/11/2026

- [x] Gắn container `GTM-PMVNKN4H` trong BaseLayout theo [snippet mới của Google](https://support.google.com/tagmanager/answer/14847097), chỉ nạp khi hostname là `imagefold.site`; không nạp trên localhost/dev/preview hostname khác.
- [x] Container công khai trả HTTP 200 và chứa tag `G-38ZYR59W1W`. Privacy cập nhật Google Tag Manager/Analytics và cookies; không gắn thêm gtag.js riêng tránh trùng.
- [x] Browser check bản build: localhost không nạp GTM; mô phỏng hostname production nạp container thật và tạo request GA4 tới `G-38ZYR59W1W`, không lỗi JS. Request thu thập bị chặn trước khi gửi trong kiểm thử.
- [x] Commit `286658e` đã deploy trực tiếp sau khi [CI develop cùng commit](https://github.com/dinhtintran/imagefold/actions/runs/43607183453) đạt đủ Chromium/Firefox/WebKit (199 đạt, 5 bỏ qua). [CI main](https://github.com/dinhtintran/imagefold/actions/runs/43607185321) bị kẹt ở WebKit Complete job sau khi bước test bị hủy; đã gửi cancel/force-cancel, không ghi main pipeline thành công. Cloudflare version `5bff305d-7f04-47e4-9627-ae7c16b6a76d`; live GTM gọi đúng GA4.
- [ ] Xác minh dữ liệu trong báo cáo GA4; chưa triển khai custom event cho tool/Download. Có container không đồng nghĩa đo đủ funnel.

## Công cụ sau MVP — ghi nhận 14/11/2026

- [x] Ghi mong muốn Beautiful Screenshot, mockup app kiểu Notes macOS và hai dạng progress (thẻ tiến độ + ảnh trước–sau/nhiều mốc) vào [backlog](backlog.md#ưu-tiên-tiếp-theo-và-ý-tưởng-chủ-dự-án--14112026). Đây là hoàn thành ghi chú, không phải triển khai công cụ.
- [x] Chủ dự án yêu cầu ưu tiên công cụ iLoveIMG có ở đợt tới. Đã phân bổ toàn bộ mã backlog theo chặng 2A/2B/2C/2D, rồi nhóm sáng tạo và tiện ích chuyên biệt; bảng đầu backlog thay thứ tự cũ.
- [x] Người dùng đã giao triển khai D2-03 Xoay/lật thành tool riêng trước khi tích hợp vào preview các tool khác.
- [ ] Người dùng test Rotator local; Watermark đã được giao tiếp theo, không coi đây là xác nhận UAT. Meme đã được giao và triển khai local ở mục bên trên; không tự bắt đầu Resize %.

## D2-03 — Rotate / Flip — triển khai local 14/11/2026

- [x] `/rotate-image/` với xoay trái/phải 90°, xoay 180°, lật ngang/dọc theo trục ảnh đang thấy; tổ hợp thao tác giữ đúng thứ tự.
- [x] Preview cập nhật ngay; reset thay đổi giữ ảnh, đổi ảnh/reset toàn bộ qua icon trên preview; file metadata dưới ảnh. Apply changes tạo file thật, sau đó Download là hành động chính; không thêm Copy.
- [x] Dùng lại pipeline validation/decode/encode và bounded preview; JPG/PNG/WebP, 25 MiB / 64 MP / 16.383 px. EXIF orientation được áp trước thao tác; PNG giữ decoded pixel/alpha, JPEG/WebP re-encode có thể mất chi tiết hoặc tăng dung lượng. Không quảng bá lossless JPEG.
- [x] Home/All tools/header/footer/related tools có Rotate Available trong source; sitemap và WebApplication schema tự nhận từ cấu hình. Tăng grid/nav để năm tool không tràn; thêm icon SVG cùng bộ. OG image nguồn được tạo lại với năm công cụ.
- [x] Bộ test Rotator kiểm tra pixel bằng oracle độc lập, format/alpha, EXIF, thao tác huỷ nhau, đổi ảnh, lỗi, stale result, bàn phím/mobile và ảnh 20 MP. Bằng chứng/kết quả cuối tại [testing](testing.md).
- [ ] Người dùng test chất lượng/UX và điện thoại thật tại local trước công cụ tiếp theo.
- [x] Rotate và menu xoay/lật input đã commit/deploy qua CI ngày 15/11; xem mục phát hành phía trên.

## Xoay/lật input trong bốn tool MVP — local 14/11/2026

- [x] Theo yêu cầu mới, thêm một icon Rotate trên preview Compressor/Converter/Resizer/Cropper. Menu native popover nhỏ có xoay trái/phải 90°, lật ngang/dọc và khôi phục hướng gốc; Escape, click ngoài hoặc cuộn/resize đóng menu. Tool Rotate riêng giữ nguyên.
- [x] Luôn dựng working bitmap từ file gốc bằng Canvas, không encode JPEG/WebP trung gian; gộp nhiều thao tác theo đúng trục đang thấy. Đổi ảnh/reset huỷ thao tác cũ, giải phóng bitmap/URL và phục hồi orientation.
- [x] Converter giữ format/nền/quality; Resizer giữ quality/lock và hoán đổi target width/height khi quay một phần tư vòng; Cropper bỏ output cũ, đặt lại crop hợp lệ theo ratio hiện có và huỷ drag cũ khi nguồn đổi.
- [x] Compressor tự xử lý lại bằng quality hiện có. Khi đã xoay và encode không nhỏ hơn file gốc, vẫn cho tải file đúng hướng với thông báo thật, không gọi là giảm dung lượng và không rơi về raw file chưa xoay. Restore orientation khôi phục fallback byte-identical cũ.
- [x] Nút Select image chỉ bật sau hydration để không bỏ qua lần chọn file rất sớm. Thêm test chặn tải chunk React để kiểm chứng trạng thái này.
- [x] 16 test tích hợp mới kiểm tra download/pixel, giữ cài đặt, crop, fallback, keyboard/popover và races/resources; probe ảnh 20 MP trên Chromium giữ working bitmap full-resolution với preview ≤1.200 px. Kết quả regression cuối tại [testing](testing.md).
- [x] Menu input đã deploy 15/11; CI và live check đạt. Chủ dự án thử UX/điện thoại thật còn chờ; không bắt đầu tool khác tự động.

## D2-16 — Watermark — triển khai local 15/11/2026

- [x] Người dùng giao công cụ tiếp theo. `/watermark-image/` thêm một lớp chữ hoặc logo JPG/PNG/WebP; preview kéo trực tiếp, bàn phím (1 px / Shift 10 px) và chín vị trí nhanh.
- [x] Chỉnh kích thước/opacity; chữ có màu tùy chọn, Geist tải trước khi đo/vẽ, chữ dài tự thu để vừa ảnh. Glyph ngoài bộ font phụ thuộc fallback của thiết bị; lỗi tải font hiển thị rõ. Không có lớp lặp, nhiều layer hoặc batch.
- [x] Preview ≤1.200 px và xuất full-resolution dùng chung geometry/draw với typography đặt rõ, tránh khác biệt CSS giữa canvas trên trang và canvas xuất. Native encode chỉ khi Apply, giữ format, alpha PNG/WebP và áp dụng validation chung cho cả ảnh/logo. Đổi cài đặt bỏ download cũ; reset/đổi ảnh loại kết quả stale và giải phóng tài nguyên.
- [x] Home/All tools/header/footer/sitemap/schema có Watermark Available trong source, SVG cùng bộ; nav responsive cho sáu tool. Không thêm menu Rotate vào Watermark ở đợt này.
- [x] `pnpm format` và `pnpm validate` đạt; hồi quy ba engine: 340 đạt, 5 bỏ qua theo cấu hình, 0 lỗi. Riêng Watermark 33/33 đạt; xem [testing](testing.md).
- [ ] Chủ dự án thử chữ/logo thực tế và điện thoại thật.
- [x] Watermark đã commit/deploy và live check đạt 15/11. Meme được chủ dự án giao sau đó; xem mục local bên trên.

## Tra cứu và cách cập nhật

- [SEO và marketing 30 ngày](#seo-và-marketing--kế-hoạch-30-ngày): route/keyword, lịch từng ngày, phân phối, KPI và gate phát hành.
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

**Đã triển khai domain/deploy/CI/CD; đã được yêu cầu lập kế hoạch SEO/marketing.** Các hạng mục triển khai khác tiếp tục theo dõi riêng, không tự triển khai toàn bộ phase. Không cần hoàn thành i18n để phát hành tiếng Anh.

- [ ] Người dùng duyệt bốn tool và UX; hoàn tất ma trận thiết bị thật trong [testing](testing.md).
- [ ] Rà nội dung hướng dẫn/FAQ theo chức năng thật; không còn mô tả "sắp có" cho tool đã hoạt động.
- [x] Privacy, About, Contact đã lên production theo yêu cầu; thông tin liên hệ thật và footer chia nhóm. Terms chưa được yêu cầu, không tự tạo.
- [x] Source có `og:image` và X card, icon/favicon đã triển khai; browser audit bản build đạt.
- [ ] Deploy ảnh OG/schema/robots mới rồi kiểm tra preview nền tảng chia sẻ.
- [ ] Audit accessibility/zoom, Lighthouse, link/heading/metadata/canonical/noindex toàn site; lưu môi trường và kết quả.
- [x] Bộ kiểm thử CI đủ ba engine đạt 199 pass, 5 skip có lý do; smoke test production bốn tool không ghi nhận upload ảnh.
- [x] Người dùng đã mua `imagefold.site`; đồng bộ site config, canonical/sitemap, robots và Cloudflare custom-domain route.
- [x] Thêm workflow GitHub: validate + E2E ba engine + Wrangler dry-run; chỉ main deploy.
- [x] Cloudflare zone active; GitHub có `CLOUDFLARE_ACCOUNT_ID` và `CLOUDFLARE_API_TOKEN`.
- [x] Auto-deploy main thành công từ commit `5281109`: [GitHub Actions](https://github.com/dinhtintran/imagefold/actions/runs/43401582539), cả ba job browser và deploy đều đạt.
- [x] Theo yêu cầu, validate và deploy bản đầu lên `https://imagefold.site`; kiểm tra HTTPS, route, metadata và file tải của bốn tool. Đã xem screenshot desktop/mobile giả lập.
- [x] Sitemap/robots production dùng đúng imagefold.site, liệt kê sáu URL hoạt động.
- [x] Lập kế hoạch SEO/marketing 30 ngày với bản đồ route, checklist từng ngày và KPI tại phần dưới; đây là hoàn thành tài liệu, không phải hoàn thành các đầu việc trong kế hoạch.
- [x] Chủ dự án xác nhận setup tài khoản/Search Console/sitemap ngày 14/11 hoàn tất; chưa có export số liệu để agent kiểm chứng báo cáo.
- [ ] Chỉ đánh dấu **đã ra mắt MVP** khi các điều kiện phát hành trên đạt; Available local không thay cho bước này.

## Sau MVP và ngôn ngữ

| Luồng                            | Điều kiện bắt đầu                                                   | Tài liệu                                                                     |
| -------------------------------- | ------------------------------------------------------------------- | ---------------------------------------------------------------------------- |
| Đợt 2: mở rộng pipeline          | Chọn từng tool, xác minh nhu cầu/phạm vi                            | [Backlog đợt 2](backlog.md#đợt-2--mở-rộng-trên-pipeline-đã-có)               |
| Đợt 3: codec/công cụ chuyên biệt | Phụ thuộc đã chạy, đánh giá kỹ thuật và giấy phép                   | [Backlog đợt 3](backlog.md#đợt-3--công-cụ-chuyên-biệt-codec-và-nhiều-đầu-ra) |
| Đợt 4: AI trên thiết bị          | Duyệt mở rộng, benchmark và giấy phép model                         | [Backlog đợt 4](backlog.md#đợt-4--ai-chạy-hoàn-toàn-trên-thiết-bị)           |
| Ngôn ngữ                         | English + Français đã live; locale tiếp theo chờ dữ liệu và yêu cầu | [Language plan](language-plan.md)                                            |

Các lựa chọn này chưa phải lệnh triển khai. Chi tiết tương lai chỉ giữ ở backlog/language plan; tiến độ MVP chỉ cập nhật ở tài liệu này.

## SEO và marketing — kế hoạch 30 ngày

**Lập ngày 13/11/2026. Lịch đề xuất: 14/11–13/12/2026, múi giờ Asia/Saigon.** Ngày 1 là ngày bắt đầu thực hiện; nếu bắt đầu muộn, dời cả lịch và giữ thứ tự phụ thuộc. Đây là kế hoạch được yêu cầu, **chưa phải lệnh triển khai route, bật tracking, đăng bài, gửi email hoặc deploy**. Trạng thái công việc mới được theo dõi bằng checkbox từng ngày ở dưới; không tạo một plan/tracker trùng ở file khác.

### S01 — Mục tiêu, nguồn lực và cách hiểu “lên top”

Mục tiêu tháng đầu: hoàn thiện nền tảng crawl/index, đáp ứng tốt một nhóm nhu cầu chuyển đổi ảnh cụ thể, có người dùng thật và dữ liệu để chọn việc tháng sau. Từ khóa rộng như `compress image` là hướng dài hạn; không hứa top 1/top 3 trong 30 ngày. Google lưu ý hiệu quả SEO thường cần nhiều tháng để thấy, và không ai bảo đảm hạng đầu: [hướng dẫn của Google](https://developers.google.com/search/docs/fundamentals/do-i-need-seo).

Giả định thực hiện:

- Một chủ dự án + Codex hỗ trợ khi được giao việc; khoảng **2–3 giờ/ngày**, tổng ngân sách thời gian khoảng 75–90 giờ. Lịch là công việc dự kiến, không phải deadline bắt buộc.
- Ngân sách quảng cáo tháng đầu: **0**; dùng công cụ miễn phí và kênh do chủ dự án quản lý. Không cần mua Ahrefs/Semrush để bắt đầu; số volume/KD chưa đo thì để “chưa có dữ liệu”.
- Thị trường đầu tiên: nội dung **tiếng Anh**, thử nhóm frontend developer, designer/freelancer cần xử lý một ảnh. Xem US/UK/Canada/Australia trong GSC như các phân khúc thử nghiệm, không mặc định đây là nguồn nhu cầu lớn nhất.
- Chủ dự án cung cấp quyền GSC/Bing/analytics, quyết định tên công khai/kênh liên hệ, rà chính sách và tự đăng nội dung bên ngoài hoặc giao rõ từng hành động. Codex không tự nhắn người khác từ kế hoạch này.
- Giữ bốn tool JPG/PNG/WebP hiện tại. Các trang chuyển đổi dùng lại engine đã có; không thêm backend, batch/ZIP, tài khoản, codec mới, CMS hoặc i18n trong tháng này. Đa ngôn ngữ theo [plan riêng](language-plan.md), được đánh giá lại ngày 30.
- Cân nhắc thực thi sau khi người dùng yêu cầu. Mỗi đợt được triển khai phải qua tiêu chí phát hành; một ngày chưa đạt có thể dời việc ngày sau, không xuất bản cho đủ lịch.

### S02 — Hiện trạng đã biết và dữ liệu cần lấy

| Hạng mục                                    | Bằng chứng/trạng thái tại lúc lập kế hoạch                               | Việc tiếp theo                                                                           |
| ------------------------------------------- | ------------------------------------------------------------------------ | ---------------------------------------------------------------------------------------- |
| Bốn tool thật, sáu URL indexable            | Đã kiểm tra code và production; sitemap có Home, All tools, bốn tool     | Dùng làm nền, không tạo lại                                                              |
| HTTPS canonical và HTTP redirect            | Kiểm tra live 13/11: HTTP trả 301 về HTTPS                               | Theo dõi sau thay đổi; không ghi còn thiếu                                               |
| Robots/sitemap                              | HTTP 200, robots cho crawl và trỏ sitemap index                          | Xác nhận submit thành công trong GSC/Bing                                                |
| Cloudflare beacon                           | Lượt audit trước trong phiên 13/11 thấy script 200 và `/cdn-cgi/rum` 204 | Kiểm tra dashboard, hostname và khoảng thời gian; beacon không chứng minh số liệu đầy đủ |
| GA4/custom event                            | Chưa có triển khai trong repo                                            | Chủ dự án chọn cách đo trước khi gắn                                                     |
| Metadata/H1/HTML                            | Title, description, canonical, một H1; nội dung Astro prerender          | Cải thiện ý định tìm kiếm và nội dung của từng trang                                     |
| JSON-LD, OG image, llms.txt                 | Chưa có trong code; llms.txt live trả 404 khi kiểm tra                   | Lập lịch bổ sung có kiểm chứng                                                           |
| GSC/Bing, impressions, clicks, indexed URLs | Chưa có dữ liệu tài khoản được cung cấp                                  | Không coi thiếu dữ liệu là 0 lượt hoặc chưa được index                                   |
| Nhu cầu từ khóa, doanh thu đối thủ          | Chưa có dữ liệu định lượng                                               | Không ghi volume/KD/doanh thu ước đoán thành sự thật                                     |
| Thiết bị thật                               | UAT iOS/Android còn chờ                                                  | Test trước khi đẩy mạnh phân phối                                                        |

### S03 — Nghiên cứu đối thủ và hướng cạnh tranh

Khảo sát các trang công khai ngày 13/11/2026. Đây là phân tích trang và mẫu truy vấn, **không phải bảng thứ hạng Google theo quốc gia, báo cáo traffic hay doanh thu**. Chưa thử benchmark engine của đối thủ; không suy ra chất lượng tương đương hoặc hơn họ.

| Trang tham khảo                                                | Điều quan sát được trên trang của họ                                  | Quyết định cho Imagefold                                                                                    |
| -------------------------------------------------------------- | --------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------- |
| [iLoveIMG Compressor](https://www.iloveimg.com/compress-image) | Tác vụ chính rõ, chọn ảnh ngay, điều hướng sang các công cụ liên quan | Tool ở trên; hướng dẫn ngắn ở dưới; tránh hero/nội dung làm đẩy workspace xuống                             |
| [TinyPNG](https://tinypng.com/)                                | Định vị nén/chuyển ảnh, có hệ sinh thái tích hợp                      | Nêu đúng giới hạn PNG native của mình; chỉ so chất lượng khi đã đo thật                                     |
| [Squoosh](https://squoosh.app/)                                | So sánh ảnh và xử lý local đã là lợi ích được quảng bá công khai      | “Không upload” không phải lợi thế độc quyền; cần UX ít bước và minh chứng riêng                             |
| [CloudConvert PNG to JPG](https://cloudconvert.com/png-to-jpg) | Một URL phục vụ đúng cặp định dạng, kèm công cụ trên trang            | Trang biến thể phải chạy được đúng tác vụ, không chỉ đặt link về converter chung                            |
| [Stayput WebP to PNG](https://stayput.dev/webp-to-png)         | Cũng quảng bá xử lý local và giải thích alpha/file lớn hơn            | Đi vào trường hợp dùng cụ thể, hướng dẫn và ví dụ có nguồn; không gọi privacy là thị trường chưa có đối thủ |

**Định vị thử nghiệm:** “Simple image tools. Your files stay on your device.” Bằng chứng là luồng thật, vạch so sánh, file tải đúng và demo Network; không dùng lời hứa “an toàn tuyệt đối”, “nhỏ nhất thị trường”, “không mất chất lượng” cho JPEG/WebP lossy hoặc “offline” trước khi kiểm chứng chế độ offline.

**Nhóm ưu tiên:** người có một ảnh cần đổi WebP để dùng trong ứng dụng khác; designer cần PNG→JPG với nền đúng; người cần giảm byte JPG giữ nguyên pixel. Đánh giá nhu cầu qua người dùng/GSC, thay vì mở rộng sang định dạng hoặc tính năng chưa hỗ trợ để đuổi theo từ khóa lớn.

### S04 — Bản đồ từ khóa và trang đích

Thứ tự là **giả thuyết sản phẩm theo mức khớp chức năng và truy vấn quan sát được**, không phải điểm độ khó tìm kiếm đã được đo. Mỗi ý định chính có một trang chủ sở hữu. Synonym JPG/JPEG dùng chung URL, không nhân bản trang.

| Cụm truy vấn                                                                            | Trang chủ sở hữu                              | Vai trò/cách xử lý                                                                            |
| --------------------------------------------------------------------------------------- | --------------------------------------------- | --------------------------------------------------------------------------------------------- |
| `free image tools`, `private image tools`, `Imagefold`                                  | `/`                                           | Brand và giới thiệu bộ tool; không cố nhét mọi từ khóa chuyển đổi vào title                   |
| `all image tools`                                                                       | `/tools/`                                     | Danh mục bốn tool; không thêm danh mục rỗng                                                   |
| `compress image`, `compress jpeg without uploading`, `reduce jpg size without resizing` | `/compress-image/`                            | Trang thực hiện tác vụ nén; không hứa mọi PNG đều nhỏ hơn                                     |
| `resize image pixels`, `resize image without stretching`                                | `/resize-image/`                              | Nhập kích thước và khóa tỉ lệ; không hứa giữ độ nét khi phóng lớn                             |
| `crop image online`, `crop image 1:1`                                                   | `/crop-image/`                                | Crop thật; giải thích preset ngay trong trang hiện tại                                        |
| `image format converter`                                                                | `/convert-image/`                             | Trang tổng quát, chọn được các định dạng hỗ trợ                                               |
| `png to jpg`, `png to jpeg white background`, `png to jpg no upload`                    | `/png-to-jpg/`                                | Ưu tiên 1: đổi thật, chọn nền, giải thích mất alpha                                           |
| `webp to png`, `webp to png transparent`, `webp to png no upload`                       | `/webp-to-png/`                               | Ưu tiên 1: giữ alpha khi nguồn có alpha, báo PNG có thể lớn hơn                               |
| `webp to jpg`, `webp to jpeg converter`                                                 | `/webp-to-jpg/`                               | Ưu tiên 2: tương thích JPG, chọn nền khi nguồn có alpha                                       |
| `jpg to webp`, `jpeg to webp`                                                           | `/jpg-to-webp/`                               | Ưu tiên 2: codec browser; không bảo đảm nhỏ hơn ở mọi quality                                 |
| `why png turns black when converted to jpg`                                             | `/guides/png-to-jpg-background/`              | Giải thích vấn đề nền và cách xử lý; CTA tới tool, không cạnh tranh cùng ý định “convert now” |
| `image file size vs dimensions`, cách giảm byte nhưng giữ pixel                         | `/guides/reduce-photo-size-without-resizing/` | Bài giải thích có ví dụ đo thật; CTA Compressor                                               |
| `webp vs jpg vs png`, `which image format to use`                                       | `/guides/webp-vs-jpg-vs-png/`                 | Chọn định dạng theo alpha/chữ/ảnh chụp, bảng ví dụ; CTA các cặp chuyển đổi                    |

Ngày 5 kiểm tra lại 20–30 biến thể truy vấn với country/device ghi rõ. Mỗi cụm giữ: truy vấn, ý định, URL đang sở hữu, trang cạnh tranh quan sát được, đặc điểm khác biệt, ngày/nguồn và volume nếu thực sự có. Không cần tạo route cho từng biến thể câu chữ. GSC bắt đầu có dữ liệu thì bổ sung truy vấn thực tế và loại bỏ giả thuyết không khớp.

### S05 — Route cần bổ sung và tiêu chí cụ thể

**Tối đa 17 URL trong sitemap theo phạm vi hiện tại**: sáu route ban đầu, ba trang Privacy/About/Contact đã phát hành và tối đa tám route preset/guide còn lại. Contact thay Terms trong đợt trang thông tin theo yêu cầu chủ dự án; Terms chưa được duyệt triển khai. Đây là trần phạm vi, không phải chỉ tiêu phải đạt bằng cách phát hành trang mỏng. Robots/llms/ảnh OG không tính là HTML route trong tổng này. Ba trang thông tin đã có; preset/guide còn lại chưa tạo. Checkbox thực thi nằm ở lịch ngày.

| Ưu tiên / ngày | Route dự kiến                                 | Nội dung/chức năng phải có trước khi publish                                                                                                                                               |
| -------------- | --------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| P0 / D03       | `/privacy/`                                   | Mô tả ảnh xử lý trên thiết bị, bộ nhớ tạm, metadata khi xuất và analytics/hosting thực tế; chủ dự án rà thông tin liên hệ/trách nhiệm, không tuyên bố “không thu dữ liệu gì” khi có beacon |
| P0 / D03       | `/contact/`                                   | Đã phát hành: email do chủ dự án cung cấp, mailto thật và hướng dẫn báo lỗi; không form giả.                                                                                               |
| P0 / D03       | `/about/`                                     | Imagefold làm gì/cho ai, cách xử lý ảnh, bốn tool đang chạy, tên/kênh hỗ trợ thật được chủ dự án chọn; không bịa doanh nghiệp, địa chỉ, giải thưởng hay đánh giá                           |
| P1 / D09       | `/png-to-jpg/`                                | Chỉ nhận PNG trên trang này; đầu ra JPG; nền trắng mặc định và đổi màu được; quality; preview và download; minh họa alpha trước/sau                                                        |
| P1 / D10       | `/webp-to-png/`                               | Chỉ nhận WebP tĩnh; đầu ra PNG; giữ alpha khi có, giữ pixel đã orientation; ví dụ byte trước/sau và lưu ý dung lượng tăng                                                                  |
| P1 / D11       | `/webp-to-jpg/`                               | Chỉ nhận WebP tĩnh; đầu ra JPG; quality và nền cho alpha; file tên/MIME đúng và hướng dẫn khả năng tương thích                                                                             |
| P1 / D12       | `/jpg-to-webp/`                               | Nhận JPG/JPEG thực; đầu ra WebP khi có encoder; lỗi hỗ trợ rõ; quality, preview, byte trước/sau, không trả PNG trá hình                                                                    |
| P2 / D13       | `/guides/png-to-jpg-background/`              | Giải thích alpha/JPG, ví dụ nền đen/trắng tự tạo, cách chọn nền ở Imagefold và link tool; không hứa JPG trong suốt                                                                         |
| P2 / D17       | `/guides/reduce-photo-size-without-resizing/` | Phân biệt byte/pixel, thử chất lượng trên cùng ảnh mẫu, file thật và crop chi tiết; nói rõ PNG native và giới hạn 25 MiB/64 MP                                                             |
| P2 / D19       | `/guides/`                                    | Chỉ publish khi ít nhất hai bài thật đã có; danh sách có tóm tắt, link hoạt động, metadata riêng; không tạo blog rỗng trước                                                                |
| P2 / D22       | `/guides/webp-vs-jpg-vs-png/`                 | Bảng quyết định theo loại ảnh, alpha, kích thước và ví dụ; nêu khác biệt browser/codec; link tool/preset tương ứng                                                                         |

**Các route chưa chọn trong tháng này:** `/jpg-to-png/`, `/png-to-webp/` chỉ xem xét tiếp khi có nhu cầu và đủ nội dung riêng. Không mở `/compress-jpg/` song song với trang nén hiện tại chỉ để nhắm synonym. Các route `100kb`, HEIC/AVIF/GIF/SVG/PDF, circle crop, remove background, passport/DPI, bulk và ZIP chờ chức năng/phạm vi được duyệt; không tạo landing page cho chúng.

Gợi ý title đầu vào cho layout (layout đã tự nối `| Imagefold`, tránh nối hai lần):

| Trang          | Title gợi ý                                   |
| -------------- | --------------------------------------------- |
| Home           | Free Image Tools, No Uploads                  |
| Compressor     | Compress JPG, PNG & WebP Online               |
| Resizer        | Resize Images by Pixels Online                |
| Cropper        | Crop Images Online — Free & Private           |
| Converter tổng | Convert JPG, PNG & WebP Online                |
| PNG→JPG        | PNG to JPG Converter — Choose Your Background |
| WebP→PNG       | WebP to PNG Converter — Keep Transparency     |
| WebP→JPG       | WebP to JPG Converter — Free, No Upload       |
| JPG→WebP       | JPG to WebP Converter — Free, No Upload       |

Đây là bản nháp cần kiểm tra theo query/SERP và hiển thị mobile, không phải cam kết Google sẽ dùng đúng title. Mô tả meta phải nói đúng tác vụ/lợi ích/giới hạn; không dùng cùng một đoạn thay tên format cho tất cả trang.

### S06 — Hợp đồng triển khai và chất lượng SEO

**Preset phải hoạt động thật.** Hiện `ConverterWorkspace` không nhận preset; `selectFiles` còn tự đặt lại đích theo định dạng nguồn. Thêm riêng route Astro sẽ chưa đủ. Khi được yêu cầu triển khai:

- Dùng lại `convertImage` và workspace hiện có; thêm prop preset nhỏ có kiểu `{ source: ImageFormat; target: ImageFormat }` cho bốn cặp thực sự dùng. Converter tổng giữ hành vi hiện tại; các trang preset giữ đích cố định và có link về converter tổng để đổi tác vụ.
- Nguồn được kiểm tra bằng nội dung file, không chỉ extension; nhận JPG/JPEG là cùng format. Chọn sai nguồn báo lỗi trên trang và cung cấp link converter tổng; đóng bitmap/thu hồi URL của ảnh bị từ chối.
- Đích đúng ngay từ đầu, sau chọn ảnh khác và sau reset; không bị nhánh `setFormat` hiện tại ghi đè. Nền/quality/alpha đúng format; báo không hỗ trợ encoder và không tự đổi định dạng.
- Metadata và nội dung preset riêng ở page/config nhỏ khi có nhiều consumer thật; giữ bốn ToolId, không làm Home phình thành danh sách 8 “tool” trùng engine. Preset được truy cập từ Converter/related links; giữ bộ SVG hiện tại.
- Nội dung chính và metadata do Astro prerender. Workspace vẫn React island; không tạo SPA, CMS, database hoặc một framework SEO tổng quát.
- Mỗi route preset có ít nhất một ví dụ khác biệt, hướng dẫn ngắn và câu trả lời đúng vấn đề riêng. Không có chỉ tiêu số từ bắt buộc; tool vẫn ở đầu, bài giải thích dài nằm ở Guides hoặc disclosure.

**Gate phát hành áp dụng cho mọi route mới/cập nhật:**

1. HTTP 200 trên URL chuẩn HTTPS có trailing slash; title/description/H1/canonical riêng và đúng intent; một H1, link nội bộ thật, không orphan.
2. Tool preset xuất file có chữ ký/MIME/đuôi/pixel/alpha/nền đúng; thử nguồn sai, EXIF, reset/đổi ảnh, encoder không hỗ trợ, keyboard và 320 px. Trang không chạy đúng intent chưa được phát hành/index.
3. JSON-LD mô tả nội dung có thật, khớp phần hiển thị. Có thể dùng `WebSite` và `WebApplication`; breadcrumb có thật ở Guides. Không khai báo SearchAction khi không có search hoặc rating/review chưa tồn tại. Rich-result eligibility khác schema hợp lệ; xem [Google Software App](https://developers.google.com/search/docs/appearance/structured-data/software-app).
4. OG image là tài nguyên thật, URL tuyệt đối tải được; ảnh minh họa có quyền sử dụng, alt đúng nội dung. `llms.txt` nếu thêm chỉ tóm tắt/link tới trang hoạt động; không sinh `llms-full.txt` trùng toàn site để chạy theo SEO. [Google AI features](https://developers.google.com/search/docs/appearance/ai-features) không đòi file AI đặc biệt.
5. Thử thiết bị iOS/Android thật cho luồng được quảng bá, lỗi có thể phục hồi; ghi hạn chế. Chạy `pnpm format`, `pnpm validate` và E2E theo thay đổi; xem lại screenshot và smoke production khi deploy đã được yêu cầu.
6. Chỉ thêm trang hoàn chỉnh vào sitemap; self-canonical, không canonical mọi preset về converter tổng. Nếu nội dung thực sự trùng một intent thì gộp/redirect, không nhân trang. Sitemap cập nhật qua build/deploy; không submit lại hàng ngày hoặc liên tục yêu cầu index.

Theo [Google spam policies](https://developers.google.com/search/docs/essentials/spam-policies), cần tránh doorway/scaled-content/link spam. Dùng chung engine không thay cho nội dung và tác vụ riêng. Chất lượng trang và giá trị thực quan trọng hơn số URL: [people-first content](https://developers.google.com/search/docs/fundamentals/creating-helpful-content).

### S07 — Đo lường và mục tiêu tháng đầu

**Phân biệt đầu ra kiểm soát được và kết quả kỳ vọng.** Các con số kỳ vọng dưới đây là giả thuyết để kiểm tra với nguồn lực trên, không phải dự báo traffic/doanh thu hay điều kiện để nói SEO đã thành công.

| Nhóm               | Mục tiêu / cách đo                                                                                                | Baseline                                        |
| ------------------ | ----------------------------------------------------------------------------------------------------------------- | ----------------------------------------------- |
| Kỹ thuật           | URL phát hành 200/canonical/sitemap đúng; không lỗi chặn xử lý ảnh; Pages/URL Inspection có trạng thái được lưu   | Sáu URL live; số đã index chưa được cung cấp    |
| Sản phẩm/nội dung  | Hoàn thiện bốn trang tool gốc; tối đa bốn preset, ba trang trust, ba guide và một hub có nội dung thật            | Bốn tool gốc có thật; 11 route đề xuất chưa tạo |
| Phân phối          | Ba demo gốc, khoảng sáu bài hữu ích trên kênh cá nhân, hai profile/listing đúng ngành, một lần launch có chuẩn bị | Chưa có bằng chứng chiến dịch                   |
| Người dùng         | Tiếp cận 10 người phù hợp để mời test tự nguyện; cố gắng có ít nhất năm phản hồi cụ thể                           | Chưa đo                                         |
| Traffic            | Mục tiêu thử nghiệm 100–300 visits từ kênh phù hợp trong 30 ngày; tách organic search/referral/social             | Chưa có dashboard export; không điền 0 giả      |
| Search             | Theo dõi branded + các cụm long-tail có impressions/clicks; chọn tối đa ba cơ hội có dữ liệu để tối ưu tháng 2    | Không hứa top 10/head term trong tháng đầu      |
| Chất lượng sử dụng | Nếu có event hợp lệ: hoàn thành tác vụ và click tải kết quả; kiểm tra lỗi theo tool/browser                       | Chưa có custom event                            |

**Cách đo thực tế:**

- GSC: query, page, country, device, clicks, impressions, CTR và average position. Average position không phải vị trí cố định của mọi người dùng. Đọc dữ liệu theo cùng phân khúc; không so CTR của query branded với non-branded hoặc hai vị trí khác nhau.
- Cloudflare Web Analytics: visits/pageviews/referrer/country và hiệu năng khi dashboard thực sự có dữ liệu. Beacon phản hồi 204 không chứng minh từng lượt đều được tính. Cloudflare không ghi query strings theo [FAQ](https://developers.cloudflare.com/web-analytics/faq/); nếu chỉ dùng công cụ này, không báo có attribution UTM/conversion chưa đo được.
- Nếu chủ dự án chọn GA4: cần Measurement ID, phạm vi dữ liệu/consent phù hợp và tag thực tế. Dùng `tool_start`, `tool_success`, `tool_error`, `result_download_click`; chỉ tham số tool/format/outcome/error code có kiểm soát. Không gửi ảnh, filename, EXIF, blob URL, nội dung lỗi chứa dữ liệu cá nhân hoặc ID gắn với ảnh.
- Để ghép start/success/click, có thể dùng operation ID ngẫu nhiên chỉ trong bộ nhớ của lượt xử lý, không lưu ảnh/ID vào URL hoặc storage. Gửi mỗi sự kiện một lần cho cùng kết quả; Compressor trả gốc do không nhỏ hơn có outcome `unchanged`, không ghi nhận như giảm byte thành công.
- `completion_rate = số operation có tool_success / số operation có tool_start`; `download_click_rate = số operation có click tải / số operation thành công`. Click tải không chứng minh người dùng đã lưu file trên hệ điều hành. Chỉ tính khi provider/event đã được kiểm chứng, có ghi giới hạn của dữ liệu quan sát được.
- Gắn UTM cho link chiến dịch khi có công cụ đọc UTM: `utm_source` là kênh, `utm_medium` là social/community/referral, `utm_campaign=launch_30d`; không nhét keyword/ảnh/filename vào query. Canonical giữ URL sạch, sitemap không chứa UTM.

Mẫu scoreboard cập nhật D01/D07/D14/D21/D30 ngay trong mục này, hoặc liên kết export do chủ dự án cung cấp; không đưa dữ liệu tài khoản riêng/khóa API vào repo:

| Mốc | URL live / index đã xác minh | GSC impressions / clicks | Visits + nguồn chính         | Operations / click tải nếu đã đo | Phản hồi / lỗi chặn | Quyết định                                      |
| --- | ---------------------------- | ------------------------ | ---------------------------- | -------------------------------- | ------------------- | ----------------------------------------------- |
| D01 | 9 live; index chờ dữ liệu    | Chờ dữ liệu              | Có dashboard; chưa có export | Chưa đo                          | Chưa có tổng hợp    | Setup xong theo chủ dự án; xem lại khoảng 16/11 |
| D07 | Chưa thực hiện               | Chưa thực hiện           | Chưa thực hiện               | Chưa thực hiện                   | Chưa thực hiện      | —                                               |
| D14 | Chưa thực hiện               | Chưa thực hiện           | Chưa thực hiện               | Chưa thực hiện                   | Chưa thực hiện      | —                                               |
| D21 | Chưa thực hiện               | Chưa thực hiện           | Chưa thực hiện               | Chưa thực hiện                   | Chưa thực hiện      | —                                               |
| D30 | Chưa thực hiện               | Chưa thực hiện           | Chưa thực hiện               | Chưa thực hiện                   | Chưa thực hiện      | Chọn tháng 2                                    |

### S08 — Phân phối, tài sản marketing và quy tắc kênh

**Kênh chính thử nghiệm:** tài khoản X cá nhân bằng tiếng Anh, ba demo video ngắn, một cộng đồng liên quan được chọn sau khi đọc rules. Nếu chủ dự án không dùng X, chọn LinkedIn cá nhân ngay D01 và giữ một kênh chính cả tháng; không chia sức cho mọi mạng. Có thể dành 15–20 phút/ngày từ D05 cho 1–2 câu trả lời hữu ích tại nơi người dùng đang hỏi đúng vấn đề.

| Tài sản             | Nội dung cụ thể                                                                                                                                 | Đích và cách tái sử dụng                                                          |
| ------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------- |
| Demo A, 15–25 giây  | PNG tự tạo có alpha → JPG nền trắng/màu, cho thấy preview và file tải                                                                           | D09/D16; link `/png-to-jpg/`, chèn cùng ví dụ trong guide nền                     |
| Demo B, 15–25 giây  | WebP alpha → PNG, xem pixel/alpha và byte thật; giải thích file có thể lớn hơn                                                                  | D10/D20; link `/webp-to-png/`                                                     |
| Demo C, 15–25 giây  | JPG cùng kích thước, quality 80/50, vạch so sánh và byte thật                                                                                   | D17/D23; link Compressor hoặc guide tương ứng                                     |
| Bộ mẫu có phép dùng | Hai ảnh chụp tự sở hữu/được cấp phép, hai ảnh alpha tự tạo, hai ảnh chữ/screenshot tự tạo; ghi nguồn, quyền dùng, browser, pixel, byte, quality | D05/D18/D22; không dùng `IMG_0130.jpg` hoặc ảnh người dùng riêng tư làm marketing |
| Launch kit          | Logo thật, 2–3 screenshot, demo, mô tả tiếng Anh, first comment, danh sách giới hạn và trả lời câu hỏi                                          | D24–D26; chuẩn bị trước khi launch                                                |

Các bài đăng cụ thể để soạn (chủ dự án rà và đăng):

- Demo alpha: “PNG to JPG drops transparency. Here’s how to choose the background instead of getting an unexpected result.” Kèm demo A và link đúng tool, công khai mình là người làm Imagefold.
- Mẹo byte/pixel: “A smaller file doesn’t have to mean a smaller picture.” Kèm số đo thật, format/quality/browser và giới hạn; không nêu % tiết kiệm chưa đo.
- Gỡ hiểu lầm: JPG→PNG không phục hồi chi tiết đã mất; chuyển định dạng khác thay extension. Liên kết bài chọn format khi bài đó đã có.
- Build note: giải thích một quyết định UX hoặc cách kiểm chứng không upload bằng Network, mời góp ý một thao tác cụ thể; không đăng lại cùng quảng cáo ở nhiều nhóm.

**Community:** chọn tối đa hai nơi liên quan (ví dụ cộng đồng maker hoặc nhóm designer/dev), đọc rules/điều kiện tài khoản/self-promotion trước. Mục tiêu là giúp người có vấn đề thật; gắn link khi được phép và hữu ích. Disclosure vai trò founder. Không đăng hàng loạt, farm karma, mua vote hoặc kêu người khác upvote. Xem [Reddit spam policy](https://support.reddithelp.com/hc/en-us/articles/360043504051-Spam).

**Outreach:** chuẩn bị năm đề xuất cá nhân hóa cho tác giả danh sách tài nguyên/curator có chủ đề liên quan và kênh nhận đề xuất công khai. Chủ dự án gửi từng đề xuất nếu phù hợp; không scrape danh sách email hay tự gửi từ agent. Đề cập một lợi ích đúng nhu cầu, một URL hoạt động, demo thật và giới hạn; để người nhận tự quyết định. Không đặt quota backlink, trao đổi link hàng loạt hoặc trả tiền để lấy dofollow.

**Directory:** tối đa hai listing có người dùng phù hợp và điều khoản đã đọc (ứng viên: [AlternativeTo](https://alternativeto.net/) và một danh mục tool được xác minh D20). Dùng thông tin đúng, không tự gán nhãn open-source khi chưa chọn license. Việc được duyệt hoặc nhận backlink không được bảo đảm; đo referral/feedback thay vì chỉ đếm link.

**Launch:** mục tiêu D25 là Product Hunt nếu có tài khoản, gallery và sản phẩm sẵn sàng; tuân thủ [launch guide](https://help.producthunt.com/en/articles/17350772-launch-guide) và [quy định](https://www.producthunt.com/launch/how-product-hunt-works), không mua hunter/traffic hoặc yêu cầu upvote. Theo giờ trong dashboard và quy đổi về Asia/Saigon. Nếu chưa đủ điều kiện, thay D25 bằng buổi test có người dùng và bài demo trên kênh chính; không tạo landing page rỗng cho kịp launch. Show HN là phương án khác sau khi đánh giá độ phù hợp kỹ thuật và [guidelines](https://news.ycombinator.com/showhn.html), không tự launch đồng thời trên nhiều nơi.

### S09 — Lịch thực hiện từng ngày

Người thực hiện: **C** = Codex khi được giao việc; **U** = chủ dự án, giữ quyền tài khoản và các hành động xuất bản/giao tiếp bên ngoài. Thời lượng là tổng công việc chủ động dự kiến, không tính chờ crawl/duyệt nền tảng. Checkbox thể hiện tiến độ hiện tại; phân biệt source/local, production và xác nhận tài khoản của chủ dự án. Không coi việc viết plan là làm xong SEO.

#### D01 — 14/11 — Baseline và tài khoản — 2–3 giờ — U + C

- [x] Chủ dự án xác nhận phần setup hôm nay đã hoàn tất, gồm tài khoản/search engine/analytics đã trao đổi. Đây là xác nhận của chủ dự án; không phải agent có quyền xem dashboard hoặc đã đo được clicks/impressions.
- [x] Có Cloudflare Analytics, GTM/GA4 đã được kiểm tra trên production và email hỗ trợ công khai thật.
- [x] Ghi baseline: 9 URL live/sitemap, số URL Google index và impressions/clicks/visits chưa có export. Không ghi số chưa biết thành 0.
- [ ] Kiểm tra lại báo cáo khoảng 16/11 theo dự kiến của chủ dự án; dữ liệu có thể vẫn chưa đủ để đánh giá SEO. Ghi thời gian/country/device và cửa sổ báo cáo khi lấy số liệu.
- [ ] Xác nhận X hoặc LinkedIn làm kênh phân phối chính trước D05; chưa có lựa chọn cụ thể trong hội thoại.

#### D02 — 15/11 — Crawl và metadata — thực hiện sớm 14/11 — C

- [x] Audit bản build đủ 9 route indexable: 200, canonical sạch kể cả UTM, title/description riêng, robots/sitemap/internal links và 404/noindex; Home/tool có nội dung HTML khi tắt JavaScript. Không tràn ngang ở 320/1440 px.
- [x] HTTP production trả 301 về HTTPS. Domain chính là `imagefold.site`; `www.imagefold.site` chưa có DNS. Giữ apex canonical; chưa thay DNS hoặc hứa www đang redirect.
- [x] Tạo `/og-image.png` 1200×630 từ logo/icon thật, thêm metadata Open Graph và X large-image card toàn site; bổ sung WebApplication JSON-LD đúng chức năng cho bốn tool, không rating giả. Title bốn tool theo tác vụ tìm kiếm; mô tả Resizer/Cropper nêu đúng JPG/PNG/WebP và xử lý trên thiết bị.
- [x] Robots bổ sung `Disallow: /cdn-cgi/` theo [Cloudflare](https://developers.cloudflare.com/fundamentals/reference/cdn-cgi-endpoint/), không chặn asset/favicon/ảnh share. Sitemap vẫn đủ 9 URL canonical; không thêm route mỏng.
- [x] Lighthouse 13.6.0 mobile lab: Home và Compressor bản local đạt Performance/Accessibility/Best Practices/SEO 100/100/100/100. Home production hiện tại Performance 99; request analytics thu thập bị chặn khi đo, GTM vẫn tải. PageSpeed API trả 429 quota; không có kết quả PSI/CrUX mới để báo. Xem môi trường/giới hạn tại [testing](testing.md#seo-ngày-2--kiểm-chứng-14112026).
- [x] OG/schema/robots đã deploy và kiểm tra trên production 15/11 (release `7ea8032`); ảnh share trả 200. Crawler mạng xã hội có thể cache ảnh cũ; chưa xác nhận các nền tảng đã refresh cache.

#### D03 — 16/11 — Ba trang trust — hoàn thành sớm 14/11 — U + C

- [x] Chủ dự án cung cấp email công khai và yêu cầu làm About, Privacy Policy, Contact; ba trang đã deploy và kiểm chứng. Terms không được tự thêm.
- [x] Nội dung mô tả đúng xử lý ảnh, hosting/analytics/email, không contact giả; metadata riêng, footer và sitemap thật. Bằng chứng tại mục Trang thông tin và testing.

#### D04 — 17/11 — Đo sử dụng và test thiết bị — 3 giờ — U + C

- [ ] U chọn giữ Cloudflare-only hay dùng thêm GA4; nếu GA4 thì cung cấp Measurement ID và chốt cách thu thập/consent phù hợp trước khi gắn tag/event S07.
- [ ] Nếu triển khai event, kiểm tra start/success/error/click, dedupe, không có filename/ảnh và không tính click như file đã lưu; nếu chưa có thì ghi conversion “chưa đo”.
- [ ] U/C thử luồng chọn → xử lý → tải trên iOS Safari và Android Chrome thật, ghi máy/browser/ảnh/lỗi. **Đạt khi:** có kết quả hoặc lỗi chặn được đưa lên ưu tiên trước quảng bá; analytics không chặn lịch viết nội dung.

#### D05 — 18/11 — Khóa từ khóa và bộ mẫu — 2–3 giờ — C + U

- [ ] Đối chiếu 20–30 truy vấn ở S04, ghi ngày/country/device và 3–5 trang quan sát được cho mỗi cụm chính; volume không có thì để trống có nhãn.
- [ ] Chốt bốn cặp chuyển đổi, ý định guide, bộ sáu ảnh có quyền dùng; chọn tối đa hai cộng đồng và ghi rules/kênh nhận bài hiện hành.
- [ ] C/U lưu quyết định ưu tiên và nguồn ngay trong S04/S03; chuẩn bị năm câu hỏi mời người dùng test. **Đạt khi:** mỗi query chỉ có một URL chủ sở hữu, mẫu ảnh được phép công khai.

#### D06 — 19/11 — Làm mạnh bốn tool gốc — 3 giờ — C

- [ ] Hoàn thiện nội dung riêng cho Compressor/Converter/Resizer/Cropper: cách dùng, giới hạn thực, lỗi phổ biến và các quyết định chất lượng/alpha/metadata.
- [ ] Thêm ví dụ nhỏ có thật dưới tool/disclosure, giữ workspace và thao tác chính trước; related link theo bước tiếp theo hợp lý.
- [ ] Kiểm tra nội dung SSR, keyboard, reflow, không trùng title và không làm tăng tải script trên trang không cần. **Đạt khi:** gate đạt, nội dung giúp sử dụng tool thay vì chỉ thêm keyword.

#### D07 — 20/11 — Review tuần 1 và feedback sớm — 2 giờ — U + C

- [ ] Cập nhật scoreboard, kiểm tra GSC/Bing có đọc được sitemap, xử lý lỗi fetch/canonical/noindex thật; không yêu cầu index lặp lại chỉ vì chưa có impression.
- [ ] U mời 3–5 người phù hợp test tự nguyện qua kênh mình có quan hệ/được phép; hỏi về thao tác cụ thể và ghi phản hồi, không tự xem lời mời là phản hồi đã nhận.
- [ ] Chốt lỗi chặn trước tuần 2. **Đạt khi:** không còn lỗi chức năng đã biết chặn nguồn traffic định quảng bá; nếu có thì dùng D08 để sửa, dời preset sau.

#### D08 — 21/11 — Hỗ trợ preset converter — 3 giờ — C

- [ ] Triển khai preset source/target nhỏ theo S06; xử lý nhánh `setFormat` sau chọn/reset, input sai và nguồn ảnh bị từ chối; không thay thuật toán codec.
- [ ] Thử PNG→JPG, WebP→PNG/JPG, JPG→WebP, converter tổng không hồi quy; quality/background/unsupported encoder vẫn đúng.
- [ ] Bổ sung E2E preset, chạy validate, review diff. **Đạt khi:** hợp đồng preset chạy thật trước khi thêm route, không dựng bốn trang rỗng để chờ engine.

#### D09 — 22/11 — PNG→JPG và demo A — 3 giờ — C + U

- [ ] Hoàn thiện `/png-to-jpg/`: tác vụ tại chỗ, trắng/màu nền, ví dụ alpha, FAQ riêng, metadata và CTA đúng.
- [ ] Qua gate, liên kết từ Converter; kiểm tra download pixel/MIME/nền và source sai; sitemap chỉ cập nhật khi publish thật.
- [ ] U chuẩn bị/đăng demo A trên kênh chính khi trang sẵn sàng, công khai vai trò maker. **Đạt khi:** bài đăng dẫn tới đúng tác vụ và có số đo/ví dụ thật.

#### D10 — 23/11 — WebP→PNG và demo B — 3 giờ — C + U

- [ ] Hoàn thiện `/webp-to-png/` với sample alpha, thông báo PNG có thể lớn hơn, hướng dẫn tương thích; tránh claim phục hồi chất lượng đã mất.
- [ ] Test PNG signature/alpha/pixel và file lớn hơn, reset và nguồn sai; related link về converter và cặp JPG khi cần file ảnh không alpha.
- [ ] Quay demo B, chuẩn bị caption riêng. **Đạt khi:** route qua gate và ví dụ đo đúng, không đăng lại cùng một quảng cáo của D09.

#### D11 — 24/11 — WebP→JPG — 3 giờ — C

- [ ] Hoàn thiện `/webp-to-jpg/`, ví dụ ảnh chụp và ảnh alpha với nền chọn được; quality và preview đúng.
- [ ] Test tên/đuôi/MIME, nền, source sai/reset; kết nối internal link khi người dùng cần tương thích JPG.
- [ ] Publish theo gate khi đã được giao đợt triển khai. **Đạt khi:** trang có giá trị riêng theo tác vụ, không chỉ thay tên format trên nội dung D10.

#### D12 — 25/11 — JPG→WebP — 3 giờ — C

- [ ] Hoàn thiện `/jpg-to-webp/`, nhận cả JPEG/JPG đúng header; giải thích browser encode và quality thực tế.
- [ ] Test có/không encoder, kết quả lớn hơn, ảnh EXIF và reset; không tự đổi đích hoặc giả file WebP.
- [ ] Hoàn tất link điều hướng preset gọn trong Converter. **Đạt khi:** bốn preset được kiểm chứng, Home vẫn trình bày bốn tool chính.

#### D13 — 26/11 — Guide về nền PNG/JPG — 3 giờ — C + U

- [ ] Viết `/guides/png-to-jpg-background/` trả lời vấn đề nền, dùng ảnh alpha tự tạo và hướng dẫn làm thật ở `/png-to-jpg/`.
- [ ] Thêm hình trước/sau, alt, tác giả/đơn vị chịu trách nhiệm và ngày rà soát thật theo thông tin U xác nhận; link tool ↔ guide.
- [ ] Qua gate; U chia sẻ một mẹo hữu ích trên kênh chính. **Đạt khi:** giải quyết câu hỏi “vì sao/cách sửa”, không tái viết landing page giao dịch.

#### D14 — 27/11 — Review tuần 2 — 2 giờ — U + C

- [ ] Cập nhật scoreboard, xuất GSC theo page/query/country/device; kiểm tra URL mới đã được discover/index ra sao, không diễn giải sitemap Success là đã index.
- [ ] Kiểm tra theo dõi event nếu có, xem người test có tới Download và lỗi gì; hỏi thêm tối đa 2–3 người phù hợp.
- [ ] Chọn một nút thắt có bằng chứng (lỗi dùng, thiếu index, nội dung sai intent) và sửa trước mở thêm route. **Đạt khi:** có quyết định giữ/sửa/dời, không chỉ báo số trang đã tạo.

#### D15 — 28/11 — Soft launch cộng đồng — 2–3 giờ — U

- [ ] Kiểm tra lại rules của cộng đồng đã chọn; soạn một bài giới thiệu công khai vai trò, demo có ích và một câu hỏi UX cụ thể.
- [ ] U đăng một nơi được phép; nếu không đủ điều kiện thì dùng kênh cá nhân, không tạo account phụ/lách rule; phản hồi bình luận bằng thông tin thật.
- [ ] Ghi URL bài/kênh/referral và ít nhất một điều học được hoặc ghi rõ chưa có feedback. **Đạt khi:** có phân phối đúng ngữ cảnh, không lấy upvote làm bằng chứng xếp hạng SEO.

#### D16 — 29/11 — Sửa từ phản hồi và minh chứng privacy — 3 giờ — C + U

- [ ] Ưu tiên một đến hai lỗi UX/chức năng được người dùng xác nhận; chạy test đúng phạm vi sau sửa.
- [ ] U đăng build note/demo alpha A với góc nhìn khác hoặc minh chứng Network: ảnh xử lý tại máy, phân biệt request analytics với upload ảnh.
- [ ] Cập nhật FAQ từ câu hỏi thật; chỉ dùng quote/testimonial khi có phép và không đổi ý nghĩa. **Đạt khi:** thay đổi gắn với phản hồi cụ thể, không bịa phản hồi để làm social proof.

#### D17 — 30/11 — Guide byte và pixel, demo C — 3 giờ — C + U

- [ ] Viết `/guides/reduce-photo-size-without-resizing/` với cùng ảnh mẫu ở quality 80/50, kích thước pixel và số byte thật.
- [ ] Giải thích PNG native, khác biệt resize/compress, khi không nhỏ hơn sẽ nhận bản gốc; link Compressor và Resizer đúng ngữ cảnh.
- [ ] Quay demo C; kiểm tra nguồn mẫu/quyền dùng và gate. **Đạt khi:** không hứa giảm về 100 KB hoặc giữ chất lượng tuyệt đối.

#### D18 — 01/12 — Bảng thử nghiệm và outreach có chọn lọc — 3 giờ — U + C

- [ ] Tạo bảng sáu ảnh mẫu: input/output format, pixel, byte, quality, browser/version, ngày đo; crop chi tiết để xem bằng mắt. Quality 80 ở hai codec không được coi là chất lượng cảm nhận bằng nhau.
- [ ] Chọn năm curator/tác giả danh sách phù hợp có kênh nhận đề xuất; soạn thông điệp cá nhân hóa và một demo liên quan.
- [ ] U tự gửi khi phù hợp hoặc duyệt/giao rõ từng hành động; ghi trạng thái gửi/phản hồi riêng, không ghi chưa trả lời là từ chối. **Đạt khi:** không có số liệu bịa hoặc mass outreach.

#### D19 — 02/12 — Guides hub và internal links — 2–3 giờ — C

- [ ] Publish `/guides/` khi ít nhất hai guide hoàn chỉnh hoạt động; danh sách thật, mô tả ngắn, breadcrumb rõ.
- [ ] Kiểm tra tool ↔ preset ↔ guide theo S04; trang mới cách Home tối đa khoảng ba lần bấm; thêm Guides vào nơi điều hướng phù hợp, giữ header gọn.
- [ ] Crawl lại status/canonical/sitemap/ảnh/link. **Đạt khi:** không orphan, hub không rỗng và không có link tới guide chưa tạo.

#### D20 — 03/12 — Listing đúng ngành và tái sử dụng demo — 2 giờ — U

- [ ] Kiểm tra điều khoản của AlternativeTo và một directory liên quan trước khi gửi; chuẩn bị tên, mô tả, screenshot, format thật và URL chuẩn.
- [ ] U tạo/gửi tối đa hai listing phù hợp; ghi URL hoặc trạng thái chờ duyệt, không mua backlink/danh hiệu.
- [ ] Đăng demo B trên kênh chính và trả lời câu hỏi hữu ích. **Đạt khi:** hồ sơ chính xác, không gắn nhãn open-source hay rating khi chưa có cơ sở.

#### D21 — 04/12 — Review tuần 3 và kiểm tra AI access — 2 giờ — U + C

- [ ] Cập nhật scoreboard; xem trang nào có impressions, query đúng intent và kênh nào đem người thử thật; loại traffic bot/test nội bộ khi có cách lọc hợp lệ.
- [ ] Kiểm tra robots và Cloudflare không chặn crawler tìm kiếm mong muốn; phân biệt OAI-SearchBot với GPTBot theo [OpenAI](https://developers.openai.com/api/docs/bots).
- [x] Theo yêu cầu chủ dự án ngày 15/11, thêm `public/llms.txt` ngắn: giới thiệu Imagefold, sáu tool hoạt động, năm trang thông tin/danh mục, giới hạn xử lý thật và link absolute. Đã kiểm tra bản build/local; chưa commit/deploy. Đây là tài liệu tùy chọn, không hứa tăng thứ hạng hoặc được AI trích dẫn; không đếm bot là người dùng.

#### D22 — 05/12 — Guide chọn định dạng — 3 giờ — C + U

- [ ] Viết `/guides/webp-vs-jpg-vs-png/` dựa trên bộ mẫu D18: ảnh chụp/chữ/alpha, trade-off dung lượng/chất lượng/tương thích.
- [ ] Đưa bảng số đo thật và giới hạn đo; link tới cặp converter đúng, cập nhật hub và related link từ tool.
- [ ] Qua gate; U chia sẻ một kết luận có điều kiện từ bảng thử, không dùng “WebP luôn nhỏ nhất”. **Đạt khi:** bài hỗ trợ quyết định cụ thể và khác hai guide trước.

#### D23 — 06/12 — Tối ưu UX và hiệu năng theo dữ liệu — 3 giờ — C

- [ ] Xem phản hồi/analytics và Lighthouse lab theo từng route; tìm một vấn đề cụ thể về tải, thao tác, mobile hoặc lỗi, không tối ưu chỉ để đạt điểm 100.
- [ ] Sửa phần có bằng chứng, giữ xử lý local và không tải workspace ở trang hướng dẫn/trust; kiểm tra keyboard/320 px và ảnh lớn trên thiết bị mục tiêu.
- [ ] Validate/E2E và đo lại cùng điều kiện. **Đạt khi:** có before/after thật hoặc kết luận chưa cần đổi; không gắn tối ưu lab với hứa hẹn lên hạng.

#### D24 — 07/12 — Chuẩn bị launch kit — 2–3 giờ — U + C

- [ ] Chốt mô tả tiếng Anh, logo, 2–3 screenshot, demo, first comment và FAQ giới hạn; tài khoản nền tảng đáp ứng yêu cầu hiện hành.
- [ ] Test luồng từ link bài đăng tới tool và tải file, kiểm tra site mobile; chuẩn bị UTM khi provider đọc được, thời gian theo Asia/Saigon.
- [ ] U quyết định Product Hunt có phù hợp/sẵn sàng; nếu chưa thì chọn buổi user test thay thế D25. **Đạt khi:** không còn lỗi chặn, có thời gian trả lời người dùng, không lấy launch làm cớ phát hành tính năng giả.

#### D25 — 08/12 — Launch hoặc buổi thử có hướng dẫn — tối đa 3 giờ chủ động — U

- [ ] U xuất bản launch đã chuẩn bị khi đủ điều kiện, công khai vai trò và hướng dẫn thử một tác vụ; không nhờ mua vote/hunter hoặc gửi hàng loạt.
- [ ] Chia thời gian thành vài lượt trả lời bình luận; ghi câu hỏi, lỗi và traffic theo nguồn. Nếu không launch, dùng thời gian cho 3–5 lượt test có chủ đích.
- [ ] Ghi kết quả thực, kể cả không có tăng traffic. **Đạt khi:** có tương tác/quan sát sử dụng để học, không coi vị trí Product Hunt là thứ hạng Google.

#### D26 — 09/12 — Theo dõi sau launch — 2–3 giờ — U + C

- [ ] Phản hồi người đã hỏi, tái hiện lỗi được báo, ưu tiên lỗi mất ảnh/sai file/lỗi mobile; không mở rộng tool để chạy theo mọi yêu cầu mới.
- [ ] Nếu người dùng đồng ý, lưu câu phản hồi đúng ngữ cảnh; nếu không có sự cho phép thì chỉ dùng vấn đề tổng hợp không định danh.
- [ ] Rà các link/UTM và analytics để tránh đếm bot hoặc số click như người dùng hoàn thành. **Đạt khi:** không tồn lỗi chặn đã biết; feedback có hướng xử lý.

#### D27 — 10/12 — Theo dõi outreach và một case thực tế — 2 giờ — U + C

- [ ] U xem năm đề xuất D18, chỉ follow-up một lần với người/kênh phù hợp và chưa từ chối; không chase backlink hoặc thay email để tiếp tục gửi.
- [ ] Viết một bài ngắn trên kênh chính từ case/benchmark đã có phép dùng: vấn đề, thao tác, kết quả và giới hạn; không tạo route blog mới chỉ vì có một post.
- [ ] Ghi mention/listing/referral thật và câu hỏi sản phẩm. **Đạt khi:** có nguồn kiểm chứng, kể cả kết quả là chưa được duyệt/chưa nhận phản hồi.

#### D28 — 11/12 — Một thử nghiệm SEO có dữ liệu — 2–3 giờ — C + U

- [ ] Chọn một URL/query có impressions đủ để quan sát; ví dụ ngưỡng làm việc khoảng 200 impressions cùng phân khúc, không coi đó là bảo đảm ý nghĩa thống kê. Kiểm tra intent/canonical trước title.
- [ ] Nếu có cơ sở, đổi một yếu tố như title hoặc câu trả lời đầu trang, ghi ngày và giả thuyết; nếu mẫu quá ít thì tiếp tục thu thập/feedback, không gọi đây là A/B test.
- [ ] Không đổi slug tùy tiện hoặc sửa đồng thời mọi trang. **Đạt khi:** có giả thuyết và mốc so sánh, không kết luận hiệu quả SEO chỉ từ 1–2 ngày sau sửa.

#### D29 — 12/12 — Audit tổng và xử lý trùng intent — 3 giờ — C

- [ ] Rà toàn bộ URL đã phát hành: canonical, sitemap, robots, status, noindex, metadata, schema, OG, link/ảnh và preset sau reset; không lấy tổng 17 làm chỉ tiêu ép publish.
- [ ] Xem GSC có chọn canonical khác, trang bị discover/crawl nhưng chưa index hay hai URL cạnh tranh cùng query; xác minh chất lượng/intent, gộp/301 chỉ khi thực sự trùng.
- [ ] Validate, E2E theo thay đổi, kiểm tra production khi deploy được yêu cầu. **Đạt khi:** có danh sách issue ưu tiên và bằng chứng, không đổi canonical để che vấn đề nội dung mỏng.

#### D30 — 13/12 — Tổng kết và chọn tháng 2 — 2–3 giờ — U + C

- [ ] Cập nhật scoreboard; so hai cửa sổ bảy ngày đầy đủ cùng phân khúc khi có dữ liệu, bỏ ngày chưa cập nhật đủ. Tách organic/social/referral, branded/non-branded; không suy ra quan hệ nhân quả từ launch hoặc một lần đổi title.
- [ ] Xếp tối đa ba cơ hội tiếp theo: cải thiện trang đang có tín hiệu, thêm một cặp chuyển đổi có nhu cầu thật, hoặc xem xét một locale trong plan ngôn ngữ; chưa tự triển khai tool/i18n ngoài phạm vi.
- [ ] Chốt giữ/dừng/thử tiếp các kênh, điều chỉnh nguồn lực tháng sau. **Đạt khi:** có dữ liệu/feedback hoặc ghi rõ còn thiếu; không tổng kết “đã lên top” khi chưa có bằng chứng country/device/query.

### S10 — Điều chỉnh lịch và tiêu chí kết thúc

- Nếu chỉ có dưới khoảng 60 giờ: ưu tiên nền tảng/trust + hai preset `/png-to-jpg/`, `/webp-to-png/` + hai guide đầu. Hai preset còn lại, guide thứ ba và launch lớn dời sang tháng sau; hub chỉ có khi đủ bài thật. Giữ 2–3 giờ/tuần để xem dữ liệu và nghe người dùng.
- Nếu D07 còn lỗi chặn hoặc chưa test được điện thoại: dành ngày preset đầu tiên để sửa/test, dời route/launch; không kéo traffic vào một luồng hỏng đã biết.
- Nếu D14 chưa có impressions: kiểm tra ownership/sitemap/status/canonical, URL Inspection và khả năng crawler truy cập. Không nhân thêm hàng chục trang, mua link hoặc yêu cầu index liên tục để “kích” site.
- Nếu có impressions nhưng ít click: xem query/country/device/vị trí và intent; chỉ sửa title/snippet khi có giả thuyết rõ. Nếu traffic có nhưng ít thao tác: xem UX/lỗi/khớp thông điệp trước khi viết thêm bài.
- Nếu dữ liệu không đủ hoặc dashboard/event chưa hoạt động: ưu tiên sửa đo lường và dùng test người thật; không điền metric ước đoán. Việc thêm analytics không đồng nghĩa đã đo được toàn bộ funnel.
- Tháng đầu hoàn thành khi các việc được chọn đã có bằng chứng, các lỗi chặn được xử lý/ghi lại, công cụ đúng quảng bá và có quyết định tháng 2. Top 1/top 3, số backlink, việc được duyệt listing/launch và doanh thu không phải kết quả được bảo đảm.

**Nguồn và giới hạn nghiên cứu:** nguồn Google/đối thủ/nền tảng được dẫn ngay ở phần liên quan; chính sách phải kiểm tra lại vào ngày đăng. Không có export GSC, Keyword Planner hoặc analytics riêng của Imagefold; kế hoạch từ khóa/KPI là giả thuyết cần kiểm chứng. Chỉ lập kế hoạch và cập nhật docs trong lượt này; chưa tạo route, tracking hoặc gửi/xuất bản nội dung marketing.
