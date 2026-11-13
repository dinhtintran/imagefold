import { encodeImage, ImageProcessingError, type ImageFormat, type LoadedImage } from './image';

export interface CropRect {
  x: number;
  y: number;
  width: number;
  height: number;
}
export type CropRatio = 'free' | '1:1' | '4:3' | '16:9';
export type CropHandle = 'move' | 'n' | 'ne' | 'e' | 'se' | 's' | 'sw' | 'w' | 'nw';
export interface ImageSize {
  width: number;
  height: number;
}
export type CropDraft = Record<keyof CropRect, string>;
const clamp = (n: number, min: number, max: number) => Math.max(min, Math.min(max, n));
export function ratioValue(ratio: CropRatio): number | null {
  return ratio === 'free' ? null : ratio === '1:1' ? 1 : ratio === '4:3' ? 4 / 3 : 16 / 9;
}
export function cropDraft(crop: CropRect): CropDraft {
  return {
    x: String(crop.x),
    y: String(crop.y),
    width: String(crop.width),
    height: String(crop.height),
  };
}
export function readCrop(draft: CropDraft, image: ImageSize): CropRect {
  if (Object.values(draft).some((v) => !/^\d+$/.test(v.trim()) || !Number.isSafeInteger(Number(v))))
    throw new ImageProcessingError(
      'Use whole pixels. X and Y can be 0; width and height must be positive.',
    );
  const rect = {
    x: Number(draft.x),
    y: Number(draft.y),
    width: Number(draft.width),
    height: Number(draft.height),
  };
  if (rect.width < 1 || rect.height < 1)
    throw new ImageProcessingError('Width and height must be at least 1 pixel.');
  if (
    rect.x < 0 ||
    rect.y < 0 ||
    rect.x + rect.width > image.width ||
    rect.y + rect.height > image.height
  )
    throw new ImageProcessingError(
      'Keep the crop inside your image. Reduce its size or move X and Y.',
    );
  return rect;
}
export function centeredCrop(image: ImageSize, ratio: CropRatio): CropRect {
  const r = ratioValue(ratio);
  let width = Math.max(1, Math.floor(image.width * 0.8)),
    height = Math.max(1, Math.floor(image.height * 0.8));
  if (r) {
    width = Math.max(1, Math.round(Math.min(width, height * r)));
    height = Math.max(1, Math.round(width / r));
  }
  width = Math.min(width, image.width);
  height = Math.min(height, image.height);
  return {
    x: Math.floor((image.width - width) / 2),
    y: Math.floor((image.height - height) / 2),
    width,
    height,
  };
}
function boundedRect(
  x: number,
  y: number,
  width: number,
  height: number,
  image: ImageSize,
): CropRect {
  const w = clamp(Math.round(width), 1, image.width),
    h = clamp(Math.round(height), 1, image.height);
  return {
    x: clamp(Math.round(x), 0, image.width - w),
    y: clamp(Math.round(y), 0, image.height - h),
    width: w,
    height: h,
  };
}
export function adjustCrop(
  start: CropRect,
  handle: CropHandle,
  dx: number,
  dy: number,
  image: ImageSize,
  ratio: CropRatio,
): CropRect {
  if (handle === 'move')
    return boundedRect(start.x + dx, start.y + dy, start.width, start.height, image);
  const west = handle.includes('w'),
    east = handle.includes('e'),
    north = handle.includes('n'),
    south = handle.includes('s');
  const right = start.x + start.width,
    bottom = start.y + start.height;
  const r = ratioValue(ratio);
  if (!r) {
    const x = west ? clamp(Math.round(start.x + dx), 0, right - 1) : start.x;
    const y = north ? clamp(Math.round(start.y + dy), 0, bottom - 1) : start.y;
    const endX = east ? clamp(Math.round(right + dx), x + 1, image.width) : right;
    const endY = south ? clamp(Math.round(bottom + dy), y + 1, image.height) : bottom;
    return { x, y, width: endX - x, height: endY - y };
  }
  if ((west || east) && (north || south)) {
    const ax = west ? right : start.x,
      ay = north ? bottom : start.y;
    const maxW = Math.min(west ? ax : image.width - ax, (north ? ay : image.height - ay) * r);
    const desired =
      Math.abs(dx) >= Math.abs(dy * r)
        ? start.width + (west ? -dx : dx)
        : (start.height + (north ? -dy : dy)) * r;
    const width = clamp(desired, Math.max(1, r), maxW),
      height = width / r;
    return boundedRect(west ? ax - width : ax, north ? ay - height : ay, width, height, image);
  }
  if (west || east) {
    const cy = start.y + start.height / 2;
    const maxW = Math.min(
      west ? right : image.width - start.x,
      2 * Math.min(cy, image.height - cy) * r,
    );
    const width = clamp(start.width + (west ? -dx : dx), Math.max(1, r), maxW),
      height = width / r;
    return boundedRect(west ? right - width : start.x, cy - height / 2, width, height, image);
  }
  const cx = start.x + start.width / 2;
  const maxH = Math.min(
    north ? bottom : image.height - start.y,
    (2 * Math.min(cx, image.width - cx)) / r,
  );
  const height = clamp(start.height + (north ? -dy : dy), Math.max(1, 1 / r), maxH),
    width = height * r;
  return boundedRect(cx - width / 2, north ? bottom - height : start.y, width, height, image);
}
export function cropImage(image: LoadedImage, crop: CropRect, quality: number) {
  const rect = readCrop(cropDraft(crop), image);
  return encodeImage(image, image.format, quality, undefined, rect, rect);
}
export function croppedFilename(name: string, format: ImageFormat): string {
  const base = name.replace(/\.[^.]*$/, '') || 'image';
  const extension = format === 'image/jpeg' ? 'jpg' : format === 'image/png' ? 'png' : 'webp';
  return `${base}-cropped.${extension}`;
}
