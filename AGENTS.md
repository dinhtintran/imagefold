# Imagefold — Agent Instructions

Imagefold (https://imagefold.site) is a free, privacy-focused image toolkit. Tagline: "Every image, made simple."
Read this file before changing anything. `README.md` covers commands and deployment.

**Priority order when goals conflict: Simplicity → Correctness → Maintainability → Performance → Extensibility.**

## Current stage

- **Eight tools are implemented and available on production:** the four MVP tools (Compressor, Converter, Resizer, Cropper), Rotate/Flip, Watermark, Meme Generator and HEIC to JPG. The four original workspaces also have compact Rotate/Flip input menus. Meme has 30 templates, including 26 requested memes with their own caption areas. English + French are live; release `1ae7ca1` and the compact Facebook footer were deployed and verified on 16 November 2026. Evidence is in the master plan and testing docs. Physical-device UAT and user quality/UX review remain pending. Resize % was subsequently selected and deployed in EN/FR on 16 November 2026, release `5138eab`: full CI 625 passed/5 conditional skips, eight live downloads verified. Phase 2A is 4/4 deployed; user/device UAT remains pending. The owner then picked the first 2B item, HEIC to JPG/PNG (D3-01): it is deployed in EN/FR as an eighth tool at `/heic-to-jpg/` (release `1a554bc`, 16 November 2026), awaiting real-iPhone UAT. On 18 November 2026 the owner picked SVG to PNG/JPG (D2-12, `/svg-to-png/`) and GIF/BMP to JPG/PNG (D2-13, `/gif-to-jpg/`); both are deployed (19 November 2026, release `8adc0e2`) as the ninth and tenth tools and share `FormatConvertWorkspace` with HEIC. On 19 November 2026 the owner approved batch processing (D2-19/D2-20) for Image Compressor only: up to 20 images / 200 MB, chosen in the same picker, compressed one after another with one quality, per-file downloads and a stored ZIP (`src/lib/zip.ts`, no dependency). Deployed 19 November 2026 (release `ab44bbd`). The same day the owner approved opening HEIC, SVG, GIF and BMP in the general converter and, as step 2, batch conversion there (up to 20 mixed-format images, shared `BatchWorkspace`). Deployed 19 November 2026 (release `ab44bbd`). Also on 19 November 2026 the owner moved the creative group (backlog wave 3) ahead of the rest of 2B/2C/2D and picked Screenshot Beautifier (D3-23, `/screenshot-beautifier/`, eleventh tool, inspired by shotmesh.com): gradient/solid/transparent/auto backgrounds, padding, corners, shadow, macOS/browser frames, social sizes, paste and copy, PNG/JPG; one screenshot at a time. Deployed 19 November 2026 (release `ab44bbd`). On 25 November 2026 the owner picked D2-05 + D2-06 combined as a twelfth tool, Remove image metadata (`/remove-metadata/`): view EXIF/GPS/XMP/IPTC/comments and remove them from JPG/PNG/WebP without re-encoding (color profile and orientation kept); deployed 25 November 2026 (release `88cbfd4`) and carries the Home `isNew` spotlight. Also on 25 November 2026 the owner picked App Mockup (D3-47) as the next creative tool, first version a macOS-style Notes window (`/notes-app-mockup/`, thirteenth tool): typed title, note and optional date, light/dark, the beautifier's backgrounds, sizes, padding, shadow, PNG/JPG and copy; up to 120 wrapped lines, refused clearly beyond that. Its style controls are shared with the beautifier through `StyleControls.tsx`. Committed as `2cfc255`. On 25–26 November 2026 the owner put tools on hold to add Spanish as the third locale (`/es/`, neutral Spanish with tú); it covers every page and tool, and Progress Card (D3-48) waits until the owner asks again. Spanish is committed as `3771bb6`; Brazilian Portuguese (`/pt-br/`, `languageTag` `pt-BR`, você) followed the same day as `13c836b`. Mockup, Spanish and Portuguese were deployed together on 26 November 2026 (release `13c836b`); native-speaker review, real-device checks and the `isNew` decision for Mockup remain pending. The same day the owner asked for the blog in every language: the three articles are translated into French, Spanish and Brazilian Portuguese with their own covers and screenshots, and the More tools menu is grouped into category columns; both were deployed on 27 November 2026 (release `e71bdb0`). Native-speaker review remains pending. On 24 December 2026 the owner approved three items on one branch (`feat/kb-merge-blur`): a size limit in KB or MB inside Image Compressor, single image and batch (D2-01; resizing and PNG to JPG only with the user's permission), Merge images (D3-18, `/merge-images/`, fourteenth tool: 2 to 20 images into one file, so it is not batch or ZIP export) and Blur image (D3-13 + D3-14, `/blur-image/`, fifteenth tool: blur, pixelate or solid cover, no face detection). They are built in all four languages but not deployed; Firefox/WebKit, real-device and native-speaker checks and the `isNew` decision are pending. Do not start other 2B or backlog items automatically.
- **Current handoff:** production serves `https://imagefold.site` on Cloudflare Workers Static Assets. Since 3 December 2026 the repository is public and the GitHub workflow runs on every push and pull request to `main`/`develop`; a push to `main` deploys after Chromium, Firefox and WebKit pass, and only admins can update `main`. `scripts/local-ci.sh --deploy` (with `--sequential` on a busy machine) remains a fallback when GitHub Actions is unavailable. Deployment evidence is tracked in the master plan and testing docs. Physical-device UAT and other release tasks remain separate. Do not add backlog tools or unrelated Phase 5 work automatically. See README for credentials, DNS and deployment workflow.
- `docs/master-plan.md` is the single source of truth for current MVP scope and progress. `docs/testing.md` holds verification/UAT, `docs/language-plan.md` holds the planned locales, and `docs/backlog.md` holds future-tool proposals. Backlog items are not approved scope until the user picks one. Update these documents instead of adding duplicate plans or per-tool handoff files.

