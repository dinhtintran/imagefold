import { expect, test } from '@playwright/test';
import { fixture } from './image-fixtures';

test('compact home keeps real tool statuses visible on desktop and mobile', async ({
  page,
}, testInfo) => {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await page.goto('/');
  await expect(page.locator('h1')).toHaveCount(1);
  const cards = page.locator('section[aria-labelledby=tools-heading] a');
  await expect(cards).toHaveCount(15);
  expect(
    await cards.evaluateAll((links) => links.map((link) => link.getAttribute('href'))),
  ).toEqual([
    '/compress-image/',
    '/resize-image/',
    '/crop-image/',
    '/convert-image/',
    '/rotate-image/',
    '/watermark-image/',
    '/meme-generator/',
    '/heic-to-jpg/',
    '/svg-to-png/',
    '/gif-to-jpg/',
    '/screenshot-beautifier/',
    '/remove-metadata/',
    '/notes-app-mockup/',
    '/merge-images/',
    '/blur-image/',
  ]);
  for (const width of [1440, 390, 320]) {
    await page.setViewportSize({ width, height: 900 });
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(
      true,
    );
    await expect(page.getByRole('link', { name: /Crop image.*Available/ })).toBeVisible();
    if (width !== 320)
      await page.screenshot({ path: testInfo.outputPath(`home-${width}.png`), fullPage: true });
  }
  expect(errors).toEqual([]);
});

test('tool help is collapsed, keyboard accessible and keeps limits available', async ({
  page,
}, testInfo) => {
  await page.goto('/compress-image/');
  await expect(page.getByRole('button', { name: /^Select images?$/ })).toBeVisible();
  const tips = page
    .locator('details')
    .filter({ has: page.locator('summary', { hasText: 'Tips & limits' }) });
  await expect(tips).not.toHaveAttribute('open');
  await tips.locator('summary').focus();
  await page.keyboard.press('Enter');
  await expect(tips).toHaveAttribute('open', '');
  await expect(tips.getByText('Which images can I use?', { exact: true })).toBeVisible();
  await tips.locator('summary').press('Enter');
  await expect(tips).not.toHaveAttribute('open');
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.screenshot({ path: testInfo.outputPath('compress-empty.png'), fullPage: true });
});

for (const tool of ['compress', 'convert', 'resize']) {
  test(`${tool} makes Download the primary next action and keeps file details expandable`, async ({
    page,
  }) => {
    await page.goto(`/${tool}-image/`);
    await expect(page.getByRole('button', { name: /^Select images?$/ })).toBeEnabled();
    await page.locator('input[type=file]').setInputFiles(await fixture(page));
    if (tool === 'convert')
      await page.getByRole('button', { name: 'Convert to PNG', exact: true }).click();
    if (tool === 'resize') {
      await page.getByRole('textbox', { name: 'Width', exact: true }).fill('320');
      await page.getByRole('button', { name: 'Resize image', exact: true }).click();
    }
    const download = page.getByRole('link', { name: /^Download/ });
    await expect(download).toBeVisible();
    await expect(download).toBeFocused();
    await expect(
      page.getByRole('button', { name: /Compress again|Converted|Resized/, exact: true }),
    ).toHaveCount(0);
    const details = page
      .locator('details')
      .filter({ has: page.locator('summary', { hasText: 'File details' }) });
    await expect(details).not.toHaveAttribute('open');
    await details.locator('summary').click();
    await expect(details).toContainText('EXIF');
    await expect(details.locator('p')).toBeVisible();
  });
}

