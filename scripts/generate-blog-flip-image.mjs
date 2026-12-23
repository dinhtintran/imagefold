// Builds the measurements for the "How to flip or mirror a photo" article.
// A public-domain NASA photo is flipped horizontally and saved as JPG at quality 90 (the
// Rotate & flip tool's default), then flipped back and saved again, to show what each save
// costs. A lossless PNG copy shows that a flip on its own loses nothing, and a horizontal plus
// a vertical flip is compared with a 180-degree turn. Sizes and similarity scores come from
// the encoders bundled in sharp (libjpeg-turbo); a browser's own JPG encoder gives slightly
// different sizes. Covers come from generate-blog-covers.mjs.
//   node scripts/generate-blog-flip-image.mjs
import console from 'node:console';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { URL } from 'node:url';
import sharp from 'sharp';

const root = new URL('../', import.meta.url);
const out = new URL('src/assets/blog/flip-image/', root);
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
const same = (a, b) => a.length === b.length && a.equals(b);

const source = await readFile(new URL('public/meme-templates/astronaut.jpg', root));
const original = await pixels(source);
const raw = { raw: { width: original.width, height: original.height, channels: 3 } };
const exactFlip = await sharp(original.data, raw).flop().raw().toBuffer();

// JPG: one flip saved at quality 90, then flipped back and saved again.
const flippedJpg = await sharp(original.data, raw).flop().jpeg({ quality: 90 }).toBuffer();
const flippedJpgPixels = await pixels(flippedJpg);
const backJpg = await sharp(flippedJpgPixels.data, raw).flop().jpeg({ quality: 90 }).toBuffer();
const backJpgPixels = await pixels(backJpg);

// PNG: the same two flips without lossy compression.
const flippedPng = await sharp(original.data, raw).flop().png().toBuffer();
const backPng = await sharp((await pixels(flippedPng)).data, raw)
  .flop()
  .png()
  .toBuffer();
const backPngPixels = await pixels(backPng);

// A horizontal flip followed by a vertical flip, compared with a 180-degree turn.
const bothFlips = await sharp(original.data, raw).flop().flip().raw().toBuffer();
const turned = await sharp(original.data, raw).rotate(180).raw().toBuffer();

const measurements = {
  generator: { sharp: sharp.versions.sharp, libvips: sharp.versions.vips },
  photo: {
    source: 'NASA photograph of Bruce McCandless II, 1984, public domain',
    width: original.width,
    height: original.height,
    originalBytes: source.length,
    flippedJpg: {
      bytes: flippedJpg.length,
      setting: 'quality 90',
      psnrToExactFlip: round(psnr(exactFlip, flippedJpgPixels.data)),
    },
    flippedBackJpg: {
      bytes: backJpg.length,
      setting: 'quality 90, saved twice',
      psnrToOriginal: round(psnr(original.data, backJpgPixels.data)),
    },
    pngFlippedBackIdentical: same(original.data, backPngPixels.data),
    bothFlipsEqualHalfTurn: same(bothFlips, turned),
  },
};
await writeFile(new URL('measurements.json', out), `${JSON.stringify(measurements, null, 2)}\n`);
console.log(JSON.stringify(measurements, null, 2));
