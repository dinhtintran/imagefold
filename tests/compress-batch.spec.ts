import { expect, test, type FileChooser, type Page } from '@playwright/test';
import { Buffer } from 'node:buffer';
import { downloadZip, fixture, inspectDownload, readZip } from './image-fixtures';

async function open(
  page: Page,
  path = '/compress-image/',
  select: string | RegExp = 'Select images',
) {
  await page.goto(path);
  await expect(
    page.getByRole('button', { name: select, exact: typeof select === 'string' }),
  ).toBeEnabled();
}

test('compresses several images in turn and bundles them in a valid ZIP without uploading', async ({
  page,
}) => {
  const outside: string[] = [];
  page.on('request', (request) => {
    const url = new URL(request.url());
    if (url.protocol === 'blob:') return;
    if (request.method() !== 'GET' || !['127.0.0.1', 'localhost'].includes(url.hostname))
      outside.push(request.url());
  });
  await open(page);
  const jpeg = await fixture(page);
  const png = await fixture(page, 'image/png', 64, 48);
  const webp = await fixture(page, 'image/webp', 320, 200);
  const broken = { name: 'broken.jpg', mimeType: 'image/jpeg', buffer: Buffer.from('not a jpeg') };
  // Two files with the same name must not overwrite each other in the ZIP.
  await page.locator('input[type=file]').setInputFiles([jpeg, png, webp, broken, jpeg]);

  await expect(page.getByRole('heading', { name: '5 images selected' })).toBeVisible();
  const status = page.locator('p[role=status]');
  await expect(status).toContainText('4 of 5 images ready', { timeout: 30_000 });
  const rows = page.locator('[data-batch-state]');
  await expect(rows).toHaveCount(5);
  await expect(rows.nth(3)).toHaveAttribute('data-batch-state', 'error');
  await expect(rows.nth(3)).toContainText('not a supported image');

  const zip = await downloadZip(page);
  expect(zip.name).toBe('imagefold-compressed.zip');
  const entries = readZip(zip.bytes);
  const names = entries.map((entry) => entry.name);
  expect(names).toHaveLength(4);
  expect(names).toContain('holiday.photo-compressed.jpg');
  expect(names).toContain('holiday.photo-compressed (2).jpg');
  // WebKit's WebP output can be larger than the source, in which case the original is kept.
  expect(names.some((name) => ['photo-compressed.webp', 'photo.webp'].includes(name))).toBe(true);
  // The noisy PNG cannot get smaller without loss, so it is kept as the original file.
  const pngEntry = entries.find((entry) => entry.name.endsWith('.png'))!;
  expect(pngEntry.data.length).toBeLessThanOrEqual(png.buffer.length);

  const first = entries.find((entry) => entry.name === 'holiday.photo-compressed.jpg')!;
  expect(first.data.length).toBeLessThan(jpeg.buffer.length);
  expect(await inspectDownload(page, first.data, 'image/jpeg')).toMatchObject({
    width: 640,
    height: 480,
  });
  const webpEntry = entries.find((entry) => entry.name.endsWith('.webp'))!;
  expect(await inspectDownload(page, webpEntry.data, 'image/webp')).toMatchObject({
    width: 320,
    height: 200,
  });

  // Each finished file can also be downloaded on its own.
  const single = page.getByRole('link', {
    name: 'Download holiday.photo-compressed (2).jpg',
    exact: true,
  });
  await expect(single).toHaveAttribute('download', 'holiday.photo-compressed (2).jpg');
  const pending = page.waitForEvent('download');
  await single.click();
  // WebKit on Linux replaces spaces in the suggested name; the page's name is checked above.
  expect((await pending).suggestedFilename().replace(/_/g, ' ')).toBe(
    'holiday.photo-compressed (2).jpg',
  );
  expect(outside).toEqual([]);
});

test('fr: the batch list, progress and ZIP are localized', async ({ page }) => {
  await open(page, '/fr/compress-image/', 'Sélectionner des images');
  const jpeg = await fixture(page);
  await page.locator('input[type=file]').setInputFiles([jpeg, { ...jpeg, name: 'deuxieme.jpg' }]);
  await expect(page.getByRole('heading', { name: '2 images sélectionnées' })).toBeVisible();
  await expect(page.locator('p[role=status]')).toContainText('2 images sur 2 prêtes');
  const zip = await downloadZip(page, 'Tout télécharger (ZIP)');
  expect(zip.name).toBe('imagefold-compressees.zip');
  expect(readZip(zip.bytes).map((entry) => entry.name)).toEqual([
    'holiday.photo-compressee.jpg',
    'deuxieme-compressee.jpg',
  ]);
});

