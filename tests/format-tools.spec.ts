import { expect, test, type Page } from '@playwright/test';
import { Buffer } from 'node:buffer';
import { downloadImage, inspectDownload } from './image-fixtures';

const svg = (body: string, attributes = 'width="100" height="50" viewBox="0 0 100 50"') => ({
  name: 'logo.svg',
  mimeType: 'image/svg+xml',
  buffer: Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" ${attributes}>${body}</svg>`),
});
// Transparent left half, solid right half, so both alpha and background can be checked.
const logo = svg(
  '<rect x="50" width="50" height="50" fill="#d01e1e"/><text x="55" y="30">A</text>',
);

function watch(page: Page) {
  const errors: string[] = [];
  const outside: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  page.on('request', (request) => {
    const url = new URL(request.url());
    // blob: URLs are the page's own in-memory files, not network requests.
    if (url.protocol === 'blob:') return;
    if (request.method() !== 'GET' || !['127.0.0.1', 'localhost'].includes(url.hostname))
      outside.push(request.url());
  });
  return { errors, outside };
}
async function open(page: Page, path: string, select = 'Select image') {
  await page.goto(path);
  await expect(page.getByRole('button', { name: select, exact: true })).toBeEnabled();
}
async function pixel(page: Page, bytes: Buffer, type: string, x: number, y: number) {
  return page.evaluate(
    async ({ data, type, x, y }) => {
      const bitmap = await createImageBitmap(new Blob([new Uint8Array(data)], { type }));
      const canvas = document.createElement('canvas');
      canvas.width = bitmap.width;
      canvas.height = bitmap.height;
      const context = canvas.getContext('2d')!;
      context.drawImage(bitmap, 0, 0);
      return Array.from(context.getImageData(x, y, 1, 1).data);
    },
    { data: Array.from(bytes), type, x, y },
  );
}

for (const [locale, path, select, widthLabel, convert, download] of [
  ['en', '/svg-to-png/', 'Select image', 'Output width', 'Convert to PNG', 'Download PNG'],
  [
    'fr',
    '/fr/svg-to-png/',
    'Sélectionner une image',
    'Largeur de sortie',
    'Convertir en PNG',
    'Télécharger PNG',
  ],
] as const) {
  test(`${locale}: SVG is redrawn as a sharp PNG at the chosen width, keeping transparency`, async ({
    page,
  }) => {
    const { errors, outside } = watch(page);
    await open(page, path, select);
    await page.locator('input[type=file]').setInputFiles(logo);
    const width = page.getByRole('textbox', { name: widthLabel, exact: true });
    await expect(width).toHaveValue('100');
    await page.getByRole('button', { name: /2×/ }).click();
    await expect(width).toHaveValue('200');
    await expect(page.getByText('200 × 100 px', { exact: true })).toBeVisible();
    await page.getByRole('radio', { name: 'PNG', exact: true }).check();
    await page.getByRole('button', { name: convert, exact: true }).click();
    const { bytes, name } = await downloadImage(page, download);
    expect(name).toBe('logo.png');
    expect(await inspectDownload(page, bytes, 'image/png')).toMatchObject({
      width: 200,
      height: 100,
      alpha: 0,
    });
    const [red, green, blue, alpha] = await pixel(page, bytes, 'image/png', 190, 90);
    expect([red, green, blue, alpha]).toEqual([208, 30, 30, 255]);
    expect(errors).toEqual([]);
    expect(outside).toEqual([]);
  });
}

test('SVG to JPG fills transparency with the chosen background color', async ({ page }) => {
  await open(page, '/svg-to-png/');
  await page.locator('input[type=file]').setInputFiles(logo);
  // Transparent logos start on PNG; JPG and its background are one choice away.
  await expect(page.getByRole('radio', { name: 'PNG', exact: true })).toBeChecked();
  await page.getByRole('radio', { name: 'JPG', exact: true }).check();
  await page.getByLabel('JPG background', { exact: true }).fill('#112233');
  await page.getByRole('button', { name: 'Convert to JPG', exact: true }).click();
  const { bytes, name } = await downloadImage(page, 'Download JPG');
  expect(name).toBe('logo.jpg');
  expect([bytes[0], bytes[1]]).toEqual([0xff, 0xd8]);
  const [red, green, blue] = await pixel(page, bytes, 'image/jpeg', 5, 5);
  for (const [actual, expected] of [
    [red, 0x11],
    [green, 0x22],
    [blue, 0x33],
  ] as const)
    expect(Math.abs(actual! - expected)).toBeLessThanOrEqual(3);
});

