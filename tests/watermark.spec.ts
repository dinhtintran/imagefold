import { test, expect, type Page } from '@playwright/test';
import { Buffer } from 'node:buffer';
import { downloadImage, fixture, inspectDownload } from './image-fixtures';

async function open(page: Page, format = 'image/png', width = 600, height = 400) {
  await page.goto('/watermark-image/');
  await expect(page.getByRole('button', { name: 'Select image', exact: true })).toBeEnabled();
  await page
    .getByLabel('Choose an image', { exact: true })
    .setInputFiles(await fixture(page, format, width, height, false));
  await expect(page.getByLabel('Watermark text', { exact: true })).toBeVisible();
}
async function saved(page: Page) {
  await page.getByRole('button', { name: 'Apply watermark', exact: true }).click();
  return downloadImage(page, 'Download watermarked image');
}
async function flat(page: Page, width: number, height: number, color: string, logo = false) {
  const bytes = await page.evaluate(
    async ({ width, height, color, logo }) => {
      const canvas = document.createElement('canvas');
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext('2d')!;
      ctx.fillStyle = color;
      ctx.fillRect(0, 0, width, height);
      if (logo) ctx.clearRect(0, 0, width / 2, height);
      const blob = await new Promise<Blob>((resolve) =>
        canvas.toBlob((blob) => resolve(blob!), 'image/png'),
      );
      return Array.from(new Uint8Array(await blob.arrayBuffer()));
    },
    { width, height, color, logo },
  );
  return { name: 'logo.png', mimeType: 'image/png', buffer: Buffer.from(bytes) };
}

test('text is baked into the actual PNG, matches preview and preserves outside pixels', async ({
  page,
}, testInfo) => {
  await open(page);
  await expect(page.locator('canvas')).toHaveAttribute('width', '600');
  const before = await page
    .locator('canvas')
    .evaluate((canvas) =>
      Array.from((canvas as HTMLCanvasElement).getContext('2d')!.getImageData(0, 0, 600, 400).data),
    );
  await page.getByLabel('Watermark text', { exact: true }).fill('Đặng Thị Hồng — Imagefold');
  await page.getByLabel('Text color').fill('#ff0000');
  await expect(page.getByRole('button', { name: 'Move watermark', exact: true })).toBeVisible();
  const file = await saved(page);
  expect(file.name).toBe('transparent-watermarked.png');
  const result = await page.evaluate(
    async ({ bytes, before }) => {
      const bitmap = await createImageBitmap(
        new Blob([new Uint8Array(bytes)], { type: 'image/png' }),
      );
      const canvas = document.createElement('canvas');
      canvas.width = bitmap.width;
      canvas.height = bitmap.height;
      const ctx = canvas.getContext('2d')!;
      ctx.drawImage(bitmap, 0, 0);
      bitmap.close();
      const output = ctx.getImageData(0, 0, 600, 400).data;
      const preview = document
        .querySelector('canvas')!
        .getContext('2d')!
        .getImageData(0, 0, 600, 400).data;
      let changed = 0,
        mismatch = 0,
        outsideChanged = 0;
      for (let i = 0; i < output.length; i++) {
        if (output[i] !== before[i]) {
          changed++;
          if (i < 600 * 250 * 4) outsideChanged++;
        }
        if (output[i] !== preview[i]) mismatch++;
      }
      return { changed, mismatch, outsideChanged };
    },
    { bytes: Array.from(file.bytes), before },
  );
  expect(result.changed).toBeGreaterThan(100);
  expect(result.mismatch).toBe(0);
  expect(result.outsideChanged).toBe(0);
  await page.screenshot({ path: testInfo.outputPath('watermark-desktop.png'), fullPage: true });
});

