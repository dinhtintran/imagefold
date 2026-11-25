// Lists and removes the metadata in JPG, PNG and WebP files without re-encoding them. The
// clean file copies the compressed image data byte for byte, so quality never changes; only
// the metadata blocks around it are left out. The color profile is kept so colors stay the
// same, and a lone orientation tag is written back so photos stay upright.
import { exifNumber, orientationOnlyExif, parseExif, type ExifData } from './exif';
import { ImageProcessingError, inspectImage, type ImageFormat } from './image';

export type BlockKind =
  'exif' | 'xmp' | 'iptc' | 'icc' | 'comment' | 'text' | 'time' | 'embedded' | 'trailing' | 'other';

export interface MetadataBlock {
  kind: BlockKind;
  bytes: number;
  /** A PNG text keyword, a chunk or segment name, or the color profile's name. */
  label?: string;
  /** Readable content: a comment, a PNG text value or a time. */
  text?: string;
}

export interface MetadataReport {
  format: ImageFormat;
  width: number;
  height: number;
  exif: ExifData | null;
  /** EXIF orientation, 1 when there is none. */
  orientation: number;
  blocks: MetadataBlock[];
  xmp: string;
}

const MAX_TEXT = 2000;
const ascii = (bytes: Uint8Array, start: number, length: number) =>
  String.fromCharCode(...bytes.subarray(start, start + length));
const startsWith = (bytes: Uint8Array, text: string) => ascii(bytes, 0, text.length) === text;
const clip = (text: string) => (text.length > MAX_TEXT ? `${text.slice(0, MAX_TEXT)}…` : text);
function damaged(): never {
  throw new ImageProcessingError('this_image_is_damaged_or_incomplete_try');
}

// ——— Containers ———

interface JpegSegment {
  marker: number;
  start: number;
  end: number;
  payload: Uint8Array;
}
/** Segments and entropy-coded scan data in file order, plus where the image ends. */
function jpegParts(bytes: Uint8Array) {
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const parts: ({ scan: true; start: number; end: number } | (JpegSegment & { scan?: false }))[] =
    [];
  let offset = 2;
  while (offset < bytes.length) {
    if (bytes[offset] !== 0xff) damaged();
    const start = offset;
    while (bytes[offset] === 0xff) offset++;
    const marker = bytes[offset++];
    if (marker === undefined) damaged();
    if (marker === 0xd9) return { parts, imageEnd: offset };
    if (marker === 0x01 || (marker >= 0xd0 && marker <= 0xd7)) {
      parts.push({ marker, start, end: offset, payload: new Uint8Array() });
      continue;
    }
    if (offset + 2 > bytes.length) damaged();
    const end = offset + view.getUint16(offset);
    if (end < offset + 2 || end > bytes.length) damaged();
    parts.push({ marker, start, end, payload: bytes.subarray(offset + 2, end) });
    offset = end;
    if (marker !== 0xda) continue;
    // Scan data ends at the first marker that is not a stuffed byte or a restart marker.
    let p = offset;
    for (;;) {
      p = bytes.indexOf(0xff, p);
      if (p < 0 || p + 1 >= bytes.length) {
        // A file cut off inside the last scan still opens in browsers; keep what is there.
        parts.push({ scan: true, start: offset, end: bytes.length });
        return { parts, imageEnd: bytes.length };
      }
      const next = bytes[p + 1]!;
      if (next === 0x00 || (next >= 0xd0 && next <= 0xd7)) p += 2;
      else if (next === 0xff) p += 1;
      else break;
    }
    parts.push({ scan: true, start: offset, end: p });
    offset = p;
  }
  return damaged();
}

interface Chunk {
  type: string;
  start: number;
  end: number;
  data: Uint8Array;
}
function pngChunks(bytes: Uint8Array) {
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const chunks: Chunk[] = [];
  let offset = 8;
  while (offset + 12 <= bytes.length) {
    const length = view.getUint32(offset);
    const end = offset + length + 12;
    if (end > bytes.length) damaged();
    const type = ascii(bytes, offset + 4, 4);
    chunks.push({
      type,
      start: offset,
      end,
      data: bytes.subarray(offset + 8, offset + 8 + length),
    });
    offset = end;
    if (type === 'IEND') return { chunks, imageEnd: end };
  }
  return damaged();
}

function webpChunks(bytes: Uint8Array) {
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const imageEnd = view.getUint32(4, true) + 8;
  if (imageEnd > bytes.length) damaged();
  const chunks: Chunk[] = [];
  let offset = 12;
  while (offset + 8 <= imageEnd) {
    const length = view.getUint32(offset + 4, true);
    const end = offset + 8 + length + (length % 2);
    if (offset + 8 + length > imageEnd) damaged();
    chunks.push({
      type: ascii(bytes, offset, 4),
      start: offset,
      end: Math.min(end, imageEnd),
      data: bytes.subarray(offset + 8, offset + 8 + length),
    });
    offset = end;
  }
  return { chunks, imageEnd };
}

