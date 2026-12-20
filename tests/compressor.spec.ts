import { expect, test } from '@playwright/test';
import { Buffer } from 'node:buffer';
import { readFile } from 'node:fs/promises';
import process from 'node:process';

import { fixture, pngChunk, downloadImage, inspectDownload } from './image-fixtures';

test.beforeEach(async ({ page }) => {
  await page.goto('/compress-image/');
  await expect(page.getByRole('button', { name: /^Select images?$/ })).toBeEnabled();
});

test('compresses JPEG, compares previews, downloads correct bytes and dimensions without upload', async ({
  page,
}) => {
  const requests: string[] = [];
  page.on('request', (request) => requests.push(`${request.method()} ${request.url()}`));
  const file = await fixture(page);
  await page.locator('input[type=file]').setInputFiles(file);
  await expect(
    page.getByRole('link', { name: 'Download compressed image', exact: true }),
  ).toBeVisible();
  await expect(page.getByRole('status', { name: 'Compression status' })).toContainText('smaller');
  await expect(page.getByRole('img', { name: 'Compressed image preview' })).toBeVisible();
  const comparison = page.getByRole('slider', { name: 'Image comparison' });
  await expect(comparison).toHaveAttribute('aria-valuenow', '50');
  await comparison.focus();
  await comparison.press('Home');
  await expect(comparison).toHaveAttribute('aria-valuenow', '0');
  await comparison.press('End');
  await expect(comparison).toHaveAttribute('aria-valuenow', '100');
  await comparison.press('ArrowLeft');
  await expect(comparison).toHaveAttribute('aria-valuenow', '99');
  const result = await downloadImage(page, 'Download compressed image');
  expect(result.name).toBe('holiday.photo-compressed.jpg');
  expect(result.bytes.length).toBeLessThan(file.buffer.length);
  expect(result.bytes.subarray(0, 2)).toEqual(Buffer.from([0xff, 0xd8]));
  expect(await inspectDownload(page, result.bytes, 'image/jpeg')).toMatchObject({
    width: 640,
    height: 480,
  });
  expect(
    requests.filter(
      (request) =>
        !request.startsWith('GET http://127.0.0.1:4333/') && !request.startsWith('GET blob:'),
    ),
  ).toEqual([]);
});

test('recompresses after a keyboard quality change and invalidates the old download', async ({
  page,
}) => {
  await page.locator('input[type=file]').setInputFiles(await fixture(page));
  await expect(page.getByRole('link', { name: 'Download compressed image' })).toBeVisible();
  const first = await downloadImage(page, 'Download compressed image');
  const slider = page.getByRole('slider', { name: 'Quality' });
  await slider.focus();
  await slider.press('Home');
  await expect(slider).toHaveValue('10');
  await expect(page.getByRole('link', { name: 'Download compressed image' })).toHaveCount(0);
  await page.getByRole('button', { name: 'Compress image', exact: true }).click();
  await expect(page.getByRole('link', { name: 'Download compressed image' })).toBeVisible();
  const second = await downloadImage(page, 'Download compressed image');
  expect(second.bytes.length).toBeLessThan(first.bytes.length);
});

test('keeps PNG transparency and removes a large metadata chunk', async ({ page }) => {
  const file = await fixture(page, 'image/png');
  const metadata = pngChunk('tEXt', Buffer.from(`Comment\0${'test metadata '.repeat(6000)}`));
  file.buffer = Buffer.concat([file.buffer.subarray(0, 33), metadata, file.buffer.subarray(33)]);
  await page.locator('input[type=file]').setInputFiles(file);
  await expect(page.getByText('PNG keeps its original quality.', { exact: true })).toBeVisible();
  await expect(page.getByRole('slider', { name: 'Quality' })).toHaveCount(0);
  await expect(page.getByRole('link', { name: 'Download compressed image' })).toBeVisible();
  const result = await downloadImage(page, 'Download compressed image');
  expect(result.bytes.length).toBeLessThan(file.buffer.length);
  expect(result.bytes.includes(Buffer.from('test metadata'))).toBe(false);
  expect(await inspectDownload(page, result.bytes, 'image/png')).toEqual({
    width: 640,
    height: 480,
    alpha: 0,
  });
});