test('transparent logo and opacity composite only the intended pixels', async ({ page }) => {
  await open(page);
  await page
    .getByLabel('Choose a different image')
    .setInputFiles(await flat(page, 200, 100, '#000000'));
  await page.getByRole('button', { name: 'Logo', exact: true }).click();
  await expect(page.getByRole('button', { name: 'Apply watermark', exact: true })).toBeDisabled();
  await page
    .getByLabel('Choose watermark logo')
    .setInputFiles(await flat(page, 40, 20, '#ffffff', true));
  await page.getByLabel('Size', { exact: true }).fill('20');
  await page.getByLabel('Opacity', { exact: true }).fill('50');
  await page.getByRole('button', { name: 'Top left', exact: true }).click();
  const { bytes } = await saved(page);
  const pixels = await page.evaluate(async (bytes) => {
    const bitmap = await createImageBitmap(new Blob([new Uint8Array(bytes)]));
    const canvas = document.createElement('canvas');
    canvas.width = 200;
    canvas.height = 100;
    const ctx = canvas.getContext('2d')!;
    ctx.drawImage(bitmap, 0, 0);
    bitmap.close();
    return [
      ctx.getImageData(10, 10, 1, 1).data[0],
      ctx.getImageData(30, 10, 1, 1).data[0],
      ctx.getImageData(50, 10, 1, 1).data[0],
    ];
  }, Array.from(bytes));
  expect(pixels[0]).toBe(0);
  expect(pixels[1]).toBeGreaterThanOrEqual(127);
  expect(pixels[1]).toBeLessThanOrEqual(128);
  expect(pixels[2]).toBe(0);
});

test('mobile drag and keyboard reposition watermark, controls invalidate old downloads', async ({
  page,
}, testInfo) => {
  await page.setViewportSize({ width: 320, height: 860 });
  await open(page);
  await page.getByLabel('Watermark text', { exact: true }).fill('Brand');
  await page.getByRole('button', { name: 'Center', exact: true }).click();
  const handle = page.getByRole('button', { name: 'Move watermark', exact: true });
  await expect(handle).toBeVisible();
  const start = (await handle.boundingBox())!;
  await handle.focus();
  await page.keyboard.press('Shift+ArrowLeft');
  await expect.poll(async () => (await handle.boundingBox())!.x).toBeLessThan(start.x);
  const point = (await handle.boundingBox())!;
  await page.mouse.move(point.x + point.width / 2, point.y + point.height / 2);
  await page.mouse.down();
  await page.mouse.move(point.x + point.width / 2 + 25, point.y + point.height / 2 - 15, {
    steps: 5,
  });
  await page.mouse.up();
  await expect.poll(async () => (await handle.boundingBox())!.y).toBeLessThan(point.y);
  await saved(page);
  await page.getByLabel('Watermark text', { exact: true }).fill('Edited');
  await expect(
    page.getByRole('link', { name: 'Download watermarked image', exact: true }),
  ).toHaveCount(0);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  await page.screenshot({ path: testInfo.outputPath('watermark-mobile.png'), fullPage: true });
});

for (const format of ['image/jpeg', 'image/webp']) {
  test(`preserves ${format} format and dimensions or reports unsupported encoder honestly`, async ({
    page,
  }) => {
    await open(page, format);
    const canEncode = await page.evaluate(
      (format) => document.createElement('canvas').toDataURL(format).startsWith(`data:${format}`),
      format,
    );
    if (format === 'image/webp' && !canEncode) {
      await page.getByLabel('Choose a different image').setInputFiles({
        name: 'small.webp',
        mimeType: format,
        buffer: Buffer.from(
          'UklGRiIAAABXRUJQVlA4IBYAAAAwAQCdASoBAAEAAUAmJaQAA3AA/v89WAAAAA==',
          'base64',
        ),
      });
      await page.getByRole('button', { name: 'Logo', exact: true }).click();
      await page
        .getByLabel('Choose watermark logo')
        .setInputFiles(await flat(page, 20, 20, '#ffffff'));
    } else await page.getByLabel('Watermark text', { exact: true }).fill('My photo');
    await page.getByRole('button', { name: 'Apply watermark', exact: true }).click();
    await expect(
      page
        .getByRole('link', { name: 'Download watermarked image', exact: true })
        .or(page.getByRole('alert')),
    ).toBeVisible();
    if (await page.getByRole('alert').count()) {
      await expect(page.getByRole('alert')).toContainText('cannot encode WebP');
      return;
    }
    const { bytes } = await downloadImage(page, 'Download watermarked image');
    if (format === 'image/jpeg') expect(Array.from(bytes.subarray(0, 2))).toEqual([255, 216]);
    else expect(bytes.subarray(8, 12).toString()).toBe('WEBP');
    expect(await inspectDownload(page, bytes, format)).toMatchObject({ width: 600, height: 400 });
  });
}

