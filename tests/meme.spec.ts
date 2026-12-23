import { test, expect, type Page } from '@playwright/test';
import { Buffer } from 'node:buffer';
import { readFile } from 'node:fs/promises';
import { memeTemplates } from '../src/config/meme-templates';
import { fixture, downloadImage, inspectDownload } from './image-fixtures';

const labels = {
  en: {
    select: 'Select image',
    top: 'Top text',
    bottom: 'Bottom text',
    create: 'Create meme',
    download: 'Download meme',
    style: 'Text style',
    layout: 'White bars',
    overlay: 'On the image',
    reset: 'Reset',
    change: 'Change image',
  },
  fr: {
    select: 'Sélectionner une image',
    top: 'Texte du haut',
    bottom: 'Texte du bas',
    create: 'Créer le mème',
    download: 'Télécharger le mème',
    style: 'Style du texte',
    layout: 'Bandes blanches',
    overlay: 'Sur l’image',
    reset: 'Réinitialiser',
    change: 'Changer d’image',
  },
};
async function open(page: Page, locale: 'en' | 'fr' = 'en') {
  await page.goto(`${locale === 'fr' ? '/fr' : ''}/meme-generator/`);
  await expect(
    page.getByRole('button', { name: labels[locale].select, exact: true }),
  ).toBeEnabled();
}
async function upload(
  page: Page,
  locale: 'en' | 'fr' = 'en',
  format = 'image/png',
  width = 600,
  height = 400,
) {
  const file = await fixture(page, format, width, height, false);
  await page.locator('input[type=file]').setInputFiles(file);
  await expect(page.getByRole('textbox', { name: labels[locale].top, exact: true })).toBeVisible();
  await ready(page);
  return file;
}
async function ready(page: Page) {
  await expect(page.locator('figure')).toHaveAttribute('aria-busy', 'false');
  await expect(page.locator('canvas')).toBeVisible();
}
async function pixels(page: Page, bytes?: Buffer) {
  return page.evaluate(
    async (data) => {
      let canvas: HTMLCanvasElement;
      if (data) {
        const bitmap = await createImageBitmap(new Blob([new Uint8Array(data)]));
        canvas = document.createElement('canvas');
        canvas.width = bitmap.width;
        canvas.height = bitmap.height;
        canvas.getContext('2d')!.drawImage(bitmap, 0, 0);
        bitmap.close();
      } else canvas = document.querySelector('canvas')!;
      return {
        width: canvas.width,
        height: canvas.height,
        data: Array.from(
          canvas.getContext('2d')!.getImageData(0, 0, canvas.width, canvas.height).data,
        ),
      };
    },
    bytes ? Array.from(bytes) : null,
  );
}
for (const locale of ['en', 'fr'] as const) {
  test(`${locale} meme captions are baked into full PNG output and match live preview`, async ({
    page,
  }, info) => {
    // Three full-image pixel transfers; they ran past 30 s with three browser suites in
    // parallel containers on the local CI.
    test.slow();
    await open(page, locale);
    const uploads: string[] = [],
      errors: string[] = [];
    page.on('request', (request) => {
      if (request.method() !== 'GET') uploads.push(request.url());
    });
    page.on('pageerror', (error) => errors.push(error.message));
    const file = await upload(page, locale);
    const original = await pixels(page, file.buffer);
    await page
      .getByRole('textbox', { name: labels[locale].top, exact: true })
      .fill('Đặng Thị Hồng — déjà vu');
    await page
      .getByRole('textbox', { name: labels[locale].bottom, exact: true })
      .fill('When the build finally passes\nMột dòng nữa');
    await ready(page);
    const preview = await pixels(page);
    await page.getByRole('button', { name: labels[locale].create, exact: true }).click();
    await expect(
      page.getByRole('link', { name: labels[locale].download, exact: true }),
    ).toBeFocused();
    const output = await downloadImage(page, labels[locale].download);
    expect(output.name).toBe('transparent-meme.png');
    const actual = await pixels(page, output.bytes);
    expect({ width: actual.width, height: actual.height }).toEqual({ width: 600, height: 400 });
    expect(Buffer.from(actual.data).equals(Buffer.from(preview.data))).toBe(true);
    let changed = 0;
    for (let i = 0; i < actual.data.length; i += 4)
      if (
        actual.data[i] !== original.data[i] ||
        actual.data[i + 1] !== original.data[i + 1] ||
        actual.data[i + 2] !== original.data[i + 2]
      )
        changed++;
    expect(changed).toBeGreaterThan(300);
    const middle = (200 * 600 + 300) * 4;
    expect(actual.data.slice(middle, middle + 4)).toEqual(original.data.slice(middle, middle + 4));
    expect(uploads).toEqual([]);
    expect(errors).toEqual([]);
    await page
      .getByRole('textbox', { name: labels[locale].bottom, exact: true })
      .fill('Updated punchline');
    await expect(page.locator('a[download]')).toHaveCount(0);
    await page.setViewportSize({ width: 390, height: 900 });
    await page.screenshot({ path: info.outputPath(`meme-${locale}-mobile.png`), fullPage: true });
  });
}

