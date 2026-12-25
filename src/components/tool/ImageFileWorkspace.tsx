import { useToolLocale } from '../../i18n/ToolLocale';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import ImageOrientationMenu, { type ImageOrientationControl } from './ImageOrientationMenu';
import { hasRotation } from '../../lib/image/rotate';

interface Props {
  selected: { name: string; details: string } | null;
  reading: boolean;
  /** `append` is true when the files are added to the current ones instead of replacing them. */
  onFiles: (files: File[], append: boolean) => void;
  onReset: () => void;
  orientation?: ImageOrientationControl;
  /** File input filter and the matching hint; default to the JPG, PNG and WebP tools. */
  accept?: string;
  formatsHint?: string;
  /**
   * Lets the picker select several images and states the limit. With `dropAppends`, images
   * dropped onto a filled workspace are added to the ones already there.
   */
  multiple?: { hint: string; dropAppends?: boolean };
  /**
   * The tool shows its controls before an image is chosen and places the select prompt (the
   * fourth render argument) inside its own preview instead of the full-width drop zone.
   */
  promptInPreview?: boolean;
  children: (
    imageActions: ReactNode,
    imageInfo: ReactNode,
    pickMore: () => void,
    prompt: ReactNode,
  ) => ReactNode;
}

export const secondaryButton =
  'border-line bg-surface text-ink hover:border-ink inline-flex min-h-11 items-center justify-center rounded-lg border px-4 text-sm font-medium transition-colors disabled:cursor-wait disabled:opacity-50';
export const primaryButton =
  'bg-accent text-surface hover:bg-accent-strong inline-flex min-h-12 items-center justify-center gap-2 rounded-lg px-6 text-sm font-semibold transition-colors disabled:cursor-wait disabled:opacity-40 disabled:hover:bg-accent';

