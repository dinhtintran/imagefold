// Notes app mockup: lays out a title, body text and an optional date in a notes-style window,
// then draws it on a background. The same layout and drawing code render the on-screen preview
// and the downloaded file, so they cannot drift apart.
import { ImageProcessingError, checkDimensions, type ImageFormat } from './image';
import {
  drawBackground,
  drawWindowShadow,
  encodeCanvas,
  roundedRect,
  trafficLights,
  type FrameTheme,
  type ScreenshotBackground,
  type ShadowLevel,
} from './screenshot';

export interface NoteContent {
  title: string;
  body: string;
  /** Already formatted for display, or empty for no date. */
  date: string;
  /** Draws the text as greyed example text; only the preview uses it before anything is typed. */
  placeholder?: boolean;
}

export interface MockupStyle {
  background: ScreenshotBackground;
  /** Space around the window, as a percentage of the output's shorter side. */
  padding: number;
  shadow: ShadowLevel;
  theme: FrameTheme;
  /** A fixed output size, or null to fit the output around the window. */
  size: { width: number; height: number } | null;
}

/** Wrapped lines beyond this make an image too tall to read; the workspace asks to shorten it. */
export const MAX_NOTE_LINES = 120;
/** Below this body text size in output pixels, the workspace warns that the text is small. */
export const SMALL_TEXT_PX = 11;

// Window measurements in window units, roughly CSS pixels of a notes window on a laptop.
const WINDOW_WIDTH = 760;
const TOOLBAR = 52;
const SIDE = 48;
const TEXT_WIDTH = WINDOW_WIDTH - 2 * SIDE;
const RADIUS = 12;
/** With Fit, the window is drawn at twice its unit size, like a Retina screenshot. */
const FIT_SCALE = 2;
const FONT = '"Geist Variable", ui-sans-serif, system-ui, sans-serif';
const text = {
  date: { size: 12.5, weight: 500, line: 18 },
  title: { size: 26, weight: 700, line: 33 },
  body: { size: 16, weight: 400, line: 25 },
} as const;
type TextKind = keyof typeof text;
const font = (kind: TextKind) => `${text[kind].weight} ${text[kind].size}px ${FONT}`;

const themes = {
  light: {
    window: '#ffffff',
    line: '#e5e5ea',
    border: 'rgb(0 0 0 / 0.14)',
    title: '#1d1d1f',
    body: '#1d1d1f',
    muted: '#8e8e93',
    placeholder: '#c4c4c9',
  },
  dark: {
    window: '#1e1e1f',
    line: '#38383a',
    border: 'rgb(255 255 255 / 0.16)',
    title: '#f5f5f7',
    body: '#e8e8ed',
    muted: '#98989d',
    placeholder: '#5c5c60',
  },
} as const;

interface Row {
  text: string;
  kind: TextKind;
  /** Vertical center of the line, in window units. */
  y: number;
}

export interface NoteLayout {
  /** Window height in window units; the width is fixed. */
  height: number;
  rows: Row[];
  /** Wrapped title and body lines, counted up to one past MAX_NOTE_LINES. */
  lines: number;
  placeholder: boolean;
}

let measuring: CanvasRenderingContext2D | null = null;
function measureContext() {
  measuring ??= document.createElement('canvas').getContext('2d');
  if (!measuring) throw new ImageProcessingError('there_is_not_enough_memory_to_process');
  return measuring;
}

function graphemes(word: string) {
  if (typeof Intl.Segmenter !== 'function') return Array.from(word);
  return Array.from(new Intl.Segmenter(undefined, { granularity: 'grapheme' }).segment(word)).map(
    (part) => part.segment,
  );
}

/**
 * Wraps text to the note width like a text editor: whole words where they fit, and a word wider
 * than a line split between characters. Stops after `limit` lines so huge pastes stay fast.
 */
function wrap(context: CanvasRenderingContext2D, value: string, limit: number) {
  const lines: string[] = [];
  const fits = (line: string) => context.measureText(line.trimEnd()).width <= TEXT_WIDTH;
  for (const paragraph of value.split('\n')) {
    let line = '';
    // Each piece is a word with the spaces after it; leading spaces stay with the first word.
    for (const word of paragraph.split(/(?<=\s)(?=\S)/)) {
      if (lines.length >= limit) return lines;
      if (fits(line + word)) {
        line += word;
        continue;
      }
      if (line) lines.push(line.trimEnd());
      line = '';
      if (fits(word)) {
        line = word;
        continue;
      }
      for (const character of graphemes(word)) {
        if (line && !fits(line + character)) {
          lines.push(line.trimEnd());
          line = '';
        }
        line += character;
      }
    }
    lines.push(line.trimEnd());
    if (lines.length >= limit) return lines;
  }
  return lines;
}

