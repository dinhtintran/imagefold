import { expect, test, type Page } from '@playwright/test';
import measurements from '../src/assets/blog/image-formats/measurements.json' with { type: 'json' };
import heicMeasurements from '../src/assets/blog/heic-to-jpg/measurements.json' with { type: 'json' };
import pixelMeasurements from '../src/assets/blog/reduce-pixels/measurements.json' with { type: 'json' };
import metadataMeasurements from '../src/assets/blog/remove-metadata/measurements.json' with { type: 'json' };
import webpMeasurements from '../src/assets/blog/webp-to-jpg/measurements.json' with { type: 'json' };
import flipMeasurements from '../src/assets/blog/flip-image/measurements.json' with { type: 'json' };
import watermarkMeasurements from '../src/assets/blog/watermark/measurements.json' with { type: 'json' };
import sideBySideMeasurements from '../src/assets/blog/side-by-side/measurements.json' with { type: 'json' };
import kbMeasurements from '../src/assets/blog/compress-to-kb/measurements.json' with { type: 'json' };
import blurMeasurements from '../src/assets/blog/blur/measurements.json' with { type: 'json' };

const post = '/blog/image-file-formats/';

const kib = (bytes: number) =>
  bytes >= 1024 * 1024
    ? `${(bytes / 1024 / 1024).toFixed(2)} MiB`
    : `${(bytes / 1024).toFixed(bytes < 10 * 1024 ? 1 : 0)} KiB`;

async function jsonLd(page: Page) {
  const blocks = await page
    .locator('script[type="application/ld+json"]')
    .evaluateAll((nodes) => nodes.map((node) => JSON.parse(node.textContent ?? '')));
  return blocks.flatMap((block) => (block['@graph'] ? block['@graph'] : [block]));
}

test('blog index lists the article with a real link, one H1 and its own metadata', async ({
  page,
}) => {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await page.goto('/blog/');
  await expect(page.locator('h1')).toHaveCount(1);
  await expect(page).toHaveTitle(/Image Guides and Tips \| Imagefold$/);
  await expect(page.locator('link[rel=canonical]')).toHaveAttribute(
    'href',
    'https://imagefold.site/blog/',
  );
  // The index exists in every language: en, fr, es, pt-BR and x-default.
  await expect(page.locator('link[hreflang]')).toHaveCount(5);
  const card = page.getByRole('link', { name: /Image formats explained/ });
  await expect(card).toHaveAttribute('href', post);
  await expect(card.getByRole('img')).toBeVisible();
  expect((await jsonLd(page)).map((item) => item['@type'])).toContain('CollectionPage');
  expect(errors).toEqual([]);
});

test('article has complete SEO: unique title, description, canonical, article Open Graph and schema', async ({
  page,
}) => {
  await page.goto(post);
  await expect(page.locator('h1')).toHaveCount(1);
  const title = await page.title();
  expect(title.length).toBeLessThanOrEqual(65);
  const description = await page.locator('meta[name=description]').getAttribute('content');
  expect(description!.length).toBeGreaterThan(100);
  expect(description!.length).toBeLessThanOrEqual(160);
  await expect(page.locator('link[rel=canonical]')).toHaveAttribute(
    'href',
    `https://imagefold.site${post}`,
  );
  await expect(page.locator('meta[property="og:type"]')).toHaveAttribute('content', 'article');
  await expect(page.locator('meta[property="article:published_time"]')).toHaveAttribute(
    'content',
    /^2026-11-17/,
  );
  const sharing = await page.locator('meta[property="og:image"]').getAttribute('content');
  expect(sharing).toMatch(/^https:\/\/imagefold\.site\/_astro\/cover\..+\.png$/);
  const image = await page.request.get(new URL(sharing!).pathname);
  expect(image.status()).toBe(200);
  expect(image.headers()['content-type']).toBe('image/png');
  await expect(page.locator('meta[property="og:image:width"]')).toHaveAttribute('content', '1200');
  await expect(page.locator('meta[property="og:image:height"]')).toHaveAttribute('content', '630');
  await expect(page.locator('meta[name="twitter:image"]')).toHaveAttribute('content', sharing!);

  const graph = await jsonLd(page);
  const types = graph.map((item) => item['@type']);
  expect(types).toEqual(expect.arrayContaining(['BlogPosting', 'BreadcrumbList', 'FAQPage']));
  const article = graph.find((item) => item['@type'] === 'BlogPosting');
  expect(article.datePublished).toMatch(/^2026-11-17/);
  expect(article.author.name).toBe('Imagefold');
  expect(article.image[0]).toBe(sharing);
  // The FAQ schema must describe exactly the questions people can read on the page.
  const faq = graph.find((item) => item['@type'] === 'FAQPage');
  const visible = await page.locator('#article-faq ~ div summary').allTextContents();
  expect(visible.map((text) => text.trim())).toEqual(
    faq.mainEntity.map((question: { name: string }) => question.name),
  );
});

