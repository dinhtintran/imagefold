import { ToolLocaleProvider, type ToolLocaleProps, useToolLocale } from '../../i18n/ToolLocale';
import { useEffect, useId, useMemo, useRef, useState } from 'react';
import { Choice, Slider } from './FormControls';
import ImageFileWorkspace, { primaryButton, secondaryButton } from './ImageFileWorkspace';
import MergeList, { type MergeItem } from './MergeList';
import {
  MAX_BATCH_BYTES,
  MAX_BATCH_FILES,
  createPreview,
  formatBytes,
  loadImage,
} from '../../lib/image/image';
import {
  MAX_GAP,
  defaultMergeSettings,
  limitingImage,
  mergeImages,
  mergeLayout,
  type MergeSettings,
} from '../../lib/image/merge';

type OutputFormat = 'image/png' | 'image/jpeg';
const scales = [1, 0.75, 0.5, 0.25];

export default function MergeWorkspace(props: ToolLocaleProps) {
  return (
    <ToolLocaleProvider {...props}>
      <Workspace />
    </ToolLocaleProvider>
  );
}

function Workspace() {
  const { t, locale, errorText } = useToolLocale();
  const id = useId();
  const operation = useRef(0);
  const nextId = useRef(0);
  const urls = useRef(new Set<string>());
  const savedUrl = useRef<string | null>(null);
  const [items, setItems] = useState<MergeItem[]>([]);
  const [settings, setSettings] = useState<MergeSettings>(defaultMergeSettings);
  // The last solid color, kept while the background is transparent.
  const [color, setColor] = useState('#ffffff');
  const [format, setFormat] = useState<OutputFormat>('image/jpeg');
  const [reading, setReading] = useState<{ current: number; total: number } | null>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [status, setStatus] = useState('');

  function objectUrl(blob: Blob) {
    const url = URL.createObjectURL(blob);
    urls.current.add(url);
    return url;
  }
  function release(url: string) {
    URL.revokeObjectURL(url);
    urls.current.delete(url);
  }
  useEffect(() => {
    const owned = urls.current;
    return () => {
      operation.current++;
      for (const url of owned) URL.revokeObjectURL(url);
    };
  }, []);

  function changed() {
    setStatus('');
    setError('');
  }
  function update(next: Partial<MergeSettings>) {
    setSettings((previous) => ({ ...previous, ...next }));
    changed();
  }
  function reset() {
    operation.current++;
    for (const url of [...urls.current]) release(url);
    savedUrl.current = null;
    setItems([]);
    setSettings(defaultMergeSettings);
    setColor('#ffffff');
    setFormat('image/jpeg');
    setReading(null);
    setSaving(false);
    changed();
  }

  /** Reads files one at a time: only a small preview of each stays decoded. */
  async function addFiles(files: File[], append: boolean) {
    // Files dropped while others are still opening would replace them, so wait for those first.
    if (append && reading) return;
    const kept = append ? items : [];
    if (kept.length + files.length > MAX_BATCH_FILES) {
      setError(t('batchTooMany', { count: MAX_BATCH_FILES }));
      return;
    }
    const total = [...kept.map((item) => item.file), ...files].reduce((sum, f) => sum + f.size, 0);
    if (total > MAX_BATCH_BYTES) {
      setError(t('batchTooLarge', { size: formatBytes(MAX_BATCH_BYTES, locale) }));
      return;
    }
    if (!append) reset();
    changed();
    const request = ++operation.current;
    const added: MergeItem[] = [];
    const failures: string[] = [];
    for (const [index, file] of files.entries()) {
      setReading({ current: index + 1, total: files.length });
      try {
        const { bitmap, width, height, format: source } = await loadImage(file, false);
        let preview: Blob | null;
        try {
          preview = await createPreview(bitmap, width, height, true);
        } finally {
          bitmap.close();
        }
        if (request !== operation.current) return;
        const url = objectUrl(preview!);
        added.push({ id: nextId.current++, file, width, height, format: source, url });
      } catch (cause) {
        if (request !== operation.current) return;
        failures.push(`${file.name}: ${errorText(cause)}`);
      }
    }
    setReading(null);
    setItems([...kept, ...added]);
    // Screenshots and graphics stay sharp in PNG; anything with a photo starts as JPG.
    if (!kept.length && added.length)
      setFormat(added.every((item) => item.format === 'image/png') ? 'image/png' : 'image/jpeg');
    if (failures.length) setError(failures.join(' '));
  }

  function move(index: number, by: -1 | 1) {
    const next = [...items];
    const [item] = next.splice(index, 1);
    next.splice(index + by, 0, item!);
    setItems(next);
    setError('');
    setStatus(
      t('mergeMoved', { name: item!.file.name, position: index + by + 1, total: next.length }),
    );
  }
  function remove(index: number) {
    release(items[index]!.url);
    setItems(items.filter((_, position) => position !== index));
    changed();
  }

  const layout = useMemo(
    () => (items.length ? mergeLayout(items, settings) : null),
    [items, settings],
  );
  const limiting = limitingImage(items, settings);
  const busy = saving || !!reading;
  const canSave = items.length > 1 && !busy;
  const pixels = (size: { width: number; height: number }) =>
    t('formatConvertOutputSize', {
      width: size.width.toLocaleString(locale),
      height: size.height.toLocaleString(locale),
    });

  async function download() {
    if (!layout || !canSave) return;
    const request = ++operation.current;
    setSaving(true);
    changed();
    try {
      const blob = await mergeImages(
        items.map((item) => item.file),
        layout,
        settings.background,
        format,
        () => request !== operation.current,
      );
      if (!blob || request !== operation.current) return;
      if (savedUrl.current) release(savedUrl.current);
      savedUrl.current = objectUrl(blob);
      const link = document.createElement('a');
      link.href = savedUrl.current;
      link.download = `${t('fileNameMerged')}.${format === 'image/png' ? 'png' : 'jpg'}`;
      link.click();
      setStatus(t('screenshotSaved', { size: formatBytes(blob.size, locale) }));
    } catch (cause) {
      if (request === operation.current) setError(errorText(cause));
    } finally {
      if (request === operation.current) setSaving(false);
    }
  }

  const message = reading
    ? t('mergeReading', reading)
    : saving
      ? t('mergeSaving', { count: items.length })
      : status;

  return (
    <ImageFileWorkspace
      selected={items.length ? { name: '', details: '' } : null}
      reading={!!reading}
      onFiles={(files, append) => void addFiles(files, append)}
      onReset={reset}
      multiple={{
        hint: t('mergeLimitHint', {
          count: MAX_BATCH_FILES,
          size: formatBytes(MAX_BATCH_BYTES, locale),
        }),
        dropAppends: true,
      }}
      formatsHint={t('compressFormatsHint')}
    >
      {(imageActions, _info, pickMore) => (
        <>
          {layout && (
            <div className="grid md:grid-cols-[1.25fr_1fr]">
              <div className="min-w-0 border-b border-line p-5 sm:p-6 md:border-r md:border-b-0">
                <h3 className="mb-2 text-sm font-semibold">{t('preview')}</h3>
                <div className="relative flex min-h-64 items-center justify-center overflow-hidden rounded-lg border border-line bg-checker p-4 pt-16">
                  {imageActions}
                  <div
                    role="img"
                    aria-label={t('mergePreview', { count: items.length })}
                    className="relative shrink-0"
                    style={{
                      width: `min(100%, ${(420 * layout.width) / layout.height}px)`,
                      aspectRatio: `${layout.width} / ${layout.height}`,
                      background:
                        settings.background ?? (format === 'image/jpeg' ? '#ffffff' : undefined),
                    }}
                  >
                    {items.map((item, index) => {
                      const box = layout.items[index]!;
                      return (
                        <img
                          key={item.id}
                          src={item.url}
                          alt=""
                          draggable={false}
                          className="absolute block"
                          style={{
                            left: `${(box.x / layout.width) * 100}%`,
                            top: `${(box.y / layout.height) * 100}%`,
                            width: `${(box.width / layout.width) * 100}%`,
                            height: `${(box.height / layout.height) * 100}%`,
                          }}
                        />
                      );
                    })}
                  </div>
                </div>
                <p className="mt-3 font-mono text-xs text-muted">{pixels(layout)}</p>
                {layout.reduced && (
                  <p className="mt-2 text-xs leading-5 text-ink">{t('mergeReduced')}</p>
                )}
                {limiting >= 0 && (
                  <p className="mt-2 text-xs leading-5 text-ink">
                    {t('mergeLimiting', { name: items[limiting]!.file.name })}
                  </p>
                )}
                <MergeList items={items} disabled={busy} onMove={move} onRemove={remove} />
                <button
                  type="button"
                  className={`${items.length < 2 ? primaryButton : secondaryButton} mt-4 w-full`}
                  disabled={busy || items.length >= MAX_BATCH_FILES}
                  onClick={pickMore}
                >
                  {t('batchAddMore')}
                </button>
              </div>
              <div className="min-w-0 space-y-5 p-5 sm:p-6">
                <Choice
                  legend={t('mergeDirection')}
                  value={settings.direction}
                  disabled={saving}
                  options={[
                    { value: 'horizontal', label: t('mergeHorizontal') },
                    { value: 'vertical', label: t('mergeVertical') },
                  ]}
                  onChange={(direction) => update({ direction })}
                />
                <Choice
                  legend={t('mergeSizes')}
                  value={settings.matchSizes ? 'match' : 'keep'}
                  disabled={saving}
                  options={[
                    { value: 'match', label: t('mergeMatch') },
                    { value: 'keep', label: t('mergeKeep') },
                  ]}
                  onChange={(value) => update({ matchSizes: value === 'match' })}
                />
                {!settings.matchSizes && (
                  <Choice
                    legend={t('mergeAlign')}
                    value={settings.align}
                    disabled={saving}
                    options={
                      settings.direction === 'horizontal'
                        ? [
                            { value: 'start', label: t('mergeAlignTop') },
                            { value: 'center', label: t('mergeAlignMiddle') },
                            { value: 'end', label: t('mergeAlignBottom') },
                          ]
                        : [
                            { value: 'start', label: t('mergeAlignLeft') },
                            { value: 'center', label: t('mergeAlignMiddle') },
                            { value: 'end', label: t('mergeAlignRight') },
                          ]
                    }
                    onChange={(align) => update({ align })}
                  />
                )}
                <Slider
                  label={t('mergeGap')}
                  value={settings.gap}
                  min={0}
                  max={MAX_GAP}
                  unit=" px"
                  disabled={saving}
                  onChange={(gap) => update({ gap })}
                />
                <fieldset disabled={saving}>
                  <legend className="text-sm font-medium">{t('mergeBackground')}</legend>
                  <div className="mt-2 flex flex-wrap items-center gap-x-5 gap-y-2 text-sm">
                    <span className="flex items-center gap-3">
                      <input
                        type="color"
                        value={color}
                        disabled={!settings.background}
                        aria-label={t('mergeBackgroundColor')}
                        className="h-11 w-14 cursor-pointer rounded-lg border border-line bg-surface p-1 disabled:opacity-40"
                        onChange={(event) => {
                          setColor(event.target.value);
                          update({ background: event.target.value });
                        }}
                      />
                      <span className="font-mono uppercase">{color}</span>
                    </span>
                    <label className="flex min-h-11 cursor-pointer items-center gap-2">
                      <input
                        type="checkbox"
                        checked={!settings.background}
                        className="size-5 accent-accent"
                        onChange={(event) => {
                          update({ background: event.target.checked ? null : color });
                          if (event.target.checked) setFormat('image/png');
                        }}
                      />
                      {t('mergeTransparent')}
                    </label>
                  </div>
                </fieldset>
                <div>
                  <label htmlFor={`${id}-scale`} className="text-sm font-medium">
                    {t('screenshotSize')}
                  </label>
                  <select
                    id={`${id}-scale`}
                    value={settings.scale}
                    disabled={saving}
                    className="mt-2 block min-h-11 w-full rounded-lg border border-line bg-surface px-3 text-sm"
                    onChange={(event) => update({ scale: Number(event.target.value) })}
                  >
                    {scales.map((scale) => (
                      <option key={scale} value={scale}>
                        {new Intl.NumberFormat(locale, { style: 'percent' }).format(scale)}
                        {' · '}
                        {pixels(mergeLayout(items, { ...settings, scale }))}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="border-t border-line pt-5">
                  <Choice
                    legend={t('screenshotFormat')}
                    value={format}
                    disabled={saving}
                    options={[
                      { value: 'image/jpeg', label: 'JPG' },
                      { value: 'image/png', label: 'PNG' },
                    ]}
                    onChange={(next) => {
                      setFormat(next);
                      changed();
                    }}
                  />
                  {format === 'image/jpeg' && !settings.background && (
                    <p className="mt-2 text-xs leading-5 text-muted">{t('screenshotJpgWhite')}</p>
                  )}
                  {items.length < 2 && (
                    <p className="mt-3 text-sm leading-6 text-ink">{t('mergeAddAnother')}</p>
                  )}
                  <button
                    type="button"
                    className={`${items.length < 2 ? secondaryButton : primaryButton} mt-4 w-full`}
                    disabled={!canSave}
                    onClick={() => void download()}
                  >
                    {t('download')} {format === 'image/png' ? 'PNG' : 'JPG'}
                  </button>
                </div>
              </div>
            </div>
          )}
          <p
            role="status"
            aria-label={t('mergeStatus')}
            aria-live="polite"
            aria-atomic="true"
            className={
              message
                ? 'border-t border-line px-5 py-3 text-sm leading-6 text-muted sm:px-6'
                : 'sr-only'
            }
          >
            {message}
          </p>
          {error && (
            <p
              role="alert"
              className="border-t border-line px-5 py-4 text-sm leading-6 text-ink sm:px-6"
            >
              <strong className="font-semibold">{t('couldnTFinish')} </strong>
              {error}
            </p>
          )}
        </>
      )}
    </ImageFileWorkspace>
  );
}
