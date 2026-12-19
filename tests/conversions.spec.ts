import { expect, test, type Page } from '@playwright/test';
import { Buffer } from 'node:buffer';
import { fixture, downloadImage, inspectDownload } from './image-fixtures';

const label = (type: string) =>
  type === 'image/jpeg' ? 'JPG' : type === 'image/png' ? 'PNG' : 'WebP';
const extension = (type: string) =>
  type === 'image/jpeg' ? 'jpg' : type === 'image/png' ? 'png' : 'webp';
const signature = (bytes: Buffer) =>
  bytes[0] === 0xff && bytes[1] === 0xd8
    ? 'image/jpeg'
    : bytes.subarray(1, 4).toString() === 'PNG'
      ? 'image/png'
      : bytes.subarray(8, 12).toString() === 'WEBP'
        ? 'image/webp'
        : 'unknown';
// A 1×1 still WebP for engines whose canvas cannot create WebP fixtures.
const tinyWebp = {
  name: 'photo.webp',
  mimeType: 'image/webp',
  buffer: Buffer.from('UklGRiIAAABXRUJQVlA4IBYAAAAwAQCdASoBAAEAAUAmJaQAA3AA/v89WAAAAA==', 'base64'),
};

const pages = [
  { path: '/png-to-jpg/', source: 'image/png', target: 'image/jpeg', wrong: 'image/jpeg' },
  { path: '/jpg-to-png/', source: 'image/jpeg', target: 'image/png', wrong: 'image/png' },
  { path: '/webp-to-png/', source: 'image/webp', target: 'image/png', wrong: 'image/png' },
  { path: '/webp-to-jpg/', source: 'image/webp', target: 'image/jpeg', wrong: 'image/jpeg' },
  { path: '/jpg-to-webp/', source: 'image/jpeg', target: 'image/webp', wrong: 'image/png' },
] as const;

async function source(page: Page, format: string) {
  const file = await fixture(page, format, 320, 240, format !== 'image/jpeg');
  if (format === 'image/webp' && file.mimeType !== format)
    return { file: tinyWebp, width: 1, height: 1 };
  return { file, width: 320, height: 240 };
}

async function open(page: Page, path: string) {
  await page.goto(path);
  await expect(page.getByRole('button', { name: /^Select images?$/ })).toBeEnabled();
}

for (const preset of pages) {
  test(`${preset.path} converts ${label(preset.source)} to a real ${label(preset.target)} without a format picker`, async ({
    page,
  }) => {
    const errors: string[] = [];
    const uploads: string[] = [];
    page.on('pageerror', (error) => errors.push(error.message));
    page.on('request', (request) => {
      if (request.method() !== 'GET') uploads.push(request.url());
    });
    await open(page, preset.path);
    const { file, width, height } = await source(page, preset.source);
    await page.locator('input[type=file]').setInputFiles(file);
    await expect(page.getByText(`${label(preset.source)} → ${label(preset.target)}`)).toBeVisible();
    await expect(page.getByRole('radio', { name: 'PNG', exact: true })).toHaveCount(0);
    const convert = page.getByRole('button', {
      name: `Convert to ${label(preset.target)}`,
      exact: true,
    });
    if (preset.target === 'image/webp') {
      const noEncoder = page.getByText('This browser cannot create WebP.', { exact: false });
      // Wait for the encoder check: the button enables, or the browser says it cannot create WebP.
      await expect
        .poll(async () => (await convert.isEnabled()) || (await noEncoder.count()) > 0)
        .toBe(true);
      if (await convert.isDisabled()) {
        // An engine without a WebP encoder must say so instead of saving another format.
        await expect(page.getByRole('link', { name: /Download/ })).toHaveCount(0);
        return;
      }
    }
    await convert.click();
    const { bytes, name } = await downloadImage(page, `Download ${label(preset.target)}`);
    expect(name).toBe(`${file.name.replace(/\.[^.]*$/, '')}-converted.${extension(preset.target)}`);
    expect(signature(bytes)).toBe(preset.target);
    expect(await inspectDownload(page, bytes, preset.target)).toMatchObject({ width, height });
    expect(errors).toEqual([]);
    expect(uploads).toEqual([]);
  });

  test(`${preset.path} refuses other formats and links to the general converter`, async ({
    page,
  }) => {
    await open(page, preset.path);
    const wrong = await fixture(page, preset.wrong, 40, 30);
    await page.locator('input[type=file]').setInputFiles(wrong);
    const alert = page.getByRole('alert');
    await expect(alert).toContainText(`converts ${label(preset.source)} images only`);
    await expect(alert.getByRole('link', { name: 'Open the image converter' })).toHaveAttribute(
      'href',
      '/convert-image/',
    );
    await expect(page.getByRole('button', { name: /Convert to/ })).toHaveCount(0);
    // The file content is checked, so renaming a file does not get it through.
    await page.locator('input[type=file]').setInputFiles({
      ...wrong,
      name: `renamed.${extension(preset.source)}`,
      mimeType: preset.source,
    });
    await expect(alert).toContainText(`converts ${label(preset.source)} images only`);
    // A matching file afterwards clears the error and works normally.
    const { file } = await source(page, preset.source);
    await page.locator('input[type=file]').setInputFiles(file);
    await expect(page.getByRole('alert')).toHaveCount(0);
    await expect(page.getByText(`${label(preset.source)} → ${label(preset.target)}`)).toBeVisible();
  });
}

