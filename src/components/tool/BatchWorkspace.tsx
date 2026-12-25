import { useToolLocale } from '../../i18n/ToolLocale';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import FileDetails from './FileDetails';
import { primaryButton, secondaryButton } from './ImageFileWorkspace';
import type { Locale } from '../../config/locales';
import { formatBytes } from '../../lib/image/image';
import { createZip, crc32, uniqueNames, type ZipEntry } from '../../lib/zip';

/** What a tool made from one file of the batch. */
export interface BatchResult {
  blob: Blob;
  name: string;
  /** The original file is passed through unchanged (for example, it would not get smaller). */
  kept: boolean;
  /** Short result shown on the file's row. */
  note: string;
}

interface Props {
  files: File[];
  actions: ReactNode;
  /** The tool's settings; disabled while images are processed. */
  settings: (running: boolean) => ReactNode;
  /** Changes whenever a setting changes, which clears finished results. */
  settingsKey: string;
  /** False while a setting is not usable yet, such as an empty size limit. */
  canStart?: boolean;
  /** How file sizes are written; binary units unless the tool says otherwise. */
  formatSize?: (bytes: number, locale: Locale) => string;
  /** Processes one file; it must release its decoded pixels before returning. */
  process: (file: File) => Promise<BatchResult>;
  /** Opens the picker for more images; absent once the limit is reached. */
  onAdd?: () => void;
  text: {
    start: string;
    working: string;
    outputTotal: string;
    zipName: string;
    details: string;
    statusLabel: string;
    done?: (ready: number, originalBytes: number, outputBytes: number) => string;
  };
}

type Item =
  | { state: 'waiting' }
  | { state: 'working' }
  | { state: 'done' | 'kept'; size: number; name: string; note: string; url: string }
  | { state: 'error'; message: string };

/**
 * Processes several images one after another with the same settings, so only one decoded image
 * is in memory at a time, and offers each result and a ZIP of all of them.
 */
