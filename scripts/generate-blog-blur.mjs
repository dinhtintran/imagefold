// Builds the figures and measurements for the "How to blur a face or part of a photo" article.
//   1. Effects on a face: the face in Joseph Ducreux's public-domain self-portrait is hidden
//      with Blur, Pixelate and Cover at the tool's default strength (50).
//   2. Can hidden text be guessed? A six-digit number is drawn in a monospaced font, hidden with
//      Blur and Pixelate at strengths 20, 50 and 80, then attacked the simple way: for each
//      position, all ten digits are drawn and hidden with the same settings, and the one whose
//      hidden pixels are closest to the target is taken as the guess. Cover leaves one flat
//      color, so every guess matches equally and nothing can be recovered.
// The effect follows hideAreas() in src/lib/image/blur.ts: the block and blur radius grow with
// the square root of the area, the area is scaled down, box-blurred three times (Blur only) and
// scaled back up, with nearest-neighbor scaling for Pixelate. sharp's scaling is close to, but
// not identical to, a browser canvas, so the figures show the effect rather than exact pixels.
// Covers come from generate-blog-covers.mjs.
//   node scripts/generate-blog-blur.mjs
import { Buffer } from 'node:buffer';
import console from 'node:console';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { URL } from 'node:url';
import sharp from 'sharp';

const root = new URL('../', import.meta.url);
const out = new URL('src/assets/blog/blur/', root);
await mkdir(out, { recursive: true });

/** Three box blurs in each direction over RGBA pixels, as boxBlur() in blur.ts. */
function boxBlur(data, width, height, radius) {
  let from = Float32Array.from(data);
  let to = new Float32Array(data.length);
  function pass(lines, length, lineStep, step) {
    const at = (start, position) =>
      from[start + Math.max(0, Math.min(length - 1, position)) * step];
    for (let line = 0; line < lines; line++)
      for (let channel = 0; channel < 4; channel++) {
        const start = line * lineStep + channel;
        let sum = 0;
        for (let position = -radius; position <= radius; position++) sum += at(start, position);
        for (let position = 0; position < length; position++) {
          to[start + position * step] = sum / (radius * 2 + 1);
          sum += at(start, position + radius + 1) - at(start, position - radius);
        }
      }
    [from, to] = [to, from];
  }
  for (let round = 0; round < 3; round++) {
    pass(height, width, width * 4, 4);
    pass(width, height, 4, width * 4);
  }
  return Buffer.from(Uint8ClampedArray.from(from));
}

/** Hides one whole RGBA image with the given effect and strength (1–100). */
async function hide(raw, width, height, effect, strength) {
  if (effect === 'cover') {
    // Cover fills the area with one solid color (black here, the tool's default).
    const pixels = Buffer.alloc(width * height * 4, 0);
    for (let index = 3; index < pixels.length; index += 4) pixels[index] = 255;
    return pixels;
  }
  const s = strength / 100;
  const size = Math.sqrt(width * height);
  const pixelate = effect === 'pixelate';
  const radius = size * (0.03 + 0.22 * s);
  const block = pixelate ? size * (0.03 + 0.17 * s) : Math.max(1, radius / 4);
  const smallWidth = Math.max(1, Math.min(width, Math.round(width / block)));
  const smallHeight = Math.max(1, Math.min(height, Math.round(height / block)));
  let small = await sharp(raw, { raw: { width, height, channels: 4 } })
    .resize(smallWidth, smallHeight, { fit: 'fill', kernel: 'linear' })
    .raw()
    .toBuffer();
  if (!pixelate)
    small = boxBlur(small, smallWidth, smallHeight, Math.max(1, Math.round(radius / block / 2)));
  const pixels = await sharp(small, {
    raw: { width: smallWidth, height: smallHeight, channels: 4 },
  })
    .resize(width, height, { fit: 'fill', kernel: pixelate ? 'nearest' : 'cubic' })
    .raw()
    .toBuffer();
  const round = (value) => Math.round(value * 10) / 10;
  return { pixels, block: round(block), radius: round(radius), grid: [smallWidth, smallHeight] };
}