test('white bars add height without scaling or losing any original pixels or transparency', async ({
  page,
}) => {
  await open(page);
  const file = await fixture(page, 'image/png', 400, 300, true);
  await page.locator('input[type=file]').setInputFiles(file);
  const before = await pixels(page, file.buffer);
  await page.getByRole('textbox', { name: 'Top text', exact: true }).fill('Expectation vs reality');
  await page.getByRole('radio', { name: 'White bars', exact: true }).check();
  await ready(page);
  const preview = await pixels(page);
  await page.getByRole('button', { name: 'Create meme', exact: true }).click();
  const out = await downloadImage(page, 'Download meme');
  const after = await pixels(page, out.bytes);
  expect(after.width).toBe(400);
  expect(after.height).toBeGreaterThan(300);
  const bandHeight = after.height - 300;
  expect(Buffer.from(after.data.slice(bandHeight * 400 * 4)).equals(Buffer.from(before.data))).toBe(
    true,
  );
  expect(after.data.slice(0, 4)).toEqual([255, 255, 255, 255]);
  expect(Buffer.from(after.data).equals(Buffer.from(preview.data))).toBe(true);
});

for (const format of ['image/jpeg', 'image/webp']) {
  test(`meme preserves ${format} or reports unsupported encoding without switching format`, async ({
    page,
  }) => {
    await open(page);
    let file = await fixture(page, format, 320, 240, false);
    if (format === 'image/webp' && file.mimeType !== 'image/webp')
      file = {
        name: 'meme-source.webp',
        mimeType: 'image/webp',
        buffer: await readFile(new URL('./fixtures/meme-source.webp', import.meta.url)),
      };
    await page.locator('input[type=file]').setInputFiles(file);
    await page.getByRole('textbox', { name: 'Top text', exact: true }).fill('REAL FILES ONLY');
    await page.getByRole('button', { name: 'Create meme', exact: true }).click();
    const link = page.getByRole('link', { name: 'Download meme', exact: true });
    await expect(link.or(page.getByRole('alert'))).toBeVisible();
    if (await link.isVisible()) {
      const out = await downloadImage(page, 'Download meme');
      expect(out.name).toMatch(new RegExp(`-meme\\.${format === 'image/jpeg' ? 'jpg' : 'webp'}$`));
      expect(await inspectDownload(page, out.bytes, format)).toMatchObject({
        width: 320,
        height: 240,
      });
      expect(
        format === 'image/webp'
          ? out.bytes.subarray(0, 4).toString()
          : out.bytes.subarray(0, 2).toString('hex'),
      ).toBe(format === 'image/webp' ? 'RIFF' : 'ffd8');
    } else {
      await expect(page.getByRole('alert')).toContainText('cannot encode WebP');
      await expect(page.locator('a[download]')).toHaveCount(0);
    }
  });
}

test('all starter templates load from this site and keep captions when switching', async ({
  page,
}) => {
  await open(page);
  const external: string[] = [];
  page.on('request', (r) => {
    if (new URL(r.url()).hostname !== '127.0.0.1' && !r.url().startsWith('blob:'))
      external.push(r.url());
  });
  await page.getByRole('button', { name: 'The knowing look', exact: true }).click();
  await page.getByRole('textbox', { name: 'Top text', exact: true }).fill('SAME CAPTION');
  await page.getByText('Templates', { exact: true }).click();
  for (const name of ['The Scream', 'Space break', 'American Gothic']) {
    await page.getByRole('button', { name, exact: true }).click();
    await expect(page.getByRole('button', { name, exact: true })).toHaveAttribute(
      'aria-pressed',
      'true',
    );
    await ready(page);
    await expect(page.getByRole('textbox', { name: 'Top text', exact: true })).toHaveValue(
      'SAME CAPTION',
    );
  }
  await page.getByRole('button', { name: 'Create meme', exact: true }).click();
  const out = await downloadImage(page, 'Download meme');
  expect(out.name).toBe('gothic-meme.jpg');
  expect(external).toEqual([]);
});