// ——— Reading ———

/** The profile's own name, such as "Display P3", from its `desc` tag. */
function iccName(profile: Uint8Array): string {
  if (profile.length < 132) return '';
  const view = new DataView(profile.buffer, profile.byteOffset, profile.byteLength);
  const count = Math.min(view.getUint32(128), 200);
  for (let i = 0; i < count; i++) {
    const entry = 132 + i * 12;
    if (entry + 12 > profile.length) return '';
    if (ascii(profile, entry, 4) !== 'desc') continue;
    const at = view.getUint32(entry + 4);
    if (at + 12 > profile.length) return '';
    const type = ascii(profile, at, 4);
    if (type === 'desc') {
      const length = Math.min(view.getUint32(at + 8), profile.length - at - 12);
      return clip(
        ascii(profile, at + 12, Math.max(0, length))
          .replace(/\0+$/, '')
          .trim(),
      );
    }
    if (type === 'mluc' && at + 28 <= profile.length) {
      const length = view.getUint32(at + 20);
      const start = at + view.getUint32(at + 24);
      if (start + length > profile.length) return '';
      return clip(new TextDecoder('utf-16be').decode(profile.subarray(start, start + length)));
    }
  }
  return '';
}

async function inflate(data: Uint8Array): Promise<string | null> {
  if (typeof DecompressionStream !== 'function') return null;
  try {
    const stream = new Blob([data as BlobPart])
      .stream()
      .pipeThrough(new DecompressionStream('deflate'));
    return clip(new TextDecoder().decode(await new Response(stream).arrayBuffer()));
  } catch {
    return null;
  }
}

/** Removes the `Exif\0\0` prefix that some writers put before PNG and WebP EXIF data. */
const tiffData = (data: Uint8Array) => (startsWith(data, 'Exif\0\0') ? data.subarray(6) : data);

function readJpeg(bytes: Uint8Array, report: MetadataReport) {
  const { parts, imageEnd } = jpegParts(bytes);
  const icc: Uint8Array[] = [];
  let iccBytes = 0;
  for (const part of parts) {
    if (part.scan) continue;
    const { marker, payload } = part;
    const bytesUsed = part.end - part.start;
    if (marker === 0xe1 && startsWith(payload, 'Exif\0\0')) {
      report.exif ??= parseExif(payload.subarray(6));
      report.blocks.push({ kind: 'exif', bytes: bytesUsed });
    } else if (marker === 0xe1 && startsWith(payload, 'http://ns.adobe.com/x')) {
      const xmp = new TextDecoder().decode(payload.subarray(payload.indexOf(0) + 1));
      if (startsWith(payload, 'http://ns.adobe.com/xap/1.0/\0')) report.xmp ||= clip(xmp);
      report.blocks.push({ kind: 'xmp', bytes: bytesUsed });
    } else if (marker === 0xe2 && startsWith(payload, 'ICC_PROFILE\0')) {
      icc.push(payload.subarray(14));
      iccBytes += bytesUsed;
    } else if (marker === 0xe2 && startsWith(payload, 'MPF\0')) {
      report.blocks.push({ kind: 'embedded', bytes: bytesUsed, label: 'MPF' });
    } else if (marker === 0xed) {
      report.blocks.push({ kind: 'iptc', bytes: bytesUsed });
    } else if (marker === 0xfe) {
      report.blocks.push({
        kind: 'comment',
        bytes: bytesUsed,
        text: clip(new TextDecoder().decode(payload).trim()),
      });
    } else if (marker >= 0xe0 && marker <= 0xef && !keepJpegSegment(marker, payload)) {
      const name = ascii(payload, 0, Math.max(0, payload.indexOf(0))).slice(0, 40);
      report.blocks.push({ kind: 'other', bytes: bytesUsed, label: `APP${marker - 0xe0} ${name}` });
    }
  }
  if (icc.length) {
    const profile = new Uint8Array(icc.reduce((sum, chunk) => sum + chunk.length, 0));
    icc.reduce((at, chunk) => (profile.set(chunk, at), at + chunk.length), 0);
    report.blocks.push({ kind: 'icc', bytes: iccBytes, label: iccName(profile) });
  }
  if (bytes.length > imageEnd)
    report.blocks.push({ kind: 'trailing', bytes: bytes.length - imageEnd });
}

const pngKeep = new Set(
  'tRNS gAMA cHRM sRGB iCCP cICP mDCV cLLI sBIT bKGD pHYs hIST sPLT acTL fcTL fdAT oFFs pCAL sCAL sTER'.split(
    ' ',
  ),
);
const keepPngChunk = (type: string) => /^[A-Z]/.test(type) || pngKeep.has(type);

