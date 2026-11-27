import { test, expect, type Page } from '@playwright/test';
import { Buffer } from 'node:buffer';
import en from '../src/i18n/en.json' with { type: 'json' };
import fr from '../src/i18n/fr.json' with { type: 'json' };
import es from '../src/i18n/es.json' with { type: 'json' };
import ptBr from '../src/i18n/pt-br.json' with { type: 'json' };
import { locales } from '../src/config/locales';
import { routes } from '../src/config/routes';
import { fixture, downloadImage, inspectDownload } from './image-fixtures';

const tools = ['compress', 'convert', 'resize', 'crop', 'rotate', 'watermark'] as const;
async function open(page: Page, tool: (typeof tools)[number]) {
  await page.goto(`/fr${routes[tool]}`);
  await expect(
    page.getByRole('button', { name: /^Sélectionner (une image|des images)$/ }),
  ).toBeEnabled();
}
async function noEnglish(page: Page, messages: Record<string, string> = fr) {
  const words = Object.entries(en)
    .filter(([key, value]) => value !== messages[key] && value.length >= 5)
    .map(([, value]) => value);
  const leaks = await page.evaluate((words) => {
    const dictionary = new Set(words);
    const result: string[] = [];
    const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    let current;
    while ((current = walker.nextNode())) {
      if (current.parentElement?.closest('script,style')) continue;
      const text = current.textContent?.replace(/\s+/g, ' ').trim();
      if (text && dictionary.has(text)) result.push(text);
    }
    for (const node of document.querySelectorAll(
      '[aria-label],[alt],[title],[aria-valuetext],[placeholder]',
    )) {
      for (const attribute of ['aria-label', 'alt', 'title', 'aria-valuetext', 'placeholder']) {
        const value = node.getAttribute(attribute);
        if (value && dictionary.has(value)) result.push(value);
      }
    }
    return result;
  }, words);
  expect(leaks).toEqual([]);
}

for (const [code, messages] of [
  ['fr', fr],
  ['es', es],
  ['pt-br', ptBr],
] as const) {
  test(`all ${code} pages are complete in server HTML with reciprocal SEO and local navigation`, async ({
    browser,
  }) => {
    test.slow();
    const context = await browser.newContext({ javaScriptEnabled: false });
    const page = await context.newPage();
    try {
      for (const path of Object.values(routes)) {
        await page.goto(`/${code}${path}`);
        await expect(page.locator('html')).toHaveAttribute('lang', locales[code].languageTag);
        await expect(page.locator('html')).toHaveAttribute('dir', 'ltr');
        await expect(page.locator('h1')).toHaveCount(1);
        await expect(page.locator('link[rel=canonical]')).toHaveAttribute(
          'href',
          `https://imagefold.site/${code}${path}`,
        );
        for (const [lang, target] of [
          ['en', path],
          ['fr', `/fr${path}`],
          ['es', `/es${path}`],
          ['pt-BR', `/pt-br${path}`],
          ['x-default', path],
        ]) {
          await expect(page.locator(`link[hreflang="${lang}"]`)).toHaveAttribute(
            'href',
            `https://imagefold.site${target}`,
          );
        }
        await expect(page.locator('meta[property="og:image"]')).toHaveAttribute(
          'content',
          `https://imagefold.site/og-image-${code}.png`,
        );
        await expect(page.locator('meta[name="twitter:card"]')).toHaveAttribute(
          'content',
          'summary_large_image',
        );
        await expect(page.locator('meta[name=robots]')).toHaveCount(0);
        expect(await page.locator('main').innerText()).not.toMatch(
          /Coming soon|Before you|All image tools/,
        );
        const unlocalizedLinks = await page
          .locator('a[href^="/"]')
          .evaluateAll(
            (links, prefix) =>
              links.map((a) => a.getAttribute('href')!).filter((href) => !href.startsWith(prefix)),
            `/${code}/`,
          );
        // The only links to other locales are the labelled language switches.
        for (const href of unlocalizedLinks)
          await expect(page.locator(`a[href="${href}"]`).first()).toHaveAttribute(
            'data-language-link',
            '',
          );
        await noEnglish(page, messages);
        await page.locator('[data-language-selector] summary').click();
        const english = page.locator('[data-language-link][lang=en]');
        await expect(english).toHaveAttribute('href', path);
        await english.click();
        await expect(page.locator('html')).toHaveAttribute('lang', 'en');
        await expect(page.locator(`link[hreflang="${locales[code].languageTag}"]`)).toHaveAttribute(
          'href',
          `https://imagefold.site/${code}${path}`,
        );
      }
    } finally {
      await context.close();
    }
  });
}

