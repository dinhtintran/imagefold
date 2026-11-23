import { test, expect, type Page } from '@playwright/test';
import { Buffer } from 'node:buffer';
import { fixture, downloadImage, inspectDownload } from './image-fixtures';

const labels = {
  en: {
    pixels: 'By pixels',
    percentage: 'By percentage',
    scale: 'Scale (%)',
    resize: 'Resize image',
    download: 'Download resized image',
    output: 'Output dimensions in pixels',
    select: 'Select image',
  },
  fr: {
    pixels: 'En pixels',
    percentage: 'En pourcentage',
    scale: 'Échelle (%)',
    resize: 'Redimensionner une image',
    download: 'Télécharger l’image redimensionnée',
    output: 'Dimensions de sortie en pixels',
    select: 'Sélectionner une image',
  },
};
async function open(
  page: Page,
  locale: 'en' | 'fr' = 'en',
  width = 641,
  height = 479,
  format = 'image/png',
) {
  await page.goto(`${locale === 'fr' ? '/fr' : ''}/resize-image/`);
  await expect(
    page.getByRole('button', { name: labels[locale].select, exact: true }),
  ).toBeEnabled();
  const file = await fixture(page, format, width, height, format !== 'image/jpeg');
  await page.locator('input[type=file]').setInputFiles(file);
  await page.getByRole('radio', { name: labels[locale].percentage, exact: true }).check();
  return file;
}
async function save(
  page: Page,
  locale: 'en' | 'fr',
  width: number,
  height: number,
  format = 'image/png',
) {
  await page.getByRole('button', { name: labels[locale].resize, exact: true }).click();
  await expect(
    page.getByRole('link', { name: labels[locale].download, exact: true }),
  ).toBeFocused();
  const result = await downloadImage(page, labels[locale].download);
  expect(await inspectDownload(page, result.bytes, format)).toMatchObject({ width, height });
  expect(result.name).toContain(`-${width}x${height}.`);
  return result;
}
for (const locale of ['en', 'fr'] as const) {
  test(`${locale}: 50%, decimals and 200% use source dimensions, not the previous result`, async ({
    page,
  }, info) => {
    // Five resizes and saved files in one test; Firefox on CI has run past the default 30 s.
    test.slow();
    await open(page, locale);
    const uploads: string[] = [],
      errors: string[] = [];
    page.on('request', (r) => {
      if (r.method() !== 'GET') uploads.push(r.url());
    });
    page.on('pageerror', (e) => errors.push(e.message));
    for (const [value, width, height] of [
      ['50', 321, 240],
      ['12,5', 80, 60],
      ['200', 1282, 958],
      ['50.25', 322, 241],
      ['12.50', 80, 60],
    ] as const) {
      await page.getByRole('textbox', { name: labels[locale].scale, exact: true }).fill(value);
      await expect(page.locator('a[download]')).toHaveCount(0);
      await expect(
        page.getByRole('status', { name: labels[locale].output, exact: true }),
      ).toContainText(`${width.toLocaleString(locale)} × ${height.toLocaleString(locale)}`);
      if (value === '200')
        await expect(
          page.getByText(locale === 'fr' ? /Vous agrandissez/ : /You’re enlarging/),
        ).toBeVisible();
      const result = await save(page, locale, width, height);
      expect((await inspectDownload(page, result.bytes, 'image/png')).alpha).toBe(0);
    }
    expect(uploads).toEqual([]);
    expect(errors).toEqual([]);
    await page.setViewportSize({ width: 390, height: 900 });
    await page.screenshot({ path: info.outputPath(`percentage-${locale}.png`), fullPage: true });
  });
  test(`${locale}: invalid percentages and huge targets cannot encode, and a valid value recovers`, async ({
    page,
  }) => {
    await open(page, locale);
    const input = page.getByRole('textbox', { name: labels[locale].scale, exact: true });
    for (const value of [
      '',
      '0',
      '-2',
      '1e2',
      'NaN',
      'Infinity',
      '12.345',
      '1,234',
      '50%',
      '10 0',
      '.',
      '0.00',
      '-0.5',
    ]) {
      await input.fill(value);
      await expect(input).toHaveAttribute('aria-invalid', 'true');
      await expect(
        page.getByRole('button', { name: labels[locale].resize, exact: true }),
      ).toBeDisabled();
      await expect(page.locator('a[download]')).toHaveCount(0);
    }
    await input.fill('3000');
    await expect(
      page.getByText(
        locale === 'fr' ? /Ce pourcentage dépasserait/ : /This percentage would exceed/,
      ),
    ).toBeVisible();
    await input.fill('99999999999999999999999999999');
    await page.setViewportSize({ width: 320, height: 900 });
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(
      true,
    );
    await input.fill('25');
    await expect(input).toHaveAttribute('aria-invalid', 'false');
    await save(page, locale, 160, 120);
  });
}

