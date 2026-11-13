import {
  encodeImage,
  ImageProcessingError,
  MAX_EDGE,
  MAX_PIXELS,
  type ImageFormat,
  type LoadedImage,
} from './image';

export function parseDimension(value: string): number | null {
  if (!/^\d+$/.test(value.trim())) return null;
  const parsed = Number(value);
  return Number.isSafeInteger(parsed) && parsed > 0 ? parsed : null;
}

export function resizeValidation(width: string, height: string): string | null {
  const w = parseDimension(width),
    h = parseDimension(height);
  if (w === null || h === null) return 'Enter a positive whole number for both width and height.';
  if (w > MAX_EDGE || h > MAX_EDGE) return 'Each side must be 16,383 pixels or less.';
  if (w * h > MAX_PIXELS)
    return 'The resized image must be 64 megapixels or less. Reduce the width or height.';
  return null;
}

export function linkedDimension(
  value: string,
  source: 'width' | 'height',
  original: { width: number; height: number },
): string | null {
  const size = parseDimension(value);
  if (size === null) return null;
  const ratio =
    source === 'width' ? original.height / original.width : original.width / original.height;
  return String(Math.max(1, Math.round(size * ratio)));
}

export function resizeImage(image: LoadedImage, width: number, height: number, quality: number) {
  const error = resizeValidation(String(width), String(height));
  if (error) throw new ImageProcessingError(error);
  if (width === image.width && height === image.height)
    throw new ImageProcessingError(
      'Choose a different size. Your image already has these dimensions.',
    );
  return encodeImage(image, image.format, quality, undefined, { width, height });
}

export function resizedFilename(
  name: string,
  format: ImageFormat,
  width: number,
  height: number,
): string {
  const base = name.replace(/\.[^.]*$/, '') || 'image';
  const extension = format === 'image/jpeg' ? 'jpg' : format === 'image/png' ? 'png' : 'webp';
  return `${base}-${width}x${height}.${extension}`;
}
