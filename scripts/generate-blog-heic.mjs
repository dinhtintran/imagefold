// Builds the figures and measurements for the "HEIC to JPG" article.
// The HEIC file is encoded by Apple's own encoder through `sips`, so this script runs on
// macOS only. JPG and PNG sizes come from sharp (libjpeg-turbo, libpng) on the decoded HEIC.
// The tool screenshot is taken from the live HEIC to JPG page, or SITE if set. Covers and
// translated screenshots come from generate-blog-covers.mjs.
//   node scripts/generate-blog-heic.mjs
import { execFileSync } from 'node:child_process';
import console from 'node:console';
import { mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import process from 'node:process';
import { URL } from 'node:url';
import sharp from 'sharp';
import { chromium } from '@playwright/test';

if (process.platform !== 'darwin') throw new Error('This script needs macOS for `sips`.');
const root = new URL('../', import.meta.url);
const out = new URL('src/assets/blog/heic-to-jpg/', root);
await mkdir(out, { recursive: true });
const file = (name) => new URL(name, out).pathname;
const site = process.env.SITE ?? 'https://imagefold.site';
const work = await mkdtemp(join(tmpdir(), 'imagefold-heic-'));

// NASA astronaut photo (public domain), also used in the image formats article.
const source = join(work, 'source.png');
await sharp(new URL('public/meme-templates/astronaut.jpg', root).pathname).png().toFile(source);
const heic = join(work, 'photo.heic');
const decoded = join(work, 'decoded.png');
execFileSync('sips', ['-s', 'format', 'heic', source, '--out', heic], { stdio: 'ignore' });
execFileSync('sips', ['-s', 'format', 'png', heic, '--out', decoded], { stdio: 'ignore' });

const raw = async (input) => await sharp(input).removeAlpha().raw().toBuffer();
/** Peak signal-to-noise ratio against the source in dB; higher means closer to the original. */
async function psnr(input) {
  const [a, b] = [await raw(source), await raw(input)];
  let sum = 0;
  for (let i = 0; i < a.length; i++) sum += (a[i] - b[i]) ** 2;
  return Number((10 * Math.log10((255 * 255) / (sum / a.length))).toFixed(1));
}
const pixels = sharp(decoded);
const { width, height } = await pixels.metadata();
const jpeg90 = await pixels.clone().jpeg({ quality: 90 }).toBuffer();
const jpeg80 = await pixels.clone().jpeg({ quality: 80 }).toBuffer();
const sizes = {
  heic: (await readFile(heic)).length,
  jpeg90: jpeg90.length,
  jpeg80: jpeg80.length,
  png: (await pixels.clone().png({ compressionLevel: 9 }).toBuffer()).length,
};
// Each copy compared with the original photo, so the size differences are read with quality.
const quality = {
  heic: await psnr(decoded),
  jpeg90: await psnr(jpeg90),
  jpeg80: await psnr(jpeg80),
};
const measurements = {
  generator: {
    heicEncoder: `sips (macOS ${execFileSync('sw_vers', ['-productVersion']).toString().trim()}), default quality`,
    sharp: sharp.versions.sharp,
    libvips: sharp.versions.vips,
  },
  photo: { width, height, bytes: sizes, psnr: quality },
};

const browser = await chromium.launch();
try {
  // ------------------------------------------------------------- tool screenshot
  const page = await browser.newPage({ viewport: { width: 1180, height: 900 } });
  await page.goto(`${site}/heic-to-jpg/`);
  await page.getByRole('button', { name: 'Select image', exact: true }).waitFor();
  await page.locator('input[type=file]').setInputFiles(heic);
  await page.getByRole('button', { name: 'Convert to JPG', exact: true }).click();
  await page.getByRole('link', { name: 'Download JPG', exact: true }).waitFor();
  await page.mouse.move(0, 0);
  await page.locator('[data-has-local-work]').screenshot({ path: file('heic-tool.png') });
} finally {
  await browser.close();
  await rm(work, { recursive: true, force: true });
}

await writeFile(file('measurements.json'), JSON.stringify(measurements, null, 2) + '\n');
console.log(JSON.stringify(measurements, null, 2));
