// Screenshot beautifier: places a screenshot on a background with padding, rounded corners, a
// shadow and an optional window frame, then draws it on a canvas. The same drawing code renders
// the on-screen preview and the downloaded file, so they cannot drift apart.
import { ImageProcessingError, checkDimensions, formatLabel, type ImageFormat } from './image';
import {
  gradientPresets,
  type GradientBackground,
  type GradientStops,
  type MeshBackground,
} from './screenshot-backgrounds';

export type ScreenshotBackground =
  | ({ kind: 'gradient' } & GradientBackground)
  | { kind: 'mesh'; mesh: MeshBackground }
  | { kind: 'solid'; color: string }
  | { kind: 'transparent' };
export type WindowFrame = 'none' | 'macos' | 'browser';
export type FrameTheme = 'light' | 'dark';
export type ShadowLevel = 'none' | 'soft' | 'strong';

export interface ScreenshotStyle {
  background: ScreenshotBackground;
  /** Rounds the corners of the whole image, as a percentage of its shorter side. */
  backgroundRadius: number;
  /** Space around the screenshot, as a percentage of the output's shorter side. */
  padding: number;
  /** Corner radius in screenshot pixels. */
  radius: number;
  shadow: ShadowLevel;
  frame: WindowFrame;
  theme: FrameTheme;
  /** A fixed output size, or null to fit the output around the screenshot. */
  size: { width: number; height: number } | null;
}

export const solidPresets = ['#ffffff', '#f1f5f9', '#e7ecfc', '#111a2e', '#000000'] as const;

/** The visible name of an output size; the workspace maps each to a translated label. */
export type SizeLabel =
  | 'link'
  | 'wide'
  | 'fourK'
  | 'square'
  | 'portrait'
  | 'slide'
  | 'post'
  | 'postSquare'
  | 'postPortrait'
  | 'postLandscape'
  | 'story'
  | 'storyReels'
  | 'cover'
  | 'header'
  | 'thumbnail'
  | 'banner'
  | 'pin'
  | 'videoCover'
  | 'dribbble'
  | 'productHunt';

const size = (id: string, label: SizeLabel, width: number, height: number) => ({
  id,
  label,
  width,
  height,
});

/**
 * Output sizes people commonly need, grouped by where the image goes. `name` is a platform name
 * shown as is; groups without one get a translated heading.
 */
export const sizeGroups = [
  {
    id: 'general',
    sizes: [
      size('link', 'link', 1200, 630),
      size('wide', 'wide', 1920, 1080),
      size('fourK', 'fourK', 3840, 2160),
      size('square', 'square', 1080, 1080),
      size('portrait', 'portrait', 1080, 1350),
      size('slide', 'slide', 1600, 1200),
    ],
  },
  {
    id: 'instagram',
    name: 'Instagram',
    sizes: [
      size('igSquare', 'postSquare', 1080, 1080),
      size('igPortrait', 'postPortrait', 1080, 1350),
      size('igLandscape', 'postLandscape', 1080, 566),
      size('igStory', 'storyReels', 1080, 1920),
    ],
  },
  {
    id: 'facebook',
    name: 'Facebook',
    sizes: [
      size('fbPost', 'postLandscape', 1200, 630),
      size('fbSquare', 'postSquare', 1080, 1080),
      size('fbPortrait', 'postPortrait', 1080, 1350),
      size('fbStory', 'story', 1080, 1920),
      size('fbCover', 'cover', 1640, 624),
    ],
  },
  {
    id: 'threads',
    name: 'Threads',
    sizes: [
      size('thPortrait', 'postPortrait', 1080, 1350),
      size('thSquare', 'postSquare', 1080, 1080),
      size('thLandscape', 'postLandscape', 1080, 566),
    ],
  },
  {
    id: 'x',
    name: 'X',
    sizes: [
      size('x', 'post', 1600, 900),
      size('xSquare', 'postSquare', 1080, 1080),
      size('xHeader', 'header', 1500, 500),
    ],
  },
  {
    id: 'linkedin',
    name: 'LinkedIn',
    sizes: [
      size('liPost', 'postLandscape', 1200, 627),
      size('liSquare', 'postSquare', 1200, 1200),
      size('liPortrait', 'postPortrait', 1080, 1350),
      size('liCover', 'cover', 1584, 396),
    ],
  },
  {
    id: 'tiktok',
    name: 'TikTok',
    sizes: [size('ttCover', 'videoCover', 1080, 1920)],
  },
  {
    id: 'youtube',
    name: 'YouTube',
    sizes: [size('ytThumbnail', 'thumbnail', 1280, 720), size('ytBanner', 'banner', 2560, 1440)],
  },
  {
    id: 'pinterest',
    name: 'Pinterest',
    sizes: [size('pin', 'pin', 1000, 1500)],
  },
  {
    id: 'showcase',
    sizes: [
      size('dribbble', 'dribbble', 1600, 1200),
      size('productHunt', 'productHunt', 1270, 760),
    ],
  },
] as const;

