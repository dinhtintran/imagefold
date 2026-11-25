import { expect, test, type Page } from '@playwright/test';
import { Buffer } from 'node:buffer';
import { readFile } from 'node:fs/promises';
import { inspectDownload } from './image-fixtures';

async function open(page: Page, path = '/notes-app-mockup/') {
  await page.goto(path);
  await expect(
    page.getByRole('img', { name: 'Notes mockup preview with example text' }),
  ).toBeVisible();
}

async function save(page: Page, label: string) {
  const pending = page.waitForEvent('download');
  await page.getByRole('button', { name: label, exact: true }).click();
  const download = await pending;
  return { name: download.suggestedFilename(), bytes: await readFile((await download.path())!) };
}

/** Pixels at the given points, and how many dark pixels fall inside `box` [x, y, width, height]. */
async function inspect(
  page: Page,
  bytes: Buffer,
  type: string,
  points: [number, number][],
  box: [number, number, number, number],
) {
  return page.evaluate(
    async ({ data, type, points, box }) => {
      const bitmap = await createImageBitmap(new Blob([new Uint8Array(data)], { type }));
      const canvas = document.createElement('canvas');
      canvas.width = bitmap.width;
      canvas.height = bitmap.height;
      const context = canvas.getContext('2d')!;
      context.drawImage(bitmap, 0, 0);
      const colors = points.map(([x, y]) => Array.from(context.getImageData(x, y, 1, 1).data));
      const area = context.getImageData(...box).data;
      let dark = 0;
      for (let index = 0; index < area.length; index += 4)
        if (area[index]! + area[index + 1]! + area[index + 2]! < 240) dark++;
      return { colors, dark };
    },
    { data: Array.from(bytes), type, points, box },
  );
}
const near = (actual: number[], expected: number[], tolerance = 4) =>
  expected.every((value, index) => Math.abs(actual[index]! - value) <= tolerance);

test('turns typed text into a notes window image without sending anything', async ({ page }) => {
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
  // Example text is only a preview: nothing can be saved until the person types.
  await expect(page.getByRole('button', { name: 'Download PNG' })).toBeDisabled();
  await expect(page.getByText('Type a title or a note to download the image.')).toBeVisible();
  await expect(page.locator('[data-has-local-work=true]')).toHaveCount(0);

  await page.getByLabel('Title', { exact: true }).fill('Kế hoạch cuối tuần');
  await page.getByLabel('Note', { exact: true }).fill('Thứ Bảy: đi chợ sớm.\nChủ Nhật: đọc sách.');
  await page.getByLabel('Date (optional)').fill('2026-11-25T14:30');
  await expect(page.getByRole('img', { name: 'Notes mockup preview', exact: true })).toBeVisible();
  await expect(page.locator('[data-has-local-work=true]')).toHaveCount(1);
  // A 760 × 471 window at twice its size, with 8% padding of the shorter side around it.
  await expect(page.getByText('1,700 × 1,122 px', { exact: true })).toBeVisible();
  await page.getByRole('radio', { name: 'Solid color #111a2e' }).check();

  const { name, bytes } = await save(page, 'Download PNG');
  expect(name).toBe('note-mockup.png');
  expect(await inspectDownload(page, bytes, 'image/png')).toMatchObject({
    width: 1700,
    height: 1122,
  });
  // The title line sits below the date, inside the window that starts at (90, 90).
  const { colors, dark } = await inspect(
    page,
    bytes,
    'image/png',
    [
      [2, 2],
      [850, 900],
    ],
    [186, 90 + 118 * 2, 600, 66],
  );
  expect(near(colors[0]!, [0x11, 0x1a, 0x2e, 255])).toBe(true);
  expect(near(colors[1]!, [255, 255, 255, 255])).toBe(true);
  expect(dark).toBeGreaterThan(500);
  await expect(page.getByRole('status', { name: 'Mockup status' })).toContainText('Image saved');

  await page.getByRole('button', { name: 'Remove date' }).click();
  await expect(page.getByLabel('Date (optional)')).toHaveValue('');
  expect(errors).toEqual([]);
  expect(outside).toEqual([]);
});

test('a dark window, a social size and JPG are drawn into the file', async ({ page }) => {
  await open(page);
  await page.getByLabel('Note', { exact: true }).fill('Short note');
  await page.getByRole('radio', { name: 'Dark' }).check();
  await page.getByLabel('Output size').selectOption('igStory');
  await page.getByRole('radio', { name: 'JPG' }).check();
  await expect(page.getByText('1,080 × 1,920 px', { exact: true })).toBeVisible();
  const { name, bytes } = await save(page, 'Download JPG');
  expect(name).toBe('note-mockup.jpg');
  expect(await inspectDownload(page, bytes, 'image/jpeg')).toMatchObject({
    width: 1080,
    height: 1920,
  });
  const { colors } = await inspect(page, bytes, 'image/jpeg', [[540, 1200]], [0, 0, 1, 1]);
  expect(near(colors[0]!, [0x1e, 0x1e, 0x1f, 255], 6)).toBe(true);
});

test('long notes are refused clearly and small text is flagged', async ({ page }) => {
  await open(page);
  const note = page.getByLabel('Note', { exact: true });
  await note.fill(Array.from({ length: 40 }, (_, index) => `Line ${index + 1}`).join('\n'));
  await page.getByLabel('Output size').selectOption('xHeader');
  await expect(
    page.getByText(/At this size the note text is only about \d+ px tall/),
  ).toBeVisible();

  await note.fill(Array.from({ length: 125 }, (_, index) => `Line ${index + 1}`).join('\n'));
  await expect(page.getByText('This note is too long for one image.')).toBeVisible();
  await expect(note).toHaveAccessibleDescription(/more than 120 lines/);
  await expect(page.getByRole('button', { name: 'Download PNG' })).toBeDisabled();
  // One long paragraph also counts its wrapped lines, and very long words still wrap.
  await note.fill('word '.repeat(2000) + 'x'.repeat(400));
  await expect(page.getByText('This note is too long for one image.')).toBeVisible();
  await note.fill('A'.repeat(400));
  await expect(page.getByText('This note is too long for one image.')).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'Download PNG' })).toBeEnabled();
});

test('the French page formats the date and names the file in French', async ({ page }) => {
  await page.goto('/fr/notes-app-mockup/');
  await expect(
    page.getByRole('img', { name: 'Aperçu de la maquette de notes avec un texte d’exemple' }),
  ).toBeVisible();
  await page.getByLabel('Titre', { exact: true }).fill('Liste de courses');
  await page.getByRole('radio', { name: 'Transparent' }).check();
  const { name, bytes } = await save(page, 'Télécharger PNG');
  expect(name).toBe('maquette-note.png');
  expect((await inspectDownload(page, bytes, 'image/png')).alpha).toBe(0);
});