test('100% exports original PNG pixels and transparency at the same dimensions, with honest re-encoding copy', async ({
  page,
}) => {
  const file = await open(page);
  await expect(
    page.getByText(
      'Same pixel dimensions. Exporting re-encodes the image and may change its file size.',
      { exact: true },
    ),
  ).toBeVisible();
  const result = await save(page, 'en', 641, 479);
  expect(result.bytes.subarray(0, 8).toString('hex')).toBe('89504e470d0a1a0a');
  const changed = await page.evaluate(
    async ({ source, result }) => {
      const render = async (data: number[]) => {
        const b = await createImageBitmap(new Blob([new Uint8Array(data)]));
        const c = document.createElement('canvas');
        c.width = b.width;
        c.height = b.height;
        c.getContext('2d')!.drawImage(b, 0, 0);
        b.close();
        return c.getContext('2d')!.getImageData(0, 0, c.width, c.height).data;
      };
      const a = await render(source),
        b = await render(result);
      let changed = 0;
      for (let i = 0; i < a.length; i++) if (a[i] !== b[i]) changed++;
      return changed;
    },
    { source: Array.from(file.buffer), result: Array.from(result.bytes) },
  );
  expect(changed).toBe(0);
});

for (const format of ['image/jpeg', 'image/webp']) {
  test(`percentage preserves ${format} signature or reports unsupported encoder without switching formats`, async ({
    page,
  }) => {
    await page.goto('/resize-image/');
    await expect(page.getByRole('button', { name: 'Select image', exact: true })).toBeEnabled();
    let file = await fixture(page, format, 120, 80, false);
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
    await page.getByRole('radio', { name: 'By percentage', exact: true }).check();
    await page.getByRole('textbox', { name: 'Scale (%)', exact: true }).fill('200');
    if (!supported) {
      await page.getByRole('button', { name: 'Resize image', exact: true }).click();
      await expect(page.getByRole('alert')).toContainText('cannot encode WebP');
      await expect(page.locator('a[download]')).toHaveCount(0);
      return;
    }
    const result = await save(page, 'en', 240, 160, format);
    expect(
      format === 'image/jpeg'
        ? result.bytes.subarray(0, 2).toString('hex')
        : result.bytes.subarray(0, 4).toString(),
    ).toBe(format === 'image/jpeg' ? 'ffd8' : 'RIFF');
  });
}

test('tiny percentages clamp each side to one pixel and use one rounding rule for odd dimensions', async ({
  page,
}) => {
  await open(page, 'en', 3, 2);
  const input = page.getByRole('textbox', { name: 'Scale (%)', exact: true });
  await input.fill('0.01');
  await save(page, 'en', 1, 1);
  await input.fill('50');
  await save(page, 'en', 2, 1);
});

test('unit switching keeps drafts and invalidates stale downloads; percentages always keep source ratio', async ({
  page,
}) => {
  await open(page, 'en', 640, 480);
  const scale = page.getByRole('textbox', { name: 'Scale (%)', exact: true });
  await page.getByRole('radio', { name: 'By pixels', exact: true }).check();
  await page.getByRole('checkbox', { name: 'Lock aspect ratio', exact: true }).uncheck();
  await page.getByRole('textbox', { name: 'Width', exact: true }).fill('300');
  await page.getByRole('textbox', { name: 'Height', exact: true }).fill('100');
  await page.getByRole('radio', { name: 'By percentage', exact: true }).check();
  await expect(scale).toHaveValue('100');
  await scale.fill('50');
  await save(page, 'en', 320, 240);
  await page.getByRole('radio', { name: 'By pixels', exact: true }).check();
  await expect(page.locator('a[download]')).toHaveCount(0);
  await expect(page.getByRole('textbox', { name: 'Width', exact: true })).toHaveValue('300');
  await expect(page.getByRole('textbox', { name: 'Height', exact: true })).toHaveValue('100');
  await expect(
    page.getByRole('checkbox', { name: 'Lock aspect ratio', exact: true }),
  ).not.toBeChecked();
  await page.getByRole('radio', { name: 'By percentage', exact: true }).check();
  await expect(scale).toHaveValue('50');
  await save(page, 'en', 320, 240);
});

test('inline rotation keeps the percentage but recalculates from oriented source dimensions', async ({
  page,
}) => {
  await open(page, 'en', 120, 80);
  const scale = page.getByRole('textbox', { name: 'Scale (%)', exact: true });
  await scale.fill('50');
  await page.getByRole('button', { name: 'Rotate image', exact: true }).click();
  await page
    .getByRole('group', { name: 'Rotate and flip input' })
    .getByRole('button', { name: 'Rotate right 90°', exact: true })
    .click();
  await expect(
    page.getByRole('status', { name: 'Output dimensions in pixels', exact: true }),
  ).toContainText('40 × 60');
  await expect(scale).toHaveValue('50');
  await save(page, 'en', 40, 60);
  await scale.fill('100');
  await save(page, 'en', 80, 120);
});

