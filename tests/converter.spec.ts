import { expect, test } from '@playwright/test';
import { Buffer } from 'node:buffer';
import { fixture, downloadImage, inspectDownload } from './image-fixtures';

const types = ['image/jpeg', 'image/png', 'image/webp'] as const;
const label = (type: string) =>
  type === 'image/jpeg' ? 'JPG' : type === 'image/png' ? 'PNG' : 'WebP';

test.beforeEach(async ({ page }) => {
  await page.goto('/convert-image/');
  await expect(page.getByRole('button', { name: 'Select image', exact: true })).toBeEnabled();
});

for (const source of types) {
  for (const target of types.filter((type) => type !== source)) {
    test(`converts ${label(source)} to ${label(target)} with real output bytes and original dimensions`, async ({
      page,
    }) => {
      const requests: string[] = [];
      page.on('request', (request) => requests.push(`${request.method()} ${request.url()}`));
      let file = await fixture(page, source, 640, 480, source !== 'image/jpeg');
      let width = 640,
        height = 480;
      if (source === 'image/webp' && file.mimeType !== source) {
        file = {
          name: 'photo.webp',
          mimeType: source,
          buffer: Buffer.from(
            'UklGRiIAAABXRUJQVlA4IBYAAAAwAQCdASoBAAEAAUAmJaQAA3AA/v89WAAAAA==',
            'base64',
          ),
        };
        width = height = 1;
      }
      await page.locator('input[type=file]').setInputFiles(file);
      await expect(page.getByRole('radio', { name: label(source), exact: true })).toBeDisabled();
      const choice = page.getByRole('radio', { name: label(target), exact: true });
      if (target === 'image/webp') {
        await expect.poll(() => page.getByText('Checking…', { exact: true }).count()).toBe(0);
        if (await choice.isDisabled()) {
          await expect(
            page.getByText('This browser cannot create WebP.', { exact: false }),
          ).toBeVisible();
          await expect(page.getByRole('link', { name: 'Download WebP', exact: true })).toHaveCount(
            0,
          );
          return;
        }
      }
      await choice.check();
      await page.getByRole('button', { name: `Convert to ${label(target)}`, exact: true }).click();
      await expect(page.getByRole('status', { name: 'Conversion status' })).toContainText(
        `${label(target)} image ready`,
      );
      await expect(page.getByRole('img', { name: 'Converted image preview' })).toBeVisible();
      const downloaded = await downloadImage(page, `Download ${label(target)}`);
      expect(downloaded.name).toBe(
        file.name.replace(/\.[^.]*$/, '') +
          '-converted.' +
          (target === 'image/jpeg' ? 'jpg' : target === 'image/png' ? 'png' : 'webp'),
      );
      if (target === 'image/jpeg')
        expect(downloaded.bytes.subarray(0, 2)).toEqual(Buffer.from([255, 216]));
      if (target === 'image/png')
        expect(downloaded.bytes.subarray(0, 8)).toEqual(
          Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
        );
      if (target === 'image/webp') {
        expect(downloaded.bytes.subarray(0, 4).toString()).toBe('RIFF');
        expect(downloaded.bytes.subarray(8, 12).toString()).toBe('WEBP');
      }
      expect(await inspectDownload(page, downloaded.bytes, target)).toMatchObject({
        width,
        height,
        alpha: target !== 'image/jpeg' && source !== 'image/jpeg' && width > 1 ? 0 : 255,
      });
      if (downloaded.bytes.length > file.buffer.length)
        await expect(
          page.getByText('This format made a larger file.', { exact: false }),
        ).toBeVisible();
      expect(
        requests.filter(
          (request) =>
            !request.startsWith('GET http://127.0.0.1:4333/') && !request.startsWith('GET blob:'),
        ),
      ).toEqual([]);
    });
  }
}

test('transparent PNG becomes JPG with white default and the chosen background, matching preview', async ({
  page,
}) => {
  await page.locator('input[type=file]').setInputFiles(await fixture(page, 'image/png'));
  const readCorner = async (bytes: Buffer) =>
    page.evaluate(async (data) => {
      const bitmap = await createImageBitmap(
        new Blob([new Uint8Array(data)], { type: 'image/jpeg' }),
      );
      const canvas = document.createElement('canvas');
      canvas.width = canvas.height = 1;
      const context = canvas.getContext('2d')!;
      context.drawImage(bitmap, 0, 0);
      const pixel = Array.from(context.getImageData(0, 0, 1, 1).data);
      bitmap.close();
      return pixel;
    }, Array.from(bytes));
  await page.getByRole('button', { name: 'Convert to JPG', exact: true }).click();
  let downloaded = await downloadImage(page, 'Download JPG');
  expect(await readCorner(downloaded.bytes)).toEqual([255, 255, 255, 255]);
  await page.getByLabel('JPG background', { exact: true }).fill('#112233');
  await expect(page.getByRole('link', { name: 'Download JPG' })).toHaveCount(0);
  await page.getByRole('button', { name: 'Convert to JPG', exact: true }).click();
  downloaded = await downloadImage(page, 'Download JPG');
  const pixel = await readCorner(downloaded.bytes);
  for (const [index, value] of [17, 34, 51, 255].entries())
    expect(Math.abs(pixel[index]! - value)).toBeLessThanOrEqual(3);
  expect(await page.getByRole('img', { name: 'Converted image preview' }).getAttribute('src')).toBe(
    await page.getByRole('link', { name: 'Download JPG' }).getAttribute('href'),
  );
});