export const sizePresets = sizeGroups.flatMap((group) => group.sizes);

export const defaultScreenshotStyle: ScreenshotStyle = {
  background: { kind: 'gradient', ...gradientPresets[0]! },
  backgroundRadius: 0,
  padding: 8,
  radius: 12,
  shadow: 'soft',
  frame: 'none',
  theme: 'light',
  size: null,
};

const frameColors = {
  light: { bar: '#ececee', line: '#d6d6da', field: '#ffffff', text: '#8a8a92' },
  dark: { bar: '#2b2b30', line: '#3c3c42', field: '#3a3a40', text: '#a0a0a8' },
} as const;
/** macOS window buttons; also drawn by the Home spotlight so it matches real output. */
export const trafficLights = ['#ff5f57', '#febc2e', '#28c840'] as const;

export interface ScreenshotLayout {
  width: number;
  height: number;
  /** The window (frame bar plus screenshot) inside the output. */
  x: number;
  y: number;
  windowWidth: number;
  windowHeight: number;
  bar: number;
  /** Screenshot pixels per output pixel; above 1 the screenshot is enlarged. */
  scale: number;
  radius: number;
}

/** Frame bar height in screenshot pixels, about a macOS title bar on a typical capture. */
function barHeight(image: { width: number }, frame: WindowFrame) {
  return frame === 'none' ? 0 : Math.round(Math.min(96, Math.max(24, image.width * 0.028)));
}

export function screenshotLayout(
  image: { width: number; height: number },
  style: ScreenshotStyle,
): ScreenshotLayout {
  const bar = barHeight(image, style.frame);
  const window = { width: image.width, height: image.height + bar };
  const share = style.padding / 100;
  let width: number, height: number, scale: number;
  if (style.size) {
    ({ width, height } = style.size);
    const room = Math.min(width, height) * share;
    scale = Math.min((width - 2 * room) / window.width, (height - 2 * room) / window.height);
  } else {
    // Without a fixed size the padding is a share of the finished image's shorter side.
    const side = Math.min(window.width, window.height);
    const room = Math.round((side * share) / (1 - 2 * share));
    width = window.width + 2 * room;
    height = window.height + 2 * room;
    scale = 1;
  }
  const windowWidth = Math.round(window.width * scale);
  const windowHeight = Math.round(window.height * scale);
  return {
    width,
    height,
    x: Math.round((width - windowWidth) / 2),
    y: Math.round((height - windowHeight) / 2),
    windowWidth,
    windowHeight,
    bar: Math.round(bar * scale),
    scale,
    radius: Math.min(style.radius * scale, windowWidth / 2, windowHeight / 2),
  };
}

export function roundedRect(
  context: CanvasRenderingContext2D,
  x: number,
  y: number,
  width: number,
  height: number,
  radius: number,
) {
  context.beginPath();
  context.moveTo(x + radius, y);
  context.arcTo(x + width, y, x + width, y + height, radius);
  context.arcTo(x + width, y + height, x, y + height, radius);
  context.arcTo(x, y + height, x, y, radius);
  context.arcTo(x, y, x + width, y, radius);
  context.closePath();
}

