import { test, expect } from '@playwright/test';
import { tools } from '../src/config/tools';

test('home guidance is server-rendered and disclosures work without JavaScript', async ({
  browser,
}) => {
  const context = await browser.newContext({ javaScriptEnabled: false });
  const page = await context.newPage();
  try {
    await page.goto('/');
    await expect(page.locator('h1')).toHaveText('Free image tools that run in your browser');
    const cards = page.locator('section[aria-labelledby="tools-heading"]');
    const guide = page.locator('section[aria-labelledby="home-guide-heading"]');
    const positions = await page.evaluate(() => ({
      cards: document.getElementById('tools-heading')!.getBoundingClientRect().top,
      guide: document.getElementById('home-guide-heading')!.getBoundingClientRect().top,
    }));
    expect(positions.cards).toBeLessThan(positions.guide);
    await expect(cards.locator('a')).toHaveCount(15);
    await expect(guide).toContainText('Your browser reads the image');
    await expect(guide).toContainText('choose Size limit and enter 100 KB');
    expect(await page.locator('astro-island').count()).toBe(0);
    const choose = guide
      .locator('details')
      .filter({ has: page.locator('summary', { hasText: 'Which image tool should I use?' }) });
    await expect(choose).not.toHaveAttribute('open');
    await choose.locator('summary').focus();
    await page.keyboard.press('Enter');
    await expect(choose).toHaveAttribute('open', '');
    for (const tool of tools) await expect(choose.locator(`a[href="${tool.path}"]`)).toBeVisible();
    await choose.locator('summary').press('Enter');
    await expect(choose).not.toHaveAttribute('open');
    const faq = guide.locator('details').filter({
      has: page.locator('summary', { hasText: 'Can I compress an image to 100 KB?' }),
    });
    await faq.locator('summary').click();
    await expect(faq.locator('p')).toBeVisible();
    const data = await page.locator('script[type="application/ld+json"]').allTextContents();
    expect(
      data.flatMap((s) =>
        JSON.parse(s)['@graph'].map((node: { '@type': string }) => node['@type']),
      ),
    ).toEqual(['WebSite', 'Organization']);
  } finally {
    await context.close();
  }
});

test('tool breadcrumb schema matches visible navigation and preserves app and social metadata', async ({
  page,
}) => {
  for (const tool of tools) {
    await page.goto(tool.path);
    const breadcrumb = page.getByRole('navigation', { name: 'Breadcrumb', exact: true });
    await expect(breadcrumb.getByRole('link', { name: 'Home', exact: true })).toHaveAttribute(
      'href',
      '/',
    );
    await expect(
      breadcrumb.getByRole('link', { name: 'All image tools', exact: true }),
    ).toHaveAttribute('href', '/tools/');
    await expect(breadcrumb.locator('[aria-current=page]')).toHaveText(tool.name);
    const schema = await page.locator('script[type="application/ld+json"]').evaluateAll((nodes) =>
      nodes.flatMap((node) => {
        const data = JSON.parse(node.textContent!);
        return data['@graph'] ?? [data];
      }),
    );
    expect(schema.filter((s) => s['@type'] === 'WebApplication')).toHaveLength(1);
    const crumb = schema.find((s) => s['@type'] === 'BreadcrumbList');
    expect(crumb.itemListElement).toEqual([
      { '@type': 'ListItem', position: 1, name: 'Home', item: 'https://imagefold.site/' },
      {
        '@type': 'ListItem',
        position: 2,
        name: 'All image tools',
        item: 'https://imagefold.site/tools/',
      },
      {
        '@type': 'ListItem',
        position: 3,
        name: tool.name,
        item: `https://imagefold.site${tool.path}`,
      },
    ]);
    await expect(page.locator('meta[name=description]')).toHaveAttribute(
      'content',
      tool.description,
    );
    await expect(page.locator('meta[property="og:description"]')).toHaveAttribute(
      'content',
      tool.description,
    );
    await expect(page.locator('meta[name="twitter:description"]')).toHaveAttribute(
      'content',
      tool.description,
    );
    await expect(page.locator('link[rel=canonical]')).toHaveAttribute(
      'href',
      `https://imagefold.site${tool.path}`,
    );
    await expect(page.locator('h1')).toHaveCount(1);
  }
});