test('templates recover from fetch failure; last selection wins and reset restores the empty workspace', async ({
  page,
}) => {
  await open(page);
  await page.route('**/meme-templates/ducreux.jpg', (route) =>
    route.fulfill({ status: 503, body: 'unavailable' }),
  );
  await page.getByRole('button', { name: 'The knowing look', exact: true }).click();
  await expect(page.getByRole('alert')).toContainText('template could not be loaded');
  await page.unroute('**/meme-templates/ducreux.jpg');
  let release: (() => void) | undefined;
  const gate = new Promise<void>((resolve) => {
    release = resolve;
  });
  await page.route('**/meme-templates/ducreux.jpg', async (route) => {
    await gate;
    await route.continue().catch(() => {});
  });
  await page.getByRole('button', { name: 'The knowing look', exact: true }).click();
  await page.getByRole('button', { name: 'Space break', exact: true }).click();
  await expect(page.getByRole('group', { name: 'Source image', exact: true })).toContainText(
    'astronaut.jpg',
  );
  release!();
  await ready(page);
  await expect(page.getByRole('group', { name: 'Source image', exact: true })).toContainText(
    'astronaut.jpg',
  );
  await page.getByRole('button', { name: 'Reset', exact: true }).click();
  await expect(page.getByRole('button', { name: 'Select image', exact: true })).toBeEnabled();
});

test('invalid files, empty captions and tiny images have honest errors and can recover', async ({
  page,
}) => {
  await open(page, 'fr');
  await page
    .locator('input[type=file]')
    .setInputFiles({ name: 'bad.svg', mimeType: 'image/svg+xml', buffer: Buffer.from('<svg/>') });
  await expect(page.getByRole('alert')).toContainText('Ce format d’image n’est pas pris en charge');
  await upload(page, 'fr');
  await expect(page.getByRole('button', { name: 'Créer le mème', exact: true })).toBeDisabled();
  await page.getByRole('textbox', { name: 'Texte du haut', exact: true }).fill('   \n  ');
  await expect(page.getByRole('button', { name: 'Créer le mème', exact: true })).toBeDisabled();
  await page.locator('input[type=file]').setInputFiles(await fixture(page, 'image/png', 2, 2));
  await page.getByRole('textbox', { name: 'Texte du haut', exact: true }).fill('TOO SMALL');
  await expect(page.getByRole('alert')).toContainText('Ces légendes ne tiennent pas');
  await page.locator('input[type=file]').setInputFiles(await fixture(page, 'image/png', 600, 400));
  await ready(page);
  await expect(page.getByRole('alert')).toHaveCount(0);
});

test('changing style updates output and long words, accents and line breaks stay inside the image', async ({
  page,
}) => {
  await open(page);
  await upload(page);
  await page.getByRole('textbox', { name: 'Top text', exact: true }).fill('é'.repeat(180));
  await page
    .getByRole('textbox', { name: 'Bottom text', exact: true })
    .fill('Đặng Thị Hồng\nline two 😄');
  await page.getByText('Text style', { exact: true }).click();
  await page.getByRole('combobox', { name: 'Font', exact: true }).selectOption('clean');
  await page.getByRole('checkbox', { name: 'Uppercase', exact: true }).uncheck();
  await page.getByRole('checkbox', { name: 'Text outline', exact: true }).uncheck();
  await page.getByLabel('Text color', { exact: true }).fill('#ff0000');
  await ready(page);
  const before = await pixels(page);
  await page.getByRole('button', { name: 'Create meme', exact: true }).click();
  const out = await downloadImage(page, 'Download meme');
  expect(Buffer.from((await pixels(page, out.bytes)).data).equals(Buffer.from(before.data))).toBe(
    true,
  );
  await expect(page.getByRole('alert')).toHaveCount(0);
});