test('never offers a larger PNG as compressed and original download is byte-identical', async ({
  page,
}) => {
  const file = await fixture(page, 'image/png', 1, 1);
  await page.locator('input[type=file]').setInputFiles(file);
  await expect(page.getByRole('link', { name: 'Download original', exact: true })).toBeVisible();
  await expect(page.getByRole('status', { name: 'Compression status' })).toContainText(
    'No smaller file',
  );
  await expect(page.getByRole('link', { name: 'Download compressed image' })).toHaveCount(0);
  expect((await downloadImage(page, 'Download original')).bytes).toEqual(file.buffer);
});

test('compresses WebP in its original format or clearly reports unsupported encoding', async ({
  page,
}) => {
  let file = await fixture(page, 'image/webp');
  // Safari versions without a WebP encoder still need an actual WebP input.
  if (file.mimeType !== 'image/webp') {
    file = {
      name: 'small.webp',
      mimeType: 'image/webp',
      buffer: Buffer.from(
        'UklGRiIAAABXRUJQVlA4IBYAAAAwAQCdASoBAAEAAUAmJaQAA3AA/v89WAAAAA==',
        'base64',
      ),
    };
  }
  await page.locator('input[type=file]').setInputFiles(file);
  await expect(page.getByRole('status', { name: 'Compression status' })).not.toContainText(
    'Compressing',
  );
  await expect
    .poll(
      async () =>
        (await page.getByRole('link', { name: /Download/ }).count()) +
        (await page.getByRole('alert').count()),
    )
    .toBeGreaterThan(0);
  if (await page.getByRole('alert').count()) {
    await expect(page.getByRole('alert')).toContainText('cannot encode WebP');
  } else if (await page.getByRole('link', { name: 'Download compressed image' }).count()) {
    const result = await downloadImage(page, 'Download compressed image');
    expect(result.bytes.subarray(0, 4).toString()).toBe('RIFF');
    expect(result.bytes.subarray(8, 12).toString()).toBe('WEBP');
    expect(result.name).toMatch(/\.webp$/);
    expect(result.bytes.length).toBeLessThan(file.buffer.length);
  } else {
    expect((await downloadImage(page, 'Download original')).bytes).toEqual(file.buffer);
  }
});

test('respects EXIF orientation and strips EXIF from a smaller JPEG', async ({ page }) => {
  const file = await fixture(page, 'image/jpeg', 120, 80);
  const exif = Buffer.from([
    0xff, 0xe1, 0, 34, 69, 120, 105, 102, 0, 0, 73, 73, 42, 0, 8, 0, 0, 0, 1, 0, 0x12, 1, 3, 0, 1,
    0, 0, 0, 6, 0, 0, 0, 0, 0, 0, 0,
  ]);
  file.buffer = Buffer.concat([file.buffer.subarray(0, 2), exif, file.buffer.subarray(2)]);
  await page.locator('input[type=file]').setInputFiles(file);
  await expect(page.getByRole('link', { name: 'Download compressed image' })).toBeVisible();
  await expect(page.getByText(/80 × 120 px/)).toBeVisible();
  const result = await downloadImage(page, 'Download compressed image');
  expect(result.bytes.includes(Buffer.from('Exif\0\0'))).toBe(false);
  expect(await inspectDownload(page, result.bytes, 'image/jpeg')).toMatchObject({
    width: 80,
    height: 120,
  });
});

test('rejects fake formats, empty files, corrupt JPEG and excessive bytes then recovers', async ({
  page,
}) => {
  const cases = [
    {
      name: 'fake.jpg',
      mimeType: 'image/jpeg',
      buffer: Buffer.from('<svg></svg>'),
      message: 'not a supported image',
    },
    { name: 'empty.png', mimeType: 'image/png', buffer: Buffer.alloc(0), message: 'file is empty' },
    {
      name: 'corrupt.jpg',
      mimeType: 'image/jpeg',
      buffer: Buffer.from([0xff, 0xd8, 0xff, 0xe1, 0xff, 0xff]),
      message: 'damaged or incomplete',
    },
    {
      name: 'large.jpg',
      mimeType: 'image/jpeg',
      buffer: Buffer.alloc(25 * 1024 * 1024 + 1),
      message: 'exceeds 25 MiB',
    },
  ];
  for (const { message, ...file } of cases) {
    await page.locator('input[type=file]').setInputFiles(file);
    await expect(page.getByRole('alert')).toContainText(message);
    await expect(page.getByRole('link', { name: /Download/ })).toHaveCount(0);
  }
  await page.locator('input[type=file]').setInputFiles(await fixture(page));
  await expect(page.getByRole('link', { name: 'Download compressed image' })).toBeVisible();
  await expect(page.getByRole('alert')).toHaveCount(0);
});