export default function ImageFileWorkspace({
  selected,
  reading,
  onFiles,
  onReset,
  orientation,
  accept = 'image/jpeg,image/png,image/webp,.jpg,.jpeg,.png,.webp',
  formatsHint,
  multiple,
  promptInPreview = false,
  children,
}: Props) {
  const { t } = useToolLocale();
  const input = useRef<HTMLInputElement>(null);
  const workspace = useRef<HTMLDivElement>(null);
  const previousOrientation = useRef(orientation?.value);
  const restoreOrientationFocus = useRef(false);
  const selectButton = useRef<HTMLButtonElement>(null);
  const dragDepth = useRef(0);
  const appending = useRef(false);
  function pick(append: boolean) {
    appending.current = append;
    input.current?.click();
  }
  const [isDragging, setIsDragging] = useState(false);
  const [interactive, setInteractive] = useState(false);
  useEffect(() => setInteractive(true), []);
  useEffect(() => {
    if (selected && previousOrientation.current !== orientation?.value)
      restoreOrientationFocus.current = true;
    previousOrientation.current = orientation?.value;
    if (!selected) restoreOrientationFocus.current = false;
    // A disabled trigger cannot receive focus while the rotated input is being prepared.
    if (!restoreOrientationFocus.current || reading || orientation?.disabled) return;
    const frame = requestAnimationFrame(() => {
      restoreOrientationFocus.current = false;
      const trigger = workspace.current?.querySelector<HTMLButtonElement>(
        'button[data-input-rotation]',
      );
      const active = document.activeElement;
      // Respect someone already typing or opening another control after the rotation.
      // Compressor may have focused its automatic download while finishing this operation.
      if (
        active &&
        active !== document.body &&
        active !== trigger &&
        !(active instanceof HTMLAnchorElement && active.hasAttribute('download'))
      )
        return;
      trigger?.focus({ preventScroll: true });
    });
    return () => cancelAnimationFrame(frame);
  }, [orientation?.value, orientation?.disabled, selected, reading]);

  const prompt = (
    <>
      <button
        ref={selectButton}
        type="button"
        className={`${primaryButton} min-h-14 gap-3 px-8 text-base`}
        onClick={() => pick(false)}
        disabled={reading || !interactive}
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
          <path d="M12 16V3m-5 5 5-5 5 5M4 16v5h16v-5" />
        </svg>{' '}
        {multiple ? t('selectImages') : t('selectImage')}{' '}
      </button>
      <p className="mt-4 text-sm text-muted">
        {multiple
          ? isDragging
            ? t('releaseToOpenYourImages')
            : t('orDropThemAnywhereHere')
          : isDragging
            ? t('releaseToOpenYourImage')
            : t('orDropItAnywhereHere')}
      </p>
      {multiple && (
        <p className="mt-4 inline-flex items-center gap-2 rounded-full bg-accent-soft px-3 py-1.5 text-sm font-medium text-ink">
          <svg
            className="size-4 text-accent"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.75"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <path d="M8 8V5a1 1 0 0 1 1-1h10a1 1 0 0 1 1 1v10a1 1 0 0 1-1 1h-3M4 9h11v11H4z" />
          </svg>
          {multiple.hint}
        </p>
      )}
      <p className="mt-8 font-mono text-xs leading-6 text-muted">
        {' '}
        {formatsHint ?? t('jpgPngWebpUpTo25Mb64')}{' '}
      </p>
    </>
  );

  return (
    <div
      ref={workspace}
      data-has-local-work={selected || reading ? 'true' : 'false'}
      className={`w-full overflow-hidden rounded-xl border bg-surface transition-colors ${isDragging ? 'border-accent' : 'border-line'}`}
      onDragEnter={(event) => {
        if (!event.dataTransfer.types.includes('Files')) return;
        event.preventDefault();
        dragDepth.current++;
        setIsDragging(true);
      }}
      onDragOver={(event) => event.preventDefault()}
      onDragLeave={(event) => {
        event.preventDefault();
        dragDepth.current = Math.max(0, dragDepth.current - 1);
        if (!dragDepth.current) setIsDragging(false);
      }}
      onDrop={(event) => {
        event.preventDefault();
        dragDepth.current = 0;
        setIsDragging(false);
        const files = Array.from(event.dataTransfer.files);
        if (files.length) onFiles(files, !!selected && !!multiple?.dropAppends);
      }}
    >
      <input
        ref={input}
        className="hidden"
        tabIndex={-1}
        type="file"
        multiple={!!multiple}
        accept={accept}
        aria-label={selected ? t('chooseADifferentImage') : t('chooseAnImage')}
        onChange={(event) => {
          const files = Array.from(event.currentTarget.files ?? []);
          event.currentTarget.value = '';
          if (files.length) onFiles(files, appending.current);
        }}
      />
      <h2 className="sr-only">{t('imageWorkspace')}</h2>
      {!selected && !promptInPreview && (
        <div className="p-2 sm:p-3">
          <div
            className={`flex min-h-72 flex-col items-center justify-center rounded-lg border border-dashed px-5 py-10 text-center transition-colors sm:min-h-80 ${isDragging ? 'border-accent bg-accent-soft' : 'border-line-strong bg-canvas'}`}
          >
            {prompt}
          </div>
        </div>
      )}
      {children(
        <div
          role="group"
          aria-label={t('imageActions')}
          className="absolute top-2 right-2 z-20 flex rounded-lg border border-line bg-surface p-0.5 shadow-sm"
        >
          {[
            {
              label: t('changeImage'),
              path: 'M16 3h5v5m0-5-6 6M11 4H5a2 2 0 0 0-2 2v13a2 2 0 0 0 2 2h13a2 2 0 0 0 2-2v-6M3 16l5-5 5 5 3-3 4 4',
              action: () => pick(false),
            },
            {
              label: t('reset'),
              path: 'm6 6 12 12M18 6 6 18',
              action: () => {
                onReset();
                requestAnimationFrame(() => selectButton.current?.focus());
              },
            },
          ].map(({ label, path, action }) => (
            <button
              key={label}
              type="button"
              aria-label={label}
              onClick={action}
              className="group relative flex size-11 items-center justify-center rounded-md text-muted transition-colors hover:bg-accent-soft hover:text-accent focus-visible:bg-accent-soft focus-visible:text-accent"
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
                <path d={path} />
              </svg>
              <span
                aria-hidden="true"
                className="pointer-events-none absolute top-full right-0 mt-2 w-max rounded-md bg-ink px-2 py-1 text-xs font-medium text-surface opacity-0 group-hover:opacity-100 group-focus-visible:opacity-100"
              >
                {label}
              </span>
            </button>
          ))}
          {orientation && <ImageOrientationMenu {...orientation} />}
        </div>,
        selected && (
          <div role="group" aria-label={t('sourceImage')} className="min-w-0 text-xs leading-5">
            <p className="truncate font-medium text-ink" title={selected.name}>
              {selected.name}
            </p>
            <p className="font-mono text-muted">{selected.details}</p>
            {orientation && hasRotation(orientation.value) && (
              <p className="mt-1 text-muted">
                {orientation.notice ?? t('orientationAdjustedFileSizeRefersToTheOriginal')}
              </p>
            )}
          </div>
        ),
        () => pick(true),
        prompt,
      )}
    </div>
  );
}
