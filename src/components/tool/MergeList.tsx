import { useToolLocale } from '../../i18n/ToolLocale';
import { useEffect, useRef } from 'react';
import type { ImageFormat } from '../../lib/image/image';

export interface MergeItem {
  id: number;
  file: File;
  width: number;
  height: number;
  format: ImageFormat;
  /** Small preview; the file itself is decoded again only when saving. */
  url: string;
}

interface Props {
  items: MergeItem[];
  disabled: boolean;
  onMove: (index: number, by: -1 | 1) => void;
  onRemove: (index: number) => void;
}

const iconButton =
  'flex size-11 shrink-0 items-center justify-center rounded-md text-muted transition-colors hover:bg-accent-soft hover:text-accent disabled:pointer-events-none disabled:opacity-30';

/** The images in the order they are merged, with buttons to reorder or remove them. */
export default function MergeList({ items, disabled, onMove, onRemove }: Props) {
  const { t, locale } = useToolLocale();
  const list = useRef<HTMLOListElement>(null);
  const moved = useRef<{ id: number; by: -1 | 1 } | null>(null);
  // Reordering moves the row in the page, which drops keyboard focus from its button.
  useEffect(() => {
    const last = moved.current;
    if (!last) return;
    moved.current = null;
    const button = (by: number) =>
      list.current?.querySelector<HTMLButtonElement>(`[data-move="${last.id}:${by}"]:enabled`);
    (button(last.by) ?? button(-last.by))?.focus({ preventScroll: true });
  }, [items]);

  return (
    <ol
      ref={list}
      aria-label={t('mergeOrder')}
      className="mt-4 divide-y divide-line border-y border-line"
    >
      {items.map((item, index) => {
        const name = item.file.name;
        const arrow = (by: -1 | 1) => (
          <button
            type="button"
            data-move={`${item.id}:${by}`}
            aria-label={by < 0 ? t('mergeMoveEarlier', { name }) : t('mergeMoveLater', { name })}
            disabled={disabled || index + by < 0 || index + by >= items.length}
            className={iconButton}
            onClick={() => {
              moved.current = { id: item.id, by };
              onMove(index, by);
            }}
          >
            <Icon path={by < 0 ? 'm6 15 6-6 6 6' : 'm6 9 6 6 6-6'} />
          </button>
        );
        return (
          <li key={item.id} className="flex items-center gap-2 py-1.5 text-sm">
            <span className="hidden w-5 shrink-0 text-center font-mono text-xs text-muted sm:block">
              {index + 1}
            </span>
            <img
              src={item.url}
              alt=""
              className="size-10 shrink-0 rounded-md border border-line bg-checker object-contain"
            />
            <span className="min-w-0 flex-1">
              <span className="block truncate font-medium" title={name}>
                {name}
              </span>
              <span className="block truncate font-mono text-xs text-muted">
                {t('formatConvertOutputSize', {
                  width: item.width.toLocaleString(locale),
                  height: item.height.toLocaleString(locale),
                })}
              </span>
            </span>
            <span className="flex shrink-0">
              {arrow(-1)}
              {arrow(1)}
              <button
                type="button"
                aria-label={t('mergeRemove', { name })}
                disabled={disabled}
                className={iconButton}
                onClick={() => onRemove(index)}
              >
                <Icon path="m6 6 12 12M18 6 6 18" />
              </button>
            </span>
          </li>
        );
      })}
    </ol>
  );
}

function Icon({ path }: { path: string }) {
  return (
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
      <path d={path} />
    </svg>
  );
}
