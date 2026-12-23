import { expect, test, type Page } from '@playwright/test';
import { Buffer } from 'node:buffer';
import { fixture, downloadImage, inspectDownload } from './image-fixtures';

test.beforeEach(async ({ page }) => {
  await page.goto('/rotate-image/');
  await page.locator('astro-island[ssr]').waitFor({ state: 'detached' });
  await expect(page.getByRole('button', { name: 'Select image', exact: true })).toBeEnabled();
});

async function readPixels(page: Page, bytes: Buffer) {
  return page.evaluate(async (data) => {
    const bitmap = await createImageBitmap(new Blob([new Uint8Array(data)]));
    const canvas = document.createElement('canvas');
    canvas.width = bitmap.width;
    canvas.height = bitmap.height;
    const ctx = canvas.getContext('2d')!;
    ctx.drawImage(bitmap, 0, 0);
    bitmap.close();
    return {
      width: canvas.width,
      height: canvas.height,
      data: Array.from(ctx.getImageData(0, 0, canvas.width, canvas.height).data),
    };
  }, Array.from(bytes));
}

type Action = 'right' | 'left' | 'half' | 'horizontal' | 'vertical';
const labels: Record<Action, string> = {
  right: 'Rotate right 90 degrees',
  left: 'Rotate left 90 degrees',
  half: 'Rotate 180 degrees',
  horizontal: 'Flip horizontally',
  vertical: 'Flip vertically',
};

// Independent pixel-index oracle: physically move each source pixel for each user action.
function expectedPixels(
  input: { width: number; height: number; data: number[] },
  actions: Action[],
) {
  let { width, height, data } = input;
  for (const action of actions) {
    const w = action === 'left' || action === 'right' ? height : width;
    const h = action === 'left' || action === 'right' ? width : height;
    const next = new Array<number>(data.length);
    for (let y = 0; y < height; y++)
      for (let x = 0; x < width; x++) {
        const [nx, ny] =
          action === 'right'
            ? [height - 1 - y, x]
            : action === 'left'
              ? [y, width - 1 - x]
              : action === 'half'
                ? [width - 1 - x, height - 1 - y]
                : action === 'horizontal'
                  ? [width - 1 - x, y]
                  : [x, height - 1 - y];
        for (let c = 0; c < 4; c++) next[(ny! * w + nx!) * 4 + c] = data[(y * width + x) * 4 + c]!;
      }
    width = w;
    height = h;
    data = next;
  }
  return { width, height, data };
}

const sequences: Action[][] = [
  ['right'],
  ['left'],
  ['half'],
  ['horizontal'],
  ['vertical'],
  ['right', 'horizontal'],
  ['right', 'vertical'],
  ['horizontal', 'right'],
  ['vertical', 'left'],
  ['left', 'horizontal', 'half'],
  ['horizontal', 'vertical', 'right'],
];
for (const sequence of sequences) {
  test(`PNG pixels, alpha and preview match ${sequence.join(' then ')}`, async ({ page }) => {
    const file = await fixture(page, 'image/png', 17, 11, true);
    const source = await readPixels(page, file.buffer);
    const requests: string[] = [];
    page.on('request', (request) => {
      if (request.method() !== 'GET') requests.push(request.url());
    });
    await page.locator('input[type=file]').setInputFiles(file);
    for (const action of sequence)
      await page.getByRole('button', { name: labels[action], exact: true }).click();
    const expected = expectedPixels(source, sequence);
    await expect(page.getByRole('img', { name: 'Rotation preview', exact: true })).toHaveAttribute(
      'viewBox',
      `0 0 ${expected.width} ${expected.height}`,
    );
    await page.getByRole('button', { name: 'Apply changes', exact: true }).click();
    await expect(page.getByRole('link', { name: 'Download rotated image' })).toBeFocused();
    const output = await downloadImage(page, 'Download rotated image');
    expect(output.name).toBe('transparent-rotated.png');
    expect(await readPixels(page, output.bytes)).toEqual(expected);
    expect(requests).toEqual([]);
  });
}

