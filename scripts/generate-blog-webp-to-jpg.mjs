// Builds the measurements for the "How to convert WebP to JPG" article.
// A public-domain NASA photo is saved as a WebP the way many websites serve photos (lossy,
// quality 80), then converted to JPG at quality 90 (the converter's default) and quality 80.
// Sizes and similarity scores come from the encoders bundled in sharp (libwebp,
// libjpeg-turbo); a browser's own JPG encoder gives slightly different sizes. A logo with a
// transparent background shows what happens to transparency. Covers come from
// generate-blog-covers.mjs.
//   node scripts/generate-blog-webp-to-jpg.mjs
import console from 'node:console';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { URL } from 'node:url';
import sharp from 'sharp';

const root = new URL('../', import.meta.url);
const out = new URL('src/assets/blog/webp-to-jpg/', root);
await mkdir(out, { recursive: true });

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

const source = await readFile(new URL('public/meme-templates/astronaut.jpg', root));
const original = await pixels(source);
const webp = await sharp(source).webp({ quality: 80 }).toBuffer();
const webpPixels = await pixels(webp);
const jpg = async (quality) => {
  const buffer = await sharp(webp).jpeg({ quality }).toBuffer();
  const decoded = await pixels(buffer);
  return {
    bytes: buffer.length,
    setting: `quality ${quality}`,
    // How far the JPG is from the WebP it was made from, and from the original photo.
    psnrToWebp: round(psnr(webpPixels.data, decoded.data)),
    psnrToOriginal: round(psnr(original.data, decoded.data)),
  };
};

// Transparency: a logo with a transparent background, kept in WebP, then saved as JPG on white.
const logo = await readFile(new URL('src/assets/blog/image-formats/logo-png.png', root));
const logoWebp = await sharp(logo).webp({ lossless: true }).toBuffer();
const { data: alpha, info } = await sharp(logoWebp)
  .ensureAlpha()
  .extractChannel(3)
  .raw()
  .toBuffer({ resolveWithObject: true });
const transparent = alpha.reduce((count, value) => count + (value === 0 ? 1 : 0), 0);
const logoJpg = await sharp(logoWebp)
  .flatten({ background: '#ffffff' })
  .jpeg({ quality: 90 })
  .toBuffer();
const logoJpgInfo = await sharp(logoJpg).metadata();

const measurements = {
  generator: { sharp: sharp.versions.sharp, libvips: sharp.versions.vips },
  photo: {
    source: 'NASA photograph of Bruce McCandless II, 1984, public domain',
    width: original.width,
    height: original.height,
    webp: {
      bytes: webp.length,
      setting: 'quality 80',
      psnrToOriginal: round(psnr(original.data, webpPixels.data)),
    },
    jpeg90: await jpg(90),
    jpeg80: await jpg(80),
  },
  logo: {
    width: info.width,
    height: info.height,
    transparentPercent: round((transparent / (info.width * info.height)) * 100, 0),
    webpHasAlpha: (await sharp(logoWebp).metadata()).hasAlpha,
    jpegHasAlpha: logoJpgInfo.hasAlpha,
    jpegBackground: '#ffffff',
  },
};
await writeFile(new URL('measurements.json', out), `${JSON.stringify(measurements, null, 2)}\n`);
console.log(JSON.stringify(measurements, null, 2));
