import { expect, test, type Page } from '@playwright/test';
import { Buffer } from 'node:buffer';
import {
  adjustCrop,
  centeredCrop,
  cropDraft,
  readCrop,
  ratioValue,
  type CropHandle,
  type CropRatio,
} from '../src/lib/image/crop';
import { fixture, downloadImage, inspectDownload } from './image-fixtures';

async function quadrants(page: Page, type = 'image/png', width = 400, height = 300) {
  const data = await page.evaluate(
    async ({ type, width, height }) => {
      const canvas = document.createElement('canvas');
      canvas.width = width;
      canvas.height = height;
      const context = canvas.getContext('2d')!;
      for (const [color, x, y] of [
        ['#ff0000', 0, 0],
        ['#00ff00', width / 2, 0],
        ['#0000ff', 0, height / 2],
        ['#ffff00', width / 2, height / 2],
      ] as const) {
        context.fillStyle = color;
        context.fillRect(x, y, width / 2, height / 2);
      }
      const blob = await new Promise<Blob>((resolve) =>
        canvas.toBlob((blob) => resolve(blob!), type, 1),
      );
      return { type: blob.type, bytes: Array.from(new Uint8Array(await blob.arrayBuffer())) };
    },
    { type, width, height },
  );
  return {
    name: `quadrants.${type === 'image/jpeg' ? 'jpg' : type === 'image/png' ? 'png' : 'webp'}`,
    mimeType: data.type,
    buffer: Buffer.from(data.bytes),
  };
}
async function setCrop(
  page: Page,
  values: { x?: string; y?: string; width?: string; height?: string },
) {
  // Move the origin first, then enlarge dimensions if requested.
  for (const [key, value] of Object.entries(values))
    await page
      .getByRole('textbox', {
        name: key === 'x' ? 'X' : key === 'y' ? 'Y' : key === 'width' ? 'Width' : 'Height',
        exact: true,
      })
      .fill(value);
}
async function cornerPixel(page: Page, bytes: Buffer, type: string) {
  return page.evaluate(
    async ({ bytes, type }) => {
      const bitmap = await createImageBitmap(new Blob([new Uint8Array(bytes)], { type }));
      const canvas = document.createElement('canvas');
      canvas.width = canvas.height = 1;
      const context = canvas.getContext('2d')!;
      context.drawImage(bitmap, -5, -5);
      const pixel = Array.from(context.getImageData(0, 0, 1, 1).data);
      bitmap.close();
      return pixel;
    },
    { bytes: Array.from(bytes), type },
  );
}

test('crop geometry stays within image bounds and preserves fixed ratios during all handle movements', () => {
  for (const image of [
    { width: 800, height: 600 },
    { width: 301, height: 901 },
    { width: 1, height: 1 },
    { width: 2, height: 17 },
  ]) {
    for (const ratio of ['free', '1:1', '4:3', '16:9'] as CropRatio[]) {
      const start = centeredCrop(image, ratio);
      for (const handle of ['move', 'n', 'ne', 'e', 'se', 's', 'sw', 'w', 'nw'] as CropHandle[]) {
        for (const [dx, dy] of [
          [1, 0],
          [0, -1],
          [100, 77],
          [-400, 500],
          [100000, 100000],
          [-100000, -100000],
        ]) {
          const rect = adjustCrop(start, handle, dx!, dy!, image, ratio);
          expect(readCrop(cropDraft(rect), image)).toEqual(rect);
          const r = ratioValue(ratio);
          if (r) expect(Math.abs(rect.width - rect.height * r)).toBeLessThanOrEqual(Math.max(1, r));
        }
      }
    }
  }
});