for (const format of ['image/jpeg', 'image/webp']) {
  test(`keeps ${format} or explicitly reports an unsupported encoder`, async ({ page }) => {
    let file = await fixture(page, format, 120, 80, format === 'image/webp');
    const supported = file.mimeType === format;
    if (!supported)
      file = {
        name: 'small.webp',
        mimeType: format,
        buffer: Buffer.from(
          'UklGRiIAAABXRUJQVlA4IBYAAAAwAQCdASoBAAEAAUAmJaQAA3AA/v89WAAAAA==',
          'base64',
        ),
      };
    await page.locator('input[type=file]').setInputFiles(file);
    await expect(page.getByRole('slider', { name: 'Quality' })).toHaveValue('90');
    await page.getByRole('button', { name: labels.right }).click();
    await page.getByRole('button', { name: 'Apply changes', exact: true }).click();
    if (!supported) {
      await expect(page.getByRole('alert')).toContainText('cannot encode WebP');
      await expect(page.getByRole('link', { name: 'Download rotated image' })).toHaveCount(0);
      return;
    }
    const output = await downloadImage(page, 'Download rotated image');
    expect(await inspectDownload(page, output.bytes, format)).toMatchObject({
      width: 80,
      height: 120,
    });
    expect(output.name).toMatch(format === 'image/jpeg' ? /-rotated\.jpg$/ : /-rotated\.webp$/);
    if (format === 'image/jpeg') {
      expect(output.bytes.subarray(0, 2)).toEqual(Buffer.from([255, 216]));
      expect(output.bytes.includes(Buffer.from('Exif\0\0'))).toBe(false);
    } else {
      expect(output.bytes.subarray(0, 4).toString()).toBe('RIFF');
      expect(output.bytes.subarray(8, 12).toString()).toBe('WEBP');
    }
    await page.getByRole('slider', { name: 'Quality' }).focus();
    await page.keyboard.press('ArrowLeft');
    await expect(page.getByRole('link', { name: 'Download rotated image' })).toHaveCount(0);
    await expect(page.getByRole('button', { name: 'Apply changes', exact: true })).toBeEnabled();
  });
}

test('canceling transforms restores original and reset changes keeps the selected file', async ({
  page,
}) => {
  await page.locator('input[type=file]').setInputFiles(await fixture(page, 'image/png', 100, 60));
  const apply = page.getByRole('button', { name: 'Apply changes', exact: true });
  await expect(apply).toBeDisabled();
  for (let i = 0; i < 4; i++) await page.getByRole('button', { name: labels.right }).click();
  await expect(apply).toBeDisabled();
  await page.getByRole('button', { name: labels.horizontal }).click();
  await page.getByRole('button', { name: labels.horizontal }).click();
  await expect(apply).toBeDisabled();
  for (const action of ['half', 'horizontal', 'vertical'] as const)
    await page.getByRole('button', { name: labels[action] }).click();
  await expect(apply).toBeDisabled();
  await page.getByRole('button', { name: labels.left }).click();
  await page.getByRole('button', { name: 'Reset changes', exact: true }).click();
  await expect(apply).toBeDisabled();
  await expect(page.getByRole('group', { name: 'Source image' })).toContainText('transparent.png');
});

test('applies EXIF orientation before rotation and strips EXIF', async ({ page }) => {
  const file = await fixture(page, 'image/jpeg', 120, 80);
  const exif = Buffer.from([
    0xff, 0xe1, 0, 34, 69, 120, 105, 102, 0, 0, 73, 73, 42, 0, 8, 0, 0, 0, 1, 0, 0x12, 1, 3, 0, 1,
    0, 0, 0, 6, 0, 0, 0, 0, 0, 0, 0,
  ]);
  file.buffer = Buffer.concat([file.buffer.subarray(0, 2), exif, file.buffer.subarray(2)]);
  await page.locator('input[type=file]').setInputFiles(file);
  await expect(page.getByRole('group', { name: 'Source image' })).toContainText('80 × 120');
  await page.getByRole('button', { name: labels.right }).click();
  await page.getByRole('button', { name: 'Apply changes', exact: true }).click();
  const output = await downloadImage(page, 'Download rotated image');
  expect(await inspectDownload(page, output.bytes, 'image/jpeg')).toMatchObject({
    width: 120,
    height: 80,
  });
  expect(output.bytes.includes(Buffer.from('Exif\0\0'))).toBe(false);
});

test('invalid files recover and keyboard controls work at 320px', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 800 });
  await page
    .locator('input[type=file]')
    .setInputFiles({ name: 'fake.jpg', mimeType: 'image/jpeg', buffer: Buffer.from('<svg/>') });
  await expect(page.getByRole('alert')).toContainText('not a supported image');
  await page.locator('input[type=file]').setInputFiles(await fixture(page, 'image/png', 130, 70));
  await expect(page.getByRole('alert')).toHaveCount(0);
  const right = page.getByRole('button', { name: labels.right });
  await right.focus();
  await page.keyboard.press('Enter');
  await expect(page.getByRole('img', { name: 'Rotation preview' })).toHaveAttribute(
    'viewBox',
    '0 0 70 130',
  );
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  await page.getByRole('button', { name: 'Apply changes', exact: true }).click();
  await expect(page.getByRole('link', { name: 'Download rotated image' })).toBeFocused();
  await page.getByRole('button', { name: 'Reset', exact: true }).click();
  await expect(page.getByRole('button', { name: 'Select image', exact: true })).toBeFocused();
});

