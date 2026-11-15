import { ToolLocaleProvider, type ToolLocaleProps, useToolLocale } from '../../i18n/ToolLocale';
import { useCallback, useEffect, useRef, useState } from 'react';
import ImageFileWorkspace, { primaryButton, secondaryButton } from './ImageFileWorkspace';
import FileDetails from './FileDetails';
import WatermarkPreview from './WatermarkPreview';
import { loadImage, formatBytes, formatLabel, type LoadedImage } from '../../lib/image/image';
import {
  defaultWatermark,
  watermarkImage,
  watermarkedFilename,
  type WatermarkSettings,
} from '../../lib/image/watermark';

interface Source {
  file: File;
  image: LoadedImage;
}
interface Result {
  url: string;
  previewUrl: string;
  size: number;
}

export default function WatermarkWorkspace(props: ToolLocaleProps) {
  return (
    <ToolLocaleProvider {...props}>
      <Workspace />
    </ToolLocaleProvider>
  );
}
function Workspace() {
  const { t, locale, errorText } = useToolLocale();
  const positions = [
    t('topLeft2'),
    t('topCenter'),
    t('topRight2'),
    t('middleLeft'),
    t('center'),
    t('middleRight'),
    t('bottomLeft2'),
    t('bottomCenter'),
    t('bottomRight2'),
  ];
  const [source, setSource] = useState<Source | null>(null);
  const [logo, setLogo] = useState<Source | null>(null);
  const [settings, setSettings] = useState<WatermarkSettings>(defaultWatermark);
  const [quality, setQuality] = useState(90);
  const [result, setResult] = useState<Result | null>(null);
  const [busy, setBusy] = useState<'reading' | 'logo' | 'saving' | null>(null);
  const [error, setError] = useState('');
  const sourceRequest = useRef(0),
    logoRequest = useRef(0),
    saveRequest = useRef(0);
  const owned = useRef<{ image: LoadedImage | null; logo: LoadedImage | null; urls: Set<string> }>({
    image: null,
    logo: null,
    urls: new Set(),
  });
  const logoInput = useRef<HTMLInputElement>(null),
    download = useRef<HTMLAnchorElement>(null);
  const reportError = useCallback((message: string) => setError(message), []);
  useEffect(() => {
    if (result) download.current?.focus({ preventScroll: true });
  }, [result]);
  useEffect(() => {
    const resources = owned.current;
    return () => {
      sourceRequest.current++;
      logoRequest.current++;
      saveRequest.current++;
      resources.image?.bitmap.close();
      resources.logo?.bitmap.close();
      for (const url of resources.urls) URL.revokeObjectURL(url);
    };
  }, []);
  function clearResult() {
    saveRequest.current++;
    for (const url of owned.current.urls) URL.revokeObjectURL(url);
    owned.current.urls.clear();
    setResult(null);
    setError('');
  }
  function reset() {
    sourceRequest.current++;
    logoRequest.current++;
    clearResult();
    owned.current.image?.bitmap.close();
    owned.current.logo?.bitmap.close();
    owned.current.image = null;
    owned.current.logo = null;
    setSource(null);
    setLogo(null);
    setSettings(defaultWatermark);
    setQuality(90);
    setBusy(null);
  }
  async function selectFiles(files: File[]) {
    if (files.length !== 1) {
      setError(t('chooseOneImageAtATimeBatchWatermarking'));
      return;
    }
    reset();
    const request = sourceRequest.current;
    setBusy('reading');
    try {
      const image = await loadImage(files[0]!, false);
      if (request !== sourceRequest.current) {
        image.bitmap.close();
        return;
      }
      owned.current.image = image;
      setSource({ file: files[0]!, image });
    } catch (cause) {
      if (request === sourceRequest.current)
        setError(cause instanceof Error ? errorText(cause) : t('thisImageCouldNotBeRead'));
    } finally {
      if (request === sourceRequest.current) setBusy(null);
    }
  }
  async function selectLogo(file: File) {
    clearResult();
    owned.current.logo?.bitmap.close();
    owned.current.logo = null;
    setLogo(null);
    const request = ++logoRequest.current;
    setBusy('logo');
    try {
      const image = await loadImage(file, false);
      if (request !== logoRequest.current) {
        image.bitmap.close();
        return;
      }
      owned.current.logo = image;
      setLogo({ file, image });
    } catch (cause) {
      if (request === logoRequest.current)
        setError(cause instanceof Error ? errorText(cause) : t('thisLogoCouldNotBeRead'));
    } finally {
      if (request === logoRequest.current) setBusy(null);
    }
  }
  function change(patch: Partial<WatermarkSettings>) {
    clearResult();
    setSettings((previous) => ({ ...previous, ...patch }));
  }
  const ready = !!source && (settings.kind === 'text' ? !!settings.text.trim() : !!logo);
  async function apply() {
    if (!source || !ready || busy) return;
    clearResult();
    const request = saveRequest.current;
    setBusy('saving');
    try {
      const { blob, preview } = await watermarkImage(
        source.image,
        settings,
        logo?.image ?? null,
        quality,
      );
      if (request !== saveRequest.current) return;
      const url = URL.createObjectURL(blob),
        previewUrl = preview ? URL.createObjectURL(preview) : url;
      owned.current.urls.add(url);
      owned.current.urls.add(previewUrl);
      setResult({ url, previewUrl, size: blob.size });
    } catch (cause) {
      if (request === saveRequest.current)
        setError(cause instanceof Error ? errorText(cause) : t('couldNotSaveThisImageTryASmaller'));
    } finally {
      if (request === saveRequest.current) setBusy(null);
    }
  }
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
          {source && (
            <div className="grid md:grid-cols-[1.4fr_1fr]">
              <div className="min-w-0 border-b border-line p-3 sm:p-5 md:border-r md:border-b-0">
                <div className="relative flex min-h-80 items-center justify-center overflow-hidden rounded-lg bg-checker bg-canvas px-6 pt-16 pb-6">
                  {imageActions}
                  <WatermarkPreview
                    image={source.image}
                    logo={logo?.image ?? null}
                    settings={settings}
                    disabled={!!busy}
                    resultUrl={result?.previewUrl}
                    onPosition={(x, y) => change({ x, y })}
                    onError={reportError}
                  />
                </div>
                <div className="mt-3 px-1">{imageInfo}</div>
                <p className="mt-3 px-1 text-xs leading-5 text-muted">
                  {' '}
                  {t('dragTheWatermarkToMoveItArrowKeys')}{' '}
                </p>
              </div>
              <div className="min-w-0 p-5 sm:p-6">
                <fieldset disabled={!!busy}>
                  <legend className="mb-4 text-sm font-semibold">{t('watermark')}</legend>
                  <div
                    role="group"
                    aria-label={t('watermarkType')}
                    className="mb-5 grid grid-cols-2 gap-1 rounded-lg border border-line bg-canvas p-1"
                  >
                    {(['text', 'logo'] as const).map((kind) => (
                      <button
                        key={kind}
                        type="button"
                        aria-pressed={settings.kind === kind}
                        className={`min-h-11 rounded-md text-sm font-medium ${settings.kind === kind ? 'bg-surface text-accent shadow-sm' : 'text-muted hover:text-ink'}`}
                        onClick={() => {
                          if (settings.kind !== kind)
                            change({ kind, size: kind === 'text' ? 6 : 25 });
                        }}
                      >
                        {kind === 'text' ? t('text') : t('logo')}
                      </button>
                    ))}
                  </div>
                  {settings.kind === 'text' ? (
                    <label className="block text-sm font-medium">
                      {' '}
                      {t('watermarkText')}{' '}
                      <input
                        type="text"
                        name="watermark-text"
                        autoComplete="off"
                        maxLength={120}
                        value={settings.text}
                        placeholder={t('watermarkTextPlaceholder')}
                        className="mt-2 min-h-11 w-full rounded-lg border border-line bg-surface px-3 font-normal"
                        onChange={(event) =>
                          change({ text: event.target.value.replace(/[\r\n\t]/g, ' ') })
                        }
                      />
                    </label>
                  ) : (
                    <div>
                      <input
                        ref={logoInput}
                        type="file"
                        className="hidden"
                        accept="image/jpeg,image/png,image/webp,.jpg,.jpeg,.png,.webp"
                        aria-label={t('chooseWatermarkLogo')}
                        onChange={(event) => {
                          const file = event.currentTarget.files?.[0];
                          event.currentTarget.value = '';
                          if (file) void selectLogo(file);
                        }}
                      />
                      <button
                        type="button"
                        className={`${secondaryButton} w-full`}
                        onClick={() => logoInput.current?.click()}
                      >
                        {logo ? t('changeLogo') : t('chooseLogo')}
                      </button>
                      {logo ? (
                        <p className="mt-2 truncate text-xs text-muted" title={logo.file.name}>
                          {logo.file.name} · {logo.image.width} × {logo.image.height} px
                        </p>
                      ) : (
                        <p className="mt-2 text-xs text-muted">
                          {' '}
                          {t('jpgPngOrWebpPngKeepsTransparentAreas')}{' '}
                        </p>
                      )}
                    </div>
                  )}
                  <div className="mt-5">
                    <label
                      className="flex items-center justify-between text-sm"
                      htmlFor="watermark-size"
                    >
                      {' '}
                      {t('size')}{' '}
                      <span className="font-mono text-xs">
                        {new Intl.NumberFormat(locale, { style: 'percent' }).format(
                          settings.size / 100,
                        )}
                      </span>
                    </label>
                    <input
                      aria-label={t('size')}
                      id="watermark-size"
                      type="range"
                      min={settings.kind === 'text' ? 2 : 5}
                      max={settings.kind === 'text' ? 20 : 70}
                      value={settings.size}
                      onChange={(event) => change({ size: Number(event.target.value) })}
                      className="min-h-11 w-full accent-accent"
                    />
                    <label
                      className="flex items-center justify-between text-sm"
                      htmlFor="watermark-opacity"
                    >
                      {' '}
                      {t('opacity')}{' '}
                      <span className="font-mono text-xs">
                        {new Intl.NumberFormat(locale, { style: 'percent' }).format(
                          settings.opacity / 100,
                        )}
                      </span>
                    </label>
                    <input
                      aria-label={t('opacity')}
                      id="watermark-opacity"
                      type="range"
                      min="10"
                      max="100"
                      value={settings.opacity}
                      onChange={(event) => change({ opacity: Number(event.target.value) })}
                      className="min-h-11 w-full accent-accent"
                    />
                  </div>
                  <div className="mt-3 flex items-start justify-between gap-5">
                    <div>
                      <p id="watermark-position" className="mb-2 text-sm">
                        {' '}
                        {t('position')}{' '}
                      </p>
                      <div
                        role="group"
                        aria-labelledby="watermark-position"
                        className="grid grid-cols-3 gap-1 rounded-lg border border-line p-1"
                      >
                        {positions.map((name, index) => {
                          const x = (index % 3) / 2,
                            y = Math.floor(index / 3) / 2;
                          const active = settings.x === x && settings.y === y;
                          return (
                            <button
                              type="button"
                              key={name}
                              aria-label={name}
                              aria-pressed={active}
                              className={`flex size-11 items-center justify-center rounded-md ${active ? 'bg-accent-soft text-accent' : 'text-muted hover:bg-canvas'}`}
                              onClick={() => change({ x, y })}
                            >
                              <svg width="20" height="20" viewBox="0 0 20 20" aria-hidden="true">
                                <rect
                                  x="2"
                                  y="3"
                                  width="16"
                                  height="14"
                                  rx="2"
                                  stroke="currentColor"
                                  fill="none"
                                  opacity=".4"
                                />
                                <circle cx={5 + x * 10} cy={6 + y * 8} r="2" fill="currentColor" />
                              </svg>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                    {settings.kind === 'text' && (
                      <label className="text-sm">
                        {' '}
                        {t('color')}{' '}
                        <input
                          aria-label={t('textColor')}
                          type="color"
                          value={settings.color}
                          onChange={(event) => change({ color: event.target.value })}
                          className="mt-2 block h-11 w-14 cursor-pointer rounded-lg border border-line bg-surface p-1"
                        />
                      </label>
                    )}
                  </div>
                  <details className="mt-5 border-t border-line pt-3 text-xs text-muted">
                    <summary className="min-h-7 cursor-pointer">{t('outputSettings')}</summary>
                    {source.image.format !== 'image/png' && (
                      <label className="mt-3 block">
                        {' '}
                        {t('quality2')}{' '}
                        {new Intl.NumberFormat(locale, { style: 'percent' }).format(quality / 100)}
                        <input
                          aria-label={t('quality')}
                          type="range"
                          min="10"
                          max="100"
                          value={quality}
                          onChange={(event) => {
                            clearResult();
                            setQuality(Number(event.target.value));
                          }}
                          className="block min-h-11 w-full accent-accent"
                        />
                      </label>
                    )}
                    <p className="mt-2 leading-5">
                      {' '}
                      {t('originalFormatAndResolutionLongTextShrinksTo')}{' '}
                    </p>
                  </details>
                </fieldset>
                {result ? (
                  <div className="mt-5 border-t border-line pt-4">
                    <p className="text-sm font-medium">
                      {formatLabel(source.image.format)} · {formatBytes(result.size, locale)}
                    </p>
                    {result.size > source.file.size && (
                      <p className="mt-2 text-xs text-muted">
                        {' '}
                        {t('theSavedFileIsLargerThanYourOriginal')}{' '}
                      </p>
                    )}
                    <a
                      ref={download}
                      href={result.url}
                      download={watermarkedFilename(
                        source.file.name,
                        source.image.format,
                        locale === 'fr' ? 'filigrane' : 'watermarked',
                      )}
                      className={`${primaryButton} mt-4 w-full`}
                    >
                      {' '}
                      {t('downloadWatermarkedImage')}{' '}
                    </a>
                    <FileDetails> {t('oneWatermarkIsBakedIntoTheImagePng')} </FileDetails>
                  </div>
                ) : (
                  <>
                    <button
                      type="button"
                      disabled={!ready || !!busy}
                      onClick={() => void apply()}
                      className={`${primaryButton} mt-5 w-full`}
                    >
                      {busy === 'saving' ? t('applying') : t('applyWatermark')}
                    </button>
                    {!ready && (
                      <p className="mt-3 text-xs text-muted">
                        {settings.kind === 'text'
                          ? t('enterYourTextToGetStarted')
                          : t('chooseALogoToGetStarted')}
                      </p>
                    )}
                  </>
                )}
              </div>
            </div>
          )}
          <p
            role="status"
            aria-label={t('watermarkStatus')}
            aria-live="polite"
            className={busy ? 'border-t border-line px-5 py-3 text-sm text-muted' : 'sr-only'}
          >
            {busy === 'reading'
              ? t('openingImage')
              : busy === 'logo'
                ? t('openingLogo')
                : busy === 'saving'
                  ? t('applyingWatermark')
                  : result
                    ? t('readyToDownload')
                    : ''}
          </p>
          {error && (
            <p role="alert" className="border-t border-line px-5 py-4 text-sm">
              <strong>{t('couldnTFinish')}</strong> {error}
            </p>
          )}
        </>
      )}
    </ImageFileWorkspace>
  );
}