test('every figure number comes from the measurements file and appears on the page', async ({
  page,
}) => {
  await page.goto(post);
  const text = await page.locator('article').innerText();
  const { photo, graphic, photoEqualSize } = measurements;
  for (const bytes of [
    photo.encodings.png.bytes,
    photo.encodings.jpeg80.bytes,
    photo.encodings.webp80.bytes,
    photo.encodings.avif60.bytes,
    graphic.encodings.png.bytes,
    graphic.encodings.avif60.bytes,
    photoEqualSize.jpeg.bytes,
  ])
    expect(text, `missing ${kib(bytes)}`).toContain(kib(bytes));
  // The headline claim must still be true for the numbers shown.
  expect(photo.encodings.webp80.bytes).toBeLessThan(photo.encodings.jpeg80.bytes);
  expect(photo.encodings.avif60.bytes).toBeLessThan(photo.encodings.webp80.bytes);
  expect(photo.encodings.png.bytes).toBeGreaterThan(photo.encodings.jpeg80.bytes);
});

test('all images have alt text and dimensions, and every one actually loads', async ({ page }) => {
  await page.goto(post, { waitUntil: 'load' });
  const count = await page.locator('article img').count();
  expect(count).toBeGreaterThan(15);
  // Scroll through the page so lazy images are requested.
  await page.evaluate(async () => {
    for (let y = 0; y < document.body.scrollHeight; y += 700) {
      window.scrollTo(0, y);
      await new Promise((resolve) => setTimeout(resolve, 60));
    }
    // A busy WebKit can skip lazy images the quick scroll passed, and those never
    // start loading. Ask for any that are left; the checks below still need every load.
    for (const img of document.querySelectorAll<HTMLImageElement>('article img'))
      if (!img.complete) img.loading = 'eager';
  });
  await page.waitForFunction(() =>
    [...document.querySelectorAll('article img')].every(
      (img) => (img as HTMLImageElement).complete,
    ),
  );
  const images = await page.locator('article img').evaluateAll((nodes) =>
    nodes.map((node) => {
      const img = node as HTMLImageElement;
      return {
        src: img.currentSrc,
        hasAlt: img.hasAttribute('alt'),
        alt: img.getAttribute('alt'),
        width: img.getAttribute('width'),
        height: img.getAttribute('height'),
        loaded: img.naturalWidth > 0,
      };
    }),
  );
  for (const image of images) {
    expect(image.loaded, `not loaded: ${image.src}`).toBe(true);
    expect(image.hasAlt, `no alt: ${image.src}`).toBe(true);
    expect(image.width && image.height, `no size: ${image.src}`).toBeTruthy();
  }
  // Content images describe themselves; only the decorative scale demo may use empty alt.
  expect(images.filter((image) => !image.alt).length).toBeLessThanOrEqual(1);
  // The first image is the LCP image: loaded eagerly and with high priority.
  const cover = page.locator('article img').first();
  await expect(cover).toHaveAttribute('fetchpriority', 'high');
  await expect(cover).not.toHaveAttribute('loading', 'lazy');
});

test('table of contents links point to real headings, on desktop and on mobile', async ({
  page,
}) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto(post);
  const desktop = page.getByRole('navigation', { name: 'On this page' });
  await expect(desktop).toBeVisible();
  const hrefs = await desktop
    .locator('a')
    .evaluateAll((links) => links.map((link) => link.getAttribute('href')!));
  expect(hrefs.length).toBeGreaterThan(15);
  for (const href of hrefs) await expect(page.locator(href)).toHaveCount(1);
  await desktop.getByRole('link', { name: 'AVIF', exact: true }).click();
  await expect(page).toHaveURL(/#avif$/);
  await expect(page.locator('#avif')).toBeInViewport();

  await page.setViewportSize({ width: 390, height: 800 });
  await expect(desktop).toBeHidden();
  const mobile = page.locator('details.toc-mobile');
  await expect(mobile).toBeVisible();
  await expect(mobile).not.toHaveAttribute('open', '');
  await mobile.locator('summary').click();
  await expect(mobile.getByRole('link', { name: 'JPEG (JPG)' })).toBeVisible();
});

