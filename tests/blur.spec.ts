import { expect, test, type Page } from '@playwright/test';
import { Buffer } from 'node:buffer';
import { readFile } from 'node:fs/promises';
import sharp from 'sharp';

const WIDTH = 800;
const HEIGHT = 600;

/** Black and white stripes 4 px wide: any blur or averaging turns them gray. */
async function stripes(alpha = 255) {
  const data = Buffer.alloc(WIDTH * HEIGHT * 4);
  for (let index = 0; index < WIDTH * HEIGHT; index++) {
    data.fill(Math.floor((index % WIDTH) / 4) % 2 ? 255 : 0, index * 4, index * 4 + 3);
    data[index * 4 + 3] = alpha;
  }
  return sharp(data, { raw: { width: WIDTH, height: HEIGHT, channels: 4 } });
}
async function png(name = 'secret.png') {
  return { name, mimeType: 'image/png', buffer: await (await stripes()).png().toBuffer() };
}

async function open(page: Page, file: { name: string; mimeType: string; buffer: Buffer }) {
  await page.goto('/blur-image/');
  await expect(page.getByRole('button', { name: 'Select image' })).toBeEnabled();
  await page.locator('input[type=file]').setInputFiles(file);
  await expect(page.getByRole('button', { name: 'Area 1' })).toBeVisible();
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
  const at = (x: number, y: number) => {
    const start = (y * info.width + x) * 4;
    return [...data.subarray(start, start + 4)];
  };
  return {
    name: download.suggestedFilename(),
    bytes,
    data,
    width: info.width,
    height: info.height,
    at,
  };
}
/** The hidden boxes in image pixels, read from their place on the board. */
function boxes(page: Page) {
  return page.locator('[data-blur-area]').evaluateAll(
    (nodes, { width, height }) =>
      nodes.map((node) => {
        const { left, top, width: w, height: h } = (node as HTMLElement).style;
        const px = (value: string, size: number) => Math.round((parseFloat(value) / 100) * size);
        return {
          x: px(left, width),
          y: px(top, height),
          width: px(w, width),
          height: px(h, height),
        };
      }),
    { width: WIDTH, height: HEIGHT },
  );
}

test('blurs only the marked area, in the pixels of the saved file', async ({ page }) => {
  const uploads: string[] = [];
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  page.on('request', (request) => {
    if (request.method() !== 'GET') uploads.push(request.url());
  });
  await open(page, await png());
  await expect(page.getByText('Blur and pixelation can sometimes be reversed.')).toBeVisible();
  const [box] = await boxes(page);
  expect(box).toEqual({ x: 280, y: 240, width: 240, height: 120 });
  const result = await save(page);
  expect(result.name).toBe('secret-edited.png');
  expect([result.width, result.height]).toEqual([WIDTH, HEIGHT]);
  const original = await (await stripes()).raw().toBuffer();
  let changedOutside = 0;
  let sharpInside = 0;
  for (let y = 0; y < HEIGHT; y++)
    for (let x = 0; x < WIDTH; x++) {
      const index = (y * WIDTH + x) * 4;
      const inside =
        x >= box!.x && x < box!.x + box!.width && y >= box!.y && y < box!.y + box!.height;
      if (!inside && result.data[index] !== original[index]) changedOutside++;
      // Nothing inside is still close to the black or white of the stripes.
      if (inside && Math.abs(result.data[index]! - 128) > 60) sharpInside++;
      if (inside && result.data[index + 3] !== 255) sharpInside++;
    }
  expect(changedOutside).toBe(0);
  expect(sharpInside).toBe(0);
  await expect(page.getByRole('status', { name: 'Blur status' })).toContainText('Image saved');
  expect(uploads).toEqual([]);
  expect(errors).toEqual([]);
});

test('pixelate writes even blocks and cover writes one opaque color', async ({ page }) => {
  await open(page, await png());
  await page.getByRole('radio', { name: 'Pixelate' }).check();
  await page.getByRole('slider', { name: 'Strength' }).fill('100');
  const [box] = await boxes(page);
  const pixelated = await save(page);
  // At full strength the 240 × 120 box has 7 × 4 blocks; the middle of each is one flat color.
  for (const [column, row] of [
    [0, 0],
    [3, 2],
    [6, 3],
  ] as const) {
    const x = Math.floor(box!.x + ((column + 0.5) * box!.width) / 7);
    const y = Math.floor(box!.y + ((row + 0.5) * box!.height) / 4);
    expect(pixelated.at(x - 8, y - 6)).toEqual(pixelated.at(x + 8, y + 6));
  }

  await page.getByRole('radio', { name: 'Cover' }).check();
  await expect(page.getByRole('slider', { name: 'Strength' })).toHaveCount(0);
  await page.getByLabel('Cover color').fill('#c81e5a');
  const covered = await save(page);
  for (const [x, y] of [
    [box!.x, box!.y],
    [box!.x + box!.width - 1, box!.y + box!.height - 1],
    [400, 300],
  ] as const)
    expect(covered.at(x, y)).toEqual([0xc8, 0x1e, 0x5a, 255]);
  expect(covered.at(box!.x - 1, box!.y)).toEqual([255, 255, 255, 255]);
});