test('encoding failure never creates a fake download; retry and reset while saving clean up resources', async ({
  page,
}) => {
  await open(page);
  await upload(page);
  await page.getByRole('textbox', { name: 'Top text', exact: true }).fill('KEEP IT REAL');
  await ready(page);
  await page.evaluate(() => {
    const state = window as Window & { savedToBlob?: typeof HTMLCanvasElement.prototype.toBlob };
    state.savedToBlob = HTMLCanvasElement.prototype.toBlob;
    HTMLCanvasElement.prototype.toBlob = function (callback) {
      callback(null);
    };
  });
  await page.getByRole('button', { name: 'Create meme', exact: true }).click();
  await expect(page.getByRole('alert')).toContainText('could not save this image');
  await expect(page.locator('a[download]')).toHaveCount(0);
  await page.evaluate(() => {
    const native = (window as Window & { savedToBlob?: typeof HTMLCanvasElement.prototype.toBlob })
      .savedToBlob;
    if (!native) throw new Error('Test encoder was not saved');
    HTMLCanvasElement.prototype.toBlob = function (callback, type, quality) {
      native.call(this, (blob) => setTimeout(() => callback(blob), 150), type, quality);
    };
  });
  await page.getByRole('button', { name: 'Create meme', exact: true }).click();
  await page.getByRole('button', { name: 'Reset', exact: true }).click();
  await expect(page.getByRole('button', { name: 'Select image', exact: true })).toBeEnabled();
  await expect(page.locator('a[download]')).toHaveCount(0);
  await upload(page);
  await page.getByRole('textbox', { name: 'Top text', exact: true }).fill('WORKS AGAIN');
  await page.getByRole('button', { name: 'Create meme', exact: true }).click();
  await expect(page.getByRole('link', { name: 'Download meme', exact: true })).toBeVisible();
});

test('responsive navigation, SEO, templates and footer warning work in both languages', async ({
  page,
  browser,
}, info) => {
  for (const locale of ['en', 'fr'] as const) {
    await open(page, locale);
    for (const width of [320, 390, 768, 1024, 1440]) {
      await page.setViewportSize({ width, height: 900 });
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(
        true,
      );
    }
    await page.setViewportSize({ width: 1280, height: 900 });
    await page
      .getByRole('button', { name: locale === 'fr' ? 'Autres outils' : 'More tools', exact: true })
      .click();
    await expect(page.locator('#header-more-tools')).toBeVisible();
    await expect(page.locator('#header-more-tools a[href$="/meme-generator/"]')).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(page.locator('#header-more-tools')).not.toBeVisible();
    await upload(page, locale);
    await page.getByRole('textbox', { name: labels[locale].top, exact: true }).fill('Local only');
    await page.locator('[data-language-selector] summary').click();
    await page.locator('[data-language-link]').first().click();
    await expect(page.locator('[data-language-confirm]')).toBeVisible();
    await page.locator('[data-language-cancel]').click();
    await expect(page.getByRole('textbox', { name: labels[locale].top, exact: true })).toHaveValue(
      'Local only',
    );
    await page.setViewportSize({ width: 390, height: 900 });
    await page.screenshot({ path: info.outputPath(`meme-${locale}-editing.png`), fullPage: true });
    await expect(page.locator('link[rel=canonical]')).toHaveAttribute(
      'href',
      `https://imagefold.site${locale === 'fr' ? '/fr' : ''}/meme-generator/`,
    );
    await expect(page.locator('html')).toHaveAttribute('lang', locale);
  }
  const context = await browser.newContext({ javaScriptEnabled: false });
  try {
    const p = await context.newPage();
    await p.goto('/fr/meme-generator/');
    await expect(p.locator('h1')).toHaveText('Créer des memes en ligne');
    await expect(p.locator('noscript p')).toContainText('Activez JavaScript');
    await expect(p.locator('main')).toContainText('Les sources des modèles');
  } finally {
    await context.close();
  }
});