async function readPng(bytes: Uint8Array, report: MetadataReport) {
  const { chunks, imageEnd } = pngChunks(bytes);
  for (const { type, data, start, end } of chunks) {
    const used = end - start;
    if (type === 'eXIf') {
      report.exif ??= parseExif(tiffData(data));
      report.blocks.push({ kind: 'exif', bytes: used });
    } else if (type === 'iCCP') {
      const name = ascii(data, 0, Math.max(0, data.indexOf(0)));
      report.blocks.push({ kind: 'icc', bytes: used, label: clip(name) });
    } else if (type === 'tIME' && data.length === 7) {
      const view = new DataView(data.buffer, data.byteOffset, 7);
      const pad = (n: number) => String(n).padStart(2, '0');
      const text = `${view.getUint16(0)}-${pad(data[2]!)}-${pad(data[3]!)} ${pad(data[4]!)}:${pad(data[5]!)}:${pad(data[6]!)} UTC`;
      report.blocks.push({ kind: 'time', bytes: used, text });
    } else if (type === 'tEXt' || type === 'zTXt' || type === 'iTXt') {
      const keywordEnd = data.indexOf(0);
      const keyword = ascii(data, 0, Math.max(0, keywordEnd));
      let text: string | null;
      if (type === 'tEXt')
        text = clip(new TextDecoder('latin1').decode(data.subarray(keywordEnd + 1)));
      else if (type === 'zTXt') text = await inflate(data.subarray(keywordEnd + 2));
      else {
        const compressed = data[keywordEnd + 1] === 1;
        const language = data.indexOf(0, keywordEnd + 3);
        const translated = data.indexOf(0, language + 1);
        const body = data.subarray(translated + 1);
        text = compressed ? await inflate(body) : clip(new TextDecoder().decode(body));
      }
      if (keyword === 'XML:com.adobe.xmp') {
        report.xmp ||= text ?? '';
        report.blocks.push({ kind: 'xmp', bytes: used });
      } else report.blocks.push({ kind: 'text', bytes: used, label: keyword, text: text ?? '' });
    } else if (!keepPngChunk(type)) {
      report.blocks.push({ kind: 'other', bytes: used, label: type });
    }
  }
  if (bytes.length > imageEnd)
    report.blocks.push({ kind: 'trailing', bytes: bytes.length - imageEnd });
}

const webpKeep = new Set(['VP8X', 'VP8 ', 'VP8L', 'ALPH', 'ANIM', 'ANMF', 'ICCP']);

function readWebp(bytes: Uint8Array, report: MetadataReport) {
  const { chunks, imageEnd } = webpChunks(bytes);
  for (const { type, data, start, end } of chunks) {
    const used = end - start;
    if (type === 'EXIF') {
      report.exif ??= parseExif(tiffData(data));
      report.blocks.push({ kind: 'exif', bytes: used });
    } else if (type === 'XMP ') {
      report.xmp ||= clip(new TextDecoder().decode(data));
      report.blocks.push({ kind: 'xmp', bytes: used });
    } else if (type === 'ICCP') {
      report.blocks.push({ kind: 'icc', bytes: used, label: iccName(data) });
    } else if (!webpKeep.has(type)) {
      report.blocks.push({ kind: 'other', bytes: used, label: type.trim() });
    }
  }
  if (bytes.length > imageEnd)
    report.blocks.push({ kind: 'trailing', bytes: bytes.length - imageEnd });
}

export async function readMetadata(file: File): Promise<MetadataReport> {
  const header = await inspectImage(file);
  const bytes = new Uint8Array(await file.arrayBuffer());
  const report: MetadataReport = { ...header, exif: null, orientation: 1, blocks: [], xmp: '' };
  if (header.format === 'image/jpeg') readJpeg(bytes, report);
  else if (header.format === 'image/png') await readPng(bytes, report);
  else readWebp(bytes, report);
  const orientation = exifNumber(report.exif, 'Orientation');
  report.orientation = orientation && orientation >= 1 && orientation <= 8 ? orientation : 1;
  return report;
}

/** Blocks the clean file leaves out. EXIF holding only the orientation is not counted. */
export function removableBlocks(report: MetadataReport): MetadataBlock[] {
  // Damaged EXIF with no readable field is still removed.
  const orientationOnly =
    !!report.exif?.fields.length &&
    report.exif.fields.every((field) => field.name === 'Orientation') &&
    !report.exif.thumbnailBytes;
  return report.blocks.filter(
    (block) => block.kind !== 'icc' && !(block.kind === 'exif' && orientationOnly),
  );
}

// ——— Removing ———