test('layout fits 320, 390 and 1440 px; wide tables scroll inside their own region', async ({
  page,
}) => {
  for (const width of [1440, 390, 320]) {
    await page.setViewportSize({ width, height: 900 });
    for (const path of ['/blog/', post]) {
      await page.goto(path);
      expect(
        await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
        `${path} at ${width}px`,
      ).toBe(true);
    }
  }
  await page.goto(post);
  const tables = page.getByRole('region', { name: 'Scrollable table' });
  expect(await tables.count()).toBeGreaterThanOrEqual(3);
  await tables.nth(1).focus();
  await expect(tables.nth(1)).toBeFocused();
});

test('article text links resolve, outside links are safe and tools are offered', async ({
  page,
  request,
}) => {
  await page.goto(post);
  const internal = await page
    .locator('article a[href^="/"]')
    .evaluateAll((links) => [...new Set(links.map((link) => link.getAttribute('href')!))]);
  expect(internal.length).toBeGreaterThan(8);
  for (const href of internal) {
    if (href.startsWith('/#') || href.includes('#')) continue;
    expect((await request.get(href)).status(), href).toBe(200);
  }
  for (const rel of await page
    .locator('#article-sources ~ ul a')
    .evaluateAll((links) => links.map((link) => link.getAttribute('rel')))) {
    expect(rel).toContain('noopener');
  }
  expect(await page.locator('#article-sources ~ ul a').count()).toBeGreaterThanOrEqual(8);
  const tools = page.locator('#article-tools ~ ul a');
  await expect(tools).toHaveCount(4);
});

test('Blog is linked from the header, footer and Home in every language', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('/');
  await expect(
    page.getByRole('navigation', { name: 'Main' }).getByRole('link', { name: 'Blog', exact: true }),
  ).toHaveAttribute('href', '/blog/');
  await expect(
    page.getByRole('navigation', { name: 'Footer' }).getByRole('link', { name: 'Blog' }),
  ).toHaveAttribute('href', '/blog/');
  // Home shows the newest article.
  const latest = page.getByRole('region', { name: 'Latest guide' });
  await expect(
    latest.getByRole('link', { name: /How to blur a face or part of a photo/ }),
  ).toHaveAttribute('href', '/blog/blur-face-or-part-of-a-photo/');
  await page.goto('/fr/');
  await expect(page.locator('a[href="/blog/"]')).toHaveCount(0);
  await expect(
    page
      .getByRole('navigation', { name: 'Navigation principale' })
      .getByRole('link', { name: 'Blog' }),
  ).toHaveAttribute('href', '/fr/blog/');
  await expect(
    page
      .getByRole('region', { name: 'Dernier guide' })
      .getByRole('link', { name: /Flouter un visage ou une partie d’une photo/ }),
  ).toHaveAttribute('href', '/fr/blog/blur-face-or-part-of-a-photo/');
});

test('sitemap and llms.txt include the blog, dated from the article', async ({ request }) => {
  const sitemap = await (await request.get('/sitemap-0.xml')).text();
  expect(sitemap).toContain(
    // The article's updatedAt date, which replaces its publishedAt date once set.
    '<loc>https://imagefold.site/blog/image-file-formats/</loc><lastmod>2026-12-30T00:00:00.000Z</lastmod>',
  );
  expect(sitemap).toContain('<loc>https://imagefold.site/blog/</loc>');
  const llms = await (await request.get('/llms.txt')).text();
  expect(llms).toContain('https://imagefold.site/blog/image-file-formats/');
});

