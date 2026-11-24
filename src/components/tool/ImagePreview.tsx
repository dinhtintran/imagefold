import { useToolLocale } from '../../i18n/ToolLocale';
import { useId, useState, type KeyboardEvent, type PointerEvent, type ReactNode } from 'react';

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

  function moveDivider(event: PointerEvent<HTMLDivElement>) {
    const bounds = event.currentTarget.getBoundingClientRect();
    if (!bounds.width) return;
    setPosition(
      Math.max(0, Math.min(100, Math.round(((event.clientX - bounds.left) / bounds.width) * 100))),
    );
  }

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
              className="absolute inset-0 cursor-ew-resize touch-pan-y select-none focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-accent"
              onPointerDown={(event) => {
                if (event.button !== 0 || !event.isPrimary) return;
                event.currentTarget.focus({ preventScroll: true });
                event.currentTarget.setPointerCapture(event.pointerId);
                moveDivider(event);
              }}
              onPointerMove={(event) => {
                if (event.currentTarget.hasPointerCapture(event.pointerId)) moveDivider(event);
              }}
              onPointerUp={(event) => {
                if (event.currentTarget.hasPointerCapture(event.pointerId))
                  event.currentTarget.releasePointerCapture(event.pointerId);
              }}
              onKeyDown={moveWithKeyboard}
            >
              {/* On phones a thumb rarely moves perfectly sideways, and pan-y lets the browser
                  claim a slightly vertical drag as a page scroll. A strip around the divider
                  turns scrolling off so a drag that starts there always moves it; the rest of
                  the image still scrolls the page. */}
              <span
                aria-hidden="true"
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