function keepJpegSegment(marker: number, payload: Uint8Array): boolean {
  if (marker === 0xe0) return startsWith(payload, 'JFIF\0');
  if (marker === 0xe2) return startsWith(payload, 'ICC_PROFILE\0');
  if (marker === 0xee) return startsWith(payload, 'Adobe');
  return !(marker >= 0xe1 && marker <= 0xef) && marker !== 0xfe;
}

function jpegExifSegment(orientation: number): Uint8Array<ArrayBuffer> {
  const tiff = orientationOnlyExif(orientation);
  const segment = new Uint8Array(4 + 6 + tiff.length);
  segment.set([0xff, 0xe1, 0, segment.length - 2]);
  segment.set([0x45, 0x78, 0x69, 0x66, 0, 0], 4); // "Exif\0\0"
  segment.set(tiff, 10);
  return segment;
}

const crcTable = Array.from({ length: 256 }, (_, n) => {
  let c = n;
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  return c >>> 0;
});
function pngChunk(type: string, data: Uint8Array): Uint8Array<ArrayBuffer> {
  const chunk = new Uint8Array(12 + data.length);
  const view = new DataView(chunk.buffer);
  view.setUint32(0, data.length);
  for (let i = 0; i < 4; i++) chunk[4 + i] = type.charCodeAt(i);
  chunk.set(data, 8);
  let crc = 0xffffffff;
  for (const byte of chunk.subarray(4, 8 + data.length))
    crc = crcTable[(crc ^ byte) & 0xff]! ^ (crc >>> 8);
  view.setUint32(8 + data.length, (crc ^ 0xffffffff) >>> 0);
  return chunk;
}

/** The same image without its metadata, as a new file of the same format. */
export function stripMetadata(bytes: Uint8Array<ArrayBuffer>, report: MetadataReport): Blob {
  const parts: BlobPart[] = [];
  const keepOrientation = report.orientation !== 1;
  if (report.format === 'image/jpeg') {
    const { parts: segments } = jpegParts(bytes);
    parts.push(bytes.subarray(0, 2));
    let exifWritten = !keepOrientation;
    for (const part of segments) {
      // EXIF belongs right after SOI, or after JFIF when there is one.
      if (!exifWritten && !(!part.scan && part.marker === 0xe0)) {
        parts.push(jpegExifSegment(report.orientation));
        exifWritten = true;
      }
      if (part.scan || keepJpegSegment(part.marker, part.payload))
        parts.push(bytes.subarray(part.start, part.end));
    }
    // End of image; also closes a file that was cut off inside its last scan.
    parts.push(new Uint8Array([0xff, 0xd9]));
  } else if (report.format === 'image/png') {
    const { chunks } = pngChunks(bytes);
    parts.push(bytes.subarray(0, 8));
    let exifWritten = !keepOrientation;
    for (const chunk of chunks) {
      if (!exifWritten && chunk.type === 'IDAT') {
        parts.push(pngChunk('eXIf', orientationOnlyExif(report.orientation)));
        exifWritten = true;
      }
      if (keepPngChunk(chunk.type)) parts.push(bytes.subarray(chunk.start, chunk.end));
    }
  } else {
    const { chunks } = webpChunks(bytes);
    const kept = chunks.filter((chunk) => webpKeep.has(chunk.type));
    const extended = kept.find((chunk) => chunk.type === 'VP8X');
    const body: Uint8Array<ArrayBuffer>[] = kept.map((chunk) =>
      bytes.slice(chunk.start, chunk.end),
    );
    if (extended) {
      const header = body[kept.indexOf(extended)]!;
      // VP8X flags: 0x08 EXIF, 0x04 XMP. Only the orientation-only EXIF can remain.
      header[8] = (header[8]! & ~0x0c) | (keepOrientation ? 0x08 : 0);
      if (keepOrientation) {
        const tiff = orientationOnlyExif(report.orientation);
        const chunk = new Uint8Array(8 + tiff.length);
        chunk.set([0x45, 0x58, 0x49, 0x46]); // "EXIF"
        new DataView(chunk.buffer).setUint32(4, tiff.length, true);
        chunk.set(tiff, 8);
        body.push(chunk);
      }
    }
    const size = 4 + body.reduce((sum, chunk) => sum + chunk.length, 0);
    const riff = new Uint8Array(12);
    riff.set(bytes.subarray(0, 12));
    new DataView(riff.buffer).setUint32(4, size, true);
    parts.push(riff, ...body);
  }
  return new Blob(parts, { type: report.format });
}

/** File name for the clean copy: the same name with a suffix, so it never replaces the original. */
export function cleanFilename(name: string, suffix: string): string {
  const match = /^(.*?)(\.[^.]*)?$/.exec(name);
  const base = match?.[1] || 'image';
  return `${base}-${suffix}${match?.[2] ?? ''}`;
}
