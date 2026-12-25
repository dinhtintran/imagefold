import { imageErrorMessages, type ImageErrorCode } from './errors';
import type { Locale } from '../../config/locales';
export const MAX_FILE_BYTES = 25 * 1024 * 1024;
// Batch limits keep a whole run within phone memory: images are decoded one at a time and
// only the encoded files are kept, so the total input size bounds what stays in memory.
export const MAX_BATCH_FILES = 20;
export const MAX_BATCH_BYTES = 200 * 1024 * 1024;

export const MAX_PIXELS = 64_000_000;
export const MAX_EDGE = 16_383;
const LARGE_IMAGE_PIXELS = 16_000_000;
const PREVIEW_EDGE = 1200;
export const DEFAULT_QUALITY = 80;

export type ImageFormat = 'image/jpeg' | 'image/png' | 'image/webp';

interface ImageHeader {
  format: ImageFormat;
  width: number;
  height: number;
}

export interface LoadedImage extends ImageHeader {
  bitmap: ImageBitmap;
  preview: Blob | null;
}

interface EncodedImage {
  blob: Blob;
  preview: Blob | null;
}

type TargetSizeErrorCode =
  'target_size_png_choice' | 'target_size_quality_limit' | 'target_size_unreachable';
type ImageErrorArguments =
  | [
      code: Exclude<
        ImageErrorCode,
        'your_browser_cannot_encode_format_images_try' | TargetSizeErrorCode
      >,
    ]
  | [code: 'your_browser_cannot_encode_format_images_try', parameters: { format: string }]
  | [code: TargetSizeErrorCode, parameters: { limit: string; smallest: string }];

export class ImageProcessingError extends Error {
  readonly code: ImageErrorCode;
  readonly parameters: Record<string, string | number>;
  constructor(...args: ImageErrorArguments) {
    const [code, parameters = {}] = args;
    const values: Record<string, string | number> = parameters;
    super(
      imageErrorMessages[code].replace(/\{(\w+)\}/g, (_, key: string) =>
        String(values[key] ?? key),
      ),
    );
    this.code = code;
    this.parameters = values;
    this.name = 'ImageProcessingError';
  }
}

function invalidImage(): never {
  throw new ImageProcessingError('this_image_is_damaged_or_incomplete_try');
}

export function checkDimensions(width: number, height: number): void {
  if (!width || !height) invalidImage();
  if (width * height > MAX_PIXELS || width > MAX_EDGE || height > MAX_EDGE) {
    throw new ImageProcessingError('this_image_exceeds_the_supported_size_use');
  }
}

function chunkName(bytes: Uint8Array, offset: number): string {
  return String.fromCharCode(...bytes.subarray(offset, offset + 4));
}

function readPng(bytes: Uint8Array, view: DataView): ImageHeader {
  if (bytes.length < 33 || chunkName(bytes, 12) !== 'IHDR' || view.getUint32(8) !== 13) {
    invalidImage();
  }
  const width = view.getUint32(16);
  const height = view.getUint32(20);
  checkDimensions(width, height);
  if (bytes[24] === 16) {
    throw new ImageProcessingError('16_bit_png_is_not_supported_choose');
  }
  let offset = 8;
  while (offset + 12 <= bytes.length) {
    const length = view.getUint32(offset);
    if (offset + length + 12 > bytes.length) invalidImage();
    const name = chunkName(bytes, offset + 4);
    if (name === 'acTL') {
      throw new ImageProcessingError('animated_png_is_not_supported_choose_a');
    }
    if (name === 'IEND') return { format: 'image/png', width, height };
    offset += length + 12;
  }
  return invalidImage();
}

function readJpeg(bytes: Uint8Array, view: DataView): ImageHeader {
  let offset = 2;
  while (offset < bytes.length) {
    if (bytes[offset++] !== 0xff) invalidImage();
    while (bytes[offset] === 0xff) offset++;
    const marker = bytes[offset++];
    if (marker === 0xda || marker === 0xd9 || marker === undefined) break;
    if (marker === 0x01 || (marker >= 0xd0 && marker <= 0xd7)) continue;
    if (offset + 2 > bytes.length) invalidImage();
    const length = view.getUint16(offset);
    if (length < 2 || offset + length > bytes.length) invalidImage();
    const isFrame = marker >= 0xc0 && marker <= 0xcf && ![0xc4, 0xc8, 0xcc].includes(marker);
    if (isFrame) {
      if (length < 8) invalidImage();
      return {
        format: 'image/jpeg',
        width: view.getUint16(offset + 5),
        height: view.getUint16(offset + 3),
      };
    }
    offset += length;
  }
  return invalidImage();
}

