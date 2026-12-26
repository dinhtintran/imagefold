// Builds the measurements for the "How to add a watermark to a photo" article.
// A logo with a transparent background is placed at 60% opacity (the Watermark tool's default)
// in the bottom-right corner of a public-domain NASA photo, then saved as JPG at quality 90
// (the tool's default) and as PNG. Outside the logo, the JPG differs from the original only
// by its new compression, and the PNG not at all. Sizes and similarity scores come from the
// encoders bundled in sharp (libjpeg-turbo); a browser's own encoders give slightly different
// sizes. Covers come from generate-blog-covers.mjs.
//   node scripts/generate-blog-watermark.mjs
import console from 'node:console';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { URL } from 'node:url';
import { Buffer } from 'node:buffer';
import sharp from 'sharp';

const root = new URL('../', import.meta.url);
const out = new URL('src/assets/blog/watermark/', root);
await mkdir(out, { recursive: true });

/** Decodes any encoded image back to RGB pixels. */
async function pixels(buffer) {
  const { data, info } = await sharp(buffer)
    .removeAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });
  return { data, ...info };
}
/** Peak signal-to-noise ratio in dB over the RGB pixels outside a box. */
function psnrOutside(a, b, width, box) {
  let sum = 0;
  let count = 0;
  for (let i = 0; i < a.length; i += 3) {
    const pixel = i / 3;
    const x = pixel % width;
    const y = Math.floor(pixel / width);
    if (x >= box.left && x < box.left + box.width && y >= box.top && y < box.top + box.height)
      continue;
    for (let c = 0; c < 3; c++) sum += (a[i + c] - b[i + c]) ** 2;
    count += 3;
  }
  const mse = sum / count;
  return mse === 0 ? Infinity : 10 * Math.log10((255 * 255) / mse);
}
const round = (value, digits = 1) => Number(value.toFixed(digits));

const source = await readFile(new URL('public/meme-templates/astronaut.jpg', root));
const original = await pixels(source);
const raw = { raw: { width: original.width, height: original.height, channels: 3 } };

// The logo is 20% of the photo's width, 3% from the edges, at 60% opacity.
const logoWidth = Math.round(original.width * 0.2);
const logo = await sharp(
  await readFile(new URL('src/assets/blog/image-formats/logo-png.png', root)),
)
  .resize({ width: logoWidth })
  .ensureAlpha(0.6)
  .composite([
    {
      input: Buffer.from([255, 255, 255, 153]),
      raw: { width: 1, height: 1, channels: 4 },
      tile: true,
      blend: 'dest-in',
    },
  ])
  .png()
  .toBuffer();
const logoInfo = await sharp(logo).metadata();
const margin = Math.round(Math.min(original.width, original.height) * 0.03);
const box = {
  left: original.width - logoInfo.width - margin,
  top: original.height - logoInfo.height - margin,
  width: logoInfo.width,
  height: logoInfo.height,
};
const marked = sharp(original.data, raw).composite([{ input: logo, left: box.left, top: box.top }]);
const jpg = await marked.clone().jpeg({ quality: 90 }).toBuffer();
const png = await marked.clone().png().toBuffer();
const jpgPixels = await pixels(jpg);
const pngPixels = await pixels(png);

const measurements = {
  generator: { sharp: sharp.versions.sharp, libvips: sharp.versions.vips },
  photo: {
    source: 'NASA photograph of Bruce McCandless II, 1984, public domain',
    width: original.width,
    height: original.height,
    originalBytes: source.length,
    logo: { width: box.width, height: box.height, opacityPercent: 60 },
    jpg: {
      bytes: jpg.length,
      setting: 'quality 90',
      psnrOutsideLogo: round(psnrOutside(original.data, jpgPixels.data, original.width, box)),
    },
    png: {
      bytes: png.length,
      unchangedOutsideLogo:
        psnrOutside(original.data, pngPixels.data, original.width, box) === Infinity,
    },
  },
};
await writeFile(new URL('measurements.json', out), `${JSON.stringify(measurements, null, 2)}\n`);
console.log(JSON.stringify(measurements, null, 2));