test('HEIC guide: measured sizes, official sources, working tool links and its own schema', async ({
  page,
  request,
}) => {
  const heicPost = '/blog/heic-to-jpg/';
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await page.goto(heicPost);
  await expect(page.locator('h1')).toHaveCount(1);
  expect((await page.title()).length).toBeLessThanOrEqual(65);
  await expect(page.locator('link[rel=canonical]')).toHaveAttribute(
    'href',
    `https://imagefold.site${heicPost}`,
  );
  const text = await page.locator('article').innerText();
  const { bytes } = heicMeasurements.photo;
  for (const value of [bytes.heic, bytes.jpeg90, bytes.jpeg80, bytes.png])
    expect(text, `missing ${kib(value)}`).toContain(kib(value));
  // The article's claims depend on these relationships staying true.
  expect(bytes.jpeg90).toBeGreaterThan(bytes.heic);
  expect(bytes.jpeg80).toBeLessThan(bytes.heic);
  expect(bytes.png).toBeGreaterThan(bytes.jpeg90 * 4);
  const sources = await page
    .locator('#article-sources ~ ul a')
    .evaluateAll((links) => links.map((link) => link.getAttribute('href')!));
  expect(sources).toEqual(
    expect.arrayContaining([
      'https://support.apple.com/en-us/116944',
      'https://support.apple.com/guide/preview/prvw1012/mac',
      'https://caniuse.com/heif',
    ]),
  );
  for (const href of ['/heic-to-jpg/', '/compress-image/', '/resize-image/'])
    expect((await request.get(href)).status(), href).toBe(200);
  const graph = (await jsonLd(page)).map((item) => item['@type']);
  expect(graph).toEqual(expect.arrayContaining(['BlogPosting', 'FAQPage', 'BreadcrumbList']));
  expect(errors).toEqual([]);
});

test('WebP guide: measured sizes, official sources, working tool links and its schema', async ({
  page,
  request,
}) => {
  const webpPost = '/blog/webp-to-jpg/';
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await page.goto(webpPost);
  await expect(page.locator('h1')).toHaveCount(1);
  expect((await page.title()).length).toBeLessThanOrEqual(65);
  const text = await page.locator('article').innerText();
  const { photo, logo } = webpMeasurements;
  for (const value of [photo.webp.bytes, photo.jpeg90.bytes, photo.jpeg80.bytes])
    expect(text, `missing ${kib(value)}`).toContain(kib(value));
  // The article's claims depend on these results staying true.
  expect(photo.jpeg90.bytes).toBeGreaterThan(photo.webp.bytes);
  expect(photo.jpeg80.bytes).toBeGreaterThan(photo.webp.bytes);
  expect(Math.abs(photo.jpeg90.psnrToOriginal - photo.webp.psnrToOriginal)).toBeLessThan(1);
  expect(logo.webpHasAlpha).toBe(true);
  expect(logo.jpegHasAlpha).toBe(false);
  const sources = await page
    .locator('#article-sources ~ ul a')
    .evaluateAll((links) => links.map((link) => link.getAttribute('href')!));
  expect(sources).toEqual(
    expect.arrayContaining([
      'https://developers.google.com/speed/webp',
      'https://support.apple.com/guide/preview/prvw1012/mac',
      'https://apps.microsoft.com/detail/9pg2dk419drg',
    ]),
  );
  for (const href of ['/webp-to-jpg/', '/convert-image/', '/compress-image/'])
    expect((await request.get(href)).status(), href).toBe(200);
  const graph = (await jsonLd(page)).map((item) => item['@type']);
  expect(graph).toEqual(expect.arrayContaining(['BlogPosting', 'FAQPage', 'BreadcrumbList']));
  // The tool page links back to the article.
  await page.goto('/webp-to-jpg/');
  await expect(page.locator(`a[href="${webpPost}"]`)).toHaveCount(1);
  expect(errors).toEqual([]);
});

test('Instagram guide: sizes from the ratios, Meta sources, working tool links and its schema', async ({
  page,
  request,
}) => {
  const post = '/blog/instagram-image-sizes/';
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await page.goto(post);
  await expect(page.locator('h1')).toHaveCount(1);
  expect((await page.title()).length).toBeLessThanOrEqual(65);
  const text = await page.locator('article').innerText();
  // Each height is 1080 divided by the ratio, rounded up so the shape stays inside the limit.
  for (const [ratio, height] of [
    [1, 1080],
    [4 / 5, 1350],
    [3 / 4, 1440],
    [1.91, 566],
    [9 / 16, 1920],
  ] as const) {
    expect(Math.ceil(1080 / ratio - 1e-9)).toBe(height);
    expect(text).toContain(`1080 × ${height}`);
  }
  const sources = await page
    .locator('#article-sources ~ ul a')
    .evaluateAll((links) => links.map((link) => link.getAttribute('href')!));
  expect(sources).toEqual(
    expect.arrayContaining([
      'https://help.instagram.com/1631821640426723',
      'https://developers.facebook.com/documentation/instagram-platform/instagram-graph-api/reference/ig-user/media',
    ]),
  );
  for (const href of ['/crop-image/', '/resize-image/', '/compress-image/', '/heic-to-jpg/'])
    expect((await request.get(href)).status(), href).toBe(200);
  const graph = (await jsonLd(page)).map((item) => item['@type']);
  expect(graph).toEqual(expect.arrayContaining(['BlogPosting', 'FAQPage', 'BreadcrumbList']));
  expect(errors).toEqual([]);
});