function readWebp(bytes: Uint8Array, view: DataView): ImageHeader {
  const end = view.getUint32(4, true) + 8;
  if (end > bytes.length || end < 20) invalidImage();
  let dimensions: { width: number; height: number } | undefined;
  let offset = 12;
  while (offset + 8 <= end) {
    const name = chunkName(bytes, offset);
    const length = view.getUint32(offset + 4, true);
    const start = offset + 8;
    if (start + length > end) invalidImage();
    if (
      name === 'ANIM' ||
      name === 'ANMF' ||
      (name === 'VP8X' && length >= 10 && bytes[start]! & 2)
    ) {
      throw new ImageProcessingError('animated_webp_is_not_supported_choose_a');
    }
    if (name === 'VP8X' && length >= 10) {
      dimensions = {
        width: 1 + bytes[start + 4]! + (bytes[start + 5]! << 8) + (bytes[start + 6]! << 16),
        height: 1 + bytes[start + 7]! + (bytes[start + 8]! << 8) + (bytes[start + 9]! << 16),
      };
    } else if (
      !dimensions &&
      name === 'VP8 ' &&
      length >= 10 &&
      bytes[start + 3] === 0x9d &&
      bytes[start + 4] === 1 &&
      bytes[start + 5] === 0x2a
    ) {
      dimensions = {
        width: view.getUint16(start + 6, true) & 0x3fff,
        height: view.getUint16(start + 8, true) & 0x3fff,
      };
    } else if (!dimensions && name === 'VP8L' && length >= 5 && bytes[start] === 0x2f) {
      const bits = view.getUint32(start + 1, true);
      dimensions = { width: (bits & 0x3fff) + 1, height: ((bits >>> 14) & 0x3fff) + 1 };
    }
    offset = start + length + (length % 2);
  }
  if (!dimensions) invalidImage();
  return { format: 'image/webp', ...dimensions };
}

export async function inspectImage(file: File): Promise<ImageHeader> {
  if (!file.size) throw new ImageProcessingError('this_file_is_empty_choose_a_jpg');
  if (file.size > MAX_FILE_BYTES)
    throw new ImageProcessingError('this_file_exceeds_25_mb_choose_a');
  const bytes = new Uint8Array(await file.arrayBuffer());
  const view = new DataView(bytes.buffer);
  let header: ImageHeader;
  if (bytes[0] === 0xff && bytes[1] === 0xd8) {
    header = readJpeg(bytes, view);
  } else if (
    bytes.length >= 8 &&
    [137, 80, 78, 71, 13, 10, 26, 10].every((byte, index) => bytes[index] === byte)
  ) {
    header = readPng(bytes, view);
  } else if (
    bytes.length >= 20 &&
    chunkName(bytes, 0) === 'RIFF' &&
    chunkName(bytes, 8) === 'WEBP'
  ) {
    header = readWebp(bytes, view);
  } else {
    throw new ImageProcessingError('this_file_is_not_a_supported_image');
  }
  checkDimensions(header.width, header.height);
  return header;
}

export async function loadImage(file: File, withPreview = true): Promise<LoadedImage> {
  const header = await inspectImage(file);
  if (typeof createImageBitmap !== 'function') {
    throw new ImageProcessingError('your_browser_cannot_process_this_image_try');
  }
  let bitmap: ImageBitmap;
  try {
    bitmap = await createImageBitmap(file, { imageOrientation: 'from-image' });
  } catch {
    throw new ImageProcessingError('this_image_could_not_be_opened_it');
  }
  try {
    checkDimensions(bitmap.width, bitmap.height);
    const preview = withPreview ? await createPreview(bitmap, bitmap.width, bitmap.height) : null;
    return { format: header.format, width: bitmap.width, height: bitmap.height, bitmap, preview };
  } catch (error) {
    bitmap.close();
    throw error;
  }
}