function clean(value: string) {
  return value.normalize('NFC').replace(/\r\n?/g, '\n').replace(/\t/g, '    ');
}

/** Wraps the note's text and places each line; needs the fonts loaded to measure correctly. */
export function noteLayout(content: NoteContent): NoteLayout {
  const context = measureContext();
  const rows: Row[] = [];
  let y = TOOLBAR + 30;
  const add = (kind: TextKind, lines: string[]) => {
    for (const line of lines) {
      rows.push({ text: line, kind, y: y + text[kind].line / 2 });
      y += text[kind].line;
    }
  };
  if (content.date) {
    add('date', [content.date]);
    y += 18;
  }
  const limit = MAX_NOTE_LINES + 1;
  const title = clean(content.title).replace(/\n/g, ' ').trim();
  const body = clean(content.body).replace(/\s+$/, '');
  context.font = font('title');
  const titleLines = title ? wrap(context, title, limit) : [];
  add('title', titleLines);
  if (title && body) y += 10;
  context.font = font('body');
  const bodyLines = body ? wrap(context, body, limit - titleLines.length) : [];
  add('body', bodyLines);
  return {
    // A short note still looks like a window rather than a strip.
    height: Math.max(Math.ceil(y + 44), Math.round(WINDOW_WIDTH * 0.62)),
    rows,
    lines: titleLines.length + bodyLines.length,
    placeholder: !!content.placeholder,
  };
}

/** Loads the font files for the characters in use, so measuring and drawing use Geist. */
export async function loadNoteFonts(content: NoteContent) {
  if (!document.fonts?.load) return;
  await Promise.all(
    (Object.keys(text) as TextKind[]).map((kind) =>
      document.fonts.load(font(kind), `${content.title}${content.body}${content.date}A`),
    ),
  ).catch(() => undefined);
}

export interface MockupLayout {
  width: number;
  height: number;
  /** The window inside the output, in output pixels. */
  x: number;
  y: number;
  windowWidth: number;
  windowHeight: number;
  /** Output pixels per window unit. */
  scale: number;
  /** Body text size in output pixels. */
  bodyPx: number;
}

export function mockupLayout(note: NoteLayout, style: MockupStyle): MockupLayout {
  const share = style.padding / 100;
  let width: number, height: number, scale: number;
  if (style.size) {
    ({ width, height } = style.size);
    const room = Math.min(width, height) * share;
    scale = Math.min((width - 2 * room) / WINDOW_WIDTH, (height - 2 * room) / note.height);
  } else {
    // Without a fixed size the padding is a share of the finished image's shorter side.
    scale = FIT_SCALE;
    const side = Math.min(WINDOW_WIDTH, note.height) * scale;
    const room = Math.round((side * share) / (1 - 2 * share));
    width = Math.round(WINDOW_WIDTH * scale) + 2 * room;
    height = Math.round(note.height * scale) + 2 * room;
  }
  const windowWidth = Math.round(WINDOW_WIDTH * scale);
  const windowHeight = Math.round(note.height * scale);
  return {
    width,
    height,
    x: Math.round((width - windowWidth) / 2),
    y: Math.round((height - windowHeight) / 2),
    windowWidth,
    windowHeight,
    scale,
    bodyPx: text.body.size * scale,
  };
}

