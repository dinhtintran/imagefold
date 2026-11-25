import { expect, test, type Page } from '@playwright/test';
import { Buffer } from 'node:buffer';
import { crc32 } from 'node:zlib';
import sharp, { type Sharp } from 'sharp';
import { downloadImage } from './image-fixtures';

// Fixtures are written by sharp (libvips), and the downloads are checked with sharp too, so
// the tool's own reader is never the only judge of what was removed.
const exif = {
  IFD0: { Make: 'Apple', Model: 'iPhone 15 Pro', Software: '18.1', Artist: 'Jane Doe' },
  IFD2: {
    DateTimeOriginal: '2026:11:20 14:30:05',
    OffsetTimeOriginal: '+07:00',
    ExposureTime: '1/125',
    FNumber: '178/100',
    ISOSpeedRatings: '64',
    FocalLength: '24/1',
    LensModel: 'Fixture Lens',
  },
  IFD3: {
    GPSLatitudeRef: 'N',
    GPSLatitude: '10/1 46/1 3000/100',
    GPSLongitudeRef: 'E',
    GPSLongitude: '106/1 41/1 1200/100',
  },
};
const xmp =
  '<x:xmpmeta xmlns:x="adobe:ns:meta/"><rdf:RDF xmlns:rdf="http://www.w3.org/1999/02/22-rdf-syntax-ns#"><rdf:Description xmlns:xmp="http://ns.adobe.com/xap/1.0/" xmp:CreatorTool="Fixture Editor"/></rdf:RDF></x:xmpmeta>';
const picture = () =>
  sharp({ create: { width: 96, height: 64, channels: 3, background: '#3366cc' } }).composite([
    {
      input: Buffer.from(
        '<svg width="96" height="64"><circle cx="48" cy="32" r="20" fill="#f4b400"/></svg>',
      ),
    },
  ]);
const withMetadata = (image: Sharp) =>
  image.withExif(exif).withMetadata({ orientation: 6 }).withIccProfile('p3').withXmp(xmp);

function pngChunk(type: string, data: Buffer) {
  const length = Buffer.alloc(4);
  length.writeUInt32BE(data.length);
  const body = Buffer.concat([Buffer.from(type, 'latin1'), data]);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(body));
  return Buffer.concat([length, body, crc]);
}
function pngChunkTypes(png: Buffer) {
  const types: string[] = [];
  for (let offset = 8; offset < png.length; offset += png.readUInt32BE(offset) + 12)
    types.push(png.toString('latin1', offset + 4, offset + 8));
  return types;
}
const pixels = (image: Buffer) => sharp(image).raw().toBuffer();

async function open(page: Page, path = '/remove-metadata/') {
  const uploads: string[] = [];
  page.on('request', (request) => {
    if (request.method() !== 'GET') uploads.push(request.url());
  });
  await page.goto(path);
  await expect(
    page.getByRole('button', { name: /^(Select image|Sélectionner une image)$/ }),
  ).toBeEnabled();
  return uploads;
}