for (const tool of ['compress', 'convert', 'resize', 'crop']) {
  test(`${tool} keeps image actions compact, keyboard accessible and separate from image gestures`, async ({
    page,
  }, testInfo) => {
    await page.goto(`/${tool}-image/`);
    await expect(page.getByRole('button', { name: /^Select images?$/ })).toBeEnabled();
    if (tool === 'compress') {
      // Exercise keyboard actions after an encoder that is slower than the local machine.
      await page.addInitScript(() => {
        const original = HTMLCanvasElement.prototype.toBlob;
        HTMLCanvasElement.prototype.toBlob = function (callback, type, quality) {
          original.call(this, (blob) => setTimeout(() => callback(blob), 750), type, quality);
        };
      });
      await page.reload();
    }
    const image = await fixture(page);
    image.name = 'IMG_0130-a-long-image-name-that-should-not-push-the-tool-out-of-view.jpg';
    await page.locator('input[type=file]').setInputFiles(image);
    const actions = page.getByRole('group', { name: 'Image actions', exact: true });
    await expect(actions).toBeVisible();
    if (tool === 'compress')
      await expect(page.getByRole('link', { name: /^Download/ })).toBeFocused();
    await expect(actions.getByRole('button')).toHaveCount(3);
    const change = actions.getByRole('button', { name: 'Change image', exact: true });
    const reset = actions.getByRole('button', { name: 'Reset', exact: true });
    for (const width of [1280, 390, 320]) {
      await page.setViewportSize({ width, height: 900 });
      await change.scrollIntoViewIfNeeded();
      const frame = await actions.locator('..').boundingBox();
      const bounds = await actions.boundingBox();
      expect(frame).not.toBeNull();
      expect(bounds).not.toBeNull();
      expect(bounds!.x).toBeGreaterThanOrEqual(frame!.x);
      expect(bounds!.x + bounds!.width).toBeLessThanOrEqual(frame!.x + frame!.width);
      expect(bounds!.y).toBeGreaterThanOrEqual(frame!.y);
      expect(bounds!.y + bounds!.height).toBeLessThanOrEqual(frame!.y + frame!.height);
      const source = page.getByRole('group', { name: 'Source image', exact: true });
      await expect(source).toHaveCount(1);
      await expect(source.getByText(image.name, { exact: true })).toHaveAttribute(
        'title',
        image.name,
      );
      await expect(source).toContainText('JPG · 640 × 480 px');
      const sourceBounds = await source.boundingBox();
      expect(sourceBounds!.y).toBeGreaterThanOrEqual(frame!.y + frame!.height);
      if (width < 768) {
        const settings = await page.getByRole('heading', { name: /settings$/ }).boundingBox();
        expect(settings!.y).toBeGreaterThan(frame!.y + frame!.height);
      }
      expect(await change.evaluate((button) => button.clientWidth)).toBeGreaterThanOrEqual(44);
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(
        true,
      );
    }
    await change.focus();
    await expect(change.locator('span')).toHaveCSS('opacity', '1');
    const slider = page.getByRole('slider', { name: 'Image comparison', exact: true });
    const position = (await slider.count()) ? await slider.getAttribute('aria-valuenow') : null;
    const chooserEvent = page.waitForEvent('filechooser');
    await page.keyboard.press('Enter');
    const chooser = await chooserEvent;
    if (position !== null) await expect(slider).toHaveAttribute('aria-valuenow', position);
    await chooser.setFiles(image);
    await expect(actions).toBeVisible();
    if (tool === 'compress')
      await expect(page.getByRole('link', { name: /^Download/ })).toBeFocused();
    await reset.focus();
    await expect(reset.locator('span')).toHaveCSS('opacity', '1');
    await page.screenshot({
      path: testInfo.outputPath(`${tool}-image-actions-mobile.png`),
      fullPage: true,
    });
    await page.keyboard.press('Enter');
    await expect(actions).toHaveCount(0);
    await expect(page.getByRole('button', { name: /^Select images?$/ })).toBeFocused();
  });
}

test('file selection waits for hydration instead of silently losing the first image', async ({
  page,
}) => {
  let release!: () => void;
  const hydrated = new Promise<void>((resolve) => {
    release = resolve;
  });
  await page.route('**/ConverterWorkspace*.js', async (route) => {
    await hydrated;
    await route.continue();
  });
  await page.goto('/convert-image/', { waitUntil: 'commit' });
  const select = page.getByRole('button', { name: /^Select images?$/ });
  await expect(select).toBeVisible();
  await expect(select).toBeDisabled();
  release();
  await expect(select).toBeEnabled();
  await page.locator('input[type=file]').setInputFiles(await fixture(page));
  await expect(page.getByRole('button', { name: 'Convert to PNG', exact: true })).toBeEnabled();
});
