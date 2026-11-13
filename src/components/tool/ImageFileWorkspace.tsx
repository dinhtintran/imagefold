import { useRef, useState, type ReactNode } from 'react';

interface Props {
  selected: { name: string; details: string } | null;
  reading: boolean;
  onFiles: (files: File[]) => void;
  onReset: () => void;
  children: ReactNode;
}

export const secondaryButton =
  'border-line hover:border-accent hover:text-accent inline-flex min-h-11 items-center justify-center rounded-lg border px-4 text-sm font-medium transition-colors disabled:cursor-wait disabled:opacity-50';
export const primaryButton =
  'bg-accent text-surface hover:bg-accent-strong inline-flex min-h-12 items-center justify-center gap-2 rounded-xl px-6 text-sm font-semibold transition-colors disabled:cursor-wait disabled:opacity-50';

export default function ImageFileWorkspace({
  selected,
  reading,
  onFiles,
  onReset,
  children,
}: Props) {
  const input = useRef<HTMLInputElement>(null);
  const selectButton = useRef<HTMLButtonElement>(null);
  const dragDepth = useRef(0);
  const [isDragging, setIsDragging] = useState(false);

  return (
    <div
      className={`mx-auto max-w-4xl overflow-hidden rounded-2xl border border-line bg-surface ${isDragging ? 'outline-2 outline-offset-4 outline-accent' : ''}`}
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
        if (files.length) onFiles(files);
      }}
    >
      <input
        ref={input}
        className="hidden"
        tabIndex={-1}
        type="file"
        accept="image/jpeg,image/png,image/webp,.jpg,.jpeg,.png,.webp"
        aria-label={selected ? 'Choose a different image' : 'Choose an image'}
        onChange={(event) => {
          const files = Array.from(event.currentTarget.files ?? []);
          event.currentTarget.value = '';
          if (files.length) onFiles(files);
        }}
      />
      {!selected ? (
        <div className="p-3 sm:p-4">
          <div
            className={`flex min-h-72 flex-col items-center justify-center rounded-xl border border-dashed border-line px-5 py-10 text-center sm:min-h-80 ${isDragging ? 'bg-accent-soft' : 'bg-canvas'}`}
          >
            <h2 className="sr-only">Choose an image</h2>
            <button
              ref={selectButton}
              type="button"
              className={`${primaryButton} min-h-14 gap-3 px-8 text-base`}
              onClick={() => input.current?.click()}
              disabled={reading}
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
              </svg>
              Select image
            </button>
            <p className="mt-4 text-sm text-muted">or drop it here</p>
            <p className="mt-7 text-xs leading-6 text-muted">
              JPG, PNG, WebP · Up to 25 MB / 64 MP
            </p>
          </div>
        </div>
      ) : (
        <div className="flex flex-col items-stretch justify-between gap-3 border-b border-line px-5 py-4 sm:flex-row sm:items-center sm:px-6">
          <div className="min-w-0 flex-1">
            <h2 className="truncate text-sm font-semibold" title={selected.name}>
              {selected.name}
            </h2>
            <p className="mt-1 text-xs leading-5 text-muted">{selected.details}</p>
          </div>
          <div className="flex gap-2">
            <button
              type="button"
              className={secondaryButton}
              onClick={() => input.current?.click()}
            >
              Change image
            </button>
            <button
              type="button"
              className={secondaryButton}
              onClick={() => {
                onReset();
                requestAnimationFrame(() => selectButton.current?.focus());
              }}
            >
              Reset
            </button>
          </div>
        </div>
      )}
      {children}
    </div>
  );
}