test('a phone JPG shows its camera, date and location, and the clean copy keeps every pixel', async ({
  page,
}) => {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  const uploads = await open(page);
  const jpeg = await withMetadata(picture()).jpeg({ quality: 90 }).toBuffer();
  // A comment segment and a motion-photo style tail, which sharp cannot write itself.
  const comment = Buffer.concat([Buffer.from([0xff, 0xfe, 0, 13]), Buffer.from('hello world')]);
  const original = Buffer.concat([
    jpeg.subarray(0, 2),
    comment,
    jpeg.subarray(2),
    Buffer.from('TRAILING-VIDEO-DATA'),
  ]);
  await page
    .locator('input[type=file]')
    .setInputFiles({ name: 'IMG_2041.jpg', mimeType: 'image/jpeg', buffer: original });

  await expect(page.getByText('This photo stores the place where it was taken.')).toBeVisible();
  const facts = page.locator('dl').first();
  await expect(facts).toContainText('Apple iPhone 15 Pro');
  await expect(facts).toContainText('2026-11-20 14:30:05 +07:00');
  await expect(facts).toContainText('1/125 s · f/1.8 · ISO 64 · 24 mm');
  await expect(facts).toContainText('10.775000, 106.686667');
  await expect(facts).toContainText('Jane Doe');
  const blockList = page.locator('h4:has-text("Metadata blocks") + ul');
  for (const block of [
    'EXIF data',
    'XMP data',
    'Comment',
    'Color profile',
    'Extra data after the image',
  ])
    await expect(blockList.getByText(block, { exact: true })).toBeVisible();
  await expect(blockList.getByText('hello world')).toBeVisible();

  await page.getByRole('button', { name: 'Remove metadata' }).click();
  await expect(page.getByRole('link', { name: 'Download clean image' })).toBeFocused();
  await expect(page.getByText('Kept: the color profile and the orientation.')).toBeVisible();
  const { bytes, name } = await downloadImage(page, 'Download clean image');
  expect(name).toBe('IMG_2041-no-metadata.jpg');

  const before = await sharp(original).metadata();
  const after = await sharp(bytes).metadata();
  expect(after.xmp).toBeUndefined();
  expect(after.iptc).toBeUndefined();
  expect(after.orientation).toBe(6);
  expect(after.icc?.equals(before.icc!)).toBe(true);
  // Only the 26-byte orientation TIFF (plus its Exif header) remains.
  expect(after.exif!.length).toBeLessThanOrEqual(32);
  for (const secret of ['Apple', 'iPhone', 'Jane Doe', 'Fixture', 'hello world', 'TRAILING'])
    expect(bytes.includes(Buffer.from(secret))).toBe(false);
  expect(bytes.subarray(-2)).toEqual(Buffer.from([0xff, 0xd9]));
  expect((await pixels(bytes)).equals(await pixels(original))).toBe(true);
  expect(bytes.length).toBeLessThan(original.length);

  // The full list shows every EXIF field, including the raw GPS values.
  await page.getByText(/^All EXIF fields \(\d+\)$/).click();
  await expect(page.getByRole('cell', { name: 'GPSLatitude', exact: true })).toBeVisible();
  await expect(page.getByText('Fixture Editor')).toBeVisible();
  expect(uploads).toEqual([]);
  expect(errors).toEqual([]);
});

test('PNG text, time and EXIF chunks are removed while image chunks stay byte for byte', async ({
  page,
}) => {
  await open(page);
  const png = await withMetadata(picture()).png().toBuffer();
  const time = Buffer.from([0x07, 0xea, 11, 20, 14, 30, 5]);
  const extra = Buffer.concat([
    pngChunk('tEXt', Buffer.from('Author\0Jane Doe', 'latin1')),
    pngChunk('tIME', time),
  ]);
  const original = Buffer.concat([png.subarray(0, 33), extra, png.subarray(33)]);
  await page
    .locator('input[type=file]')
    .setInputFiles({ name: 'drawing.png', mimeType: 'image/png', buffer: original });
  await expect(page.getByText('Author: Jane Doe')).toBeVisible();
  await expect(page.getByText('2026-11-20 14:30:05 UTC')).toBeVisible();
  await page.getByRole('button', { name: 'Remove metadata' }).click();
  const { bytes } = await downloadImage(page, 'Download clean image');

  const types = pngChunkTypes(bytes);
  for (const removed of ['tEXt', 'tIME', 'iTXt']) expect(types).not.toContain(removed);
  expect(types).toContain('iCCP');
  // The orientation is written back as a minimal eXIf chunk.
  expect((await sharp(bytes).metadata()).orientation).toBe(6);
  expect(bytes.includes(Buffer.from('Apple'))).toBe(false);
  const idat = (file: Buffer) => {
    const chunks: Buffer[] = [];
    for (let offset = 8; offset < file.length; offset += file.readUInt32BE(offset) + 12)
      if (file.toString('latin1', offset + 4, offset + 8) === 'IDAT')
        chunks.push(file.subarray(offset, offset + file.readUInt32BE(offset) + 12));
    return Buffer.concat(chunks);
  };
  expect(idat(bytes).equals(idat(original))).toBe(true);
});

