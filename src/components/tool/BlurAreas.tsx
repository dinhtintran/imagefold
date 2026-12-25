import { useToolLocale } from '../../i18n/ToolLocale';
import {
  useEffect,
  useId,
  useRef,
  type KeyboardEvent,
  type PointerEvent,
  type ReactNode,
} from 'react';
import { adjustCrop, type CropHandle, type CropRect } from '../../lib/image/crop';
import { hideAreas, type HideSettings } from '../../lib/image/blur';
import type { LoadedImage } from '../../lib/image/image';

export interface BlurArea extends CropRect {
  id: number;
}

interface Props {
  actions: ReactNode;
  info: ReactNode;
  image: LoadedImage;
  areas: BlurArea[];
  selected: number | null;
  settings: HideSettings;
  disabled: boolean;
  onSelect: (id: number) => void;
  /** Adds an area drawn with the mouse; returns its id, or null when no more can be added. */
  onAdd: (rect: CropRect) => number | null;
  onChange: (id: number, rect: CropRect) => void;
  onRemove: (id: number) => void;
}

const PREVIEW_EDGE = 1200;
// Mouse travel on the image before a new area is drawn, so a click does not leave a dot.
const DRAW_DISTANCE = 6;
// Handles sit slightly outside the corners, which keeps small areas easy to grab and move.
const HANDLE_OFFSET = 10;

type Drag =
  | {
      kind: 'adjust';
      id: number;
      handle: CropHandle;
      pointer: number;
      x: number;
      y: number;
      rect: CropRect;
    }
  | { kind: 'draw'; id: number | null; pointer: number; x: number; y: number };

