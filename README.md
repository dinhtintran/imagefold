# Imagefold

Free, private image tools that run in your browser. **Every image, made simple.**

Planned production URL: https://imagefold.online. The domain has not been purchased; current development and user testing are local.

## Status

**Compressor, Converter and Resizer are available for local testing.** Home and All tools show **Available** for all three (`isAvailable: true`); their routes are indexable and included in the generated sitemap. Nothing has been deployed. Converter switches between still JPG, PNG and WebP with a browser-supported encoder, adjustable JPG/WebP quality, a JPG background color, full-resolution output and comparison previews. Resizer supports exact pixel dimensions, original aspect ratio locking, independent dimensions, quality settings and original-format downloads. Cropper remains Coming soon. Wait for the user to test Resizer before starting Cropper. See [Resizer checks](docs/resizer-testing.md), [Converter checks and user test steps](docs/converter-testing.md) and [Compressor verification](docs/compressor-testing.md). Physical iOS/Android checks remain pending.

The interface keeps Home focused on tool selection. Tool pages use short summaries, a prominent image picker, and native expandable help/file details. After processing, Download becomes the primary action; changing a setting brings processing back.

## Requirements

- Node.js 24 LTS (`.nvmrc`; Astro needs at least 22.23.4)
- pnpm 10

```sh
nvm use
pnpm install
```

## Commands

| Command             | What it does                                                       |
| ------------------- | ------------------------------------------------------------------ |
| `pnpm dev`          | Start the dev server at http://localhost:4321                      |
| `pnpm build`        | Build the static site into `dist/`                                 |
| `pnpm preview`      | Serve the production build locally                                 |
| `pnpm check`        | Type-check `.astro` and `.ts` files (`astro check`)                |
| `pnpm lint`         | Run ESLint                                                         |
| `pnpm format`       | Format everything with Prettier                                    |
| `pnpm format:check` | Verify formatting without writing                                  |
| `pnpm validate`     | Type check + lint + format check + build. Run before committing.   |
| `pnpm test:e2e`     | Run browser tests against a production build (`pnpm build` first). |
| `pnpm deploy`       | Build and deploy to Cloudflare                                     |

## Architecture

- **Static-first.** Astro prerenders every page at build time (`output: 'static'`). There is no server, adapter, database, or API.
- **Zero JavaScript by default.** Static pages are plain HTML and CSS. Only Compressor, Converter and Resizer hydrate React; static pages do not load their interactive workspaces.
- **Client-side processing.** Compressor, Converter and Resizer process images in the browser and never upload them. Shared validation, decoding and encoding live in `src/lib/image/image.ts`; tool-specific wrappers live in `compress.ts`, `convert.ts` and `resize.ts`, separate from React.
- **Central config.** `src/config/site.ts` and `src/config/tools.ts` drive navigation, tool cards, page metadata, and the sitemap filter. A tool's `isAvailable` flag controls its "Coming soon" badge, its `noindex` tag, and its sitemap entry.
- **Styling.** Tailwind CSS v4 via the Vite plugin. Design tokens live in the `@theme` block of `src/styles/global.css`. The Geist font is self-hosted through Fontsource.

```
imagefold/
├── public/
│   ├── _headers            # Cloudflare response headers (security, asset caching)
│   ├── favicon.svg
│   └── robots.txt
├── src/
│   ├── components/
│   │   ├── layout/         # Header.astro, Footer.astro
│   │   ├── tool/           # Tool workspaces, shared file picker and image comparison
│   │   └── ui/             # ToolCard.astro, ToolIcon.astro
│   ├── config/             # site.ts, tools.ts
│   ├── lib/image/          # Browser-side image processing
│   ├── layouts/            # BaseLayout.astro (head + SEO), ToolLayout.astro (tool page shell)
│   ├── pages/              # index, tools/, four tool routes, 404
│   └── styles/global.css   # Tailwind import + design tokens
├── astro.config.mjs
├── eslint.config.js
├── wrangler.jsonc
├── AGENTS.md               # rules for coding agents (CLAUDE.md imports it)
└── package.json
```

### Routes

| Route              | Page                             | Indexed |
| ------------------ | -------------------------------- | ------- |
| `/`                | Homepage                         | yes     |
| `/tools/`          | All tools                        | yes     |
| `/compress-image/` | Compress image                   | yes     |
| `/resize-image/`   | Resize image                     | yes     |
| `/crop-image/`     | Crop image                       | not yet |
| `/convert-image/`  | Convert image                    | yes     |
| `404.html`         | Not found (served by Cloudflare) | no      |

## Deployment

The site deploys to **Cloudflare Workers Static Assets**. `wrangler.jsonc` defines an assets-only Worker that serves `dist/`, with `404.html` for unknown paths.

First time:

```sh
pnpm exec wrangler login
```

Deploy:

```sh
pnpm deploy
```

To check the upload without publishing: `pnpm build && pnpm exec wrangler deploy --dry-run`.

### Custom domain

Once the `imagefold.online` zone is active in the Cloudflare account, uncomment the `routes` entry in `wrangler.jsonc` and deploy again. The canonical URLs, sitemap, and `robots.txt` already point to `https://imagefold.online`; if the domain changes, update `src/config/site.ts` and `public/robots.txt`.

## Roadmap

The tools are implemented one at a time: compressor, converter, resizer, cropper. See [the MVP plan](docs/mvp-plan.md) and `AGENTS.md` for scope and workflow rules.

Track completed foundation work, unfinished tool tasks, dependencies, and release criteria in [the master roadmap checklist](docs/master-plan.md#3-lộ-trình-chi-tiết-và-checklist-tiến-độ). Post-MVP tools remain an unapproved backlog until explicitly selected.

Global language rollout is documented in [the language plan](docs/language-plan.md). English remains the default; additional locales are planned in stages and have not been implemented.
