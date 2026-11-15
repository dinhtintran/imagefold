import { expect, test, type Page } from '@playwright/test';
import { Buffer } from 'node:buffer';
import { downloadImage, fixture } from './image-fixtures';

const tools = ['compress', 'convert', 'resize', 'crop'] as const;
type Tool = (typeof tools)[number];
async function openTool(page: Page, tool: Tool) {
  await page.goto(`/${tool}-image/`);
  await page.locator('astro-island[ssr]').waitFor({ state: 'detached' });
}
async function chooseOrientation(page: Page, label: string) {
  const toggle = page.getByRole('button', { name: 'Rotate image', exact: true });
  await expect(toggle).toBeEnabled();
  await toggle.click();
  await page
    .getByRole('group', { name: 'Rotate and flip input' })
    .getByRole('button', { name: label, exact: true })
    .click();
  await expect(toggle).toBeEnabled();
}
async function palette(page: Page, jpeg = false) {
  const bytes = await page.evaluate(async (jpeg) => {
    const canvas = document.createElement('canvas');
    canvas.width = 80;
    canvas.height = 60;
    const ctx = canvas.getContext('2d')!;
    for (const [x, y, color] of [
      [0, 0, '#d02020'],
      [40, 0, '#20b040'],
      [0, 30, '#2050d0'],
    ] as const) {
      ctx.fillStyle = color;
      ctx.fillRect(x, y, 40, 30);
    }
    if (jpeg) {
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(40, 30, 40, 30);
    }
    const blob = await new Promise<Blob>((resolve) =>
      canvas.toBlob((blob) => resolve(blob!), jpeg ? 'image/jpeg' : 'image/png', 1),
    );
    return Array.from(new Uint8Array(await blob.arrayBuffer()));
  }, jpeg);
  return {
    name: jpeg ? 'palette.jpg' : 'palette.png',
    mimeType: jpeg ? 'image/jpeg' : 'image/png',
    buffer: Buffer.from(bytes),
  };
}
async function corners(page: Page, bytes: Buffer) {
  return page.evaluate(async (data) => {
    const bitmap = await createImageBitmap(new Blob([new Uint8Array(data)]));
    const c = document.createElement('canvas');
    c.width = bitmap.width;
    c.height = bitmap.height;
    const ctx = c.getContext('2d')!;
    ctx.drawImage(bitmap, 0, 0);
    bitmap.close();
    return {
      width: c.width,
      height: c.height,
      pixels: [
        [0.25, 0.25],
        [0.75, 0.25],
        [0.25, 0.75],
        [0.75, 0.75],
      ].map(([x, y]) =>
        Array.from(
          ctx.getImageData(Math.floor(x! * c.width), Math.floor(y! * c.height), 1, 1).data,
        ),
      ),
    };
  }, Array.from(bytes));
}
async function sourceReady(page: Page, tool: Tool) {
  if (tool === 'compress')
    await expect(page.getByRole('link', { name: /^Download / })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Rotate image', exact: true })).toBeEnabled();
}

for (const tool of tools) {
  test(`${tool}: rotated and flipped working pixels reach the actual download`, async ({
    page,
  }) => {
    await openTool(page, tool);
    const file = await palette(page, tool === 'convert');
    const before = await corners(page, file.buffer);
    const requests: string[] = [];
    page.on('request', (r) => {
      if (r.method() !== 'GET') requests.push(r.url());
    });
    await page.locator('input[type=file]').setInputFiles(file);
    await sourceReady(page, tool);
    await chooseOrientation(page, 'Rotate right 90°');
    await chooseOrientation(page, 'Flip horizontally');
    await expect(page.getByRole('group', { name: 'Source image' })).toContainText('60 × 80');
    await expect(page.getByRole('group', { name: 'Source image' })).toContainText(
      'Orientation adjusted',
    );
    if (tool === 'convert')
      await page.getByRole('button', { name: 'Convert to PNG', exact: true }).click();
    if (tool === 'resize') {
      await expect(page.getByRole('textbox', { name: 'Width', exact: true })).toHaveValue('60');
      await page.getByRole('textbox', { name: 'Width', exact: true }).fill('30');
      await page.getByRole('button', { name: 'Resize image', exact: true }).click();
    }
    if (tool === 'crop') {
      for (const [name, value] of [
        ['X', '0'],
        ['Y', '0'],
        ['Width', '60'],
        ['Height', '80'],
      ])
        await page.getByRole('textbox', { name, exact: true }).fill(value);
      await page.getByRole('button', { name: 'Crop image', exact: true }).click();
    }
    const link = page.getByRole('link', {
      name: /^Download (compressed image|rotated image|PNG|resized image|cropped image)$/,
    });
    await expect(link).toBeVisible();
    const output = await downloadImage(page, (await link.textContent())!.trim());
    const result = await corners(page, output.bytes);
    expect(result).toEqual({
      width: tool === 'resize' ? 30 : 60,
      height: tool === 'resize' ? 40 : 80,
      pixels: [before.pixels[0], before.pixels[2], before.pixels[1], before.pixels[3]],
    });
    expect(requests).toEqual([]);
  });

  test(`${tool}: compact popover works with keyboard, light dismiss and restore`, async ({
    page,
  }) => {
    await openTool(page, tool);
    await page.setViewportSize({ width: 320, height: 800 });
    await page.locator('input[type=file]').setInputFiles(await palette(page));
    await sourceReady(page, tool);
    const button = page.getByRole('button', { name: 'Rotate image', exact: true });
    const panel = page.getByRole('group', { name: 'Rotate and flip input' });
    await button.focus();
    await page.keyboard.press('Enter');
    await expect(panel).toBeVisible();
    await page.evaluate(() => {
      window.dispatchEvent(new Event('scroll'));
      window.dispatchEvent(new Event('resize'));
    });
    await expect(panel).toBeVisible();
    const box = await panel.boundingBox();
    expect(box).not.toBeNull();
    expect(box!.x).toBeGreaterThanOrEqual(0);
    expect(box!.x + box!.width).toBeLessThanOrEqual(320);
    await page.keyboard.press('Escape');
    await expect(panel).not.toBeVisible();
    await expect(button).toBeFocused();
    await button.click();
    await expect(panel).toBeVisible();
    await page.evaluate(() => window.scrollBy(0, 60));
    await expect(panel).not.toBeVisible();
    await button.click();
    await expect(panel).toBeVisible();
    await page.setViewportSize({ width: 340, height: 800 });
    await expect(panel).not.toBeVisible();
    await page.setViewportSize({ width: 320, height: 800 });
    await button.click();
    await page.getByRole('heading', { level: 1 }).click();
    await expect(panel).not.toBeVisible();
    await chooseOrientation(page, 'Rotate left 90°');
    await expect(page.getByRole('group', { name: 'Source image' })).toContainText('60 × 80');
    await chooseOrientation(page, 'Restore orientation');
    await expect(page.getByRole('group', { name: 'Source image' })).toContainText('80 × 60');
    await expect(page.getByRole('group', { name: 'Source image' })).not.toContainText(
      'Orientation adjusted',
    );
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(
      true,
    );
  });

  test(`${tool}: replacing input while rotating discards stale work and releases resources`, async ({
    page,
  }) => {
    await openTool(page, tool);
    const tracking = await page.evaluateHandle(() => {
      const state = { urls: new Set<string>(), closed: 0 };
      const create = URL.createObjectURL.bind(URL),
        revoke = URL.revokeObjectURL.bind(URL),
        close = ImageBitmap.prototype.close;
      URL.createObjectURL = (blob) => {
        const url = create(blob);
        state.urls.add(url);
        return url;
      };
      URL.revokeObjectURL = (url) => {
        state.urls.delete(url);
        revoke(url);
      };
      ImageBitmap.prototype.close = function () {
        state.closed++;
        close.call(this);
      };
      return state;
    });
    const first = await palette(page);
    const next = await fixture(page, 'image/png', 100, 40);
    await page.locator('input[type=file]').setInputFiles(first);
    await sourceReady(page, tool);
    await page.evaluate(() => {
      const original = window.createImageBitmap.bind(window);
      window.createImageBitmap = new Proxy(original, {
        async apply(target, receiver, args) {
          await new Promise((resolve) => setTimeout(resolve, 300));
          return Reflect.apply(target, receiver, args);
        },
      });
    });
    const rotate = page.getByRole('button', { name: 'Rotate image', exact: true });
    await rotate.click();
    await page.getByRole('button', { name: 'Rotate right 90°', exact: true }).click();
    await page.locator('input[type=file]').setInputFiles({ ...next, name: 'replacement.png' });
    await sourceReady(page, tool);
    await expect(page.getByRole('group', { name: 'Source image' })).toContainText(
      'replacement.png',
    );
    await expect(page.getByRole('group', { name: 'Source image' })).toContainText('100 × 40');
    await expect(page.getByRole('group', { name: 'Source image' })).not.toContainText(
      'Orientation adjusted',
    );
    await page.getByRole('button', { name: 'Reset', exact: true }).click();
    await expect(page.getByRole('button', { name: 'Select image', exact: true })).toBeFocused();
    expect(await tracking.evaluate((state) => state.urls.size)).toBe(0);
    expect(await tracking.evaluate((state) => state.closed)).toBeGreaterThanOrEqual(2);
  });
}

test('resizer preserves target settings and swaps target axes for quarter turns', async ({
  page,
}) => {
  await openTool(page, 'resize');
  await page.locator('input[type=file]').setInputFiles(await fixture(page));
  await page.getByRole('checkbox', { name: 'Lock aspect ratio' }).uncheck();
  await page.getByRole('textbox', { name: 'Width', exact: true }).fill('123');
  await page.getByRole('textbox', { name: 'Height', exact: true }).fill('71');
  await page.getByRole('slider', { name: 'Quality' }).focus();
  await page.keyboard.press('ArrowLeft');
  await chooseOrientation(page, 'Rotate right 90°');
  await expect(page.getByRole('textbox', { name: 'Width', exact: true })).toHaveValue('71');
  await expect(page.getByRole('textbox', { name: 'Height', exact: true })).toHaveValue('123');
  await expect(page.getByRole('checkbox', { name: 'Lock aspect ratio' })).not.toBeChecked();
  await expect(page.getByRole('slider', { name: 'Quality' })).toHaveValue('89');
  await chooseOrientation(page, 'Flip vertically');
  await expect(page.getByRole('textbox', { name: 'Width', exact: true })).toHaveValue('71');
  await chooseOrientation(page, 'Restore orientation');
  await expect(page.getByRole('textbox', { name: 'Width', exact: true })).toHaveValue('123');
  await expect(page.getByRole('textbox', { name: 'Height', exact: true })).toHaveValue('71');
});

test('converter keeps output format, JPEG background and quality during rotation', async ({
  page,
}) => {
  await openTool(page, 'convert');
  await page.locator('input[type=file]').setInputFiles(await palette(page));
  await page.getByRole('slider', { name: 'Quality' }).focus();
  await page.keyboard.press('ArrowLeft');
  await chooseOrientation(page, 'Rotate right 90°');
  await expect(page.getByRole('radio', { name: /JPG/ })).toBeChecked();
  await expect(page.getByRole('slider', { name: 'Quality' })).toHaveValue('89');
  await page.getByRole('button', { name: 'Convert to JPG', exact: true }).click();
  const result = await corners(page, (await downloadImage(page, 'Download JPG')).bytes);
  expect(result.width).toBe(60);
  expect(result.height).toBe(80);
  expect(result.pixels.every((p) => p[3] === 255)).toBe(true);
});

test('crop rotation clears old result and resets a valid crop while retaining ratio', async ({
  page,
}) => {
  await openTool(page, 'crop');
  await page.locator('input[type=file]').setInputFiles(await palette(page));
  await page.getByRole('radio', { name: '1:1', exact: true }).check();
  await page.getByRole('button', { name: 'Crop image', exact: true }).click();
  await expect(page.getByRole('link', { name: 'Download cropped image' })).toBeVisible();
  await chooseOrientation(page, 'Rotate right 90°');
  await expect(page.getByRole('link', { name: 'Download cropped image' })).toHaveCount(0);
  await expect(page.getByRole('radio', { name: '1:1', exact: true })).toBeChecked();
  const w = await page.getByRole('textbox', { name: 'Width', exact: true }).inputValue(),
    h = await page.getByRole('textbox', { name: 'Height', exact: true }).inputValue();
  expect(w).toBe(h);
  expect(Number(w)).toBeLessThanOrEqual(60);
  await expect(page.getByRole('button', { name: 'Crop image', exact: true })).toBeEnabled();
});

test('compressor never falls back to an unrotated file when rotation increases bytes', async ({
  page,
}) => {
  await openTool(page, 'compress');
  const file = await palette(page);
  await page.locator('input[type=file]').setInputFiles(file);
  await sourceReady(page, 'compress');
  await page.evaluate(() => {
    const original = HTMLCanvasElement.prototype.toBlob;
    HTMLCanvasElement.prototype.toBlob = function (callback, type, quality) {
      original.call(
        this,
        (blob) =>
          callback(blob ? new Blob([blob, new Uint8Array(10000)], { type: blob.type }) : null),
        type,
        quality,
      );
    };
  });
  await chooseOrientation(page, 'Rotate right 90°');
  await expect(page.getByText('Rotation applied.', { exact: false })).toBeVisible();
  await expect(page.getByRole('link', { name: 'Download original', exact: true })).toHaveCount(0);
  const result = await downloadImage(page, 'Download rotated image');
  expect(result.bytes.length).toBeGreaterThan(file.buffer.length);
  expect(await corners(page, result.bytes)).toMatchObject({ width: 60, height: 80 });
  await chooseOrientation(page, 'Restore orientation');
  const original = await downloadImage(page, 'Download original');
  expect(original.bytes).toEqual(file.buffer);
});

test('late rotation focus does not interrupt entering resize dimensions', async ({ page }) => {
  await openTool(page, 'resize');
  await page.locator('input[type=file]').setInputFiles(await palette(page));
  await sourceReady(page, 'resize');
  await page.evaluate(() => {
    const nativeFrame = window.requestAnimationFrame.bind(window);
    const state = window as Window & { releaseRotationFocus?: () => void };
    window.requestAnimationFrame = (callback) => {
      // Hold just the app's focus restoration, leaving rendering and Playwright frames live.
      if (callback.toString().includes('data-input-rotation')) {
        state.releaseRotationFocus = () => callback(performance.now());
        return nativeFrame(() => {});
      }
      return nativeFrame(callback);
    };
  });
  await chooseOrientation(page, 'Rotate right 90°');
  await page.waitForFunction(
    () =>
      typeof (window as Window & { releaseRotationFocus?: () => void }).releaseRotationFocus ===
      'function',
  );
  const width = page.getByRole('textbox', { name: 'Width', exact: true });
  await width.focus();
  await page.evaluate(() =>
    (window as Window & { releaseRotationFocus?: () => void }).releaseRotationFocus?.(),
  );
  await expect(width).toBeFocused();
  await width.fill('30');
  await expect(width).toHaveValue('30');
  await expect(page.getByRole('textbox', { name: 'Height', exact: true })).toHaveValue('40');
  await page.getByRole('button', { name: 'Resize image', exact: true }).click();
  const output = await downloadImage(page, 'Download resized image');
  expect(await corners(page, output.bytes)).toMatchObject({ width: 30, height: 40 });
});
