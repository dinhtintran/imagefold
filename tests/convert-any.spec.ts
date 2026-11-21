import { expect, test, type Page } from '@playwright/test';
import { Buffer } from 'node:buffer';
import { readFileSync } from 'node:fs';
import { downloadImage, downloadZip, fixture, inspectDownload, readZip } from './image-fixtures';

const svg = {
  name: 'logo.svg',
  mimeType: 'image/svg+xml',
  buffer: Buffer.from(
    '<svg xmlns="http://www.w3.org/2000/svg" width="100" height="50" viewBox="0 0 100 50"><rect x="50" width="50" height="50" fill="#d01e1e"/></svg>',
  ),
};

const file = (name: string, mimeType: string) => ({
  name,
  mimeType,
  buffer: readFileSync(`tests/fixtures/${name}`),
});

function watch(page: Page) {
  const errors: string[] = [];
  const outside: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  page.on('request', (request) => {
    const url = new URL(request.url());
    if (url.protocol === 'blob:') return;
    if (request.method() !== 'GET' || !['127.0.0.1', 'localhost'].includes(url.hostname))
      outside.push(request.url());
  });
  return { errors, outside };
}

async function open(
  page: Page,
  path = '/convert-image/',
  select: string | RegExp = /^Select images?$/,
) {
  await page.goto(path);
  await expect(
    page.getByRole('button', { name: select, exact: typeof select === 'string' }),
  ).toBeEnabled();
}

test('the converter opens HEIC and saves a full-size JPG on the device', async ({ page }) => {
  const { errors, outside } = watch(page);
  await open(page);
  await expect(page.getByText(/HEIC · SVG · GIF · BMP/)).toBeVisible();
  await page.locator('input[type=file]').setInputFiles('tests/fixtures/sample.heic');
  await expect(page.getByText(/^HEIC · 320 × 240 px/)).toBeVisible();
  await expect(page.getByRole('radio', { name: 'JPG', exact: true })).toBeChecked();
  // HEIC can be read but not written, so no output format is marked as the original.
  await expect(page.getByRole('radio', { name: 'PNG', exact: true })).toBeEnabled();
  await expect(page.getByRole('button', { name: 'Rotate image' })).toHaveCount(0);
  await page.getByRole('button', { name: 'Convert to JPG', exact: true }).click();
  const { bytes, name } = await downloadImage(page, 'Download JPG');
  expect(name).toBe('sample-converted.jpg');
  expect(await inspectDownload(page, bytes, 'image/jpeg')).toMatchObject({
    width: 320,
    height: 240,
  });
  expect(errors).toEqual([]);
  expect(outside).toEqual([]);
});

test('the converter draws an SVG at 2× as a transparent PNG', async ({ page }) => {
  const { errors, outside } = watch(page);
  await open(page);
  await page.locator('input[type=file]').setInputFiles(svg);
  await expect(page.getByText(/^SVG · 100 × 50 px/)).toBeVisible();
  await expect(page.getByRole('radio', { name: 'PNG', exact: true })).toBeChecked();
  await page.getByRole('radio', { name: '200 × 100 px', exact: true }).check();
  await page.getByRole('button', { name: 'Convert to PNG', exact: true }).click();
  await expect(page.getByText('SVG → PNG · 200 × 100 px.')).toBeVisible();
  const { bytes, name } = await downloadImage(page, 'Download PNG');
  expect(name).toBe('logo-converted.png');
  expect(await inspectDownload(page, bytes, 'image/png')).toMatchObject({
    width: 200,
    height: 100,
    alpha: 0,
  });
  expect(errors).toEqual([]);
  expect(outside).toEqual([]);
});

test('the converter refuses an SVG that loads outside files, without fetching them', async ({
  page,
}) => {
  const { outside } = watch(page);
  await open(page);
  await page.locator('input[type=file]').setInputFiles({
    ...svg,
    buffer: Buffer.from(
      '<svg xmlns="http://www.w3.org/2000/svg" width="10" height="10"><image href="https://example.com/a.png" width="10" height="10"/></svg>',
    ),
  });
  await expect(page.getByRole('alert')).toContainText('other files or websites');
  expect(outside).toEqual([]);
});

test('an animated GIF says only its first frame is converted; BMP converts too', async ({
  page,
}) => {
  await open(page);
  await page.locator('input[type=file]').setInputFiles('tests/fixtures/animated.gif');
  await expect(page.getByText('This GIF is animated (3 frames)')).toBeVisible();
  await page.getByRole('button', { name: 'Convert to JPG', exact: true }).click();
  const gif = await downloadImage(page, 'Download JPG');
  expect(gif.name).toBe('animated-converted.jpg');
  expect(await inspectDownload(page, gif.bytes, 'image/jpeg')).toMatchObject({
    width: 40,
    height: 30,
  });

  await page.locator('input[type=file]').setInputFiles('tests/fixtures/photo.bmp');
  await expect(page.getByText(/^BMP · 48 × 32 px/)).toBeVisible();
  await expect(page.getByText(/^This GIF is animated/)).toHaveCount(0);
  await page.getByRole('radio', { name: 'PNG', exact: true }).check();
  await page.getByRole('button', { name: 'Convert to PNG', exact: true }).click();
  const bmp = await downloadImage(page, 'Download PNG');
  expect(await inspectDownload(page, bmp.bytes, 'image/png')).toMatchObject({
    width: 48,
    height: 32,
  });
});