test('SVG width uses the viewBox when there is no size and rejects widths over the limit', async ({
  page,
}) => {
  await open(page, '/svg-to-png/');
  await page
    .locator('input[type=file]')
    .setInputFiles(svg('<circle cx="10" cy="10" r="10"/>', 'viewBox="0 0 24 24"'));
  const width = page.getByRole('textbox', { name: 'Output width', exact: true });
  await expect(width).toHaveValue('24');
  await width.fill('20000');
  await page.getByRole('button', { name: 'Convert to PNG', exact: true }).click();
  await expect(page.getByRole('alert')).toContainText('16,383 pixels');
  await expect(page.getByRole('link', { name: 'Download PNG' })).toHaveCount(0);
});

for (const [title, file, message] of [
  [
    'outside images',
    svg('<image href="https://example.com/a.png" width="10" height="10"/>'),
    'other files or websites',
  ],
  [
    'outside CSS',
    svg('<style>@import url(https://example.com/a.css);</style><rect width="9" height="9"/>'),
    'other files or websites',
  ],
  [
    'embedded HTML',
    svg(
      '<foreignObject width="50" height="50"><div xmlns="http://www.w3.org/1999/xhtml">x</div></foreignObject>',
    ),
    'foreignObject',
  ],
  ['no size', svg('<rect width="9" height="9"/>', ''), 'no size'],
  [
    'not an SVG',
    { name: 'notes.svg', mimeType: 'image/svg+xml', buffer: Buffer.from('hello') },
    'not a valid SVG',
  ],
] as const) {
  test(`SVG with ${title} is refused with a clear message and fetches nothing`, async ({
    page,
  }) => {
    const { outside } = watch(page);
    await open(page, '/svg-to-png/');
    await page.locator('input[type=file]').setInputFiles(file);
    await expect(page.getByRole('alert')).toContainText(message);
    await expect(page.getByRole('button', { name: /^Convert to/ })).toHaveCount(0);
    expect(outside).toEqual([]);
  });
}

test('scripts and event handlers in an SVG never run', async ({ page }) => {
  const { errors } = watch(page);
  await open(page, '/svg-to-png/');
  await page
    .locator('input[type=file]')
    .setInputFiles(
      svg(
        '<script>window.top.svgRan = 1</script><rect width="100" height="50" onload="window.top.svgRan = 2"/>',
      ),
    );
  await page.getByRole('button', { name: 'Convert to PNG', exact: true }).click();
  await expect(page.getByRole('link', { name: 'Download PNG' })).toBeVisible();
  expect(await page.evaluate(() => (window as { svgRan?: number }).svgRan)).toBeUndefined();
  expect(errors).toEqual([]);
});

for (const [locale, path, select, notice, convert, download] of [
  [
    'en',
    '/gif-to-jpg/',
    'Select image',
    'This GIF is animated (3 frames)',
    'Convert to JPG',
    'Download JPG',
  ],
  [
    'fr',
    '/fr/gif-to-jpg/',
    'Sélectionner une image',
    'Ce GIF est animé (3 images)',
    'Convertir en JPG',
    'Télécharger JPG',
  ],
] as const) {
  test(`${locale}: an animated GIF says only the first frame is converted, then converts it`, async ({
    page,
  }) => {
    const { errors, outside } = watch(page);
    await open(page, path, select);
    await page.locator('input[type=file]').setInputFiles('tests/fixtures/animated.gif');
    await expect(page.getByText(notice)).toBeVisible();
    await expect(page.getByText(/^GIF · 40 × 30 px/)).toBeVisible();
    await page.getByRole('button', { name: convert, exact: true }).click();
    const { bytes, name } = await downloadImage(page, download);
    expect(name).toBe('animated.jpg');
    expect(await inspectDownload(page, bytes, 'image/jpeg')).toMatchObject({
      width: 40,
      height: 30,
    });
    expect(errors).toEqual([]);
    expect(outside).toEqual([]);
  });
}

