# Kế hoạch đa ngôn ngữ — tiếng Pháp trước

## Blog bằng tiếng Pháp, Tây Ban Nha và Bồ Đào Nha — deployed 27/11/2026 (`e71bdb0`)

Chủ dự án hỏi vì sao blog không có ở các ngôn ngữ khác, rồi yêu cầu làm cho cả ba ngôn ngữ (26/11).

- [x] Ba bài (HEIC sang JPG, các định dạng ảnh, giảm kích thước pixel) dịch đủ sang `fr`, `es`, `pt-br`: nội dung, FAQ, chú thích hình, nhãn biểu đồ, chữ thay thế ảnh, đoạn code mẫu. Bài dịch ở `src/content/blog/<locale>/<slug>.mdx`, URL `/<locale>/blog/<slug>/`, ngày đăng 26/11.
- [x] Số liệu vẫn lấy từ file đo, viết theo kiểu từng nước qua `formatters()`: dấu phẩy thập phân, `Kio`/`Mio` và `21 %` ở tiếng Pháp, `21 %` ở tiếng Tây Ban Nha, `21%` ở tiếng Bồ Đào Nha.
- [x] Tên cài đặt iPhone, Windows và Mac lấy theo trang hỗ trợ Apple và Microsoft bản địa (ví dụ Le plus compatible, Más compatible, Mais Compatível; Aperçu, Vista Previa, Pré-Visualização). Nguồn có bản địa thì dẫn bản địa (Apple, Microsoft, MDN); nguồn chỉ có tiếng Anh ghi rõ "(en anglais)", "(en inglés)", "(em inglês)".
- [x] Ảnh bìa riêng cho từng ngôn ngữ và ảnh chụp tool HEIC và Resize bằng giao diện từng ngôn ngữ (`scripts/generate-blog-covers.mjs`). Ảnh bìa tiếng Anh vẽ lại trùng từng pixel với bản cũ.
- [x] Link Blog ở header, footer, thẻ "Dernier guide/Última guía/Guia mais recente" trên Home, link hướng dẫn trên trang HEIC và bốn trang chuyển đổi đều hiện ở mọi ngôn ngữ và trỏ tới bản cùng ngôn ngữ. Blog có hreflang EN/FR/ES/PT-BR/x-default; bộ chọn ngôn ngữ chuyển sang đúng bài dịch.
- [x] Deploy 27/11/2026 (release `e71bdb0`).
- [ ] Người bản ngữ đọc lại; chủ dự án gửi lại sitemap trên Search Console.

## Tiếng Bồ Đào Nha – Brazil (`pt-br`) — deployed 26/11/2026 (`13c836b`)

Chủ dự án chọn tiếp tiếng Bồ Đào Nha (Brazil) ngày 26/11, sau khi commit tiếng Tây Ban Nha (`3771bb6`). Văn phong Brazil, xưng `você`, từ quen dùng ở Brazil (baixar, celular, upload, print, cadastro).

- [x] Mã trong config và tiền tố URL là `pt-br` (`/pt-br/`); `languageTag` `pt-BR` dùng cho `<html lang>`, hreflang, link chuyển ngôn ngữ và `inLanguage`; `og:locale` `pt_BR`. Không cần đổi code nào khác ngoài config, dictionary, trang và các danh sách trong script.
- [x] `src/i18n/pt-br.json` đủ 1.292 message, tham số khớp; 22 trang `/pt-br/` và `dist/pt-br/404.html`; `public/og-image-pt-br.png`; mục Português (Brasil) trong `llms.txt`.
- [x] Test: kiểm tra toàn trang không JavaScript chạy cho `fr`, `es`, `pt-br` (hreflang thêm `pt-BR`); sitemap 92 URL; tải ảnh crop `-recortada.png` và mockup `mockup-nota.png`, `lang="pt-BR"`.
- [x] Deploy 26/11 cùng Mockup và tiếng Tây Ban Nha (release `13c836b`); bằng chứng ở [testing](testing.md).
- [ ] Người bản ngữ đọc lại; chủ dự án gửi lại sitemap lên Search Console.

## Tiếng Tây Ban Nha (`es`) — deployed 26/11/2026 (`13c836b`)

Chủ dự án chọn tiếng Tây Ban Nha làm ngôn ngữ thứ ba ngày 25/11, sau khi so với Việt, Bồ Đào Nha (Brazil), Đức và Nhật (lý do: lượng tìm kiếm công cụ ảnh lớn nhất, trải trên nhiều nước). Văn phong trung tính, xưng `tú`, tránh từ chỉ dùng ở một nước; tiêu đề SEO dùng "online" như người dùng hay gõ.

- [x] Hạ tầng nhiều ngôn ngữ: `src/config/locales.ts` là danh sách duy nhất (tên bản địa, `ogLocale`, tiền tố); `localePath`, `pageLocale`, hreflang, `og:locale`, ảnh chia sẻ, sitemap, `finalize-locales.mjs` và `check-i18n.mjs` đọc từ đó. Tên file tải về chuyển từ `locale === 'fr'` sang message (`fileSuffix…`, `zipName…`, `fileNameMockup`).
- [x] `src/i18n/es.json`: đủ 1.292 message, tham số khớp; các chữ giữ nguyên như tiếng Anh được liệt kê riêng cho `es` (tên meme, Legal, Original, Color, 4K…). 22 trang `/es/` (13 tool, 4 trang chuyển đổi, Home, All tools, About, Privacy, Contact, 404 + `dist/es/404.html`). Blog vẫn chỉ tiếng Anh.
- [x] `public/og-image-es.png` (script nhận tham số ngôn ngữ, giữ bảy tool đầu cho vừa một hàng); `llms.txt` có mục Español, đồng thời bổ sung Metadata và Mockup còn thiếu ở mục EN/FR.
- [x] Test: kiểm tra toàn trang không JavaScript chạy cho cả FR và ES (lang, canonical, hreflang EN/FR/ES/x-default, ảnh chia sẻ, không lộ chữ tiếng Anh, chỉ link chuyển ngôn ngữ mới ra khỏi `/es/`); sitemap 70 URL; tải file thật bằng tiếng Tây Ban Nha (`-recortada.png`, `maqueta-nota.png`).
- [x] Commit `3771bb6`, deploy 26/11 trong release `13c836b`.
- [ ] Người bản ngữ đọc lại bản dịch; chủ dự án gửi lại sitemap lên Search Console.