test('stopping keeps the finished images, and a new quality runs the batch again', async ({
  page,
}) => {
  await open(page);
  await page.evaluate(() => {
    const encode = HTMLCanvasElement.prototype.toBlob;
    HTMLCanvasElement.prototype.toBlob = function (callback, type, quality) {
      encode.call(this, (blob) => setTimeout(() => callback(blob), 400), type, quality);
    };
  });
  const jpeg = await fixture(page);
  const files = ['a', 'b', 'c', 'd'].map((name) => ({ ...jpeg, name: `${name}.jpg` }));
  await page.locator('input[type=file]').setInputFiles(files);
  const rows = page.locator('[data-batch-state]');
  await expect(rows.nth(0)).toHaveAttribute('data-batch-state', 'done');
  await page.getByRole('button', { name: 'Stop', exact: true }).click();
  await expect(page.locator('p[role=status]')).toContainText('Stopped.');
  await expect(rows.nth(3)).toHaveAttribute('data-batch-state', 'waiting');
  const ready = await rows.evaluateAll(
    (items) => items.filter((item) => item.getAttribute('data-batch-state') === 'done').length,
  );
  const zip = await downloadZip(page);
  expect(readZip(zip.bytes)).toHaveLength(ready);

  await page.getByRole('slider', { name: 'Quality' }).fill('40');
  await expect(page.getByRole('link', { name: 'Download all (ZIP)' })).toHaveCount(0);
  await page.getByRole('button', { name: 'Compress 4 images', exact: true }).click();
  await expect(page.locator('p[role=status]')).toContainText('4 of 4 images ready', {
    timeout: 30_000,
  });
  expect(readZip((await downloadZip(page)).bytes)).toHaveLength(4);
});

test('more than 20 images are refused with a clear message', async ({ page }) => {
  await open(page);
  const jpeg = await fixture(page, 'image/jpeg', 8, 8);
  await page
    .locator('input[type=file]')
    .setInputFiles(Array.from({ length: 21 }, (_, index) => ({ ...jpeg, name: `${index}.jpg` })));
  await expect(page.getByRole('alert')).toContainText('Choose up to 20 images at a time.');
  await expect(page.locator('[data-batch-state]')).toHaveCount(0);
});

test('reset leaves the batch and returns to the empty picker', async ({ page }) => {
  await open(page);
  const jpeg = await fixture(page, 'image/jpeg', 32, 32);
  await page.locator('input[type=file]').setInputFiles([jpeg, { ...jpeg, name: 'second.jpg' }]);
  await expect(page.locator('p[role=status]')).toContainText('2 of 2 images ready');
  await page.getByRole('button', { name: 'Reset', exact: true }).click();
  await expect(page.getByRole('button', { name: /^Select images?$/ })).toBeVisible();
  await expect(page.locator('[data-batch-state]')).toHaveCount(0);
});

test('the empty picker states the batch limit before anything is selected', async ({ page }) => {
  await open(page);
  await expect(page.getByText('Up to 20 images at once · 200 MiB total')).toBeVisible();
  await expect(page.locator('input[type=file]').first()).toHaveAttribute('multiple', '');
  await expect(
    page.getByText('Shrink images by quality or to a limit such as 100 KB, up to 20 at once.'),
  ).toBeVisible();
});

test('images can be added to a single image and to a batch, keeping the chosen quality', async ({
  page,
}) => {
  await open(page);
  const jpeg = await fixture(page);
  await page.locator('input[type=file]').first().setInputFiles(jpeg);
  await expect(page.getByRole('link', { name: 'Download compressed image' })).toBeVisible();
  await page.getByRole('slider', { name: 'Quality' }).fill('55');

  const chooser = page.waitForEvent('filechooser');
  await page.getByRole('button', { name: 'Add more images', exact: true }).click();
  await (
    await chooser
  ).setFiles([
    { ...jpeg, name: 'second.jpg' },
    { ...jpeg, name: 'third.jpg' },
  ]);
  await expect(page.getByRole('heading', { name: '3 images selected' })).toBeVisible();
  await expect(page.getByRole('slider', { name: 'Quality' })).toHaveValue('55');
  await expect(page.locator('p[role=status]')).toContainText('3 of 3 images ready');

  // Firefox can ignore a second picker opened a moment after the first, so retry the click.
  let more: FileChooser | undefined;
  await expect(async () => {
    const opened = page.waitForEvent('filechooser', { timeout: 2000 });
    await page.getByRole('button', { name: 'Add more images', exact: true }).click();
    more = await opened;
  }).toPass({ timeout: 15000 });
  await more!.setFiles([{ ...jpeg, name: 'fourth.jpg' }]);
  await expect(page.getByRole('heading', { name: '4 images selected' })).toBeVisible();
  await expect(page.locator('p[role=status]')).toContainText('4 of 4 images ready');
  const names = readZip((await downloadZip(page)).bytes).map((entry) => entry.name);
  expect(names).toEqual([
    'holiday.photo-compressed.jpg',
    'second-compressed.jpg',
    'third-compressed.jpg',
    'fourth-compressed.jpg',
  ]);
});
