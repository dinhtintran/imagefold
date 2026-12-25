import { ToolLocaleProvider, type ToolLocaleProps, useToolLocale } from '../../i18n/ToolLocale';
import { useEffect, useRef, useState } from 'react';
import BlurAreas, { type BlurArea } from './BlurAreas';
import FileDetails from './FileDetails';
import { Choice, Slider } from './FormControls';
import ImageFileWorkspace, { primaryButton, secondaryButton } from './ImageFileWorkspace';
import type { CropRect } from '../../lib/image/crop';
import {
  MAX_HIDE_AREAS,
  defaultHideSettings,
  exportHidden,
  newHideArea,
  type HideSettings,
} from '../../lib/image/blur';
import {
  formatBytes,
  formatLabel,
  loadImage,
  outputFilename,
  type LoadedImage,
} from '../../lib/image/image';

export default function BlurWorkspace(props: ToolLocaleProps) {
  return (
    <ToolLocaleProvider {...props}>
      <Workspace />
    </ToolLocaleProvider>
  );
}

function Workspace() {
  const { t, locale, errorText } = useToolLocale();
  const operation = useRef(0);
  const nextId = useRef(0);
  const loaded = useRef<LoadedImage | null>(null);
  const savedUrl = useRef<string | null>(null);
  const [source, setSource] = useState<{ file: File; image: LoadedImage } | null>(null);
  const [areas, setAreas] = useState<BlurArea[]>([]);
  const [selected, setSelected] = useState<number | null>(null);
  const [settings, setSettings] = useState<HideSettings>(defaultHideSettings);
  const [busy, setBusy] = useState<'reading' | 'saving' | null>(null);
  const [error, setError] = useState('');
  const [status, setStatus] = useState('');

  function release() {
    loaded.current?.bitmap.close();
    loaded.current = null;
    if (savedUrl.current) URL.revokeObjectURL(savedUrl.current);
    savedUrl.current = null;
  }
  useEffect(
    () => () => {
      operation.current++;
      release();
    },
    [],
  );

  function changed() {
    setStatus('');
    setError('');
  }
  function update(next: Partial<HideSettings>) {
    setSettings((previous) => ({ ...previous, ...next }));
    changed();
  }
  function reset() {
    operation.current++;
    release();
    setSource(null);
    setAreas([]);
    setSelected(null);
    setSettings(defaultHideSettings);
    setBusy(null);
    changed();
  }

  async function selectFiles(files: File[]) {
    if (files.length !== 1) {
      setError(t('blurOneImage'));
      return;
    }
    const file = files[0]!;
    reset();
    const request = operation.current;
    setBusy('reading');
    try {
      const image = await loadImage(file, false);
      if (request !== operation.current) {
        image.bitmap.close();
        return;
      }
      loaded.current = image;
      const first = { id: nextId.current++, ...newHideArea(image, 0) };
      setSource({ file, image });
      setAreas([first]);
      setSelected(first.id);
    } catch (cause) {
      if (request === operation.current) setError(errorText(cause));
    } finally {
      if (request === operation.current) setBusy(null);
    }
  }

  function add(rect: CropRect): number | null {
    if (areas.length >= MAX_HIDE_AREAS) {
      setError(t('blurTooManyAreas', { count: MAX_HIDE_AREAS }));
      return null;
    }
    const id = nextId.current++;
    setAreas([...areas, { id, ...rect }]);
    setSelected(id);
    changed();
    return id;
  }
  function change(id: number, rect: CropRect) {
    setAreas((current) => current.map((area) => (area.id === id ? { id, ...rect } : area)));
    changed();
  }
  function remove(id: number) {
    const left = areas.filter((area) => area.id !== id);
    setAreas(left);
    setSelected(left.at(-1)?.id ?? null);
    changed();
  }

  async function download() {
    if (!source || busy || !areas.length) return;
    const request = ++operation.current;
    setBusy('saving');
    changed();
    try {
      const blob = await exportHidden(source.image, areas, settings);
      if (request !== operation.current) return;
      if (savedUrl.current) URL.revokeObjectURL(savedUrl.current);
      savedUrl.current = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = savedUrl.current;
      link.download = outputFilename(source.file.name, source.image.format, t('fileSuffixEdited'));
      link.click();
      setStatus(t('screenshotSaved', { size: formatBytes(blob.size, locale) }));
    } catch (cause) {
      if (request === operation.current) setError(errorText(cause));
    } finally {
      if (request === operation.current) setBusy(null);
    }
  }

  const image = source?.image;
  const message =
    busy === 'reading' ? t('openingImage') : busy === 'saving' ? t('screenshotSaving') : status;

  return (
    <ImageFileWorkspace
      selected={
        source
          ? {
              name: source.file.name,
              details: `${formatLabel(source.image.format)} · ${source.image.width.toLocaleString(locale)} × ${source.image.height.toLocaleString(locale)} px · ${formatBytes(source.file.size, locale)}`,
            }
          : null
      }
      reading={busy === 'reading'}
      onFiles={(files) => void selectFiles(files)}
      onReset={reset}
    >
      {(imageActions, imageInfo) => (
        <>
          {image && (
            <div className="grid md:grid-cols-[1.4fr_1fr]">
              <div className="min-w-0 border-b border-line p-5 sm:p-6 md:border-r md:border-b-0">
                <BlurAreas
                  actions={imageActions}
                  info={imageInfo}
                  image={image}
                  areas={areas}
                  selected={selected}
                  settings={settings}
                  disabled={!!busy}
                  onSelect={setSelected}
                  onAdd={add}
                  onChange={change}
                  onRemove={remove}
                />
              </div>
              <div className="min-w-0 space-y-5 p-5 sm:p-6">
                <Choice
                  legend={t('blurEffect')}
                  value={settings.effect}
                  disabled={!!busy}
                  options={[
                    { value: 'blur', label: t('blurEffectBlur') },
                    { value: 'pixelate', label: t('blurEffectPixelate') },
                    { value: 'cover', label: t('blurEffectCover') },
                  ]}
                  onChange={(effect) => update({ effect })}
                />
                {settings.effect === 'cover' ? (
                  <label className="flex items-center gap-3 text-sm font-medium">
                    <input
                      type="color"
                      value={settings.color}
                      disabled={!!busy}
                      className="h-11 w-14 cursor-pointer rounded-lg border border-line bg-surface p-1"
                      onChange={(event) => update({ color: event.target.value })}
                    />
                    {t('blurCoverColor')}
                    <span className="font-mono font-normal text-muted uppercase">
                      {settings.color}
                    </span>
                  </label>
                ) : (
                  <Slider
                    label={t('blurStrength')}
                    value={settings.strength}
                    min={1}
                    max={100}
                    unit="%"
                    disabled={!!busy}
                    onChange={(strength) => update({ strength })}
                  />
                )}
                <p className="rounded-xl bg-canvas p-4 text-sm leading-6">
                  {settings.effect === 'cover' ? t('blurCoverNotice') : t('blurNotSecure')}
                </p>
                <div>
                  <h3 className="text-sm font-medium">{t('blurAreas', { count: areas.length })}</h3>
                  <div className="mt-2 grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      className={secondaryButton}
                      disabled={!!busy}
                      onClick={() => add(newHideArea(image, areas.length))}
                    >
                      {t('blurAddArea')}
                    </button>
                    <button
                      type="button"
                      className={secondaryButton}
                      disabled={!!busy || selected === null}
                      onClick={() => selected !== null && remove(selected)}
                    >
                      {t('blurRemoveArea')}
                    </button>
                    <button
                      type="button"
                      className={`${secondaryButton} col-span-2`}
                      disabled={!!busy}
                      onClick={() => {
                        // One area over everything replaces the others it would cover.
                        const id = nextId.current++;
                        setAreas([{ id, x: 0, y: 0, width: image.width, height: image.height }]);
                        setSelected(id);
                        changed();
                      }}
                    >
                      {t('blurWholeImage')}
                    </button>
                  </div>
                </div>
                <div className="border-t border-line pt-5">
                  {!areas.length && (
                    <p className="mb-3 text-sm leading-6 text-ink">{t('error_hide_add_area')}</p>
                  )}
                  <button
                    type="button"
                    className={`${primaryButton} w-full`}
                    disabled={!!busy || !areas.length}
                    onClick={() => void download()}
                  >
                    {t('download')} {formatLabel(image.format)}
                  </button>
                  <FileDetails>{t('blurFileDetails')}</FileDetails>
                </div>
              </div>
            </div>
          )}
          <p
            role="status"
            aria-label={t('blurStatus')}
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