test('flip guide: measured flips, official sources, working tool links and its schema', async ({
  page,
  request,
}) => {
  const post = '/blog/flip-or-mirror-a-photo/';
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await page.goto(post);
  await expect(page.locator('h1')).toHaveCount(1);
  expect((await page.title()).length).toBeLessThanOrEqual(65);
  // The article says a PNG survives two flips and that both flips equal a half turn.
  expect(flipMeasurements.photo.pngFlippedBackIdentical).toBe(true);
  expect(flipMeasurements.photo.bothFlipsEqualHalfTurn).toBe(true);
  const text = await page.locator('article').innerText();
  for (const bytes of [
    flipMeasurements.photo.originalBytes,
    flipMeasurements.photo.flippedJpg.bytes,
  ])
    expect(text).toContain(kib(bytes));
  expect(text).toContain(`${flipMeasurements.photo.flippedJpg.psnrToExactFlip} dB`);
  const sources = await page
    .locator('#article-sources ~ ul a')
    .evaluateAll((links) => links.map((link) => link.getAttribute('href')!));
  expect(sources).toEqual(
    expect.arrayContaining([
      'https://support.apple.com/guide/iphone/crop-rotate-flip-straighten-photos-videos-iph0f3ebb1dd/ios',
      'https://support.google.com/photos/answer/6128850?hl=en&co=GENIE.Platform%3DAndroid',
    ]),
  );
  for (const href of ['/rotate-image/', '/crop-image/', '/resize-image/', '/compress-image/'])
    expect((await request.get(href)).status(), href).toBe(200);
  const graph = (await jsonLd(page)).map((item) => item['@type']);
  expect(graph).toEqual(expect.arrayContaining(['BlogPosting', 'FAQPage', 'BreadcrumbList']));
  expect(errors).toEqual([]);
});

test('watermark guide: measured quality, official sources, working tool links and its schema', async ({
  page,
  request,
}) => {
  const post = '/blog/add-watermark-to-photo/';
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await page.goto(post);
  await expect(page.locator('h1')).toHaveCount(1);
  expect((await page.title()).length).toBeLessThanOrEqual(65);
  // The article says the PNG is unchanged outside the logo.
  expect(watermarkMeasurements.photo.png.unchangedOutsideLogo).toBe(true);
  const text = await page.locator('article').innerText();
  for (const bytes of [
    watermarkMeasurements.photo.originalBytes,
    watermarkMeasurements.photo.jpg.bytes,
    watermarkMeasurements.photo.png.bytes,
  ])
    expect(text).toContain(kib(bytes));
  expect(text).toContain(`${watermarkMeasurements.photo.jpg.psnrOutsideLogo} dB`);
  // The tool works on one image at a time, and the article says so.
  expect(text).toContain('one image at a time');
  const sources = await page
    .locator('#article-sources ~ ul a')
    .evaluateAll((links) => links.map((link) => link.getAttribute('href')!));
  expect(sources).toEqual(
    expect.arrayContaining([
      'https://support.apple.com/en-us/119875',
      'https://www.copyright.gov/circs/circ03.pdf',
    ]),
  );
  for (const href of [
    '/watermark-image/',
    '/remove-metadata/',
    '/resize-image/',
    '/compress-image/',
  ])
    expect((await request.get(href)).status(), href).toBe(200);
  const graph = (await jsonLd(page)).map((item) => item['@type']);
  expect(graph).toEqual(expect.arrayContaining(['BlogPosting', 'FAQPage', 'BreadcrumbList']));
  expect(errors).toEqual([]);
});