test('French font failure gives a working preview retry without losing captions', async ({
  page,
}) => {
  await open(page, 'fr');
  await upload(page, 'fr');
  await page.evaluate(() => {
    const w = window as Window & { memeFontLoad?: FontFaceSet['load'] };
    w.memeFontLoad = document.fonts.load;
    document.fonts.load = () => {
      throw new Error('test font unavailable');
    };
  });
  await page.getByRole('textbox', { name: 'Texte du haut', exact: true }).fill('Café — réessayez');
  await expect(page.getByRole('alert')).toContainText(
    'La police des légendes n’a pas pu être chargée',
  );
  await expect(page.getByRole('button', { name: 'Créer le mème', exact: true })).toBeDisabled();
  await page.evaluate(() => {
    const load = (window as Window & { memeFontLoad?: FontFaceSet['load'] }).memeFontLoad;
    if (!load) throw new Error('Missing test font loader');
    document.fonts.load = load;
  });
  await page.getByRole('button', { name: 'Réessayer l’aperçu', exact: true }).click();
  await ready(page);
  await expect(page.getByRole('alert')).toHaveCount(0);
  await expect(page.getByRole('textbox', { name: 'Texte du haut', exact: true })).toHaveValue(
    'Café — réessayez',
  );
  await page.getByRole('button', { name: 'Créer le mème', exact: true }).click();
  await expect(page.getByRole('link', { name: 'Télécharger le mème', exact: true })).toBeVisible();
});

async function solidFile(page: Page, width: number, height: number) {
  const bytes = await page.evaluate(
    async ({ width, height }) => {
      const c = document.createElement('canvas');
      c.width = width;
      c.height = height;
      const ctx = c.getContext('2d')!;
      ctx.fillStyle = '#557799';
      ctx.fillRect(0, 0, width, height);
      const blob = await new Promise<Blob>((resolve) =>
        c.toBlob((blob) => resolve(blob!), 'image/png'),
      );
      c.width = c.height = 0;
      return Array.from(new Uint8Array(await blob.arrayBuffer()));
    },
    { width, height },
  );
  return { name: 'large.png', mimeType: 'image/png', buffer: Buffer.from(bytes) };
}

test('20 MP source has a bounded preview and a real full-resolution captioned download', async ({
  page,
}) => {
  await open(page);
  await page.locator('input[type=file]').setInputFiles(await solidFile(page, 5000, 4000));
  await page.getByRole('textbox', { name: 'Top text', exact: true }).fill('FULL SIZE');
  await ready(page);
  const size = await page
    .locator('canvas')
    .evaluate((c: HTMLCanvasElement) => ({ width: c.width, height: c.height }));
  expect(Math.max(size.width, size.height)).toBeLessThanOrEqual(1200);
  await page.getByRole('button', { name: 'Create meme', exact: true }).click();
  const output = await downloadImage(page, 'Download meme');
  expect(output.bytes.readUInt32BE(16)).toBe(5000);
  expect(output.bytes.readUInt32BE(20)).toBe(4000);
  expect(
    await page.evaluate(async (bytes) => {
      const bitmap = await createImageBitmap(new Blob([new Uint8Array(bytes)]));
      const result = { width: bitmap.width, height: bitmap.height };
      bitmap.close();
      return result;
    }, Array.from(output.bytes)),
  ).toEqual({ width: 5000, height: 4000 });
});

test('added caption bars cannot exceed the output edge limit; overlay can recover', async ({
  page,
}) => {
  await open(page);
  await page.locator('input[type=file]').setInputFiles(await solidFile(page, 1000, 16000));
  await page.getByRole('textbox', { name: 'Top text', exact: true }).fill('TOP');
  await page.getByRole('textbox', { name: 'Bottom text', exact: true }).fill('BOTTOM');
  await page.getByText('Text style', { exact: true }).click();
  await page.getByRole('slider', { name: /Text size/ }).fill('16');
  await page.getByRole('radio', { name: 'White bars', exact: true }).check();
  await expect(page.getByRole('alert')).toContainText('exceeds 64 megapixels or 16,383 pixels');
  await expect(page.getByRole('button', { name: 'Create meme', exact: true })).toBeDisabled();
  await page.getByRole('radio', { name: 'On the image', exact: true }).check();
  await ready(page);
  await expect(page.getByRole('alert')).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'Create meme', exact: true })).toBeEnabled();
});