test('PNG to JPG fills transparency with white by default and with the chosen color', async ({
  page,
}) => {
  await open(page, '/png-to-jpg/');
  await page.locator('input[type=file]').setInputFiles(await fixture(page, 'image/png'));
  const corner = async (bytes: Buffer) =>
    page.evaluate(async (data) => {
      const bitmap = await createImageBitmap(new Blob([new Uint8Array(data)]));
      const canvas = document.createElement('canvas');
      canvas.width = canvas.height = 1;
      const context = canvas.getContext('2d')!;
      context.drawImage(bitmap, 0, 0);
      bitmap.close();
      return Array.from(context.getImageData(0, 0, 1, 1).data);
    }, Array.from(bytes));
  await page.getByRole('button', { name: 'Convert to JPG', exact: true }).click();
  expect(await corner((await downloadImage(page, 'Download JPG')).bytes)).toEqual([
    255, 255, 255, 255,
  ]);
  await page.getByLabel('JPG background', { exact: true }).fill('#112233');
  await expect(page.getByRole('link', { name: 'Download JPG' })).toHaveCount(0);
  await page.getByRole('button', { name: 'Convert to JPG', exact: true }).click();
  const pixel = await corner((await downloadImage(page, 'Download JPG')).bytes);
  for (const [index, value] of [17, 34, 51, 255].entries())
    expect(Math.abs(pixel[index]! - value)).toBeLessThanOrEqual(3);
});

test('WebP to PNG keeps transparency', async ({ page }) => {
  await open(page, '/webp-to-png/');
  const file = await fixture(page, 'image/webp', 320, 240, true);
  test.skip(
    file.mimeType !== 'image/webp',
    'This engine cannot create a transparent WebP fixture.',
  );
  await page.locator('input[type=file]').setInputFiles(file);
  await page.getByRole('button', { name: 'Convert to PNG', exact: true }).click();
  const { bytes } = await downloadImage(page, 'Download PNG');
  // The fixture's top half is fully transparent.
  expect(await inspectDownload(page, bytes, 'image/png')).toMatchObject({ alpha: 0 });
});

