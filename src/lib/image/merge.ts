import {
  ImageProcessingError,
  MAX_EDGE,
  MAX_PIXELS,
  canvasToBlob,
  loadImage,
  type ImageFormat,
} from './image';

export type MergeDirection = 'horizontal' | 'vertical';
/** Where an image that is shorter or narrower than the others sits. */
export type MergeAlign = 'start' | 'center' | 'end';

export interface MergeSettings {
  direction: MergeDirection;
  /** Scale every image to the shortest height (side by side) or the narrowest width (stacked). */
  matchSizes: boolean;
  align: MergeAlign;
  /** Space between images, in output pixels at full size. */
  gap: number;
  /** Fill for gaps and empty areas; null keeps them transparent, which only PNG can store. */
  background: string | null;
  /** 1 is full size. */
  scale: number;
}

interface Size {
  width: number;
  height: number;
}

export interface MergeLayout extends Size {
  items: { x: number; y: number; width: number; height: number }[];
  /** True when the result had to be made smaller than asked to stay within the limits. */
  reduced: boolean;
}

export const MAX_GAP = 200;
export const defaultMergeSettings: MergeSettings = {
  direction: 'horizontal',
  matchSizes: true,
  align: 'center',
  gap: 0,
  background: '#ffffff',
  scale: 1,
};

/**
 * Positions every image without stretching it. A result over the pixel limits is scaled down as
 * a whole, so the proportions and the gaps stay as shown.
 */
export function mergeLayout(images: readonly Size[], settings: MergeSettings): MergeLayout {
  const horizontal = settings.direction === 'horizontal';
  // "Along" runs in the merge direction, "across" is the other side.
  const sizes = images.map((image) => ({
    along: horizontal ? image.width : image.height,
    across: horizontal ? image.height : image.width,
  }));
  const shared = Math.min(...sizes.map((size) => size.across));
  const fitted = settings.matchSizes
    ? sizes.map((size) => ({ along: (size.along * shared) / size.across, across: shared }))
    : sizes;

  function place(scale: number) {
    const gap = Math.round(settings.gap * scale);
    const scaled = fitted.map((size) => ({
      along: Math.max(1, Math.round(size.along * scale)),
      across: Math.max(1, Math.round(size.across * scale)),
    }));
    const across = Math.max(...scaled.map((size) => size.across));
    let offset = 0;
    const items = scaled.map((size) => {
      const free = across - size.across;
      const start =
        settings.align === 'start' ? 0 : settings.align === 'end' ? free : Math.floor(free / 2);
      const position = offset;
      offset += size.along + gap;
      return horizontal
        ? { x: position, y: start, width: size.along, height: size.across }
        : { x: start, y: position, width: size.across, height: size.along };
    });
    const along = offset - gap;
    return horizontal
      ? { width: along, height: across, items }
      : { width: across, height: along, items };
  }
  const fits = ({ width, height }: Size) =>
    width <= MAX_EDGE && height <= MAX_EDGE && width * height <= MAX_PIXELS;

  let scale = settings.scale;
  let layout = place(scale);
  const reduced = !fits(layout);
  while (!fits(layout)) {
    // Rounding can leave the result a pixel over, so aim slightly under and check again.
    scale *=
      0.999 *
      Math.min(
        MAX_EDGE / layout.width,
        MAX_EDGE / layout.height,
        Math.sqrt(MAX_PIXELS / (layout.width * layout.height)),
      );
    layout = place(scale);
  }
  return { ...layout, reduced };
}

/**
 * The image that makes the others less than half their size when sizes are matched, or -1.
 * One small image quietly shrinks the whole result, so the tool names it.
 */
export function limitingImage(images: readonly Size[], settings: MergeSettings): number {
  if (!settings.matchSizes || images.length < 2) return -1;
  const across = images.map((image) =>
    settings.direction === 'horizontal' ? image.height : image.width,
  );
  const smallest = Math.min(...across);
  return smallest * 2 < Math.max(...across) ? across.indexOf(smallest) : -1;
}

/**
 * Draws the files one after another, so only one decoded image is in memory next to the result.
 * Returns null once `cancelled` reports true.
 */
export async function mergeImages(
  files: readonly File[],
  layout: MergeLayout,
  background: string | null,
  format: Extract<ImageFormat, 'image/png' | 'image/jpeg'>,
  cancelled: () => boolean = () => false,
): Promise<Blob | null> {
  if (files.length < 2) throw new ImageProcessingError('merge_needs_two_images');
  const canvas = document.createElement('canvas');
  canvas.width = layout.width;
  canvas.height = layout.height;
  try {
    const context = canvas.getContext('2d');
    if (!context) throw new ImageProcessingError('there_is_not_enough_memory_to_process');
    // Some phones hand out a canvas that is too large for them and then draw nothing on it.
    context.fillRect(0, 0, 1, 1);
    if (!context.getImageData(0, 0, 1, 1).data[3])
      throw new ImageProcessingError('there_is_not_enough_memory_to_process');
    context.clearRect(0, 0, 1, 1);
    // JPG has no transparency, so it always gets a solid background.
    const fill = background ?? (format === 'image/jpeg' ? '#ffffff' : null);
    if (fill) {
      context.fillStyle = fill;
      context.fillRect(0, 0, layout.width, layout.height);
    }
    context.imageSmoothingEnabled = true;
    context.imageSmoothingQuality = 'high';
    for (const [index, file] of files.entries()) {
      const { bitmap } = await loadImage(file, false);
      try {
        if (cancelled()) return null;
        const { x, y, width, height } = layout.items[index]!;
        context.drawImage(bitmap, x, y, width, height);
      } finally {
        bitmap.close();
      }
    }
    const blob = await canvasToBlob(canvas, format, 92);
    return cancelled() ? null : blob;
  } finally {
    canvas.width = canvas.height = 0;
  }
}