test('home disclosures and long tool breadcrumbs fit mobile, tablet and desktop', async ({
  page,
}, testInfo) => {
  for (const path of ['/', '/watermark-image/']) {
    await page.goto(path);
    for (const width of [320, 390, 768, 1440]) {
      await page.setViewportSize({ width, height: 900 });
      if (path === '/') {
        const details = page.locator('section[aria-labelledby="home-guide-heading"] details');
        await details.evaluateAll((nodes) =>
          nodes.forEach((node) => node.setAttribute('open', '')),
        );
      }
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(
        true,
      );
    }
    await page.setViewportSize({ width: 390, height: 900 });
    await page.screenshot({
      path: testInfo.outputPath(path === '/' ? 'home-guide-mobile.png' : 'breadcrumb-mobile.png'),
      fullPage: true,
    });
  }
});

test('Portuguese pages use the searched phrases in their titles and headings', async ({ page }) => {
  await page.goto('/pt-br/remove-metadata/');
  await expect(page.locator('h1')).toHaveText('Remover metadados de fotos');
  await page.goto('/pt-br/meme-generator/');
  await expect(page.locator('h1')).toHaveText('Gerador de memes: fazer meme online');
  await page.goto('/pt-br/jpg-to-png/');
  expect(await page.title()).toMatch(/^Conversor de JPG para PNG/);
  expect((await page.title()).length).toBeLessThanOrEqual(65);
});

test('crop pages use one clear phrase in the title and H1, without paired synonyms', async ({
  page,
}) => {
  for (const [path, heading, title] of [
    [
      '/es/crop-image/',
      'Recortar una imagen online',
      'Recortar una imagen online gratis: JPG, PNG y WebP',
    ],
    ['/pt-br/crop-image/', 'Recortar foto online', 'Recortar foto online grátis, sem upload'],
    ['/crop-image/', 'Crop image online', 'Crop an Image Online for Free: JPG, PNG and WebP'],
  ] as const) {
    await page.goto(path);
    await expect(page.locator('h1')).toHaveText(heading);
    expect(await page.title()).toBe(`${title} | Imagefold`);
    expect((await page.title()).length).toBeLessThanOrEqual(65);
  }
});

test('merge pages have their own H1 and the Spanish rotate page uses one verb pair', async ({
  page,
}) => {
  for (const [path, heading] of [
    ['/merge-images/', 'Merge images into one'],
    ['/pt-br/merge-images/', 'Juntar fotos em uma só'],
    ['/es/rotate-image/', 'Girar y voltear una imagen'],
  ] as const) {
    await page.goto(path);
    await expect(page.locator('h1')).toHaveText(heading);
    expect((await page.title()).length).toBeLessThanOrEqual(65);
  }
});

test('home and tools descriptions mention the newer merge and blur tools', async ({ page }) => {
  for (const path of ['/', '/tools/', '/pt-br/', '/pt-br/tools/']) {
    await page.goto(path);
    const description = (await page.locator('meta[name=description]').getAttribute('content'))!;
    expect(description.length, path).toBeLessThanOrEqual(160);
    expect(description, path).toMatch(/merge|juntar/i);
    expect(description, path).toMatch(/blur|desfocar/i);
  }
});

test('blur and merge pages link to the related guide in their language', async ({ page }) => {
  for (const [path, guide] of [
    ['/blur-image/', '/blog/remove-metadata-from-photos/'],
    ['/fr/blur-image/', '/fr/blog/remove-metadata-from-photos/'],
    ['/merge-images/', '/blog/instagram-image-sizes/'],
    ['/es/merge-images/', '/es/blog/instagram-image-sizes/'],
  ]) {
    await page.goto(path);
    await expect(page.locator(`a[href="${guide}"]`)).toHaveCount(1);
  }
});

