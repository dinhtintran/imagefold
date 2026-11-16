import {
  ImageProcessingError,
  MAX_EDGE,
  MAX_FILE_BYTES,
  MAX_PIXELS,
  checkDimensions,
  createPreview,
  encodeImage,
} from './image';
import type { HeicDecodeRequest, HeicDecodeResponse } from './heic-decoder.worker';

export type HeicOutputFormat = 'image/jpeg' | 'image/png';

export interface HeicImage {
  bitmap: ImageBitmap;
  width: number;
  height: number;
  /** Always present: most browsers cannot show the HEIC file itself. */
  preview: Blob;
}

const HEIC_BRANDS = new Set([
  'heic',
  'heix',
  'heim',
  'heis',
  'hevc',
  'hevx',
  'hevm',
  'hevs',
  'mif1',
  'msf1',
]);

/** HEIC and HEIF files start with an ISO BMFF `ftyp` box that lists their brands. */
export function isHeic(bytes: Uint8Array): boolean {
  const text = (offset: number) => String.fromCharCode(...bytes.subarray(offset, offset + 4));
  if (bytes.length < 16 || text(4) !== 'ftyp') return false;
  const boxEnd = Math.min(new DataView(bytes.buffer, bytes.byteOffset).getUint32(0), bytes.length);
  const brands = [text(8)];
  for (let offset = 16; offset + 4 <= boxEnd; offset += 4) brands.push(text(offset));
  // AVIF shares this container but uses another codec, which is out of scope.
  if (brands.includes('avif') || brands.includes('avis')) return false;
  return brands.some((brand) => HEIC_BRANDS.has(brand));
}

async function decodeWithLibheif(file: File): Promise<ImageBitmap> {
  let worker: Worker;
  try {
    worker = new Worker(new URL('./heic-decoder.worker.ts', import.meta.url), { type: 'module' });
  } catch {
    throw new ImageProcessingError('heic_decoder_unavailable');
  }
  try {
    const buffer = await file.arrayBuffer();
    const response = await new Promise<HeicDecodeResponse>((resolve, reject) => {
      worker.onmessage = (event: MessageEvent<HeicDecodeResponse>) => resolve(event.data);
      // Fires when the decoder script itself cannot be fetched or started.
      worker.onerror = () => reject(new ImageProcessingError('heic_decoder_unavailable'));
      const request: HeicDecodeRequest = { buffer, maxPixels: MAX_PIXELS, maxEdge: MAX_EDGE };
      worker.postMessage(request, [buffer]);
    });
    if ('error' in response) {
      throw new ImageProcessingError(
        response.error === 'size'
          ? 'this_image_exceeds_the_supported_size_use'
          : 'heic_decode_failed',
      );
    }
    return await createImageBitmap(
      new ImageData(new Uint8ClampedArray(response.data), response.width, response.height),
    );
  } finally {
    worker.terminate();
  }
}

export async function loadHeicImage(file: File): Promise<HeicImage> {
  if (file.size > MAX_FILE_BYTES)
    throw new ImageProcessingError('this_file_exceeds_25_mb_choose_a');
  if (!isHeic(new Uint8Array(await file.slice(0, 512).arrayBuffer())))
    throw new ImageProcessingError('heic_unsupported_file');
  if (typeof createImageBitmap !== 'function')
    throw new ImageProcessingError('your_browser_cannot_process_this_image_try');
  let bitmap: ImageBitmap;
  try {
    // Safari decodes HEIC itself; other browsers reject it and get the libheif decoder.
    bitmap = await createImageBitmap(file, { imageOrientation: 'from-image' });
  } catch {
    bitmap = await decodeWithLibheif(file);
  }
  try {
    checkDimensions(bitmap.width, bitmap.height);
    const preview = await createPreview(bitmap, bitmap.width, bitmap.height, true);
    if (!preview) throw new ImageProcessingError('your_browser_could_not_create_a_preview');
    return { bitmap, width: bitmap.width, height: bitmap.height, preview };
  } catch (error) {
    bitmap.close();
    throw error;
  }
}

export function convertHeic(image: HeicImage, format: HeicOutputFormat, quality: number) {
  return encodeImage(image, format, quality);
}

export function heicFilename(name: string, format: HeicOutputFormat): string {
  const base = name.replace(/\.[^.]*$/, '') || 'image';
  return `${base}.${format === 'image/jpeg' ? 'jpg' : 'png'}`;
}