test('a still GIF keeps its transparency as PNG and shows no animation notice', async ({
  page,
}) => {
  await open(page, '/gif-to-jpg/');
  await page.locator('input[type=file]').setInputFiles('tests/fixtures/still.gif');
  await expect(page.getByRole('radio', { name: 'PNG', exact: true })).toBeVisible();
  await expect(page.getByText(/^This GIF is animated/)).toHaveCount(0);
  await page.getByRole('radio', { name: 'PNG', exact: true }).check();
  await page.getByRole('button', { name: 'Convert to PNG', exact: true }).click();
  const { bytes, name } = await downloadImage(page, 'Download PNG');
  expect(name).toBe('still.png');
  expect(await inspectDownload(page, bytes, 'image/png')).toMatchObject({
    width: 40,
    height: 30,
    alpha: 0,
  });
  expect((await pixel(page, bytes, 'image/png', 30, 15)).slice(0, 3)).toEqual([220, 30, 30]);
});

test('a BMP converts to JPG with the same dimensions', async ({ page }) => {
  await open(page, '/gif-to-jpg/');
  await page.locator('input[type=file]').setInputFiles('tests/fixtures/photo.bmp');
  await expect(page.getByText(/^BMP · 48 × 32 px/)).toBeVisible();
  await page.getByRole('button', { name: 'Convert to JPG', exact: true }).click();
  const { bytes, name } = await downloadImage(page, 'Download JPG');
  expect(name).toBe('photo.jpg');
  expect(await inspectDownload(page, bytes, 'image/jpeg')).toMatchObject({ width: 48, height: 32 });
  const [red, green, blue] = await pixel(page, bytes, 'image/jpeg', 10, 10);
  expect(Math.abs(red! - 0x33) + Math.abs(green! - 0x66) + Math.abs(blue! - 0xcc)).toBeLessThan(12);
});

test('the GIF tool refuses other formats and points to the right file types', async ({ page }) => {
  await open(page, '/gif-to-jpg/');
  await page.locator('input[type=file]').setInputFiles({
    name: 'photo.png',
    mimeType: 'image/png',
    buffer: Buffer.from('89504e470d0a1a0a', 'hex'),
  });
  await expect(page.getByRole('alert')).toContainText('not a GIF or BMP image');
});

test('converter pages link to the SVG and GIF tools, which are on Home and in the sitemap', async ({
  page,
  request,
}) => {
  await page.goto('/convert-image/');
  const related = page.getByRole('navigation', { name: /conversions/i });
  await expect(related.getByRole('link', { name: /SVG to PNG/ })).toHaveAttribute(
    'href',
    '/svg-to-png/',
  );
  await expect(related.getByRole('link', { name: /GIF to JPG/ })).toHaveAttribute(
    'href',
    '/gif-to-jpg/',
  );
  const sitemap = await (await request.get('/sitemap-0.xml')).text();
  for (const url of ['/svg-to-png/', '/gif-to-jpg/', '/fr/svg-to-png/', '/fr/gif-to-jpg/'])
    expect(sitemap).toContain(`https://imagefold.site${url}`);
});

test('SVG page answers how to convert SVG to JPG first, in English and Portuguese', async ({
  page,
}) => {
  await page.goto('/svg-to-png/');
  await expect(page.locator('#tool-faq ~ * summary').first()).toHaveText(
    'How do I convert SVG to JPG?',
  );
  await expect(
    page.locator('summary', { hasText: 'How to convert SVG to PNG or JPG' }),
  ).toHaveCount(1);
  await page.goto('/pt-br/svg-to-png/');
  await expect(page.locator('#tool-faq ~ * summary').first()).toHaveText(
    'Como converter SVG para JPG?',
  );
});

test('French SVG page answers how to convert SVG to PNG', async ({ page }) => {
  await page.goto('/fr/svg-to-png/');
  await expect(page.locator('#tool-faq ~ * summary').nth(1)).toHaveText(
    'Comment convertir un SVG en PNG ?',
  );
});