## Resize theo phần trăm — production 16/11/2026

- [x] Nhãn mode, field %, forecast, validation, chú thích 100%, hướng dẫn/SEO/Home/About/llms dịch EN/FR. Giá trị phần trăm hỗ trợ chấm/phẩy; số output dùng Intl theo locale. Không tạo route hoặc locale mới.
- [x] Regression chọn lọc 171/171 và xoay/focus 15/15 đạt trên ba engine; labels/metadata/server-rendered FR và zoom text 200% đã kiểm tra.
- [x] Commit/deploy `5138eab` ngày 16/11 qua CI main: 625 đạt/5 skip điều kiện/0 lỗi. Live EN/FR tám download phần trăm đúng kích thước; sitemap vẫn 24 URL.
- [ ] UAT thiết bị thật/native-speaker review còn chờ.

## Bổ sung đã phát hành — 16/11/2026

Meme Generator, 30 template/vùng chữ riêng và footer Facebook gọn đã lên production EN/FR, release `1ae7ca1` qua [CI main](https://github.com/dinhtintran/imagefold/actions/runs/43740777134). Hiện có **12 trang mỗi locale / 24 URL indexable và bảy tool mỗi bản**. CI 580 đạt/5 skip/0 lỗi; live 24 trang, 60 asset và tám download thật đạt, footer language guard giữ caption. UAT thiết bị thật/native-speaker review còn chờ; bằng chứng đầy đủ tại testing. Mục ngày 15/11 bên dưới giữ lịch sử triển khai local và release tiếng Pháp sáu tool trước đó.

## Bổ sung Meme Generator — 15/11/2026, local

- [x] Hai route `/meme-generator/` và `/fr/meme-generator/` dùng chung workspace/processing. Dịch label, placeholder, template, hướng dẫn, lỗi, trạng thái, accessibility và SEO; tên tác giả/nguồn và tên file người dùng giữ nguyên.
- [x] Footer đổi sang route tương ứng, guard giữ ảnh/caption khi huỷ; không lưu ảnh hoặc tự chuyển ngôn ngữ. Home/About/All tools có bảy tool; production đã phát hành 16/11.
- [x] Bổ sung nhãn 1–5 vùng chữ theo từng meme, placeholder/hướng dẫn và highlight theo focus; cập nhật metadata/guide để không còn mô tả mọi template là hai caption. Mocking SpongeBob giữ mixed case theo mặc định. Lượt kiểm tra vùng chữ đạt 138/138 trên ba engine, gồm luồng nhãn Pháp/5→1 vùng/đổi ảnh.
- [x] Bổ sung 26 meme theo yêu cầu (tổng 30); search/count/empty state dịch EN/FR. Giữ nguyên 26 tên meme chuẩn như tên riêng, allowlist i18n từng key có chủ đích, không bỏ kiểm tra bản dịch khác. Gallery mới qua 51/51 ca Meme trên ba engine.
- [x] Canonical/hreflang/schema hai chiều, hai OG có bảy icon, llms thêm link EN/FR; sitemap nay 24 URL trên production; bản 22 URL là release ngày 15/11.
- [x] 129/129 regression chọn lọc đạt trên ba engine, gồm Meme EN/FR; chi tiết tại testing.
- [ ] User UAT/native-speaker review còn chờ.
- [x] Commit/deploy đã hoàn tất 16/11. Các con số 22 URL/sáu tool trong phần phát hành dưới đây là bằng chứng release trước.

**Cập nhật 15/11/2026.** Chủ dự án yêu cầu tiếng Pháp là bản dịch đầu tiên, đầy đủ toàn site, với bộ chọn ngôn ngữ ở footer học cách tổ chức của iLoveIMG. Quyết định này thay thứ tự thử nghiệm tiếng Việt trong kế hoạch cũ.

**Trạng thái:** English + Français đã triển khai và deploy production ngày 15/11/2026, commit `bd233bd`. CI đầy đủ 442 đạt / 5 skip / 0 lỗi; live 22 trang và 12 download thật đạt. [Master plan](master-plan.md) theo dõi phát hành; [testing](testing.md) giữ bằng chứng và giới hạn. Thiết bị thật, đánh giá bản ngữ và Google indexing tiếp tục theo dõi riêng.

## 1. Kết quả phải đạt

Một người mở bất kỳ trang `/fr/` nào có thể đọc, chọn ảnh, gặp lỗi, chỉnh ảnh, tải kết quả và tìm hỗ trợ bằng tiếng Pháp. Nội dung đầy đủ gồm HTML, UI React, trạng thái hiếm, nội dung hỗ trợ tiếp cận và metadata. Không dùng dịch tự động phía trình duyệt, trang tiếng Pháp chứa nguyên nội dung tiếng Anh hoặc fallback tiếng Anh để gọi là hoàn thành.

Các ngoại lệ có chủ đích: thương hiệu Imagefold; nhãn ngôn ngữ bản địa English/Français; JPG/PNG/WebP, EXIF/GPS, px; số, hex màu, URL, mã lỗi nội bộ, khóa JSON-LD; tên file và chữ/logo do người dùng nhập. Giao diện hộp chọn file, trình quản lý tải xuống và thông báo do hệ điều hành/browser sở hữu dùng ngôn ngữ của thiết bị, ngoài quyền điều khiển của site. Chỉ UI và nội dung do Imagefold tạo được tính vào cam kết dịch đầy đủ.

### Quyết định đã chốt cho bản đầu

| Hạng mục       | Quyết định                                                                                                                                |
| -------------- | ----------------------------------------------------------------------------------------------------------------------------------------- |
| Locale         | `en` và `fr`; tiếng Pháp dùng chung cho người đọc tiếng Pháp, không mặc định là công ty/dịch vụ đặt tại Pháp                              |
| URL            | Giữ toàn bộ URL tiếng Anh; bản Pháp thêm `/fr/`, giữ slug hiện có và trailing slash                                                       |
| Điều hướng     | URL quyết định ngôn ngữ; không chuyển theo IP, không tự redirect theo ngôn ngữ browser; không cookie/localStorage chọn ngôn ngữ ở bản đầu |
| Bộ chọn        | Ở hàng cuối footer, globe + ngôn ngữ hiện tại + chevron; chỉ English và Français khi Pháp hoàn chỉnh                                      |
| Kiến trúc      | Astro static + React islands hiện có; từ điển JSON được TypeScript kiểm tra key và tham số, không thêm thư viện i18n/runtime dịch/SSR     |
| Tài nguyên ảnh | Ảnh vẫn ở browser; đổi ngôn ngữ là điều hướng trang, không chuyển ảnh qua URL, storage hoặc server                                        |
| Phát hành      | Làm theo các chặng dưới đây trên local; chỉ phát hành cả bản Pháp sau gate đầy đủ và lệnh commit/deploy                                   |

## 2. Khảo sát hiện trạng và cách không bỏ sót

- [x] Đọc source hiện tại, không dựa trên bản MVP bốn tool cũ: **12 route nguồn** (11 trang indexable + 404), **13 component tool**, **7 module image**; tổng 41 file trong pages/components/layouts/config/lib liên quan đến khảo sát nội dung.
- [x] Ghi nhận **31 chỗ format số cố định theo `en`** và **32 chỗ `throw new ImageProcessingError`**. Đây là chỉ số rà soát ban đầu, không phải tổng số message/key và không bao gồm hết catch, validation trả string hoặc thông báo động.
- [x] Đọc kế hoạch SEO/Home và `public/llms.txt` đang chờ commit; bản dịch phải bao phủ source mới này, không quay lại nội dung Home cũ.
- [x] Xem iLoveIMG English/Français và footer thực tế: language control nhỏ ở hàng dưới cùng, globe, tên bản địa, danh sách ngôn ngữ. Không học popup tự gợi ý chuyển ngôn ngữ của họ.
- [ ] Trước đổi code, lập bảng kiểm message ngay trong từng nhóm ở mục 4: file, ngữ cảnh/trạng thái, key, biến, bản EN/FR và ca kiểm thử. Không tạo thêm tài liệu kế hoạch hoặc handoff rời.
- [ ] Rà cả JSX text, string props, template literals, arrays cấu hình, `alt/title/placeholder`, aria/sr-only, SVG title, validation return string, catch/generic errors và CSS generated text. Không chỉ tìm text nằm giữa hai thẻ.

**Quy tắc đóng phạm vi:** mỗi dòng checklist ở mục 4 chỉ được tick khi bản Pháp đã dịch và nhánh hành vi được kiểm chứng. Một key có bản dịch chưa chứng minh nhánh UI đã dùng key đó. Mọi chuỗi giống EN phải được xét theo ngữ cảnh và nằm trong allowlist nếu giữ nguyên, không đơn giản chặn mọi từ như “image”.

## 3. URL và danh sách trang bắt buộc

| Trang       | English hiện tại    | Français phải có       | Index |
| ----------- | ------------------- | ---------------------- | ----- |
| Home        | `/`                 | `/fr/`                 | có    |
| Tất cả tool | `/tools/`           | `/fr/tools/`           | có    |
| Compressor  | `/compress-image/`  | `/fr/compress-image/`  | có    |
| Converter   | `/convert-image/`   | `/fr/convert-image/`   | có    |
| Resizer     | `/resize-image/`    | `/fr/resize-image/`    | có    |
| Cropper     | `/crop-image/`      | `/fr/crop-image/`      | có    |
| Rotator     | `/rotate-image/`    | `/fr/rotate-image/`    | có    |
| Watermark   | `/watermark-image/` | `/fr/watermark-image/` | có    |
| About       | `/about/`           | `/fr/about/`           | có    |
| Privacy     | `/privacy/`         | `/fr/privacy/`         | có    |
| Contact     | `/contact/`         | `/fr/contact/`         | có    |
| Not found   | `/404.html`         | asset `/fr/404.html`   | không |

- [x] Production đã phát hành đủ hai bản: **22 URL indexable**; không đếm 404, asset, `llms.txt` hoặc ảnh OG vào số HTML indexable. Không tạo thêm `/en/` hoặc bản sao URL cho mỗi biến thể slug.
- [x] Header/logo/footer, card, breadcrumb, related tools, link trong bài/FAQ/Privacy/Contact và nút về Home của 404 đều giữ locale hiện tại.
- [x] English `/resize-image/` ↔ Français `/fr/resize-image/`, không đưa về homepage khi đã có trang tương ứng. Giữ fragment có đích tương ứng; bỏ hash không tồn tại. Giữ năm query `utm_source/medium/campaign/content/term` đã có; bỏ query khác; không tạo query chứa file/ảnh/text watermark hoặc dùng query làm state xử lý ảnh.
- [x] Wrangler local: `/fr/trang-khong-ton-tai/` trả **404 thật**, nội dung Pháp, link về `/fr/` và `/fr/tools/`; URL lỗi ngoài prefix Pháp dùng 404 Anh. Không trả homepage 200 hoặc redirect mọi lỗi về Home.

### 404 trên hosting hiện tại

Giữ `assets.not_found_handling: '404-page'`. Cloudflare Workers Static Assets hỗ trợ chọn `404.html` gần nhất theo đường dẫn; không cần Worker xử lý ảnh, SSR hay adapter. Tạo view 404 dùng chung EN/FR. Route preview `/fr/404/` phải `noindex` và ngoài sitemap; bước postbuild nhỏ sao chép HTML đã render thành `dist/fr/404.html` để đáp ứng hosting, vì build directory không tự bảo đảm nested route thành đúng tên asset này. Bước copy phải fail nếu thiếu file nguồn; không ghi HTML Pháp thủ công lần thứ hai.

Kiểm tra riêng bằng Wrangler local rồi production, không chỉ Astro preview: URL Pháp không tồn tại trả 404 Pháp, URL Anh không tồn tại trả 404 Anh; cả hai không có hreflang/được index. Không thay toàn bộ `build.format` chỉ để tạo một asset lỗi.

## 4. Ma trận bao phủ dịch — nguồn đã hoàn thành

Checkbox mục này ghi nhận source đã dịch và map đúng key. Phạm vi browser QA/hồi quy và các failure branch chưa force riêng ở FR được ghi rõ trong [testing](testing.md); không coi việc có key là chứng minh mọi nhánh hiếm đã chạy.

### 4.1 Layout, trang và tài nguyên công khai

| Nhóm/file                                    | Nội dung bắt buộc                                                                                                                                                           | Nguồn FR |
| -------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------- |
| `config/site.ts`, `config/tools.ts`          | Tagline, home title/description, tên/nhãn ngắn/summary/SEO title/description/steps/plannedFeatures sáu tool; brand và tool ID giữ nguyên                                    | [x]      |
| `layouts/BaseLayout.astro`                   | `lang/dir`, title suffix, description, skip link, OG/X title/description/alt, JSON-LD có text, URL canonical/localized references                                           | [x]      |
| `layouts/ToolLayout.astro`                   | Menu mobile, breadcrumb/aria-label, workspace heading, trust points, disclosure How to use/Tips & limits, rotate guidance, More tools, status unavailable                   | [x]      |
| `layouts/InfoLayout.astro`                   | Title, summary và mọi nội dung slot/trang, heading/link                                                                                                                     | [x]      |
| `layout/Header.astro`, `layout/Footer.astro` | Main/Footer nav labels, group headings, tagline, tên tool, All tools/About/Contact/Privacy, menu chọn tiếng và xác nhận đổi tiếng                                           | [x]      |
| `ui/ToolCard.astro`, `ui/ToolIcon.astro`     | Available/Soon/Coming soon, accessible names và nhãn tool; bỏ `<title>` tiếng Anh của SVG trang trí khi render, giữ nguyên bộ hình và `aria-hidden`                         | [x]      |
| `pages/index.astro`                          | Hero/subtitle, danh sách tool, trust labels, toàn bộ nội dung SEO mới khoảng 661 từ, sáu phần hướng dẫn tool, ba bước, privacy explanation và bốn FAQ                       | [x]      |
| `pages/tools/index.astro`                    | Title/description/introduction/card trạng thái, có đủ sáu tool gồm Watermark                                                                                                | [x]      |
| Sáu `pages/*-image.astro`                    | Noscript, tất cả FAQ/details, giới hạn, mô tả lossless/lossy, encoder, alpha, metadata và hướng dẫn đặc thù                                                                 | [x]      |
| `pages/about.astro`                          | Toàn văn, danh sách tool, privacy/workflow và link nội bộ                                                                                                                   | [x]      |
| `pages/privacy.astro`                        | Toàn văn đúng cùng chính sách: ảnh local, hosting, Cloudflare/GTM/GA4/cookies, email, quyền/liên hệ; không thêm cam kết pháp lý, địa chỉ công ty hoặc SLA hỗ trợ tiếng Pháp | [x]      |
| `pages/contact.astro`                        | Email thật giữ nguyên, nội dung hỗ trợ/báo lỗi, anchor Privacy, mailto subject/body nếu có; không thêm form giả                                                             | [x]      |
| `pages/404.astro` + Pháp                     | Error 404/title/description/body, Go home/All tools, footer/switcher, noindex và HTTP status                                                                                | [x]      |
| `public/og-image.png`, generator             | Giữ ảnh EN; tạo `public/og-image-fr.png` 1200×630 có tagline/nhãn tool Pháp, không chỉ đổi alt; sửa script hiện có để tạo hai asset từ locale data                          | [x]      |
| `public/llms.txt`                            | Giữ một file gốc dùng chung, thêm phần dẫn tới Home/tool/trust Pháp khi đã phát hành; không invent `/fr/llms.txt` hoặc link bản Pháp còn thiếu                              | [x]      |

### 4.2 Shared workspace và accessibility

| File                         | Nội dung/nhánh phải dịch                                                                                                                                                          | Nguồn FR |
| ---------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------- |
| `ImageFileWorkspace.tsx`     | Select/change/reset, drop/drag-over/release, formats/limits, workspace/source/actions ARIA, filename tooltip, orientation notice, hydration/reading và file input accessible name | [x]      |
| `ImagePreview.tsx`           | Original/Compressed/Processed, preview alt, comparison handle/slider name, hướng dẫn chuột/touch/keyboard, giá trị ARIA theo % và caption                                         | [x]      |
| `ImageOrientationMenu.tsx`   | Tooltip/group, left/right/180 nếu hiện, flip horizontal/vertical, restore, disabled/current orientation; cả bốn workspace đang dùng menu                                          | [x]      |
| `CropSelection.tsx`          | Move crop, resize từng cạnh/góc, cursor/keyboard guidance, ARIA tên handle và số pixel động, mô tả ratio/selection                                                                | [x]      |
| `WatermarkPreview.tsx`       | Canvas name, output alt, Move watermark, hướng dẫn arrow/Shift và mọi lỗi preview chuyển lên UI                                                                                   | [x]      |
| `FileDetails.tsx`            | Summary và toàn bộ children khác nhau theo tool/output/fallback                                                                                                                   | [x]      |
| `WorkspacePlaceholder.astro` | Select image, unavailable/building reason, aria-describedby; dịch nhánh dormant nhưng không bật tool không hoạt động                                                              | [x]      |
| Tất cả React workspaces      | `role=status/alert`, `aria-live`, `aria-label/describedby`, sr-only, placeholder/title/tooltip, labels/legends/output/details; không chỉ text nhìn thấy                           | [x]      |

### 4.3 Sáu công cụ — mọi trạng thái

| Tool       | Checklist chức năng và nội dung                                                                                                                                                                                                                   | Nguồn FR |
| ---------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------- |
| Compressor | Đọc/tự nén/nén lại; quality và trợ giúp; kéo so sánh; trước/sau/saved bytes/%; PNG giữ alpha; PNG không nhỏ hơn; Download original giữ byte/metadata; rotate làm tăng file vẫn tải đúng ảnh đã xoay, không hứa giảm; lỗi/reset/thay ảnh/restore   | [x]      |
| Converter  | Phát hiện format nguồn; format gốc bị disabled, encoder không hỗ trợ; quality; nền màu khi xuất JPG, alpha cảnh báo; converting/output summary/Download đúng format; lỗi/retry/reset/rotate và giữ cài đặt                                        | [x]      |
| Resizer    | Width/height/px, lock/unlock và ratio; nhập không hợp lệ/giới hạn/unchanged; enlargement warning; before/after/output; processing/download; rotate đổi target axes; reset/retry                                                                   | [x]      |
| Cropper    | Free/các ratio, X/Y/width/height, centered/reset crop; drag/resize handles/keyboard; crop invalid/outside; processing/download/Edit crop; rotate reset crop, output summary/errors                                                                | [x]      |
| Rotator    | Left 90/right 90/180, flip H/V; reset changes vs reset toàn bộ; identity/no change; output dimensions/quality; processing/download; JPEG không lossless, alpha/file tăng/EXIF; keyboard/error/retry                                               | [x]      |
| Watermark  | Text/Logo, text placeholder, choose/change logo/file details; size/opacity/color, chín tên vị trí; chất lượng/output settings; missing text/logo, logo invalid, font/preview error, text quá dài; apply/download/drag/keyboard/reset/stale result | [x]      |

### 4.4 Validation, lỗi, số và file xuất

- [x] `image.ts`: file rỗng/quá lớn/sai loại/hỏng/thiếu dữ liệu, dimensions quá mức, PNG 16-bit/APNG/WebP animation, thiếu `createImageBitmap`, decode không được, hết bộ nhớ/context, quality/background không hợp lệ, encode null/sai MIME, preview/decode output thất bại.
- [x] `resize.ts`: validation trả string hiện tại cũng phải chuyển sang issue có code; số không nguyên/không dương, cạnh/pixel quá lớn, cùng dimensions.
- [x] `crop.ts`: X/Y và kích thước nguyên, tối thiểu 1 pixel, crop ra ngoài ảnh; không để thông báo throw lọt tiếng Anh.
- [x] `convert.ts`, `rotate.ts`, `watermark.ts`: cùng format, rotation không hợp lệ/identity, working bitmap thiếu, font không tải, settings không hợp lệ, text không vừa, thiếu text/logo, canvas/preview thất bại.
- [x] Catch ở UI: multi-file, thao tác bị gián đoạn, read/rotate/process/save lỗi không phân loại và lỗi tài nguyên — đều có thông báo Pháp. Không render nguyên `Error.message` của browser/network ở UI Pháp.
- [x] Dùng `Intl.NumberFormat('fr-FR')` cho số đo/kích thước và % hiển thị, dấu phẩy thập phân và khoảng trắng không ngắt theo locale. Không đổi số thực dùng tính toán/canvas chỉ vì dịch UI.
- [x] Chốt cùng một phép tính dung lượng base 1024: EN hiển thị B/KiB/MiB, FR o/Kio/Mio; giới hạn chính xác 25 MiB = 26.214.400 byte, tiếng Pháp 25 Mio. Rà đồng bộ label/FAQ/error/help cả EN/FR để tránh gọi 1024 byte là 1 kB. UI input px giữ số nguyên không group; `1,5`, `1e3` không bị âm thầm parse thành giá trị khác, lỗi giải thích bằng Pháp.
- [x] Giữ nguyên basename do người dùng đặt, MIME và extension; suffix site tạo được dịch bằng ASCII: `-compressee`, `-convertie`, `-recadree`, `-pivotee`, `-filigrane`; resizer giữ `-800x600`. Fallback Download original giữ nguyên file/tên gốc. Watermark text và logo không bị dịch hoặc tự thay tên.
- [x] Không dịch enum/ID kỹ thuật (`image/png`, `free`, `horizontal`, key schema), nhưng mọi label hiển thị tương ứng phải dịch. Console/debug stack không phải nội dung UI.

## 5. Kiến trúc triển khai cụ thể

Kiến trúc đã triển khai dưới đây giữ Astro static, không thêm thư viện hay runtime dịch ngoài helper nhỏ của dự án.

1. `src/config/locales.ts`: registry `en/fr`, native name và locale format; prefix/map route ở `routes.ts`, `dir=ltr` tại BaseLayout, completeness được kiểm bằng gate key và browser; danh sách 13 ngôn ngữ tương lai chỉ ở docs. `src/config/routes.ts`: ID trang và English path dùng chung để tạo link, alternate, breadcrumbs, sitemap và switcher, không thay URL bằng regex tùy chỗ.
2. `src/i18n/en.json`, `fr.json`, kiểu message và helper nhỏ: nhóm common/navigation/pages/tools/errors/accessibility, English là chuẩn key. Kiểu chuẩn là string/template và kiểu tham số, không dùng nguyên literal values của EN làm kiểu khiến FR chỉ nhận text tiếng Anh. Kiểm tra key thiếu/thừa/rỗng, tham số thiếu và allowlist chuỗi được giữ nguyên.
3. Nội dung dài dùng Astro view chung ở `src/views/`, EN/FR routes là wrapper mỏng truyền locale. Có 11 route Pháp tương ứng và 404; tái dùng đúng component trang/tool đã có, không copy hai cây React workspace hoặc viết một runtime router gom cả sáu bundle tool.
4. Astro render text từ locale lúc build. React islands nhận locale + nhóm chuỗi cần cho riêng tool/common/errors qua props serializable; không gửi toàn bộ Privacy/Home/hai ngôn ngữ tới mọi tool, không serialize function qua Astro props. Helper nội suy/format ở code dùng các template với biến có tên; không ghép mảnh câu EN rồi thay một từ.
5. `ImageProcessingError` có code/params có kiểu; các hàm validation trả issue có code. UI ánh xạ sang từ điển. Library xử lý ảnh không import React hoặc từ điển; có thể giữ message EN cho debug/compatibility, nhưng UI phải dùng code và generic localized fallback cho lỗi lạ. Tên file nhận suffix đã chọn từ UI, không kéo locale/dictionary vào thuật toán.
6. `astro.config.mjs`: giữ static output/trailing slash, cấu hình EN default không prefix và FR prefix; không fallback rewrite nội dung EN sang URL Pháp, không middleware nhận diện IP. Locale đang thiếu nội dung không vào sitemap/alternate/footer public; không deploy các chặng dở dang.
7. Rà all internal href và asset paths: link điều hướng đi qua route helper; blob/data URL, asset chung, mailto và external URL không bị prepend `/fr/`. Cập nhật bộ lọc sitemap theo cả route/locale hoàn chỉnh và `tool.isAvailable`.

## 6. Bộ chọn ngôn ngữ trong footer

### Bố cục đã chọn

```text
[Nhóm link footer hiện tại]
────────────────────────────────────────────────────
🌐 Français  ▾                         © 2026 Imagefold
   English
   Français ✓
```

- [x] Nằm ở hàng cuối, dưới đường kẻ và bên trái trên desktop; copyright bên phải. Mobile xuống hàng khi cần. Giữ palette sáng và tokens hiện có, không sao chép footer tối của iLoveIMG.
- [x] Hai nhãn bản địa, không cờ quốc gia, không dropdown dài 15 ngôn ngữ chưa có. Ngôn ngữ hiện tại có dấu chọn và accessible state; ngôn ngữ còn lại là link thật tới trang tương ứng, có `lang`/`hreflang` phù hợp.
- [x] Astro component với native details/summary, menu mở lên trên khi đủ chỗ, target tối thiểu 44 px, focus rõ, Tab/Enter/Space/Escape và click ngoài hoạt động. Fallback không JS vẫn dùng link thật và summary native.
- [x] Bản đầu không chuyển ngay khi chỉ focus/chạm mở menu. Chỉ điều hướng khi chọn ngôn ngữ khác; chọn lại ngôn ngữ hiện tại không reload/reset ảnh. Ctrl/Cmd/middle click mở tab mới không hủy phiên hiện tại.

### Khi đang có ảnh hoặc đang xử lý

- [x] `ImageFileWorkspace` công bố một boolean `data-has-local-work` từ selected/reading/busy; các workspace cập nhật đúng cả lúc đọc ảnh, encode, chỉnh logo và có result. Không công bố filename/ảnh, không global store hoặc event bus.
- [x] Khi click chuyển tiếng trong cùng tab và boolean true, giữ URL/ảnh, hiện một vùng xác nhận **ngay trong footer** bằng ngôn ngữ hiện tại: phiên xử lý sẽ bị bỏ, không phải file gốc bị xóa. Hai hành động “ở lại” và “đổi ngôn ngữ”; cancel giữ nguyên kết quả/download/settings và focus, confirm mới điều hướng. Không thêm modal tự bật hoặc upload/persist ảnh.
- [x] Một Astro script nhỏ xử lý Escape/click ngoài và bảo vệ điều hướng; đây là ngoại lệ có chủ đích cho zero-JS của static UI để không làm mất phiên ảnh bất ngờ. Footer vẫn không hydrate React, không tải thư viện dropdown/i18n, không lưu lựa chọn. Browser không JS thì tool cũng không xử lý ảnh, nên link fallback không có phiên ảnh cần giữ.
- [x] Tên/aria-label của vùng xác nhận, nút, link và thông báo SR đều dịch; đóng menu/confirm/cancel trả focus hợp lý. Cảnh báo chỉ khi có work thật, không xuất hiện ở Home/About/Privacy/Contact hoặc sau reset.

## 7. Tiếng Pháp và SEO

### Thuật ngữ/tone dùng thống nhất

| EN                                      | Français dự kiến                                   |
| --------------------------------------- | -------------------------------------------------- |
| Compress image                          | Compresser une image                               |
| Resize image                            | Redimensionner une image                           |
| Crop image                              | Recadrer une image                                 |
| Convert image                           | Convertir une image                                |
| Rotate image                            | Faire pivoter une image                            |
| Watermark image                         | Ajouter un filigrane                               |
| Select image / Download                 | Sélectionner une image / Télécharger               |
| Original / Compressed / Processed image | Image originale / Image compressée / Image traitée |
| Quality / Opacity                       | Qualité / Opacité                                  |
| Lock aspect ratio                       | Conserver les proportions                          |
| Privacy Policy                          | Politique de confidentialité                       |

Dùng cách xưng hô “vous”, câu ngắn, tiếng Pháp tự nhiên; không dịch từng chữ, không copy nội dung đối thủ. Tagline được dịch cho giao diện/ảnh share Pháp, giữ tên Imagefold. Rà dấu é/è/ê/à/ç/œ, apostrophe, chữ dài và non-breaking spaces. Có lượt rà ngôn ngữ riêng sau draft, ghi rõ cách rà; phản hồi chủ dự án/thiết bị thật vẫn được theo dõi riêng, không tự đánh dấu đã duyệt.

- [x] Mỗi trang có title/description/heading/body/alt/OG/X bằng Pháp, không chỉ đổi `lang`. `<html lang="fr" dir="ltr">`; EN `lang="en"`. Bản Pháp dùng ảnh `og-image-fr.png`; alt và chữ trong ảnh cùng tiếng.
- [x] Canonical tự trỏ đúng từng URL, không canonical mọi `/fr/` về tiếng Anh. Home Pháp canonical `/fr/`; mỗi tool canonical chính trang Pháp.
- [x] Hreflang HTML của mỗi cặp đủ `en`, `fr`, `x-default`, có self và reciprocal links, URL absolute. `x-default` trỏ về đúng trang EN tương ứng. Không tạo alternate cho 404, locale thiếu hoặc tool chưa Available.
- [x] `WebApplication` và `BreadcrumbList`: tên/description/labels dịch, URL tool/crumb Pháp, thêm `inLanguage` ở node phù hợp; enum/key JSON-LD giữ chuẩn. WebSite là định danh website/brand toàn site tại apex, không bịa site name khác cho thư mục Pháp. Không thêm Organization/Article/FAQPage chỉ vì đang làm i18n.
- [x] Sitemap có đúng 11 EN + 11 FR canonical/indexable; không có `/en/`, 404, duplicate query, route thiếu, llms hoặc ảnh. Dùng HTML hreflang làm nguồn alternate duy nhất bản đầu, không sinh một hệ sitemap-alternate riêng có thể lệch.
- [x] Privacy giữ cùng nội dung chính sách và email thật; dịch anchor của external references. Trang ngoài và app Google/Cloudflare/GSC không thuộc phạm vi dịch của Imagefold; không giả hứa chúng sẽ hiển thị tiếng Pháp.
- [x] Google recrawl/index/ranking là việc theo dõi sau release, không đánh dấu đạt chỉ từ schema parse hoặc Lighthouse 100.

## 8. Lộ trình thực hiện và checkbox từng đợt

Các chặng chạy theo thứ tự phụ thuộc; chúng là một bản Pháp hoàn chỉnh, không phải các phiên bản dịch dở để deploy lần lượt. Ước lượng 7–10 phiên làm việc tùy số message thực tế và lỗi regression; không phải cam kết thời hạn. Không có yêu cầu tạo thêm agent/swarm.

| Đợt                     | Công việc và file chính                                                                                           | Điều kiện xong                                                                                                | Trạng thái |
| ----------------------- | ----------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------- | ---------- |
| FR0 — Inventory         | Chốt toàn bộ message ở mục 4, EN exceptions, glossary, map 12 trang/404 và 11 link llms; ghi baseline EN hiện tại | Không nhóm source/UI state nào chưa có owner/checklist                                                        | [x]        |
| FR1 — Nền tảng          | Locales/routes/helpers, dictionary types, EN extraction, typed image issues, formatter và filename suffix         | EN hoạt động như trước về pixel, format, alpha, EXIF, file fallback và limits; kiểm tra key fail khi thiếu FR | [x]        |
| FR2 — Nội dung Pháp     | Toàn bộ static pages/layouts/nav/card, metadata, FAQ/legal/help/noscript/SVG tooltip, hai ảnh OG                  | Mở 11 trang Pháp với JS tắt thấy nội dung đúng, không link locale sai/đoạn EN bị fallback                     | [x]        |
| FR3 — UI tool Pháp      | Shared workspace/preview, sáu tool, toàn bộ success/error/empty/busy/reset/race/keyboard, số và file xuất         | Sáu tool tải file thật đúng pixel/dimensions/format; mọi lỗi trong matrix hiển thị Pháp, không ảnh hưởng EN   | [x]        |
| FR4 — Footer + SEO      | Bộ chọn + guard mất phiên, link internal, canonical/alternate/schema, sitemap, 404 localized và llms              | Đổi tiếng giữ đúng trang; cancel giữ ảnh; 22 URLs; URL lỗi trả đúng 404 qua Wrangler                          | [x]        |
| FR5 — QA đóng thiếu sót | Rà ngôn ngữ, code/message audit, browser matrix, viewport/zoom, Lighthouse, kiểm tra bundle                       | Gate mục 9 đạt, lỗi dịch/hành vi có fixture/regression và được sửa                                            | [x]        |
| FR6 — Phát hành         | Ghi evidence testing/master plan, commit/deploy khi được yêu cầu, smoke EN/FR live                                | CI đạt, production đúng locale/asset/404/download và link switcher; theo dõi GSC riêng                        | [x]        |

**Kết quả local 15/11:** 544 key, named parameters có kiểu; validate đạt; 138/138 regression cuối trên ba engine, không skip. Lượt QA rộng và helper/native Unicode được ghi minh bạch tại [testing](testing.md). Production Pháp đã xác minh theo testing; chưa có xác nhận bản ngữ/thiết bị thật. Các mục matrix rộng bên dưới giữ mở nếu chưa force riêng đủ mọi nhánh ở cả hai locale.

**Điểm review:** sau FR1 kiểm chứng EN trước khi tiếp tục; sau FR3 chạy đủ sáu tool; sau FR5 cho chủ dự án test local. Không công bố tiếng Pháp ở footer production trước khi cả site Pháp hoàn chỉnh. Khi thêm ngôn ngữ kế tiếp, lặp FR0–FR6 theo chính cấu trúc này, không copy logic xử lý ảnh.

## 9. Gate kiểm thử — không gọi “đầy đủ” nếu còn thiếu

### Tĩnh và kiểm tra build

- [x] EN/FR cùng tập key và tham số, không key rỗng, không fallback âm thầm; thêm missing-key mutation test để chứng minh gate thực sự fail.
- [x] `scripts/check-i18n.mjs` rà message keys, các chỗ UI còn text hardcode và các chuỗi EN bằng allowlist có ngữ cảnh. Không dùng regex “không còn chữ tiếng Anh” làm bằng chứng duy nhất; kết hợp TypeScript AST/kiểm tra key và browser states.
- [x] Đưa check-i18n vào `pnpm validate`/CI. `pnpm format`, strict type check, ESLint, format check và static build đều đạt. Không thêm package dịch hoặc lockfile thứ hai.
- [x] Các route FR render HTML Pháp trước hydration, không nháy tiếng Anh; React locale/props đúng SSR, không hydration warning; chỉ tải bundle tool đang mở, không đóng gói hai legal dictionaries vào client.
- [x] Glyph Pháp đầy đủ trên Geist/self-hosted fonts và ảnh OG; không thêm font download lớn nếu font hiện tại đủ.

### Ma trận trình duyệt và thao tác

Mọi test chính chạy **Chromium / Firefox / WebKit × EN / FR × sáu tool**. Không nhân bản test mù quáng: dùng fixture/locale helpers; giữ các ca oracle pixel hiện có không lệ thuộc wording. Native WebP không encode được ở một engine phải báo lỗi Pháp thật, không skip để che thiếu dịch.

- [ ] Mỗi tool: chưa chọn ảnh → đọc → chỉnh → xử lý → output → download thật → chỉnh tiếp → reset/chọn lại; file extension/MIME/pixel/alpha/EXIF và byte-identical original fallback vẫn đúng.
- [ ] Lỗi chung: empty, fake/corrupt/unsupported/animated/16-bit, >25 MiB, >64 MP/>16.383 px, bitmap/context/encoder/preview fail, nhiều file, bị gián đoạn; sau lỗi có thể hồi phục và text Pháp đúng.
- [ ] Lỗi đặc thù: resizer số sai/unchanged/enlarge; crop invalid/outside; encoder không hỗ trợ; rotator identity/invalid; watermark blank/invalid logo/font fail/long text; catch lỗi lạ cho localized generic, không raw `.message` EN.
- [ ] Inline Rotate trong bốn tool, compare slider, crop handles, watermark drag, quality/background/ratio settings giữ đúng; menu không tự đóng vì notification layout muộn; đổi ảnh/reset trong lúc decode/encode không lộ stale output, bitmap/URL vẫn được giải phóng.
- [ ] Ảnh 20 MP vẫn preview bounded và xuất full resolution, số đo hiển thị locale đúng. Layout 320/390/768/1024/1440 px và zoom 200%/400% không cắt label, không che CTA; câu Pháp dài và tên file dài được xét riêng.
- [ ] Accessibility: labels/legend/status/live region/alt/aria-valuetext bằng Pháp; Tab/Enter/Space/Escape/Shift+arrows hoạt động, focus quay lại đúng; không dùng icon/placeholder thay label. Screenreader accessible names được kiểm tra bằng browser, UAT reader/thiết bị thật ghi riêng.
- [ ] Footer: đúng trang mọi EN↔FR pair, current item không reload, fresh direct `/fr/` giữ Pháp, no JS vẫn đổi được; có ảnh/busy thì confirm, cancel giữ file/result/settings; reset xong không còn confirm; mở tab mới không mất phiên tab cũ.
- [x] Sitemap/canonical/lang/dir/hreflang/schema/OG/content-type kiểm tra đủ 22 URL, không chỉ Home. Wrong route `/fr/...` qua Wrangler trả Pháp/404/noindex; không kiểm chứng bằng trang 404 preview 200.
- [x] Smoke production sau release: Home, sáu tool, Privacy/Contact, language pair, ảnh OG FR, file tải thật, 404, không upload/request filename; chặn analytics collection trong test để giảm dữ liệu giả. Không coi mobile viewport thay cho điện thoại thật.

### Ghi nhận hoàn thành

Mỗi mục có ba trạng thái riêng: source đã dịch, automated QA đã đạt, production đã xác minh. [Testing](testing.md) lưu lệnh, engine, số pass/skip và bằng chứng; [master plan](master-plan.md) lưu trạng thái phát hành. Những ca skip do private fixture hay CDP touch phải giải thích; không được skip kiểm tra chỉ vì một chuỗi chưa có bản Pháp. UAT chủ dự án, thiết bị thật và Google indexing không tự tick từ kết quả CI.

## 10. Những rủi ro phải xử lý trong đợt này

| Rủi ro                                        | Cách xử lý đã chọn                                                                                         |
| --------------------------------------------- | ---------------------------------------------------------------------------------------------------------- |
| Dịch navigation nhưng lỗi image vẫn EN        | Code/params từ library, UI map localized; rà cả validation return và generic catch; force lỗi bằng fixture |
| French header nhưng body/ảnh share vẫn EN     | SSR kiểm đủ trang + `og-image-fr.png` và text ảnh, không chỉ metadata                                      |
| Chuyển footer làm mất ảnh bất ngờ             | Route links + guard boolean, xác nhận inline, cancel bảo toàn phiên; không lưu/upload ảnh                  |
| Page EN bị đổi URL/canonical hoặc tính toán   | Giữ EN path, route helper dùng page ID, regression oracle ảnh EN và base-1024/bounds không thay            |
| Footer thêm JS trái default static UI         | Ngoại lệ nhỏ được nêu rõ ở mục 6, Astro script giới hạn vào menu/guard; không React header/footer          |
| 404 Pháp local đẹp nhưng live trả EN/200      | Asset `/fr/404.html`, nearest fallback Cloudflare, test Wrangler HTTP và production                        |
| Bundle phình to/tất cả ngôn ngữ tải trên tool | Props theo locale và namespace; kiểm tra network/build chunks, dữ liệu page dài chỉ ở HTML                 |
| Dịch sai privacy hoặc tuyên bố hỗ trợ quá mức | Dịch cùng chính sách thực tế, glossary và lượt rà ngôn ngữ; không thêm công ty/SLA/pháp luật mới           |

Không có câu hỏi chặn việc triển khai kế hoạch: chọn Pháp đầu tiên và vị trí footer đã do chủ dự án xác định. Ngày phát hành phụ thuộc kết quả QA và lệnh deploy, không phụ thuộc một mốc lịch tự đặt.

## 11. Các ngôn ngữ sau tiếng Pháp

Đây là backlog sản phẩm, không scaffold dictionary/route hoặc hiển thị trong footer. Tiếng Việt không còn là bước bắt buộc trước Pháp. Thứ tự các bản sau sẽ xét lại từ GSC, nhu cầu thực tế và khả năng kiểm chứng bản dịch; không suy quốc gia = ngôn ngữ và không hứa doanh thu.

| Nhóm                        | Locale                                              | Nhãn bản địa                                                                  |
| --------------------------- | --------------------------------------------------- | ----------------------------------------------------------------------------- |
| Bản gốc                     | `en`                                                | English                                                                       |
| Đang được giao đầu tiên     | `fr`                                                | Français                                                                      |
| Thử nghiệm tiếp / ưu tiên 1 | `vi`, `es`, `pt-BR`, `de`, `ja`                     | Tiếng Việt, Español, Português (Brasil), Deutsch, 日本語                      |
| Ưu tiên sau                 | `zh-Hans`, `hi`, `id`, `ko`, `ar`, `ru`, `it`, `tr` | 简体中文, हिन्दी, Bahasa Indonesia, 한국어, العربية, Русский, Italiano, Türkçe |

Giữ tổng mục tiêu ban đầu 15 ngôn ngữ. Prefix `pt-br`/`zh-hans` ánh xạ từ locale chuẩn trong config khi thật sự triển khai. Không tách thêm vùng EN/ES hoặc Trung phồn thể khi nội dung chưa khác. Bản Ả Rập cần gate RTL riêng: CSS logical properties, `<bdi>` cho số/file và không lật ảnh/logo/toạ độ thao tác.

## 12. Nguồn tham khảo đã đối chiếu

- [iLoveIMG](https://www.iloveimg.com/) và [bản Pháp](https://www.iloveimg.com/fr): quan sát footer/globe/autonym và cách gọi thao tác; học tổ chức, không sao chép nội dung/giao diện nguyên bản.
- [Astro i18n routing](https://docs.astro.build/en/guides/internationalization/): default locale không prefix, static routes cho các locale khác.
- [Google localized versions](https://developers.google.com/search/docs/specialty/international/localized-versions): self-reference/reciprocal hreflang và URL absolute.
- [Cloudflare Workers Static Assets](https://developers.cloudflare.com/workers/static-assets/): `404-page` trả nearest `404.html`; kiểm chứng thực tế là gate bắt buộc, không lấy hành vi Pages khác sản phẩm để suy đoán.