test.describe('Crop workspace', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/crop-image/');
    await expect(page.getByRole('button', { name: 'Select image', exact: true })).toBeEnabled();
  });

  for (const type of ['image/png', 'image/jpeg', 'image/webp']) {
    test(`exports the selected original pixels as ${type} with correct dimensions and name`, async ({
      page,
    }) => {
      let file = await quadrants(page, type);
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
      if (supported) await setCrop(page, { x: '200', y: '150', width: '200', height: '150' });
      await page.getByRole('button', { name: 'Crop image', exact: true }).click();
      if (!supported) {
        await expect(page.getByRole('alert')).toContainText('cannot encode WebP');
        await expect(page.getByRole('link', { name: 'Download cropped image' })).toHaveCount(0);
        return;
      }
      const download = page.getByRole('link', { name: 'Download cropped image', exact: true });
      await expect(download).toBeVisible();
      await expect(download).toBeFocused();
      const output = await downloadImage(page, 'Download cropped image');
      expect(output.name).toBe(
        file.name.replace(/\.[^.]*$/, '') +
          '-cropped.' +
          (type === 'image/jpeg' ? 'jpg' : type === 'image/png' ? 'png' : 'webp'),
      );
      expect(await inspectDownload(page, output.bytes, type)).toMatchObject({
        width: 200,
        height: 150,
      });
      const pixel = await cornerPixel(page, output.bytes, type);
      for (const [index, value] of [255, 255, 0, 255].entries())
        expect(Math.abs(pixel[index]! - value)).toBeLessThanOrEqual(type === 'image/png' ? 0 : 8);
      if (type === 'image/png')
        expect(output.bytes.subarray(0, 8)).toEqual(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]));
      if (type === 'image/jpeg') {
        expect(output.bytes.subarray(0, 2)).toEqual(Buffer.from([255, 216]));
        expect(output.bytes.includes(Buffer.from('Exif\0\0'))).toBe(false);
      }
      if (type === 'image/webp') {
        expect(output.bytes.subarray(0, 4).toString()).toBe('RIFF');
        expect(output.bytes.subarray(8, 12).toString()).toBe('WEBP');
      }
      expect(
        requests.filter(
          (request) =>
            !request.startsWith('GET http://127.0.0.1:4333/') && !request.startsWith('GET blob:'),
        ),
      ).toEqual([]);
    });
  }

  test('PNG crop preserves transparency and editing removes stale output', async ({ page }) => {
    await page
      .locator('input[type=file]')
      .setInputFiles(await fixture(page, 'image/png', 400, 300));
    await setCrop(page, { x: '0', y: '0', width: '100', height: '100' });
    await page.getByRole('button', { name: 'Crop image', exact: true }).click();
    expect(
      await inspectDownload(
        page,
        (await downloadImage(page, 'Download cropped image')).bytes,
        'image/png',
      ),
    ).toEqual({ width: 100, height: 100, alpha: 0 });
    await page.getByRole('button', { name: 'Edit crop', exact: true }).click();
    await expect(page.getByRole('button', { name: 'Move crop', exact: true })).toBeFocused();
    await expect(page.getByRole('textbox', { name: 'Width', exact: true })).toHaveValue('100');
    await expect(page.getByRole('link', { name: 'Download cropped image' })).toHaveCount(0);
  });

  test('presets and numeric fields keep ratio with pixel rounding; invalid coordinates block export', async ({
    page,
  }) => {
    await page
      .locator('input[type=file]')
      .setInputFiles(await fixture(page, 'image/png', 800, 600));
    for (const ratio of ['1:1', '4:3', '16:9']) {
      await page.getByRole('radio', { name: ratio, exact: true }).check();
      await page.getByRole('textbox', { name: 'Width', exact: true }).fill('160');
      const height = Number(
        await page.getByRole('textbox', { name: 'Height', exact: true }).inputValue(),
      );
      expect(Math.abs(160 - height * ratioValue(ratio as CropRatio)!)).toBeLessThanOrEqual(1);
    }
    await page.getByRole('radio', { name: 'Free', exact: true }).check();
    for (const value of ['', '-1', '1.2', '1e2', '99999999999999999999', '900']) {
      await page.getByRole('textbox', { name: 'Width', exact: true }).fill(value);
      await expect(page.getByRole('button', { name: 'Crop image', exact: true })).toBeDisabled();
      await expect(page.getByRole('textbox', { name: 'Width', exact: true })).toHaveAttribute(
        'aria-invalid',
        'true',
      );
    }
    await page.getByRole('button', { name: 'Reset crop', exact: true }).click();
    await expect(page.getByRole('textbox', { name: 'Width', exact: true })).toHaveValue('640');
    await expect(page.getByRole('button', { name: 'Crop image', exact: true })).toBeEnabled();
  });

  test('mouse dragging maps display coordinates to source pixels, clamps edges and works after viewport resize', async ({
    page,
  }) => {
    await page
      .locator('input[type=file]')
      .setInputFiles(await fixture(page, 'image/png', 800, 600));
    const board = page.getByRole('group', { name: 'Crop selection', exact: true });
    let bounds = (await board.boundingBox())!;
    const move = page.getByRole('button', { name: 'Move crop', exact: true });
    const box = (await move.boundingBox())!;
    await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
    await page.mouse.down();
    await page.mouse.move(
      box.x + box.width / 2 + bounds.width * 0.1,
      box.y + box.height / 2 + bounds.height * 0.05,
      { steps: 5 },
    );
    await page.mouse.up();
    // Native pointer coordinates can round to CSS pixels; numeric crop exports are tested exactly.
    expect(
      Math.abs(
        Number(await page.getByRole('textbox', { name: 'X', exact: true }).inputValue()) - 160,
      ),
    ).toBeLessThanOrEqual(Math.ceil(800 / bounds.width));
    expect(
      Math.abs(
        Number(await page.getByRole('textbox', { name: 'Y', exact: true }).inputValue()) - 90,
      ),
    ).toBeLessThanOrEqual(Math.ceil(600 / bounds.height));
    await page.setViewportSize({ width: 390, height: 844 });
    await page.getByRole('button', { name: 'Reset crop', exact: true }).click();
    const handle = page.getByRole('button', { name: 'Resize bottom right', exact: true });
    await handle.scrollIntoViewIfNeeded();
    bounds = (await board.boundingBox())!;
    const h = (await handle.boundingBox())!;
    await page.mouse.move(h.x + h.width / 2, h.y + h.height / 2);
    await page.mouse.down();
    await page.mouse.move(bounds.x + bounds.width + 15, bounds.y + bounds.height + 15, {
      steps: 5,
    });
    await page.mouse.up();
    const x = Number(await page.getByRole('textbox', { name: 'X', exact: true }).inputValue()),
      y = Number(await page.getByRole('textbox', { name: 'Y', exact: true }).inputValue());
    const width = Number(
        await page.getByRole('textbox', { name: 'Width', exact: true }).inputValue(),
      ),
      height = Number(
        await page.getByRole('textbox', { name: 'Height', exact: true }).inputValue(),
      );
    expect(x + width).toBe(800);
    expect(y + height).toBe(600);
  });

  test('keyboard moves and resizes handles by one or ten original pixels', async ({ page }) => {
    await page
      .locator('input[type=file]')
      .setInputFiles(await fixture(page, 'image/png', 800, 600));
    const move = page.getByRole('button', { name: 'Move crop', exact: true });
    await move.focus();
    await move.press('ArrowRight');
    await move.press('Shift+ArrowDown');
    await expect(page.getByRole('textbox', { name: 'X', exact: true })).toHaveValue('81');
    await expect(page.getByRole('textbox', { name: 'Y', exact: true })).toHaveValue('70');
    const handle = page.getByRole('button', { name: 'Resize bottom right', exact: true });
    await handle.focus();
    await handle.press('ArrowLeft');
    await expect(page.getByRole('textbox', { name: 'Width', exact: true })).toHaveValue('639');
    await page.getByRole('radio', { name: '1:1', exact: true }).check();
    await handle.focus();
    await handle.press('Shift+ArrowRight');
    expect(await page.getByRole('textbox', { name: 'Width', exact: true }).inputValue()).toBe(
      await page.getByRole('textbox', { name: 'Height', exact: true }).inputValue(),
    );
  });

  test('native Chromium touch drag captures the crop and uses original coordinates', async ({
    browser,
    browserName,
  }) => {
    test.skip(
      browserName !== 'chromium',
      'Native touch injection uses Chromium CDP; Firefox/WebKit run mouse and keyboard coverage. Physical phone checks remain pending.',
    );
    const context = await browser.newContext({
      viewport: { width: 390, height: 844 },
      isMobile: true,
      hasTouch: true,
    });
    try {
      const mobile = await context.newPage();
      await mobile.goto('http://127.0.0.1:4333/crop-image/');
      await expect(mobile.getByRole('button', { name: 'Select image', exact: true })).toBeEnabled();
      await mobile
        .locator('input[type=file]')
        .setInputFiles(await fixture(mobile, 'image/png', 800, 600));
      const move = mobile.getByRole('button', { name: 'Move crop', exact: true });
      await move.scrollIntoViewIfNeeded();
      const bounds = (await mobile
        .getByRole('group', { name: 'Crop selection', exact: true })
        .boundingBox())!;
      const box = (await move.boundingBox())!;
      const session = await context.newCDPSession(mobile);
      const x = box.x + box.width / 2,
        y = box.y + box.height / 2;
      await session.send('Input.dispatchTouchEvent', {
        type: 'touchStart',
        touchPoints: [{ x, y, id: 1 }],
      });
      await session.send('Input.dispatchTouchEvent', {
        type: 'touchMove',
        touchPoints: [{ x: x + bounds.width * 0.05, y, id: 1 }],
      });
      await session.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
      await expect(mobile.getByRole('textbox', { name: 'X', exact: true })).toHaveValue('120');
    } finally {
      await context.close();
    }
  });

  test('EXIF orientation is applied before crop coordinates and EXIF is absent from JPEG output', async ({
    page,
  }) => {
    const file = await quadrants(page, 'image/jpeg', 120, 80);
    const exif = Buffer.from([
      255, 225, 0, 34, 69, 120, 105, 102, 0, 0, 73, 73, 42, 0, 8, 0, 0, 0, 1, 0, 18, 1, 3, 0, 1, 0,
      0, 0, 6, 0, 0, 0, 0, 0, 0, 0,
    ]);
    file.buffer = Buffer.concat([file.buffer.subarray(0, 2), exif, file.buffer.subarray(2)]);
    await page.locator('input[type=file]').setInputFiles(file);
    await setCrop(page, { x: '0', y: '0', width: '40', height: '60' });
    await page.getByRole('button', { name: 'Crop image', exact: true }).click();
    const result = await downloadImage(page, 'Download cropped image');
    expect(await inspectDownload(page, result.bytes, 'image/jpeg')).toMatchObject({
      width: 40,
      height: 60,
    });
    expect(result.bytes.includes(Buffer.from('Exif\0\0'))).toBe(false);
    const pixel = await cornerPixel(page, result.bytes, 'image/jpeg');
    expect(pixel[2]).toBeGreaterThan(245);
    expect(pixel[0]).toBeLessThan(10);
  });

  test('20 MP image crops source pixels rather than the 1200 px thumbnail', async ({ page }) => {
    const file = await quadrants(page, 'image/png', 5000, 4000);
    await page.locator('input[type=file]').setInputFiles(file);
    await expect(page.getByRole('img', { name: 'Original image preview' })).toBeVisible();
    expect(
      await page
        .getByRole('img', { name: 'Original image preview' })
        .evaluate((el) => (el as HTMLImageElement).naturalWidth),
    ).toBeLessThanOrEqual(1200);
    await setCrop(page, { x: '2500', y: '2000', width: '2500', height: '2000' });
    await page.getByRole('button', { name: 'Crop image', exact: true }).click();
    const result = await downloadImage(page, 'Download cropped image');
    expect(await inspectDownload(page, result.bytes, 'image/png')).toMatchObject({
      width: 2500,
      height: 2000,
    });
    expect(await cornerPixel(page, result.bytes, 'image/png')).toEqual([255, 255, 0, 255]);
  });

  test('invalid files and multiple-file drops are rejected; resetting during encode discards stale output and releases resources', async ({
    page,
  }) => {
    await page.locator('input[type=file]').setInputFiles({
      name: 'fake.jpg',
      mimeType: 'image/jpeg',
      buffer: Buffer.from('not an image'),
    });
    await expect(page.getByRole('alert')).toBeVisible();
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
      const encode = HTMLCanvasElement.prototype.toBlob;
      HTMLCanvasElement.prototype.toBlob = function (cb, type, quality) {
        encode.call(this, (blob) => setTimeout(() => cb(blob), 400), type, quality);
      };
      return data;
    });
    const file = await fixture(page, 'image/png');
    await page.locator('input[type=file]').setInputFiles(file);
    await page.getByRole('button', { name: 'Crop image', exact: true }).click();
    await page.getByRole('button', { name: 'Reset', exact: true }).click();
    await expect(page.getByRole('button', { name: 'Select image', exact: true })).toBeFocused();
    await page.locator('input[type=file]').setInputFiles(file);
    await expect(page.getByRole('button', { name: 'Crop image', exact: true })).toBeEnabled();
    await expect(page.getByRole('link', { name: 'Download cropped image' })).toHaveCount(0);
    await page.getByRole('button', { name: 'Crop image', exact: true }).click();
    await expect(page.getByRole('link', { name: 'Download cropped image' })).toBeVisible();
    expect(await tracking.evaluate((d) => d.urls.size)).toBe(2);
    await page.getByRole('button', { name: 'Reset', exact: true }).click();
    expect(await tracking.evaluate((d) => ({ urls: d.urls.size, closed: d.closed }))).toEqual({
      urls: 0,
      closed: 2,
    });
    const transfer = await page.evaluateHandle(() => {
      const d = new DataTransfer();
      d.items.add(new File(['x'], 'a.jpg'));
      d.items.add(new File(['x'], 'b.jpg'));
      return d;
    });
    await page
      .getByRole('button', { name: 'Select image', exact: true })
      .dispatchEvent('drop', { dataTransfer: transfer });
    await expect(page.getByRole('alert')).toContainText('one image at a time');
  });

  test('encoder mismatch never produces a fake download and can be retried', async ({ page }) => {
    await page.locator('input[type=file]').setInputFiles(await fixture(page));
    const original = await page.evaluateHandle(() => {
      const encode = HTMLCanvasElement.prototype.toBlob;
      HTMLCanvasElement.prototype.toBlob = function (cb) {
        encode.call(this, cb, 'image/png');
      };
      return {
        restore: () => {
          HTMLCanvasElement.prototype.toBlob = encode;
        },
      };
    });
    await page.getByRole('button', { name: 'Crop image', exact: true }).click();
    await expect(page.getByRole('alert')).toContainText('cannot encode JPG');
    await expect(page.getByRole('link', { name: 'Download cropped image' })).toHaveCount(0);
    await original.evaluate((d) => d.restore());
    await page.getByRole('button', { name: 'Crop image', exact: true }).click();
    await expect(page.getByRole('link', { name: 'Download cropped image' })).toBeVisible();
  });

  test('available Home status, index, sitemap and crop layout fit mobile and desktop', async ({
    page,
    request,
  }, testInfo) => {
    await expect(page.locator('meta[name=robots][content=noindex]')).toHaveCount(0);
    expect(await (await request.get('/sitemap-0.xml')).text()).toContain('/crop-image/');
    await page.goto('/');
    await expect(page.getByRole('link', { name: /Crop image.*Available/ })).toBeVisible();
    await page.goto('/crop-image/');
    const errors: string[] = [];
    page.on('pageerror', (error) => errors.push(error.message));
    await page.locator('input[type=file]').setInputFiles(await quadrants(page));
    for (const width of [320, 390, 640, 1280]) {
      await page.setViewportSize({ width, height: 900 });
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(
        true,
      );
      await expect(page.getByRole('button', { name: 'Crop image', exact: true })).toBeVisible();
    }
    await page.screenshot({ path: testInfo.outputPath('desktop-crop.png'), fullPage: true });
    await page.setViewportSize({ width: 390, height: 844 });
    await page.screenshot({ path: testInfo.outputPath('mobile-crop.png'), fullPage: true });
    expect(errors).toEqual([]);
  });
});