test('invalid logo can recover, whitespace cannot apply, reset removes image and logo', async ({
  page,
}) => {
  await open(page);
  await page.getByLabel('Watermark text', { exact: true }).fill('   ');
  await expect(page.getByRole('button', { name: 'Apply watermark', exact: true })).toBeDisabled();
  await page.getByRole('button', { name: 'Logo', exact: true }).click();
  await page.getByLabel('Choose watermark logo').setInputFiles({
    name: 'unsafe.svg',
    mimeType: 'image/svg+xml',
    buffer: Buffer.from('<svg/>'),
  });
  await expect(page.getByRole('alert')).toBeVisible();
  await expect(page.getByRole('button', { name: 'Apply watermark', exact: true })).toBeDisabled();
  await page.getByLabel('Choose watermark logo').setInputFiles(await flat(page, 30, 20, '#000000'));
  await expect(page.getByRole('alert')).toHaveCount(0);
  await saved(page);
  await page.getByRole('button', { name: 'Reset', exact: true }).click();
  await expect(page.getByRole('button', { name: 'Select image', exact: true })).toBeEnabled();
  await expect(
    page.getByRole('link', { name: 'Download watermarked image', exact: true }),
  ).toHaveCount(0);
});

test('long text fits and all nine preset positions keep watermark within the image', async ({
  page,
}) => {
  await open(page);
  await page
    .getByLabel('Watermark text', { exact: true })
    .fill('Vietnamese Đặng Thị Hồng '.repeat(5));
  const canvas = page.locator('canvas'),
    handle = page.getByRole('button', { name: 'Move watermark', exact: true });
  for (const name of [
    'Top left',
    'Top center',
    'Top right',
    'Middle left',
    'Center',
    'Middle right',
    'Bottom left',
    'Bottom center',
    'Bottom right',
  ]) {
    await page.getByRole('button', { name, exact: true }).click();
    await expect(handle).toBeVisible();
    const parent = (await canvas.boundingBox())!,
      box = (await handle.boundingBox())!;
    expect(box.x).toBeGreaterThanOrEqual(parent.x - 2);
    expect(box.x + box.width).toBeLessThanOrEqual(parent.x + parent.width + 2);
  }
  await saved(page);
});

test('20 MP source uses a bounded preview and exports at original resolution', async ({ page }) => {
  test.setTimeout(60000);
  await page.goto('/watermark-image/');
  await expect(page.getByRole('button', { name: 'Select image', exact: true })).toBeEnabled();
  await page
    .getByLabel('Choose an image', { exact: true })
    .setInputFiles(await flat(page, 5000, 4000, '#123456'));
  await page.getByLabel('Watermark text', { exact: true }).fill('Full resolution');
  await expect(page.getByRole('button', { name: 'Move watermark', exact: true })).toBeVisible();
  expect(
    await page.locator('canvas').evaluate((canvas) => ({
      width: (canvas as HTMLCanvasElement).width,
      height: (canvas as HTMLCanvasElement).height,
    })),
  ).toEqual({ width: 1200, height: 960 });
  const { bytes } = await saved(page);
  expect(await inspectDownload(page, bytes, 'image/png')).toMatchObject({
    width: 5000,
    height: 4000,
  });
  const bounds = await page.evaluate(async (bytes) => {
    const bitmap = await createImageBitmap(
      new Blob([new Uint8Array(bytes)], { type: 'image/png' }),
    );
    const canvas = document.createElement('canvas');
    canvas.width = 1200;
    canvas.height = 960;
    const context = canvas.getContext('2d')!;
    context.drawImage(bitmap, 0, 0, 1200, 960);
    bitmap.close();
    function inkBounds(pixels: Uint8ClampedArray) {
      let left = 1200,
        top = 960,
        right = 0,
        bottom = 0;
      for (let y = 0; y < 960; y++)
        for (let x = 0; x < 1200; x++) {
          const index = (y * 1200 + x) * 4;
          if (pixels[index]! > 90 && pixels[index + 1]! > 100) {
            left = Math.min(left, x);
            right = Math.max(right, x);
            top = Math.min(top, y);
            bottom = Math.max(bottom, y);
          }
        }
      return [left, top, right, bottom];
    }
    return {
      output: inkBounds(context.getImageData(0, 0, 1200, 960).data),
      preview: inkBounds(
        document.querySelector('canvas')!.getContext('2d')!.getImageData(0, 0, 1200, 960).data,
      ),
    };
  }, Array.from(bytes));
  expect(bounds.output[0]).toBeLessThan(bounds.output[2]!);
  for (let index = 0; index < 4; index++)
    expect(Math.abs(bounds.output[index]! - bounds.preview[index]!)).toBeLessThanOrEqual(2);
});

