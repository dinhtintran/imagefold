import { expect, test } from '@playwright/test';
import { Buffer } from 'node:buffer';
import { fixture, downloadImage, inspectDownload, pngChunk } from './image-fixtures';

test.beforeEach(async ({ page }) => {
  await page.goto('/resize-image/');
  await expect(page.getByRole('button', { name: 'Select image', exact: true })).toBeEnabled();
});

for (const type of ['image/jpeg', 'image/png', 'image/webp']) {
  test(`resizes ${type} with correct dimensions, format, alpha and file name`, async ({ page }) => {
    let file = await fixture(page, type, 640, 480, type !== 'image/jpeg');
    let supported = true;
    if (type === 'image/webp' && file.mimeType !== type) {
      supported = false;
      file = {
        name: 'small.webp',
        mimeType: type,
        buffer: Buffer.from(
          'UklGRiIAAABXRUJQVlA4IBYAAAAwAQCdASoBAAEAAUAmJaQAA3AA/v89WAAAAA==',
          'base64',
        ),
      };
    }
    const requests: string[] = [];
    page.on('request', (request) => requests.push(`${request.method()} ${request.url()}`));
    await page.locator('input[type=file]').setInputFiles(file);
    await expect(page.getByRole('checkbox', { name: 'Lock aspect ratio' })).toBeChecked();
    await expect(page.getByRole('button', { name: 'Resize image', exact: true })).toBeDisabled();
    await page.getByRole('textbox', { name: 'Width', exact: true }).fill('320');
    await page.getByRole('button', { name: 'Resize image', exact: true }).click();
    if (!supported) {
      await expect(page.getByRole('alert')).toContainText('cannot encode WebP');
      await expect(page.getByRole('link', { name: 'Download resized image' })).toHaveCount(0);
      return;
    }
    await expect(page.getByRole('status', { name: 'Resize status' })).toContainText('320 × 240');
    await expect(page.getByRole('img', { name: 'Resized image preview' })).toBeVisible();
    const result = await downloadImage(page, 'Download resized image');
    const extension = type === 'image/jpeg' ? 'jpg' : type === 'image/png' ? 'png' : 'webp';
    expect(result.name).toBe(file.name.replace(/\.[^.]*$/, '') + '-320x240.' + extension);
    expect(await inspectDownload(page, result.bytes, type)).toEqual({
      width: 320,
      height: 240,
      alpha: type === 'image/jpeg' ? 255 : 0,
    });
    if (type === 'image/jpeg') {
      expect(result.bytes.subarray(0, 2)).toEqual(Buffer.from([255, 216]));
      expect(result.bytes.includes(Buffer.from('Exif\0\0'))).toBe(false);
    }
    if (type === 'image/png')
      expect(result.bytes.subarray(0, 8)).toEqual(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]));
    if (type === 'image/webp') {
      expect(result.bytes.subarray(0, 4).toString()).toBe('RIFF');
      expect(result.bytes.subarray(8, 12).toString()).toBe('WEBP');
    }
    expect(
      requests.filter(
        (request) =>
          !request.startsWith('GET http://127.0.0.1:4333/') && !request.startsWith('GET blob:'),
      ),
    ).toEqual([]);
  });
}

test('locked ratio uses original dimensions without cumulative rounding and relocks from the last edited side', async ({
  page,
}) => {
  await page.locator('input[type=file]').setInputFiles(await fixture(page, 'image/jpeg', 641, 479));
  const width = page.getByRole('textbox', { name: 'Width', exact: true }),
    height = page.getByRole('textbox', { name: 'Height', exact: true });
  await width.fill('333');
  await expect(height).toHaveValue('249');
  await height.fill('250');
  await expect(width).toHaveValue('335');
  await width.fill('641');
  await expect(height).toHaveValue('479');
  const lock = page.getByRole('checkbox', { name: 'Lock aspect ratio' });
  await lock.uncheck();
  await width.fill('300');
  await height.fill('100');
  await expect(width).toHaveValue('300');
  await expect(
    page.getByText('Changing the ratio can stretch the image.', { exact: false }),
  ).toBeVisible();
  await lock.check();
  await expect(width).toHaveValue('134');
  await expect(height).toHaveValue('100');
  await page.getByRole('button', { name: 'Resize image', exact: true }).click();
  expect(
    await inspectDownload(
      page,
      (await downloadImage(page, 'Download resized image')).bytes,
      'image/jpeg',
    ),
  ).toMatchObject({ width: 134, height: 100 });
});