test('metadata guide: measured clean copy, official sources, working tool links and its schema', async ({
  page,
  request,
}) => {
  const metadataPost = '/blog/remove-metadata-from-photos/';
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await page.goto(metadataPost);
  await expect(page.locator('h1')).toHaveCount(1);
  expect((await page.title()).length).toBeLessThanOrEqual(65);
  await expect(page.locator('link[rel=canonical]')).toHaveAttribute(
    'href',
    `https://imagefold.site${metadataPost}`,
  );
  const text = await page.locator('article').innerText();
  const { before, clean, resaved } = metadataMeasurements;
  for (const value of [before.bytes, clean.bytes, resaved.bytes, before.exifBytes])
    expect(text, `missing ${kib(value)}`).toContain(kib(value));
  // The article's claims depend on these results staying true.
  expect(before.gpsFields).toBeGreaterThan(0);
  expect(clean.fields).toBe(0);
  expect(clean.location).toBeNull();
  expect(clean.identicalPixels).toBe(true);
  expect(resaved.identicalPixels).toBe(false);
  const sources = await page
    .locator('#article-sources ~ ul a')
    .evaluateAll((links) => links.map((link) => link.getAttribute('href')!));
  expect(sources).toEqual(
    expect.arrayContaining([
      'https://support.apple.com/guide/personal-safety/ips0d7a5df82',
      'https://support.google.com/photos/answer/6153599?hl=en',
      'https://iptc.org/standards/photo-metadata/social-media-sites-photo-metadata-test-results-2019/',
    ]),
  );
  for (const href of [
    '/remove-metadata/',
    '/compress-image/',
    '/heic-to-jpg/',
    '/blog/heic-to-jpg/',
  ])
    expect((await request.get(href)).status(), href).toBe(200);
  const graph = (await jsonLd(page)).map((item) => item['@type']);
  expect(graph).toEqual(expect.arrayContaining(['BlogPosting', 'FAQPage', 'BreadcrumbList']));
  expect(errors).toEqual([]);
});

test('pixel size guide: measured sizes, the resize-versus-compress test and working links', async ({
  page,
  request,
}) => {
  const pixelPost = '/blog/reduce-image-pixel-size/';
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await page.goto(pixelPost);
  await expect(page.locator('h1')).toHaveCount(1);
  expect((await page.title()).length).toBeLessThanOrEqual(65);
  await expect(page.locator('link[rel=canonical]')).toHaveAttribute(
    'href',
    `https://imagefold.site${pixelPost}`,
  );
  const text = await page.locator('article').innerText();
  const { steps, versus } = pixelMeasurements;
  // The FAQ repeats three of these sizes as plain text, so they are checked here too.
  for (const value of [...steps.map((step) => step.bytes), versus.compressed.bytes])
    expect(text, `missing ${kib(value)}`).toContain(kib(value));
  for (const score of [versus.resized.psnr, versus.compressed.psnr])
    expect(text).toContain(`${score} dB`);
  // The article's claims depend on these relationships staying true.
  for (let index = 1; index < steps.length; index++)
    expect(steps[index]!.bytes).toBeLessThan(steps[index - 1]!.bytes);
  expect(versus.compressed.bytes).toBeLessThanOrEqual(versus.resized.bytes);
  expect(versus.resized.psnr).toBeGreaterThan(versus.compressed.psnr);
  for (const href of ['/resize-image/', '/compress-image/', '/crop-image/'])
    expect((await request.get(href)).status(), href).toBe(200);
  const graph = (await jsonLd(page)).map((item) => item['@type']);
  expect(graph).toEqual(expect.arrayContaining(['BlogPosting', 'FAQPage', 'BreadcrumbList']));
  expect(errors).toEqual([]);
});

const translations = [
  { code: 'fr', languageTag: 'fr', numberLocale: 'fr-FR', units: ['Kio', 'Mio'] },
  { code: 'es', languageTag: 'es', numberLocale: 'es-ES', units: ['KiB', 'MiB'] },
  { code: 'pt-br', languageTag: 'pt-BR', numberLocale: 'pt-BR', units: ['KiB', 'MiB'] },
];
/** The same sizes as `kib` above, in the reader's number style and units. */
function localKib(bytes: number, numberLocale: string, [kibUnit, mibUnit]: string[]) {
  const mib = bytes >= 1024 * 1024;
  const digits = mib ? 2 : bytes < 10 * 1024 ? 1 : 0;
  const value = new Intl.NumberFormat(numberLocale, {
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
    useGrouping: false,
  }).format(mib ? bytes / 1024 / 1024 : bytes / 1024);
  return `${value} ${mib ? mibUnit : kibUnit}`;
}
const articleSizes = {
  'heic-to-jpg': Object.values(heicMeasurements.photo.bytes),
  'image-file-formats': [
    measurements.photo.encodings.png.bytes,
    measurements.photo.encodings.jpeg80.bytes,
    measurements.photo.encodings.webp80.bytes,
    measurements.graphic.encodings.png.bytes,
  ],
  'reduce-image-pixel-size': pixelMeasurements.steps.map((step) => step.bytes),
  'remove-metadata-from-photos': [
    metadataMeasurements.before.bytes,
    metadataMeasurements.clean.bytes,
    metadataMeasurements.resaved.bytes,
  ],
  // Its sizes are pixel dimensions from Instagram's ratios, not measured file sizes.
  'instagram-image-sizes': [],
  'flip-or-mirror-a-photo': [
    flipMeasurements.photo.originalBytes,
    flipMeasurements.photo.flippedJpg.bytes,
  ],
  // Its sizes are in 1,000-byte KB, checked in the English test below.
  'compress-image-to-100kb': [],
  // Its numbers are digit counts from the guessing test, checked in the English test below.
  'blur-face-or-part-of-a-photo': [],
  'put-two-photos-side-by-side': [
    sideBySideMeasurements.match.jpgBytes,
    sideBySideMeasurements.match.pngBytes,
  ],
  'add-watermark-to-photo': [
    watermarkMeasurements.photo.originalBytes,
    watermarkMeasurements.photo.jpg.bytes,
    watermarkMeasurements.photo.png.bytes,
  ],
  'webp-to-jpg': [
    webpMeasurements.photo.webp.bytes,
    webpMeasurements.photo.jpeg90.bytes,
    webpMeasurements.photo.jpeg80.bytes,
  ],
};

