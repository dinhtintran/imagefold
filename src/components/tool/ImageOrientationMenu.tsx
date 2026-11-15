import { useToolLocale } from '../../i18n/ToolLocale';
import { useEffect, useId, useRef, useState } from 'react';
import { hasRotation, originalRotation, turnImage, type Rotation } from '../../lib/image/rotate';

export interface ImageOrientationControl {
  value: Rotation;
  onChange: (rotation: Rotation) => void;
  disabled: boolean;
  notice?: string;
}

export default function ImageOrientationMenu({
  value,
  onChange,
  disabled,
}: ImageOrientationControl) {
  const { t } = useToolLocale();
  const id = useId();
  const button = useRef<HTMLButtonElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  const openingGeometry = useRef({ top: 0, left: 0, width: 0, height: 0 });
  const [open, setOpen] = useState(false);
  const [position, setPosition] = useState({ top: 0, left: 0 });
  useEffect(() => {
    const dismiss = (event: Event) => {
      if (!panel.current?.matches(':popover-open')) return;
      if (event.target instanceof Node && panel.current?.contains(event.target)) return;
      const bounds = button.current?.getBoundingClientRect();
      const initial = openingGeometry.current;
      // Focus can queue scroll/resize notifications that arrive after opening.
      // Only dismiss when the anchor or viewport has actually moved.
      if (
        bounds &&
        Math.abs(bounds.top - initial.top) < 0.5 &&
        Math.abs(bounds.left - initial.left) < 0.5 &&
        window.innerWidth === initial.width &&
        window.innerHeight === initial.height
      )
        return;
      if (panel.current?.matches(':popover-open')) panel.current.hidePopover();
    };
    window.addEventListener('scroll', dismiss, true);
    window.addEventListener('resize', dismiss);
    return () => {
      window.removeEventListener('scroll', dismiss, true);
      window.removeEventListener('resize', dismiss);
    };
  }, []);
  function choose(next: Rotation) {
    panel.current?.hidePopover();
    button.current?.focus({ preventScroll: true });
    onChange(next);
  }
  return (
    <>
      <button
        ref={button}
        type="button"
        data-input-rotation
        aria-label={t('rotateImage')}
        popoverTarget={id}
        disabled={disabled}
        className="group relative flex size-11 items-center justify-center rounded-md text-muted hover:bg-accent-soft hover:text-accent disabled:cursor-wait disabled:opacity-40"
        onClick={() => {
          const bounds = button.current!.getBoundingClientRect();
          openingGeometry.current = {
            top: bounds.top,
            left: bounds.left,
            width: window.innerWidth,
            height: window.innerHeight,
          };
          setPosition({
            top: Math.max(8, Math.min(window.innerHeight - 280, bounds.bottom + 8)),
            left: Math.max(8, Math.min(window.innerWidth - 232, bounds.right - 224)),
          });
        }}
      >
        <svg
          className="size-5"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.75"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          <path d="M21 10a9 9 0 1 0-2 8m2-14v6h-6" />
        </svg>
        <span
          aria-hidden="true"
          className={`${open ? 'hidden' : ''} pointer-events-none absolute top-full right-0 mt-2 w-max rounded-md bg-ink px-2 py-1 text-xs font-medium text-surface opacity-0 group-hover:opacity-100 group-focus-visible:opacity-100`}
        >
          {' '}
          {t('rotateFlip')}{' '}
        </span>
      </button>
      <div
        ref={panel}
        id={id}
        popover="auto"
        role="group"
        aria-label={t('rotateAndFlipInput')}
        onToggle={(event) => setOpen(event.newState === 'open')}
        style={position}
        className="fixed m-0 max-h-[calc(100dvh-16px)] w-56 overflow-y-auto rounded-xl border border-line bg-surface p-2 text-ink shadow-lift"
      >
        <p className="px-2 py-1 text-xs font-semibold text-muted">{t('rotateFlipInput')}</p>
        {[
          { label: t('rotateLeft90'), action: () => choose(turnImage(value, -1)) },
          { label: t('rotateRight90'), action: () => choose(turnImage(value, 1)) },
          {
            label: t('flipHorizontally'),
            action: () => choose({ ...value, horizontal: !value.horizontal }),
          },
          {
            label: t('flipVertically'),
            action: () => choose({ ...value, vertical: !value.vertical }),
          },
          {
            label: t('restoreOrientation'),
            action: () => choose(originalRotation),
            disabled: !hasRotation(value),
          },
        ].map((item) => (
          <button
            key={item.label}
            type="button"
            disabled={disabled || item.disabled}
            onClick={item.action}
            className="flex min-h-11 w-full items-center rounded-lg px-3 text-left text-sm hover:bg-accent-soft focus-visible:bg-accent-soft disabled:opacity-40"
          >
            {item.label}
          </button>
        ))}
      </div>
    </>
  );
}
