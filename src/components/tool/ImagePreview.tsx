import { useToolLocale } from '../../i18n/ToolLocale';
import {
  useEffect,
  useId,
  useRef,
  useState,
  type KeyboardEvent,
  type PointerEvent,
  type ReactNode,
} from 'react';

// Finger travel before a touch counts as a drag or a page scroll.
const TOUCH_DECISION_DISTANCE = 8;

interface Props {
  actions: ReactNode;
  info: ReactNode;
  original: string;
  compressed: string | null;
  width: number;
  height: number;
  resultLabel?: 'Compressed' | 'Converted' | 'Processed';
}

export default function ImagePreview({
  actions,
  info,
  original,
  compressed,
  width,
  height,
  resultLabel = 'Compressed',
}: Props) {
  const { t, locale } = useToolLocale();
  const label =
    resultLabel === 'Compressed'
      ? t('compressed')
      : resultLabel === 'Converted'
        ? t('converted')
        : t('processed');
  const helpId = useId();
  const [position, setPosition] = useState(50);
  const slider = useRef<HTMLDivElement>(null);
  const hasComparison = !!compressed;

  function placeDivider(element: HTMLElement, clientX: number) {
    const bounds = element.getBoundingClientRect();
    if (!bounds.width) return;
    setPosition(
      Math.max(0, Math.min(100, Math.round(((clientX - bounds.left) / bounds.width) * 100))),
    );
  }

  function moveDivider(event: PointerEvent<HTMLDivElement>) {
    placeDivider(event.currentTarget, event.clientX);
  }

  // Fingers are handled with touch events rather than pointer events. Phone browsers,
  // in-app browsers in particular, may ignore touch-action and turn a drag that drifts
  // a little downwards into a page scroll, which cancels the pointer. A non-passive
  // touchmove listener can refuse that scroll. A drag from the divider always moves it;
  // elsewhere a mostly sideways drag moves it, a clearly vertical one scrolls the page,
  // and a tap jumps the divider there.
  useEffect(() => {
    const element = slider.current;
    if (!element) return;
    let touch: { id: number; x: number; y: number; dragging: boolean | null } | null = null;
    const find = (list: TouchList) =>
      touch ? Array.from(list).find((item) => item.identifier === touch!.id) : undefined;
    const start = (event: TouchEvent) => {
      const point = event.changedTouches[0];
      if (touch || event.touches.length > 1 || !point) {
        touch = null;
        return;
      }
      const onHandle = !!(event.target as Element).closest('[data-comparison-handle]');
      touch = {
        id: point.identifier,
        x: point.clientX,
        y: point.clientY,
        dragging: onHandle || null,
      };
      element.focus({ preventScroll: true });
      if (onHandle) event.preventDefault();
    };
    const move = (event: TouchEvent) => {
      const point = find(event.changedTouches);
      if (!touch || !point) return;
      if (touch.dragging === null) {
        const dx = Math.abs(point.clientX - touch.x);
        const dy = Math.abs(point.clientY - touch.y);
        if (dx + dy < TOUCH_DECISION_DISTANCE) return;
        // Too late to refuse once the browser has started scrolling.
        if (dy > dx * 1.5 || !event.cancelable) {
          touch = null;
          return;
        }
        touch.dragging = true;
      }
      if (event.cancelable) event.preventDefault();
      placeDivider(element, point.clientX);
    };
    const end = (event: TouchEvent) => {
      const point = find(event.changedTouches);
      if (!touch || !point) return;
      if (event.type === 'touchend') placeDivider(element, point.clientX);
      touch = null;
    };
    element.addEventListener('touchstart', start, { passive: false });
    element.addEventListener('touchmove', move, { passive: false });
    element.addEventListener('touchend', end);
    element.addEventListener('touchcancel', end);
    return () => {
      element.removeEventListener('touchstart', start);
      element.removeEventListener('touchmove', move);
      element.removeEventListener('touchend', end);
      element.removeEventListener('touchcancel', end);
    };
  }, [hasComparison]);

  function moveWithKeyboard(event: KeyboardEvent<HTMLDivElement>) {
    const step = event.shiftKey ? 10 : 1;
    let next: number;
    switch (event.key) {
      case 'ArrowLeft':
      case 'ArrowDown':
        next = position - step;
        break;
      case 'ArrowRight':
      case 'ArrowUp':
        next = position + step;
        break;
      case 'Home':
        next = 0;
        break;
      case 'End':
        next = 100;
        break;
      default:
        return;
    }
    event.preventDefault();
    setPosition(Math.max(0, Math.min(100, next)));
  }

  return (
    <figure>
      <div className="mb-2 flex items-center justify-between gap-3">
        <h3 className="text-sm font-semibold">{compressed ? t('compareImages') : t('preview')}</h3>
        {compressed && <span className="text-xs text-muted">{t('dragToCompare')}</span>}
      </div>
      <div className="relative h-64 overflow-hidden rounded-lg border border-line bg-checker sm:h-80">
        {actions}
        {compressed ? (
          <>
            <img
              src={compressed}
              alt={t('resultImagePreview', { label })}
              width={width}
              height={height}
              draggable={false}
              className="absolute inset-0 size-full object-contain p-3"
            />
            <div
              className="absolute inset-0 bg-checker"
              style={{ clipPath: `inset(0 ${100 - position}% 0 0)` }}
            >
              <img
                src={original}
                alt={t('originalImagePreview')}
                width={width}
                height={height}
                draggable={false}
                className="size-full object-contain p-3"
              />
            </div>
            <div
              className="pointer-events-none absolute inset-x-3 bottom-3 flex justify-between gap-2"
              aria-hidden="true"
            >
              <span
                className={`rounded border border-line bg-surface px-2 py-0.5 font-mono text-[11px] font-medium ${position < 15 ? 'invisible' : ''}`}
              >
                {' '}
                {t('original')}{' '}
              </span>
              <span
                className={`rounded border border-line bg-surface px-2 py-0.5 font-mono text-[11px] font-medium ${position > 85 ? 'invisible' : ''}`}
              >
                {label}
              </span>
            </div>
            <div
              role="slider"
              tabIndex={0}
              aria-label={t('imageComparison')}
              aria-orientation="horizontal"
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={position}
              aria-valuetext={t('comparisonValue', {
                original: position,
                processed: 100 - position,
                label: label.toLocaleLowerCase(locale),
              })}
              aria-describedby={helpId}
              ref={slider}
              className="absolute inset-0 cursor-ew-resize touch-pan-y select-none focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-accent"
              onPointerDown={(event) => {
                // Touch is handled by the touch listeners above.
                if (event.pointerType === 'touch' || event.button !== 0 || !event.isPrimary) return;
                event.currentTarget.focus({ preventScroll: true });
                event.currentTarget.setPointerCapture(event.pointerId);
                moveDivider(event);
              }}
              onPointerMove={(event) => {
                // A touch has implicit capture, so it would pass the check below.
                if (event.pointerType === 'touch') return;
                if (event.currentTarget.hasPointerCapture(event.pointerId)) moveDivider(event);
              }}
              onPointerUp={(event) => {
                if (event.currentTarget.hasPointerCapture(event.pointerId))
                  event.currentTarget.releasePointerCapture(event.pointerId);
              }}
              onKeyDown={moveWithKeyboard}
            >
              {/* A strip around the divider where a drag never scrolls the page. */}
              <span
                aria-hidden="true"
                data-comparison-handle
                data-testid="comparison-handle"
                className="absolute inset-y-0 w-14 -translate-x-1/2 touch-none"
                style={{ left: `${position}%` }}
              >
                <span className="pointer-events-none absolute inset-y-0 left-1/2 w-0.5 -translate-x-1/2 bg-surface shadow-[0_0_0_1px_rgb(17_26_46/0.3)]" />
                <span className="pointer-events-none absolute top-1/2 left-1/2 flex size-11 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border border-ink bg-ink text-surface shadow-lift">
                  <svg
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.75"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    className="size-5"
                  >
                    <path d="m8 8-4 4 4 4m8-8 4 4-4 4M12 5v14" />
                  </svg>
                </span>
              </span>
            </div>
          </>
        ) : (
          <img
            src={original}
            alt={t('originalImagePreview')}
            width={width}
            height={height}
            className="size-full object-contain p-3"
          />
        )}
      </div>
      <figcaption className="mt-3">
        {info}
        <p id={helpId} className="sr-only">
          {' '}
          {t('dragLeftOrRightToCompareUseArrow')}{' '}
        </p>
      </figcaption>
    </figure>
  );
}