test('replacement clears transformations and output; multiple files are rejected', async ({
  page,
}) => {
  const first = await fixture(page, 'image/png', 120, 80);
  const next = await fixture(page, 'image/jpeg', 90, 50);
  await page.locator('input[type=file]').setInputFiles(first);
  await page.getByRole('button', { name: labels.right }).click();
  await page.getByRole('button', { name: 'Apply changes', exact: true }).click();
  await expect(page.getByRole('link', { name: 'Download rotated image' })).toBeVisible();
  await page.locator('input[type=file]').setInputFiles(next);
  await expect(page.getByRole('link', { name: 'Download rotated image' })).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'Apply changes', exact: true })).toBeDisabled();
  await expect(page.getByRole('group', { name: 'Source image' })).toContainText('90 × 50');
  await page.evaluate(() => {
    const transfer = new DataTransfer();
    transfer.items.add(new File(['x'], 'one.png'));
    transfer.items.add(new File(['y'], 'two.png'));
    document
      .querySelector('input[type=file]')!
      .parentElement!.dispatchEvent(
        new DragEvent('drop', { bubbles: true, dataTransfer: transfer }),
      );
  });
  await expect(page.getByRole('alert')).toContainText('Choose one image at a time');
  await expect(page.getByRole('group', { name: 'Source image' })).toContainText('90 × 50');
});

test('reset while encoding prevents stale output', async ({ page }) => {
  await page.addInitScript(() => {
    const original = HTMLCanvasElement.prototype.toBlob;
    HTMLCanvasElement.prototype.toBlob = function (callback, type, quality) {
      const encode = () =>
        original.call(
          this,
          (blob) => {
            callback(blob);
            (window as Window & { rotationEncodeFinished?: boolean }).rotationEncodeFinished = true;
          },
          type,
          quality,
        );
      setTimeout(encode, 500);
    };
  });
  await page.reload();
  await page.locator('astro-island[ssr]').waitFor({ state: 'detached' });
  await page.locator('input[type=file]').setInputFiles(await fixture(page, 'image/png', 120, 80));
  await page.evaluate(() => {
    (window as Window & { rotationEncodeFinished?: boolean }).rotationEncodeFinished = false;
  });
  await page.getByRole('button', { name: labels.right }).click();
  await page.getByRole('button', { name: 'Apply changes', exact: true }).click();
  await page.getByRole('button', { name: 'Reset', exact: true }).click();
  await page.waitForFunction(
    () => (window as Window & { rotationEncodeFinished?: boolean }).rotationEncodeFinished,
  );
  await expect(page.getByRole('link', { name: 'Download rotated image' })).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'Select image', exact: true })).toBeVisible();
});

test('large image preview stays bounded while output keeps full dimensions', async ({ page }) => {
  test.setTimeout(90_000);
  const file = await page.evaluate(async () => {
    const canvas = document.createElement('canvas');
    canvas.width = 5000;
    canvas.height = 4000;
    const ctx = canvas.getContext('2d')!;
    ctx.fillStyle = '#1357ac';
    ctx.fillRect(0, 0, 5000, 4000);
    const blob = await new Promise<Blob>((resolve) =>
      canvas.toBlob((blob) => resolve(blob!), 'image/png'),
    );
    return Array.from(new Uint8Array(await blob.arrayBuffer()));
  });
  await page
    .locator('input[type=file]')
    .setInputFiles({ name: 'large.png', mimeType: 'image/png', buffer: Buffer.from(file) });
  const href = await page.locator('svg[aria-label="Rotation preview"] image').getAttribute('href');
  const previewSize = await page.evaluate(async (url) => {
    const bitmap = await createImageBitmap(await fetch(url!).then((r) => r.blob()));
    const size = [bitmap.width, bitmap.height];
    bitmap.close();
    return size;
  }, href);
  expect(Math.max(...previewSize)).toBeLessThanOrEqual(1200);
  await page.getByRole('button', { name: labels.right }).click();
  await page.getByRole('button', { name: 'Apply changes', exact: true }).click();
  await expect(page.getByRole('link', { name: 'Download rotated image' })).toBeVisible({
    timeout: 45_000,
  });
  const output = await downloadImage(page, 'Download rotated image');
  expect(await inspectDownload(page, output.bytes, 'image/png')).toMatchObject({
    width: 4000,
    height: 5000,
  });
});

test('rotate page answers how to rotate a photo first, in Spanish too', async ({ page }) => {
  await page.goto('/es/rotate-image/');
  await expect(page.locator('#tool-faq ~ * summary').first()).toHaveText('¿Cómo girar una foto?');
});

test('Portuguese rotate page leads with mirroring an image', async ({ page }) => {
  await page.goto('/pt-br/rotate-image/');
  await expect(page.locator('h1')).toHaveText('Espelhar imagem, girar e inverter imagem online');
});

test('the rotate page links to the flip guide in its language', async ({ page }) => {
  for (const [path, guide] of [
    ['/rotate-image/', '/blog/flip-or-mirror-a-photo/'],
    ['/es/rotate-image/', '/es/blog/flip-or-mirror-a-photo/'],
  ]) {
    await page.goto(path);
    await expect(page.locator(`a[href="${guide}"]`)).toHaveCount(1);
  }
});