test('rejects oversized dimensions before decoding and animated PNG/WebP without flattening', async ({
  page,
}) => {
  const png = await fixture(page, 'image/png', 2, 2);
  const huge = Buffer.from(png.buffer);
  huge.writeUInt32BE(50000, 16);
  await page.locator('input[type=file]').setInputFiles({ ...png, buffer: huge });
  await expect(page.getByRole('alert')).toContainText('64 megapixels');
  const highDepth = Buffer.from(png.buffer);
  highDepth[24] = 16;
  await page.locator('input[type=file]').setInputFiles({ ...png, buffer: highDepth });
  await expect(page.getByRole('alert')).toContainText('16-bit PNG');
  const animatedPng = Buffer.concat([
    png.buffer.subarray(0, 33),
    pngChunk('acTL', Buffer.from([0, 0, 0, 2, 0, 0, 0, 0])),
    png.buffer.subarray(33),
  ]);
  await page.locator('input[type=file]').setInputFiles({ ...png, buffer: animatedPng });
  await expect(page.getByRole('alert')).toContainText('Animated PNG');
  const animatedWebp = Buffer.from(
    '524946461600000057454250565038580a00000002000000010000010000',
    'hex',
  );
  await page
    .locator('input[type=file]')
    .setInputFiles({ name: 'animated.webp', mimeType: 'image/webp', buffer: animatedWebp });
  await expect(page.getByRole('alert')).toContainText('Animated WebP');
});

test('supports dropping a file, and a multi-file drop opens the batch list', async ({ page }) => {
  const file = await fixture(page);
  const transfer = await page.evaluateHandle(
    ({ bytes }) => {
      const data = new DataTransfer();
      data.items.add(new File([new Uint8Array(bytes)], 'dropped.jpg', { type: 'image/jpeg' }));
      return data;
    },
    { bytes: Array.from(file.buffer) },
  );
  await page
    .getByRole('button', { name: /^Select images?$/ })
    .dispatchEvent('drop', { dataTransfer: transfer });
  await expect(page.getByRole('link', { name: 'Download compressed image' })).toBeVisible();
  await page.evaluate(
    (data) => data.items.add(new File(['x'], 'second.jpg', { type: 'image/jpeg' })),
    transfer,
  );
  await page
    .getByRole('button', { name: 'Reset', exact: true })
    .dispatchEvent('drop', { dataTransfer: transfer });
  await expect(page.getByRole('heading', { name: '2 images selected' })).toBeVisible();
  await expect(page.getByRole('link', { name: 'Download compressed image' })).toHaveCount(0);
});

test('reset and selecting the same file again work; stale asynchronous results cannot return', async ({
  page,
}) => {
  const file = await fixture(page);
  await page.evaluate(() => {
    const encode = HTMLCanvasElement.prototype.toBlob;
    HTMLCanvasElement.prototype.toBlob = function (callback, type, quality) {
      encode.call(this, (blob) => setTimeout(() => callback(blob), 300), type, quality);
    };
  });
  await page.locator('input[type=file]').setInputFiles(file);
  await expect(page.getByRole('button', { name: 'Compressing…', exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'Reset', exact: true }).click();
  await expect(page.getByRole('button', { name: /^Select images?$/ })).toBeFocused();
  await page.locator('input[type=file]').setInputFiles({ ...file, name: 'second.jpg' });
  await expect(page.getByRole('link', { name: 'Download compressed image' })).toBeVisible();
  await expect(
    page
      .getByRole('group', { name: 'Source image', exact: true })
      .getByText('second.jpg', { exact: true }),
  ).toBeVisible();
  expect((await downloadImage(page, 'Download compressed image')).name).toBe(
    'second-compressed.jpg',
  );
  await page.getByRole('button', { name: 'Reset', exact: true }).click();
  await page.locator('input[type=file]').setInputFiles(file);
  await expect(page.getByRole('link', { name: 'Download compressed image' })).toBeVisible();
});

test('reports unavailable encoder instead of giving a fake PNG download', async ({ page }) => {
  const file = await fixture(page);
  await page.evaluate(() => {
    const encode = HTMLCanvasElement.prototype.toBlob;
    HTMLCanvasElement.prototype.toBlob = function (callback) {
      encode.call(this, callback, 'image/png');
    };
  });
  await page.locator('input[type=file]').setInputFiles(file);
  await expect(page.getByRole('alert')).toContainText('cannot encode JPG');
  await expect(page.getByRole('link', { name: /Download/ })).toHaveCount(0);
});

test('layout fits 320px, desktop and 200% equivalent zoom; page has no runtime errors', async ({
  page,
}, testInfo) => {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await page.locator('input[type=file]').setInputFiles(await fixture(page));
  await expect(page.getByRole('link', { name: 'Download compressed image' })).toBeVisible();
  for (const width of [320, 390, 640, 1280]) {
    await page.setViewportSize({ width, height: 900 });
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth),
    ).toBe(true);
    await expect(page.getByRole('link', { name: 'Download compressed image' })).toBeVisible();
  }
  await page.screenshot({ path: testInfo.outputPath('desktop-result.png'), fullPage: true });
  await page.setViewportSize({ width: 390, height: 844 });
  await page.screenshot({ path: testInfo.outputPath('mobile-result.png'), fullPage: true });
  expect(errors).toEqual([]);
});