test('unlocked dimensions produce exact portrait output and enlarging is disclosed', async ({
  page,
}) => {
  await page.locator('input[type=file]').setInputFiles(await fixture(page, 'image/png', 160, 80));
  await page.getByRole('checkbox', { name: 'Lock aspect ratio' }).uncheck();
  await page.getByRole('textbox', { name: 'Width', exact: true }).fill('97');
  await page.getByRole('textbox', { name: 'Height', exact: true }).fill('301');
  await expect(page.getByText('You’re enlarging this image.', { exact: false })).toBeVisible();
  await page.getByRole('button', { name: 'Resize image', exact: true }).click();
  expect(
    await inspectDownload(
      page,
      (await downloadImage(page, 'Download resized image')).bytes,
      'image/png',
    ),
  ).toEqual({ width: 97, height: 301, alpha: 0 });
});

test('invalid numeric fields and pixel limits block output, valid edits recover without stale downloads', async ({
  page,
}) => {
  await page.locator('input[type=file]').setInputFiles(await fixture(page));
  const width = page.getByRole('textbox', { name: 'Width', exact: true }),
    height = page.getByRole('textbox', { name: 'Height', exact: true });
  await width.fill('320');
  await page.getByRole('button', { name: 'Resize image', exact: true }).click();
  await expect(page.getByRole('link', { name: 'Download resized image' })).toBeVisible();
  await page.getByRole('checkbox', { name: 'Lock aspect ratio' }).uncheck();
  for (const invalid of ['', '0', '-1', '1.5', '1e3', 'NaN', '99999999999999999999', '16384']) {
    await width.fill(invalid);
    await expect(width).toHaveAttribute('aria-invalid', 'true');
    await expect(page.getByRole('button', { name: 'Resize image', exact: true })).toBeDisabled();
    await expect(page.getByRole('link', { name: 'Download resized image' })).toHaveCount(0);
  }
  await width.fill('8000');
  await height.fill('8001');
  await expect(
    page.getByText('The resized image must be 64 megapixels or less.', { exact: false }),
  ).toBeVisible();
  await expect(page.getByRole('button', { name: 'Resize image', exact: true })).toBeDisabled();
  await width.fill('100');
  await height.fill('70');
  await expect(width).toHaveAttribute('aria-invalid', 'false');
  await height.press('Enter');
  expect(
    await inspectDownload(
      page,
      (await downloadImage(page, 'Download resized image')).bytes,
      'image/jpeg',
    ),
  ).toMatchObject({ width: 100, height: 70 });
});

test('rejects fake, empty, corrupt, animated and oversized inputs then accepts a valid file drop', async ({
  page,
}) => {
  const png = await fixture(page, 'image/png');
  const animated = {
    ...png,
    buffer: Buffer.concat([
      png.buffer.subarray(0, 33),
      pngChunk('acTL', Buffer.from([0, 0, 0, 2, 0, 0, 0, 0])),
      png.buffer.subarray(33),
    ]),
  };
  const tooManyPixels = { ...png, buffer: Buffer.from(png.buffer) };
  tooManyPixels.buffer.writeUInt32BE(8000, 16);
  tooManyPixels.buffer.writeUInt32BE(8001, 20);
  for (const file of [
    { name: 'fake.jpg', mimeType: 'image/jpeg', buffer: Buffer.from('text') },
    { name: 'empty.png', mimeType: 'image/png', buffer: Buffer.alloc(0) },
    {
      name: 'broken.jpg',
      mimeType: 'image/jpeg',
      buffer: Buffer.from([255, 216, 255, 192, 0, 8, 8, 0, 80, 0, 120, 3]),
    },
    { name: 'large.jpg', mimeType: 'image/jpeg', buffer: Buffer.alloc(25 * 1024 * 1024 + 1) },
    animated,
    tooManyPixels,
  ]) {
    await page.locator('input[type=file]').setInputFiles(file);
    await expect(page.getByRole('alert')).toBeVisible();
    await expect(page.getByRole('link', { name: 'Download resized image' })).toHaveCount(0);
  }
  const transfer = await page.evaluateHandle((bytes) => {
    const data = new DataTransfer();
    data.items.add(new File([new Uint8Array(bytes)], 'dropped.png', { type: 'image/png' }));
    return data;
  }, Array.from(png.buffer));
  await page
    .getByRole('button', { name: 'Select image', exact: true })
    .dispatchEvent('drop', { dataTransfer: transfer });
  await page.getByRole('textbox', { name: 'Width', exact: true }).fill('200');
  await page.getByRole('button', { name: 'Resize image', exact: true }).click();
  await expect(page.getByRole('link', { name: 'Download resized image' })).toBeVisible();
  await page.evaluate(
    (data) => data.items.add(new File(['x'], 'extra.jpg', { type: 'image/jpeg' })),
    transfer,
  );
  await page
    .getByRole('button', { name: 'Reset', exact: true })
    .dispatchEvent('drop', { dataTransfer: transfer });
  await expect(page.getByRole('alert')).toContainText('Choose one image at a time');
});

