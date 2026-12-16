// Builds the measurements for the "Remove metadata from photos" article.
// A JPG is saved from a public-domain NASA photo, then given the kind of EXIF block a phone
// writes: make and model, dates, exposure, a GPS position and a small preview image. The clean
// copy is made by the same code the Remove metadata tool runs (src/lib/image/metadata.ts), and
// the same code reads both files back, so the numbers show what the tool really does.
// A re-saved copy shows the other common way to lose metadata: saving the picture again.
// The camera fields and the place are written by this script, not taken from a real phone,
// so the article says so. Covers come from generate-blog-covers.mjs.
//   node scripts/generate-blog-remove-metadata.mjs
import console from 'node:console';
import { mkdir, writeFile } from 'node:fs/promises';
import { Buffer, File } from 'node:buffer';
import { register } from 'node:module';
import { URL } from 'node:url';
import sharp from 'sharp';

// The tool's TypeScript imports its neighbours without an extension, as Vite allows.
register(
  'data:text/javascript,' +
    encodeURIComponent(`
      export async function resolve(specifier, context, next) {
        try { return await next(specifier, context); }
        catch (error) {
          if (specifier.startsWith('.') && context.parentURL?.endsWith('.ts'))
            return next(specifier + '.ts', context);
          throw error;
        }
      }`),
);
const { readMetadata, removableBlocks, stripMetadata } =
  await import('../src/lib/image/metadata.ts');
const { exifLocation } = await import('../src/lib/image/exif.ts');

const root = new URL('../', import.meta.url);
const out = new URL('src/assets/blog/remove-metadata/', root);
await mkdir(out, { recursive: true });

// ——— A small big-endian TIFF writer, enough for the EXIF block of one photo ———

const ASCII = 2;
const SHORT = 3;
const LONG = 4;
const RATIONAL = 5;
const BYTE = 1;
const UNDEFINED = 7;
const typeSize = { [BYTE]: 1, [ASCII]: 1, [SHORT]: 2, [LONG]: 4, [RATIONAL]: 8, [UNDEFINED]: 1 };

/** One IFD entry; `value` is a string (ASCII), numbers, or [numerator, denominator] pairs. */
const entry = (tag, type, value) => ({ tag, type, value });
function valueBytes({ type, value }) {
  if (type === ASCII) return Buffer.from(`${value}\0`, 'latin1');
  const values = type === RATIONAL ? value.flat() : value;
  const size = type === RATIONAL ? 4 : typeSize[type];
  const bytes = Buffer.alloc(values.length * size);
  values.forEach((number, index) => {
    if (size === 1) bytes.writeUInt8(number, index);
    else if (size === 2) bytes.writeUInt16BE(number, index * 2);
    else bytes.writeUInt32BE(number, index * 4);
  });
  return bytes;
}
const count = ({ type, value }) =>
  type === ASCII ? value.length + 1 : type === RATIONAL ? value.length : value.length;
const ifdSize = (entries) =>
  2 +
  entries.length * 12 +
  4 +
  entries.reduce((sum, e) => {
    const length = valueBytes(e).length;
    return sum + (length > 4 ? length + (length % 2) : 0);
  }, 0);
/** Writes one IFD at `offset`; values longer than four bytes follow the entry table. */
function writeIfd(entries, offset, next = 0) {
  const sorted = [...entries].sort((a, b) => a.tag - b.tag);
  const table = Buffer.alloc(2 + sorted.length * 12 + 4);
  const data = [];
  let dataOffset = offset + table.length;
  table.writeUInt16BE(sorted.length, 0);
  sorted.forEach((e, index) => {
    const at = 2 + index * 12;
    const bytes = valueBytes(e);
    table.writeUInt16BE(e.tag, at);
    table.writeUInt16BE(e.type, at + 2);
    table.writeUInt32BE(count(e), at + 4);
    if (bytes.length <= 4) bytes.copy(table, at + 8);
    else {
      table.writeUInt32BE(dataOffset, at + 8);
      const padded = bytes.length % 2 ? Buffer.concat([bytes, Buffer.alloc(1)]) : bytes;
      data.push(padded);
      dataOffset += padded.length;
    }
  });
  table.writeUInt32BE(next, 2 + sorted.length * 12);
  return Buffer.concat([table, ...data]);
}

// ——— The photo ———

// NASA astronaut photo (public domain), also used in the image formats and HEIC articles.
const pixels = sharp(new URL('public/meme-templates/astronaut.jpg', root).pathname);
const { width, height } = await pixels.metadata();
const plain = await pixels.clone().jpeg({ quality: 90 }).toBuffer();
// Phones store a small preview inside the EXIF block, so file browsers can show it quickly.
const thumbnail = await pixels.clone().resize(160, 160).jpeg({ quality: 80 }).toBuffer();