test('changing format or quality removes stale downloads and preserves the source', async ({
  page,
}) => {
  await page.locator('input[type=file]').setInputFiles(await fixture(page, 'image/png'));
  await page.getByRole('button', { name: 'Convert to JPG', exact: true }).click();
  const first = await downloadImage(page, 'Download JPG');
  const quality = page.getByRole('slider', { name: 'Quality', exact: true });
  await quality.focus();
  await quality.press('Home');
  await expect(page.getByRole('link', { name: 'Download JPG' })).toHaveCount(0);
  await page.getByRole('button', { name: 'Convert to JPG', exact: true }).click();
  const second = await downloadImage(page, 'Download JPG');
  expect(second.bytes.length).toBeLessThan(first.bytes.length);
  await expect(page.getByRole('radio', { name: 'PNG', exact: true })).toBeDisabled();
});

test('rejects invalid, animated and oversized inputs then recovers; drop requires one file', async ({
  page,
}) => {
  for (const file of [
    { name: 'fake.jpg', mimeType: 'image/jpeg', buffer: Buffer.from('not an image') },
    { name: 'empty.png', mimeType: 'image/png', buffer: Buffer.alloc(0) },
    { name: 'huge.jpg', mimeType: 'image/jpeg', buffer: Buffer.alloc(25 * 1024 * 1024 + 1) },
    {
      name: 'animated.webp',
      mimeType: 'image/webp',
      buffer: Buffer.from([
        82, 73, 70, 70, 22, 0, 0, 0, 87, 69, 66, 80, 86, 80, 56, 88, 10, 0, 0, 0, 2, 0, 0, 0, 0, 0,
        0, 0, 0, 0,
      ]),
    },
  ]) {
    await page.locator('input[type=file]').setInputFiles(file);
    await expect(page.getByRole('alert')).toBeVisible();
    await expect(page.getByRole('link', { name: /Download/ })).toHaveCount(0);
  }
  const drop = await page.evaluateHandle(() => {
    const transfer = new DataTransfer();
    transfer.items.add(new File(['x'], 'one.jpg', { type: 'image/jpeg' }));
    transfer.items.add(new File(['x'], 'two.jpg', { type: 'image/jpeg' }));
    return transfer;
  });
  await page
    .getByRole('button', { name: 'Select image', exact: true })
    .dispatchEvent('drop', { dataTransfer: drop });
  await expect(page.getByRole('alert')).toContainText('Choose one image at a time');
  await page.locator('input[type=file]').setInputFiles(await fixture(page));
  await page.getByRole('button', { name: 'Convert to PNG', exact: true }).click();
  await expect(page.getByRole('link', { name: 'Download PNG' })).toBeVisible();
  await expect(page.getByRole('alert')).toHaveCount(0);
});

test('output encoding failure is honest and retry works without false downloads', async ({
  page,
}) => {
  await page.locator('input[type=file]').setInputFiles(await fixture(page));
  await expect(page.getByRole('button', { name: 'Convert to PNG', exact: true })).toBeEnabled();
  const encode = await page.evaluateHandle(() => {
    const original = HTMLCanvasElement.prototype.toBlob;
    HTMLCanvasElement.prototype.toBlob = function (callback) {
      original.call(this, callback, 'image/jpeg');
    };
    return {
      restore: () => {
        HTMLCanvasElement.prototype.toBlob = original;
      },
    };
  });
  await page.getByRole('button', { name: 'Convert to PNG', exact: true }).click();
  await expect(page.getByRole('alert')).toContainText('cannot encode PNG');
  await expect(page.getByRole('link', { name: 'Download PNG' })).toHaveCount(0);
  await encode.evaluate((data) => data.restore());
  await page.getByRole('button', { name: 'Convert to PNG', exact: true }).click();
  await expect(page.getByRole('link', { name: 'Download PNG' })).toBeVisible();
});

