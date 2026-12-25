import type { Locale } from '../../config/locales';
import {
  DEFAULT_QUALITY,
  ImageProcessingError,
  encodeImage,
  type ImageFormat,
  type LoadedImage,
} from './image';
import {
  compressToTarget,
  parseTargetBytes,
  type CompressedImage,
  type SizeUnit,
} from './target-size';

export interface CompressSettings {
  mode: 'quality' | 'size';
  quality: number;
  /** The size limit as typed, so a half-typed number is never rewritten. */
  target: string;
  unit: SizeUnit;
  allowResize: boolean;
  allowJpg: boolean;
}

export const defaultCompressSettings: CompressSettings = {
  mode: 'quality',
  quality: DEFAULT_QUALITY,
  target: '100',
  unit: 'KB',
  allowResize: false,
  allowJpg: false,
};

/** The limit in bytes in file-size mode, or null in quality mode and while it is not valid. */
export function targetLimit(settings: CompressSettings): number | null {
  return settings.mode === 'size' ? parseTargetBytes(settings.target, settings.unit) : null;
}

/** Compresses by quality or to a size limit; null when `cancelled` stopped a search. */
export async function compressImage(
  image: LoadedImage,
  settings: CompressSettings,
  locale: Locale,
  cancelled?: () => boolean,
): Promise<CompressedImage | null> {
  if (settings.mode === 'size') {
    const bytes = targetLimit(settings);
    if (!bytes) throw new ImageProcessingError('target_size_invalid');
    return compressToTarget(image, { ...settings, bytes }, locale, cancelled);
  }
  const { format, width, height } = image;
  const encoded = await encodeImage(image, format, settings.quality);
  const quality = format === 'image/png' ? null : settings.quality;
  return { ...encoded, format, width, height, quality };
}

export function compressedFilename(
  name: string,
  format: ImageFormat,
  suffix = 'compressed',
): string {
  const base = name.replace(/\.[^.]*$/, '') || 'image';
  const extension = format === 'image/jpeg' ? 'jpg' : format === 'image/png' ? 'png' : 'webp';
  return `${base}-${suffix}.${extension}`;
}