## Product rules

- The MVP is four tools: Image Compressor, Image Resizer, Image Cropper, Image Format Converter (JPG, PNG, WebP only).
- Images are processed in the browser. Never upload a user's image to a server.
- No accounts, no ads, no popups, no forced redirects.
- Never ship fake behavior: no simulated processing, no fake downloads, no dead links, no invented contact details or placeholder pages added to fill space.
- Quality over quantity. Do not add tools or pages to make the product look more complete.
- Meme catalog templates must define caption areas, labels and styles matched to the actual vendored image; never assume every meme is top/bottom. Preserve printed template phrases, keep normal words intact when fitting text, and verify each area. User uploads and the four artwork starters retain classic captions.
- Compressor uses Download to preserve the compressed file. Copy is optional for future tools only when it serves their purpose; do not add it automatically.

## Blog

- The owner approved a blog at `/blog/` (17 November 2026, English first) and asked on 26 November 2026 for it in every language. Articles are MDX files in `src/content/blog/` read through an Astro content collection (`src/content.config.ts`); there is no CMS, database or admin UI, and that stays out of scope. A git-based editor such as Keystatic or Decap may be added later only if the owner asks.
- Every article needs `seoTitle` (about 60 characters with the site name), a `description` of at most 160 characters, a 1200×630 `cover` that is also its sharing image, real `coverAlt`, `sources` for factual claims, and a `faq` that matches the page. The layout adds `BlogPosting`, `BreadcrumbList` and `FAQPage` data, so do not hand-write schema.
- Numbers about file sizes or quality must come from a measurement script such as `scripts/generate-blog-image-formats.mjs`, never be typed by hand. Do not state browser support, standards dates or percentages without a source in `sources`.
- Figures are components in `src/components/blog/`; those components mark their lists `not-prose`. Keep images lossless (`format="png"`) when the figure is about compression.
- Every article exists in all four languages: English at `src/content/blog/<slug>.mdx`, translations at `src/content/blog/<locale>/<slug>.mdx` with the same slug, served at `/<locale>/blog/<slug>/` (`src/lib/blog-posts.ts`). The build fails if a language is missing an article, because each page links to its translations. A new article therefore ships with its three translations, or stays `draft` until they exist.
- Translations get their own cover (`cover-<locale>.png`) and tool screenshots from `scripts/generate-blog-covers.mjs`, and write figures with `formatters('<locale>')` from `src/lib/blog.ts` (decimal comma, Kio/Mio in French). Typed numbers in front matter must match those formats. Link tools and other articles with the locale prefix, keep `### PNG`, `### WebP` and the other format headings identical so conversion pages can link to their anchors, and prefer official sources in the reader's language when they exist; otherwise mark the source as English.

