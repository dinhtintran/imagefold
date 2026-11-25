// Reads EXIF (TIFF-structured) metadata without a library. Every offset is bounds-checked and
// each IFD is read once, so damaged or hostile metadata cannot loop or read past the block.

export type ExifGroup = 'IFD0' | 'Exif' | 'GPS' | 'Interop' | 'IFD1';

export interface ExifField {
  group: ExifGroup;
  tag: number;
  name: string;
  /** Text for ASCII and decoded text tags, numbers for numeric tags, a byte count otherwise. */
  value: string | number[] | { bytes: number };
}

export interface ExifData {
  fields: ExifField[];
  /** Embedded preview image size in bytes; it can show the photo before it was edited. */
  thumbnailBytes: number;
}

const tagNames: Record<number, string> = {
  0x010e: 'ImageDescription',
  0x010f: 'Make',
  0x0110: 'Model',
  0x0112: 'Orientation',
  0x011a: 'XResolution',
  0x011b: 'YResolution',
  0x0128: 'ResolutionUnit',
  0x0131: 'Software',
  0x0132: 'DateTime',
  0x013b: 'Artist',
  0x013c: 'HostComputer',
  0x0201: 'ThumbnailOffset',
  0x0202: 'ThumbnailLength',
  0x0213: 'YCbCrPositioning',
  0x8298: 'Copyright',
  0x829a: 'ExposureTime',
  0x829d: 'FNumber',
  0x8822: 'ExposureProgram',
  0x8827: 'ISO',
  0x9000: 'ExifVersion',
  0x9003: 'DateTimeOriginal',
  0x9004: 'DateTimeDigitized',
  0x9010: 'OffsetTime',
  0x9011: 'OffsetTimeOriginal',
  0x9012: 'OffsetTimeDigitized',
  0x9101: 'ComponentsConfiguration',
  0x9102: 'CompressedBitsPerPixel',
  0x9201: 'ShutterSpeedValue',
  0x9202: 'ApertureValue',
  0x9203: 'BrightnessValue',
  0x9204: 'ExposureBiasValue',
  0x9205: 'MaxApertureValue',
  0x9207: 'MeteringMode',
  0x9209: 'Flash',
  0x920a: 'FocalLength',
  0x9214: 'SubjectArea',
  0x927c: 'MakerNote',
  0x9286: 'UserComment',
  0x9290: 'SubSecTime',
  0x9291: 'SubSecTimeOriginal',
  0x9292: 'SubSecTimeDigitized',
  0x9c9b: 'XPTitle',
  0x9c9c: 'XPComment',
  0x9c9d: 'XPAuthor',
  0x9c9e: 'XPKeywords',
  0x9c9f: 'XPSubject',
  0xa000: 'FlashpixVersion',
  0xa001: 'ColorSpace',
  0xa002: 'PixelXDimension',
  0xa003: 'PixelYDimension',
  0xa20e: 'FocalPlaneXResolution',
  0xa20f: 'FocalPlaneYResolution',
  0xa210: 'FocalPlaneResolutionUnit',
  0xa217: 'SensingMethod',
  0xa300: 'FileSource',
  0xa301: 'SceneType',
  0xa401: 'CustomRendered',
  0xa402: 'ExposureMode',
  0xa403: 'WhiteBalance',
  0xa404: 'DigitalZoomRatio',
  0xa405: 'FocalLengthIn35mmFilm',
  0xa406: 'SceneCaptureType',
  0xa420: 'ImageUniqueID',
  0xa430: 'CameraOwnerName',
  0xa431: 'BodySerialNumber',
  0xa432: 'LensSpecification',
  0xa433: 'LensMake',
  0xa434: 'LensModel',
  0xa435: 'LensSerialNumber',
};
const gpsTagNames: Record<number, string> = {
  0x00: 'GPSVersionID',
  0x01: 'GPSLatitudeRef',
  0x02: 'GPSLatitude',
  0x03: 'GPSLongitudeRef',
  0x04: 'GPSLongitude',
  0x05: 'GPSAltitudeRef',
  0x06: 'GPSAltitude',
  0x07: 'GPSTimeStamp',
  0x0c: 'GPSSpeedRef',
  0x0d: 'GPSSpeed',
  0x10: 'GPSImgDirectionRef',
  0x11: 'GPSImgDirection',
  0x12: 'GPSMapDatum',
  0x17: 'GPSDestBearingRef',
  0x18: 'GPSDestBearing',
  0x1b: 'GPSProcessingMethod',
  0x1d: 'GPSDateStamp',
  0x1f: 'GPSHPositioningError',
};
// Bytes per value for each TIFF field type.
const typeSizes: Record<number, number> = {
  1: 1,
  2: 1,
  3: 2,
  4: 4,
  5: 8,
  6: 1,
  7: 1,
  8: 2,
  9: 4,
  10: 8,
  11: 4,
  12: 8,
  13: 4,
};
const subIfds: Record<number, ExifGroup> = { 0x8769: 'Exif', 0x8825: 'GPS', 0xa005: 'Interop' };
const MAX_FIELDS = 2000;
const MAX_TEXT = 2000;
const MAX_NUMBERS = 64;

