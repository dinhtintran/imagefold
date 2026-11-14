export const MAX_FILE_BYTES = 25 * 1024 * 1024;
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

export class ImageProcessingError extends Error {}

function invalidImage(): never {
  throw new ImageProcessingError('This image is damaged or incomplete. Try another file.');
}

function checkDimensions(width: number, height: number): void {
  if (!width || !height) invalidImage();
  if (width * height > MAX_PIXELS || width > MAX_EDGE || height > MAX_EDGE) {
    throw new ImageProcessingError(
      'This image exceeds the supported size. Use an image up to 64 megapixels, with each side no longer than 16,383 pixels.',
    );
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
    throw new ImageProcessingError(
      '16-bit PNG is not supported. Choose an 8-bit PNG, JPG, or WebP image.',
    );
  }
  let offset = 8;
  while (offset + 12 <= bytes.length) {
    const length = view.getUint32(offset);
    if (offset + length + 12 > bytes.length) invalidImage();
    const name = chunkName(bytes, offset + 4);
    if (name === 'acTL') {
      throw new ImageProcessingError(
        'Animated PNG is not supported. Choose a still JPG, PNG, or WebP image.',
      );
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
      throw new ImageProcessingError(
        'Animated WebP is not supported. Choose a still JPG, PNG, or WebP image.',
      );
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
  if (!file.size)
    throw new ImageProcessingError('This file is empty. Choose a JPG, PNG, or WebP image.');
  if (file.size > MAX_FILE_BYTES)
    throw new ImageProcessingError('This file exceeds 25 MB. Choose a smaller image.');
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
    throw new ImageProcessingError(
      'This file is not a supported image. Choose a still JPG, PNG, or WebP file.',
    );
  }
  checkDimensions(header.width, header.height);
  return header;
}

export async function loadImage(file: File, withPreview = true): Promise<LoadedImage> {
  const header = await inspectImage(file);
  if (typeof createImageBitmap !== 'function') {
    throw new ImageProcessingError(
      'Your browser cannot process this image. Try a recent version of Safari, Chrome, or Firefox.',
    );
  }
  let bitmap: ImageBitmap;
  try {
    bitmap = await createImageBitmap(file, { imageOrientation: 'from-image' });
  } catch {
    throw new ImageProcessingError(
      'This image could not be opened. It may be damaged or use an unsupported encoding. Try another image.',
    );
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
  image: LoadedImage,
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
    throw new ImageProcessingError('Choose a quality between 1 and 100.');
  }
  const { width, height } = size;
  checkDimensions(width, height);
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  try {
    const context = canvas.getContext('2d');
    if (!context)
      throw new ImageProcessingError(
        'There is not enough memory to process this image. Try a smaller image or close other tabs.',
      );
    if (format === 'image/jpeg') {
      if (!/^#[0-9a-f]{6}$/i.test(background))
        throw new ImageProcessingError('Choose a valid background color.');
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
    const blob = await new Promise<Blob | null>((resolve) => {
      canvas.toBlob(resolve, format, format === 'image/png' ? undefined : quality / 100);
    });
    if (!blob?.size)
      throw new ImageProcessingError(
        'Your browser could not save this image. Try a smaller image.',
      );
    if (blob.type !== format) {
      throw new ImageProcessingError(
        `Your browser cannot encode ${formatLabel(format)} images. Try the same image in another browser. No format has been changed.`,
      );
    }
    const output = format === 'image/jpeg' ? await stripJpegMetadata(blob) : blob;
    // Release the full-size canvas before decoding the actual output for its preview.
    canvas.width = canvas.height = 0;
    let preview: Blob | null = null;
    if (width * height > LARGE_IMAGE_PIXELS) {
      const scale = PREVIEW_EDGE / Math.max(width, height);
      const bitmap = await createImageBitmap(output, {
        imageOrientation: 'from-image',
        resizeWidth: Math.max(1, Math.round(width * scale)),
        resizeHeight: Math.max(1, Math.round(height * scale)),
      });
      try {
        preview = await createPreview(bitmap, width, height);
      } finally {
        bitmap.close();
      }
    }
    return { blob: output, preview };
  } finally {
    canvas.width = 0;
    canvas.height = 0;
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
    if (!context)
      throw new ImageProcessingError(
        'Your device does not have enough memory to preview this image. Try closing other tabs or using a desktop browser.',
      );
    context.drawImage(source, 0, 0, canvas.width, canvas.height);
    const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/png'));
    if (!blob)
      throw new ImageProcessingError(
        'Your browser could not create a preview. Try another browser or a smaller image.',
      );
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

export function formatLabel(format: ImageFormat): string {
  return format === 'image/jpeg' ? 'JPG' : format === 'image/png' ? 'PNG' : 'WebP';
}

export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  const unit = bytes < 1024 * 1024 ? 'KB' : 'MB';
  const value = bytes / (unit === 'KB' ? 1024 : 1024 * 1024);
  return `${new Intl.NumberFormat('en', { maximumFractionDigits: value < 10 ? 2 : 1 }).format(value)} ${unit}`;
}
