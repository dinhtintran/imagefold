import { expect, test, type Page } from '@playwright/test';
import { Buffer } from 'node:buffer';
import { readFile } from 'node:fs/promises';
import { inspectDownload } from './image-fixtures';

/** A solid #3366cc screenshot, so the output's center pixel is predictable. */
async function screenshot(page: Page, width = 400, height = 300) {
  const bytes = await page.evaluate(
    async ({ width, height }) => {
      const canvas = document.createElement('canvas');
      canvas.width = width;
      canvas.height = height;
      const context = canvas.getContext('2d')!;
      context.fillStyle = '#3366cc';
      context.fillRect(0, 0, width, height);
      const blob = await new Promise<Blob>((resolve) => canvas.toBlob((b) => resolve(b!)));
      return Array.from(new Uint8Array(await blob.arrayBuffer()));
    },
    { width, height },
  );
  return { name: 'dashboard.png', mimeType: 'image/png', buffer: Buffer.from(bytes) };
}

async function open(page: Page, path = '/screenshot-beautifier/', select = 'Select image') {
  await page.goto(path);
  await expect(page.getByRole('button', { name: select, exact: true })).toBeEnabled();
}

async function save(page: Page, label: string) {
  const pending = page.waitForEvent('download');
  await page.getByRole('button', { name: label, exact: true }).click();
  const download = await pending;
  return { name: download.suggestedFilename(), bytes: await readFile((await download.path())!) };
}

async function pixels(page: Page, bytes: Buffer, type: string, points: [number, number][]) {
  return page.evaluate(
    async ({ data, type, points }) => {
      const bitmap = await createImageBitmap(new Blob([new Uint8Array(data)], { type }));
      const canvas = document.createElement('canvas');
      canvas.width = bitmap.width;
      canvas.height = bitmap.height;
      const context = canvas.getContext('2d')!;
      context.drawImage(bitmap, 0, 0);
      return points.map(([x, y]) => Array.from(context.getImageData(x, y, 1, 1).data));
    },
    { data: Array.from(bytes), type, points },
  );
}
const near = (actual: number[], expected: number[], tolerance = 4) =>
  expected.every((value, index) => Math.abs(actual[index]! - value) <= tolerance);

test('styles a screenshot on a background and downloads it at full resolution', async ({
  page,
}) => {
  const errors: string[] = [];
  const outside: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  page.on('request', (request) => {
    const url = new URL(request.url());
    if (url.protocol === 'blob:') return;
    if (request.method() !== 'GET' || !['127.0.0.1', 'localhost'].includes(url.hostname))
      outside.push(request.url());
  });
  await open(page);
  await page.locator('input[type=file]').setInputFiles(await screenshot(page));
  await expect(page.getByRole('img', { name: 'Styled screenshot preview' })).toBeVisible();
  // 8% padding of the finished image's shorter side around a 400 × 300 screenshot.
  await expect(page.getByText('458 × 358 px', { exact: true })).toBeVisible();
  await page.getByRole('radio', { name: 'Solid color #111a2e' }).check();
  const { name, bytes } = await save(page, 'Download PNG');
  expect(name).toBe('dashboard-beautified.png');
  expect(await inspectDownload(page, bytes, 'image/png')).toMatchObject({
    width: 458,
    height: 358,
  });
  const [corner, center] = await pixels(page, bytes, 'image/png', [
    [2, 2],
    [229, 179],
  ]);
  expect(near(corner!, [0x11, 0x1a, 0x2e, 255])).toBe(true);
  expect(near(center!, [0x33, 0x66, 0xcc, 255])).toBe(true);
  await expect(page.getByRole('status', { name: 'Screenshot status' })).toContainText(
    'Image saved',
  );
  expect(errors).toEqual([]);
  expect(outside).toEqual([]);
});

test('a social size and a macOS frame are drawn into the file, and enlargement is flagged', async ({
  page,
}) => {
  await open(page);
  await page.locator('input[type=file]').setInputFiles(await screenshot(page));
  await page.getByLabel('Output size').selectOption('x');
  await page.getByRole('radio', { name: 'macOS', exact: true }).check();
  await expect(page.getByText('1,600 × 900 px', { exact: true })).toBeVisible();
  await expect(page.getByText(/The screenshot is enlarged 2\.3×/)).toBeVisible();
  const { bytes } = await save(page, 'Download PNG');
  expect(await inspectDownload(page, bytes, 'image/png')).toMatchObject({
    width: 1600,
    height: 900,
  });
  // The title bar sits at the top of the window; the screenshot fills the rest.
  const [bar, body] = await pixels(page, bytes, 'image/png', [
    [800, 100],
    [800, 500],
  ]);
  expect(near(bar!, [0xec, 0xec, 0xee, 255])).toBe(true);
  expect(near(body!, [0x33, 0x66, 0xcc, 255])).toBe(true);
});

test('the background can be styled before a screenshot is added, with rounded corners', async ({
  page,
}) => {
  await open(page);
  // The editor is already there: controls are live, saving waits for a screenshot.
  await expect(page.getByRole('button', { name: 'Download PNG', exact: true })).toBeDisabled();
  await page.getByRole('radio', { name: 'Solid color #111a2e' }).check();
  await page.getByLabel('Background corners').fill('10');
  await page.locator('input[type=file]').setInputFiles(await screenshot(page));
  await expect(page.getByRole('img', { name: 'Styled screenshot preview' })).toBeVisible();
  const { bytes } = await save(page, 'Download PNG');
  // 10% of the 358 px shorter side rounds each corner; the edges stay the chosen color.
  const [corner, edge, center] = await pixels(page, bytes, 'image/png', [
    [1, 1],
    [2, 179],
    [229, 179],
  ]);
  expect(corner![3]).toBe(0);
  expect(near(edge!, [0x11, 0x1a, 0x2e, 255])).toBe(true);
  expect(near(center!, [0x33, 0x66, 0xcc, 255])).toBe(true);
});