test('fr: the converter names every accepted format and refuses other files', async ({ page }) => {
  await open(page, '/fr/convert-image/', 'Sélectionner des images');
  await page
    .locator('input[type=file]')
    .setInputFiles({ name: 'notes.txt', mimeType: 'text/plain', buffer: Buffer.from('bonjour') });
  await expect(page.getByRole('alert')).toContainText(
    'Ce format d’image n’est pas pris en charge. Choisissez un fichier JPG, PNG, WebP, HEIC, SVG, GIF ou BMP.',
  );
});

test('format pages such as PNG to JPG still accept only their own format', async ({ page }) => {
  await open(page, '/png-to-jpg/');
  await page.locator('input[type=file]').setInputFiles(svg);
  await expect(page.getByRole('alert')).toContainText('Open the image converter');
});

test('several images of mixed formats convert to one format and download as a ZIP', async ({
  page,
}) => {
  const { errors, outside } = watch(page);
  await open(page);
  const jpeg = await fixture(page, 'image/jpeg', 64, 48);
  await page
    .locator('input[type=file]')
    .setInputFiles([
      file('sample.heic', 'image/heic'),
      svg,
      file('animated.gif', 'image/gif'),
      file('photo.bmp', 'image/bmp'),
      jpeg,
    ]);
  await expect(page.getByRole('heading', { name: '5 images selected' })).toBeVisible();
  await expect(page.getByRole('radio', { name: 'JPG', exact: true })).toBeChecked();
  const status = page.locator('p[role=status]');
  await expect(status).toContainText('5 of 5 images ready', { timeout: 30_000 });
  const rows = page.locator('[data-batch-state]');
  await expect(rows.nth(0)).toContainText('HEIC → JPG');
  await expect(rows.nth(1)).toContainText('SVG → JPG');
  await expect(rows.nth(4)).toContainText('Already JPG; kept unchanged');

  const zip = await downloadZip(page);
  expect(zip.name).toBe('imagefold-converted.zip');
  const entries = readZip(zip.bytes);
  expect(entries.map((entry) => entry.name)).toEqual([
    'sample-converted.jpg',
    'logo-converted.jpg',
    'animated-converted.jpg',
    'photo-converted.jpg',
    'holiday.photo.jpg',
  ]);
  expect(entries[4]!.data.equals(jpeg.buffer)).toBe(true);
  for (const [index, size] of [
    [0, { width: 320, height: 240 }],
    [1, { width: 100, height: 50 }],
    [2, { width: 40, height: 30 }],
    [3, { width: 48, height: 32 }],
  ] as const)
    expect(await inspectDownload(page, entries[index]!.data, 'image/jpeg')).toMatchObject(size);

  // A new output format clears the results; the batch runs again in PNG.
  await page.getByRole('radio', { name: 'PNG', exact: true }).check();
  await expect(page.getByRole('link', { name: 'Download all (ZIP)' })).toHaveCount(0);
  await page.getByRole('button', { name: 'Convert 5 images to PNG', exact: true }).click();
  await expect(status).toContainText('5 of 5 images ready', { timeout: 30_000 });
  const png = readZip((await downloadZip(page)).bytes);
  expect(png.map((entry) => entry.name)).toContain('logo-converted.png');
  expect(errors).toEqual([]);
  expect(outside).toEqual([]);
});

test('a batch of JPGs starts on PNG, so every image is converted', async ({ page }) => {
  await open(page);
  const jpeg = await fixture(page, 'image/jpeg', 64, 48);
  await page.locator('input[type=file]').setInputFiles([jpeg, { ...jpeg, name: 'second.jpg' }]);
  await expect(page.getByRole('radio', { name: 'PNG', exact: true })).toBeChecked();
  await expect(page.locator('p[role=status]')).toContainText('2 of 2 images ready');
  const names = readZip((await downloadZip(page)).bytes).map((entry) => entry.name);
  expect(names).toEqual(['holiday.photo-converted.png', 'second-converted.png']);
});

test('images can be added to a single conversion, keeping the chosen format', async ({ page }) => {
  await open(page);
  await page.locator('input[type=file]').setInputFiles(svg);
  await page.getByRole('radio', { name: 'JPG', exact: true }).check();
  const chooser = page.waitForEvent('filechooser');
  await page.getByRole('button', { name: 'Add more images', exact: true }).click();
  await (await chooser).setFiles('tests/fixtures/still.gif');
  await expect(page.getByRole('heading', { name: '2 images selected' })).toBeVisible();
  await expect(page.getByRole('radio', { name: 'JPG', exact: true })).toBeChecked();
  await expect(page.locator('p[role=status]')).toContainText('2 of 2 images ready');
});

test('format pages convert one image and point several images to the converter', async ({
  page,
}) => {
  await open(page, '/png-to-jpg/');
  await expect(page.locator('input[type=file]')).not.toHaveAttribute('multiple', '');
  const drop = await page.evaluateHandle(() => {
    const transfer = new DataTransfer();
    transfer.items.add(new File(['x'], 'a.png', { type: 'image/png' }));
    transfer.items.add(new File(['x'], 'b.png', { type: 'image/png' }));
    return transfer;
  });
  await page
    .getByRole('button', { name: 'Select image', exact: true })
    .dispatchEvent('drop', { dataTransfer: drop });
  await expect(page.getByRole('alert')).toContainText('use the image converter');
  await expect(page.getByRole('link', { name: 'Open the image converter' })).toBeVisible();
});
