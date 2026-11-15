import {
  encodeImage,
  ImageProcessingError,
  MAX_EDGE,
  MAX_PIXELS,
  type LoadedImage,
  type ImageFormat,
} from './image';

export interface MemeTextRegion {
  // Coordinates are fractions of the original image, measured against the vendored template.
  x: number;
  y: number;
  width: number;
  height: number;
  color?: string;
  outline?: boolean;
  rotation?: number;
  align?: 'top' | 'center' | 'bottom';
}
export interface MemeSettings {
  top: string;
  bottom: string;
  layout: 'overlay' | 'bands';
  font: 'classic' | 'clean';
  size: number;
  color: string;
  outline: boolean;
  uppercase: boolean;
  template?: { regions: readonly MemeTextRegion[]; captions: readonly string[] };
}
export const defaultMeme: MemeSettings = {
  top: '',
  bottom: '',
  layout: 'overlay',
  font: 'classic',
  size: 9,
  color: '#ffffff',
  outline: true,
  uppercase: true,
};
interface Caption {
  lines: string[];
  fontSize: number;
  ascent: number;
  lineHeight: number;
  height: number;
  padding: number;
  y: number;
  x?: number;
  rotation?: number;
  color?: string;
  outline?: boolean;
  clip?: { x: number; y: number; width: number; height: number };
}
export interface MemeGeometry {
  width: number;
  height: number;
  imageY: number;
  bottomBand: number;
  top: Caption | null;
  bottom: Caption | null;
  regions: Caption[];
}
const font = (settings: MemeSettings, size: number) =>
  settings.font === 'classic'
    ? `400 ${size}px Anton, sans-serif`
    : `900 ${size}px "Geist Variable", sans-serif`;

