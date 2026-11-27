// Builds the figures and measurements for the "reduce the pixel size of an image" article.
// The source is NASA's public-domain 3072 × 3072 photo of Bruce McCandless II, downloaded from
// Wikimedia Commons. Every size comes from sharp (libvips resize, libjpeg-turbo at quality 85).
// The tool screenshot is taken from the live Resize page, or SITE if set. Covers and
// translated screenshots come from generate-blog-covers.mjs.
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
} finally {
  await browser.close();
  await rm(work, { recursive: true, force: true });
}

await writeFile(file('measurements.json'), JSON.stringify(measurements, null, 2) + '\n');
console.log(JSON.stringify(measurements, null, 2));
