import { test, expect } from '@playwright/test';
import { Buffer } from 'node:buffer';
import { fixture, pngChunk, downloadImage, inspectDownload } from './image-fixtures';

for (const locale of ['en', 'fr'] as const)
  for (const tool of ['compress', 'convert', 'resize', 'crop']) {
    test(`${locale} ${tool} input rotation keeps keyboard focus and updates dimensions`, async ({
      page,
    }) => {
      const labels =
        locale === 'fr'
          ? {
              select: /^Sélectionner (une image|des images)$/,
              rotate: 'Faire pivoter une image',
              group: 'Faire pivoter ou retourner l’image source',
              right: 'Pivoter de 90° à droite',
              source: 'Image source',
              restore: 'Rétablir l’orientation',
            }
          : {
              select: /^Select images?$/,
              rotate: 'Rotate image',
              group: 'Rotate and flip input',
              right: 'Rotate right 90°',
              source: 'Source image',
              restore: 'Restore orientation',
            };
      await page.goto(`${locale === 'fr' ? '/fr' : ''}/${tool}-image/`);
      await expect(page.getByRole('button', { name: labels.select, exact: true })).toBeEnabled();
      await page
        .locator('input[type=file]')
        .setInputFiles(await fixture(page, 'image/png', 200, 100));
      const rotate = page.getByRole('button', { name: labels.rotate, exact: true });
      await expect(rotate).toBeEnabled();
      await rotate.click();
      const group = page.getByRole('group', {
        name: labels.group,
        exact: true,
      });
      await expect(group).toBeVisible();
      await group.getByRole('button', { name: labels.right, exact: true }).click();
      await expect(page.getByRole('group', { name: labels.source, exact: true })).toContainText(
        '100 × 200',
      );
      await expect(rotate).toBeFocused();
      await expect(group).not.toBeVisible();
      await rotate.click();
      await group.getByRole('button', { name: labels.restore, exact: true }).click();
      await expect(page.getByRole('group', { name: labels.source, exact: true })).toContainText(
        '200 × 100',
      );
    });
  }

test('French validation covers file limits, animated formats and high bit depth before decoding', async ({
  page,
}) => {
  await page.goto('/fr/compress-image/');
  await expect(
    page.getByRole('button', { name: /^Sélectionner (une image|des images)$/ }),
  ).toBeEnabled();
  const png = await fixture(page, 'image/png', 2, 2);
  const huge = Buffer.from(png.buffer);
  huge.writeUInt32BE(50000, 16);
  const highDepth = Buffer.from(png.buffer);
  highDepth[24] = 16;
  const animated = Buffer.concat([
    png.buffer.subarray(0, 33),
    pngChunk('acTL', Buffer.from([0, 0, 0, 2, 0, 0, 0, 0])),
    png.buffer.subarray(33),
  ]);
  const cases = [
    {
      name: 'empty.png',
      mimeType: 'image/png',
      buffer: Buffer.alloc(0),
      message: 'Ce fichier est vide.',
    },
    {
      name: 'corrupt.jpg',
      mimeType: 'image/jpeg',
      buffer: Buffer.from([0xff, 0xd8, 0xff, 0xe1, 0xff, 0xff]),
      message: 'Cette image est endommagée ou incomplète.',
    },
    {
      name: 'large.jpg',
      mimeType: 'image/jpeg',
      buffer: Buffer.alloc(25 * 1024 * 1024 + 1),
      message: 'Ce fichier dépasse 25 Mio.',
    },
    { ...png, buffer: huge, message: 'Cette image dépasse les dimensions acceptées.' },
    { ...png, buffer: highDepth, message: 'Les PNG 16 bits ne sont pas pris en charge.' },
    { ...png, buffer: animated, message: 'Les PNG animés ne sont pas pris en charge.' },
    {
      name: 'animated.webp',
      mimeType: 'image/webp',
      buffer: Buffer.from('524946461600000057454250565038580a00000002000000010000010000', 'hex'),
      message: 'Les WebP animés ne sont pas pris en charge.',
    },
  ];
  for (const { message, ...file } of cases) {
    await page.locator('input[type=file]').setInputFiles(file);
    await expect(page.getByRole('alert')).toContainText(message);
    await expect(page.locator('a[download]')).toHaveCount(0);
  }
  await page.locator('input[type=file]').setInputFiles(await fixture(page));
  await expect(
    page.getByRole('link', { name: 'Télécharger l’image compressée', exact: true }),
  ).toBeVisible();
});

test('French compressor original fallback preserves the exact original name and bytes', async ({
  page,
}) => {
  await page.goto('/fr/compress-image/');
  await expect(
    page.getByRole('button', { name: /^Sélectionner (une image|des images)$/ }),
  ).toBeEnabled();
  const file = await fixture(page, 'image/png', 20, 10);
  file.name = 'été.à.Paris.png';
  await page.evaluate(() => {
    const toBlob = HTMLCanvasElement.prototype.toBlob;
    HTMLCanvasElement.prototype.toBlob = function (callback, type, quality) {
      toBlob.call(
        this,
        (blob) =>
          callback(blob ? new Blob([blob, new Uint8Array(10000)], { type: blob.type }) : null),
        type,
        quality,
      );
    };
  });
  await page.locator('input[type=file]').setInputFiles(file);
  const output = await downloadImage(page, 'Télécharger l’original');
  expect(output.name.normalize('NFC')).toBe(file.name.normalize('NFC'));
  const sourceName = await page
    .getByRole('group', { name: 'Image source', exact: true })
    .locator('p')
    .first()
    .textContent();
  await expect(
    page.getByRole('link', { name: 'Télécharger l’original', exact: true }),
  ).toHaveAttribute('download', sourceName!);
  expect(output.bytes.equals(file.buffer)).toBe(true);
});

