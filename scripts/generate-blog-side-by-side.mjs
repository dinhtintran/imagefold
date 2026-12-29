// Builds the figures and measurements for the "How to put two photos side by side" article.
// Two crops of a public-domain NASA photo, one portrait (600 × 900) and one landscape
// (960 × 640), are merged side by side with no gap on a white background, the way Imagefold's
// Merge images tool does it with its two size settings:
//   Match:         every photo is scaled to the shortest height, so nothing is left empty.
//   Keep original: every photo keeps its pixels, the shorter one is centered and the rest is
//                  filled with the background color.
// The layout below follows mergeLayout() in src/lib/image/merge.ts for these settings. The
// Match result is then saved as JPG at quality 92 (the tool's JPG setting) and as PNG. Sizes come
// from the encoders bundled in sharp; a browser's own encoders give slightly different sizes.
// Covers come from generate-blog-covers.mjs.
//   node scripts/generate-blog-side-by-side.mjs
import console from 'node:console';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { URL } from 'node:url';
import sharp from 'sharp';

const root = new URL('../', import.meta.url);
const out = new URL('src/assets/blog/side-by-side/', root);
await mkdir(out, { recursive: true });

const source = await readFile(new URL('public/meme-templates/astronaut.jpg', root));
const portrait = await sharp(source)
  .extract({ left: 180, top: 0, width: 600, height: 900 })
  .png()
  .toBuffer();
const landscape = await sharp(source)
  .extract({ left: 0, top: 160, width: 960, height: 640 })
  .png()
  .toBuffer();
const inputs = [
  { buffer: portrait, width: 600, height: 900 },
  { buffer: landscape, width: 960, height: 640 },
];

/** Side by side, centered, no gap: the two cases of mergeLayout(). */
function layout(matchSizes) {
  const shared = Math.min(...inputs.map((image) => image.height));
  const sized = inputs.map((image) =>
    matchSizes
      ? { width: Math.round((image.width * shared) / image.height), height: shared }
      : { width: image.width, height: image.height },
  );
  const height = Math.max(...sized.map((size) => size.height));
  let x = 0;
  const items = sized.map((size) => {
    const item = { x, y: Math.floor((height - size.height) / 2), ...size };
    x += size.width;
    return item;
  });
  return { width: x, height, items };
}

async function merge(plan) {
  const layers = await Promise.all(
    plan.items.map(async (item, index) => ({
      input: await sharp(inputs[index].buffer)
        .resize(item.width, item.height, { kernel: 'lanczos3' })
        .toBuffer(),
      left: item.x,
      top: item.y,
    })),
  );
  return sharp({
    create: { width: plan.width, height: plan.height, channels: 3, background: '#ffffff' },
  }).composite(layers);
}

const matched = layout(true);
const kept = layout(false);
const matchedImage = await (await merge(matched)).png().toBuffer();
const keptImage = await (await merge(kept)).png().toBuffer();
// The figures show layout, not compression, so a smaller JPG keeps the repository light.
await writeFile(
  new URL('match.jpg', out),
  await sharp(matchedImage).resize({ width: 960 }).jpeg({ quality: 82 }).toBuffer(),
);
await writeFile(
  new URL('keep-original.jpg', out),
  await sharp(keptImage).resize({ width: 960 }).jpeg({ quality: 82 }).toBuffer(),
);

const jpg = await sharp(matchedImage).jpeg({ quality: 92 }).toBuffer();
const png = await sharp(matchedImage).png().toBuffer();
const measurements = {
  generator: { sharp: sharp.versions.sharp, libvips: sharp.versions.vips },
  source: 'NASA photograph of Bruce McCandless II, 1984, public domain',
  inputs: inputs.map(({ width, height }) => ({ width, height })),
  match: {
    width: matched.width,
    height: matched.height,
    scaledPortrait: { width: matched.items[0].width, height: matched.items[0].height },
    jpgBytes: jpg.length,
    pngBytes: png.length,
  },
  keepOriginal: {
    width: kept.width,
    height: kept.height,
    bandHeight: kept.items[1].y,
  },
};
await writeFile(new URL('measurements.json', out), `${JSON.stringify(measurements, null, 2)}\n`);
console.log(JSON.stringify(measurements, null, 2));
