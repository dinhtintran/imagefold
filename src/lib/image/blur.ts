import type { CropRect } from './crop';
import { ImageProcessingError, encodeImage, type LoadedImage } from './image';

export type HideEffect = 'blur' | 'pixelate' | 'cover';

export interface HideSettings {
  effect: HideEffect;
  /** 1–100, for blur and pixelate. */
  strength: number;
  /** Solid color of the cover effect. */
  color: string;
}

export const MAX_HIDE_AREAS = 20;
export const defaultHideSettings: HideSettings = { effect: 'blur', strength: 50, color: '#000000' };

/** The next area to add: a box in the middle, moved a little for each one already there. */
export function newHideArea(image: { width: number; height: number }, count: number): CropRect {
  const width = Math.max(1, Math.round(image.width * 0.3));
  const height = Math.max(1, Math.round(image.height * 0.2));
  // 0.5, then 0.8, 0.2, 0.65, 0.35 of the free height, so new boxes do not cover each other.
  const position = [0.5, 0.8, 0.2, 0.65, 0.35][count % 5]!;
  return {
    x: Math.round((image.width - width) / 2),
    y: Math.round((image.height - height) * position),
    width,
    height,
  };
}

/** Scales an area down in halves, so every source pixel counts in the averages. */
function shrink(source: HTMLCanvasElement, area: CropRect, width: number, height: number) {
  let current = source;
  let from = area;
  for (;;) {
    const next = document.createElement('canvas');
    next.width = Math.max(width, Math.ceil(from.width / 2));
    next.height = Math.max(height, Math.ceil(from.height / 2));
    const last = next.width === width && next.height === height;
    const context = next.getContext('2d', { willReadFrequently: last });
    if (!context) throw new ImageProcessingError('there_is_not_enough_memory_to_process');
    context.imageSmoothingQuality = 'high';
    const { x, y } = from;
    context.drawImage(current, x, y, from.width, from.height, 0, 0, next.width, next.height);
    if (current !== source) current.width = current.height = 0;
    if (last) return { canvas: next, context };
    current = next;
    from = { x: 0, y: 0, width: next.width, height: next.height };
  }
}

/**
 * Three box blurs in each direction come close to a Gaussian blur. The canvas `filter` would be
 * shorter, but Safari does not support it. Colors are weighted by alpha so transparent pixels
 * do not darken their neighbors.
 */
function boxBlur({ data, width, height }: ImageData, radius: number) {
  let from = new Float32Array(data.length);
  let to = new Float32Array(data.length);
  for (let index = 0; index < data.length; index += 4) {
    const alpha = data[index + 3]!;
    for (let channel = 0; channel < 3; channel++)
      from[index + channel] = data[index + channel]! * alpha;
    from[index + 3] = alpha;
  }
  function pass(lines: number, length: number, lineStep: number, step: number) {
    const at = (start: number, position: number) =>
      from[start + Math.max(0, Math.min(length - 1, position)) * step]!;
    for (let line = 0; line < lines; line++)
      for (let channel = 0; channel < 4; channel++) {
        const start = line * lineStep + channel;
        let sum = 0;
        for (let position = -radius; position <= radius; position++) sum += at(start, position);
        for (let position = 0; position < length; position++) {
          to[start + position * step] = sum / (radius * 2 + 1);
          sum += at(start, position + radius + 1) - at(start, position - radius);
        }
      }
    [from, to] = [to, from];
  }
  for (let round = 0; round < 3; round++) {
    pass(height, width, width * 4, 4);
    pass(width, height, 4, width * 4);
  }
  for (let index = 0; index < data.length; index += 4) {
    const alpha = from[index + 3]!;
    for (let channel = 0; channel < 3; channel++)
      data[index + channel] = alpha ? from[index + channel]! / alpha : 0;
    data[index + 3] = alpha;
  }
}

/**
 * Hides the areas in the pixels already drawn on `context`. Blur and block sizes follow the size
 * of each area, so a small preview looks like the full-size file.
 */
export function hideAreas(
  context: CanvasRenderingContext2D,
  areas: readonly CropRect[],
  settings: HideSettings,
) {
  const strength = Math.max(1, Math.min(100, settings.strength)) / 100;
  for (const area of areas) {
    if (settings.effect === 'cover') {
      context.fillStyle = settings.color;
      context.fillRect(area.x, area.y, area.width, area.height);
      continue;
    }
    const size = Math.sqrt(area.width * area.height);
    const pixelate = settings.effect === 'pixelate';
    const radius = size * (0.03 + 0.22 * strength);
    // Blur works on a copy small enough for a radius of a few pixels, then scales it back up.
    const block = pixelate ? size * (0.03 + 0.17 * strength) : Math.max(1, radius / 4);
    const width = Math.max(1, Math.min(area.width, Math.round(area.width / block)));
    const height = Math.max(1, Math.min(area.height, Math.round(area.height / block)));
    const small = shrink(context.canvas, area, width, height);
    if (!pixelate) {
      const pixels = small.context.getImageData(0, 0, width, height);
      boxBlur(pixels, Math.max(1, Math.round(radius / block / 2)));
      small.context.putImageData(pixels, 0, 0);
    }
    context.save();
    // Nothing of the original may show through where the image is partly transparent.
    context.clearRect(area.x, area.y, area.width, area.height);
    context.imageSmoothingEnabled = !pixelate;
    context.imageSmoothingQuality = 'high';
    context.drawImage(small.canvas, area.x, area.y, area.width, area.height);
    context.restore();
    small.canvas.width = small.canvas.height = 0;
  }
}

/** Saves the image in its own format at full size, with the areas hidden in the pixels. */
export async function exportHidden(
  image: LoadedImage,
  areas: readonly CropRect[],
  settings: HideSettings,
): Promise<Blob> {
  if (!areas.length) throw new ImageProcessingError('hide_add_area');
  const paint = (context: CanvasRenderingContext2D) => hideAreas(context, areas, settings);
  const { blob } = await encodeImage(
    image,
    image.format,
    92,
    undefined,
    undefined,
    undefined,
    undefined,
    paint,
  );
  return blob;
}