export async function loadMemeFont(settings: MemeSettings) {
  try {
    await document.fonts.load(
      font(settings, 16),
      (settings.template?.captions.join(' ') ?? settings.top + settings.bottom) || 'Meme',
    );
    await document.fonts.ready;
  } catch {
    throw new ImageProcessingError('meme_font_unavailable');
  }
}
function prepareText(context: CanvasRenderingContext2D) {
  context.textRendering = 'geometricPrecision';
  context.fontKerning = 'normal';
  context.letterSpacing = '0px';
  context.wordSpacing = '0px';
  context.textAlign = 'center';
  context.textBaseline = 'alphabetic';
  context.lineJoin = 'round';
  context.miterLimit = 2;
}
function wrapText(
  context: CanvasRenderingContext2D,
  text: string,
  width: number,
  preserveWords = false,
): string[] {
  const lines: string[] = [];
  const segmenter = new Intl.Segmenter(undefined, { granularity: 'grapheme' });
  for (const paragraph of text.split('\n')) {
    let line = '';
    for (const word of paragraph.trim().split(/\s+/)) {
      if (!word) continue;
      const candidate = line ? `${line} ${word}` : word;
      if (context.measureText(candidate).width <= width) {
        line = candidate;
        continue;
      }
      if (line) {
        lines.push(line);
        line = '';
      }
      if (preserveWords && [...segmenter.segment(word)].length <= 32) {
        line = word;
        continue;
      }
      for (const { segment } of segmenter.segment(word)) {
        if (line && context.measureText(line + segment).width > width) {
          lines.push(line);
          line = '';
        }
        line += segment;
      }
    }
    lines.push(line);
  }
  return lines;
}
function measureCaption(
  context: CanvasRenderingContext2D,
  text: string,
  settings: MemeSettings,
  fontSize: number,
  width: number,
  preserveWords = false,
): Caption | null {
  if (!text.trim()) return null;
  const content = settings.uppercase ? text.trim().toUpperCase() : text.trim();
  context.font = font(settings, fontSize);
  // Reserve stroke and accent space before wrapping; no horizontal text scaling.
  const padding = Math.max(1, fontSize * (settings.outline ? 0.18 : 0.1));
  const lines = wrapText(context, content, Math.max(1, width - padding * 2), preserveWords);
  let ascent = fontSize * 0.85,
    descent = fontSize * 0.25;
  for (const line of lines) {
    const metrics = context.measureText(line);
    ascent = Math.max(ascent, metrics.actualBoundingBoxAscent);
    descent = Math.max(descent, metrics.actualBoundingBoxDescent);
  }
  const lineHeight = ascent + descent + fontSize * 0.15;
  return {
    lines,
    fontSize,
    ascent,
    lineHeight,
    padding,
    height: ascent + descent + (lines.length - 1) * lineHeight + padding * 2,
    y: 0,
  };
}
function templateGeometry(
  context: CanvasRenderingContext2D,
  image: { width: number; height: number },
  settings: MemeSettings,
): MemeGeometry {
  const template = settings.template!;
  if (
    settings.layout !== 'overlay' ||
    template.regions.length < 1 ||
    template.regions.length > 5 ||
    template.captions.length !== template.regions.length ||
    template.captions.some((text) => typeof text !== 'string' || text.length > 240)
  )
    throw new ImageProcessingError('meme_invalid_settings');
  const regions: Caption[] = [];
  template.regions.forEach((region, index) => {
    if (
      ![region.x, region.y, region.width, region.height, region.rotation ?? 0].every(
        Number.isFinite,
      ) ||
      region.x < 0 ||
      region.y < 0 ||
      region.width <= 0 ||
      region.height <= 0 ||
      region.x + region.width > 1.000001 ||
      region.y + region.height > 1.000001 ||
      Math.abs(region.rotation ?? 0) > 45 ||
      (region.align && !['top', 'center', 'bottom'].includes(region.align)) ||
      (region.color && !/^#[0-9a-f]{6}$/i.test(region.color))
    )
      throw new ImageProcessingError('meme_invalid_settings');
    const style = {
      ...settings,
      color: region.color ?? settings.color,
      outline: region.outline ?? settings.outline,
    };
    const box = {
      x: region.x * image.width,
      y: region.y * image.height,
      width: region.width * image.width,
      height: region.height * image.height,
    };
    const angle = ((region.rotation ?? 0) * Math.PI) / 180;
    const text = template.captions[index]!;
    if (!text.trim()) return;
    const measure = (size: number) => {
      const block = measureCaption(context, text, style, size, box.width, true)!;
      const width =
        Math.max(
          ...block.lines.map((line) => {
            const metrics = context.measureText(line);
            return Math.max(
              metrics.width,
              metrics.actualBoundingBoxLeft + metrics.actualBoundingBoxRight,
            );
          }),
        ) +
        block.padding * 2;
      const rotatedWidth =
        width * Math.abs(Math.cos(angle)) + block.height * Math.abs(Math.sin(angle));
      const rotatedHeight =
        width * Math.abs(Math.sin(angle)) + block.height * Math.abs(Math.cos(angle));
      return { block, fits: rotatedWidth <= box.width && rotatedHeight <= box.height };
    };
    let minimum = 2;
    let maximum = Math.max(2, (Math.min(image.width, image.height) * settings.size) / 100);
    let fit = measure(maximum);
    if (!fit.fits) {
      fit = measure(minimum);
      if (!fit.fits) throw new ImageProcessingError('meme_caption_too_long');
      // Find the largest size that fits without splitting ordinary words or distorting text.
      for (let pass = 0; pass < 12; pass++) {
        const size = (minimum + maximum) / 2;
        const candidate = measure(size);
        if (candidate.fits) {
          minimum = size;
          fit = candidate;
        } else maximum = size;
      }
    }
    const block = fit.block;
    block.x = box.x + box.width / 2;
    block.y =
      box.y +
      (region.align === 'top'
        ? 0
        : region.align === 'bottom'
          ? box.height - block.height
          : (box.height - block.height) / 2);
    block.rotation = angle;
    block.clip = box;
    block.color = style.color;
    block.outline = style.outline;
    regions.push(block);
  });
  return {
    width: image.width,
    height: image.height,
    imageY: 0,
    bottomBand: 0,
    top: null,
    bottom: null,
    regions,
  };
}
export function hasMemeCaption(settings: MemeSettings) {
  return settings.template
    ? settings.template.captions.some((text) => text.trim())
    : !!(settings.top.trim() || settings.bottom.trim());
}
export function memeGeometry(
  context: CanvasRenderingContext2D,
  image: { width: number; height: number },
  settings: MemeSettings,
): MemeGeometry {
  if (
    !['overlay', 'bands'].includes(settings.layout) ||
    !['classic', 'clean'].includes(settings.font) ||
    !Number.isFinite(settings.size) ||
    settings.size < 4 ||
    settings.size > 16 ||
    !/^#[0-9a-f]{6}$/i.test(settings.color) ||
    settings.top.length > 240 ||
    settings.bottom.length > 240
  )
    throw new ImageProcessingError('meme_invalid_settings');
  if (
    !image.width ||
    !image.height ||
    image.width > MAX_EDGE ||
    image.height > MAX_EDGE ||
    image.width * image.height > MAX_PIXELS
  )
    throw new ImageProcessingError('meme_output_exceeds_limits');
  prepareText(context);
  if (settings.template) return templateGeometry(context, image, settings);
  const margin = Math.max(1, Math.min(image.width, image.height) * 0.035);
  const textWidth = image.width - margin * 2;
  const maxHeight = image.height * 0.43;
  let fontSize = Math.max(2, (Math.min(image.width, image.height) * settings.size) / 100);
  let top: Caption | null = null,
    bottom: Caption | null = null;
  for (let pass = 0; pass < 30; pass++) {
    top = measureCaption(context, settings.top, settings, fontSize, textWidth);
    bottom = measureCaption(context, settings.bottom, settings, fontSize, textWidth);
    const height = Math.max(top?.height ?? 0, bottom?.height ?? 0);
    const inkFits = [top, bottom].every(
      (block) =>
        !block ||
        block.lines.every((line) => {
          const metrics = context.measureText(line);
          return (
            Math.max(
              metrics.width,
              metrics.actualBoundingBoxLeft + metrics.actualBoundingBoxRight,
            ) +
              block.padding * 2 <=
            textWidth
          );
        }),
    );
    if (height <= maxHeight && inkFits) break;
    fontSize *= Math.min(0.9, maxHeight / height);
    if (fontSize < 2 || pass === 29) throw new ImageProcessingError('meme_caption_too_long');
  }
  let imageY = 0,
    bottomBand = 0,
    height = image.height;
  if (settings.layout === 'bands') {
    imageY = top ? Math.ceil(top.height + margin * 2) : 0;
    bottomBand = bottom ? Math.ceil(bottom.height + margin * 2) : 0;
    height += imageY + bottomBand;
    if (top) top.y = margin;
    if (bottom) bottom.y = imageY + image.height + margin;
  } else {
    if (top) top.y = margin;
    if (bottom) bottom.y = height - margin - bottom.height;
  }
  if (height > MAX_EDGE || image.width * height > MAX_PIXELS)
    throw new ImageProcessingError('meme_output_exceeds_limits');
  return { width: image.width, height, imageY, bottomBand, top, bottom, regions: [] };
}
function drawCaptions(
  context: CanvasRenderingContext2D,
  settings: MemeSettings,
  geometry: MemeGeometry,
) {
  context.save();
  prepareText(context);
  if (settings.layout === 'bands') {
    context.fillStyle = '#ffffff';
    context.fillRect(0, 0, geometry.width, geometry.imageY);
    context.fillRect(0, geometry.height - geometry.bottomBand, geometry.width, geometry.bottomBand);
  }
  for (const block of [geometry.top, geometry.bottom, ...geometry.regions]) {
    if (!block) continue;
    context.save();
    if (block.clip) {
      context.beginPath();
      context.rect(block.clip.x, block.clip.y, block.clip.width, block.clip.height);
      context.clip();
    }
    context.translate(block.x ?? geometry.width / 2, block.y + block.height / 2);
    context.rotate(block.rotation ?? 0);
    context.font = font(settings, block.fontSize);
    context.fillStyle = block.color ?? settings.color;
    context.strokeStyle = '#111a2e';
    context.lineWidth = block.fontSize * 0.09;
    block.lines.forEach((line, index) => {
      context.direction = /[\p{Script=Arabic}\p{Script=Hebrew}]/u.test(line) ? 'rtl' : 'ltr';
      const y = -block.height / 2 + block.padding + block.ascent + index * block.lineHeight;
      if (block.outline ?? settings.outline) context.strokeText(line, 0, y);
      context.fillText(line, 0, y);
    });
    context.restore();
  }
  context.restore();
}
export function renderMemePreview(
  canvas: HTMLCanvasElement,
  image: LoadedImage,
  settings: MemeSettings,
): MemeGeometry {
  const preview = document.createElement('canvas');
  try {
    const context = preview.getContext('2d');
    if (!context) throw new ImageProcessingError('your_device_could_not_create_a_preview');
    const geometry = memeGeometry(context, image, settings);
    const scale = Math.min(1, 1200 / Math.max(geometry.width, geometry.height));
    preview.width = Math.max(1, Math.round(geometry.width * scale));
    preview.height = Math.max(1, Math.round(geometry.height * scale));
    context.scale(preview.width / geometry.width, preview.height / geometry.height);
    context.drawImage(image.bitmap, 0, geometry.imageY, image.width, image.height);
    drawCaptions(context, settings, geometry);
    canvas.width = preview.width;
    canvas.height = preview.height;
    const display = canvas.getContext('2d');
    if (!display) throw new ImageProcessingError('your_device_could_not_display_this_image');
    display.drawImage(preview, 0, 0);
    return geometry;
  } finally {
    preview.width = preview.height = 0;
  }
}
export async function createMeme(image: LoadedImage, settings: MemeSettings, quality: number) {
  if (!hasMemeCaption(settings)) throw new ImageProcessingError('meme_add_caption');
  await loadMemeFont(settings);
  const measure = document.createElement('canvas');
  const context = measure.getContext('2d');
  if (!context) throw new ImageProcessingError('there_is_not_enough_memory_to_process');
  const geometry = memeGeometry(context, image, settings);
  const encoded = await encodeImage(
    image,
    image.format,
    quality,
    undefined,
    geometry,
    undefined,
    { matrix: [1, 0, 0, 1, 0, geometry.imageY], width: image.width, height: image.height },
    (ctx) => drawCaptions(ctx, settings, geometry),
  );
  return { ...encoded, width: geometry.width, height: geometry.height };
}
export function memeFilename(name: string, format: ImageFormat) {
  const base = name.replace(/\.[^.]*$/, '') || 'image';
  return `${base}-meme.${format === 'image/jpeg' ? 'jpg' : format === 'image/png' ? 'png' : 'webp'}`;
}
