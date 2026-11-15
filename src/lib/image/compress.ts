import { encodeImage, type ImageFormat, type LoadedImage } from './image';

export function compressImage(image: LoadedImage, quality: number) {
  return encodeImage(image, image.format, quality);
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
