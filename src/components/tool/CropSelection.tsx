import { useToolLocale } from '../../i18n/ToolLocale';
import {
  useRef,
  useId,
  useEffect,
  type KeyboardEvent,
  type PointerEvent,
  type ReactNode,
} from 'react';
import { adjustCrop, type CropRect, type CropRatio, type CropHandle } from '../../lib/image/crop';

interface Props {
  actions: ReactNode;
  info: ReactNode;
  url: string;
  width: number;
  height: number;
  crop: CropRect;
  ratio: CropRatio;
  disabled: boolean;
  onChange: (crop: CropRect) => void;
}

export default function CropSelection({
  actions,
  info,
  url,
  width,
  height,
  crop,
  ratio,
  disabled,
  onChange,
}: Props) {
  const { t } = useToolLocale();
  const handles: {
    handle: CropHandle;
    label: string;
    left: string;
    top: string;
    cursor: string;
  }[] = [
    { handle: 'nw', label: t('topLeft'), left: '0%', top: '0%', cursor: 'nwse-resize' },
    { handle: 'n', label: t('top'), left: '50%', top: '0%', cursor: 'ns-resize' },
    { handle: 'ne', label: t('topRight'), left: '100%', top: '0%', cursor: 'nesw-resize' },
    { handle: 'e', label: t('right'), left: '100%', top: '50%', cursor: 'ew-resize' },
    { handle: 'se', label: t('bottomRight'), left: '100%', top: '100%', cursor: 'nwse-resize' },
    { handle: 's', label: t('bottom'), left: '50%', top: '100%', cursor: 'ns-resize' },
    { handle: 'sw', label: t('bottomLeft'), left: '0%', top: '100%', cursor: 'nesw-resize' },
    { handle: 'w', label: t('left'), left: '0%', top: '50%', cursor: 'ew-resize' },
  ];
  const board = useRef<HTMLDivElement>(null);
  const drag = useRef<{
    id: number;
    x: number;
    y: number;
    crop: CropRect;
    handle: CropHandle;
  } | null>(null);
  const helpId = useId();
  useEffect(() => {
    drag.current = null;
  }, [url, width, height]);
  useEffect(() => {
    const element = board.current;
    if (!element) return;
    // touch-action alone is not honored by every mobile browser, notably in-app browsers.
    // Without this the page scrolls or zooms instead, and the drag ends with pointercancel.
    const holdTouch = (event: TouchEvent) => {
      if (drag.current || (event.target as Element).closest('[data-crop-control]'))
        event.preventDefault();
    };
    element.addEventListener('touchstart', holdTouch, { passive: false });
    element.addEventListener('touchmove', holdTouch, { passive: false });
    return () => {
      element.removeEventListener('touchstart', holdTouch);
      element.removeEventListener('touchmove', holdTouch);
    };
  }, []);

  function begin(event: PointerEvent<HTMLButtonElement>, handle: CropHandle) {
    if (disabled || event.button !== 0 || !event.isPrimary) return;
    const bounds = board.current?.getBoundingClientRect();
    if (!bounds?.width || !bounds.height) return;
    event.preventDefault();
    event.stopPropagation();
    event.currentTarget.focus({ preventScroll: true });
    event.currentTarget.setPointerCapture(event.pointerId);
    drag.current = {
      id: event.pointerId,
      x: event.clientX,
      y: event.clientY,
      crop,
      handle,
    };
  }
  function move(event: PointerEvent<HTMLButtonElement>) {
    const current = drag.current;
    if (!current || current.id !== event.pointerId || disabled) return;
    // Measured on every move: mobile toolbars resize the page during a drag.
    const bounds = board.current?.getBoundingClientRect();
    if (!bounds?.width || !bounds.height) return;
    onChange(
      adjustCrop(
        current.crop,
        current.handle,
        ((event.clientX - current.x) * width) / bounds.width,
        ((event.clientY - current.y) * height) / bounds.height,
        { width, height },
        ratio,
      ),
    );
  }
  function end(event: PointerEvent<HTMLButtonElement>) {
    if (drag.current?.id !== event.pointerId) return;
    drag.current = null;
    if (event.currentTarget.hasPointerCapture(event.pointerId))
      event.currentTarget.releasePointerCapture(event.pointerId);
  }
  function keyboard(event: KeyboardEvent<HTMLButtonElement>, handle: CropHandle) {
    const step = event.shiftKey ? 10 : 1;
    const delta =
      event.key === 'ArrowLeft'
        ? [-step, 0]
        : event.key === 'ArrowRight'
          ? [step, 0]
          : event.key === 'ArrowUp'
            ? [0, -step]
            : event.key === 'ArrowDown'
              ? [0, step]
              : null;
    if (!delta || disabled) return;
    event.preventDefault();
    onChange(adjustCrop(crop, handle, delta[0]!, delta[1]!, { width, height }, ratio));
  }
  return (
    <figure>
      <h3 className="mb-2 text-sm font-semibold">{t('selectYourCrop')}</h3>
      <div className="relative flex min-h-64 items-center justify-center overflow-hidden rounded-lg border border-line bg-checker p-6 pt-20">
        {actions}
        <div
          ref={board}
          role="group"
          aria-label={t('cropSelection')}
          className="relative shrink-0 select-none [-webkit-touch-callout:none]"
          style={{
            width: `min(100%, ${(420 * width) / height}px)`,
            aspectRatio: `${width} / ${height}`,
          }}
        >
          <img
            src={url}
            alt={t('originalImagePreview')}
            width={width}
            height={height}
            draggable={false}
            className="block size-full"
          />
          <div
            className="pointer-events-none absolute inset-0 bg-ink/45"
            style={{
              clipPath: `polygon(0% 0%, 0% 100%, ${(100 * crop.x) / width}% 100%, ${(100 * crop.x) / width}% ${(100 * crop.y) / height}%, ${(100 * (crop.x + crop.width)) / width}% ${(100 * crop.y) / height}%, ${(100 * (crop.x + crop.width)) / width}% ${(100 * (crop.y + crop.height)) / height}%, ${(100 * crop.x) / width}% ${(100 * (crop.y + crop.height)) / height}%, ${(100 * crop.x) / width}% 100%, 100% 100%, 100% 0%)`,
            }}
          />
          <div
            className="absolute border-2 border-surface outline-1 outline-accent"
            style={{
              left: `${(crop.x / width) * 100}%`,
              top: `${(crop.y / height) * 100}%`,
              width: `${(crop.width / width) * 100}%`,
              height: `${(crop.height / height) * 100}%`,
            }}
          >
            <button
              type="button"
              data-crop-move
              data-crop-control
              aria-label={t('moveCrop')}
              aria-describedby={helpId}
              disabled={disabled}
              className="absolute inset-0 size-full cursor-move touch-none focus-visible:outline-2 focus-visible:outline-accent"
              onPointerDown={(e) => begin(e, 'move')}
              onPointerMove={move}
              onPointerUp={end}
              onPointerCancel={end}
              onLostPointerCapture={() => {
                drag.current = null;
              }}
              onKeyDown={(e) => keyboard(e, 'move')}
            >
              <span
                aria-hidden="true"
                className="pointer-events-none absolute inset-x-0 top-1/3 border-t border-surface/60"
              />
              <span
                aria-hidden="true"
                className="pointer-events-none absolute inset-x-0 top-2/3 border-t border-surface/60"
              />
              <span
                aria-hidden="true"
                className="pointer-events-none absolute inset-y-0 left-1/3 border-l border-surface/60"
              />
              <span
                aria-hidden="true"
                className="pointer-events-none absolute inset-y-0 left-2/3 border-l border-surface/60"
              />
            </button>
            {handles.map((item) => (
              <button
                key={item.handle}
                type="button"
                data-crop-control
                aria-label={t('resizeHandle', { position: item.label })}
                aria-describedby={helpId}
                disabled={disabled}
                className="absolute flex size-11 -translate-x-1/2 -translate-y-1/2 touch-none items-center justify-center rounded-sm focus-visible:outline-2 focus-visible:outline-accent"
                style={{ left: item.left, top: item.top, cursor: item.cursor }}
                onPointerDown={(e) => begin(e, item.handle)}
                onPointerMove={move}
                onPointerUp={end}
                onPointerCancel={end}
                onLostPointerCapture={() => {
                  drag.current = null;
                }}
                onKeyDown={(e) => keyboard(e, item.handle)}
              >
                <span
                  aria-hidden="true"
                  className="size-3 rounded-sm border border-accent bg-surface"
                />
              </button>
            ))}
          </div>
        </div>
      </div>
      <figcaption className="mt-3">
        {info}
        <p id={helpId} className="mt-1 text-xs leading-5 text-muted">
          {' '}
          {t('dragToCropArrowKeys1PxShift')}{' '}
        </p>
      </figcaption>
    </figure>
  );
}
