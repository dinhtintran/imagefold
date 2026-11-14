import { encodeImage, ImageProcessingError, type LoadedImage, type ImageFormat } from './image';

export interface WatermarkSettings {
  kind: 'text' | 'logo';
  text: string;
  color: string;
  size: number;
  opacity: number;
  x: number;
  y: number;
}
export interface WatermarkBounds {
  x: number;
  y: number;
  width: number;
  height: number;
  travelX: number;
  travelY: number;
  fontSize: number;
  baseline: number;
  textOffset: number;
}
export const defaultWatermark: WatermarkSettings = {
  kind: 'text',
  text: '',
  color: '#ffffff',
  size: 6,
  opacity: 60,
  x: 1,
  y: 1,
};
export const clampPosition = (value: number) => Math.max(0, Math.min(1, value));

export async function loadWatermarkFont(text: string) {
  try {
    await document.fonts.load('600 16px "Geist Variable"', text || 'Watermark');
    await document.fonts.ready;
  } catch {
    throw new ImageProcessingError(
      'The watermark font could not load. Check your connection and try again.',
    );
  }
}
function prepareText(context: CanvasRenderingContext2D) {
  // Attached canvases inherit page typography; export canvases do not.
  context.textRendering = 'geometricPrecision';
  context.fontKerning = 'normal';
  context.direction = 'ltr';
  context.textAlign = 'left';
  context.letterSpacing = '0px';
  context.wordSpacing = '0px';
}
function font(size: number) {
  return `600 ${size}px "Geist Variable", sans-serif`;
}

export function watermarkBounds(
  context: CanvasRenderingContext2D,
  image: { width: number; height: number },
  settings: WatermarkSettings,
  logo: LoadedImage | null,
): WatermarkBounds | null {
  prepareText(context);
  if (settings.kind === 'text' && !settings.text.trim()) return null;
  if (settings.kind === 'logo' && !logo) return null;
  if (
    ![settings.size, settings.opacity, settings.x, settings.y].every(Number.isFinite) ||
    settings.size < 1 ||
    settings.size > 100 ||
    settings.opacity < 10 ||
    settings.opacity > 100 ||
    !/^#[0-9a-f]{6}$/i.test(settings.color)
  ) {
    throw new ImageProcessingError('Choose valid watermark settings.');
  }
  const margin = Math.min(image.width, image.height) * 0.03;
  const availableW = image.width - margin * 2,
    availableH = image.height - margin * 2;
  let width: number,
    height: number,
    fontSize = 0,
    baseline = 0,
    textOffset = 0;
  if (settings.kind === 'logo' && logo) {
    const scale = Math.min(
      (image.width * settings.size) / 100 / logo.width,
      availableW / logo.width,
      availableH / logo.height,
    );
    width = logo.width * scale;
    height = logo.height * scale;
  } else {
    fontSize = (Math.min(image.width, image.height) * settings.size) / 100;
    for (let pass = 0; pass < 4; pass++) {
      context.font = font(fontSize);
      const metrics = context.measureText(settings.text);
      const left = Math.max(0, metrics.actualBoundingBoxLeft);
      const right = Math.max(metrics.width, metrics.actualBoundingBoxRight);
      const ascent = Math.max(fontSize * 0.8, metrics.actualBoundingBoxAscent);
      const descent = Math.max(fontSize * 0.2, metrics.actualBoundingBoxDescent);
      const padding = fontSize * 0.12;
      width = left + right + padding * 2;
      height = ascent + descent + padding * 2;
      textOffset = left + padding;
      baseline = ascent + padding;
      const fit = Math.min(1, availableW / width, availableH / height);
      if (fit === 1) break;
      fontSize *= fit * 0.999;
    }
    if (fontSize < 1)
      throw new ImageProcessingError(
        'This text is too long for this image. Shorten it or choose a larger image.',
      );
  }
  // Bounds include padding for text accents; coordinates are always in source pixels.
  const travelX = Math.max(0, availableW - width!),
    travelY = Math.max(0, availableH - height!);
  return {
    x: margin + clampPosition(settings.x) * travelX,
    y: margin + clampPosition(settings.y) * travelY,
    width: width!,
    height: height!,
    travelX,
    travelY,
    fontSize,
    baseline,
    textOffset,
  };
}

export function drawWatermark(
  context: CanvasRenderingContext2D,
  settings: WatermarkSettings,
  logo: LoadedImage | null,
  bounds: WatermarkBounds,
) {
  context.save();
  prepareText(context);
  context.globalAlpha = settings.opacity / 100;
  if (settings.kind === 'logo' && logo) {
    context.drawImage(logo.bitmap, bounds.x, bounds.y, bounds.width, bounds.height);
  } else {
    context.font = font(bounds.fontSize);
    context.textBaseline = 'alphabetic';
    context.fillStyle = settings.color;
    context.fillText(settings.text, bounds.x + bounds.textOffset, bounds.y + bounds.baseline);
  }
  context.restore();
}

export function renderWatermarkPreview(
  canvas: HTMLCanvasElement,
  image: LoadedImage,
  settings: WatermarkSettings,
  logo: LoadedImage | null,
) {
  const scale = Math.min(1, 1200 / Math.max(image.width, image.height));
  // Compose off-DOM, just like export: some engines inherit canvas text rendering
  // from page styles even when the context's typography is set explicitly.
  const preview = document.createElement('canvas');
  preview.width = Math.max(1, Math.round(image.width * scale));
  preview.height = Math.max(1, Math.round(image.height * scale));
  try {
    const context = preview.getContext('2d');
    if (!context)
      throw new ImageProcessingError(
        'Your device could not create a preview. Try a smaller image.',
      );
    context.imageSmoothingEnabled = true;
    context.imageSmoothingQuality = 'high';
    context.scale(preview.width / image.width, preview.height / image.height);
    context.drawImage(image.bitmap, 0, 0, image.width, image.height);
    const bounds = watermarkBounds(context, image, settings, logo);
    if (bounds) drawWatermark(context, settings, logo, bounds);
    canvas.width = preview.width;
    canvas.height = preview.height;
    const display = canvas.getContext('2d');
    if (!display)
      throw new ImageProcessingError(
        'Your device could not display this image. Try a smaller image.',
      );
    display.drawImage(preview, 0, 0);
    return bounds;
  } finally {
    preview.width = preview.height = 0;
  }
}

export async function watermarkImage(
  image: LoadedImage,
  settings: WatermarkSettings,
  logo: LoadedImage | null,
  quality: number,
) {
  if (settings.kind === 'text') await loadWatermarkFont(settings.text);
  return encodeImage(
    image,
    image.format,
    quality,
    undefined,
    undefined,
    undefined,
    undefined,
    (context) => {
      const bounds = watermarkBounds(context, image, settings, logo);
      if (!bounds) throw new ImageProcessingError('Add text or choose a logo first.');
      drawWatermark(context, settings, logo, bounds);
    },
  );
}
export function watermarkedFilename(name: string, format: ImageFormat) {
  const dot = name.lastIndexOf('.');
  return `${dot > 0 ? name.slice(0, dot) : name}-watermarked${format === 'image/jpeg' ? '.jpg' : format === 'image/png' ? '.png' : '.webp'}`;
}