## Out of scope — do not build or scaffold

Authentication, dashboards, databases, backend image processing, cloud storage, AI features (background removal, upscaling), an advanced editor, batch processing or ZIP export in any tool other than Image Compressor and the general Image Converter, saved presets, payments, ad systems, a CMS, a public API, state-management libraries, animated GIF output, PDF/AVIF conversion. Extra input formats are approved only for their own tools: HEIC/HEIF for HEIC to JPG, self-contained SVG for SVG to PNG (rendered as an image; outside references and foreignObject are refused, never fetched), and GIF/BMP for GIF to JPG (first frame of an animated GIF, with a visible notice). The general Image Converter (`/convert-image/`) also opens all of these with the same decoders and rules (owner-approved 19 November 2026); its JPG/PNG/WebP format pages and the other tools stay JPG, PNG and WebP.

Do not create folders, interfaces, services, or API clients for hypothetical future features.

## Stack and architecture

- Astro (static output) + TypeScript strict + Tailwind CSS v4 + pnpm. Node version is pinned in `.nvmrc`.
- Hosting is Cloudflare Workers Static Assets (`wrangler.jsonc` serves `dist/`). Do not enable SSR or add the Cloudflare adapter unless real server functionality is introduced.
- Every page is prerendered. The site is not a React SPA.
- React is only for interactive tool workspaces. Hydrate it only where interaction needs it (`client:load` / `client:visible` on the tool island). Header, footer, cards, and page content stay as `.astro` components. The user-approved language plan permits a small Astro footer script for the language menu and the inline guard before discarding local edits; it must not hydrate React or persist images.
- Keep these concerns separate:
  - `src/pages/` — routes and per-page SEO metadata
  - `src/layouts/` — `BaseLayout.astro` (document, `<head>`, SEO) and `ToolLayout.astro` (tool page shell)
  - `src/components/` — static UI (`layout/`, `ui/`, `tool/`)
  - `src/config/` — `site.ts` and `tools.ts`, the single source of truth for site and tool metadata
  - `src/lib/image/` — browser-side validation, decoding, encoding and tool processing; already shared by the four tools.
- Processing functions must not import React. UI components must not contain image-processing algorithms.
- Prefer native browser APIs (File, Blob/Object URL, Canvas, `createImageBitmap`, Web Workers for heavy work). Add a WebAssembly codec or an image library only when native APIs cannot meet a functional or quality requirement, and say why. Approved cases: `@astrojs/mdx` for blog articles and `sharp` (already installed by Astro) for the blog figure script; `libheif-js` (LGPL-3.0) decodes HEIC in a Web Worker, loaded only when the browser cannot decode HEIC itself; keep it out of every page except HEIC to JPG and the general converter (where the worker is fetched only when a HEIC file needs it), and keep the license link on both pages.

## Shipping a tool

1. Build the processing functions in `src/lib/image/` and the React workspace component.
2. Pass the workspace into the tool page: `<ToolLayout tool={...}><Workspace client:load /></ToolLayout>`. The layout's default slot replaces the placeholder.
3. Set `isAvailable: true` for that tool in `src/config/tools.ts`. This one flag removes the "Coming soon" badge and the `noindex` tag and adds the page to the sitemap. Never flip it for a tool that does not work.
4. Extract shared pieces (file drop, validation, preview, download, reset) only once a second tool actually needs them.

