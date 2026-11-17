// Builds the figures and measurements for the "image file formats" article.
// Every number in the article comes from encoding the images below with the
// encoders bundled in sharp (libjpeg-turbo, libwebp, libaom, libpng), at the settings
// recorded in measurements.json. Re-run after changing a setting:
//   node scripts/generate-blog-image-formats.mjs
import { Buffer } from 'node:buffer';
import console from 'node:console';
import { mkdir, readFile, writeFile, copyFile } from 'node:fs/promises';
import { URL } from 'node:url';
import sharp from 'sharp';
import { chromium } from '@playwright/test';

const root = new URL('../', import.meta.url);
const out = new URL('src/assets/blog/image-formats/', root);
await mkdir(out, { recursive: true });
const file = (name) => new URL(name, out).pathname;

const sourceJpeg = await readFile(new URL('public/meme-templates/astronaut.jpg', root));
const measurements = {
  generator: { sharp: sharp.versions.sharp, libvips: sharp.versions.vips },
};

/** Decodes any encoded image back to RGB pixels. */
async function pixels(buffer) {
  const { data, info } = await sharp(buffer)
    .removeAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });
  return { data, ...info };
}
/** Peak signal-to-noise ratio in dB over RGB; a rough similarity score, not a measure of looks. */
function psnr(a, b) {
  let sum = 0;
  for (let i = 0; i < a.length; i++) sum += (a[i] - b[i]) ** 2;
  const mse = sum / a.length;
  return mse === 0 ? Infinity : 10 * Math.log10((255 * 255) / mse);
}
const round = (value, digits = 1) => Number(value.toFixed(digits));

const encoders = {
  jpeg: (image, quality, extra = {}) =>
    image
      .clone()
      .jpeg({ quality, ...extra })
      .toBuffer(),
  webp: (image, quality, extra = {}) =>
    image
      .clone()
      .webp({ quality, ...extra })
      .toBuffer(),
  avif: (image, quality, extra = {}) =>
    image
      .clone()
      .avif({ quality, ...extra })
      .toBuffer(),
};

/** Highest quality whose file is no larger than `target` bytes. */
async function qualityForSize(format, image, target) {
  let low = 1;
  let high = 100;
  let best = { quality: 1, buffer: await encoders[format](image, 1) };
  while (low <= high) {
    const quality = (low + high) >> 1;
    const buffer = await encoders[format](image, quality);
    if (buffer.length <= target) {
      best = { quality, buffer };
      low = quality + 1;
    } else high = quality - 1;
  }
  return best;
}

/** Cuts a region and enlarges it with nearest-neighbour so every pixel stays visible. */
async function zoom(buffer, region, scale, name) {
  await sharp(buffer)
    .extract(region)
    .resize(region.width * scale, region.height * scale, { kernel: 'nearest' })
    .png()
    .toFile(file(name));
}

// ---------------------------------------------------------------- photograph
const photo = sharp(sourceJpeg);
const photoMeta = await photo.metadata();
const photoPixels = await pixels(sourceJpeg);
const photoRaw = sharp(photoPixels.data, {
  raw: { width: photoPixels.width, height: photoPixels.height, channels: 3 },
});
const score = async (buffer) => round(psnr(photoPixels.data, (await pixels(buffer)).data));

const jpeg80 = await encoders.jpeg(photoRaw, 80);
const jpeg95 = await encoders.jpeg(photoRaw, 95);
const webp80 = await encoders.webp(photoRaw, 80);
const avif60 = await encoders.avif(photoRaw, 60);
const png = await photoRaw.clone().png({ compressionLevel: 9, adaptiveFiltering: true }).toBuffer();
const webpLossless = await photoRaw.clone().webp({ lossless: true }).toBuffer();
const gif = await photoRaw.clone().gif({ colours: 256, dither: 1, effort: 7 }).toBuffer();
const gifPixels = await pixels(gif);