test('a mesh background is drawn into the file with its glows', async ({ page }) => {
  await open(page);
  await page.locator('input[type=file]').setInputFiles(await screenshot(page));
  await page.getByRole('radio', { name: 'Mesh 2', exact: true }).check();
  const { bytes } = await save(page, 'Download PNG');
  // The top-left glow (#ff2d78) is centered at 5% × 10% of 458 × 358; no other glow reaches it.
  const [corner, center] = await pixels(page, bytes, 'image/png', [
    [23, 36],
    [229, 179],
  ]);
  // Radial gradients blend a little even at their center.
  expect(near(corner!, [0xff, 0x2d, 0x78, 255], 8)).toBe(true);
  expect(near(center!, [0x33, 0x66, 0xcc, 255])).toBe(true);
});

test('platform sizes are grouped, and a shared size keeps the chosen platform', async ({
  page,
}) => {
  await open(page);
  await page.locator('input[type=file]').setInputFiles(await screenshot(page));
  const size = page.getByLabel('Output size');
  await expect(size.locator('optgroup[label=Instagram] option')).toHaveCount(4);
  await size.selectOption('igStory');
  await expect(page.getByText('1,080 × 1,920 px', { exact: true })).toBeVisible();
  // Facebook's square post is the same size as Instagram's; the select must keep Facebook.
  await size.selectOption('fbSquare');
  await expect(size).toHaveValue('fbSquare');
  const { bytes } = await save(page, 'Download PNG');
  expect(await inspectDownload(page, bytes, 'image/png')).toMatchObject({
    width: 1080,
    height: 1080,
  });
});

test('a transparent background stays transparent in PNG and turns white in JPG', async ({
  page,
}) => {
  await open(page);
  await page.locator('input[type=file]').setInputFiles(await screenshot(page));
  await page.getByRole('radio', { name: 'Transparent', exact: true }).check();
  await page.getByRole('radio', { name: 'None', exact: true }).first().check();
  const png = await save(page, 'Download PNG');
  expect((await pixels(page, png.bytes, 'image/png', [[2, 2]]))[0]![3]).toBe(0);

  await page.getByRole('radio', { name: 'JPG', exact: true }).check();
  await expect(page.getByText('JPG cannot be transparent')).toBeVisible();
  const jpg = await save(page, 'Download JPG');
  expect(jpg.name).toBe('dashboard-beautified.jpg');
  expect([jpg.bytes[0], jpg.bytes[1]]).toEqual([0xff, 0xd8]);
  expect(near((await pixels(page, jpg.bytes, 'image/jpeg', [[2, 2]]))[0]!, [255, 255, 255])).toBe(
    true,
  );
});

test('a screenshot can be pasted, and the result copied to the clipboard', async ({
  page,
  context,
  browserName,
}) => {
  test.skip(browserName !== 'chromium', 'Clipboard permissions are only scriptable in Chromium');
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  await open(page);
  const file = await screenshot(page, 120, 80);
  // A real clipboard and keyboard paste: synthetic paste events carry no files.
  await page.evaluate(async (data) => {
    const blob = new Blob([new Uint8Array(data)], { type: 'image/png' });
    await navigator.clipboard.write([new ClipboardItem({ 'image/png': blob })]);
  }, Array.from(file.buffer));
  await page.locator('body').click();
  await page.keyboard.press('ControlOrMeta+V');
  await expect(page.getByText(/^PNG · 120 × 80 px/)).toBeVisible();
  await page.getByRole('button', { name: 'Copy image', exact: true }).click();
  await expect(page.getByRole('status', { name: 'Screenshot status' })).toContainText('Copied');
  const copied = await page.evaluate(async () => {
    const [item] = await navigator.clipboard.read();
    const blob = await item!.getType('image/png');
    const bitmap = await createImageBitmap(blob);
    return { width: bitmap.width, height: bitmap.height };
  });
  expect(copied).toEqual({ width: 136, height: 96 });
});

test('fr: labels are translated and several files are refused', async ({ page }) => {
  await open(page, '/fr/screenshot-beautifier/', 'Sélectionner une image');
  await expect(page.locator('h1')).toHaveText('Embellir une capture d’écran');
  const file = await screenshot(page);
  await page.locator('input[type=file]').setInputFiles(file);
  await expect(page.getByRole('button', { name: 'Télécharger PNG', exact: true })).toBeVisible();
  await expect(page.getByLabel('Taille de sortie')).toBeVisible();
  const drop = await page.evaluateHandle(() => {
    const transfer = new DataTransfer();
    transfer.items.add(new File(['x'], 'a.png', { type: 'image/png' }));
    transfer.items.add(new File(['x'], 'b.png', { type: 'image/png' }));
    return transfer;
  });
  await page
    .getByRole('img', { name: 'Aperçu de la capture embellie' })
    .dispatchEvent('drop', { dataTransfer: drop });
  await expect(page.getByRole('alert')).toContainText('Choisissez une seule capture à la fois.');
});

test('the beautifier is on Home and in the sitemap', async ({ page, request }) => {
  await page.goto('/');
  await expect(
    page.locator('section[aria-labelledby=tools-heading] a[href="/screenshot-beautifier/"]'),
  ).toHaveCount(1);
  const sitemap = await (await request.get('/sitemap-0.xml')).text();
  for (const url of ['/screenshot-beautifier/', '/fr/screenshot-beautifier/'])
    expect(sitemap).toContain(`https://imagefold.site${url}`);
});