## Code rules

- Simple, readable code with descriptive names and focused functions. A little plain code beats a clever abstraction.
- No `any` without a documented reason. Handle errors explicitly.
- Comments explain non-obvious decisions, never obvious code.
- Extract shared logic only when it is genuinely shared. No premature abstraction, no unnecessary custom hooks, no generic component frameworks.
- Do not introduce: repository/service patterns, DI containers, state-management libraries, event buses, a monorepo, or multiple packages.
- Add a dependency only when it is clearly needed; remove unused code, imports, and packages.
- Configuration with several consumers lives in `src/config/`.

## Design rules

- Modern minimal utility: it should feel like polished software, not an ad-heavy tools site.
- Use the tokens in `src/styles/global.css` (`canvas`, `surface`, `ink`, `muted`, `line`, `accent`, `accent-soft`). Do not hardcode new colors in components.
- Geist for body copy and controls, Plus Jakarta Sans (`font-display`) for headings and the brand name, moderate radii, subtle borders, minimal shadows, restrained accent color.
- Tool identity uses the custom SVG family in `src/assets/tool-icons/` via `ToolIcon.astro`: folded image corner, navy frame, cobalt action. Keep symbols consistent and recognizable; do not replace them with generic arrow icons or decorate tool cards with folded corners.
- Keep visible copy concise: tools first on Home, short task summaries, and one primary next action. Put longer guidance and file metadata explanations in native details disclosures; keep validation, output sizes, unsupported-format messages and enlargement warnings visible.
- No gradients, hero illustrations, decorative elements, or unnecessary animation. Light theme only for now. Owner-approved exceptions: flat `accent-soft` shapes behind the Home hero and tool grid, and short motion-safe transitions on tool cards and the header menu. On 19 November 2026 the owner asked for a livelier Home that highlights the newest tool: the tool marked `isNew` in `tools.ts` gets a "New" pill above the Home heading, a spotlight section before the tool grid with a flat demo of that tool (its copy and demo are written for that tool and must be replaced when `isNew` moves; since 25 November 2026 it is Remove metadata), a "New" badge on its card and menu entry, and a header link from 1280 px. Move `isNew` when a newer tool ships rather than adding more highlights.
- Accessibility is required: semantic HTML, one `h1` per page with a correct heading order, visible focus states, keyboard access, responsive from mobile up.

## SEO rules

- Every page gets a unique title and description through `BaseLayout`. Canonical URL and Open Graph tags are generated there.
- Unfinished pages stay `noindex` and out of the sitemap. Do not publish thin or keyword-stuffed pages.
- English routes stay unprefixed; French uses `/fr/`, Spanish `/es/` and Brazilian Portuguese `/pt-br/` (added 26 November 2026), with shared page views and workspaces. Locales are listed once in `src/config/locales.ts`; download file names come from messages, never from `locale ===` branches. Keep site-owned labels, errors, accessibility text and SEO metadata localized. Run `pnpm check:i18n --write` after adding messages, then format and validate. Keep canonical URLs self-referencing and EN/FR/ES/PT-BR/x-default alternates reciprocal; use each locale's `languageTag` (such as `pt-BR`) for `lang` and hreflang.
- All routes use a trailing slash (`trailingSlash: 'always'`). Write internal links that way.

## Workflow

- Use pnpm only. Keep `pnpm-lock.yaml` as the single lockfile.
- After any change, run `pnpm validate` (type check, lint, format check, production build). All four must pass before the work is called done.
- Run `pnpm format` before finishing.
- For the dev server use `pnpm exec astro dev --background`; manage it with `astro dev status`, `astro dev logs`, and `astro dev stop`.
- Do not deploy (`pnpm deploy`) or commit unless the user asks.
- This is a small single-package project. Work on it directly; do not set up agent swarms or extra tooling for it.
- When a task is finished, stop and report what changed, the validation results, and any known limitations.