/** The background on its own: the full output area, before any rounding. */
export function drawBackground(
  context: CanvasRenderingContext2D,
  width: number,
  height: number,
  background: ScreenshotBackground,
) {
  if (background.kind === 'solid') {
    context.fillStyle = background.color;
    context.fillRect(0, 0, width, height);
  } else if (background.kind === 'gradient') {
    // The CSS gradient line, so the canvas matches the swatch: through the center at `angle`,
    // long enough that the first and last colors reach the corners.
    const angle = ((background.angle ?? 135) * Math.PI) / 180;
    const [dx, dy] = [Math.sin(angle), -Math.cos(angle)];
    const half = (Math.abs(width * dx) + Math.abs(height * dy)) / 2;
    const gradient = context.createLinearGradient(
      width / 2 - dx * half,
      height / 2 - dy * half,
      width / 2 + dx * half,
      height / 2 + dy * half,
    );
    const stops = background.colors;
    stops.forEach((color, index) => gradient.addColorStop(index / (stops.length - 1), color));
    context.fillStyle = gradient;
    context.fillRect(0, 0, width, height);
  } else if (background.kind === 'mesh') {
    const { base, glows } = background.mesh;
    context.fillStyle = base;
    context.fillRect(0, 0, width, height);
    const side = Math.max(width, height);
    for (const [x, y, share, color] of glows) {
      const [cx, cy, r] = [x * width, y * height, share * side];
      const light = context.createRadialGradient(cx, cy, 0, cx, cy, r);
      // Fading to the same color at zero alpha avoids a grey fringe.
      light.addColorStop(0, color);
      light.addColorStop(1, `${color}00`);
      context.fillStyle = light;
      context.fillRect(0, 0, width, height);
    }
  }
}

/** A shadow under a window, sized to it, so the window floats above the background. */
export function drawWindowShadow(
  context: CanvasRenderingContext2D,
  window: { x: number; y: number; width: number; height: number; radius: number },
  shadow: ShadowLevel,
  fill: string,
) {
  if (shadow === 'none') return;
  const size = Math.max(window.width, window.height);
  context.save();
  context.shadowColor = shadow === 'soft' ? 'rgb(0 0 0 / 0.22)' : 'rgb(0 0 0 / 0.42)';
  context.shadowBlur = size * (shadow === 'soft' ? 0.035 : 0.06);
  context.shadowOffsetY = size * (shadow === 'soft' ? 0.012 : 0.022);
  context.fillStyle = fill;
  roundedRect(context, window.x, window.y, window.width, window.height, window.radius);
  context.fill();
  context.restore();
}

/** Encodes a finished canvas, then frees its memory. JPG uses quality 0.92. */
export async function encodeCanvas(
  canvas: HTMLCanvasElement,
  format: Extract<ImageFormat, 'image/png' | 'image/jpeg'>,
): Promise<Blob> {
  try {
    const blob = await new Promise<Blob | null>((resolve) =>
      canvas.toBlob(resolve, format, format === 'image/jpeg' ? 0.92 : undefined),
    );
    if (!blob?.size) throw new ImageProcessingError('your_browser_could_not_save_this_image');
    if (blob.type !== format)
      throw new ImageProcessingError('your_browser_cannot_encode_format_images_try', {
        format: formatLabel(format),
      });
    return blob;
  } finally {
    canvas.width = canvas.height = 0;
  }
}

/**
 * Draws the finished screenshot. `context` may be scaled down for a preview; all positions
 * are in output pixels. `source` may be a smaller copy of the screenshot, or null for the
 * background alone.
 */
export function drawScreenshot(
  context: CanvasRenderingContext2D,
  source: CanvasImageSource | null,
  layout: ScreenshotLayout,
  style: ScreenshotStyle,
  fill?: string,
) {
  const { width, height, x, y, windowWidth, windowHeight, bar, radius } = layout;
  context.clearRect(0, 0, width, height);
  if (fill) {
    context.fillStyle = fill;
    context.fillRect(0, 0, width, height);
  }
  context.save();
  // Outside rounded background corners stays transparent (white in a JPG).
  const corner = (Math.min(width, height) * style.backgroundRadius) / 100;
  if (corner > 0) {
    roundedRect(context, 0, 0, width, height, corner);
    context.clip();
  }
  drawBackground(context, width, height, style.background);
  // Without a screenshot yet, the preview shows the background alone.
  if (!source) {
    context.restore();
    return;
  }

  const colors = frameColors[style.theme];
  drawWindowShadow(
    context,
    { x, y, width: windowWidth, height: windowHeight, radius },
    style.shadow,
    bar ? colors.bar : '#ffffff',
  );

  context.save();
  roundedRect(context, x, y, windowWidth, windowHeight, radius);
  context.clip();
  if (bar) {
    context.fillStyle = colors.bar;
    context.fillRect(x, y, windowWidth, bar);
    context.fillStyle = colors.line;
    context.fillRect(x, y + bar - Math.max(1, bar / 40), windowWidth, Math.max(1, bar / 40));
    const dot = bar * 0.17;
    trafficLights.forEach((color, index) => {
      context.beginPath();
      context.arc(x + bar * 0.6 + index * dot * 3.2, y + bar / 2, dot, 0, Math.PI * 2);
      context.fillStyle = color;
      context.fill();
    });
    if (style.frame === 'browser') {
      const fieldWidth = Math.min(windowWidth * 0.5, windowWidth - bar * 6);
      if (fieldWidth > bar * 2) {
        context.fillStyle = colors.field;
        roundedRect(
          context,
          x + (windowWidth - fieldWidth) / 2,
          y + bar * 0.2,
          fieldWidth,
          bar * 0.6,
          bar * 0.3,
        );
        context.fill();
      }
    }
  }
  context.imageSmoothingEnabled = true;
  context.imageSmoothingQuality = 'high';
  context.drawImage(source, x, y + bar, windowWidth, windowHeight - bar);
  context.restore();
  context.restore();
}

