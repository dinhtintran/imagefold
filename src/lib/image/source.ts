// Opens any image the general converter accepts. The dedicated HEIC, SVG and GIF/BMP pages use
// the same decoders; this only picks one from the file's first bytes, never from its name.
import { loadGifBmpImage } from './gif-bmp';
import { isHeic, loadHeicImage } from './heic';
import {
  ImageProcessingError,
  encodeImage,
  formatLabel,
  loadImage,
  type ImageFormat,
} from './image';
import { defaultSvgWidth, loadSvgImage, renderSvgBitmap, type SvgImage } from './svg';

export const anyImageAccept =
  'image/jpeg,image/png,image/webp,image/heic,image/heif,image/svg+xml,image/gif,image/bmp,.jpg,.jpeg,.png,.webp,.heic,.heif,.hif,.svg,.gif,.bmp';

export interface SourceImage {
  /** Shown to people: JPG, PNG, WebP, HEIC, SVG, GIF or BMP. */
  label: string;
  /** Set for JPG, PNG and WebP, which can also be written; null for read-only formats. */
  format: ImageFormat | null;
  width: number;
  height: number;
  /** Raster pixels; null for SVG, which is drawn at the chosen size when converting. */
  bitmap: ImageBitmap | null;
  preview: Blob | null;
  svg?: SvgImage;
  /** Frames in an animated GIF; only the first one is converted. */
  frames?: number;
}

function looksLikeSvg(head: string): boolean {
  return /^\s*(<\?xml[^>]*>\s*)?(<!--[\s\S]*?-->\s*)*(<!DOCTYPE[^>]*>\s*)?<svg[\s>]/i.test(head);
}

/** `withPreview` matters only for JPG, PNG and WebP; the other decoders always make one. */
export async function loadSourceImage(file: File, withPreview = true): Promise<SourceImage> {
  const bytes = new Uint8Array(await file.slice(0, 512).arrayBuffer());
  if (isHeic(bytes)) {
    const image = await loadHeicImage(file);
    return { label: 'HEIC', format: null, ...image };
  }
  const text = String.fromCharCode(...bytes);
  if (text.startsWith('GIF8') || text.startsWith('BM')) {
    const image = await loadGifBmpImage(file);
    return { label: image.source, format: null, ...image };
  }
  if (file.type === 'image/svg+xml' || looksLikeSvg(new TextDecoder().decode(bytes))) {
    const svg = await loadSvgImage(file);
    return { label: 'SVG', format: null, ...svg, bitmap: null, svg };
  }
  try {
    const image = await loadImage(file, withPreview);
    return { label: formatLabel(image.format), ...image };
  } catch (error) {
    if (
      error instanceof ImageProcessingError &&
      error.code === 'this_file_is_not_a_supported_image'
    )
      throw new ImageProcessingError('convert_unsupported_file');
    throw error;
  }
}

export function releaseSourceImage(image: SourceImage | null) {
  image?.bitmap?.close();
}

/** Encodes a source in a new format; an SVG is drawn at `scale` times its own size. */
export async function convertSourceImage(
  image: SourceImage,
  format: ImageFormat,
  quality: number,
  background: string,
  scale = 1,
) {
  if (image.format === format)
    throw new ImageProcessingError('choose_a_different_output_format_your_image');
  if (image.svg) {
    const { bitmap, width, height } = await renderSvgBitmap(
      image.svg,
      defaultSvgWidth(image.svg) * scale,
    );
    try {
      return await encodeImage({ bitmap, width, height }, format, quality, background);
    } finally {
      bitmap.close();
    }
  }
  if (!image.bitmap) throw new ImageProcessingError('this_image_could_not_be_opened_it');
  return encodeImage({ ...image, bitmap: image.bitmap }, format, quality, background);
}
