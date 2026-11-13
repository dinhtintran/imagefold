import { encodeImage, ImageProcessingError, type ImageFormat, type LoadedImage } from './image';

export async function supportedOutputFormats(): Promise<ImageFormat[]> {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 1;
  try {
    const formats: ImageFormat[] = [];
    for (const format of ['image/jpeg', 'image/png', 'image/webp'] as const) {
      const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, format));
      if (blob?.size && blob.type === format) formats.push(format);
    }
    return formats;
  } finally {
    canvas.width = canvas.height = 0;
  }
}

export function convertImage(
  image: LoadedImage,
  format: ImageFormat,
  quality: number,
  background: string,
) {
  if (image.format === format)
    throw new ImageProcessingError(
      'Choose a different output format. Your image already uses this format.',
    );
  return encodeImage(image, format, quality, background);
}

export function convertedFilename(name: string, format: ImageFormat): string {
  const base = name.replace(/\.[^.]*$/, '') || 'image';
  const extension = format === 'image/jpeg' ? 'jpg' : format === 'image/png' ? 'png' : 'webp';
  return `${base}-converted.${extension}`;
}