test('the sitemap lists every page in every language', async ({ request }) => {
  const xml = await (await request.get('/sitemap-0.xml')).text();
  const locations = [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]);
  // 22 tool and info pages and 4 blog pages (index and three articles) in each of four languages.
  expect(locations).toHaveLength(104);
  for (const path of Object.values(routes)) {
    expect(locations).toContain(`https://imagefold.site${path}`);
    expect(locations).toContain(`https://imagefold.site/fr${path}`);
    expect(locations).toContain(`https://imagefold.site/es${path}`);
    expect(locations).toContain(`https://imagefold.site/pt-br${path}`);
  }
  for (const code of ['fr', 'es', 'pt-br'])
    expect(locations).toContain(`https://imagefold.site/${code}/blog/heic-to-jpg/`);
  expect(locations.join()).not.toContain('404');
});

for (const tool of tools) {
  test(`French ${tool}: real download, accessible result and localized filename without uploads`, async ({
    page,
  }) => {
    await open(page, tool);
    const errors: string[] = [];
    const uploads: string[] = [];
    page.on('pageerror', (error) => errors.push(error.message));
    page.on('request', (request) => {
      if (request.method() !== 'GET') uploads.push(request.url());
    });
    const file = await fixture(page, tool === 'compress' ? 'image/jpeg' : 'image/png', 600, 400);
    await page.locator('input[type=file]').first().setInputFiles(file);
    let link: string,
      suffix: string,
      width = 600,
      height = 400;
    if (tool === 'compress') {
      link = 'Télécharger l’image compressée';
      suffix = 'compressee.jpg';
      const compare = page.getByRole('slider', { name: 'Comparaison des images' });
      await expect(compare).toBeVisible();
      await compare.press('ArrowRight');
      await expect(compare).toHaveAttribute('aria-valuetext', /49 %.*compressée/);
    } else if (tool === 'convert') {
      await page.getByRole('radio', { name: /JPG/ }).check();
      await page.getByRole('button', { name: 'Convertir en JPG', exact: true }).click();
      link = 'Télécharger JPG';
      suffix = 'convertie.jpg';
    } else if (tool === 'resize') {
      await page.getByRole('textbox', { name: 'Largeur', exact: true }).fill('300');
      await expect(page.getByRole('textbox', { name: 'Hauteur', exact: true })).toHaveValue('200');
      await page.getByRole('button', { name: 'Redimensionner une image', exact: true }).click();
      link = 'Télécharger l’image redimensionnée';
      suffix = '300x200.png';
      width = 300;
      height = 200;
    } else if (tool === 'crop') {
      for (const [name, value] of [
        ['X', '0'],
        ['Y', '0'],
        ['Largeur', '300'],
        ['Hauteur', '200'],
      ])
        await page.getByRole('textbox', { name, exact: true }).fill(value!);
      await page.getByRole('button', { name: 'Recadrer une image', exact: true }).click();
      link = 'Télécharger l’image recadrée';
      suffix = 'recadree.png';
      width = 300;
      height = 200;
    } else if (tool === 'rotate') {
      await page
        .getByRole('button', { name: 'Pivoter de 90 degrés à droite', exact: true })
        .click();
      await page.getByRole('button', { name: 'Appliquer les modifications', exact: true }).click();
      link = 'Télécharger l’image pivotée';
      suffix = 'pivotee.png';
      width = 400;
      height = 600;
    } else {
      await page
        .getByRole('textbox', { name: 'Texte du filigrane', exact: true })
        .fill('Été à Paris — © Mon travail');
      await page
        .getByRole('button', { name: 'Déplacer le filigrane', exact: true })
        .press('ArrowRight');
      await page.getByRole('button', { name: 'Appliquer le filigrane', exact: true }).click();
      link = 'Télécharger l’image avec filigrane';
      suffix = 'filigrane.png';
    }
    await expect(page.getByRole('link', { name: link, exact: true })).toBeVisible();
    const download = await downloadImage(page, link);
    expect(download.name).toContain(file.name.replace(/\.[^.]+$/, '') + '-');
    expect(download.name).toMatch(new RegExp(suffix.replace('.', '\\.') + '$'));
    expect(
      await inspectDownload(
        page,
        download.bytes,
        tool === 'compress' || tool === 'convert' ? 'image/jpeg' : 'image/png',
      ),
    ).toMatchObject({ width, height });
    await noEnglish(page);
    expect(errors).toEqual([]);
    expect(uploads).toEqual([]);
    const schema = JSON.parse(
      (await page.locator('script[type="application/ld+json"]').last().textContent()) || '{}',
    );
    expect(schema['@graph'][0].inLanguage).toBe('fr');
    expect(schema['@graph'][1].itemListElement[0].name).toBe('Accueil');
  });

  test(`French ${tool}: errors translate and a valid image recovers`, async ({ page }) => {
    await open(page, tool);
    await page
      .locator('input[type=file]')
      .first()
      .setInputFiles({
        name: 'broken.jpg',
        mimeType: 'image/jpeg',
        buffer: Buffer.from('not an image'),
      });
    await expect(page.getByRole('alert')).toContainText(
      'Ce format d’image n’est pas pris en charge.',
    );
    await noEnglish(page);
    await page
      .locator('input[type=file]')
      .first()
      .setInputFiles(await fixture(page, 'image/png', 600, 400));
    await expect(page.getByRole('group', { name: 'Image source', exact: true })).toBeVisible();
    await expect(page.getByRole('alert')).toHaveCount(0);
    await noEnglish(page);
  });
}

