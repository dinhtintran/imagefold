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
  await expect(cards).toHaveCount(4);
  expect(
    await cards.evaluateAll((links) => links.map((link) => link.getAttribute('href'))),
  ).toEqual(['/compress-image/', '/resize-image/', '/convert-image/', '/crop-image/']);
  for (const width of [1440, 390, 320]) {
    await page.setViewportSize({ width, height: 900 });
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(
      true,
    );
    await expect(page.getByRole('link', { name: /Crop image.*Coming soon/ })).toBeVisible();
    if (width !== 320)
      await page.screenshot({ path: testInfo.outputPath(`home-${width}.png`), fullPage: true });
  }
  expect(errors).toEqual([]);
});

test('tool help is collapsed, keyboard accessible and keeps limits available', async ({
  page,
}, testInfo) => {
  await page.goto('/compress-image/');
  await expect(page.getByRole('button', { name: 'Select image', exact: true })).toBeVisible();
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
    await expect(page.getByRole('button', { name: 'Select image', exact: true })).toBeEnabled();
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