const requestedTemplates = [
  'Drake Hotline Bling',
  'Two Buttons',
  'Distracted Boyfriend',
  'Bernie I Am Once Again Asking For Your Support',
  'UNO Draw 25 Cards',
  'Left Exit 12 Off Ramp',
  "Gru's Plan",
  'Epic Handshake',
  'Disaster Girl',
  'Running Away Balloon',
  'Sad Pablo Escobar',
  'X, X Everywhere',
  'Marked Safe From',
  'Change My Mind',
  "Y'all Got Any More Of That",
  'Woman Yelling At Cat',
  'Batman Slapping Robin',
  'Mocking Spongebob',
  'Ancient Aliens',
  'One Does Not Simply',
  'Is This A Pigeon',
  'Oprah You Get A',
  'Bike Fall',
  "They're The Same Picture",
  'Expanding Brain',
  "This Is Where I'd Put My Trophy If I Had One",
];

test('all 26 requested templates and their thumbnails are real, decodable local JPEGs', async ({
  page,
}) => {
  await open(page);
  expect(memeTemplates).toHaveLength(30);
  const buttons = page.locator('button[aria-pressed]');
  for (const name of requestedTemplates)
    await expect(buttons.filter({ hasText: name })).toHaveCount(1);
  const decoded = await page.evaluate(
    async (templates) => {
      const results = [];
      for (const template of templates) {
        for (const path of [template.image, template.thumbnail]) {
          const response = await fetch(path);
          if (!response.ok) throw new Error(`Missing template ${path}`);
          const blob = await response.blob();
          const bytes = new Uint8Array(await blob.arrayBuffer());
          const bitmap = await createImageBitmap(blob);
          results.push({
            path,
            width: bitmap.width,
            height: bitmap.height,
            jpeg: bytes[0] === 255 && bytes[1] === 216,
            type: blob.type,
          });
          bitmap.close();
        }
      }
      return results;
    },
    memeTemplates.slice(0, 26).map(({ image, thumbnail }) => ({ image, thumbnail })),
  );
  expect(decoded).toHaveLength(52);
  for (const result of decoded) {
    expect(result.jpeg).toBe(true);
    expect(result.type).toBe('image/jpeg');
    expect(result.height).toBeGreaterThan(0);
    expect(result.width).toBeGreaterThan(0);
    if (result.path.includes('-thumb')) expect(result.width).toBeLessThanOrEqual(250);
  }
});

for (const locale of ['en', 'fr'] as const) {
  test(`${locale} template search is compact, preserves captions and exports a requested meme`, async ({
    page,
  }) => {
    await open(page, locale);
    const search = page.getByRole('searchbox', {
      name: locale === 'fr' ? 'Rechercher un modèle' : 'Search templates',
      exact: true,
    });
    await search.fill('not-a-real-meme-name');
    await expect(page.locator('button[aria-pressed]')).toHaveCount(0);
    await expect(
      page.getByText(locale === 'fr' ? /Aucun modèle trouvé/ : /No templates found/),
    ).toBeVisible();
    await search.fill('TWO BUTTONS');
    await expect(page.locator('button[aria-pressed]')).toHaveCount(1);
    const thumbnail = page.getByRole('button', { name: 'Two Buttons', exact: true }).locator('img');
    await expect(thumbnail).toHaveCSS('object-fit', 'contain');
    await page.getByRole('button', { name: 'Two Buttons', exact: true }).click();
    await page.locator('textarea').first().fill('KEEP THIS CAPTION');
    await ready(page);
    await page.getByText(locale === 'fr' ? 'Modèles' : 'Templates', { exact: true }).click();
    await search.fill('they’re the same picture');
    await page.getByRole('button', { name: "They're The Same Picture", exact: true }).click();
    await ready(page);
    await expect(page.locator('textarea').first()).toHaveValue('KEEP THIS CAPTION');
    await search.fill('drake');
    await page.getByRole('button', { name: 'Drake Hotline Bling', exact: true }).click();
    await ready(page);
    await page.getByRole('button', { name: labels[locale].create, exact: true }).click();
    const output = await downloadImage(page, labels[locale].download);
    expect(output.name).toBe('drake-hotline-bling-meme.jpg');
    expect(await inspectDownload(page, output.bytes, 'image/jpeg')).toMatchObject({
      width: 1200,
      height: 1200,
    });
    await search.fill('');
    await expect(page.locator('button[aria-pressed]')).toHaveCount(30);
    await page.setViewportSize({ width: 320, height: 900 });
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(
      true,
    );
    const grid = page.locator('div.grid.max-h-96').first();
    expect(
      await grid.evaluate((el) => el.scrollHeight > el.clientHeight && el.clientHeight <= 384),
    ).toBe(true);
  });
}