test('encoder mismatch gives an error instead of a mislabeled download and retry works', async ({
  page,
}) => {
  await page.locator('input[type=file]').setInputFiles(await fixture(page));
  await page.getByRole('textbox', { name: 'Width', exact: true }).fill('200');
  const encoder = await page.evaluateHandle(() => {
    const original = HTMLCanvasElement.prototype.toBlob;
    HTMLCanvasElement.prototype.toBlob = function (callback) {
      original.call(this, callback, 'image/png');
    };
    return {
      restore: () => {
        HTMLCanvasElement.prototype.toBlob = original;
      },
    };
  });
  await page.getByRole('button', { name: 'Resize image', exact: true }).click();
  await expect(page.getByRole('alert')).toContainText('cannot encode JPG');
  await expect(page.getByRole('link', { name: 'Download resized image' })).toHaveCount(0);
  await encoder.evaluate((data) => data.restore());
  await page.getByRole('button', { name: 'Resize image', exact: true }).click();
  await expect(page.getByRole('link', { name: 'Download resized image' })).toBeVisible();
});

test('reset during encoding discards old results, releases resources and selecting the same file works', async ({
  page,
}) => {
  const tracking = await page.evaluateHandle(() => {
    const data = { active: new Set<string>(), closed: 0 };
    const create = URL.createObjectURL.bind(URL),
      revoke = URL.revokeObjectURL.bind(URL),
      close = ImageBitmap.prototype.close;
    URL.createObjectURL = (blob) => {
      const url = create(blob);
      data.active.add(url);
      return url;
    };
    URL.revokeObjectURL = (url) => {
      data.active.delete(url);
      revoke(url);
    };
    ImageBitmap.prototype.close = function () {
      data.closed++;
      close.call(this);
    };
    const encode = HTMLCanvasElement.prototype.toBlob;
    HTMLCanvasElement.prototype.toBlob = function (callback, type, quality) {
      encode.call(this, (blob) => setTimeout(() => callback(blob), 400), type, quality);
    };
    return data;
  });
  const file = await fixture(page);
  await page.locator('input[type=file]').setInputFiles(file);
  await page.getByRole('textbox', { name: 'Width', exact: true }).fill('200');
  await page.getByRole('button', { name: 'Resize image', exact: true }).click();
  await page.getByRole('button', { name: 'Reset', exact: true }).click();
  await expect(page.getByRole('button', { name: 'Select image', exact: true })).toBeFocused();
  await page.locator('input[type=file]').setInputFiles(file);
  await expect(page.getByRole('textbox', { name: 'Width', exact: true })).toHaveValue('640');
  await expect(page.getByRole('link', { name: 'Download resized image' })).toHaveCount(0);
  await page.getByRole('textbox', { name: 'Height', exact: true }).fill('120');
  await page.getByRole('button', { name: 'Resize image', exact: true }).click();
  await expect(page.getByRole('link', { name: 'Download resized image' })).toBeVisible();
  expect(await tracking.evaluate((data) => data.active.size)).toBe(2);
  await page.getByRole('button', { name: 'Reset', exact: true }).click();
  expect(
    await tracking.evaluate((data) => ({ urls: data.active.size, closed: data.closed })),
  ).toEqual({ urls: 0, closed: 2 });
});

test('EXIF oriented input uses displayed dimensions and preserves direction after resizing', async ({
  page,
}) => {
  const file = await fixture(page, 'image/jpeg', 120, 80);
  const exif = Buffer.from([
    255, 225, 0, 34, 69, 120, 105, 102, 0, 0, 73, 73, 42, 0, 8, 0, 0, 0, 1, 0, 18, 1, 3, 0, 1, 0, 0,
    0, 6, 0, 0, 0, 0, 0, 0, 0,
  ]);
  file.buffer = Buffer.concat([file.buffer.subarray(0, 2), exif, file.buffer.subarray(2)]);
  await page.locator('input[type=file]').setInputFiles(file);
  await expect(page.getByRole('textbox', { name: 'Width', exact: true })).toHaveValue('80');
  await expect(page.getByRole('textbox', { name: 'Height', exact: true })).toHaveValue('120');
  await page.getByRole('textbox', { name: 'Height', exact: true }).fill('60');
  await page.getByRole('button', { name: 'Resize image', exact: true }).click();
  const result = await downloadImage(page, 'Download resized image');
  expect(await inspectDownload(page, result.bytes, 'image/jpeg')).toMatchObject({
    width: 40,
    height: 60,
  });
  expect(result.bytes.includes(Buffer.from('Exif\0\0'))).toBe(false);
});

