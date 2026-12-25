import { expect, test, type Page } from '@playwright/test';
import { Buffer } from 'node:buffer';
import { readFile } from 'node:fs/promises';
import sharp from 'sharp';

type Rgba = [number, number, number, number];
const red = '#e01010';
const green = '#10a040';
const blue = '#1030e0';

async function solid(name: string, width: number, height: number, background: string) {
  const buffer = await sharp({ create: { width, height, channels: 4, background } })
    .png()
    .toBuffer();
  return { name, mimeType: 'image/png', buffer };
}

async function open(page: Page, files: { name: string; mimeType: string; buffer: Buffer }[]) {
  await page.goto('/merge-images/');
  await expect(page.getByRole('button', { name: 'Select images' })).toBeEnabled();
  await page.locator('input[type=file]').setInputFiles(files);
  await expect(page.getByRole('list', { name: 'Image order' })).toBeVisible();
}

async function save(page: Page, label = 'Download PNG') {
  const pending = page.waitForEvent('download');
  await page.getByRole('button', { name: label, exact: true }).click();
  const download = await pending;
  const bytes = await readFile((await download.path())!);
  const { data, info } = await sharp(bytes)
    .ensureAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });
  const at = (x: number, y: number) =>
    [...data.subarray((y * info.width + x) * 4, (y * info.width + x) * 4 + 4)] as Rgba;
  return { name: download.suggestedFilename(), bytes, width: info.width, height: info.height, at };
}
function near(actual: Rgba, hex: string, tolerance = 3) {
  const expected = [1, 3, 5].map((start) => parseInt(hex.slice(start, start + 2), 16));
  expect(
    expected.every((value, index) => Math.abs(actual[index]! - value) <= tolerance) &&
      actual[3] === 255,
    `${actual} is ${hex}`,
  ).toBe(true);
}
const rows = (page: Page) => page.getByRole('list', { name: 'Image order' }).getByRole('listitem');

test('puts images side by side at one height with a gap, in the chosen order', async ({ page }) => {
  const outside: string[] = [];
  page.on('request', (request) => {
    const url = new URL(request.url());
    if (url.protocol === 'blob:') return;
    if (request.method() !== 'GET' || !['127.0.0.1', 'localhost'].includes(url.hostname))
      outside.push(request.url());
  });
  await open(page, [
    await solid('red.png', 200, 100, red),
    await solid('blue.png', 100, 200, blue),
    await solid('green.png', 300, 100, green),
  ]);
  // The blue image is scaled to 50 × 100, never stretched.
  await expect(page.getByText('550 × 100 px', { exact: true })).toBeVisible();
  await page.getByRole('slider', { name: 'Gap between images' }).fill('20');
  await expect(page.getByText('590 × 100 px', { exact: true })).toBeVisible();
  const first = await save(page);
  expect(first.name).toBe('merged-image.png');
  expect([first.width, first.height]).toEqual([590, 100]);
  near(first.at(100, 50), red);
  near(first.at(199, 99), red);
  near(first.at(210, 50), '#ffffff');
  near(first.at(220, 0), blue);
  near(first.at(269, 50), blue);
  near(first.at(280, 50), '#ffffff');
  near(first.at(290, 50), green);
  near(first.at(589, 50), green);
  await expect(page.getByRole('status', { name: 'Merge status' })).toContainText('Image saved');

  // Reordering works from the keyboard, and focus stays with the image that moved.
  const later = page.getByRole('button', { name: 'Move red.png later' });
  await later.focus();
  await page.keyboard.press('Enter');
  await expect(rows(page).nth(1)).toContainText('red.png');
  await expect(later).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(rows(page).nth(2)).toContainText('red.png');
  await expect(page.getByRole('button', { name: 'Move red.png earlier' })).toBeFocused();
  await page.getByRole('button', { name: 'Remove green.png' }).click();
  const second = await save(page);
  expect([second.width, second.height]).toEqual([270, 100]);
  near(second.at(10, 50), blue);
  near(second.at(200, 50), red);
  expect(outside).toEqual([]);
});

test('stacks images at their own size with alignment and a background color', async ({ page }) => {
  await open(page, [await solid('red.png', 200, 100, red), await solid('blue.png', 80, 60, blue)]);
  await page.getByRole('radio', { name: 'Stacked' }).check();
  await expect(page.getByText('80 × 100 px', { exact: true })).toBeVisible();
  // The small image decides the width of the other one, and the page says so.
  await expect(page.getByText(/^blue\.png is much smaller than the others/)).toBeVisible();
  await page.getByRole('radio', { name: 'Keep original' }).check();
  await expect(page.getByText(/much smaller than the others/)).toHaveCount(0);
  await page.getByRole('radio', { name: 'Right', exact: true }).check();
  await page.getByLabel('Background color').fill('#ffcc00');
  await page.getByRole('slider', { name: 'Gap between images' }).fill('10');
  const { width, height, at } = await save(page);
  expect([width, height]).toEqual([200, 170]);
  near(at(100, 50), red);
  near(at(100, 105), '#ffcc00');
  near(at(60, 140), '#ffcc00');
  near(at(121, 140), blue);
  near(at(199, 169), blue);

  await page.getByRole('radio', { name: 'JPG' }).check();
  const jpg = await save(page, 'Download JPG');
  expect(jpg.name).toBe('merged-image.jpg');
  expect((await sharp(jpg.bytes).metadata()).format).toBe('jpeg');
  near(jpg.at(20, 140), '#ffcc00', 6);
});