for (const { code, languageTag, numberLocale, units } of translations) {
  test(`${code} blog: translated articles with their own metadata, numbers and links`, async ({
    page,
    request,
  }) => {
    const errors: string[] = [];
    page.on('pageerror', (error) => errors.push(error.message));
    await page.goto(`/${code}/blog/`);
    await expect(page.locator('html')).toHaveAttribute('lang', languageTag);
    // One card per article, linking to the translation.
    await expect(page.locator(`main a[href^="/${code}/blog/"]`)).toHaveCount(11);

    for (const [slug, sizes] of Object.entries(articleSizes)) {
      const path = `/${code}/blog/${slug}/`;
      await page.goto(path);
      await expect(page.locator('h1')).toHaveCount(1);
      await expect(page.locator('html')).toHaveAttribute('lang', languageTag);
      expect((await page.title()).length, path).toBeLessThanOrEqual(65);
      const description = await page.locator('meta[name=description]').getAttribute('content');
      expect(description!.length, path).toBeLessThanOrEqual(160);
      await expect(page.locator('link[rel=canonical]')).toHaveAttribute(
        'href',
        `https://imagefold.site${path}`,
      );
      // Every translation points to the others and back to English.
      for (const [tag, prefix] of [
        ['en', ''],
        ['fr', '/fr'],
        ['es', '/es'],
        ['pt-BR', '/pt-br'],
        ['x-default', ''],
      ])
        await expect(page.locator(`link[hreflang="${tag}"]`)).toHaveAttribute(
          'href',
          `https://imagefold.site${prefix}/blog/${slug}/`,
        );
      const sharing = await page.locator('meta[property="og:image"]').getAttribute('content');
      expect(sharing).toMatch(new RegExp(`/_astro/cover-${code}\\..+\\.png$`));

      const graph = await jsonLd(page);
      const article = graph.find((item) => item['@type'] === 'BlogPosting');
      expect(article.inLanguage).toBe(languageTag);
      const faq = graph.find((item) => item['@type'] === 'FAQPage');
      const visible = await page.locator('#article-faq ~ div summary').allTextContents();
      expect(visible.map((text) => text.trim())).toEqual(
        faq.mainEntity.map((question: { name: string }) => question.name),
      );

      // Sizes come from the measurement files, written with the reader's decimal comma.
      const text = await page.locator('article').innerText();
      for (const bytes of sizes) {
        const size = localKib(bytes, numberLocale, units);
        expect(text, `${path} missing ${size}`).toContain(size);
      }

      // Links in the text stay in the same language and work.
      const links = await page
        .locator('.article-body a[href^="/"]')
        .evaluateAll((nodes) => [...new Set(nodes.map((node) => node.getAttribute('href')!))]);
      expect(links.length, path).toBeGreaterThan(2);
      for (const href of links) {
        expect(href, `${path} links to ${href}`).toMatch(new RegExp(`^/${code}/`));
        expect((await request.get(href.split('#')[0]!)).status(), href).toBe(200);
      }
      await expect(page.locator('article img:not([alt])')).toHaveCount(0);
    }
    expect(errors).toEqual([]);
  });
}