test('footer warns before losing local edits, cancel preserves result, reset removes the warning', async ({
  page,
}) => {
  await open(page, 'compress');
  await page.locator('input[type=file]').setInputFiles(await fixture(page));
  const result = page.getByRole('link', { name: 'Télécharger l’image compressée', exact: true });
  await expect(result).toBeVisible();
  const url = await result.getAttribute('href');
  await page.locator('[data-language-selector] summary').click();
  await page.locator('[data-language-link]').first().click();
  await expect(page.locator('[data-language-confirm]')).toBeVisible();
  await expect(page).toHaveURL(/\/fr\/compress-image\/$/);
  await page.getByRole('button', { name: 'Rester ici', exact: true }).click();
  await expect(result).toHaveAttribute('href', url!);
  await expect(page.locator('[data-language-link]').first()).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(page.locator('[data-language-selector] summary')).toBeFocused();
  await page.getByRole('button', { name: 'Réinitialiser', exact: true }).click();
  await page.locator('[data-language-selector] summary').click();
  await page.locator('[data-language-link]').first().click();
  await expect(page).toHaveURL(/(?<!fr)\/compress-image\/$/);
  await expect(page.locator('html')).toHaveAttribute('lang', 'en');
  await page.goto('/fr/resize-image/');
  await expect(
    page.getByRole('button', { name: /^Sélectionner (une image|des images)$/ }),
  ).toBeEnabled();
  await page.locator('input[type=file]').setInputFiles(await fixture(page));
  await page.locator('[data-language-selector] summary').click();
  await page.locator('[data-language-link]').first().click();
  await page.locator('[data-language-continue]').click();
  await expect(page.locator('html')).toHaveAttribute('lang', 'en');
  await expect(page.getByRole('button', { name: /^Select images?$/ })).toBeVisible();
});

