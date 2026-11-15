import { test, expect, type Page } from '@playwright/test';
import { Buffer } from 'node:buffer';
import { writeFile } from 'node:fs/promises';
import { memeTemplates } from '../src/config/meme-templates';
import { fixture, downloadImage } from './image-fixtures';

const expectedCounts = [
  2, 3, 3, 1, 2, 3, 4, 3, 2, 5, 3, 2, 1, 1, 2, 2, 2, 2, 2, 2, 3, 2, 3, 2, 4, 2,
];
async function ready(page: Page) {
  await expect(page.locator('figure')).toHaveAttribute('aria-busy', 'false');
  await expect(page.locator('canvas')).toBeVisible();
}
async function openTemplate(page: Page, index: number, locale = 'en') {
  const template = memeTemplates[index]!;
  await page.goto(`${locale === 'fr' ? '/fr' : ''}/meme-generator/`);
  await expect(
    page.getByRole('button', {
      name: locale === 'fr' ? 'Sélectionner une image' : 'Select image',
      exact: true,
    }),
  ).toBeEnabled();
  await page.locator('button[aria-pressed]').nth(index).click();
  await expect(page.locator('textarea')).toHaveCount(expectedCounts[index]!);
  await ready(page);
  return template;
}
async function rememberPixels(page: Page) {
  return page.locator('canvas').evaluate((canvas: HTMLCanvasElement) => {
    const state = window as Window & { memeLayoutPixels?: ImageData };
    state.memeLayoutPixels = canvas
      .getContext('2d')!
      .getImageData(0, 0, canvas.width, canvas.height);
    return { width: canvas.width, height: canvas.height };
  });
}
for (let index = 0; index < 26; index++) {
  const template = memeTemplates[index]!;
  test(`${template.id}: each caption paints only its own panel and has a matching focus guide`, async ({
    page,
  }, info) => {
    await openTemplate(page, index);
    await expect(page.getByRole('radio')).toHaveCount(0);
    await expect(page.getByRole('button', { name: 'Create meme', exact: true })).toBeDisabled();
    const before = await rememberPixels(page);
    for (let field = 0; field < expectedCounts[index]!; field++) {
      const input = page.locator('textarea').nth(field);
      await expect(input).toHaveAccessibleName(/\S/);
      await input.fill(`Text ${field + 1} · Café`);
      await ready(page);
      const guide = page.locator(`[data-meme-region="${field}"]`);
      await expect(guide).toHaveCount(1);
      const region = template.regions![field]!;
      const after = await page.locator('canvas').evaluate((canvas: HTMLCanvasElement, region) => {
        const state = window as Window & { memeLayoutPixels?: ImageData };
        const before = state.memeLayoutPixels!;
        const after = canvas.getContext('2d')!.getImageData(0, 0, canvas.width, canvas.height);
        let changed = 0,
          outside = 0;
        for (let offset = 0; offset < after.data.length; offset += 4) {
          if (
            after.data[offset] === before.data[offset] &&
            after.data[offset + 1] === before.data[offset + 1] &&
            after.data[offset + 2] === before.data[offset + 2] &&
            after.data[offset + 3] === before.data[offset + 3]
          )
            continue;
          changed++;
          const x = (offset / 4) % canvas.width,
            y = Math.floor(offset / 4 / canvas.width);
          if (
            x < region.x * canvas.width - 2 ||
            y < region.y * canvas.height - 2 ||
            x > (region.x + region.width) * canvas.width + 2 ||
            y > (region.y + region.height) * canvas.height + 2
          )
            outside++;
        }
        state.memeLayoutPixels = after;
        return { changed, outside, width: canvas.width, height: canvas.height };
      }, region);
      expect([after.width, after.height]).toEqual([before.width, before.height]);
      expect(after.changed, `Caption ${field + 1} must actually render`).toBeGreaterThan(10);
      expect(after.outside, `Caption ${field + 1} must stay inside its own area`).toBe(0);
    }
    // Guides are DOM-only, so this captures exactly the artifact being drawn, without outlines/numbers.
    const png = await page
      .locator('canvas')
      .evaluate((canvas: HTMLCanvasElement) => canvas.toDataURL('image/png').split(',')[1]!);
    await writeFile(info.outputPath(`${template.id}.png`), Buffer.from(png, 'base64'));
    await expect(page.getByRole('alert')).toHaveCount(0);
  });
}