test('20 MP source resizes to real output pixels rather than its thumbnail', async ({ page }) => {
  const bytes = await page.evaluate(async () => {
    const canvas = document.createElement('canvas');
    canvas.width = 5000;
    canvas.height = 4000;
    const context = canvas.getContext('2d')!;
    context.fillStyle = '#346fad';
    context.fillRect(0, 0, 5000, 4000);
    const blob = await new Promise<Blob>((resolve) =>
      canvas.toBlob((blob) => resolve(blob!), 'image/png'),
    );
    canvas.width = canvas.height = 0;
    return Array.from(new Uint8Array(await blob.arrayBuffer()));
  });
  await page
    .locator('input[type=file]')
    .setInputFiles({ name: 'large.png', mimeType: 'image/png', buffer: Buffer.from(bytes) });
  await expect(page.getByRole('img', { name: 'Original image preview' })).toBeVisible();
  expect(
    await page
      .getByRole('img', { name: 'Original image preview' })
      .evaluate((element) => (element as HTMLImageElement).naturalWidth),
  ).toBeLessThanOrEqual(1200);
  await page.getByRole('textbox', { name: 'Width', exact: true }).fill('2500');
  await page.getByRole('button', { name: 'Resize image', exact: true }).click();
  expect(
    await inspectDownload(
      page,
      (await downloadImage(page, 'Download resized image')).bytes,
      'image/png',
    ),
  ).toMatchObject({ width: 2500, height: 2000 });
});

test('strong downscaling blends fine stripes rather than aliasing to black or white', async ({
  page,
}) => {
  const bytes = await page.evaluate(async () => {
    const canvas = document.createElement('canvas');
    canvas.width = 2000;
    canvas.height = 2;
    const context = canvas.getContext('2d')!;
    for (let x = 0; x < 2000; x++) {
      context.fillStyle = x % 2 ? '#ffffff' : '#000000';
      context.fillRect(x, 0, 1, 2);
    }
    const blob = await new Promise<Blob>((resolve) =>
      canvas.toBlob((blob) => resolve(blob!), 'image/png'),
    );
    return Array.from(new Uint8Array(await blob.arrayBuffer()));
  });
  await page
    .locator('input[type=file]')
    .setInputFiles({ name: 'stripes.png', mimeType: 'image/png', buffer: Buffer.from(bytes) });
  await page.getByRole('checkbox', { name: 'Lock aspect ratio' }).uncheck();
  await page.getByRole('textbox', { name: 'Width', exact: true }).fill('10');
  await page.getByRole('textbox', { name: 'Height', exact: true }).fill('1');
  await page.getByRole('button', { name: 'Resize image', exact: true }).click();
  const result = await downloadImage(page, 'Download resized image');
  const pixel = await page.evaluate(async (bytes) => {
    const bitmap = await createImageBitmap(
      new Blob([new Uint8Array(bytes)], { type: 'image/png' }),
    );
    const canvas = document.createElement('canvas');
    canvas.width = 10;
    canvas.height = 1;
    const context = canvas.getContext('2d')!;
    context.drawImage(bitmap, 0, 0);
    const value = context.getImageData(5, 0, 1, 1).data[0]!;
    bitmap.close();
    return value;
  }, Array.from(result.bytes));
  expect(pixel).toBeGreaterThan(60);
  expect(pixel).toBeLessThan(195);
});

test('home status, sitemap and responsive layout reflect an available Resizer', async ({
  page,
  request,
}, testInfo) => {
  await page.goto('/');
  await expect(page.getByRole('link', { name: /Resize image.*Available/ }).first()).toBeVisible();
  await expect(page.getByRole('link', { name: /Crop image.*Coming soon/ }).first()).toBeVisible();
  await page.goto('/resize-image/');
  await expect(page.locator('meta[name=robots][content=noindex]')).toHaveCount(0);
  expect(await (await request.get('/sitemap-0.xml')).text()).toContain('/resize-image/');
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await page.locator('input[type=file]').setInputFiles(await fixture(page));
  await page.getByRole('textbox', { name: 'Width', exact: true }).fill('320');
  await page.getByRole('button', { name: 'Resize image', exact: true }).click();
  await expect(page.getByRole('link', { name: 'Download resized image' })).toBeVisible();
  for (const width of [320, 390, 640, 1280]) {
    await page.setViewportSize({ width, height: 900 });
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth),
    ).toBe(true);
  }
  await page.screenshot({ path: testInfo.outputPath('desktop-resizer.png'), fullPage: true });
  await page.setViewportSize({ width: 390, height: 844 });
  await page.screenshot({ path: testInfo.outputPath('mobile-resizer.png'), fullPage: true });
  expect(errors).toEqual([]);
});