test('French numeric input rejects decimals and exponent notation, formats byte counts and catches encoder failure', async ({
  page,
}) => {
  await open(page, 'resize');
  await page.locator('input[type=file]').setInputFiles(await fixture(page, 'image/png', 1000, 800));
  const width = page.getByRole('textbox', { name: 'Largeur', exact: true });
  for (const invalid of ['1,5', '1.5', '1e3', '-1', '0']) {
    await width.fill(invalid);
    await expect(
      page.getByText('Saisissez un nombre entier positif pour la largeur et la hauteur.', {
        exact: true,
      }),
    ).toBeVisible();
  }
  await width.fill('20000');
  await expect(
    page.getByText('Chaque côté doit mesurer au maximum 16 383 pixels.', { exact: true }),
  ).toBeVisible();
  await width.fill('300');
  await page.evaluate(() => {
    HTMLCanvasElement.prototype.toBlob = function (callback) {
      callback(null);
    };
  });
  await page.getByRole('button', { name: 'Redimensionner une image', exact: true }).click();
  await expect(page.getByRole('alert')).toContainText(
    'Votre navigateur n’a pas pu enregistrer cette image.',
  );
  await noEnglish(page);
  await expect(page.getByRole('group', { name: 'Image source', exact: true })).toContainText(
    /1[\s\u202f]000 × 800 px.*[KM]io/,
  );
});

test('French layouts and footer stay usable at mobile widths and enlarged text', async ({
  page,
}, info) => {
  for (const tool of tools) {
    await open(page, tool);
    await page
      .locator('input[type=file]')
      .first()
      .setInputFiles(await fixture(page, 'image/png', 600, 400));
    for (const width of [320, 390, 768, 1024, 1440]) {
      await page.setViewportSize({ width, height: 900 });
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(
        true,
      );
    }
    await page.setViewportSize({ width: 390, height: 900 });
    await page.screenshot({ path: info.outputPath(`fr-${tool}-mobile.png`), fullPage: true });
    await noEnglish(page);
  }
  await page.goto('/fr/');
  await page.evaluate(() => {
    document.documentElement.style.fontSize = '200%';
  });
  await page.setViewportSize({ width: 640, height: 900 });
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  await page.locator('[data-language-selector] summary').scrollIntoViewIfNeeded();
  await page.locator('[data-language-selector] summary').press('Space');
  await expect(page.locator('[data-language-link]').first()).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.locator('[data-language-selector] details')).not.toHaveAttribute('open');
});

test('Spanish tools work on the device and name downloads in Spanish', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await page.goto('/es/crop-image/');
  await expect(page.getByRole('button', { name: 'Seleccionar imagen', exact: true })).toBeEnabled();
  const file = await fixture(page, 'image/png', 640, 480);
  await page.locator('input[type=file]').setInputFiles(file);
  await page.getByRole('button', { name: 'Recortar imagen', exact: true }).click();
  const download = await downloadImage(page, 'Descargar imagen recortada');
  expect(download.name).toMatch(/-recortada\.png$/);
  await noEnglish(page, es);

  await page.goto('/es/notes-app-mockup/');
  await page.getByLabel('Título', { exact: true }).fill('Lista de la compra');
  await page.getByLabel('Fecha (opcional)').fill('2026-11-25T14:30');
  const pending = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Descargar PNG', exact: true }).click();
  expect((await pending).suggestedFilename()).toBe('maqueta-nota.png');
  await expect(page.getByRole('status', { name: 'Estado de la maqueta' })).toContainText(
    'Imagen guardada',
  );
  await noEnglish(page, es);
  expect(errors).toEqual([]);
});

test('Brazilian Portuguese tools name downloads in Portuguese', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await page.goto('/pt-br/crop-image/');
  await expect(page.getByRole('button', { name: 'Selecionar imagem', exact: true })).toBeEnabled();
  await page.locator('input[type=file]').setInputFiles(await fixture(page, 'image/png', 640, 480));
  await page.getByRole('button', { name: 'Recortar imagem', exact: true }).click();
  const download = await downloadImage(page, 'Baixar imagem recortada');
  expect(download.name).toMatch(/-recortada\.png$/);
  await noEnglish(page, ptBr);

  await page.goto('/pt-br/notes-app-mockup/');
  await page.getByLabel('Título', { exact: true }).fill('Lista de compras');
  const pending = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Baixar PNG', exact: true }).click();
  expect((await pending).suggestedFilename()).toBe('mockup-nota.png');
  await expect(page.locator('html')).toHaveAttribute('lang', 'pt-BR');
  await noEnglish(page, ptBr);
  expect(errors).toEqual([]);
});