measurements.photo = {
  source: 'NASA photograph of Bruce McCandless II, 1984, public domain',
  width: photoMeta.width,
  height: photoMeta.height,
  originalJpegBytes: sourceJpeg.length,
  uncompressedBytes: photoMeta.width * photoMeta.height * 3,
  encodings: {
    png: { bytes: png.length, setting: 'lossless, compression level 9' },
    webpLossless: { bytes: webpLossless.length, setting: 'lossless' },
    jpeg95: { bytes: jpeg95.length, setting: 'quality 95', psnr: await score(jpeg95) },
    jpeg80: { bytes: jpeg80.length, setting: 'quality 80', psnr: await score(jpeg80) },
    webp80: { bytes: webp80.length, setting: 'quality 80', psnr: await score(webp80) },
    avif60: { bytes: avif60.length, setting: 'quality 60', psnr: await score(avif60) },
    gif: {
      bytes: gif.length,
      setting: '256 colours',
      psnr: round(psnr(photoPixels.data, gifPixels.data)),
    },
  },
};

// Same file size for three lossy formats: JPEG at quality 40 sets the budget.
const budget = await encoders.jpeg(photoRaw, 40);
const webpFit = await qualityForSize('webp', photoRaw, budget.length);
const avifFit = await qualityForSize('avif', photoRaw, budget.length);
measurements.photoEqualSize = {
  budgetBytes: budget.length,
  jpeg: { quality: 40, bytes: budget.length, psnr: await score(budget) },
  webp: {
    quality: webpFit.quality,
    bytes: webpFit.buffer.length,
    psnr: await score(webpFit.buffer),
  },
  avif: {
    quality: avifFit.quality,
    bytes: avifFit.buffer.length,
    psnr: await score(avifFit.buffer),
  },
};
const helmet = { left: 525, top: 135, width: 150, height: 150 };
const horizon = { left: 330, top: 560, width: 150, height: 110 };
const rawPhotoBuffer = await photoRaw.clone().png().toBuffer();
await zoom(rawPhotoBuffer, helmet, 3, 'photo-helmet-source.png');
await zoom(budget, helmet, 3, 'photo-helmet-jpeg.png');
await zoom(webpFit.buffer, helmet, 3, 'photo-helmet-webp.png');
await zoom(avifFit.buffer, helmet, 3, 'photo-helmet-avif.png');
await zoom(rawPhotoBuffer, horizon, 3, 'photo-horizon-source.png');
await zoom(gif, horizon, 3, 'photo-horizon-gif.png');

// ------------------------------------------------------------ rendered graphic
const geist = await readFile(
  new URL('node_modules/@fontsource-variable/geist/files/geist-latin-wght-normal.woff2', root),
);
const jakarta = await readFile(
  new URL(
    'node_modules/@fontsource-variable/plus-jakarta-sans/files/plus-jakarta-sans-latin-wght-normal.woff2',
    root,
  ),
);
const logoMark = await readFile(new URL('src/assets/branding/logo-mark.png', root));
const styles = await readFile(new URL('src/styles/global.css', root), 'utf8');
const tokens = styles.match(/@theme\s*\{([\s\S]*?)\}/)[1];
const fonts = `
  @font-face { font-family: Geist; src: url(data:font/woff2;base64,${geist.toString('base64')}); font-weight: 100 900; }
  @font-face { font-family: Jakarta; src: url(data:font/woff2;base64,${jakarta.toString('base64')}); font-weight: 200 800; }
  :root { ${tokens} } * { box-sizing: border-box; }`;