test('conversion pages are linked from the converter, link to each other and stay off Home', async ({
  page,
}) => {
  await page.goto('/convert-image/');
  const related = page.getByRole('navigation', { name: 'Popular conversions' });
  for (const name of [
    'PNG to JPG',
    'JPG to PNG',
    'WebP to PNG',
    'WebP to JPG',
    'JPG to WebP',
    'HEIC to JPG',
  ])
    await expect(related.getByRole('link', { name, exact: true })).toBeVisible();
  await related.getByRole('link', { name: 'PNG to JPG', exact: true }).click();
  await expect(page).toHaveURL(/\/png-to-jpg\/$/);
  await expect(page.locator('h1')).toHaveText('Convert PNG to JPG');
  const breadcrumb = page.getByRole('navigation', { name: 'Breadcrumb' });
  await expect(breadcrumb.getByRole('link', { name: 'Convert image' })).toHaveAttribute(
    'href',
    '/convert-image/',
  );
  const siblings = page.getByRole('navigation', { name: 'Popular conversions' });
  await expect(siblings.getByRole('link', { name: 'All formats', exact: true })).toHaveAttribute(
    'href',
    '/convert-image/',
  );
  await expect(siblings.getByRole('link', { name: 'PNG to JPG', exact: true })).toHaveCount(0);
  await expect(page.getByRole('heading', { name: 'Common questions' })).toBeVisible();
  await page.goto('/');
  await expect(page.locator('section[aria-labelledby=tools-heading] a')).toHaveCount(13);
  await expect(page.locator('a[href="/png-to-jpg/"]')).toHaveCount(0);
});

test('each conversion page explains its own pair and links to the formats guide in its language', async ({
  page,
  request,
}) => {
  const guide = await (await request.get('/blog/image-file-formats/')).text();
  const headings = new Set<string>();
  for (const preset of pages) {
    await page.goto(preset.path);
    await page.locator('summary', { hasText: 'Tips & limits' }).click();
    const about = page.getByRole('region', { name: /^About converting / });
    await expect(about.locator('dt')).toHaveCount(4);
    headings.add(await about.getByRole('heading').innerText());
    const href = await about.getByRole('link').getAttribute('href');
    // WebP to JPG links to its own how-to article instead of a formats guide section.
    if (preset.path === '/webp-to-jpg/') {
      expect(href).toBe('/blog/webp-to-jpg/');
      expect((await request.get(href!)).ok()).toBe(true);
      continue;
    }
    const [path, anchor] = href!.split('#');
    expect(path).toBe('/blog/image-file-formats/');
    expect(guide).toContain(`id="${anchor}"`);
  }
  expect(headings.size).toBe(pages.length);

  // The French page links to the French guide, and its anchor exists there too.
  const frenchGuide = await (await request.get('/fr/blog/image-file-formats/')).text();
  await page.goto('/fr/jpg-to-webp/');
  await page.locator('summary', { hasText: 'Conseils et limites' }).click();
  const about = page.getByRole('region', { name: 'Convertir un JPG en WebP : à savoir' });
  await expect(about.locator('dt')).toHaveCount(4);
  const [path, anchor] = (await about.getByRole('link').getAttribute('href'))!.split('#');
  expect(path).toBe('/fr/blog/image-file-formats/');
  expect(frenchGuide).toContain(`id="${anchor}"`);
});

test('French conversion page is translated and its wrong-source link stays in French', async ({
  page,
}) => {
  await page.goto('/fr/webp-to-jpg/');
  await expect(page.locator('h1')).toHaveText('Convertir WebP en JPG');
  await expect(
    page.getByRole('button', { name: /^Sélectionner (une image|des images)$/ }),
  ).toBeEnabled();
  await page.locator('input[type=file]').setInputFiles(await fixture(page, 'image/png', 40, 30));
  const alert = page.getByRole('alert');
  await expect(alert).toContainText('uniquement des images WebP');
  await expect(
    alert.getByRole('link', { name: 'Ouvrir le convertisseur d’images' }),
  ).toHaveAttribute('href', '/fr/convert-image/');
});

test('the image converter links to JPG to PNG under its heading, in each language', async ({
  page,
}) => {
  await page.goto('/pt-br/convert-image/');
  await expect(
    page.locator('header').getByRole('link', { name: 'Converter JPG em PNG' }),
  ).toHaveAttribute('href', '/pt-br/jpg-to-png/');
  await page.goto('/convert-image/');
  await expect(
    page.locator('header').getByRole('link', { name: 'Convert JPG to PNG' }),
  ).toHaveAttribute('href', '/jpg-to-png/');
});