test('tool titles use a colon instead of a long dash and stay short', async ({ page }) => {
  for (const path of [
    '/jpg-to-webp/',
    '/blur-image/',
    '/png-to-jpg/',
    '/webp-to-jpg/',
    '/remove-metadata/',
    '/compress-image/',
    '/fr/jpg-to-webp/',
    '/fr/png-to-jpg/',
    '/fr/webp-to-png/',
    '/fr/heic-to-jpg/',
    '/pt-br/jpg-to-png/',
  ]) {
    await page.goto(path);
    const title = await page.title();
    expect(title, path).not.toContain('—');
    expect(title.length, path).toBeLessThanOrEqual(65);
  }
});

test('SVG and GIF pages link to their section of the image formats guide', async ({ page }) => {
  for (const [path, guide] of [
    ['/svg-to-png/', '/blog/image-file-formats/#svg'],
    ['/es/svg-to-png/', '/es/blog/image-file-formats/#svg'],
    ['/gif-to-jpg/', '/blog/image-file-formats/#gif'],
    ['/pt-br/gif-to-jpg/', '/pt-br/blog/image-file-formats/#gif'],
  ]) {
    await page.goto(path);
    await expect(page.locator(`a[href="${guide}"]`)).toHaveCount(1);
  }
  await page.goto('/es/webp-to-jpg/');
  expect((await page.title()).length).toBeLessThanOrEqual(65);
});

test('the Instagram guide links to the side-by-side guide in every language', async ({ page }) => {
  for (const prefix of ['', '/fr', '/es', '/pt-br']) {
    await page.goto(`${prefix}/blog/instagram-image-sizes/`);
    await expect(
      page.locator(`article a[href="${prefix}/blog/put-two-photos-side-by-side/"]`),
    ).toHaveCount(1);
  }
});

test('the New badge is a separate word in tool links and cards', async ({ page }) => {
  await page.goto('/fr/');
  const names = await page
    .locator('a:has-text("Nouveau")')
    .evaluateAll((links) => links.map((link) => (link.textContent ?? '').replace(/\s+/g, ' ')));
  expect(names.length).toBeGreaterThan(0);
  for (const name of names) expect(name).not.toMatch(/\SNouveau/);
  expect(names.map((name) => name.trim())).toContain('Nouveau Métadonnées');
});

test('batch size limits in the FAQ use the same unit as the tool', async ({ page }) => {
  for (const [path, unit] of [
    ['/compress-image/', '200 MiB'],
    ['/fr/compress-image/', '200 Mio'],
    ['/merge-images/', '200 MiB'],
  ] as const) {
    await page.goto(path);
    await expect(page.locator('#tool-faq ~ div')).toContainText(unit);
  }
});

test('the English watermark page uses the searched phrase in its H1 and keeps the tool name', async ({
  page,
}) => {
  await page.goto('/watermark-image/');
  await expect(page.locator('h1')).toHaveText('Add a watermark to a photo');
  await page.goto('/tools/');
  await expect(page.locator('main a[href="/watermark-image/"]').first()).toContainText(
    'Watermark image',
  );
});

test('resize pages link to the KB limit guide', async ({ page }) => {
  for (const [path, href] of [
    ['/resize-image/', '/blog/compress-image-to-100kb/'],
    ['/fr/resize-image/', '/fr/blog/compress-image-to-100kb/'],
    ['/es/resize-image/', '/es/blog/compress-image-to-100kb/'],
    ['/pt-br/resize-image/', '/pt-br/blog/compress-image-to-100kb/'],
  ] as const) {
    await page.goto(path);
    await expect(page.locator(`main a[href="${href}"]`)).toHaveCount(1);
  }
});
