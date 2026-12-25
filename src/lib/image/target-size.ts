import type { Locale } from '../../config/locales';
import {
  ImageProcessingError,
  canvasToBlob,
  createOutputPreview,
  type ImageFormat,
  type LoadedImage,
} from './image';

export type SizeUnit = 'KB' | 'MB';

// One KB is 1,000 bytes here, the stricter reading: a file under the limit also passes upload
// forms that count 1,024 bytes.
const UNIT_BYTES: Record<SizeUnit, number> = { KB: 1_000, MB: 1_000_000 };
const MIN_TARGET_BYTES = 1_000;
const MAX_TARGET_BYTES = 25_000_000;

const MIN_QUALITY = 10;
// Above this, files grow quickly without a visible gain.
const MAX_QUALITY = 95;
// When smaller dimensions are allowed they are used before quality drops below this.
export const RESIZE_QUALITY = 50;
const MAX_RESIZE_STEPS = 12;
const MIN_EDGE = 16;
// A file this close to the limit ends the search early.
const CLOSE_ENOUGH = 0.97;

export interface TargetSize {
  bytes: number;
  allowResize: boolean;
  allowJpg: boolean;
}

export interface CompressedImage {
  blob: Blob;
  preview: Blob | null;
  format: ImageFormat;
  width: number;
  height: number;
  /** Null for PNG, which has no quality setting. */
  quality: number | null;
}

/** Reads a typed limit; a comma works as the decimal separator. Null when it is not usable. */
export function parseTargetBytes(value: string, unit: SizeUnit): number | null {
  const text = value.trim().replace(',', '.');
  if (!/^\d+(\.\d{1,2})?$/.test(text)) return null;
  const bytes = Math.round(Number(text) * UNIT_BYTES[unit]);
  return bytes >= MIN_TARGET_BYTES && bytes <= MAX_TARGET_BYTES ? bytes : null;
}

export function sizeUnitLabel(unit: SizeUnit, locale: Locale): string {
  return locale === 'fr' ? (unit === 'KB' ? 'ko' : 'Mo') : unit;
}

/** Sizes next to a KB limit use the same 1,000-byte units, unlike `formatBytes`. */
export function formatDecimalBytes(bytes: number, locale: Locale = 'en'): string {
  const unit: SizeUnit = bytes < UNIT_BYTES.MB ? 'KB' : 'MB';
  const value = new Intl.NumberFormat(locale, {
    maximumFractionDigits: unit === 'KB' ? 1 : 2,
  }).format(bytes / UNIT_BYTES[unit]);
  return `${value} ${sizeUnitLabel(unit, locale)}`;
}

/**
 * Finds the best file within `target.bytes`. JPG and WebP use the highest quality that fits; a
 * PNG is only re-encoded, because it has no quality to lower. Smaller dimensions and JPG output
 * are used only when allowed. Throws when the limit cannot be met, and returns null once
 * `cancelled` reports true.
 */
export async function compressToTarget(
  image: LoadedImage,
  target: TargetSize,
  locale: Locale,
  cancelled: () => boolean = () => false,
): Promise<CompressedImage | null> {
  const canvas = document.createElement('canvas');
  let smallest = Infinity;

  function draw(format: ImageFormat, width: number, height: number) {
    canvas.width = width;
    canvas.height = height;
    const context = canvas.getContext('2d');
    if (!context) throw new ImageProcessingError('there_is_not_enough_memory_to_process');
    if (format === 'image/jpeg') {
      context.fillStyle = '#ffffff';
      context.fillRect(0, 0, width, height);
    }
    context.imageSmoothingEnabled = true;
    context.imageSmoothingQuality = 'high';
    context.drawImage(image.bitmap, 0, 0, width, height);
  }

  /** The best file at the drawn size, and the size of the smallest one tried there. */
  async function search(format: ImageFormat, floor: number) {
    const lowest = await canvasToBlob(canvas, format, floor);
    smallest = Math.min(smallest, lowest.size);
    if (lowest.size > target.bytes) return { size: lowest.size, best: null };
    let best = { blob: lowest, quality: format === 'image/png' ? null : floor };
    let low = floor + 1;
    let high = format === 'image/png' ? floor : MAX_QUALITY;
    while (low <= high && best.blob.size < target.bytes * CLOSE_ENOUGH && !cancelled()) {
      const quality = Math.floor((low + high) / 2);
      const blob = await canvasToBlob(canvas, format, quality);
      if (blob.size <= target.bytes) {
        best = { blob, quality };
        low = quality + 1;
      } else high = quality - 1;
    }
    return { size: lowest.size, best };
  }

  /** Full size first, then smaller dimensions if that is allowed. */
  async function fit(format: ImageFormat, floor: number, allowResize: boolean) {
    let scale = 1;
    for (let step = 0; step <= (allowResize ? MAX_RESIZE_STEPS : 0); step++) {
      const width = Math.max(1, Math.round(image.width * scale));
      const height = Math.max(1, Math.round(image.height * scale));
      if (step && Math.max(width, height) < MIN_EDGE) return null;
      draw(format, width, height);
      const { size, best } = await search(format, floor);
      if (cancelled()) return null;
      if (best) {
        // Free the full-size pixels before a preview is decoded.
        canvas.width = canvas.height = 0;
        const preview = await createOutputPreview(best.blob, width, height);
        return { ...best, preview, format, width, height };
      }
      // File size follows the pixel count roughly, so each step aims just under the limit.
      scale *= Math.min(0.9, Math.sqrt(target.bytes / size) * 0.98);
    }
    return null;
  }

  try {
    const isPng = image.format === 'image/png';
    let result: CompressedImage | null = null;
    if (isPng) result = await fit('image/png', 100, target.allowResize && !target.allowJpg);
    if (!result && !cancelled() && (!isPng || target.allowJpg))
      result = await fit(
        isPng ? 'image/jpeg' : image.format,
        target.allowResize ? RESIZE_QUALITY : MIN_QUALITY,
        target.allowResize,
      );
    if (cancelled()) return null;
    if (result) return result;
    throw new ImageProcessingError(
      target.allowResize
        ? 'target_size_unreachable'
        : isPng && !target.allowJpg
          ? 'target_size_png_choice'
          : 'target_size_quality_limit',
      {
        limit: formatDecimalBytes(target.bytes, locale),
        smallest: formatDecimalBytes(smallest, locale),
      },
    );
  } finally {
    canvas.width = canvas.height = 0;
  }
}