function decodeText(bytes: Uint8Array, encoding = 'utf-8'): string {
  const text = new TextDecoder(encoding).decode(bytes).replace(/\0+$/, '').trim();
  return text.length > MAX_TEXT ? `${text.slice(0, MAX_TEXT)}…` : text;
}

/** Text tags stored as bytes: UserComment names its charset, XP tags are UTF-16. */
function undefinedText(tag: number, bytes: Uint8Array): string | null {
  if (tag === 0x9286 || tag === 0x1b) {
    const charset = String.fromCharCode(...bytes.subarray(0, 8)).replace(/\0/g, '');
    const body = bytes.subarray(8);
    if (charset === 'UNICODE') return decodeText(body, 'utf-16le');
    if (charset === 'ASCII' || charset === '') return decodeText(body);
    return null;
  }
  if (tag >= 0x9c9b && tag <= 0x9c9f) return decodeText(bytes, 'utf-16le');
  if (tag === 0x9000 || tag === 0xa000) return decodeText(bytes);
  return null;
}

/** Parses a TIFF block (EXIF data without the `Exif\0\0` prefix). Returns null if unreadable. */
export function parseExif(tiff: Uint8Array): ExifData | null {
  if (tiff.length < 8) return null;
  const view = new DataView(tiff.buffer, tiff.byteOffset, tiff.byteLength);
  const order = String.fromCharCode(tiff[0]!, tiff[1]!);
  if (order !== 'II' && order !== 'MM') return null;
  const little = order === 'II';
  if (view.getUint16(2, little) !== 42) return null;
  const u16 = (at: number) => view.getUint16(at, little);
  const u32 = (at: number) => view.getUint32(at, little);
  const fields: ExifField[] = [];
  const visited = new Set<number>();
  let thumbnail = { offset: 0, length: 0 };

  function readValue(type: number, count: number, at: number, tag: number, group: ExifGroup) {
    const size = typeSizes[type]! * count;
    const bytes = tiff.subarray(at, at + size);
    if (type === 2) return decodeText(bytes);
    if (type === 7 || type === 1) {
      // GPS tag numbers overlap other tags; only GPSProcessingMethod is text there.
      const text = undefinedText(group === 'GPS' && tag !== 0x1b ? -1 : tag, bytes);
      if (text !== null) return text;
      if (type === 7 || count > MAX_NUMBERS) return { bytes: size };
    }
    const numbers: number[] = [];
    for (let i = 0; i < Math.min(count, MAX_NUMBERS); i++) {
      const p = at + i * typeSizes[type]!;
      if (type === 1 || type === 7) numbers.push(tiff[p]!);
      else if (type === 6) numbers.push(view.getInt8(p));
      else if (type === 3) numbers.push(u16(p));
      else if (type === 8) numbers.push(view.getInt16(p, little));
      else if (type === 4 || type === 13) numbers.push(u32(p));
      else if (type === 9) numbers.push(view.getInt32(p, little));
      else if (type === 5) numbers.push(u32(p) / u32(p + 4));
      else if (type === 10) numbers.push(view.getInt32(p, little) / view.getInt32(p + 4, little));
      else if (type === 11) numbers.push(view.getFloat32(p, little));
      else if (type === 12) numbers.push(view.getFloat64(p, little));
    }
    return numbers;
  }

  function readIfd(offset: number, group: ExifGroup): number {
    if (offset < 8 || offset + 2 > tiff.length || visited.has(offset)) return 0;
    visited.add(offset);
    const count = u16(offset);
    if (offset + 2 + count * 12 > tiff.length) return 0;
    for (let i = 0; i < count && fields.length < MAX_FIELDS; i++) {
      const entry = offset + 2 + i * 12;
      const tag = u16(entry),
        type = u16(entry + 2),
        valueCount = u32(entry + 4);
      const size = typeSizes[type];
      if (!size || valueCount === 0) continue;
      const total = size * valueCount;
      const at = total <= 4 ? entry + 8 : u32(entry + 8);
      if (total > tiff.length || at + total > tiff.length) continue;
      if (group !== 'GPS' && subIfds[tag]) {
        readIfd(u32(entry + 8), subIfds[tag]);
        continue;
      }
      const value = readValue(type, valueCount, at, tag, group);
      if (group === 'IFD1' && Array.isArray(value)) {
        if (tag === 0x0201) thumbnail = { ...thumbnail, offset: value[0] ?? 0 };
        if (tag === 0x0202) thumbnail = { ...thumbnail, length: value[0] ?? 0 };
      }
      const names = group === 'GPS' ? gpsTagNames : tagNames;
      fields.push({
        group,
        tag,
        name: names[tag] ?? `0x${tag.toString(16).padStart(4, '0')}`,
        value,
      });
    }
    const next = offset + 2 + count * 12;
    return next + 4 <= tiff.length ? u32(next) : 0;
  }

  const nextIfd = readIfd(u32(4), 'IFD0');
  if (nextIfd) readIfd(nextIfd, 'IFD1');
  const thumbnailBytes =
    thumbnail.length > 0 && thumbnail.offset + thumbnail.length <= tiff.length
      ? thumbnail.length
      : 0;
  return { fields, thumbnailBytes };
}

