import { expect, test, type Page } from '@playwright/test';
import { Buffer } from 'node:buffer';
import sharp from 'sharp';
import { downloadImage, downloadZip, fixture, readZip } from './image-fixtures';

/** A photo-like picture: smooth shapes with fine noise, so quality changes the size gradually. */
async function photo(width = 1600, height = 1200) {
  const scene = Buffer.from(
    `<svg width="${width}" height="${height}"><rect width="100%" height="100%" fill="#7ab8e8"/><circle cx="70%" cy="30%" r="15%" fill="#f4b400"/><path d="M0 ${height} L${width / 3} ${height / 3} L${width} ${height} Z" fill="#2f5d3a"/></svg>`,
  );
  const noise = await sharp({
    create: {
      width,
      height,
      channels: 3,
      background: '#808080',
      noise: { type: 'gaussian', mean: 128, sigma: 30 },
    },
  })
    .png()
    .toBuffer();
  return sharp(await sharp(scene).png().toBuffer()).composite([
    { input: noise, blend: 'soft-light' },
  ]);
}
async function jpeg(name = 'photo.jpg', width = 1600, height = 1200) {
  const buffer = await (await photo(width, height)).jpeg({ quality: 95 }).toBuffer();
  return { name, mimeType: 'image/jpeg', buffer };
}

async function openWithLimit(page: Page, files: Parameters<typeof setFiles>[1]) {
  await page.goto('/compress-image/');
  await expect(page.getByRole('button', { name: 'Select images' })).toBeEnabled();
  await setFiles(page, files);
  await page.getByRole('radio', { name: 'Size limit' }).check();
}
function setFiles(
  page: Page,
  files:
    | { name: string; mimeType: string; buffer: Buffer }
    | { name: string; mimeType: string; buffer: Buffer }[],
) {
  return page.locator('input[type=file]').setInputFiles(files);
}

test('finds the best quality under a limit and keeps the dimensions', async ({ page }) => {
  const uploads: string[] = [];
  page.on('request', (request) => {
    if (request.method() !== 'GET') uploads.push(request.url());
  });
  const file = await jpeg();
  expect(file.buffer.length).toBeGreaterThan(300_000);
  await openWithLimit(page, file);
  for (const [preset, limit] of [
    ['200 KB', 200_000],
    ['100 KB', 100_000],
  ] as const) {
    await page.getByRole('button', { name: preset, exact: true }).click();
    // The earlier result no longer matches the setting, so it cannot be downloaded.
    await expect(page.getByRole('link', { name: /^Download/ })).toHaveCount(0);
    await page.getByRole('button', { name: `Compress to ${preset}`, exact: true }).click();
    await expect(page.getByText(`Under ${preset}:`)).toBeVisible();
    await expect(page.getByText('same width and height')).toBeVisible();
    const { bytes, name } = await downloadImage(page, 'Download compressed image');
    expect(name).toBe('photo-compressed.jpg');
    // Under the limit, but not far under it: a much smaller file would waste quality.
    expect(bytes.length).toBeLessThanOrEqual(limit);
    expect(bytes.length).toBeGreaterThan(limit * 0.8);
    expect(await sharp(bytes).metadata()).toMatchObject({
      format: 'jpeg',
      width: 1600,
      height: 1200,
    });
  }
  expect(uploads).toEqual([]);
});

test('says when a limit cannot be met and reduces the dimensions only when allowed', async ({
  page,
}) => {
  await openWithLimit(page, await jpeg());
  await page.getByLabel('Maximum file size').fill('5');
  await page.getByRole('button', { name: 'Compress to 5 KB', exact: true }).click();
  const alert = page.getByRole('alert');
  await expect(alert).toContainText('over your 5 KB limit');
  await expect(alert).toContainText('Allow a smaller width and height');
  await expect(page.getByRole('link', { name: /^Download/ })).toHaveCount(0);

  await page.getByLabel('Reduce width and height if needed').check();
  await expect(alert).toHaveCount(0);
  await page.getByRole('button', { name: 'Compress to 5 KB', exact: true }).click();
  await expect(page.getByText('Under 5 KB:')).toBeVisible();
  const { bytes } = await downloadImage(page, 'Download compressed image');
  expect(bytes.length).toBeLessThanOrEqual(5_000);
  const { width, height } = await sharp(bytes).metadata();
  expect(width!).toBeLessThan(1600);
  expect(Math.abs(width! / height! - 4 / 3)).toBeLessThan(0.02);
  await expect(
    page.getByText(
      `resized to ${width!.toLocaleString('en')} × ${height!.toLocaleString('en')} px`,
    ),
  ).toBeVisible();
});

test('a PNG becomes a JPG only with permission', async ({ page }) => {
  // Transparent on the left, a noisy photo on the right.
  const picture = await (await photo(640, 480)).png().toBuffer();
  const buffer = await sharp({
    create: { width: 1280, height: 480, channels: 4, background: { r: 0, g: 0, b: 0, alpha: 0 } },
  })
    .composite([{ input: picture, left: 640, top: 0 }])
    .png()
    .toBuffer();
  await openWithLimit(page, { name: 'cutout.png', mimeType: 'image/png', buffer });
  await page.getByRole('button', { name: 'Compress to 100 KB', exact: true }).click();
  await expect(page.getByRole('alert')).toContainText('Allow JPG or smaller dimensions');

  await page.getByLabel('Save PNG as JPG if needed').check();
  await page.getByRole('button', { name: 'Compress to 100 KB', exact: true }).click();
  await expect(page.getByText('saved as JPG')).toBeVisible();
  const { bytes, name } = await downloadImage(page, 'Download compressed image');
  expect(name).toBe('cutout-compressed.jpg');
  expect(bytes.length).toBeLessThanOrEqual(100_000);
  expect(await sharp(bytes).metadata()).toMatchObject({ format: 'jpeg', width: 1280, height: 480 });
  const corner = await sharp(bytes)
    .extract({ left: 5, top: 5, width: 1, height: 1 })
    .raw()
    .toBuffer();
  expect([...corner].every((value) => value > 250)).toBe(true);
});

