import { expect, test, type Page } from '@playwright/test';
import { Buffer } from 'node:buffer';
import sharp from 'sharp';

// Phone emulation: a 390 px touch screen, taps instead of clicks and a 12 MP camera photo
// with EXIF orientation and GPS. Emulation is not a real device, but it catches layout,
// touch and processing regressions on the phone path. Firefox cannot emulate mobile.
test.skip(({ browserName }) => browserName === 'firefox', 'Firefox has no mobile emulation');
test.use({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });

let photo: Buffer;
test.beforeAll(async () => {
  const scene = Buffer.from(
    '<svg width="4032" height="3024"><rect width="4032" height="3024" fill="#7ab8e8"/><circle cx="3000" cy="800" r="420" fill="#f4b400"/><path d="M0 3024 L1400 1300 L2600 3024 Z" fill="#2f5d3a"/><path d="M1500 3024 L2900 1600 L4032 2600 L4032 3024 Z" fill="#1f3b28"/></svg>',
  );
  photo = await sharp(scene)
    .withExif({
      IFD0: { Make: 'Apple', Model: 'iPhone 15 Pro' },
      IFD3: {
        GPSLatitudeRef: 'N',
        GPSLatitude: '10/1 46/1 3000/100',
        GPSLongitudeRef: 'E',
        GPSLongitude: '106/1 41/1 1200/100',
      },
    })
    .withMetadata({ orientation: 6 })
    .jpeg({ quality: 88 })
    .toBuffer();
});

async function fitsScreen(page: Page) {
  for (const width of [390, 320]) {
    await page.setViewportSize({ width, height: 844 });
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth),
      `no sideways scrolling at ${width} px`,
    ).toBe(true);
  }
  await page.setViewportSize({ width: 390, height: 844 });
}

async function openTool(page: Page, path: string) {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await page.goto(path);
  await expect(
    page.getByRole('button', { name: /^Select (image|images|screenshot)$/ }),
  ).toBeEnabled();
  await fitsScreen(page);
  await page
    .locator('input[type=file]')
    .first()
    .setInputFiles({ name: 'IMG_4821.jpg', mimeType: 'image/jpeg', buffer: photo });
  return errors;
}

async function expectDownload(page: Page, link: RegExp) {
  const target = page.getByRole('link', { name: link }).first();
  await expect(target).toBeVisible({ timeout: 45_000 });
  const pending = page.waitForEvent('download');
  await target.tap();
  const download = await pending;
  expect(download.suggestedFilename()).toMatch(/\.(jpg|png|webp)$/);
}

const flows: [string, string, (page: Page) => Promise<void>][] = [
  ['compress', '/compress-image/', (page) => expectDownload(page, /^Download/)],
  [
    'resize',
    '/resize-image/',
    async (page) => {
      await page.getByRole('textbox', { name: 'Width', exact: true }).fill('1200');
      await page.getByRole('button', { name: 'Resize image', exact: true }).tap();
      await expectDownload(page, /^Download/);
    },
  ],
  [
    'crop',
    '/crop-image/',
    async (page) => {
      await page.getByRole('button', { name: 'Crop image', exact: true }).tap();
      await expectDownload(page, /^Download/);
    },
  ],
  [
    'convert',
    '/convert-image/',
    async (page) => {
      await page.getByRole('button', { name: 'Convert to PNG', exact: true }).tap();
      await expectDownload(page, /^Download/);
    },
  ],
  [
    'rotate',
    '/rotate-image/',
    async (page) => {
      await page.getByRole('button', { name: 'Rotate right 90 degrees' }).tap();
      await page.getByRole('button', { name: 'Apply changes', exact: true }).tap();
      await expectDownload(page, /^Download rotated image$/);
    },
  ],
  [
    'watermark',
    '/watermark-image/',
    async (page) => {
      await page.getByLabel('Watermark text', { exact: true }).fill('© Imagefold');
      await page.getByRole('button', { name: 'Apply watermark', exact: true }).tap();
      await expectDownload(page, /^Download/);
    },
  ],
  [
    'meme',
    '/meme-generator/',
    async (page) => {
      await page.getByRole('textbox', { name: 'Top text', exact: true }).fill('Phone test');
      await page.getByRole('button', { name: 'Create meme', exact: true }).tap();
      await expectDownload(page, /^Download/);
    },
  ],
  [
    'metadata',
    '/remove-metadata/',
    async (page) => {
      await expect(page.getByText('This photo stores the place where it was taken.')).toBeVisible();
      await page.getByRole('button', { name: 'Remove metadata', exact: true }).tap();
      await expectDownload(page, /^Download clean image$/);
    },
  ],
];

for (const [name, path, run] of flows) {
  test(`${name} works on a phone with a 12 MP camera photo`, async ({ page }) => {
    test.slow();
    const errors = await openTool(page, path);
    await run(page);
    await fitsScreen(page);
    expect(errors).toEqual([]);
  });
}

test('screenshot beautifier works on a phone', async ({ page }) => {
  test.slow();
  const errors = await openTool(page, '/screenshot-beautifier/');
  await expect(page.getByRole('img', { name: 'Styled screenshot preview' })).toBeVisible();
  const pending = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Download PNG', exact: true }).tap();
  expect((await pending).suggestedFilename()).toMatch(/\.png$/);
  await fitsScreen(page);
  expect(errors).toEqual([]);
});

test('notes mockup works on a phone', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await page.goto('/notes-app-mockup/');
  await expect(page.getByRole('img', { name: /^Notes mockup preview/ })).toBeVisible();
  await fitsScreen(page);
  await page.getByLabel('Title', { exact: true }).fill('Kế hoạch cuối tuần');
  await page.getByLabel('Note', { exact: true }).fill('Thứ Bảy: đi chợ sớm.\nChủ Nhật: đọc sách.');
  await page.getByRole('radio', { name: 'Dark' }).tap();
  await page.getByLabel('Output size').selectOption('igStory');
  const pending = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Download PNG', exact: true }).tap();
  expect((await pending).suggestedFilename()).toBe('note-mockup.png');
  await fitsScreen(page);
  expect(errors).toEqual([]);
});

test('the Home spotlight leads to the newest tool on a phone', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await page.goto('/');
  await fitsScreen(page);
  const spotlight = page.locator('section[aria-labelledby=spotlight-heading]');
  await expect(spotlight.getByRole('heading', { name: 'Remove image metadata' })).toBeVisible();
  await expect(spotlight.getByRole('img')).toBeVisible();
  // The header menu is desktop-only; on a phone it must not cover the page.
  await expect(page.locator('#header-more-tools')).toBeHidden();
  await page.locator('label', { hasText: /^Edit$/ }).tap();
  await expect(page.getByRole('radio', { name: 'Edit' })).toBeChecked();
  await expect(page.getByRole('link', { name: /Remove image metadata.*New/ })).toBeVisible();
  await page.getByRole('link', { name: /^New Remove photo metadata/ }).tap();
  await expect(page).toHaveURL(/\/remove-metadata\/$/);
  expect(errors).toEqual([]);
});