const browser = await chromium.launch();
let graphicPng;
try {
  const page = await browser.newPage({
    viewport: { width: 960, height: 540 },
    deviceScaleFactor: 1,
  });
  // A flat-colour interface card: sharp text, solid fills and saturated colours next to each other.
  await page.setContent(`<!doctype html><html><head><style>${fonts}
    body { margin: 0; width: 960px; height: 540px; background: #fff; font-family: Geist, sans-serif; color: var(--color-ink); }
    .top { display: flex; align-items: center; justify-content: space-between; height: 72px; padding: 0 40px; border-bottom: 1px solid var(--color-line); }
    .top b { font: 700 22px Jakarta; } .top span { font-size: 14px; color: var(--color-muted); }
    .grid { display: grid; grid-template-columns: 1.1fr 1fr; gap: 40px; padding: 36px 40px; }
    h2 { margin: 0 0 10px; font: 700 28px/1.15 Jakarta; letter-spacing: -0.5px; }
    p { margin: 0 0 18px; font-size: 15px; line-height: 1.55; color: var(--color-muted); }
    .btn { display: inline-block; padding: 13px 24px; border-radius: 10px; background: var(--color-accent); color: #fff; font-weight: 600; font-size: 15px; }
    .tag { display: inline-block; margin-left: 12px; padding: 6px 12px; border-radius: 6px; background: #d9232d; color: #fff; font: 700 13px Geist; letter-spacing: 0.4px; }
    .bars { display: flex; align-items: flex-end; gap: 14px; height: 210px; padding: 0 0 0 4px; border-bottom: 2px solid var(--color-ink); }
    .bars i { flex: 1; background: var(--color-accent); border-radius: 4px 4px 0 0; }
    .bars i:nth-child(even) { background: #0b8f5a; }
    .labels { display: flex; gap: 14px; margin-top: 8px; font-size: 12px; color: var(--color-muted); } .labels span { flex: 1; text-align: center; }
    .cap { margin: 0 0 12px; font: 600 13px Geist; color: var(--color-ink); }
  </style></head><body>
    <div class="top"><b>Quarterly report</b><span>Updated 17 November 2026</span></div>
    <div class="grid"><div>
      <h2>Revenue grew 18% in the third quarter</h2>
      <p>Small text shows how an encoder treats sharp edges. Sharp type on a flat white page is where JPEG ringing appears first, while PNG stays crisp.</p>
      <span class="btn">Download full report</span><span class="tag">NEW</span>
    </div><div>
      <div class="cap">Monthly revenue (thousands)</div>
      <div class="bars"><i style="height:48%"></i><i style="height:62%"></i><i style="height:55%"></i><i style="height:78%"></i><i style="height:70%"></i><i style="height:92%"></i></div>
      <div class="labels"><span>Jul</span><span>Aug</span><span>Sep</span><span>Oct</span><span>Nov</span><span>Dec</span></div>
    </div></div></body></html>`);
  await page.evaluate(() => globalThis.document.fonts.ready);
  graphicPng = await page.screenshot({ type: 'png' });
} finally {
  await browser.close();
}
const graphic = sharp(graphicPng).removeAlpha();
const graphicRaw = await graphic.clone().png().toBuffer();
const gPng = await graphic.clone().png({ compressionLevel: 9, adaptiveFiltering: true }).toBuffer();
const gPng8 = await graphic
  .clone()
  .png({ palette: true, colours: 64, quality: 100, effort: 10 })
  .toBuffer();
const gJpeg80 = await encoders.jpeg(graphic, 80);
const gJpeg95 = await encoders.jpeg(graphic, 95);
const gWebp80 = await encoders.webp(graphic, 80);
const gWebpLossless = await graphic.clone().webp({ lossless: true }).toBuffer();
const gAvif60 = await encoders.avif(graphic, 60);
const gGif = await graphic.clone().gif({ colours: 64, dither: 0, effort: 7 }).toBuffer();
measurements.graphic = {
  width: 960,
  height: 540,
  uncompressedBytes: 960 * 540 * 3,
  encodings: {
    png: { bytes: gPng.length, setting: 'lossless' },
    png8: { bytes: gPng8.length, setting: '64-colour palette' },
    webpLossless: { bytes: gWebpLossless.length, setting: 'lossless' },
    gif: { bytes: gGif.length, setting: '64 colours' },
    jpeg95: { bytes: gJpeg95.length, setting: 'quality 95' },
    jpeg80: { bytes: gJpeg80.length, setting: 'quality 80' },
    webp80: { bytes: gWebp80.length, setting: 'quality 80' },
    avif60: { bytes: gAvif60.length, setting: 'quality 60' },
  },
};
const text = { left: 40, top: 100, width: 130, height: 80 };
await zoom(graphicRaw, text, 2, 'graphic-text-png.png');
await zoom(gJpeg80, text, 2, 'graphic-text-jpeg.png');
await zoom(gWebp80, text, 2, 'graphic-text-webp.png');

// Chroma subsampling: the same saturated edge, JPEG quality 80, with and without it.
const badge = { left: 190, top: 247, width: 130, height: 70 };
const full444 = await encoders.jpeg(graphic, 80, { chromaSubsampling: '4:4:4' });
const sub420 = await encoders.jpeg(graphic, 80, { chromaSubsampling: '4:2:0' });
measurements.chroma = { jpeg444Bytes: full444.length, jpeg420Bytes: sub420.length };
await zoom(sub420, badge, 2, 'chroma-420.png');
await zoom(full444, badge, 2, 'chroma-444.png');
await zoom(graphicRaw, badge, 2, 'chroma-source.png');
await writeFile(file('graphic-source.png'), gPng);

