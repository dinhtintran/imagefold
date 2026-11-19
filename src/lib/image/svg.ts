import {
  ImageProcessingError,
  MAX_EDGE,
  MAX_FILE_BYTES,
  MAX_PIXELS,
  createPreview,
  encodeImage,
  type ImageFormat,
} from './image';

const SVG_NAMESPACE = 'http://www.w3.org/2000/svg';
const PREVIEW_EDGE = 1200;
// CSS absolute units in pixels; relative units (%, em) have no size outside a page.
const UNIT_PIXELS: Record<string, number> = {
  '': 1,
  px: 1,
  pt: 4 / 3,
  pc: 16,
  in: 96,
  cm: 96 / 2.54,
  mm: 96 / 25.4,
};

export interface SvgImage {
  /** Sanitized markup with a viewBox, so it can be drawn again at any size. */
  markup: string;
  /** Intrinsic size in CSS pixels, before any scaling. */
  width: number;
  height: number;
  preview: Blob;
}

function parseLength(value: string | null): number | null {
  const match = value?.trim().match(/^([+]?\d*\.?\d+(?:e[+-]?\d+)?)\s*([a-z]*)$/i);
  if (!match) return null;
  const unit = UNIT_PIXELS[match[2]!.toLowerCase()];
  const length = Number(match[1]) * (unit ?? NaN);
  return Number.isFinite(length) && length > 0 ? length : null;
}

function parseViewBox(value: string | null): [number, number, number, number] | null {
  const numbers = value
    ?.trim()
    .split(/[\s,]+/)
    .map(Number);
  if (numbers?.length !== 4 || numbers.some((n) => !Number.isFinite(n))) return null;
  return numbers[2]! > 0 && numbers[3]! > 0 ? (numbers as [number, number, number, number]) : null;
}