test('reset during export discards stale results and releases object URLs', async ({ page }) => {
  await page.addInitScript(() => {
    const original = HTMLCanvasElement.prototype.toBlob;
    HTMLCanvasElement.prototype.toBlob = function (callback, type, quality) {
      original.call(this, (blob) => setTimeout(() => callback(blob), 800), type, quality);
    };
  });
  await open(page);
  await page.getByLabel('Watermark text', { exact: true }).fill('Discard');
  await page.getByRole('button', { name: 'Apply watermark', exact: true }).click();
  await page.getByRole('button', { name: 'Reset', exact: true }).click();
  await expect(page.getByRole('button', { name: 'Select image', exact: true })).toBeEnabled();
  await page.waitForTimeout(1100);
  await expect(
    page.getByRole('link', { name: 'Download watermarked image', exact: true }),
  ).toHaveCount(0);
  await page.getByLabel('Choose an image', { exact: true }).setInputFiles(await fixture(page));
  await page.getByLabel('Watermark text', { exact: true }).fill('New image');
  await saved(page);
});

test('font loading errors are explicit and do not create a fake download', async ({ page }) => {
  await open(page);
  await page.evaluate(() => {
    document.fonts.load = async () => {
      throw new Error('Font could not load. Check your connection and try again.');
    };
  });
  await page.getByLabel('Watermark text', { exact: true }).fill('Font error');
  await expect(page.getByRole('alert')).toContainText('font could not load');
  await page.getByRole('button', { name: 'Apply watermark', exact: true }).click();
  await expect(page.getByRole('alert')).toContainText('font could not load');
  await expect(
    page.getByRole('link', { name: 'Download watermarked image', exact: true }),
  ).toHaveCount(0);
});

test('replacement during logo decode discards old resources and all output URLs are revoked on reset', async ({
  page,
}) => {
  await page.addInitScript(() => {
    const live = new Set<string>();
    const create = URL.createObjectURL,
      revoke = URL.revokeObjectURL;
    URL.createObjectURL = function (blob) {
      const url = create.call(this, blob);
      live.add(url);
      return url;
    };
    URL.revokeObjectURL = function (url) {
      live.delete(url);
      revoke.call(this, url);
    };
    Object.defineProperty(window, 'liveWatermarkUrls', { get: () => live.size });
  });
  await open(page);
  await page.getByRole('button', { name: 'Logo', exact: true }).click();
  await page.evaluate(() => {
    const original = window.createImageBitmap;
    window.createImageBitmap = new Proxy(original, {
      async apply(target, thisArg, args) {
        await new Promise((resolve) => setTimeout(resolve, 400));
        return Reflect.apply(target, thisArg, args);
      },
    });
  });
  await page.getByLabel('Choose watermark logo').setInputFiles(await flat(page, 40, 20, '#ffffff'));
  await page
    .getByLabel('Choose a different image')
    .setInputFiles(await flat(page, 300, 200, '#111111'));
  await expect(page.getByLabel('Watermark text', { exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'Logo', exact: true }).click();
  await expect(page.getByRole('button', { name: 'Apply watermark', exact: true })).toBeDisabled();
  await page.getByLabel('Choose watermark logo').setInputFiles(await flat(page, 20, 30, '#ffffff'));
  await saved(page);
  await expect
    .poll(() => page.evaluate(() => Reflect.get(window, 'liveWatermarkUrls')))
    .toBeGreaterThan(0);
  await page.getByRole('button', { name: 'Reset', exact: true }).click();
  await expect.poll(() => page.evaluate(() => Reflect.get(window, 'liveWatermarkUrls'))).toBe(0);
});

test('the watermark page links to the watermark guide in its language', async ({ page }) => {
  for (const [path, guide] of [
    ['/watermark-image/', '/blog/add-watermark-to-photo/'],
    ['/pt-br/watermark-image/', '/pt-br/blog/add-watermark-to-photo/'],
  ]) {
    await page.goto(path);
    await expect(page.locator(`a[href="${guide}"]`)).toHaveCount(1);
  }
});