test('side-by-side guide: measured layouts and sizes, official sources, working tool links', async ({
  page,
  request,
}) => {
  const post = '/blog/put-two-photos-side-by-side/';
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await page.goto(post);
  await expect(page.locator('h1')).toHaveCount(1);
  expect((await page.title()).length).toBeLessThanOrEqual(65);
  const text = await page.locator('article').innerText();
  const { match, keepOriginal } = sideBySideMeasurements;
  expect(text).toContain(`${match.width} × ${match.height}`);
  expect(text).toContain(`${keepOriginal.width} × ${keepOriginal.height}`);
  for (const bytes of [match.jpgBytes, match.pngBytes]) expect(text).toContain(kib(bytes));
  const sources = await page
    .locator('#article-sources ~ ul a')
    .evaluateAll((links) => links.map((link) => link.getAttribute('href')!));
  expect(sources).toEqual(
    expect.arrayContaining([
      'https://support.google.com/photos/answer/12637115?hl=en&co=GENIE.Platform%3DAndroid',
      'https://support.apple.com/guide/shortcuts/transform-actions-apd1d9413cfb/ios',
    ]),
  );
  for (const href of ['/merge-images/', '/crop-image/', '/compress-image/', '/resize-image/'])
    expect((await request.get(href)).status(), href).toBe(200);
  // The merge page links to the guide.
  await page.goto('/merge-images/');
  await expect(page.locator(`a[href="${post}"]`)).toHaveCount(1);
  await page.goto(post);
  const graph = (await jsonLd(page)).map((item) => item['@type']);
  expect(graph).toEqual(expect.arrayContaining(['BlogPosting', 'FAQPage', 'BreadcrumbList']));
  expect(errors).toEqual([]);
});

test('compress-to-100 KB guide: measured results, sources, tool links and the compress page link', async ({
  page,
  request,
}) => {
  const post = '/blog/compress-image-to-100kb/';
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await page.goto(post);
  await expect(page.locator('h1')).toHaveCount(1);
  expect((await page.title()).length).toBeLessThanOrEqual(65);
  const text = await page.locator('article').innerText();
  for (const result of kbMeasurements.results) {
    // Every result the article reports stays under its limit, and the article shows it in KB.
    expect(result.qualityOnly.bytes).toBeLessThanOrEqual(result.limitBytes);
    expect(result.withResize.bytes).toBeLessThanOrEqual(result.limitBytes);
    expect(text).toContain(
      `${(result.qualityOnly.bytes / 1000).toLocaleString('en', { maximumFractionDigits: 2 })} KB`,
    );
  }
  const twenty = kbMeasurements.results.find((result) => result.limitKb === 20)!;
  expect(text).toContain(`${twenty.withResize.width} × ${twenty.withResize.height} px`);
  expect(text).toContain('101,376 bytes');
  const sources = await page
    .locator('#article-sources ~ ul a')
    .evaluateAll((links) => links.map((link) => link.getAttribute('href')!));
  expect(sources).toContain('https://physics.nist.gov/cuu/Units/binary.html');
  for (const href of ['/compress-image/', '/resize-image/', '/crop-image/', '/png-to-jpg/'])
    expect((await request.get(href)).status(), href).toBe(200);
  await page.goto('/compress-image/');
  await expect(page.locator(`a[href="${post}"]`)).toHaveCount(1);
  expect(errors).toEqual([]);
});

test('blur guide: measured guessing results, platform steps and links', async ({ page }) => {
  const post = '/blog/blur-face-or-part-of-a-photo/';
  await page.goto(post);
  await expect(page.locator('h1')).toHaveText(
    'How to blur a face or part of a photo (iPhone, Android, Windows, Mac and online)',
  );
  const table = page.locator('main table');
  for (const row of blurMeasurements.number.attack)
    await expect(
      table.getByRole('row', { name: new RegExp(row.effect === 'blur' ? '^Blur' : '^Pixelate') }),
    ).toContainText(`${row.correct} of 6 digits recovered`);
  for (const heading of ['How to blur a face on iPhone', 'How to blur a face on Android'])
    await expect(page.getByRole('heading', { name: heading })).toBeVisible();
  for (const href of ['/blur-image/', '/remove-metadata/', '/blog/remove-metadata-from-photos/'])
    await expect(page.locator(`main a[href="${href}"]`).first()).toBeVisible();
  await page.goto('/blur-image/');
  await expect(page.locator(`main a[href="${post}"]`)).toHaveCount(1);
});