test('French unsupported encoder includes format and unknown browser exceptions stay localized', async ({
  page,
}) => {
  await page.goto('/fr/rotate-image/');
  await expect(
    page.getByRole('button', { name: /^Sélectionner (une image|des images)$/ }),
  ).toBeEnabled();
  await page.locator('input[type=file]').setInputFiles(await fixture(page, 'image/jpeg', 200, 100));
  await page.getByRole('button', { name: 'Pivoter de 90 degrés à droite', exact: true }).click();
  await page.evaluate(() => {
    const toBlob = HTMLCanvasElement.prototype.toBlob;
    HTMLCanvasElement.prototype.toBlob = function (callback) {
      toBlob.call(this, callback, 'image/png');
    };
  });
  await page.getByRole('button', { name: 'Appliquer les modifications', exact: true }).click();
  await expect(page.getByRole('alert')).toContainText(
    'Votre navigateur ne peut pas encoder les images JPG.',
  );
  await expect(page.locator('a[download]')).toHaveCount(0);
  await page.evaluate(() => {
    HTMLCanvasElement.prototype.toBlob = () => {
      throw new Error('Internal browser error in English');
    };
  });
  await page.getByRole('button', { name: 'Appliquer les modifications', exact: true }).click();
  await expect(page.getByRole('alert')).toContainText('L’enregistrement a été interrompu.');
  await expect(page.getByRole('alert')).not.toContainText('Internal browser');
});

test('French logo watermark errors recover and logo bytes are baked into the download', async ({
  page,
}) => {
  await page.goto('/fr/watermark-image/');
  await expect(
    page.getByRole('button', { name: /^Sélectionner (une image|des images)$/ }),
  ).toBeEnabled();
  await page
    .locator('input[type=file]')
    .first()
    .setInputFiles(await fixture(page, 'image/png', 600, 400));
  await page.getByRole('button', { name: 'Logo', exact: true }).click();
  await page
    .getByLabel('Choisir le logo du filigrane', { exact: true })
    .setInputFiles({ name: 'fake.svg', mimeType: 'image/svg+xml', buffer: Buffer.from('<svg/>') });
  await expect(page.getByRole('alert')).toContainText(
    'Ce format d’image n’est pas pris en charge.',
  );
  await page
    .getByLabel('Choisir le logo du filigrane', { exact: true })
    .setInputFiles(await fixture(page, 'image/png', 30, 20));
  await expect(page.getByRole('alert')).toHaveCount(0);
  await page.getByRole('button', { name: 'Appliquer le filigrane', exact: true }).click();
  const output = await downloadImage(page, 'Télécharger l’image avec filigrane');
  expect(output.name).toBe('transparent-filigrane.png');
  expect(await inspectDownload(page, output.bytes, 'image/png')).toMatchObject({
    width: 600,
    height: 400,
  });
});

test('opening the footer language link in a new tab preserves the source session', async ({
  page,
}) => {
  await page.goto('/fr/crop-image/');
  await expect(
    page.getByRole('button', { name: /^Sélectionner (une image|des images)$/ }),
  ).toBeEnabled();
  await page.locator('input[type=file]').setInputFiles(await fixture(page));
  await page.locator('[data-language-selector] summary').click();
  const link = page.locator('[data-language-link]').first();
  const popup = page.context().waitForEvent('page');
  await link.click({ modifiers: ['ControlOrMeta'] });
  const other = await popup;
  try {
    await expect(other.locator('html')).toHaveAttribute('lang', 'en');
    await expect(page.locator('html')).toHaveAttribute('lang', 'fr');
    await expect(page.locator('[data-language-confirm]')).not.toBeVisible();
    await expect(page.locator('[data-has-local-work=true]')).toBeVisible();
  } finally {
    await other.close();
  }
});

test('language switch keeps a valid section and campaign query, discarding other query data', async ({
  page,
}) => {
  await page.goto('/fr/?utm_source=demo&filename=secret.jpg#home-guide-heading');
  await page.locator('[data-language-selector] summary').click();
  await expect(page.locator('[data-language-link]').first()).toHaveAttribute(
    'href',
    '/?utm_source=demo#home-guide-heading',
  );
  await page.locator('[data-language-link]').first().click();
  await expect(page.locator('html')).toHaveAttribute('lang', 'en');
  expect(new URL(page.url()).searchParams.has('filename')).toBe(false);
  expect(new URL(page.url()).hash).toBe('#home-guide-heading');
  await page.goto('/fr/?utm_campaign=launch#unknown-section');
  await page.locator('[data-language-selector] summary').click();
  await expect(page.locator('[data-language-link]').first()).toHaveAttribute(
    'href',
    '/?utm_campaign=launch',
  );
});
