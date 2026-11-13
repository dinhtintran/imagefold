import { useId, useState, type KeyboardEvent, type PointerEvent } from 'react';

interface Props {
  original: string;
  compressed: string | null;
  width: number;
  height: number;
  resultLabel?: 'Compressed' | 'Converted';
}

export default function ImagePreview({
  original,
  compressed,
  width,
  height,
  resultLabel = 'Compressed',
}: Props) {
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
      <div className="mb-4 flex items-center justify-between gap-3">
        <h3 className="text-sm font-medium">{compressed ? 'Compare images' : 'Preview'}</h3>
        {compressed && <span className="text-xs text-muted">Drag to compare</span>}
      </div>
      <div className="relative h-64 overflow-hidden rounded-xl border border-line bg-canvas sm:h-80">
        {compressed ? (
          <>
            <img
              src={compressed}
              alt={`${resultLabel} image preview`}
              width={width}
              height={height}
              draggable={false}
              className="absolute inset-0 size-full object-contain p-3"
            />
            <div
              className="absolute inset-0 bg-canvas"
              style={{ clipPath: `inset(0 ${100 - position}% 0 0)` }}
            >
              <img
                src={original}
                alt="Original image preview"
                width={width}
                height={height}
                draggable={false}
                className="size-full object-contain p-3"
              />
            </div>
            <div
              className="pointer-events-none absolute inset-x-3 top-3 flex justify-between gap-2"
              aria-hidden="true"
            >
              <span
                className={`rounded-md border border-line bg-surface px-2 py-1 text-xs font-medium ${position < 15 ? 'invisible' : ''}`}
              >
                Original
              </span>
              <span
                className={`rounded-md border border-line bg-surface px-2 py-1 text-xs font-medium ${position > 85 ? 'invisible' : ''}`}
              >
                {resultLabel}
              </span>
            </div>
            <div
              role="slider"
              tabIndex={0}
              aria-label="Image comparison"
              aria-orientation="horizontal"
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={position}
              aria-valuetext={`${position}% original, ${100 - position}% ${resultLabel.toLowerCase()}`}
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
              <span
                aria-hidden="true"
                className="pointer-events-none absolute inset-y-0 w-0.5 -translate-x-1/2 bg-accent"
                style={{ left: `${position}%` }}
              >
                <span className="absolute top-1/2 left-1/2 flex size-11 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border border-accent bg-surface text-accent shadow-lift">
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
            alt="Original image preview"
            width={width}
            height={height}
            className="size-full object-contain p-3"
          />
        )}
      </div>
      <figcaption id={helpId} className="mt-3 text-xs leading-6 text-muted">
        {compressed
          ? 'Drag left or right to compare. Use arrow keys for fine adjustments.'
          : `Your original image. A comparison will appear when ${resultLabel === 'Compressed' ? 'a smaller result' : 'the conversion'} is ready.`}{' '}
        Downloads keep the original dimensions.
      </figcaption>
    </figure>
  );
}