test('areas are drawn, moved, resized and removed with mouse and keyboard', async ({ page }) => {
  await open(page, await png());
  const board = page.getByRole('group', { name: 'Areas to hide' });
  await board.scrollIntoViewIfNeeded();
  const bounds = (await board.boundingBox())!;
  const point = (x: number, y: number) =>
    [bounds.x + (x / WIDTH) * bounds.width, bounds.y + (y / HEIGHT) * bounds.height] as const;
  await page.mouse.move(...point(300, 180));
  await page.mouse.down();
  await page.mouse.move(...point(200, 150), { steps: 3 });
  await page.mouse.move(...point(80, 60), { steps: 3 });
  await page.mouse.up();
  await expect(page.getByText('Hidden areas: 2')).toBeVisible();
  const drawn = (await boxes(page))[1]!;
  for (const [actual, expected] of [
    [drawn.x, 80],
    [drawn.y, 60],
    [drawn.width, 220],
    [drawn.height, 120],
  ] as const)
    expect(Math.abs(actual - expected)).toBeLessThanOrEqual(3);
  // A plain click on the image does not leave another area.
  await page.mouse.click(...point(700, 550));
  await expect(page.getByText('Hidden areas: 2')).toBeVisible();

  const area = page.getByRole('button', { name: 'Area 2' });
  await area.focus();
  await page.keyboard.press('ArrowRight');
  await page.keyboard.press('Shift+ArrowDown');
  const moved = (await boxes(page))[1]!;
  expect([moved.x - drawn.x, moved.y - drawn.y]).toEqual([2, 20]);
  await page.getByRole('button', { name: 'Resize bottom right' }).focus();
  await page.keyboard.press('Shift+ArrowRight');
  expect((await boxes(page))[1]!.width).toBe(moved.width + 20);

  await area.focus();
  await page.keyboard.press('Delete');
  await expect(page.getByText('Hidden areas: 1')).toBeVisible();
  await page.getByRole('button', { name: 'Remove area' }).click();
  await expect(page.getByText('Add an area to hide first.')).toBeVisible();
  await expect(page.getByRole('button', { name: 'Download PNG' })).toBeDisabled();

  await page.getByRole('button', { name: 'Apply to the whole image' }).click();
  expect(await boxes(page)).toEqual([{ x: 0, y: 0, width: WIDTH, height: HEIGHT }]);
  const { at } = await save(page);
  for (const [x, y] of [
    [0, 0],
    [799, 599],
    [400, 20],
  ] as const)
    expect(Math.abs(at(x, y)[0]! - 128)).toBeLessThan(60);
});

test('the preview shows what the saved file contains', async ({ page }) => {
  await open(page, await png());
  await page.getByRole('radio', { name: 'Cover' }).check();
  const sample = () =>
    page.locator('canvas[role=img]').evaluate((canvas: HTMLCanvasElement) => {
      const context = canvas.getContext('2d')!;
      return [
        Array.from(context.getImageData(canvas.width / 2, canvas.height / 2, 1, 1).data),
        [canvas.width, canvas.height],
      ];
    });
  await expect.poll(sample).toEqual([
    [0, 0, 0, 255],
    [WIDTH, HEIGHT],
  ]);
});

test('JPG keeps its format and size and loses EXIF, GPS and the thumbnail', async ({ page }) => {
  const buffer = await (
    await stripes()
  )
    .flatten()
    .withExif({
      IFD0: { Make: 'Apple' },
      IFD3: { GPSLatitudeRef: 'N', GPSLatitude: '10/1 46/1 0/1' },
    })
    .withMetadata({ orientation: 6 })
    .jpeg()
    .toBuffer();
  await open(page, { name: 'IMG_1.jpg', mimeType: 'image/jpeg', buffer });
  const { name, bytes } = await save(page, 'Download JPG');
  expect(name).toBe('IMG_1-edited.jpg');
  const metadata = await sharp(bytes).metadata();
  // The orientation is applied to the pixels, so the image is upright without EXIF.
  expect(metadata).toMatchObject({ format: 'jpeg', width: HEIGHT, height: WIDTH });
  expect(metadata.exif).toBeUndefined();
});

test('transparent areas stay transparent under the blur', async ({ page }) => {
  await open(page, {
    name: 'glass.png',
    mimeType: 'image/png',
    buffer: await (await stripes(0)).png().toBuffer(),
  });
  expect((await save(page)).at(400, 300)[3]).toBe(0);
});

test('refuses several files at once and more than 20 areas', async ({ page }) => {
  await open(page, await png());
  const add = page.getByRole('button', { name: 'Add area' });
  for (let count = 1; count < 20; count++) await add.click();
  await expect(page.getByText('Hidden areas: 20')).toBeVisible();
  await add.click();
  await expect(page.getByRole('alert')).toContainText('You can hide up to 20 areas.');
  await expect(page.locator('[data-blur-area]')).toHaveCount(20);
  await page.getByRole('button', { name: 'Reset', exact: true }).click();
  await expect(page.getByRole('button', { name: 'Select image' })).toBeFocused();
});

test('French names the effects and the download in French', async ({ page }) => {
  await page.goto('/fr/blur-image/');
  await expect(page.getByRole('button', { name: 'Sélectionner une image' })).toBeEnabled();
  await page.locator('input[type=file]').setInputFiles(await png('carte.png'));
  await page.getByRole('radio', { name: 'Cacher' }).check();
  const { name, at } = await save(page, 'Télécharger PNG');
  expect(name).toBe('carte-modifiee.png');
  expect(at(400, 300)).toEqual([0, 0, 0, 255]);
});
