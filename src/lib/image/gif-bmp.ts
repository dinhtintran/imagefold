import {
  ImageProcessingError,
  MAX_FILE_BYTES,
  checkDimensions,
  createPreview,
  encodeImage,
  type ImageFormat,
} from './image';

export type GifBmpSource = 'GIF' | 'BMP';

export interface GifBmpImage {
  source: GifBmpSource;
  bitmap: ImageBitmap;
  width: number;
  height: number;
  /** Number of frames; above 1 only the first frame is converted. */
  frames: number;
  /** A still preview, so an animated GIF does not keep moving beside a still result. */
  preview: Blob;
}

function invalid(): never {
  throw new ImageProcessingError('this_image_is_damaged_or_incomplete_try');
}

/** Skips GIF data sub-blocks: each starts with its length, and a zero length ends them. */
function skipSubBlocks(bytes: Uint8Array, offset: number): number {
  while (offset < bytes.length) {
    const length = bytes[offset]!;
    offset += 1 + length;
    if (length === 0) return offset;
  }
  return invalid();
}

/** Counts image descriptors (0x2C) by walking the GIF block structure. */
export function countGifFrames(bytes: Uint8Array): number {
  if (bytes.length < 13) invalid();
  let offset = 13;
  const flags = bytes[10]!;
  if (flags & 0x80) offset += 3 * 2 ** ((flags & 7) + 1);
  let frames = 0;
  while (offset < bytes.length) {
    const block = bytes[offset]!;
    if (block === 0x3b) break;
    if (block === 0x21) {
      offset = skipSubBlocks(bytes, offset + 2);
    } else if (block === 0x2c) {
      frames++;
      if (offset + 10 > bytes.length) invalid();
      const local = bytes[offset + 9]!;
      offset += 10;
      if (local & 0x80) offset += 3 * 2 ** ((local & 7) + 1);
      // One byte for the LZW minimum code size, then the image data sub-blocks.
      offset = skipSubBlocks(bytes, offset + 1);
    } else break;
  }
  // A file cut off after its first frame still has that frame; one without any frame does not.
  if (!frames) invalid();
  return frames;
}

function readHeader(bytes: Uint8Array) {
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const signature = String.fromCharCode(...bytes.subarray(0, 6));
  if (signature === 'GIF87a' || signature === 'GIF89a') {
    if (bytes.length < 13) invalid();
    return {
      source: 'GIF' as const,
      width: view.getUint16(6, true),
      height: view.getUint16(8, true),
      frames: countGifFrames(bytes),
    };
  }
  if (bytes[0] === 0x42 && bytes[1] === 0x4d) {
    if (bytes.length < 26) invalid();
    const headerSize = view.getUint32(14, true);
    // The old OS/2 header stores 16-bit sizes; every later header stores signed 32-bit ones.
    const [width, height] =
      headerSize === 12
        ? [view.getUint16(18, true), view.getUint16(20, true)]
        : [view.getInt32(18, true), Math.abs(view.getInt32(22, true))];
    if (width <= 0) invalid();
    return { source: 'BMP' as const, width, height, frames: 1 };
  }
  throw new ImageProcessingError('gif_bmp_unsupported_file');
}

export async function loadGifBmpImage(file: File): Promise<GifBmpImage> {
  if (!file.size) throw new ImageProcessingError('gif_bmp_unsupported_file');
  if (file.size > MAX_FILE_BYTES)
    throw new ImageProcessingError('this_file_exceeds_25_mb_choose_a');
  const header = readHeader(new Uint8Array(await file.arrayBuffer()));
  checkDimensions(header.width, header.height);
  if (typeof createImageBitmap !== 'function')
    throw new ImageProcessingError('your_browser_cannot_process_this_image_try');
  let bitmap: ImageBitmap;
  try {
    // Browsers return the first frame of an animated GIF.
    bitmap = await createImageBitmap(file);
  } catch {
    throw new ImageProcessingError(
      header.source === 'BMP' ? 'bmp_decode_failed' : 'this_image_could_not_be_opened_it',
    );
  }
  try {
    checkDimensions(bitmap.width, bitmap.height);
    const preview = await createPreview(bitmap, bitmap.width, bitmap.height, true);
    if (!preview) throw new ImageProcessingError('your_browser_could_not_create_a_preview');
    return { ...header, bitmap, width: bitmap.width, height: bitmap.height, preview };
  } catch (error) {
    bitmap.close();
    throw error;
  }
}

export function convertGifBmp(
  image: GifBmpImage,
  format: Exclude<ImageFormat, 'image/webp'>,
  quality: number,
  background: string,
) {
  return encodeImage(image, format, quality, background);
}