export function exifField(data: ExifData | null, name: string, group?: ExifGroup) {
  return data?.fields.find((field) => field.name === name && (!group || field.group === group))
    ?.value;
}
export function exifText(data: ExifData | null, name: string): string {
  const value = exifField(data, name);
  return typeof value === 'string' ? value : '';
}
export function exifNumber(data: ExifData | null, name: string): number | undefined {
  const value = exifField(data, name);
  return Array.isArray(value) && Number.isFinite(value[0]) ? value[0] : undefined;
}

/** Decimal degrees from the GPS fields, or null when the photo has no usable position. */
export function exifLocation(data: ExifData | null) {
  const coordinate = (name: string, refName: string, negative: string) => {
    const value = exifField(data, name, 'GPS');
    if (!Array.isArray(value) || value.length < 3 || !value.every(Number.isFinite)) return null;
    const degrees = value[0]! + value[1]! / 60 + value[2]! / 3600;
    const ref = exifField(data, refName, 'GPS');
    return typeof ref === 'string' && ref.toUpperCase() === negative ? -degrees : degrees;
  };
  const latitude = coordinate('GPSLatitude', 'GPSLatitudeRef', 'S');
  const longitude = coordinate('GPSLongitude', 'GPSLongitudeRef', 'W');
  if (latitude === null || longitude === null) return null;
  if (Math.abs(latitude) > 90 || Math.abs(longitude) > 180) return null;
  const altitudeValue = exifField(data, 'GPSAltitude', 'GPS');
  const below = exifField(data, 'GPSAltitudeRef', 'GPS');
  const altitude =
    Array.isArray(altitudeValue) && Number.isFinite(altitudeValue[0])
      ? altitudeValue[0]! * (Array.isArray(below) && below[0] === 1 ? -1 : 1)
      : undefined;
  return { latitude, longitude, altitude };
}