// ----------------------------------------------------------------- transparency
const logo = sharp(logoMark);
await copyFile(new URL('src/assets/branding/logo-mark.png', root).pathname, file('logo-png.png'));
// Real JPEG encodes, stored decoded as PNG so the page shows exactly what the JPEG looks like.
for (const [name, background] of [
  ['black', '#000000'],
  ['white', '#ffffff'],
]) {
  const encoded = await logo.clone().flatten({ background }).jpeg({ quality: 90 }).toBuffer();
  await sharp(encoded)
    .png()
    .toFile(file(`logo-jpeg-${name}.png`));
  measurements.logo = { ...measurements.logo, [`jpeg${name}Bytes`]: encoded.length };
}

// -------------------------------------------------------------- vector vs raster
const icon = await readFile(new URL('src/assets/tool-icons/convert.svg', root));
const iconSvg = icon.toString().replace(/<title>[\s\S]*?<\/title>/, '');
await writeFile(file('icon.svg'), iconSvg);
await sharp(Buffer.from(iconSvg), { density: 72 }).resize(48, 48).png().toFile(file('icon-48.png'));
measurements.icon = {
  svgBytes: Buffer.byteLength(iconSvg),
  png48Bytes: (await sharp(file('icon-48.png')).toBuffer()).length,
};

// ------------------------------------------------------------------------ cover
const formats = ['JPG', 'PNG', 'WebP', 'AVIF', 'GIF', 'SVG', 'HEIC', 'JXL'];
const cover = await chromium.launch();
try {
  const page = await cover.newPage({
    viewport: { width: 1200, height: 630 },
    deviceScaleFactor: 1,
  });
  await page.setContent(`<!doctype html><html><head><style>${fonts}
    body { margin: 0; width: 1200px; height: 630px; padding: 56px 72px; background: var(--color-canvas); color: var(--color-ink); font-family: Geist, sans-serif; display: grid; grid-template-columns: 1.15fr 1fr; gap: 56px; align-items: center; position: relative; overflow: hidden; }
    .blob { position: absolute; right: -140px; top: -170px; width: 560px; height: 560px; border-radius: 50%; background: var(--color-accent-soft); }
    .brand { position: absolute; left: 72px; top: 52px; display: flex; align-items: center; gap: 12px; font: 700 26px Jakarta; }
    .brand img { width: 38px; height: 38px; }
    .eyebrow { font: 600 20px Geist; color: var(--color-accent); letter-spacing: 0.4px; margin-bottom: 18px; }
    h1 { margin: 0; font: 800 70px/1.06 Jakarta; letter-spacing: -2.6px; }
    p { margin: 22px 0 0; font-size: 25px; line-height: 1.4; color: var(--color-muted); max-width: 520px; }
    .chips { display: grid; grid-template-columns: repeat(2, 1fr); gap: 16px; position: relative; }
    .chip { height: 92px; border-radius: 18px; background: #fff; border: 1px solid var(--color-line); display: flex; align-items: center; justify-content: center; font: 800 32px Jakarta; letter-spacing: -0.6px; box-shadow: 0 14px 26px -22px rgb(17 26 46 / 0.6); }
    .chip:nth-child(even) { transform: translateY(18px); }
    .chip.hot { background: var(--color-accent); border-color: var(--color-accent); color: #fff; }
    .url { position: absolute; left: 72px; bottom: 44px; font-size: 20px; color: var(--color-muted); }
  </style></head><body>
    <div class="blob"></div>
    <div class="brand"><img src="data:image/png;base64,${logoMark.toString('base64')}" alt="">Imagefold</div>
    <div><div class="eyebrow">THE COMPLETE GUIDE</div><h1>Image file formats, explained</h1><p>What each format is for, how it works, and which to choose.</p></div>
    <div class="chips">${formats.map((name, i) => `<div class="chip${i === 0 ? ' hot' : ''}">${name}</div>`).join('')}</div>
    <div class="url">imagefold.site/blog</div>
  </body></html>`);
  await page.evaluate(() => globalThis.document.fonts.ready);
  await page.locator('img').evaluate((img) => img.decode());
  await page.screenshot({ path: file('cover.png'), type: 'png' });
} finally {
  await cover.close();
}

await writeFile(file('measurements.json'), JSON.stringify(measurements, null, 2) + '\n');
console.log(JSON.stringify(measurements, null, 2));