/** The image with the effect applied, and boxes to place, move and resize the hidden areas. */
export default function BlurAreas({
  actions,
  info,
  image,
  areas,
  selected,
  settings,
  disabled,
  onSelect,
  onAdd,
  onChange,
  onRemove,
}: Props) {
  const { t } = useToolLocale();
  const { width, height } = image;
  const helpId = useId();
  const board = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const base = useRef<HTMLCanvasElement | null>(null);
  const drag = useRef<Drag | null>(null);
  const handles = [
    { handle: 'nw', label: t('topLeft'), left: 0, top: 0, cursor: 'nwse-resize' },
    { handle: 'ne', label: t('topRight'), left: 1, top: 0, cursor: 'nesw-resize' },
    { handle: 'se', label: t('bottomRight'), left: 1, top: 1, cursor: 'nwse-resize' },
    { handle: 'sw', label: t('bottomLeft'), left: 0, top: 1, cursor: 'nesw-resize' },
  ] as const;

  // A smaller copy of the image, drawn once, keeps the preview quick while an area is dragged.
  useEffect(() => {
    const scale = Math.min(1, PREVIEW_EDGE / Math.max(width, height));
    const copy = document.createElement('canvas');
    copy.width = Math.max(1, Math.round(width * scale));
    copy.height = Math.max(1, Math.round(height * scale));
    const context = copy.getContext('2d');
    if (context) {
      context.imageSmoothingQuality = 'high';
      context.drawImage(image.bitmap, 0, 0, copy.width, copy.height);
    }
    base.current = copy;
    drag.current = null;
    return () => {
      copy.width = copy.height = 0;
      base.current = null;
    };
  }, [image, width, height]);

  useEffect(() => {
    const element = canvas.current;
    const source = base.current;
    if (!element || !source) return;
    element.width = source.width;
    element.height = source.height;
    const context = element.getContext('2d');
    if (!context) return;
    context.drawImage(source, 0, 0);
    const x = source.width / width;
    const y = source.height / height;
    const scaled = areas.map((area) => {
      const left = Math.round(area.x * x);
      const top = Math.round(area.y * y);
      return {
        x: Math.min(left, source.width - 1),
        y: Math.min(top, source.height - 1),
        width: Math.max(1, Math.round((area.x + area.width) * x) - left),
        height: Math.max(1, Math.round((area.y + area.height) * y) - top),
      };
    });
    hideAreas(context, scaled, settings);
  }, [image, width, height, areas, settings]);

  // As in the cropper: some mobile browsers ignore `touch-action` and would scroll instead.
  useEffect(() => {
    const element = board.current;
    if (!element) return;
    const holdTouch = (event: TouchEvent) => {
      if (drag.current || (event.target as Element).closest('[data-area-control]'))
        event.preventDefault();
    };
    element.addEventListener('touchstart', holdTouch, { passive: false });
    element.addEventListener('touchmove', holdTouch, { passive: false });
    return () => {
      element.removeEventListener('touchstart', holdTouch);
      element.removeEventListener('touchmove', holdTouch);
    };
  }, []);

  /** Pointer position in image pixels, kept inside the image. */
  function toImage(event: PointerEvent) {
    const bounds = board.current!.getBoundingClientRect();
    const inside = (value: number, max: number) => Math.max(0, Math.min(max, value));
    return {
      x: inside(((event.clientX - bounds.left) * width) / bounds.width, width),
      y: inside(((event.clientY - bounds.top) * height) / bounds.height, height),
    };
  }
  function start(event: PointerEvent<HTMLElement>, area?: BlurArea, handle: CropHandle = 'move') {
    if (disabled || event.button !== 0 || !event.isPrimary) return;
    // A finger on the picture scrolls the page; new areas are added with the button there.
    if (!area && event.pointerType === 'touch') return;
    event.preventDefault();
    event.stopPropagation();
    event.currentTarget.setPointerCapture(event.pointerId);
    const from = { pointer: event.pointerId, x: event.clientX, y: event.clientY };
    if (!area) {
      drag.current = { kind: 'draw', id: null, ...from };
      return;
    }
    event.currentTarget.focus({ preventScroll: true });
    onSelect(area.id);
    drag.current = { kind: 'adjust', id: area.id, handle, rect: area, ...from };
  }
  function move(event: PointerEvent<HTMLElement>) {
    const current = drag.current;
    const bounds = board.current?.getBoundingClientRect();
    if (!current || current.pointer !== event.pointerId || disabled || !bounds?.width) return;
    const dx = event.clientX - current.x;
    const dy = event.clientY - current.y;
    if (current.kind === 'adjust') {
      const toX = width / bounds.width;
      const toY = height / bounds.height;
      onChange(
        current.id,
        adjustCrop(current.rect, current.handle, dx * toX, dy * toY, { width, height }, 'free'),
      );
      return;
    }
    if (current.id === null && Math.hypot(dx, dy) < DRAW_DISTANCE) return;
    const end = toImage(event);
    const from = toImage({ clientX: current.x, clientY: current.y } as PointerEvent);
    const x = Math.floor(Math.min(from.x, end.x));
    const y = Math.floor(Math.min(from.y, end.y));
    const rect = {
      x: Math.min(x, width - 1),
      y: Math.min(y, height - 1),
      width: Math.max(1, Math.ceil(Math.max(from.x, end.x)) - x),
      height: Math.max(1, Math.ceil(Math.max(from.y, end.y)) - y),
    };
    if (current.id !== null) onChange(current.id, rect);
    else {
      current.id = onAdd(rect);
      if (current.id === null) drag.current = null;
    }
  }
  function stop(event: PointerEvent<HTMLElement>) {
    if (drag.current?.pointer === event.pointerId) drag.current = null;
  }
  function keyboard(event: KeyboardEvent, area: BlurArea, handle: CropHandle = 'move') {
    if (disabled) return;
    if (handle === 'move' && (event.key === 'Delete' || event.key === 'Backspace')) {
      event.preventDefault();
      onRemove(area.id);
      return;
    }
    // Steps follow the image size: single pixels would take hundreds of presses on a photo.
    const step = Math.max(1, Math.round(Math.max(width, height) / 400)) * (event.shiftKey ? 10 : 1);
    const delta = {
      ArrowLeft: [-step, 0],
      ArrowRight: [step, 0],
      ArrowUp: [0, -step],
      ArrowDown: [0, step],
    }[event.key];
    if (!delta) return;
    event.preventDefault();
    onChange(area.id, adjustCrop(area, handle, delta[0]!, delta[1]!, { width, height }, 'free'));
  }

  // Small areas stay above large ones, so an area inside another can still be picked.
  const bySize = [...areas].sort((a, b) => b.width * b.height - a.width * a.height);
  return (
    <figure>
      <h3 className="mb-2 text-sm font-semibold">{t('blurChooseAreas')}</h3>
      <div className="relative flex min-h-64 items-center justify-center overflow-hidden rounded-lg border border-line bg-checker p-6 pt-20">
        {actions}
        <div
          ref={board}
          role="group"
          aria-label={t('blurBoard')}
          className={`relative shrink-0 select-none [-webkit-touch-callout:none] ${disabled ? '' : 'cursor-crosshair'}`}
          style={{
            width: `min(100%, ${(460 * width) / height}px)`,
            aspectRatio: `${width} / ${height}`,
          }}
          onPointerDown={(event) => start(event)}
          onPointerMove={move}
          onPointerUp={stop}
          onPointerCancel={stop}
        >
          <canvas
            ref={canvas}
            role="img"
            aria-label={t('blurPreview', { count: areas.length })}
            className="block size-full"
          />
          {areas.map((area, index) => {
            const active = area.id === selected;
            const drags = (handle: CropHandle) => ({
              onPointerDown: (event: PointerEvent<HTMLElement>) => start(event, area, handle),
              onPointerMove: move,
              onPointerUp: stop,
              onPointerCancel: stop,
              onKeyDown: (event: KeyboardEvent) => keyboard(event, area, handle),
            });
            return (
              <div
                key={area.id}
                data-blur-area
                className={`absolute border-2 outline-1 ${active ? 'border-surface outline-accent' : 'border-surface/70 outline-ink/50'}`}
                style={{
                  left: `${(area.x / width) * 100}%`,
                  top: `${(area.y / height) * 100}%`,
                  width: `${(area.width / width) * 100}%`,
                  height: `${(area.height / height) * 100}%`,
                  zIndex: bySize.indexOf(area) + 1,
                }}
              >
                <button
                  type="button"
                  data-area-control
                  aria-label={t('blurArea', { number: index + 1 })}
                  aria-pressed={active}
                  aria-describedby={helpId}
                  disabled={disabled}
                  className="absolute inset-0 size-full cursor-move touch-none focus-visible:outline-2 focus-visible:outline-accent"
                  onFocus={() => onSelect(area.id)}
                  {...drags('move')}
                />
                {active &&
                  handles.map((item) => {
                    const shiftX = item.left ? HANDLE_OFFSET : -HANDLE_OFFSET;
                    const shiftY = item.top ? HANDLE_OFFSET : -HANDLE_OFFSET;
                    return (
                      <button
                        key={item.handle}
                        type="button"
                        data-area-control
                        aria-label={t('resizeHandle', { position: item.label })}
                        aria-describedby={helpId}
                        disabled={disabled}
                        className="absolute flex size-11 -translate-x-1/2 -translate-y-1/2 touch-none items-center justify-center rounded-sm focus-visible:outline-2 focus-visible:outline-accent"
                        style={{
                          left: `calc(${item.left * 100}% + ${shiftX}px)`,
                          top: `calc(${item.top * 100}% + ${shiftY}px)`,
                          cursor: item.cursor,
                        }}
                        {...drags(item.handle)}
                      >
                        <span
                          aria-hidden="true"
                          className="size-3 rounded-sm border border-accent bg-surface"
                          style={{ transform: `translate(${-shiftX}px, ${-shiftY}px)` }}
                        />
                      </button>
                    );
                  })}
              </div>
            );
          })}
        </div>
      </div>
      <figcaption className="mt-3">
        {info}
        <p id={helpId} className="mt-1 text-xs leading-5 text-muted">
          {t('blurBoardHelp')}
        </p>
      </figcaption>
    </figure>
  );
}