/** `2026:11:20 14:30:05` as `2026-11-20 14:30:05`; the time zone is only added when stored. */
function exifDate(value: string, offset: string): string {
  const match = /^(\d{4}):(\d{2}):(\d{2})[ T](\d{2}:\d{2}(?::\d{2})?)/.exec(value);
  const date = match ? `${match[1]}-${match[2]}-${match[3]} ${match[4]}` : value;
  return offset ? `${date} ${offset}` : date;
}

/** The fields people look for first, as plain values; empty when the photo does not have them. */
export function exifSummary(data: ExifData | null) {
  const text = (name: string) => exifText(data, name);
  const make = text('Make'),
    model = text('Model');
  const exposure = exifNumber(data, 'ExposureTime');
  const fNumber = exifNumber(data, 'FNumber');
  const iso = exifNumber(data, 'ISO');
  const focalLength = exifNumber(data, 'FocalLength');
  const settings = [
    exposure ? (exposure < 1 ? `1/${Math.round(1 / exposure)} s` : `${exposure} s`) : '',
    fNumber ? `f/${Math.round(fNumber * 10) / 10}` : '',
    iso ? `ISO ${iso}` : '',
    focalLength ? `${Math.round(focalLength * 10) / 10} mm` : '',
  ].filter(Boolean);
  return {
    camera: model.toLowerCase().startsWith(make.toLowerCase()) ? model : `${make} ${model}`.trim(),
    lens: text('LensModel') || text('LensMake'),
    serial: [text('BodySerialNumber'), text('LensSerialNumber')].filter(Boolean).join(', '),
    owner: text('CameraOwnerName'),
    dateTaken: text('DateTimeOriginal')
      ? exifDate(text('DateTimeOriginal'), text('OffsetTimeOriginal'))
      : '',
    modified: text('DateTime') ? exifDate(text('DateTime'), text('OffsetTime')) : '',
    settings: settings.join(' · '),
    location: exifLocation(data),
    author: text('Artist') || text('XPAuthor'),
    copyright: text('Copyright'),
    software: text('Software') || text('HostComputer'),
    description:
      text('ImageDescription') || text('XPTitle') || text('XPComment') || text('UserComment'),
  };
}

/** A display string for any field, for the full list. */
export function exifDisplay(field: ExifField): string {
  const { value } = field;
  if (typeof value === 'string') return value;
  if (!Array.isArray(value)) return `${value.bytes} B`;
  const rounded = value.map((number) =>
    Number.isInteger(number) ? String(number) : String(Math.round(number * 10000) / 10000),
  );
  return rounded.join(', ');
}

/**
 * A TIFF block holding only an orientation tag. Removing the camera's EXIF would otherwise
 * turn a photo shot in portrait onto its side.
 */
export function orientationOnlyExif(orientation: number): Uint8Array<ArrayBuffer> {
  const bytes = new Uint8Array(26);
  const view = new DataView(bytes.buffer);
  bytes.set([0x4d, 0x4d, 0, 42]); // big-endian TIFF header
  view.setUint32(4, 8); // IFD0 right after the header
  view.setUint16(8, 1); // one entry
  view.setUint16(10, 0x0112); // Orientation
  view.setUint16(12, 3); // SHORT
  view.setUint32(14, 1); // one value
  view.setUint16(18, orientation); // stored in the first two value bytes
  view.setUint32(22, 0); // no next IFD
  return bytes;
}