/** Simple toolbar symbols in window units: text format, checklist and new note. */
function drawToolbar(context: CanvasRenderingContext2D, color: string) {
  context.fillStyle = color;
  context.strokeStyle = color;
  context.lineWidth = 1.6;
  context.lineCap = 'round';
  context.lineJoin = 'round';
  trafficLights.forEach((light, index) => {
    context.beginPath();
    context.arc(22 + index * 20, TOOLBAR / 2, 6, 0, Math.PI * 2);
    context.fillStyle = light;
    context.fill();
  });
  context.fillStyle = color;
  const right = WINDOW_WIDTH - 24;
  // New note: a square with a pencil across its corner.
  context.beginPath();
  context.moveTo(right - 8, TOOLBAR / 2 - 8);
  context.lineTo(right - 17, TOOLBAR / 2 - 8);
  context.arcTo(right - 19, TOOLBAR / 2 - 8, right - 19, TOOLBAR / 2 - 6, 2);
  context.lineTo(right - 19, TOOLBAR / 2 + 7);
  context.arcTo(right - 19, TOOLBAR / 2 + 9, right - 17, TOOLBAR / 2 + 9, 2);
  context.lineTo(right - 4, TOOLBAR / 2 + 9);
  context.arcTo(right - 2, TOOLBAR / 2 + 9, right - 2, TOOLBAR / 2 + 7, 2);
  context.lineTo(right - 2, TOOLBAR / 2 - 1);
  context.moveTo(right - 11, TOOLBAR / 2 + 2);
  context.lineTo(right + 1, TOOLBAR / 2 - 10);
  context.stroke();
  // Checklist: a ticked circle beside two lines.
  const list = right - 52;
  context.beginPath();
  context.arc(list, TOOLBAR / 2 - 4, 4, 0, Math.PI * 2);
  context.moveTo(list - 2, TOOLBAR / 2 - 4);
  context.lineTo(list - 0.5, TOOLBAR / 2 - 2.5);
  context.lineTo(list + 2, TOOLBAR / 2 - 6);
  context.moveTo(list + 8, TOOLBAR / 2 - 4);
  context.lineTo(list + 16, TOOLBAR / 2 - 4);
  context.moveTo(list - 4, TOOLBAR / 2 + 6);
  context.lineTo(list + 16, TOOLBAR / 2 + 6);
  context.stroke();
  // Text format.
  context.font = `600 15px ${FONT}`;
  context.textAlign = 'center';
  context.textBaseline = 'middle';
  context.fillText('Aa', right - 96, TOOLBAR / 2 + 1);
}

/**
 * Draws the finished mockup. `context` may be scaled down for a preview; all positions are in
 * output pixels. `fill` paints behind everything, for JPG.
 */
export function drawMockup(
  context: CanvasRenderingContext2D,
  note: NoteLayout,
  layout: MockupLayout,
  style: MockupStyle,
  fill?: string,
) {
  const { width, height, x, y, windowWidth, windowHeight, scale } = layout;
  const colors = themes[style.theme];
  context.clearRect(0, 0, width, height);
  if (fill) {
    context.fillStyle = fill;
    context.fillRect(0, 0, width, height);
  }
  drawBackground(context, width, height, style.background);
  const radius = RADIUS * scale;
  const window = { x, y, width: windowWidth, height: windowHeight, radius };
  drawWindowShadow(context, window, style.shadow, colors.window);

  context.save();
  roundedRect(context, x, y, windowWidth, windowHeight, radius);
  context.clip();
  context.fillStyle = colors.window;
  context.fillRect(x, y, windowWidth, windowHeight);
  context.translate(x, y);
  context.scale(windowWidth / WINDOW_WIDTH, windowHeight / note.height);
  context.fillStyle = colors.line;
  context.fillRect(0, TOOLBAR - 1, WINDOW_WIDTH, 1);
  drawToolbar(context, colors.muted);
  context.textBaseline = 'middle';
  for (const row of note.rows) {
    context.font = font(row.kind);
    context.textAlign = row.kind === 'date' ? 'center' : 'left';
    context.fillStyle =
      row.kind === 'date' ? colors.muted : note.placeholder ? colors.placeholder : colors[row.kind];
    context.fillText(row.text, row.kind === 'date' ? WINDOW_WIDTH / 2 : SIDE, row.y);
  }
  // A hairline edge, as macOS draws around windows.
  context.strokeStyle = colors.border;
  context.lineWidth = 1;
  roundedRect(context, 0.5, 0.5, WINDOW_WIDTH - 1, note.height - 1, RADIUS - 0.5);
  context.stroke();
  context.restore();
}

/** Renders the full-size mockup and encodes it. JPG gets white behind transparent areas. */
export async function exportMockup(
  content: NoteContent,
  style: MockupStyle,
  format: Extract<ImageFormat, 'image/png' | 'image/jpeg'>,
): Promise<Blob> {
  await loadNoteFonts(content);
  const note = noteLayout(content);
  const layout = mockupLayout(note, style);
  checkDimensions(layout.width, layout.height);
  const canvas = document.createElement('canvas');
  canvas.width = layout.width;
  canvas.height = layout.height;
  const context = canvas.getContext('2d');
  if (!context) {
    canvas.width = canvas.height = 0;
    throw new ImageProcessingError('there_is_not_enough_memory_to_process');
  }
  drawMockup(context, note, layout, style, format === 'image/jpeg' ? '#ffffff' : undefined);
  return encodeCanvas(canvas, format);
}

/** Formats a datetime-local value the way a notes app shows the date above a note. */
export function formatNoteDate(value: string, locale: string) {
  const date = new Date(value);
  if (!value || Number.isNaN(date.getTime())) return '';
  return new Intl.DateTimeFormat(locale, { dateStyle: 'long', timeStyle: 'short' }).format(date);
}
