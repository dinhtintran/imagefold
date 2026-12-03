# Imagefold

Free, private image tools that run in your browser. **Every image, made simple.**

Production: **https://imagefold.site** — Cloudflare Workers Static Assets; latest release verified on 16 November 2026.

## Status

Eight tools are **Available on production**: Compress, Convert, Resize, Crop, Rotate/Flip, Watermark, Meme Generator and HEIC to JPG. English and French are live, with 13 indexable pages per language (17 once the local single-format conversion pages are deployed). Release `1a554bc` was deployed through [GitHub Actions](https://github.com/dinhtintran/imagefold/actions/runs/43844075755) and verified on 16 November 2026. Full CI: 640 passed, 5 conditional skips (after rerunning one WebKit timeout); live checks: 26 pages and real HEIC conversions. Physical-device UAT remains pending.

Meme Generator at `/meme-generator/` and `/fr/meme-generator/` includes 30 locally served templates (26 requested memes plus four public-domain artworks), search, caption areas matched to each template and full-resolution export. User uploads retain classic top/bottom or white-bar layouts. The footer groups the language selector, Facebook icon and copyright into a compact row. Deployment evidence is tracked in the master plan and testing docs.

The workspace puts the image first, with small change/reset icons on the preview and source metadata below it. The four original tools now also have a compact Rotate/Flip input menu; orientation is applied to real working pixels before the tool runs, and original files remain available for restore. Download is the primary result action. The custom SVG tool icons live in `src/assets/tool-icons/`.

**Released 16 November 2026 (`1a554bc`):** HEIC to JPG/PNG at `/heic-to-jpg/` and `/fr/heic-to-jpg/` as an eighth tool. HEIC is decoded on the device: natively where the browser can, otherwise with `libheif-js` (LGPL-3.0) in a Web Worker that only this page loads. Full CI passed after rerunning one WebKit timeout; live HEIC conversion verified in Chromium and WebKit. Real iPhone photos still need testing. The same release adds the Home redesign, category filter and heading font.

**Released 16 November 2026 (`5138eab`):** Resizer now also supports percentages, decimal dot/comma, rounded output dimensions and true 100% re-encoding. It always scales the oriented source image, checks output limits before encoding and keeps the two modes’ drafts separate. Deployed through [GitHub Actions](https://github.com/dinhtintran/imagefold/actions/runs/43806214242): 625 passed, 5 conditional skips, no failures. Eight live percentage downloads passed in EN/FR; user/device UAT remains pending. See the master plan/testing docs.

## Blog

The blog lives at `/blog/` in English and at `/fr/blog/`, `/es/blog/` and `/pt-br/blog/`. Articles are MDX files in `src/content/blog/` (an Astro content collection), so publishing is a commit: add `src/content/blog/<slug>.mdx` with the required front matter (see `src/content.config.ts`) and its translations at `src/content/blog/<locale>/<slug>.mdx`, put images in `src/assets/blog/`, run `pnpm validate`, and deploy as usual. The build stops if an article is missing in one language. Covers in every language and the translated tool screenshots come from `node scripts/generate-blog-covers.mjs --screenshots` (macOS, Chromium installed). No CMS or database is involved. The first article, [Image file formats explained](https://imagefold.site/blog/image-file-formats/), takes its sizes and figures from `scripts/generate-blog-image-formats.mjs`; run `node scripts/generate-blog-image-formats.mjs` (Chromium installed) to regenerate them.

## Documentation

| Document                               | Purpose                                                             |
| -------------------------------------- | ------------------------------------------------------------------- |
| [Master plan](docs/master-plan.md)     | Current scope, MVP checklist and detailed 30-day SEO/marketing plan |
| [Testing](docs/testing.md)             | Commands, automated evidence and manual UAT                         |
| [Language plan](docs/language-plan.md) | EN/FR implementation, rollout checklist and future locales          |
| [Backlog](docs/backlog.md)             | Detailed future-tool checklists; not approved scope                 |

Start with the master plan; its [30-day SEO/marketing section](docs/master-plan.md#seo-và-marketing--kế-hoạch-30-ngày) covers proposed routes, daily tasks, distribution and measurement. Agent workflow rules live in [AGENTS.md](AGENTS.md); `CLAUDE.md` imports it.

## Requirements

- Node.js 24 LTS (`.nvmrc`; Astro needs at least 22.23.4)
- pnpm 10

```sh
nvm use
pnpm install
pnpm exec astro dev --background
pnpm exec astro dev status
```

## Commands

| Command             | What it does                                                                  |
| ------------------- | ----------------------------------------------------------------------------- |
| `pnpm dev`          | Start the dev server (default port 4321; see terminal URL)                    |
| `pnpm build`        | Build the static site into `dist/`                                            |
| `pnpm preview`      | Serve the production build locally                                            |
| `pnpm check:i18n`   | Check EN/FR keys, named parameters, hardcoded markup and scoped tool messages |
| `pnpm check`        | Type-check `.astro` and `.ts` files (`astro check`)                           |
| `pnpm lint`         | Run ESLint                                                                    |
| `pnpm format`       | Format everything with Prettier                                               |
| `pnpm format:check` | Verify formatting without writing                                             |
| `pnpm validate`     | Translation check + types + lint + format check + build. Run after changes.   |
| `pnpm test:e2e`     | Run browser tests against a production build (`pnpm build` first).            |
| `pnpm run deploy`   | Build and deploy to Cloudflare                                                |

## Languages

English keeps its existing URLs; French uses `/fr/` with the same tool slugs. The footer switches to the equivalent page and warns before discarding a selected image or edits. No language cookie, image persistence or automatic language redirect is used.

Shared Astro page views live in `src/views/`. `src/i18n/en.json` and `fr.json` contain site copy; TypeScript checks keys and named parameters. Each React tool receives only its locale’s tool/shared/error messages. When adding a message, run `pnpm check:i18n --write` and `pnpm format`, then `pnpm validate`. Build also creates `dist/fr/404.html` for Cloudflare’s nearest-404 handling. See the [language plan](docs/language-plan.md) for scope and release status.

## Architecture

- **Static-first.** Astro prerenders every page at build time (`output: 'static'`). There is no server, adapter, database, or API.
- **Static UI.** Only tool workspaces hydrate React; static pages do not load interactive workspaces. A small Astro footer script handles the language menu and protects unsaved local edits. Google Tag Manager loads separately on the production hostname for analytics.
- **Client-side processing.** All tools process images in the browser and never upload them. Shared validation, decoding and encoding live in `src/lib/image/image.ts`; tool-specific wrappers live in `compress.ts`, `convert.ts`, `resize.ts`, `crop.ts`, `rotate.ts`, `watermark.ts` and `meme.ts`, separate from React.
- **Central config.** `src/config/site.ts` and `src/config/tools.ts` drive navigation, tool cards, page metadata, and the sitemap filter. A tool's `isAvailable` flag controls its "Coming soon" badge, its `noindex` tag, and its sitemap entry.
- **Styling.** Tailwind CSS v4 via the Vite plugin. Design tokens live in the `@theme` block of `src/styles/global.css`. Geist is self-hosted through Fontsource. Meme’s Classic style adds self-hosted Anton (`@fontsource/anton`, SIL OFL), so results do not depend on Impact being installed; no image-processing dependency was added.

```
imagefold/
├── public/
│   ├── _headers            # Cloudflare response headers (security, asset caching)
│   ├── favicon.png         # stable 96px brand favicon
│   ├── apple-touch-icon.png
│   └── robots.txt
├── src/
│   ├── components/
│   │   ├── layout/         # Header.astro, Footer.astro
│   │   ├── tool/           # Tool workspaces, shared file picker and image comparison
│   │   └── ui/             # ToolCard.astro, ToolIcon.astro
│   ├── config/             # site.ts, tools.ts
│   ├── lib/image/          # Browser-side image processing
│   ├── layouts/            # BaseLayout.astro (head + SEO), ToolLayout.astro (tool page shell)
│   ├── pages/              # index, tools/, seven tool routes, information pages, 404
│   └── styles/global.css   # Tailwind import + design tokens
├── astro.config.mjs
├── eslint.config.js
├── wrangler.jsonc
├── AGENTS.md               # rules for coding agents (CLAUDE.md imports it)
└── package.json
```

### Routes

“Indexed” below means indexable in the current build, not confirmed Google indexing. The build has 13 English URLs and 13 French equivalents under `/fr/`, plus localized noindex 404 pages. Eight tools are available in both languages on production.

| Route               | Page                             | Indexed |
| ------------------- | -------------------------------- | ------- |
| `/`                 | Homepage                         | yes     |
| `/tools/`           | All tools                        | yes     |
| `/compress-image/`  | Compress image                   | yes     |
| `/resize-image/`    | Resize image                     | yes     |
| `/crop-image/`      | Crop image                       | yes     |
| `/convert-image/`   | Convert image                    | yes     |
| `/watermark-image/` | Text or logo watermark           | yes     |
| `/rotate-image/`    | Rotate and flip                  | yes     |
| `/meme-generator/`  | Meme generator                   | yes     |
| `/about/`           | About Imagefold                  | yes     |
| `/privacy/`         | Privacy Policy                   | yes     |
| `/contact/`         | Contact                          | yes     |
| `404.html`          | Not found (served by Cloudflare) | no      |

## Deployment

The site uses **Cloudflare Workers Static Assets**, Worker `imagefold`, account `b44d488e5898f241c3923ad02ddf779a`. `wrangler.jsonc` serves `dist/` and binds the custom domain `imagefold.site`; there is no SSR/backend. Canonical URLs and sitemap derive from `src/config/site.ts`; `public/robots.txt` uses the same production domain.

### Local CI and deploy (optional)

From 25 November to 3 December 2026 the repository was private and short of Actions minutes, so releases ran on this machine. The script still works when GitHub Actions is unavailable:

```sh
scripts/local-ci.sh            # validate + Chromium, Firefox and WebKit tests
scripts/local-ci.sh --deploy   # the same, then pnpm run deploy with the local Wrangler login
scripts/local-ci.sh --deploy --sequential   # one browser after another, when the machine is busy
```

The script refuses uncommitted changes and tests the committed `HEAD`. It runs `pnpm validate`, then the three browser suites in parallel Linux containers built from the Playwright image matching the lockfile (with Node from `.nvmrc` and the pinned pnpm), each on a fresh clone with full history and one worker. Each test gets 60 s instead of 30 s because the three suites share one machine. Logs and failed traces go to `test-results/local-ci/`. It deploys only if all three pass. Needs Docker running and `pnpm exec wrangler login`. A run takes about 25 minutes. If other apps keep the CPU busy, heavy tests can pass 60 s at random; `--sequential` runs the suites one at a time instead (about three times longer). Push the released commit to `main` afterwards so `main` matches production; that push also runs the GitHub workflow, which deploys the same commit again.

### GitHub Actions (default)

The repository is public, so [CI and deploy](.github/workflows/ci.yml) runs without using Actions minutes on every push and pull request to `main` or `develop`, and on manual dispatch. A push to `main` releases to production; `main` only accepts pushes from repository admins (ruleset "Only admins update main"), and force pushes or deletion of `main` are blocked for everyone:

1. Install the pinned pnpm version and Node from `.nvmrc`, using the frozen lockfile.
2. Run three independent jobs for Chromium, Firefox and WebKit. Each validates/builds the same commit and tests one engine with one worker, so large-image encoders do not compete on one runner. Failed browser traces are retained for three days.
3. Dry-run the Wrangler configuration.
4. A separate deploy job builds and deploys only for a push or dispatch on `main`, after all three browser jobs pass. Pull requests, including those from forks, never deploy and never receive the Cloudflare secrets; workflows from outside contributors wait for approval.

Actions have read-only repository permissions. Production runs are serialized; outdated non-production runs can be cancelled. The deployment uses the repository's locked Wrangler version. Tests do not receive Cloudflare credentials.

Required [repository Actions secrets](https://github.com/dinhtintran/imagefold/settings/secrets/actions):

| Secret                  | Value                                                                     |
| ----------------------- | ------------------------------------------------------------------------- |
| `CLOUDFLARE_ACCOUNT_ID` | `b44d488e5898f241c3923ad02ddf779a`                                        |
| `CLOUDFLARE_API_TOKEN`  | Cloudflare API token scoped to this account and the `imagefold.site` zone |

Token permissions: Account → Workers Scripts → Edit, Account → Account Settings → Read, Zone → Workers Routes → Edit, Zone → Zone → Read. Limit account resources to this account and zone resources to `imagefold.site`; leave Client IP filtering empty for GitHub-hosted runners. Create it in the Cloudflare dashboard and enter it directly into GitHub Secrets; never commit it. Local `wrangler login` uses OAuth and does not configure GitHub authentication. See [Cloudflare's GitHub Actions guide](https://developers.cloudflare.com/workers/ci-cd/external-cicd/github-actions/).

The zone must be active before binding the custom domain. Cloudflare assigned `diva.ns.cloudflare.com` and `robert.ns.cloudflare.com`; set these at the registrar if not already set. The zone is active and the custom domain is bound. Wrangler manages the domain's Worker binding and certificate; verify activation before declaring the custom domain live. See [Custom Domains](https://developers.cloudflare.com/workers/configuration/routing/custom-domains/).

### Manual deploy and rollback

```sh
pnpm exec wrangler login
pnpm validate
pnpm exec wrangler deploy --dry-run
pnpm exec wrangler deploy
```

Manual deployment is for an explicitly requested release. To roll back an unhealthy release, inspect `pnpm exec wrangler deployments list` and use `pnpm exec wrangler rollback <version-id>` (or the Worker dashboard). Then revert/fix the bad commit on `main` so the next push does not reintroduce it. Verify Home, tool processing/download, headers, canonical, robots/sitemap and 404 after each release.

## Analytics

Google Tag Manager container `GTM-PMVNKN4H` is configured in `src/config/site.ts` and loaded by `BaseLayout` only on `imagefold.site`, keeping localhost and other preview hosts out of analytics. The public container currently includes GA4 destination `G-38ZYR59W1W`. Use Tag Manager to manage the Google tag; do not add a second gtag.js installation. Deployed on 14 November 2026 from commit `286658e`; the production browser check observed GA4 collection requests for this destination. Reports inside the owner’s GA4 account remain unverified.

The browser check confirmed a GA4 collection request from the build under a simulated production hostname, intercepted before submission. This does not verify reporting in the owner's GA4 account. Custom tool/download events remain unimplemented. Keep Privacy Policy current when changing tags.

## Search and sharing metadata

`BaseLayout` supplies canonical URLs and Open Graph/X metadata, including the static 1200×630 image at `public/og-image.png`. The tool pages also describe their actual functionality with WebApplication JSON-LD; no invented ratings or reviews. These changes were deployed and verified in the 15 November release; social platform cache refresh remains outside this verification.

To regenerate the share image after a branding change, use Node 24 and the existing Playwright Chromium installation:

```sh
pnpm exec playwright install chromium
node scripts/generate-social-image.mjs
node scripts/generate-social-image.mjs fr
node scripts/generate-social-image.mjs es
node scripts/generate-social-image.mjs pt-br
```

The generator reads the brand mark, custom tool icons, Geist font and global color tokens. The PNG is committed as a static asset; the generator is not run during site builds or user visits. See [testing](docs/testing.md#seo-ngày-2--kiểm-chứng-14112026) for the SEO/mobile audit evidence and limits.