test('all routes remain readable and tool workspaces are available', async ({ page }) => {
  for (const route of [
    '/',
    '/tools/',
    '/compress-image/',
    '/convert-image/',
    '/resize-image/',
    '/crop-image/',
    '/404.html',
  ]) {
    const response = await page.goto(route);
    expect([200, 304]).toContain(response?.status());
    await expect(page.locator('h1')).toHaveCount(1);
    if (route.endsWith('-image/')) {
      await expect(page.locator('meta[name=robots][content=noindex]')).toHaveCount(0);
      await expect(page.getByRole('button', { name: /^Select images?$/ })).toBeEnabled();
    }
  }
});

test('releases original/result URLs and bitmap resources on change and reset', async ({ page }) => {
  const tracking = await page.evaluateHandle(() => {
    const stats = { active: new Set<string>(), closed: 0 };
    const create = URL.createObjectURL.bind(URL);
    const revoke = URL.revokeObjectURL.bind(URL);
    const close = ImageBitmap.prototype.close;
    URL.createObjectURL = (blob) => {
      const url = create(blob);
      stats.active.add(url);
      return url;
    };
    URL.revokeObjectURL = (url) => {
      stats.active.delete(url);
      revoke(url);
    };
    ImageBitmap.prototype.close = function () {
      stats.closed++;
      close.call(this);
    };
    return stats;
  });
  const file = await fixture(page);
  await page.locator('input[type=file]').setInputFiles(file);
  await expect(page.getByRole('link', { name: 'Download compressed image' })).toBeVisible();
  expect(await tracking.evaluate((stats) => stats.active.size)).toBe(2);
  await page.locator('input[type=file]').setInputFiles({ ...file, name: 'replacement.jpg' });
  await expect(page.getByRole('link', { name: 'Download compressed image' })).toBeVisible();
  expect(await tracking.evaluate((stats) => stats.active.size)).toBe(2);
  expect(await tracking.evaluate((stats) => stats.closed)).toBe(1);
  await page.getByRole('button', { name: 'Reset', exact: true }).click();
  expect(await tracking.evaluate((stats) => stats.active.size)).toBe(0);
  expect(await tracking.evaluate((stats) => stats.closed)).toBe(2);
});

test('handles a 48-megapixel image with bounded previews and rejects images over 64 MP', async ({
  page,
}) => {
  // Native 48 MP decode/encode needs more time on shared CI CPUs, especially WebKit.
  test.setTimeout(90_000);
  const file = await page.evaluate(async () => {
    const canvas = document.createElement('canvas');
    canvas.width = 8000;
    canvas.height = 6000;
    const context = canvas.getContext('2d')!;
    context.fillStyle = '#346fad';
    context.fillRect(0, 0, 8000, 6000);
    context.fillStyle = '#dfac31';
    context.fillRect(0, 0, 2000, 2000);
    const blob = await new Promise<Blob>((resolve) =>
      canvas.toBlob((result) => resolve(result!), 'image/jpeg', 1),
    );
    canvas.width = canvas.height = 0;
    return Array.from(new Uint8Array(await blob.arrayBuffer()));
  });
  await page
    .locator('input[type=file]')
    .setInputFiles({ name: '48mp.jpg', mimeType: 'image/jpeg', buffer: Buffer.from(file) });
  await expect(
    page.getByRole('link', { name: /Download (compressed image|original)/ }),
  ).toBeVisible({ timeout: 45_000 });
  await expect(page.getByText(/8,000 × 6,000 px/)).toBeVisible();
  const preview = page.getByRole('img', { name: /image preview/ }).first();
  await expect(preview).toBeVisible();
  const previewSize = await preview.evaluate((element) => ({
    width: (element as HTMLImageElement).naturalWidth,
    height: (element as HTMLImageElement).naturalHeight,
  }));
  expect(Math.max(previewSize.width, previewSize.height)).toBeLessThanOrEqual(1200);
  const link = page.getByRole('link', { name: /Download (compressed image|original)/ });
  const filename = (await link.textContent())!.trim();
  const result = await downloadImage(page, filename);
  expect(await inspectDownload(page, result.bytes, 'image/jpeg')).toMatchObject({
    width: 8000,
    height: 6000,
  });
  const png = await fixture(page, 'image/png', 1, 1);
  png.buffer.writeUInt32BE(8000, 16);
  png.buffer.writeUInt32BE(8001, 20);
  await page.locator('input[type=file]').setInputFiles(png);
  await expect(page.getByRole('alert')).toContainText('64 megapixels');
});