export async function encodeImage(
  image: Pick<LoadedImage, 'bitmap' | 'width' | 'height'>,
  format: ImageFormat,
  quality: number,
  background = '#ffffff',
  size: { width: number; height: number } = image,
  source = { x: 0, y: 0, width: image.width, height: image.height },
  drawTransform?: {
    matrix: [number, number, number, number, number, number];
    width: number;
    height: number;
  },
  paint?: (context: CanvasRenderingContext2D) => void,
): Promise<EncodedImage> {
  if (!Number.isFinite(quality) || quality < 1 || quality > 100) {
    throw new ImageProcessingError('choose_a_quality_between_1_and_100');
  }
  const { width, height } = size;
  checkDimensions(width, height);
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  try {
    const context = canvas.getContext('2d');
    if (!context) throw new ImageProcessingError('there_is_not_enough_memory_to_process');
    if (format === 'image/jpeg') {
      if (!/^#[0-9a-f]{6}$/i.test(background))
        throw new ImageProcessingError('choose_a_valid_background_color');
      context.fillStyle = background;
      context.fillRect(0, 0, width, height);
    }
    context.imageSmoothingEnabled = true;
    context.imageSmoothingQuality = 'high';
    if (drawTransform) context.setTransform(...drawTransform.matrix);
    context.drawImage(
      image.bitmap,
      source.x,
      source.y,
      source.width,
      source.height,
      0,
      0,
      drawTransform?.width ?? width,
      drawTransform?.height ?? height,
    );
    if (paint) {
      context.resetTransform();
      paint(context);
    }
    const blob = await canvasToBlob(canvas, format, quality);
    // Release the full-size canvas before decoding the actual output for its preview.
    canvas.width = canvas.height = 0;
    return { blob, preview: await createOutputPreview(blob, width, height) };
  } finally {
    canvas.width = 0;
    canvas.height = 0;
  }
}

/** Encodes a drawn canvas and checks that the browser really wrote the requested format. */
export async function canvasToBlob(
  canvas: HTMLCanvasElement,
  format: ImageFormat,
  quality: number,
): Promise<Blob> {
  const blob = await new Promise<Blob | null>((resolve) => {
    canvas.toBlob(resolve, format, format === 'image/png' ? undefined : quality / 100);
  });
  if (!blob?.size) throw new ImageProcessingError('your_browser_could_not_save_this_image');
  if (blob.type !== format) {
    throw new ImageProcessingError('your_browser_cannot_encode_format_images_try', {
      format: formatLabel(format),
    });
  }
  return format === 'image/jpeg' ? stripJpegMetadata(blob) : blob;
}

/** A small copy of a very large encoded image, or null when the image itself can be shown. */
export async function createOutputPreview(
  output: Blob,
  width: number,
  height: number,
): Promise<Blob | null> {
  if (width * height <= LARGE_IMAGE_PIXELS) return null;
  const scale = PREVIEW_EDGE / Math.max(width, height);
  const bitmap = await createImageBitmap(output, {
    imageOrientation: 'from-image',
    resizeWidth: Math.max(1, Math.round(width * scale)),
    resizeHeight: Math.max(1, Math.round(height * scale)),
  });
  try {
    return await createPreview(bitmap, width, height);
  } finally {
    bitmap.close();
  }
}

export async function createPreview(
  source: CanvasImageSource,
  width: number,
  height: number,
  force = false,
): Promise<Blob | null> {
  if (!force && width * height <= LARGE_IMAGE_PIXELS) return null;
  const canvas = document.createElement('canvas');
  const scale = Math.min(1, PREVIEW_EDGE / Math.max(width, height));
  canvas.width = Math.max(1, Math.round(width * scale));
  canvas.height = Math.max(1, Math.round(height * scale));
  try {
    const context = canvas.getContext('2d');
    if (!context) throw new ImageProcessingError('your_device_does_not_have_enough_memory');
    context.drawImage(source, 0, 0, canvas.width, canvas.height);
    const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/png'));
    if (!blob) throw new ImageProcessingError('your_browser_could_not_create_a_preview');
    return blob;
  } finally {
    canvas.width = canvas.height = 0;
  }
}

async function stripJpegMetadata(blob: Blob): Promise<Blob> {
  // WebKit can add a fresh EXIF block during canvas export. Strip APP1 explicitly.
  const bytes = new Uint8Array(await blob.arrayBuffer());
  const view = new DataView(bytes.buffer);
  const parts: Blob[] = [];
  let offset = 2;
  let retainedStart = 0;
  while (offset + 4 <= bytes.length && bytes[offset] === 0xff) {
    const marker = bytes[offset + 1];
    if (marker === 0xda || marker === 0xd9) break;
    const length = view.getUint16(offset + 2);
    if (length < 2 || offset + length + 2 > bytes.length) invalidImage();
    const end = offset + length + 2;
    if (marker === 0xe1) {
      parts.push(blob.slice(retainedStart, offset));
      retainedStart = end;
    }
    offset = end;
  }
  if (!parts.length) return blob;
  parts.push(blob.slice(retainedStart));
  return new Blob(parts, { type: 'image/jpeg' });
}

/** Same file name with the format's extension, and a suffix when the picture itself changed. */
export function outputFilename(name: string, format: ImageFormat, suffix = ''): string {
  const base = name.replace(/\.[^.]*$/, '') || 'image';
  const extension = format === 'image/jpeg' ? 'jpg' : format === 'image/png' ? 'png' : 'webp';
  return `${base}${suffix && `-${suffix}`}.${extension}`;
}

export function formatLabel(format: ImageFormat): string {
  return format === 'image/jpeg' ? 'JPG' : format === 'image/png' ? 'PNG' : 'WebP';
}

export function formatBytes(bytes: number, locale: Locale = 'en'): string {
  const divisor = bytes < 1024 ? 1 : bytes < 1024 * 1024 ? 1024 : 1024 * 1024;
  const units = locale === 'fr' ? ['o', 'Kio', 'Mio'] : ['B', 'KiB', 'MiB'];
  const unit = units[divisor === 1 ? 0 : divisor === 1024 ? 1 : 2];
  const value = bytes / divisor;
  return (
    new Intl.NumberFormat(locale, {
      maximumFractionDigits: divisor === 1 ? 0 : value < 10 ? 2 : 1,
    }).format(value) +
    ' ' +
    unit
  );
}
