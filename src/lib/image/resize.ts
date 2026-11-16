import {
  encodeImage,
  ImageProcessingError,
  MAX_EDGE,
  MAX_PIXELS,
  type ImageFormat,
  type LoadedImage,
} from './image';
type ResizeValidationCode =
  | 'enter_a_positive_whole_number_for_both'
  | 'each_side_must_be_16_383_pixels'
  | 'the_resized_image_must_be_64_megapixels';

export function parseDimension(value: string): number | null {
  if (!/^\d+$/.test(value.trim())) return null;
  const parsed = Number(value);
  return Number.isSafeInteger(parsed) && parsed > 0 ? parsed : null;
}

export function resizeValidation(width: string, height: string): ResizeValidationCode | null {
  const w = parseDimension(width),
    h = parseDimension(height);
  if (w === null || h === null) return 'enter_a_positive_whole_number_for_both';
  if (w > MAX_EDGE || h > MAX_EDGE) return 'each_side_must_be_16_383_pixels';
  if (w * h > MAX_PIXELS) return 'the_resized_image_must_be_64_megapixels';
  return null;
}

export function parsePercentage(value: string): number | null {
  if (!/^(?:\d+(?:[.,]\d{1,2})?|[.,]\d{1,2})$/.test(value.trim())) return null;
  const parsed = Number(value.trim().replace(',', '.'));
  return Number.isFinite(parsed) && parsed > 0 ? parsed : null;
}

export function percentageDimensions(
  value: string,
  source: { width: number; height: number },
): { width: number; height: number } | null {
  const percentage = parsePercentage(value);
  if (percentage === null) return null;
  const width = Math.max(1, Math.round((source.width * percentage) / 100));
  const height = Math.max(1, Math.round((source.height * percentage) / 100));
  return Number.isFinite(width) && Number.isFinite(height) ? { width, height } : null;
}

export function percentageValidation(
  value: string,
  source: { width: number; height: number },
): 'resize_percentage_invalid' | 'resize_percentage_exceeds_limits' | null {
  if (parsePercentage(value) === null) return 'resize_percentage_invalid';
  const size = percentageDimensions(value, source);
  if (
    !size ||
    size.width > MAX_EDGE ||
    size.height > MAX_EDGE ||
    size.width * size.height > MAX_PIXELS
  )
    return 'resize_percentage_exceeds_limits';
  return null;
}

export function resizeByPercentage(image: LoadedImage, value: string, quality: number) {
  const error = percentageValidation(value, image);
  if (error) throw new ImageProcessingError(error);
  // 100% is an intentional export at the same pixel size, including the current orientation.
  return encodeImage(image, image.format, quality, undefined, percentageDimensions(value, image)!);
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
    throw new ImageProcessingError('choose_a_different_size_your_image_already');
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