// 1. The face.
const portrait = await readFile(new URL('public/meme-templates/ducreux.jpg', root));
const faceArea = { left: 335, top: 225, width: 265, height: 280 };
const figure = { left: 190, top: 60, width: 600, height: 640 };
const faceRaw = await sharp(portrait).extract(faceArea).ensureAlpha().raw().toBuffer();
const face = {};
for (const effect of ['original', 'blur', 'pixelate', 'cover']) {
  let composite = [];
  if (effect !== 'original') {
    const result = await hide(faceRaw, faceArea.width, faceArea.height, effect, 50);
    const pixels = effect === 'cover' ? result : result.pixels;
    composite = [
      {
        input: pixels,
        raw: { width: faceArea.width, height: faceArea.height, channels: 4 },
        left: faceArea.left,
        top: faceArea.top,
      },
    ];
    if (effect === 'pixelate') face.pixelate = { block: result.block, grid: result.grid };
    if (effect === 'blur') face.blur = { radius: result.radius };
  }
  // sharp extracts before it composites, so the hidden face is drawn in a first pass.
  const drawn = await sharp(portrait).composite(composite).png().toBuffer();
  await sharp(drawn)
    .extract(figure)
    .resize(310)
    .png()
    .toFile(new URL(`face-${effect}.png`, out).pathname);
}

// 2. The number.
const digits = '482917';
const cell = { width: 60, height: 120 };
const textWidth = cell.width * digits.length;

async function drawNumber(text) {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${textWidth}" height="${cell.height}">
    <rect width="100%" height="100%" fill="#ffffff"/>
    ${[...text]
      .map(
        (digit, index) =>
          `<text x="${index * cell.width + cell.width / 2}" y="88" font-family="DejaVu Sans Mono" font-size="84" text-anchor="middle" fill="#111111">${digit === ' ' ? '' : digit}</text>`,
      )
      .join('')}
  </svg>`;
  return sharp(Buffer.from(svg)).ensureAlpha().raw().toBuffer();
}

function distance(a, b, index) {
  let sum = 0;
  for (let y = 0; y < cell.height; y++)
    for (let x = index * cell.width; x < (index + 1) * cell.width; x++) {
      const offset = (y * textWidth + x) * 4;
      for (let channel = 0; channel < 3; channel++)
        sum += (a[offset + channel] - b[offset + channel]) ** 2;
    }
  return sum;
}

const target = await drawNumber(digits);
await sharp(target, { raw: { width: textWidth, height: cell.height, channels: 4 } })
  .png()
  .toFile(new URL('number-original.png', out).pathname);
const attack = [];
for (const effect of ['blur', 'pixelate']) {
  for (const strength of [20, 50, 80]) {
    const hidden = await hide(target, textWidth, cell.height, effect, strength);
    if (strength === 50)
      await sharp(hidden.pixels, { raw: { width: textWidth, height: cell.height, channels: 4 } })
        .png()
        .toFile(new URL(`number-${effect}.png`, out).pathname);
    let guess = '';
    for (let index = 0; index < digits.length; index++) {
      let best = { digit: '?', score: Infinity };
      for (const candidate of '0123456789') {
        // The other positions are unknown to the attacker, so they are left blank.
        const text = [...' '.repeat(digits.length)];
        text[index] = candidate;
        const trial = await hide(
          await drawNumber(text.join('')),
          textWidth,
          cell.height,
          effect,
          strength,
        );
        const score = distance(trial.pixels, hidden.pixels, index);
        if (score < best.score) best = { digit: candidate, score };
      }
      guess += best.digit;
    }
    const correct = [...guess].filter((digit, index) => digit === digits[index]).length;
    attack.push({ effect, strength, guess, correct });
  }
}
const coverPixels = await hide(target, textWidth, cell.height, 'cover', 50);
await sharp(coverPixels, { raw: { width: textWidth, height: cell.height, channels: 4 } })
  .png()
  .toFile(new URL('number-cover.png', out).pathname);

const measurements = {
  generator: { script: 'scripts/generate-blog-blur.mjs', sharp: sharp.versions.sharp },
  face: { area: { width: faceArea.width, height: faceArea.height }, strength: 50, ...face },
  number: { digits, width: textWidth, height: cell.height, attack },
};
await writeFile(new URL('measurements.json', out), `${JSON.stringify(measurements, null, 2)}\n`);
console.log(JSON.stringify(measurements, null, 2));
