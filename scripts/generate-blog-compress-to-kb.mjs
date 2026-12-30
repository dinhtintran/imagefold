// Builds the measurements and the figure for the "How to compress an image to 100 KB" article.
// The search below follows compressToTarget() in src/lib/image/target-size.ts: the highest JPG
// quality that stays under the limit (a binary search between a floor and 95, stopping once a
// file is within 97 percent of the limit), and, when smaller dimensions are allowed, a floor of
// quality 50 with the photo scaled down step by step until it fits. One KB is 1,000 bytes, as in
// the tool. The photo is the public-domain NASA photograph at public/meme-templates/astronaut.jpg
// (960 × 960). Sizes come from libjpeg-turbo in sharp; a browser's own encoder gives slightly
// different sizes, so the tool's results differ a little. Covers come from generate-blog-covers.mjs.
//   node scripts/generate-blog-compress-to-kb.mjs
import console from 'node:console';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { URL } from 'node:url';
import sharp from 'sharp';

const root = new URL('../', import.meta.url);
const out = new URL('src/assets/blog/compress-to-kb/', root);
await mkdir(out, { recursive: true });

const MIN_QUALITY = 10;
const MAX_QUALITY = 95;
const RESIZE_QUALITY = 50;
const MAX_RESIZE_STEPS = 12;
const CLOSE_ENOUGH = 0.97;
const TARGETS_KB = [100, 50, 20];

const source = await readFile(new URL('public/meme-templates/astronaut.jpg', root));
const { width, height } = await sharp(source).metadata();
// Decoded once, so each attempt is a single JPG encode of the same pixels.
const pixels = await sharp(source).png().toBuffer();

const scaled = async (w, h) =>
  w === width && h === height
    ? pixels
    : sharp(pixels).resize(w, h, { kernel: 'lanczos3' }).png().toBuffer();
const encode = (input, quality) => sharp(input).jpeg({ quality }).toBuffer();

/** The best file at one size: null when even the floor quality is over the limit. */
async function search(input, floor, limit) {
  const lowest = await encode(input, floor);
  if (lowest.length > limit) return { lowestBytes: lowest.length, best: null };
  let best = { bytes: lowest.length, quality: floor, buffer: lowest };
  let low = floor + 1;
  let high = MAX_QUALITY;
  while (low <= high && best.bytes < limit * CLOSE_ENOUGH) {
    const quality = Math.floor((low + high) / 2);
    const buffer = await encode(input, quality);
    if (buffer.length <= limit) {
      best = { bytes: buffer.length, quality, buffer };
      low = quality + 1;
    } else high = quality - 1;
  }
  return { lowestBytes: lowest.length, best };
}

async function fit(limit, allowResize) {
  const floor = allowResize ? RESIZE_QUALITY : MIN_QUALITY;
  let scale = 1;
  let smallest = Infinity;
  for (let step = 0; step <= (allowResize ? MAX_RESIZE_STEPS : 0); step++) {
    const w = Math.max(1, Math.round(width * scale));
    const h = Math.max(1, Math.round(height * scale));
    const { lowestBytes, best } = await search(await scaled(w, h), floor, limit);
    smallest = Math.min(smallest, lowestBytes);
    if (best)
      return {
        fits: true,
        width: w,
        height: h,
        quality: best.quality,
        bytes: best.bytes,
        buffer: best.buffer,
      };
    scale *= Math.min(0.9, Math.sqrt(limit / lowestBytes) * 0.98);
  }
  return { fits: false, smallestBytes: smallest };
}

/** One detail of a result at the original's scale, enlarged twice, as a lossless PNG. */
async function detail(buffer, name) {
  const atOriginalScale = await sharp(buffer)
    .resize(width, height, { kernel: 'lanczos3' })
    .png()
    .toBuffer();
  const crop = await sharp(atOriginalScale)
    .extract({ left: 440, top: 150, width: 200, height: 200 })
    .resize(400, 400, { kernel: 'nearest' })
    .png()
    .toBuffer();
  await writeFile(new URL(name, out), crop);
}

/** The measurements without the encoded file. */
const strip = (result) =>
  Object.fromEntries(Object.entries(result).filter(([key]) => key !== 'buffer'));
const results = [];
for (const kb of TARGETS_KB) {
  const limit = kb * 1000;
  const qualityOnly = await fit(limit, false);
  // With smaller dimensions allowed, the tool keeps quality at 50 or more and scales down instead.
  const withResize = await fit(limit, true);
  results.push({
    limitKb: kb,
    limitBytes: limit,
    qualityOnly: strip(qualityOnly),
    withResize: strip(withResize),
  });
  // The figure compares the two ways of reaching the smallest limit.
  if (kb === 20) {
    await detail(qualityOnly.buffer, 'detail-20kb-quality.png');
    await detail(withResize.buffer, 'detail-20kb-resized.png');
  }
}
await detail(pixels, 'detail-original.png');

const measurements = {
  generator: { sharp: sharp.versions.sharp, libvips: sharp.versions.vips },
  source: 'NASA photograph of Bruce McCandless II, 1984, public domain',
  photo: { width, height, bytes: source.length },
  results,
};
await writeFile(new URL('measurements.json', out), `${JSON.stringify(measurements, null, 2)}\n`);
console.log(JSON.stringify(measurements, null, 2));