test('a transparent background is kept in PNG and becomes white in JPG', async ({ page }) => {
  await open(page, [
    await solid('red.png', 100, 100, red),
    await solid('blue.png', 100, 100, blue),
  ]);
  await page.getByRole('slider', { name: 'Gap between images' }).fill('40');
  await page.getByLabel('Transparent (PNG)').check();
  expect((await save(page)).at(120, 50)[3]).toBe(0);
  await page.getByRole('radio', { name: 'JPG' }).check();
  await expect(page.getByText('JPG cannot be transparent')).toBeVisible();
  near((await save(page, 'Download JPG')).at(120, 50), '#ffffff', 6);
});

test('phone photos are placed upright and lose their metadata', async ({ page }) => {
  const sideways = await sharp({ create: { width: 160, height: 80, channels: 3, background: red } })
    .withExif({ IFD0: { Make: 'Apple' } })
    .withMetadata({ orientation: 6 })
    .jpeg()
    .toBuffer();
  await open(page, [
    { name: 'IMG_1.jpg', mimeType: 'image/jpeg', buffer: sideways },
    await solid('blue.png', 100, 160, blue),
  ]);
  const { width, height, bytes } = await save(page, 'Download JPG');
  expect([width, height]).toEqual([180, 160]);
  const metadata = await sharp(bytes).metadata();
  expect(metadata.exif).toBeUndefined();
  expect(metadata.orientation).toBeUndefined();
});

test('a result over the size limits is scaled down with a notice', async ({ page }) => {
  test.slow();
  const wide = await solid('wide.png', 9000, 600, red);
  await open(page, [wide, { ...wide, name: 'wide-2.png' }]);
  await expect(page.getByText(/^The full result would be over/)).toBeVisible();
  const { width, height } = await save(page);
  expect(width).toBeLessThanOrEqual(16_383);
  expect(width).toBeGreaterThan(16_000);
  expect(Math.abs(width / height - 30)).toBeLessThan(0.1);
  await page.getByLabel('Output size').selectOption('0.25');
  await expect(page.getByText(/^The full result would be over/)).toHaveCount(0);
  const quarter = await save(page);
  expect([quarter.width, quarter.height]).toEqual([4500, 150]);
});

test('needs two images, reports unreadable files and limits the selection', async ({ page }) => {
  const image = await solid('red.png', 60, 40, red);
  await open(page, [
    image,
    { name: 'broken.png', mimeType: 'image/png', buffer: Buffer.from('not an image') },
  ]);
  await expect(page.getByRole('alert')).toContainText('broken.png: This file is not a supported');
  await expect(rows(page)).toHaveCount(1);
  await expect(page.getByText('Add at least one more image to merge.')).toBeVisible();
  await expect(page.getByRole('button', { name: 'Download PNG' })).toBeDisabled();

  const chooser = page.waitForEvent('filechooser');
  await page.getByRole('button', { name: 'Add more images' }).click();
  await (await chooser).setFiles([await solid('blue.png', 60, 40, blue)]);
  await expect(rows(page)).toHaveCount(2);
  await expect(page.getByRole('alert')).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'Download PNG' })).toBeEnabled();

  const second = page.waitForEvent('filechooser');
  await page.getByRole('button', { name: 'Add more images' }).click();
  await (
    await second
  ).setFiles(Array.from({ length: 19 }, (_, i) => ({ ...image, name: `${i}.png` })));
  await expect(page.getByRole('alert')).toContainText('Choose up to 20 images');
  await expect(rows(page)).toHaveCount(2);

  // Dropping more images adds them instead of starting over.
  await page.evaluate(
    ({ data }) => {
      const transfer = new DataTransfer();
      transfer.items.add(new File([new Uint8Array(data)], 'dropped.png', { type: 'image/png' }));
      document
        .querySelector('[data-has-local-work]')!
        .dispatchEvent(new DragEvent('drop', { bubbles: true, dataTransfer: transfer }));
    },
    { data: Array.from(image.buffer) },
  );
  await expect(rows(page)).toHaveCount(3);
  await page.getByRole('button', { name: 'Reset', exact: true }).click();
  await expect(page.getByRole('button', { name: 'Select images' })).toBeFocused();
});

test('Spanish names the download and the layout in Spanish', async ({ page }) => {
  await page.goto('/es/merge-images/');
  await expect(page.getByRole('button', { name: 'Seleccionar imágenes' })).toBeEnabled();
  await page
    .locator('input[type=file]')
    .setInputFiles([await solid('a.png', 60, 40, red), await solid('b.png', 60, 40, blue)]);
  await page.getByRole('radio', { name: 'Apiladas' }).check();
  const { name, width, height } = await save(page, 'Descargar PNG');
  expect(name).toBe('imagen-unida.png');
  expect([width, height]).toEqual([60, 80]);
});