test('percentage mode accepts EXIF-oriented JPG at 100% and strips the orientation tag', async ({
  page,
}) => {
  await page.goto('/resize-image/');
  await expect(page.getByRole('button', { name: 'Select image', exact: true })).toBeEnabled();
  const file = await fixture(page, 'image/jpeg', 120, 80);
  const exif = Buffer.from([
    255, 225, 0, 34, 69, 120, 105, 102, 0, 0, 73, 73, 42, 0, 8, 0, 0, 0, 1, 0, 18, 1, 3, 0, 1, 0, 0,
    0, 6, 0, 0, 0, 0, 0, 0, 0,
  ]);
  file.buffer = Buffer.concat([file.buffer.subarray(0, 2), exif, file.buffer.subarray(2)]);
  await page.locator('input[type=file]').setInputFiles(file);
  await page.getByRole('radio', { name: 'By percentage', exact: true }).check();
  const result = await save(page, 'en', 80, 120, 'image/jpeg');
  expect(result.bytes.includes(Buffer.from('Exif\0\0'))).toBe(false);
});

test('percentage radios work from the keyboard and reset clears percentage mode after delayed encoding', async ({
  page,
}) => {
  await open(page, 'en', 640, 480);
  await page.getByRole('radio', { name: 'By pixels', exact: true }).check();
  await page.getByRole('radio', { name: 'By pixels', exact: true }).focus();
  await page.keyboard.press('ArrowRight');
  await expect(page.getByRole('radio', { name: 'By percentage', exact: true })).toBeChecked();
  await page.keyboard.press('Tab');
  const scale = page.getByRole('textbox', { name: 'Scale (%)', exact: true });
  await expect(scale).toBeFocused();
  await scale.fill('50');
  await page.evaluate(() => {
    const native = HTMLCanvasElement.prototype.toBlob;
    HTMLCanvasElement.prototype.toBlob = function (callback, type, quality) {
      native.call(this, (blob) => setTimeout(() => callback(blob), 250), type, quality);
    };
  });
  await scale.press('Enter');
  await page.getByRole('button', { name: 'Reset', exact: true }).click();
  await page.locator('input[type=file]').setInputFiles(await fixture(page));
  await expect(page.getByRole('radio', { name: 'By pixels', exact: true })).toBeChecked();
  await expect(page.locator('a[download]')).toHaveCount(0);
  await page.getByRole('radio', { name: 'By percentage', exact: true }).check();
  await expect(scale).toHaveValue('100');
});

for (const locale of ['en', 'fr'] as const) {
  test(`${locale}: percentage controls fit mobile and enlarged text with valid SEO`, async ({
    page,
  }, info) => {
    await open(page, locale);
    await page.getByRole('textbox', { name: labels[locale].scale, exact: true }).fill('50');
    for (const width of [320, 390, 768, 1440]) {
      await page.setViewportSize({ width, height: 900 });
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(
        true,
      );
    }
    await page.setViewportSize({ width: 390, height: 900 });
    await page.evaluate(() => (document.documentElement.style.fontSize = '200%'));
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(
      true,
    );
    await page.evaluate(() => (document.documentElement.style.fontSize = ''));
    await expect(page.locator('meta[name=description]')).toHaveAttribute(
      'content',
      /percent|pourcentage/,
    );
    await expect(page.locator('h1')).toHaveCount(1);
    await page.screenshot({
      path: info.outputPath(`percentage-${locale}-editing.png`),
      fullPage: true,
    });
  });
}

test('20 MP input checks output megapixels before allocation and exports from full resolution at 50%', async ({
  page,
}) => {
  await page.goto('/resize-image/');
  await expect(page.getByRole('button', { name: 'Select image', exact: true })).toBeEnabled();
  const bytes = await page.evaluate(async () => {
    const c = document.createElement('canvas');
    c.width = 5000;
    c.height = 4000;
    const ctx = c.getContext('2d')!;
    ctx.fillStyle = '#567788';
    ctx.fillRect(0, 0, 5000, 4000);
    const blob = await new Promise<Blob>((resolve) => c.toBlob((b) => resolve(b!), 'image/png'));
    c.width = c.height = 0;
    return Array.from(new Uint8Array(await blob.arrayBuffer()));
  });
  await page
    .locator('input[type=file]')
    .setInputFiles({ name: 'large.png', mimeType: 'image/png', buffer: Buffer.from(bytes) });
  await page.getByRole('radio', { name: 'By percentage', exact: true }).check();
  const scale = page.getByRole('textbox', { name: 'Scale (%)', exact: true });
  await scale.fill('200');
  await expect(page.getByText(/This percentage would exceed/)).toBeVisible();
  await expect(page.getByRole('button', { name: 'Resize image', exact: true })).toBeDisabled();
  await scale.fill('50');
  await save(page, 'en', 2500, 2000);
});