test('French preset labels, five-to-one template changes, style controls and custom upload recover correctly', async ({
  page,
}) => {
  await openTemplate(page, 9, 'fr');
  await expect(page.locator('textarea').first()).toHaveAccessibleName(/Personne qui poursuit/);
  await page.locator('textarea').nth(4).fill('Dernière zone');
  await page.getByRole('button', { name: 'Créer le mème', exact: true }).click();
  await expect(page.getByRole('link', { name: 'Télécharger le mème', exact: true })).toBeVisible();
  await page.getByText('Modèles', { exact: true }).click();
  await page.getByRole('searchbox').fill('Marked safe');
  await page.getByRole('button', { name: 'Marked Safe From', exact: true }).click();
  await expect(page.locator('textarea')).toHaveCount(1);
  await expect(page.getByRole('button', { name: 'Créer le mème', exact: true })).toBeDisabled();
  await expect(page.locator('a[download]')).toHaveCount(0);
  await page.locator('textarea').fill('Les bugs de production');
  await page.getByText('Style du texte', { exact: true }).click();
  await page.getByLabel('Couleur du texte', { exact: true }).fill('#ff0000');
  await ready(page);
  expect(
    await page.locator('canvas').evaluate((c: HTMLCanvasElement) => {
      const bytes = c.getContext('2d')!.getImageData(0, 0, c.width, c.height).data;
      let red = 0;
      for (let i = 0; i < bytes.length; i += 4)
        if (bytes[i]! > 180 && bytes[i + 1]! < 70 && bytes[i + 2]! < 70) red++;
      return red;
    }),
  ).toBeGreaterThan(30);
  await page.locator('input[type=file]').setInputFiles(await fixture(page, 'image/png', 600, 400));
  await expect(page.locator('textarea')).toHaveCount(2);
  await expect(page.getByRole('textbox', { name: 'Texte du haut', exact: true })).toHaveValue(
    'Les bugs de production',
  );
  await expect(page.getByRole('radio', { name: 'Bandes blanches', exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'Réinitialiser', exact: true }).click();
  await page.getByRole('button', { name: 'Drake Hotline Bling', exact: true }).click();
  await expect(page.locator('textarea').first()).toHaveValue('');
});

test('preset PNG output matches the live canvas exactly and leaves Drake’s left half unchanged', async ({
  page,
}) => {
  await page.goto('/meme-generator/');
  const bytes = await page.evaluate(async () => {
    const bitmap = await createImageBitmap(
      await (await fetch('/meme-templates/drake-hotline-bling.jpg')).blob(),
    );
    const c = document.createElement('canvas');
    c.width = c.height = 600;
    c.getContext('2d')!.drawImage(bitmap, 0, 0, 600, 600);
    bitmap.close();
    return Array.from(
      new Uint8Array(
        await (
          await new Promise<Blob>((resolve) => c.toBlob((blob) => resolve(blob!), 'image/png'))
        ).arrayBuffer(),
      ),
    );
  });
  await page.route('**/meme-templates/drake-hotline-bling.jpg', (route) =>
    route.fulfill({ contentType: 'image/png', body: Buffer.from(bytes) }),
  );
  await openTemplate(page, 0);
  await rememberPixels(page);
  await page.locator('textarea').nth(0).fill('Déjà vu — Đặng Thị Hồng');
  await page.locator('textarea').nth(1).fill('Ship one useful feature\nThen test it');
  await ready(page);

  await page.getByRole('button', { name: 'Create meme', exact: true }).click();
  const output = await downloadImage(page, 'Download meme');
  expect(output.name).toBe('drake-hotline-bling-meme.png');
  const comparison = await page.evaluate(async (bytes) => {
    const bitmap = await createImageBitmap(new Blob([new Uint8Array(bytes)]));
    const c = document.createElement('canvas');
    c.width = bitmap.width;
    c.height = bitmap.height;
    c.getContext('2d')!.drawImage(bitmap, 0, 0);
    bitmap.close();
    const actual = c.getContext('2d')!.getImageData(0, 0, c.width, c.height).data;
    const preview = document
      .querySelector('canvas')!
      .getContext('2d')!
      .getImageData(0, 0, c.width, c.height).data;
    const original = (window as Window & { memeLayoutPixels?: ImageData }).memeLayoutPixels!.data;
    let mismatched = 0,
      leftChanged = 0;
    for (let i = 0; i < actual.length; i++) {
      if (actual[i] !== preview[i]) mismatched++;
      if (Math.floor(i / 4) % c.width < c.width / 2 && actual[i] !== original[i]) leftChanged++;
    }
    return { mismatched, leftChanged, width: c.width, height: c.height };
  }, Array.from(output.bytes));
  expect(comparison).toEqual({ mismatched: 0, leftChanged: 0, width: 600, height: 600 });
});

test('Mocking SpongeBob keeps mixed case and long preset captions recover without clipping', async ({
  page,
}) => {
  await openTemplate(page, 17);
  await page.getByText('Text style', { exact: true }).click();
  await expect(page.getByRole('checkbox', { name: 'Uppercase', exact: true })).not.toBeChecked();
  await page.locator('textarea').first().fill('iT wOrKs On My MaChInE');
  await ready(page);
  await page.getByText('Templates', { exact: true }).click();
  await page.getByRole('searchbox').fill('Two Buttons');
  await page.getByRole('button', { name: 'Two Buttons', exact: true }).click();
  await page.locator('textarea').nth(0).fill('é'.repeat(180));
  await page.locator('textarea').nth(1).fill('Đặng Thị Hồng — café\nline two');
  await ready(page);
  await expect(page.getByRole('alert')).toHaveCount(0);
  await page.getByRole('button', { name: 'Create meme', exact: true }).click();
  await expect(page.getByRole('link', { name: 'Download meme', exact: true })).toBeVisible();
});