/** True for references that stay inside the file: fragments and data URLs. */
function isLocalReference(value: string): boolean {
  const reference = value.trim().replace(/^["']|["']$/g, '');
  return reference === '' || reference.startsWith('#') || /^data:/i.test(reference);
}

function hasExternalCssUrl(css: string): boolean {
  if (/@import/i.test(css)) return true;
  return [...css.matchAll(/url\(\s*([^)]*?)\s*\)/gi)].some((match) => !isLocalReference(match[1]!));
}

/**
 * The SVG is only ever drawn as an image, where browsers run no scripts and load nothing
 * from the network. Outside references would therefore be silently missing from the result,
 * so they are refused with a clear message instead. Scripts and event handlers are removed
 * as well, so the markup stays inert even outside that sandbox.
 */
function sanitize(root: Element): void {
  for (const element of [root, ...root.querySelectorAll('*')]) {
    const name = element.localName.toLowerCase();
    if (name === 'foreignobject') throw new ImageProcessingError('svg_foreign_object');
    if (name === 'script') {
      element.remove();
      continue;
    }
    if (name === 'style' && hasExternalCssUrl(element.textContent ?? ''))
      throw new ImageProcessingError('svg_external_reference');
    for (const attribute of [...element.attributes]) {
      const attributeName = attribute.localName.toLowerCase();
      if (attributeName.startsWith('on')) element.removeAttributeNode(attribute);
      // Links (<a href>) are never followed while drawing, so only loading references count.
      else if (
        (attributeName === 'href' || attributeName === 'src') &&
        name !== 'a' &&
        !isLocalReference(attribute.value)
      )
        throw new ImageProcessingError('svg_external_reference');
      else if (/url\(/i.test(attribute.value) && hasExternalCssUrl(attribute.value))
        throw new ImageProcessingError('svg_external_reference');
    }
  }
}

function intrinsicSize(root: Element): { width: number; height: number } {
  const width = parseLength(root.getAttribute('width'));
  const height = parseLength(root.getAttribute('height'));
  const viewBox = parseViewBox(root.getAttribute('viewBox'));
  const ratio = viewBox ? viewBox[2] / viewBox[3] : null;
  if (width && height) return { width, height };
  if (width && ratio) return { width, height: width / ratio };
  if (height && ratio) return { width: height * ratio, height };
  if (viewBox) return { width: viewBox[2], height: viewBox[3] };
  throw new ImageProcessingError('svg_no_size');
}

/** Output height for a chosen width, keeping the SVG's proportions. */
export function svgOutputHeight(image: Pick<SvgImage, 'width' | 'height'>, width: number): number {
  return Math.max(1, Math.round((width * image.height) / image.width));
}

/** The largest whole-pixel width whose output stays inside the canvas limits. */
export function maxSvgWidth(image: Pick<SvgImage, 'width' | 'height'>): number {
  const byEdge = Math.min(MAX_EDGE, Math.floor((MAX_EDGE * image.width) / image.height));
  const byPixels = Math.floor(Math.sqrt((MAX_PIXELS * image.width) / image.height));
  return Math.max(1, Math.min(byEdge, byPixels));
}

/** Default output width: the SVG's own size, reduced only when it exceeds the limits. */
export function defaultSvgWidth(image: Pick<SvgImage, 'width' | 'height'>): number {
  return Math.min(Math.max(1, Math.round(image.width)), maxSvgWidth(image));
}

export function validateSvgWidth(image: Pick<SvgImage, 'width' | 'height'>, width: number): void {
  if (!Number.isInteger(width) || width < 1)
    throw new ImageProcessingError('enter_a_positive_whole_number_for_both');
  const height = svgOutputHeight(image, width);
  if (width > MAX_EDGE || height > MAX_EDGE)
    throw new ImageProcessingError('each_side_must_be_16_383_pixels');
  if (width * height > MAX_PIXELS)
    throw new ImageProcessingError('the_resized_image_must_be_64_megapixels');
}

async function renderSvg(markup: string, width: number, height: number): Promise<ImageBitmap> {
  const document = new DOMParser().parseFromString(markup, 'image/svg+xml');
  const root = document.documentElement;
  root.setAttribute('width', String(width));
  root.setAttribute('height', String(height));
  const url = URL.createObjectURL(
    new Blob([new XMLSerializer().serializeToString(document)], { type: 'image/svg+xml' }),
  );
  const canvas = window.document.createElement('canvas');
  try {
    const element = new Image();
    element.decoding = 'async';
    await new Promise<void>((resolve, reject) => {
      element.onload = () => resolve();
      element.onerror = () => reject(new ImageProcessingError('svg_render_failed'));
      element.src = url;
    });
    canvas.width = width;
    canvas.height = height;
    const context = canvas.getContext('2d');
    if (!context) throw new ImageProcessingError('there_is_not_enough_memory_to_process');
    // Drawing through a canvas works the same in every browser, unlike bitmaps made from SVG.
    context.drawImage(element, 0, 0, width, height);
    return await createImageBitmap(canvas);
  } catch (error) {
    if (error instanceof ImageProcessingError) throw error;
    throw new ImageProcessingError('svg_render_failed');
  } finally {
    canvas.width = canvas.height = 0;
    URL.revokeObjectURL(url);
  }
}

export async function loadSvgImage(file: File): Promise<SvgImage> {
  if (!file.size) throw new ImageProcessingError('svg_unsupported_file');
  if (file.size > MAX_FILE_BYTES)
    throw new ImageProcessingError('this_file_exceeds_25_mb_choose_a');
  const text = await file.text();
  if (!/<svg[\s>]/i.test(text)) throw new ImageProcessingError('svg_unsupported_file');
  const document = new DOMParser().parseFromString(text, 'image/svg+xml');
  const root = document.documentElement;
  if (
    document.getElementsByTagName('parsererror').length ||
    root.localName !== 'svg' ||
    root.namespaceURI !== SVG_NAMESPACE
  )
    throw new ImageProcessingError('svg_unsupported_file');
  sanitize(root);
  const { width, height } = intrinsicSize(root);
  // Without a viewBox the drawing would not scale with the new width and height.
  if (!parseViewBox(root.getAttribute('viewBox')))
    root.setAttribute('viewBox', `0 0 ${width} ${height}`);
  const markup = new XMLSerializer().serializeToString(document);
  const scale = PREVIEW_EDGE / Math.max(width, height);
  const previewWidth = Math.max(1, Math.round(width * scale));
  const previewHeight = Math.max(1, Math.round(height * scale));
  const bitmap = await renderSvg(markup, previewWidth, previewHeight);
  try {
    const preview = await createPreview(bitmap, previewWidth, previewHeight, true);
    if (!preview) throw new ImageProcessingError('your_browser_could_not_create_a_preview');
    return { markup, width, height, preview };
  } finally {
    bitmap.close();
  }
}

/** Draws the SVG at a chosen width, checked against the canvas limits first. */
export async function renderSvgBitmap(image: SvgImage, width: number) {
  validateSvgWidth(image, width);
  const height = svgOutputHeight(image, width);
  return { bitmap: await renderSvg(image.markup, width, height), width, height };
}

export async function convertSvg(
  image: SvgImage,
  format: Exclude<ImageFormat, 'image/webp'>,
  quality: number,
  background: string,
  width: number,
) {
  const { bitmap, height } = await renderSvgBitmap(image, width);
  try {
    return await encodeImage({ bitmap, width, height }, format, quality, background);
  } finally {
    bitmap.close();
  }
}