/** Renders the full-size result and encodes it. JPG gets white behind transparent areas. */
export async function exportScreenshot(
  bitmap: ImageBitmap,
  style: ScreenshotStyle,
  format: Extract<ImageFormat, 'image/png' | 'image/jpeg'>,
): Promise<Blob> {
  const layout = screenshotLayout(bitmap, style);
  checkDimensions(layout.width, layout.height);
  const canvas = document.createElement('canvas');
  canvas.width = layout.width;
  canvas.height = layout.height;
  const context = canvas.getContext('2d');
  if (!context) {
    canvas.width = canvas.height = 0;
    throw new ImageProcessingError('there_is_not_enough_memory_to_process');
  }
  drawScreenshot(context, bitmap, layout, style, format === 'image/jpeg' ? '#ffffff' : undefined);
  return encodeCanvas(canvas, format);
}

function toHex(r: number, g: number, b: number) {
  return `#${[r, g, b].map((value) => Math.round(value).toString(16).padStart(2, '0')).join('')}`;
}
function fromHsl(hue: number, saturation: number, lightness: number) {
  const chroma = (1 - Math.abs(2 * lightness - 1)) * saturation;
  const part = chroma * (1 - Math.abs(((hue / 60) % 2) - 1));
  const base = lightness - chroma / 2;
  const [r, g, b] =
    hue < 60
      ? [chroma, part, 0]
      : hue < 120
        ? [part, chroma, 0]
        : hue < 180
          ? [0, chroma, part]
          : hue < 240
            ? [0, part, chroma]
            : hue < 300
              ? [part, 0, chroma]
              : [chroma, 0, part];
  return toHex((r + base) * 255, (g + base) * 255, (b + base) * 255);
}

/**
 * A gradient in the screenshot's own colors: the hue of its most colorful pixels, with its
 * neighbours either side for a lively backdrop. Mostly grey screenshots get a slate gradient.
 */
export function autoGradient(bitmap: ImageBitmap): GradientStops {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 24;
  const context = canvas.getContext('2d', { willReadFrequently: true });
  if (!context) return gradientPresets[0]!.colors;
  context.drawImage(bitmap, 0, 0, 24, 24);
  const pixels = context.getImageData(0, 0, 24, 24).data;
  let sin = 0,
    cos = 0,
    weight = 0;
  for (let index = 0; index < pixels.length; index += 4) {
    const [r, g, b] = [pixels[index]! / 255, pixels[index + 1]! / 255, pixels[index + 2]! / 255];
    const max = Math.max(r, g, b);
    const min = Math.min(r, g, b);
    const chroma = max - min;
    if (chroma < 0.08 || pixels[index + 3]! < 128) continue;
    const hue =
      max === r ? ((g - b) / chroma) % 6 : max === g ? (b - r) / chroma + 2 : (r - g) / chroma + 4;
    const angle = (hue * Math.PI) / 3;
    sin += Math.sin(angle) * chroma;
    cos += Math.cos(angle) * chroma;
    weight += chroma;
  }
  canvas.width = canvas.height = 0;
  if (weight < 1) return ['#cbd5e1', '#64748b', '#334155'];
  const hue = ((Math.atan2(sin, cos) * 180) / Math.PI + 360) % 360;
  return [
    fromHsl((hue + 330) % 360, 0.9, 0.62),
    fromHsl(hue, 0.85, 0.55),
    fromHsl((hue + 40) % 360, 0.85, 0.45),
  ];
}