test('available tools are indexed and included in the sitemap', async ({ page, request }) => {
  await expect(page.getByText('Ready for testing', { exact: true })).toHaveCount(0);
  await expect(page.locator('meta[name=robots][content=noindex]')).toHaveCount(0);
  const sitemap = await request.get('/sitemap-0.xml');
  const content = await sitemap.text();
  expect(content).toContain('/compress-image/');
  expect(content).toContain('/convert-image/');
  expect(content).toContain('/resize-image/');
  expect(content).toContain('/crop-image/');
});

test('local high-resolution photo compresses at original dimensions', async ({ page }) => {
  test.skip(
    !process.env.IMAGEFOLD_TEST_PHOTO,
    'Set IMAGEFOLD_TEST_PHOTO to run the private local-file regression.',
  );
  await page.locator('input[type=file]').setInputFiles(process.env.IMAGEFOLD_TEST_PHOTO!);
  await expect(
    page.getByRole('link', { name: 'Download compressed image', exact: true }),
  ).toBeVisible();
  await expect(page.getByRole('alert')).toHaveCount(0);
  const result = await downloadImage(page, 'Download compressed image');
  const original = await readFile(process.env.IMAGEFOLD_TEST_PHOTO!);
  expect(result.bytes.length).toBeLessThan(original.length);
  const dimensions = await inspectDownload(page, result.bytes, 'image/jpeg');
  expect([dimensions.width, dimensions.height].sort((a, b) => a - b)).toEqual([4284, 5712]);
  const image = page.getByRole('img', { name: 'Compressed image preview' });
  const edge = await image.evaluate((element) =>
    Math.max(
      (element as HTMLImageElement).naturalWidth,
      (element as HTMLImageElement).naturalHeight,
    ),
  );
  expect(edge).toBeLessThanOrEqual(1200);
  console.log(
    `Local photo: ${original.length} → ${result.bytes.length} bytes; output ${dimensions.width} × ${dimensions.height}`,
  );
  await page.getByRole('button', { name: 'Reset', exact: true }).click();
  await expect(page.getByRole('button', { name: /^Select images?$/ })).toBeFocused();
});

