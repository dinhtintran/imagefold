import {
  createPreview,
  loadImage,
  encodeImage,
  ImageProcessingError,
  type ImageFormat,
  type LoadedImage,
} from './image';

export interface Rotation {
  turns: 0 | 1 | 2 | 3;
  horizontal: boolean;
  vertical: boolean;
}

export const originalRotation: Rotation = { turns: 0, horizontal: false, vertical: false };

export function turnImage(rotation: Rotation, turns: -1 | 1 | 2): Rotation {
  return {
    turns: ((rotation.turns + turns + 4) % 4) as Rotation['turns'],
    // Flips use the displayed axes, so a quarter-turn swaps those axes.
    horizontal: turns === 2 ? rotation.horizontal : rotation.vertical,
    vertical: turns === 2 ? rotation.vertical : rotation.horizontal,
  };
}

export function rotationGeometry(width: number, height: number, rotation: Rotation) {
  if (![0, 1, 2, 3].includes(rotation.turns))
    throw new ImageProcessingError('Choose a valid rotation.');
  const matrices: [number, number, number, number, number, number][] = [
    [1, 0, 0, 1, 0, 0],
    [0, 1, -1, 0, height, 0],
    [-1, 0, 0, -1, width, height],
    [0, -1, 1, 0, 0, width],
  ];
  const matrix = [...matrices[rotation.turns]!] as [number, number, number, number, number, number];
  const outputWidth = rotation.turns % 2 ? height : width;
  const outputHeight = rotation.turns % 2 ? width : height;
  if (rotation.horizontal) {
    matrix[0] *= -1;
    matrix[2] *= -1;
    matrix[4] = outputWidth - matrix[4];
  }
  if (rotation.vertical) {
    matrix[1] *= -1;
    matrix[3] *= -1;
    matrix[5] = outputHeight - matrix[5];
  }
  return { width: outputWidth, height: outputHeight, matrix };
}

export function hasRotation(rotation: Rotation) {
  return !(
    (rotation.turns === 0 && !rotation.horizontal && !rotation.vertical) ||
    (rotation.turns === 2 && rotation.horizontal && rotation.vertical)
  );
}

export function rotateImage(image: LoadedImage, rotation: Rotation, quality: number) {
  if (!hasRotation(rotation)) throw new ImageProcessingError('Rotate or flip your image first.');
  const { width, height, matrix } = rotationGeometry(image.width, image.height, rotation);
  return encodeImage(image, image.format, quality, undefined, { width, height }, undefined, {
    matrix,
    width: image.width,
    height: image.height,
  });
}

export function rotatedFilename(name: string, format: ImageFormat) {
  const base = name.replace(/\.[^.]*$/, '') || 'image';
  const extension = format === 'image/jpeg' ? 'jpg' : format === 'image/png' ? 'png' : 'webp';
  return `${base}-rotated.${extension}`;
}

/** Rebuild the working pixels from the original file, without a lossy intermediate encode. */
export async function loadOrientedImage(file: File, rotation: Rotation): Promise<LoadedImage> {
  if (!hasRotation(rotation)) return loadImage(file);
  const source = await loadImage(file, false);
  const { width, height, matrix } = rotationGeometry(source.width, source.height, rotation);
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  let bitmap: ImageBitmap;
  try {
    const context = canvas.getContext('2d');
    if (!context)
      throw new ImageProcessingError(
        'There is not enough memory to rotate this image. Try a smaller image.',
      );
    context.setTransform(...matrix);
    context.drawImage(source.bitmap, 0, 0);
    bitmap = await createImageBitmap(canvas);
  } finally {
    canvas.width = canvas.height = 0;
    source.bitmap.close();
  }
  try {
    const preview = await createPreview(bitmap, width, height, true);
    return { bitmap, width, height, format: source.format, preview };
  } catch (cause) {
    bitmap.close();
    throw cause;
  }
}