test('reset during conversion discards stale results and releases URLs and bitmap', async ({
  page,
}) => {
  const tracking = await page.evaluateHandle(() => {
    const data = { urls: new Set<string>(), closed: 0 };
    const create = URL.createObjectURL.bind(URL),
      revoke = URL.revokeObjectURL.bind(URL),
      close = ImageBitmap.prototype.close;
    URL.createObjectURL = (blob) => {
      const url = create(blob);
      data.urls.add(url);
      return url;
    };
    URL.revokeObjectURL = (url) => {
      data.urls.delete(url);
      revoke(url);
    };
    ImageBitmap.prototype.close = function () {
      data.closed++;
      close.call(this);
    };
    return data;
  });
  const file = await fixture(page);
  await page.locator('input[type=file]').setInputFiles(file);
  await expect(page.getByRole('button', { name: 'Convert to PNG', exact: true })).toBeEnabled();
  await page.evaluate(() => {
    const original = HTMLCanvasElement.prototype.toBlob;
    HTMLCanvasElement.prototype.toBlob = function (callback, type, quality) {
      original.call(this, (blob) => setTimeout(() => callback(blob), 500), type, quality);
    };
  });
  await page.getByRole('button', { name: 'Convert to PNG', exact: true }).click();
  await page.getByRole('button', { name: 'Reset', exact: true }).click();
  await expect(page.getByRole('button', { name: 'Select image', exact: true })).toBeFocused();
  await page.locator('input[type=file]').setInputFiles({ ...file, name: 'replacement.jpg' });
  await expect(page.getByRole('button', { name: 'Convert to PNG', exact: true })).toBeEnabled();
  await expect(page.getByRole('link', { name: 'Download PNG' })).toHaveCount(0);
  await page.getByRole('button', { name: 'Convert to PNG', exact: true }).click();
  await expect(page.getByRole('link', { name: 'Download PNG' })).toBeVisible();
  expect(await tracking.evaluate((data) => data.urls.size)).toBe(2);
  await page.getByRole('button', { name: 'Reset', exact: true }).click();
  expect(
    await tracking.evaluate((data) => ({ urls: data.urls.size, closed: data.closed })),
  ).toEqual({ urls: 0, closed: 2 });
});

test('keeps full resolution with bounded previews for a 20 MP image', async ({ page }) => {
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
  await page.getByRole('button', { name: 'Convert to JPG', exact: true }).click();
  const downloaded = await downloadImage(page, 'Download JPG');
  expect(await inspectDownload(page, downloaded.bytes, 'image/jpeg')).toMatchObject({
    width: 5000,
    height: 4000,
  });
  for (const image of await page.getByRole('img', { name: /image preview/ }).all()) {
    expect(
      await image.evaluate((element) =>
        Math.max(
          (element as HTMLImageElement).naturalWidth,
          (element as HTMLImageElement).naturalHeight,
        ),
      ),
    ).toBeLessThanOrEqual(1200);
  }
});

test('applies EXIF orientation when converting JPEG to PNG', async ({ page }) => {
  const file = await fixture(page, 'image/jpeg', 120, 80);
  const exif = Buffer.from([
    255, 225, 0, 34, 69, 120, 105, 102, 0, 0, 73, 73, 42, 0, 8, 0, 0, 0, 1, 0, 18, 1, 3, 0, 1, 0, 0,
    0, 6, 0, 0, 0, 0, 0, 0, 0,
  ]);
  file.buffer = Buffer.concat([file.buffer.subarray(0, 2), exif, file.buffer.subarray(2)]);
  await page.locator('input[type=file]').setInputFiles(file);
  await page.getByRole('button', { name: 'Convert to PNG', exact: true }).click();
  const downloaded = await downloadImage(page, 'Download PNG');
  expect(await inspectDownload(page, downloaded.bytes, 'image/png')).toMatchObject({
    width: 80,
    height: 120,
  });
});

test('home and tool directory show availability; converter fits mobile and desktop', async ({
  page,
}, testInfo) => {
  for (const route of ['/', '/tools/']) {
    await page.goto(route);
    for (const name of ['Compress image', 'Convert image', 'Resize image'])
      await expect(
        page.getByRole('link', { name: new RegExp(name + '.*Available') }).first(),
      ).toBeVisible();
    for (const name of ['Crop image'])
      await expect(
        page.getByRole('link', { name: new RegExp(name + '.*Coming soon') }).first(),
      ).toBeVisible();
  }
  await page.goto('/convert-image/');
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await page.locator('input[type=file]').setInputFiles(await fixture(page, 'image/png'));
  await page.getByRole('button', { name: 'Convert to JPG', exact: true }).click();
  await expect(page.getByRole('link', { name: 'Download JPG' })).toBeVisible();
  for (const width of [320, 390, 640, 1280]) {
    await page.setViewportSize({ width, height: 900 });
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth),
    ).toBe(true);
    await expect(page.getByRole('link', { name: 'Download JPG' })).toBeVisible();
  }
  await page.screenshot({ path: testInfo.outputPath('desktop-converter.png'), fullPage: true });
  await page.setViewportSize({ width: 390, height: 844 });
  await page.screenshot({ path: testInfo.outputPath('mobile-converter.png'), fullPage: true });
  expect(errors).toEqual([]);
});