test('on a phone, touch drags move and resize the crop and survive a toolbar resize', async ({
  browser,
  browserName,
}) => {
  test.skip(browserName !== 'chromium', 'Touch input is driven through the Chromium protocol.');
  const context = await browser.newContext({
    viewport: { width: 412, height: 839 },
    isMobile: true,
    hasTouch: true,
    deviceScaleFactor: 2,
  });
  const page = await context.newPage();
  const cdp = await context.newCDPSession(page);
  await page.goto('/crop-image/');
  await expect(page.getByRole('button', { name: 'Select image', exact: true })).toBeEnabled();
  await page.locator('input[type=file]').setInputFiles(await fixture(page, 'image/png', 800, 800));
  const field = (name: string) => page.getByRole('textbox', { name, exact: true });
  await expect(field('Width')).toHaveValue('640');
  async function touchDrag(name: RegExp, dx: number, dy: number, midway?: () => Promise<void>) {
    const control = page.getByRole('button', { name });
    await control.scrollIntoViewIfNeeded();
    const box = (await control.boundingBox())!;
    const x = box.x + box.width / 2;
    const y = box.y + box.height / 2;
    const touch = (type: 'touchStart' | 'touchMove' | 'touchEnd', step: number) =>
      cdp.send('Input.dispatchTouchEvent', {
        type,
        touchPoints:
          type === 'touchEnd' ? [] : [{ x: x + (dx * step) / 8, y: y + (dy * step) / 8 }],
      });
    await touch('touchStart', 0);
    for (let step = 1; step <= 8; step++) {
      await touch('touchMove', step);
      // A mobile browser toolbar hiding or showing resizes the window mid-gesture.
      if (step === 4 && midway) await midway();
    }
    await touch('touchEnd', 8);
  }
  await touchDrag(/^Resize bottom right/, -60, -60, () =>
    page.setViewportSize({ width: 412, height: 780 }),
  );
  // The whole 60 px gesture counts, including the part after the resize.
  const board = (await page.getByRole('group', { name: 'Crop selection' }).boundingBox())!;
  const resized = Number(await field('Width').inputValue());
  expect(Math.abs(resized - (640 - (60 * 800) / board.width))).toBeLessThanOrEqual(4);
  expect(Number(await field('Height').inputValue())).toBe(resized);
  await touchDrag(/^Move crop/, 20, 20);
  expect(Number(await field('X').inputValue())).toBeGreaterThan(80);
  expect(Number(await field('Width').inputValue())).toBe(resized);
  await context.close();
});

test('crop and resize pages link to the Instagram size guide in their language', async ({
  page,
}) => {
  for (const [path, guide] of [
    ['/crop-image/', '/blog/instagram-image-sizes/'],
    ['/pt-br/resize-image/', '/pt-br/blog/instagram-image-sizes/'],
  ]) {
    await page.goto(path);
    await expect(page.locator(`a[href="${guide}"]`)).toHaveCount(1);
  }
});
