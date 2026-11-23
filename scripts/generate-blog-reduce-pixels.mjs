// Builds the figures and measurements for the "reduce the pixel size of an image" article.
// The source is NASA's public-domain 3072 × 3072 photo of Bruce McCandless II, downloaded from
// Wikimedia Commons. Every size comes from sharp (libvips resize, libjpeg-turbo at quality 85).
// The tool screenshot is taken from the live Resize page, or SITE if set.
//   node scripts/generate-blog-reduce-pixels.mjs
import { execFileSync } from 'node:child_process';
import console from 'node:console';
import { mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import process from 'node:process';
import { URL } from 'node:url';
import sharp from 'sharp';
import { chromium } from '@playwright/test';

const root = new URL('../', import.meta.url);
const out = new URL('src/assets/blog/reduce-pixels/', root);
await mkdir(out, { recursive: true });
const file = (name) => new URL(name, out).pathname;
const site = process.env.SITE ?? 'https://imagefold.site';
const work = await mkdtemp(join(tmpdir(), 'imagefold-pixels-'));
const sourceUrl =
  'https://upload.wikimedia.org/wikipedia/commons/9/91/Bruce_McCandless_II_during_EVA_in_1984.jpg';
const QUALITY = 85;
// The width a typical blog or news column shows the photo at, used for the side-by-side test.
const VIEW_WIDTH = 1080;

// Wikimedia answers Node's fetch with 429 but serves curl, so the photo is fetched with curl.
const sourcePath = join(work, 'astronaut.jpg');
execFileSync('curl', ['-sfL', '-A', 'blog-figure-script/1.0', '-o', sourcePath, sourceUrl]);
const original = await readFile(sourcePath);
const { width, height } = await sharp(original).metadata();

// Resized copies pass through lossless PNG so each JPG is encoded once.
const jpeg = (input, quality = QUALITY) => sharp(input).jpeg({ quality }).toBuffer();
const raw = async (input) => await sharp(input).removeAlpha().raw().toBuffer();
/** Peak signal-to-noise ratio in dB; higher means closer to the reference. */
function psnr(a, b) {
  let sum = 0;
  for (let i = 0; i < a.length; i++) sum += (a[i] - b[i]) ** 2;
  return Number((10 * Math.log10((255 * 255) / (sum / a.length))).toFixed(1));
}

// ---------------------------------------------------------------- sizes per width
const widths = [width, 2048, Math.round(width / 2), VIEW_WIDTH, Math.round(width / 4)];
const steps = [];
for (const target of widths) {
  const bytes = await jpeg(await sharp(original).resize({ width: target }).png().toBuffer());
  const meta = await sharp(bytes).metadata();
  steps.push({ width: meta.width, height: meta.height, bytes: bytes.length });
}

// ---------------------------------------------- resize or compress to the same size?
// Both copies are judged at the size readers see them: the original scaled to VIEW_WIDTH.
const reference = await raw(await sharp(original).resize({ width: VIEW_WIDTH }).png().toBuffer());
const resized = await jpeg(await sharp(original).resize({ width: VIEW_WIDTH }).png().toBuffer());
let squeezedQuality = QUALITY;
let squeezed = await jpeg(original, squeezedQuality);
while (squeezed.length > resized.length && squeezedQuality > 1) {
  squeezedQuality -= 1;
  squeezed = await jpeg(original, squeezedQuality);
}
const squeezedAtView = await sharp(squeezed).resize({ width: VIEW_WIDTH }).png().toBuffer();
const versus = {
  viewWidth: VIEW_WIDTH,
  resized: { quality: QUALITY, bytes: resized.length, psnr: psnr(reference, await raw(resized)) },
  compressed: {
    quality: squeezedQuality,
    bytes: squeezed.length,
    psnr: psnr(reference, await raw(squeezedAtView)),
  },
};

// Detail crops of both copies at the viewing size, enlarged 2× with square pixels so the
// difference is visible on screen, and saved losslessly for the comparison figure.
const crop = { left: 560, top: 250, width: 170, height: 170 };
const zoom = (input) =>
  sharp(input)
    .extract(crop)
    .resize({ width: crop.width * 2, kernel: 'nearest' })
    .png();
await zoom(resized).toFile(file('detail-resized.png'));
await zoom(squeezedAtView).toFile(file('detail-compressed.png'));

const measurements = {
  generator: { sharp: sharp.versions.sharp, libvips: sharp.versions.vips, jpegQuality: QUALITY },
  photo: { width, height, originalBytes: original.length },
  steps,
  versus,
  crop,
};

const browser = await chromium.launch();
try {
  // ------------------------------------------------------------- tool screenshot
  const page = await browser.newPage({ viewport: { width: 1180, height: 900 } });
  await page.goto(`${site}/resize-image/`);
  await page.getByRole('button', { name: 'Select image', exact: true }).waitFor();
  // The picker only works once the workspace has hydrated.
  await page.waitForLoadState('networkidle');
  await page.locator('input[type=file]').setInputFiles(sourcePath);
  await page.getByRole('radio', { name: 'By percentage', exact: true }).check();
  await page.getByRole('textbox', { name: 'Scale (%)', exact: true }).fill('50');
  await page.getByRole('button', { name: 'Resize image', exact: true }).click();
  await page.getByRole('link', { name: 'Download resized image', exact: true }).waitFor();
  await page.mouse.move(0, 0);
  await page.locator('[data-has-local-work]').screenshot({ path: file('resize-tool.png') });

  // ------------------------------------------------------------------------ cover
  const font = async (name) =>
    (await readFile(new URL(`node_modules/@fontsource-variable/${name}`, root))).toString('base64');
  const logoMark = await readFile(new URL('src/assets/branding/logo-mark.png', root));
  const cover = await browser.newPage({ viewport: { width: 1200, height: 630 } });
  await cover.setContent(`<!doctype html><html><head><style>
    @font-face { font-family: Jakarta; src: url(data:font/woff2;base64,${await font('plus-jakarta-sans/files/plus-jakarta-sans-latin-wght-normal.woff2')}) format('woff2'); font-weight: 200 800; }
    @font-face { font-family: Geist; src: url(data:font/woff2;base64,${await font('geist/files/geist-latin-wght-normal.woff2')}) format('woff2'); font-weight: 100 900; }
    body { margin: 0; width: 1200px; height: 630px; padding: 56px 72px; box-sizing: border-box; background: #f6f7f9; color: #111a2e; font-family: Geist, sans-serif; display: grid; grid-template-columns: 1.25fr 1fr; gap: 40px; align-items: center; position: relative; overflow: hidden; }
    .blob { position: absolute; right: -150px; top: -180px; width: 580px; height: 580px; border-radius: 50%; background: #e7ecfc; }
    .brand { position: absolute; left: 72px; top: 52px; display: flex; align-items: center; gap: 12px; font: 700 26px Jakarta; }
    .brand img { width: 38px; height: 38px; }
    .eyebrow { font: 600 20px Geist; color: #1f4fe0; letter-spacing: 0.4px; margin-bottom: 18px; }
    h1 { margin: 0; font: 800 64px/1.06 Jakarta; letter-spacing: -2.4px; }
    p { margin: 22px 0 0; font-size: 25px; line-height: 1.4; color: #5b6475; max-width: 560px; }
    .frames { position: relative; height: 330px; }
    .frame { position: absolute; left: 0; bottom: 0; border-radius: 18px; border: 2px solid #1f4fe0; display: flex; align-items: flex-start; justify-content: flex-end; padding: 12px 14px; box-sizing: border-box; font: 700 19px Geist; }
    .big { width: 400px; height: 330px; background: #fff; border-color: #dfe3ea; color: #5b6475; }
    .small { width: 200px; height: 165px; background: #1f4fe0; color: #fff; }
    .url { position: absolute; left: 72px; bottom: 44px; font-size: 20px; color: #5b6475; }
  </style></head><body>
    <div class="blob"></div>
    <div class="brand"><img src="data:image/png;base64,${logoMark.toString('base64')}" alt="">Imagefold</div>
    <div><div class="eyebrow">MEASURED GUIDE</div><h1>How to reduce the pixel size of an image</h1><p>Fewer pixels, a much smaller file, and no visible loss at the size people see.</p></div>
    <div class="frames"><div class="frame big">${width} px</div><div class="frame small">${Math.round(width / 2)} px</div></div>
    <div class="url">imagefold.site/blog</div>
  </body></html>`);
  await cover.evaluate(() => globalThis.document.fonts.ready);
  await cover.screenshot({ path: file('cover.png'), type: 'png' });
} finally {
  await browser.close();
  await rm(work, { recursive: true, force: true });
}

await writeFile(file('measurements.json'), JSON.stringify(measurements, null, 2) + '\n');
console.log(JSON.stringify(measurements, null, 2));