test('comparison divider follows pointer dragging, clamps at edges and supports touch taps', async ({
  page,
  browser,
  browserName,
}) => {
  await page.locator('input[type=file]').setInputFiles(await fixture(page));
  const divider = page.getByRole('slider', { name: 'Image comparison' });
  await expect(divider).toBeVisible();
  await divider.scrollIntoViewIfNeeded();
  const bounds = (await divider.boundingBox())!;
  await page.mouse.move(bounds.x + bounds.width / 2, bounds.y + bounds.height / 2);
  await page.mouse.down();
  await page.mouse.move(bounds.x + bounds.width * 0.25, bounds.y + bounds.height / 2, { steps: 5 });
  await expect(divider).toHaveAttribute('aria-valuenow', '25');
  await page.mouse.move(bounds.x - 20, bounds.y + bounds.height / 2);
  await expect(divider).toHaveAttribute('aria-valuenow', '0');
  await page.mouse.move(bounds.x + bounds.width + 20, bounds.y + bounds.height / 2);
  await expect(divider).toHaveAttribute('aria-valuenow', '100');
  await page.mouse.up();
  await divider.press('Shift+ArrowLeft');
  await expect(divider).toHaveAttribute('aria-valuenow', '90');
  await page.getByRole('slider', { name: 'Quality' }).fill('50');
  await expect(divider).toHaveCount(0);
  await page.getByRole('button', { name: 'Compress image', exact: true }).click();
  await expect(page.getByRole('slider', { name: 'Image comparison' })).toHaveAttribute(
    'aria-valuenow',
    '50',
  );

  // Firefox's mobile emulation is unavailable; touch input runs on Chromium and WebKit.
  if (browserName === 'firefox') return;
  const context = await browser.newContext({
    viewport: { width: 390, height: 844 },
    hasTouch: true,
    isMobile: true,
  });
  try {
    const mobile = await context.newPage();
    await mobile.goto('/compress-image/');
    await expect(mobile.getByRole('button', { name: /^Select images?$/ })).toBeEnabled();
    await mobile.locator('input[type=file]').setInputFiles(await fixture(mobile));
    const touchDivider = mobile.getByRole('slider', { name: 'Image comparison' });
    await expect(touchDivider).toBeVisible();
    await touchDivider.scrollIntoViewIfNeeded();
    const touchBounds = (await touchDivider.boundingBox())!;
    await mobile.touchscreen.tap(
      touchBounds.x + touchBounds.width * 0.25,
      touchBounds.y + touchBounds.height / 2,
    );
    await expect(touchDivider).toHaveAttribute('aria-valuenow', '25');
    await mobile.touchscreen.tap(
      touchBounds.x + touchBounds.width * 0.75,
      touchBounds.y + touchBounds.height / 2,
    );
    await expect(touchDivider).toHaveAttribute('aria-valuenow', '75');
    // The strip around the divider must not hand a drag to page scrolling.
    await expect(mobile.getByTestId('comparison-handle')).toHaveCSS('touch-action', 'none');
    if (browserName === 'chromium') {
      // A real thumb drifts down a little before it moves sideways. With pan-y alone the
      // browser took that drag as a scroll and the divider stopped after a few pixels.
      const cdp = await context.newCDPSession(mobile);
      const value = async () => Number(await touchDivider.getAttribute('aria-valuenow'));
      const at = (share: number) => touchBounds.x + touchBounds.width * share;
      const touch = (type: 'touchStart' | 'touchMove' | 'touchEnd', x?: number, y = 0) =>
        cdp.send('Input.dispatchTouchEvent', {
          type,
          touchPoints: x === undefined ? [] : [{ x, y: touchBounds.y + y }],
        });
      const middle = touchBounds.height / 2;
      // From the divider (75%), drifting 14 px down first.
      await touch('touchStart', at(0.75), middle);
      await touch('touchMove', at(0.75) - 2, middle + 6);
      await touch('touchMove', at(0.75) - 4, middle + 12);
      for (let step = 1; step <= 10; step++)
        await touch('touchMove', at(0.75) - 4 - step * touchBounds.width * 0.05, middle + 14);
      await touch('touchEnd');
      expect(await value()).toBeLessThanOrEqual(26);
      // Away from the divider, a mostly sideways drag with some wobble still moves it.
      await touch('touchStart', at(0.6), middle);
      await touch('touchMove', at(0.6) + 8, middle + 5);
      for (let step = 1; step <= 10; step++)
        await touch('touchMove', at(0.6) + 8 + step * touchBounds.width * 0.02, middle + 9);
      await touch('touchEnd');
      expect(await value()).toBeGreaterThanOrEqual(78);
      // A vertical swipe on the image scrolls the page and leaves the divider alone.
      const before = await value();
      const scrollBefore = await mobile.evaluate(() => window.scrollY);
      await touch('touchStart', at(0.3), middle + 60);
      for (let step = 1; step <= 10; step++)
        await touch('touchMove', at(0.3) + step * 0.5, middle + 60 - step * 12);
      await touch('touchEnd');
      expect(await value()).toBe(before);
      await expect.poll(() => mobile.evaluate(() => window.scrollY)).toBeGreaterThan(scrollBefore);
    }
    expect(
      await mobile.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth),
    ).toBe(true);
  } finally {
    await context.close();
  }
});

test('Portuguese compressor answers how to compact an image first', async ({ page }) => {
  await page.goto('/pt-br/compress-image/');
  await expect(page.locator('#tool-faq ~ * summary').first()).toHaveText(
    'Como compactar uma imagem?',
  );
});