test('WebP EXIF and XMP chunks are removed and the image data is unchanged', async ({ page }) => {
  await open(page);
  const original = await withMetadata(picture()).webp({ quality: 80 }).toBuffer();
  await page
    .locator('input[type=file]')
    .setInputFiles({ name: 'photo.webp', mimeType: 'image/webp', buffer: original });
  await expect(page.locator('dl').first()).toContainText('Apple iPhone 15 Pro');
  await page.getByRole('button', { name: 'Remove metadata' }).click();
  const { bytes, name } = await downloadImage(page, 'Download clean image');
  expect(name).toBe('photo-no-metadata.webp');
  const after = await sharp(bytes).metadata();
  expect(after.xmp).toBeUndefined();
  expect(after.icc).toBeDefined();
  expect(bytes.includes(Buffer.from('Apple'))).toBe(false);
  expect(bytes.readUInt32LE(4)).toBe(bytes.length - 8);
  expect((await pixels(bytes)).equals(await pixels(original))).toBe(true);
});

test('damaged EXIF is listed and removed without breaking the page', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await open(page);
  const jpeg = await picture().jpeg().toBuffer();
  // An EXIF segment whose TIFF header and IFD offsets point nowhere.
  const junk = Buffer.concat([Buffer.from('Exif\0\0MM\0*\xff\xff\xff\xffjunk', 'latin1')]);
  const segment = Buffer.concat([Buffer.from([0xff, 0xe1, 0, junk.length + 2]), junk]);
  const original = Buffer.concat([jpeg.subarray(0, 2), segment, jpeg.subarray(2)]);
  await page
    .locator('input[type=file]')
    .setInputFiles({ name: 'broken.jpg', mimeType: 'image/jpeg', buffer: original });
  await expect(page.getByText('EXIF data', { exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'Remove metadata' }).click();
  const { bytes } = await downloadImage(page, 'Download clean image');
  expect(bytes.includes(Buffer.from('junk'))).toBe(false);
  expect((await pixels(bytes)).equals(await pixels(original))).toBe(true);
  expect(errors).toEqual([]);
});

test('a file without metadata says there is nothing to remove; a GIF is refused', async ({
  page,
}) => {
  await open(page);
  const plain = await picture().png().toBuffer();
  await page
    .locator('input[type=file]')
    .setInputFiles({ name: 'plain.png', mimeType: 'image/png', buffer: plain });
  await expect(page.getByText(/^Nothing to remove/)).toBeVisible();
  await expect(page.getByRole('button', { name: 'Remove metadata' })).toHaveCount(0);

  const gif = await picture().gif().toBuffer();
  await page
    .locator('input[type=file]')
    .setInputFiles({ name: 'anim.gif', mimeType: 'image/gif', buffer: gif });
  await expect(page.getByRole('alert')).toBeVisible();
  await expect(page.getByRole('button', { name: 'Remove metadata' })).toHaveCount(0);
});

test('the French page reads and cleans a photo in French', async ({ page }) => {
  await open(page, '/fr/remove-metadata/');
  await expect(page.locator('h1')).toHaveText('Supprimer les métadonnées d’une image');
  const jpeg = await withMetadata(picture()).jpeg().toBuffer();
  await page
    .locator('input[type=file]')
    .setInputFiles({ name: 'photo.jpg', mimeType: 'image/jpeg', buffer: jpeg });
  await expect(
    page.getByText('Cette photo enregistre l’endroit où elle a été prise.'),
  ).toBeVisible();
  await page.getByRole('button', { name: 'Supprimer les métadonnées' }).click();
  const { name } = await downloadImage(page, 'Télécharger l’image propre');
  expect(name).toBe('photo-sans-metadonnees.jpg');
});