// Johnson Space Center, Houston: a public place that matches the photo.
const place = { latitude: [29, 33, 33.5], longitude: [95, 5, 24], altitude: 12 };
const dms = (values) => values.map((value) => [Math.round(value * 10), 10]);
const taken = '2026:12:16 10:30:00';
const ifd0 = (exifOffset, gpsOffset) => [
  entry(0x010f, ASCII, 'Imagefold'),
  entry(0x0110, ASCII, 'Test camera'),
  entry(0x0112, SHORT, [1]),
  entry(0x0131, ASCII, 'generate-blog-remove-metadata'),
  entry(0x0132, ASCII, taken),
  entry(0x8769, LONG, [exifOffset]),
  entry(0x8825, LONG, [gpsOffset]),
];
const exifIfd = [
  entry(0x829a, RATIONAL, [[1, 250]]),
  entry(0x829d, RATIONAL, [[18, 10]]),
  entry(0x8827, SHORT, [100]),
  entry(0x9003, ASCII, taken),
  entry(0x9004, ASCII, taken),
  entry(0x920a, RATIONAL, [[26, 10]]),
];
const gpsIfd = [
  entry(0x0000, BYTE, [2, 2, 0, 0]),
  entry(0x0001, ASCII, 'N'),
  entry(0x0002, RATIONAL, dms(place.latitude)),
  entry(0x0003, ASCII, 'W'),
  entry(0x0004, RATIONAL, dms(place.longitude)),
  entry(0x0005, BYTE, [0]),
  entry(0x0006, RATIONAL, [[place.altitude, 1]]),
];
const ifd1 = (thumbnailOffset) => [
  entry(0x0103, SHORT, [6]),
  entry(0x0201, LONG, [thumbnailOffset]),
  entry(0x0202, LONG, [thumbnail.length]),
];
// Sizes do not depend on the offsets, so the layout is worked out first.
const offsets = { ifd0: 8 };
offsets.exif = offsets.ifd0 + ifdSize(ifd0(0, 0));
offsets.gps = offsets.exif + ifdSize(exifIfd);
offsets.ifd1 = offsets.gps + ifdSize(gpsIfd);
offsets.thumbnail = offsets.ifd1 + ifdSize(ifd1(0));
const tiff = Buffer.concat([
  Buffer.from([0x4d, 0x4d, 0, 42, 0, 0, 0, 8]),
  writeIfd(ifd0(offsets.exif, offsets.gps), offsets.ifd0, offsets.ifd1),
  writeIfd(exifIfd, offsets.exif),
  writeIfd(gpsIfd, offsets.gps),
  writeIfd(ifd1(offsets.thumbnail), offsets.ifd1),
  thumbnail,
]);
const app1 = Buffer.concat([
  Buffer.from([0xff, 0xe1, 0, 0]),
  Buffer.from('Exif\0\0', 'latin1'),
  tiff,
]);
app1.writeUInt16BE(app1.length - 2, 2);
// EXIF goes right after the start-of-image marker, where phones put it.
const photo = Buffer.concat([plain.subarray(0, 2), app1, plain.subarray(2)]);

// ——— What the tool sees and makes ———

const asFile = (bytes, name) => new File([bytes], name, { type: 'image/jpeg' });
const before = await readMetadata(asFile(photo, 'photo.jpg'));
const clean = Buffer.from(await stripMetadata(new Uint8Array(photo), before).arrayBuffer());
const after = await readMetadata(asFile(clean, 'photo-clean.jpg'));
// Saving the picture again also drops EXIF, but it re-compresses every pixel.
const resaved = await sharp(photo).jpeg({ quality: 90 }).toBuffer();

const raw = async (input) => await sharp(input).removeAlpha().raw().toBuffer();
const [photoPixels, cleanPixels, resavedPixels] = await Promise.all(
  [photo, clean, resaved].map(raw),
);
/** Peak signal-to-noise ratio against the photo in dB; higher means closer. */
function psnr(a, b) {
  let sum = 0;
  for (let i = 0; i < a.length; i++) sum += (a[i] - b[i]) ** 2;
  return sum === 0 ? null : Number((10 * Math.log10((255 * 255) / (sum / a.length))).toFixed(1));
}
const location = exifLocation(before.exif);
const round = (value) => Number(value.toFixed(4));
const measurements = {
  generator: { sharp: sharp.versions.sharp, libvips: sharp.versions.vips },
  photo: { width, height },
  // What the tool's own reader found in each file.
  before: {
    bytes: photo.length,
    exifBytes: app1.length,
    thumbnailBytes: thumbnail.length,
    fields: before.exif?.fields.length ?? 0,
    gpsFields: before.exif?.fields.filter((field) => field.group === 'GPS').length ?? 0,
    location: location && {
      latitude: round(location.latitude),
      longitude: round(location.longitude),
    },
    removableBlocks: removableBlocks(before).length,
  },
  clean: {
    bytes: clean.length,
    fields: after.exif?.fields.length ?? 0,
    location: exifLocation(after.exif),
    removableBlocks: removableBlocks(after).length,
    identicalPixels: Buffer.compare(photoPixels, cleanPixels) === 0,
    // The compressed image data itself, copied byte for byte.
    identicalImageData: plain.subarray(2).equals(clean.subarray(clean.length - plain.length + 2)),
  },
  resaved: {
    bytes: resaved.length,
    fields: (await readMetadata(asFile(resaved, 'photo-resaved.jpg'))).exif?.fields.length ?? 0,
    identicalPixels: Buffer.compare(photoPixels, resavedPixels) === 0,
    psnr: psnr(photoPixels, resavedPixels),
  },
};
if (!measurements.clean.identicalPixels) throw new Error('The clean copy changed the pixels.');
if (measurements.clean.location) throw new Error('The clean copy still has a location.');

await writeFile(new URL('measurements.json', out), JSON.stringify(measurements, null, 2) + '\n');
console.log(JSON.stringify(measurements, null, 2));