export default function BatchWorkspace({
  files,
  actions,
  settings,
  settingsKey,
  canStart = true,
  formatSize = formatBytes,
  process,
  onAdd,
  text,
}: Props) {
  const { t, locale, errorText } = useToolLocale();
  const operation = useRef(0);
  const urls = useRef<string[]>([]);
  const results = useRef<(ZipEntry | null)[]>([]);
  const firstSettings = useRef(settingsKey);
  const [items, setItems] = useState<Item[]>(() => files.map(() => ({ state: 'waiting' })));
  const [running, setRunning] = useState(false);
  const [finished, setFinished] = useState<'complete' | 'stopped' | null>(null);
  const [zipUrl, setZipUrl] = useState<string | null>(null);

  function release() {
    for (const url of urls.current) URL.revokeObjectURL(url);
    urls.current = [];
  }
  function objectUrl(blob: Blob) {
    const url = URL.createObjectURL(blob);
    urls.current.push(url);
    return url;
  }
  function update(index: number, item: Item) {
    setItems((current) => current.map((old, position) => (position === index ? item : old)));
  }
  function clear() {
    operation.current++;
    release();
    results.current = [];
    setItems(files.map(() => ({ state: 'waiting' })));
    setRunning(false);
    setFinished(null);
    setZipUrl(null);
  }

  async function run() {
    clear();
    const request = operation.current;
    setRunning(true);
    const outputs = files.map((): ZipEntry | null => null);
    results.current = outputs;
    for (const [index, file] of files.entries()) {
      if (request !== operation.current) return;
      update(index, { state: 'working' });
      try {
        const result = await process(file);
        if (request !== operation.current) return;
        // Unique among earlier files, so single downloads match the names inside the ZIP.
        const taken = outputs.flatMap((earlier) => (earlier ? [earlier.name] : []));
        const name = uniqueNames([...taken, result.name]).at(-1)!;
        const crc = crc32(new Uint8Array(await result.blob.arrayBuffer()));
        if (request !== operation.current) return;
        outputs[index] = { blob: result.blob, name, crc };
        update(index, {
          state: result.kept ? 'kept' : 'done',
          size: result.blob.size,
          name,
          note: result.note,
          url: objectUrl(result.blob),
        });
      } catch (cause) {
        if (request !== operation.current) return;
        update(index, { state: 'error', message: errorText(cause) });
      }
    }
    finish(outputs, 'complete');
  }

  function finish(outputs: (ZipEntry | null)[], state: 'complete' | 'stopped') {
    const entries = outputs.filter((output): output is ZipEntry => !!output);
    setZipUrl(entries.length ? objectUrl(createZip(entries)) : null);
    setRunning(false);
    setFinished(state);
  }

  /** Stops before the next image; finished images stay available, also as a ZIP. */
  function stop() {
    operation.current++;
    setItems((current) =>
      current.map((item) => (item.state === 'working' ? { state: 'waiting' } : item)),
    );
    finish(results.current, 'stopped');
  }

  // A new set of files starts at once, like a single image does. Each batch is a new
  // component instance (keyed by the parent), so this runs once.
  useEffect(() => {
    if (canStart) void run();
    return () => {
      operation.current++;
      release();
    };
  }, []);

  // New settings make earlier results stale; the person starts the batch again.
  useEffect(() => {
    if (settingsKey === firstSettings.current) return;
    firstSettings.current = settingsKey;
    clear();
  }, [settingsKey]);

  const readyIndexes = items.flatMap((item, index) =>
    item.state === 'done' || item.state === 'kept' ? [index] : [],
  );
  const originalTotal = readyIndexes.reduce((sum, index) => sum + files[index]!.size, 0);
  const outputTotal = items.reduce((sum, item) => sum + ('size' in item ? item.size : 0), 0);
  const current = items.findIndex((item) => item.state === 'working') + 1;
  const counts = { ready: readyIndexes.length, total: files.length };
  const status = running
    ? t('batchProgress', { current: Math.max(current, 1), total: files.length })
    : finished === 'stopped'
      ? t('batchStopped', counts)
      : finished
        ? (text.done?.(readyIndexes.length, originalTotal, outputTotal) ?? t('batchDone', counts))
        : '';

  return (
    <div className="relative p-5 pt-16 sm:p-6 sm:pt-16">
      {actions}
      <h3 className="text-sm font-semibold">{t('batchHeading', { count: files.length })}</h3>
      {settings(running)}
      <div className="mt-5 flex flex-wrap gap-3">
        {running ? (
          <button type="button" className={secondaryButton} onClick={stop}>
            {t('batchStop')}
          </button>
        ) : (
          finished !== 'complete' && (
            <button
              type="button"
              className={zipUrl ? secondaryButton : primaryButton}
              disabled={!canStart}
              onClick={() => void run()}
            >
              {text.start}
            </button>
          )
        )}
        {zipUrl && !running && (
          <a className={primaryButton} href={zipUrl} download={text.zipName}>
            {t('batchDownloadZip')}
          </a>
        )}
        {onAdd && !running && (
          <button type="button" className={secondaryButton} onClick={onAdd}>
            {t('batchAddMore')}
          </button>
        )}
      </div>
      <ol className="mt-5 divide-y divide-line border-y border-line">
        {files.map((file, index) => {
          const item = items[index]!;
          return (
            <li
              key={index}
              data-batch-state={item.state}
              className="flex flex-wrap items-center gap-x-4 gap-y-1 py-3 text-sm"
            >
              <span className="min-w-0 flex-1 truncate font-medium" title={file.name}>
                {file.name}
              </span>
              <span className="font-mono text-xs text-muted tabular-nums">
                {formatSize(file.size, locale)}
                {'size' in item && ` → ${formatSize(item.size, locale)}`}
              </span>
              <span
                className={`w-full text-xs leading-5 sm:w-auto ${item.state === 'error' ? 'text-ink' : 'text-muted'}`}
              >
                {item.state === 'waiting'
                  ? t('batchWaiting')
                  : item.state === 'working'
                    ? text.working
                    : item.state === 'error'
                      ? item.message
                      : item.note}
              </span>
              {'url' in item && (
                <a
                  href={item.url}
                  download={item.name}
                  aria-label={t('batchDownloadOne', { name: item.name })}
                  className="inline-flex min-h-11 items-center font-medium text-accent underline-offset-4 hover:underline sm:min-h-0"
                >
                  {t('batchDownloadShort')}
                </a>
              )}
            </li>
          );
        })}
      </ol>
      {!!readyIndexes.length && (
        <dl className="mt-5 grid grid-cols-2 gap-4 text-sm sm:max-w-md">
          <div>
            <dt className="text-xs text-muted">{t('original')}</dt>
            <dd className="mt-1 font-mono text-lg font-medium tabular-nums">
              {formatSize(originalTotal, locale)}
            </dd>
          </div>
          <div>
            <dt className="text-xs text-muted">{text.outputTotal}</dt>
            <dd className="mt-1 font-mono text-lg font-medium tabular-nums">
              {formatSize(outputTotal, locale)}
            </dd>
          </div>
        </dl>
      )}
      <p
        role="status"
        aria-label={text.statusLabel}
        aria-live="polite"
        aria-atomic="true"
        className="mt-4 text-sm leading-6 text-muted"
      >
        {status}
      </p>
      {finished && <FileDetails>{text.details}</FileDetails>}
    </div>
  );
}