test('a PNG that may only get smaller dimensions stays a PNG', async ({ page }) => {
  const buffer = await (await photo(800, 600)).png().toBuffer();
  await openWithLimit(page, { name: 'shot.png', mimeType: 'image/png', buffer });
  await page.getByLabel('Reduce width and height if needed').check();
  await page.getByRole('button', { name: 'Compress to 100 KB', exact: true }).click();
  await expect(page.getByText('no quality loss')).toBeVisible();
  const { bytes, name } = await downloadImage(page, 'Download compressed image');
  expect(name).toBe('shot-compressed.png');
  expect(bytes.length).toBeLessThanOrEqual(100_000);
  expect((await sharp(bytes).metadata()).format).toBe('png');
});

test('a file already under the limit is offered unchanged', async ({ page }) => {
  const file = await jpeg('small.jpg', 320, 240);
  await openWithLimit(page, file);
  await page.getByLabel('Unit').selectOption('MB');
  await page.getByLabel('Maximum file size').fill('1,5');
  await page.getByRole('button', { name: 'Compress to 1.5 MB', exact: true }).click();
  await expect(page.locator('strong', { hasText: 'Already under 1.5 MB.' })).toBeVisible();
  const { bytes, name } = await downloadImage(page, 'Download original');
  expect(name).toBe('small.jpg');
  expect(bytes.equals(file.buffer)).toBe(true);
});

test('an unusable limit is explained and cannot start', async ({ page }) => {
  await openWithLimit(page, await jpeg('photo.jpg', 640, 480));
  const field = page.getByLabel('Maximum file size');
  for (const value of ['', '0', 'abc', '0.5', '99999']) {
    await field.fill(value);
    await expect(page.getByText('Enter a size between 1 KB and 25 MB.')).toBeVisible();
    await expect(field).toHaveAttribute('aria-invalid', 'true');
    await expect(page.getByRole('button', { name: 'Compress image', exact: true })).toBeDisabled();
  }
  await field.fill('50');
  await expect(page.getByRole('button', { name: 'Compress to 50 KB', exact: true })).toBeEnabled();
});

test('the limit stays for the next image and applies to every file of a batch', async ({
  page,
}) => {
  test.slow();
  await openWithLimit(page, await jpeg('one.jpg'));
  await page.getByRole('button', { name: '200 KB', exact: true }).click();
  // Another image is compressed to the same limit at once.
  await setFiles(page, await jpeg('two.jpg', 1500, 1000));
  await expect(page.getByText('Under 200 KB:')).toBeVisible();

  const small = await jpeg('small.jpg', 200, 150);
  await setFiles(page, [
    await jpeg('three.jpg'),
    small,
    { ...(await fixture(page, 'image/png', 640, 480, false)), name: 'noise.png' },
  ]);
  const rows = page.locator('[data-batch-state]');
  await expect(rows.nth(0)).toHaveAttribute('data-batch-state', 'done', { timeout: 30_000 });
  await expect(rows.nth(0)).toContainText('same width and height');
  await expect(rows.nth(1)).toContainText('Already under 200 KB, kept as is');
  await expect(rows.nth(2)).toHaveAttribute('data-batch-state', 'error');
  await expect(rows.nth(2)).toContainText('over your 200 KB limit');

  await page.getByLabel('Save PNG as JPG if needed').check();
  await page.getByRole('button', { name: 'Compress 3 images', exact: true }).click();
  await expect(rows.nth(2)).toHaveAttribute('data-batch-state', 'done', { timeout: 30_000 });
  const entries = readZip((await downloadZip(page)).bytes);
  expect(entries.map((entry) => entry.name)).toEqual([
    'three-compressed.jpg',
    'small.jpg',
    'noise-compressed.jpg',
  ]);
  for (const entry of entries) expect(entry.data.length).toBeLessThanOrEqual(200_000);
  expect(entries[1]!.data.equals(small.buffer)).toBe(true);

  await page.getByLabel('Maximum size of each file').fill('');
  await expect(page.getByRole('button', { name: 'Compress 3 images', exact: true })).toBeDisabled();
});

test('a rotated image also stays under the limit', async ({ page }) => {
  await openWithLimit(page, await jpeg());
  await page.getByRole('button', { name: 'Rotate image', exact: true }).click();
  await page.getByRole('button', { name: 'Rotate right 90°', exact: true }).click();
  await expect(page.getByText('Under 100 KB:')).toBeVisible();
  const { bytes } = await downloadImage(page, 'Download compressed image');
  expect(bytes.length).toBeLessThanOrEqual(100_000);
  expect(await sharp(bytes).metadata()).toMatchObject({ width: 1200, height: 1600 });
});

test('French shows the limit in ko and accepts a decimal comma', async ({ page }) => {
  await page.goto('/fr/compress-image/');
  await expect(page.getByRole('button', { name: 'Sélectionner des images' })).toBeEnabled();
  await setFiles(page, await jpeg());
  await page.getByRole('radio', { name: 'Poids maximal' }).check();
  await page.getByLabel('Poids maximal du fichier').fill('99,5');
  await page.getByRole('button', { name: 'Compresser à 99,5 ko', exact: true }).click();
  await expect(page.getByText('Moins de 99,5 ko :')).toBeVisible();
  const { bytes } = await downloadImage(page, 'Télécharger l’image compressée');
  expect(bytes.length).toBeLessThanOrEqual(99_500);
});
