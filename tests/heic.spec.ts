import { expect, test } from '@playwright/test';
import { Buffer } from 'node:buffer';
import { readFile } from 'node:fs/promises';
import { fixture, downloadImage, inspectDownload } from './image-fixtures';

const sample = 'tests/fixtures/sample.heic';

for (const [locale, path, select, convert, download] of [
  ['en', '/heic-to-jpg/', 'Select image', 'Convert to JPG', 'Download JPG'],
  ['fr', '/fr/heic-to-jpg/', 'Sélectionner une image', 'Convertir en JPG', 'Télécharger JPG'],
] as const) {
  test(`${locale}: a real HEIC photo converts to a real JPG on the device`, async ({ page }) => {
    const errors: string[] = [];
    const uploads: string[] = [];
    page.on('pageerror', (error) => errors.push(error.message));
    page.on('request', (request) => {
      if (request.method() !== 'GET') uploads.push(request.url());
    });
    await page.goto(path);
    await expect(page.getByRole('button', { name: select, exact: true })).toBeEnabled();
    await page.locator('input[type=file]').setInputFiles(sample);
    await page.getByRole('button', { name: convert, exact: true }).click();
    const { bytes, name } = await downloadImage(page, download);
    expect(name).toBe('sample.jpg');
    expect([bytes[0], bytes[1]]).toEqual([0xff, 0xd8]);
    expect(await inspectDownload(page, bytes, 'image/jpeg')).toMatchObject({
      width: 320,
      height: 240,
    });
    expect(errors).toEqual([]);
    expect(uploads).toEqual([]);
  });
}

test('a camera .hif file is offered by the picker and converts like HEIC', async ({ page }) => {
  await page.goto('/heic-to-jpg/');
  await expect(page.locator('input[type=file]')).toHaveAttribute('accept', /\.hif/);
  await page.locator('input[type=file]').setInputFiles({
    name: 'camera.HIF',
    mimeType: '',
    buffer: await readFile(sample),
  });
  await page.getByRole('button', { name: 'Convert to JPG', exact: true }).click();
  const { bytes, name } = await downloadImage(page, 'Download JPG');
  expect(name).toBe('camera.jpg');
  expect(await inspectDownload(page, bytes, 'image/jpeg')).toMatchObject({
    width: 320,
    height: 240,
  });
});

test('PNG output keeps the dimensions and changing settings clears the old download', async ({
  page,
}) => {
  await page.goto('/heic-to-jpg/');
  await page.locator('input[type=file]').setInputFiles(sample);
  await page.getByRole('button', { name: 'Convert to JPG', exact: true }).click();
  await expect(page.getByRole('link', { name: 'Download JPG', exact: true })).toBeVisible();
  await page.getByRole('radio', { name: 'PNG', exact: true }).check();
  await expect(page.getByRole('link', { name: /Download/ })).toHaveCount(0);
  await page.getByRole('button', { name: 'Convert to PNG', exact: true }).click();
  const { bytes, name } = await downloadImage(page, 'Download PNG');
  expect(name).toBe('sample.png');
  expect(bytes.subarray(1, 4).toString()).toBe('PNG');
  expect(await inspectDownload(page, bytes, 'image/png')).toMatchObject({
    width: 320,
    height: 240,
  });
  await page.getByRole('button', { name: 'Reset', exact: true }).click();
  await expect(page.getByRole('button', { name: 'Select image', exact: true })).toBeFocused();
});

test('files that are not HEIC are refused with a clear message', async ({ page }) => {
  await page.goto('/heic-to-jpg/');
  await expect(page.getByRole('button', { name: 'Select image', exact: true })).toBeEnabled();
  await page.locator('input[type=file]').setInputFiles(await fixture(page));
  await expect(page.getByRole('alert')).toContainText('not a HEIC or HEIF photo');
  await expect(page.getByRole('button', { name: /Convert to/ })).toHaveCount(0);
  // A HEIC name alone is not enough: the content is checked, not the extension.
  await page
    .locator('input[type=file]')
    .setInputFiles({ ...(await fixture(page)), name: 'renamed.heic', mimeType: 'image/heic' });
  await expect(page.getByRole('alert')).toContainText('not a HEIC or HEIF photo');
});

test('a damaged HEIC file reports a decode error instead of a fake result', async ({ page }) => {
  await page.goto('/heic-to-jpg/');
  await expect(page.getByRole('button', { name: 'Select image', exact: true })).toBeEnabled();
  const header = Buffer.from([0, 0, 0, 24, ...Buffer.from('ftypheic'), 0, 0, 0, 0]);
  const brands = Buffer.from('mif1heic');
  await page.locator('input[type=file]').setInputFiles({
    name: 'broken.heic',
    mimeType: 'image/heic',
    buffer: Buffer.concat([header, brands, Buffer.alloc(64)]),
  });
  await expect(page.getByRole('alert')).toContainText('could not be decoded');
  await expect(page.getByRole('link', { name: /Download/ })).toHaveCount(0);
});

test('HEIC page names its steps after the search, in English and Spanish', async ({ page }) => {
  await page.goto('/heic-to-jpg/');
  await expect(page.locator('summary', { hasText: 'How to convert HEIC to JPG' })).toHaveCount(1);
  await page.goto('/es/heic-to-jpg/');
  await expect(page.locator('summary', { hasText: 'Cómo convertir HEIC a JPG' })).toHaveCount(1);
});

test('tool steps are a real H2 with an H3 for each step', async ({ page }) => {
  await page.goto('/heic-to-jpg/');
  await expect(
    page.getByRole('heading', { level: 2, name: 'How to convert HEIC to JPG' }),
  ).toHaveCount(1);
  await expect(page.locator('details ol h3')).toHaveCount(3);
});
