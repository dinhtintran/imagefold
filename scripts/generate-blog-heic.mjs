// Builds the figures and measurements for the "HEIC to JPG" article.
// The HEIC file is encoded by Apple's own encoder through `sips`, so this script runs on
// macOS only. JPG and PNG sizes come from sharp (libjpeg-turbo, libpng) on the decoded HEIC.
// The tool screenshot is taken from the live HEIC to JPG page, or SITE if set.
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

  // ------------------------------------------------------------------------ cover
  const font = async (name) =>
    (await readFile(new URL(`node_modules/@fontsource-variable/${name}`, root))).toString('base64');
  const logoMark = await readFile(new URL('src/assets/branding/logo-mark.png', root));
  const cover = await browser.newPage({ viewport: { width: 1200, height: 630 } });
  await cover.setContent(`<!doctype html><html><head><style>
    @font-face { font-family: Jakarta; src: url(data:font/woff2;base64,${await font('plus-jakarta-sans/files/plus-jakarta-sans-latin-wght-normal.woff2')}) format('woff2'); font-weight: 200 800; }
    @font-face { font-family: Geist; src: url(data:font/woff2;base64,${await font('geist/files/geist-latin-wght-normal.woff2')}) format('woff2'); font-weight: 100 900; }
    body { margin: 0; width: 1200px; height: 630px; padding: 56px 72px; box-sizing: border-box; background: #f6f7f9; color: #111a2e; font-family: Geist, sans-serif; display: grid; grid-template-columns: 1.2fr 1fr; gap: 48px; align-items: center; position: relative; overflow: hidden; }
    .blob { position: absolute; right: -150px; top: -180px; width: 580px; height: 580px; border-radius: 50%; background: #e7ecfc; }
    .brand { position: absolute; left: 72px; top: 52px; display: flex; align-items: center; gap: 12px; font: 700 26px Jakarta; }
    .brand img { width: 38px; height: 38px; }
    .eyebrow { font: 600 20px Geist; color: #1f4fe0; letter-spacing: 0.4px; margin-bottom: 18px; }
    h1 { margin: 0; font: 800 66px/1.06 Jakarta; letter-spacing: -2.4px; }
    p { margin: 22px 0 0; font-size: 25px; line-height: 1.4; color: #5b6475; max-width: 540px; }
    .flow { position: relative; display: grid; gap: 18px; justify-items: center; }
    .file { width: 250px; height: 112px; border-radius: 20px; background: #fff; border: 1px solid #dfe3ea; display: flex; align-items: center; justify-content: center; font: 800 46px Jakarta; letter-spacing: -1px; box-shadow: 0 14px 26px -22px rgb(17 26 46 / 0.6); }
    .file.to { background: #1f4fe0; border-color: #1f4fe0; color: #fff; }
    .arrow { font: 700 44px Jakarta; color: #1f4fe0; line-height: 1; }
    .platforms { display: flex; gap: 10px; margin-top: 6px; }
    .platforms span { padding: 8px 16px; border-radius: 999px; background: #fff; border: 1px solid #dfe3ea; font: 600 18px Geist; color: #5b6475; }
    .url { position: absolute; left: 72px; bottom: 44px; font-size: 20px; color: #5b6475; }
  </style></head><body>
    <div class="blob"></div>
    <div class="brand"><img src="data:image/png;base64,${logoMark.toString('base64')}" alt="">Imagefold</div>
    <div><div class="eyebrow">STEP-BY-STEP GUIDE</div><h1>How to convert HEIC to JPG</h1><p>Open iPhone photos anywhere: on iPhone, Windows, Mac or in the browser.</p></div>
    <div class="flow"><div class="file">HEIC</div><div class="arrow">↓</div><div class="file to">JPG</div>
      <div class="platforms"><span>iPhone</span><span>Windows</span><span>Mac</span></div></div>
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
