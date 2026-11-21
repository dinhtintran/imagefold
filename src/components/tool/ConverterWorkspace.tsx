import { ToolLocaleProvider, type ToolLocaleProps, useToolLocale } from '../../i18n/ToolLocale';
import { loadOrientedImage, originalRotation, type Rotation } from '../../lib/image/rotate';
import { useEffect, useId, useRef, useState } from 'react';
import { localePath, routes } from '../../config/routes';
import FileDetails from './FileDetails';
import ImageFileWorkspace, { primaryButton, secondaryButton } from './ImageFileWorkspace';
import ImagePreview from './ImagePreview';
import ConvertBatch, { type ConvertSettings } from './ConvertBatch';
import { convertedFilename, supportedOutputFormats } from '../../lib/image/convert';
import {
  ImageProcessingError,
  MAX_BATCH_BYTES,
  MAX_BATCH_FILES,
  formatBytes,
  formatLabel,
  loadImage,
  type ImageFormat,
} from '../../lib/image/image';
import {
  anyImageAccept,
  convertSourceImage,
  loadSourceImage,
  releaseSourceImage,
  type SourceImage,
} from '../../lib/image/source';
import { svgOutputHeight, defaultSvgWidth } from '../../lib/image/svg';

interface SelectedImage {
  file: File;
  url: string;
  width: number;
  height: number;
  /** JPG, PNG, WebP, HEIC, SVG, GIF or BMP. */
  label: string;
  /** Null for formats that can be read but not written (HEIC, SVG, GIF, BMP). */
  format: ImageFormat | null;
  frames: number;
  /** SVG output size options as [scale, width, height]. */
  svgSizes: [number, number, number][] | null;
}
interface ConversionResult {
  url: string;
  previewUrl: string;
  size: number;
  format: ImageFormat;
  width: number;
  height: number;
}
const svgScales = [1, 2, 4];

/** A conversion page fixes both formats; the general converter leaves them open. */
export interface ConversionPreset {
  source: ImageFormat;
  target: ImageFormat;
}

const presetAccept: Record<ImageFormat, string> = {
  'image/jpeg': 'image/jpeg,.jpg,.jpeg',
  'image/png': 'image/png,.png',
  'image/webp': 'image/webp,.webp',
};

export default function ConverterWorkspace({
  preset,
  ...props
}: ToolLocaleProps & { preset?: ConversionPreset }) {
  return (
    <ToolLocaleProvider {...props}>
      <Workspace preset={preset} />
    </ToolLocaleProvider>
  );
}
function Workspace({ preset }: { preset?: ConversionPreset }) {
  const { t, locale, errorText } = useToolLocale();
  const formats: { format: ImageFormat; description: string }[] = [
    { format: 'image/jpeg', description: t('widelyCompatible') },
    { format: 'image/png', description: t('losslessKeepsTransparency') },
    { format: 'image/webp', description: t('compactKeepsTransparency') },
  ];
  const qualityId = useId();
  const backgroundId = useId();
  const formatId = useId();
  const operation = useRef(0);
  const downloadLink = useRef<HTMLAnchorElement>(null);
  const resources = useRef<{
    image: SourceImage | null;
    urls: Set<string>;
    resultUrls: Set<string>;
  }>({ image: null, urls: new Set(), resultUrls: new Set() });
  const [orientation, setOrientation] = useState<Rotation>(originalRotation);
  const [selected, setSelected] = useState<SelectedImage | null>(null);
  const [result, setResult] = useState<ConversionResult | null>(null);
  const [format, setFormat] = useState<ImageFormat>(preset?.target ?? 'image/png');
  const [quality, setQuality] = useState(90);
  const [svgScale, setSvgScale] = useState(1);
  const [background, setBackground] = useState('#ffffff');
  const [supported, setSupported] = useState<ImageFormat[] | null>(null);
  // Several files switch the general converter to the batch list; `id` remounts it.
  const [batch, setBatch] = useState<{
    files: File[];
    id: number;
    settings: ConvertSettings;
  } | null>(null);
  const addSettings = useRef<ConvertSettings | null>(null);
  const [busy, setBusy] = useState<'reading' | 'converting' | null>(null);
  const [error, setError] = useState('');
  const [wrongSource, setWrongSource] = useState(false);

  useEffect(() => {
    if (result) downloadLink.current?.focus({ preventScroll: true });
  }, [result]);

  useEffect(() => {
    let active = true;
    void supportedOutputFormats()
      .then((formats) => {
        if (active) setSupported(formats);
      })
      .catch(() => {
        if (active) {
          setSupported([]);
          setError(t('yourBrowserCouldNotCheckImageFormatSupport'));
        }
      });
    const ownedResources = resources.current;
    return () => {
      active = false;
      operation.current++;
      releaseSourceImage(ownedResources.image);
      for (const url of ownedResources.urls) URL.revokeObjectURL(url);
      for (const url of ownedResources.resultUrls) URL.revokeObjectURL(url);
    };
  }, []);

  function clearResult() {
    for (const url of resources.current.resultUrls) URL.revokeObjectURL(url);
    resources.current.resultUrls.clear();
    setResult(null);
  }
  function reset() {
    operation.current++;
    releaseSourceImage(resources.current.image);
    resources.current.image = null;
    for (const url of resources.current.urls) URL.revokeObjectURL(url);
    resources.current.urls.clear();
    clearResult();
    setSvgScale(1);
    setOrientation(originalRotation);
    setSelected(null);
    setBatch(null);
    setBusy(null);
    setError('');
    setWrongSource(false);
    setQuality(90);
    setBackground('#ffffff');
  }
  function changeSettings() {
    clearResult();
    setError('');
  }
  /** Adds picked images to the current image or batch, keeping the settings chosen so far. */
  function addFiles(added: File[]) {
    const current = batch?.files ?? (selected ? [selected.file] : []);
    void selectFiles([...current, ...added], addSettings.current ?? undefined);
  }

  async function selectFiles(files: File[], startSettings?: ConvertSettings) {
    // Format pages convert one image; the general converter takes a batch.
    if (files.length > 1 && preset) {
      setWrongSource(true);
      setError(t('chooseOneImageAtATimeBatchConversion'));
      return;
    }
    if (files.length > MAX_BATCH_FILES) {
      setWrongSource(false);
      setError(t('batchTooMany', { count: MAX_BATCH_FILES }));
      return;
    }
    if (files.reduce((sum, file) => sum + file.size, 0) > MAX_BATCH_BYTES) {
      setWrongSource(false);
      setError(t('batchTooLarge', { size: formatBytes(MAX_BATCH_BYTES, locale) }));
      return;
    }
    reset();
    if (files.length > 1) {
      setBatch({
        files,
        id: (batch?.id ?? 0) + 1,
        settings: startSettings ?? {
          // Like a single image: a batch of JPGs starts on PNG, so nothing is left unchanged.
          format: files.every((item) => item.type === 'image/jpeg') ? 'image/png' : 'image/jpeg',
          quality: 90,
          background: '#ffffff',
        },
      });
      return;
    }
    const file = files[0]!;
    const request = operation.current;
    setBusy('reading');
    try {
      // Format pages read only their own format; the general converter also opens HEIC, SVG,
      // GIF and BMP, each decoder chosen from the file's first bytes.
      const image: SourceImage = preset
        ? await loadImage(file).then((loaded) => ({ ...loaded, label: formatLabel(loaded.format) }))
        : await loadSourceImage(file);
      if (request !== operation.current) {
        releaseSourceImage(image);
        return;
      }
      // Checked from the decoded file header, so a renamed file cannot pass.
      if (preset && image.format !== preset.source) {
        releaseSourceImage(image);
        setWrongSource(true);
        setError(t('conversionWrongSource', { format: formatLabel(preset.source) }));
        return;
      }
      resources.current.image = image;
      const url = URL.createObjectURL(image.preview ?? file);
      resources.current.urls.add(url);
      const svg = image.svg;
      setSelected({
        file,
        url,
        width: image.width,
        height: image.height,
        label: image.label,
        format: image.format,
        frames: image.frames ?? 1,
        svgSizes: svg
          ? svgScales.map((scale) => {
              const width = defaultSvgWidth(svg) * scale;
              return [scale, width, svgOutputHeight(svg, width)];
            })
          : null,
      });
      // Transparent sources (SVG, often PNG) start on PNG; photos and HEIC start on JPG.
      setFormat(
        preset?.target ?? (image.format === 'image/jpeg' || svg ? 'image/png' : 'image/jpeg'),
      );
    } catch (cause) {
      if (request !== operation.current) return;
      // Other formats, HEIC and SVG included, open in the general converter.
      if (
        preset &&
        cause instanceof ImageProcessingError &&
        cause.code === 'this_file_is_not_a_supported_image'
      ) {
        setWrongSource(true);
        setError(t('conversionWrongSource', { format: formatLabel(preset.source) }));
        return;
      }
      setError(
        cause instanceof ImageProcessingError
          ? errorText(cause)
          : t('thisImageCouldNotBeReadTryAnother'),
      );
    } finally {
      if (request === operation.current) setBusy(null);
    }
  }
  async function rotateInput(next: Rotation) {
    if (!selected || busy) return;
    const request = ++operation.current;
    clearResult();
    setError('');
    setBusy('reading');
    try {
      const image = await loadOrientedImage(selected.file, next);
      if (request !== operation.current) {
        image.bitmap.close();
        return;
      }
      const url = URL.createObjectURL(image.preview ?? selected.file);
      releaseSourceImage(resources.current.image);
      for (const oldUrl of resources.current.urls) URL.revokeObjectURL(oldUrl);
      resources.current.urls.clear();
      resources.current.urls.add(url);
      resources.current.image = { ...image, label: selected.label };
      setSelected({ ...selected, url, width: image.width, height: image.height });
      setOrientation(next);
    } catch (cause) {
      if (request === operation.current)
        setError(
          cause instanceof ImageProcessingError
            ? errorText(cause)
            : t('theImageCouldNotBeRotatedTryAgain'),
        );
    } finally {
      if (request === operation.current) setBusy(null);
    }
  }
  async function convert() {
    const image = resources.current.image;
    if (!image || !selected || busy) return;
    const request = ++operation.current;
    clearResult();
    setError('');
    setBusy('converting');
    try {
      const { blob, preview } = await convertSourceImage(
        image,
        format,
        quality,
        background,
        svgScale,
      );
      if (request !== operation.current) return;
      const url = URL.createObjectURL(blob);
      resources.current.resultUrls.add(url);
      const previewUrl = preview ? URL.createObjectURL(preview) : url;
      resources.current.resultUrls.add(previewUrl);
      const size = selected.svgSizes?.find(([scale]) => scale === svgScale);
      setResult({
        url,
        previewUrl,
        size: blob.size,
        format,
        width: size?.[1] ?? selected.width,
        height: size?.[2] ?? selected.height,
      });
    } catch (cause) {
      if (request !== operation.current) return;
      setError(
        cause instanceof ImageProcessingError
          ? errorText(cause)
          : t('somethingInterruptedConversionTryAgainOrChooseA'),
      );
    } finally {
      if (request === operation.current) setBusy(null);
    }
  }
  const status =
    busy === 'reading'
      ? t('readingYourImage')
      : busy === 'converting'
        ? t('convertingOnYourDevice')
        : result
          ? t('convertedReady', { format: formatLabel(result.format) })
          : selected && !error
            ? t('chooseYourOutputFormatThenConvert')
            : '';

  return (
    <ImageFileWorkspace
      selected={
        batch
          ? { name: '', details: '' }
          : selected
            ? {
                name: selected.file.name,
                details: `${selected.label} · ${selected.width.toLocaleString(locale)} × ${selected.height.toLocaleString(locale)} px · ${formatBytes(selected.file.size, locale)}`,
              }
            : null
      }
      reading={busy === 'reading'}
      onFiles={(files, append) => (append ? addFiles(files) : void selectFiles(files))}
      multiple={
        preset
          ? undefined
          : {
              hint: t('batchLimitHint', {
                count: MAX_BATCH_FILES,
                size: formatBytes(MAX_BATCH_BYTES, locale),
              }),
            }
      }
      onReset={reset}
      accept={preset ? presetAccept[preset.source] : anyImageAccept}
      formatsHint={
        preset
          ? t('conversionFormatsHint', { format: formatLabel(preset.source) })
          : t('convertAnyFormatsHint')
      }
      orientation={
        // Rotating reopens the file with the JPG, PNG and WebP reader only.
        batch || (selected && !selected.format)
          ? undefined
          : {
              value: orientation,
              onChange: (next) => void rotateInput(next),
              disabled: !!busy,
            }
      }
    >
      {(imageActions, imageInfo, pickMore) => {
        const openAddPicker = (settings: ConvertSettings) => {
          addSettings.current = settings;
          pickMore();
        };
        return (
          <>
            {batch && (
              <ConvertBatch
                key={batch.id}
                files={batch.files}
                settings={batch.settings}
                supported={supported}
                actions={imageActions}
                onAdd={batch.files.length < MAX_BATCH_FILES ? openAddPicker : undefined}
              />
            )}
            {selected && (
              <div className="grid md:grid-cols-[1.2fr_1fr]">
                <div className="min-w-0 border-b border-line p-5 sm:p-6 md:border-r md:border-b-0">
                  <ImagePreview
                    key={result?.previewUrl ?? selected.url}
                    actions={imageActions}
                    info={imageInfo}
                    original={selected.url}
                    compressed={result?.previewUrl ?? null}
                    width={selected.width}
                    height={selected.height}
                    resultLabel="Converted"
                  />
                </div>
                <div className="min-w-0 p-5 sm:p-6">
                  <h3 className="text-sm font-semibold">{t('conversionSettings')}</h3>
                  {preset ? (
                    <p className="mt-5 text-sm">
                      {`${formatLabel(preset.source)} → ${formatLabel(preset.target)}`}
                    </p>
                  ) : (
                    <fieldset
                      className="mt-5"
                      disabled={!!busy}
                      aria-describedby={`${formatId}-help`}
                    >
                      <legend className="text-sm font-medium">{t('convertTo')}</legend>
                      <div className="mt-3 grid grid-cols-3 gap-2">
                        {formats.map((item) => {
                          const isOriginal = item.format === selected.format;
                          const unavailable = !supported?.includes(item.format);
                          return (
                            <label
                              key={item.format}
                              className={`relative flex min-h-16 min-w-0 flex-col items-center justify-center rounded-lg border px-1 py-3 text-sm transition-colors ${format === item.format ? 'border-ink bg-ink text-surface' : isOriginal || unavailable ? 'cursor-not-allowed border-line text-muted' : 'cursor-pointer border-line hover:border-ink'}`}
                            >
                              <input
                                type="radio"
                                name={formatId}
                                value={item.format}
                                aria-label={formatLabel(item.format)}
                                checked={format === item.format}
                                disabled={isOriginal || unavailable}
                                className="peer absolute inset-0 size-full cursor-pointer opacity-0 disabled:cursor-not-allowed"
                                onChange={() => {
                                  setFormat(item.format);
                                  changeSettings();
                                }}
                              />
                              <span
                                className="pointer-events-none absolute inset-0 rounded-lg peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-accent"
                                aria-hidden="true"
                              />
                              <span className="pointer-events-none font-semibold">
                                {formatLabel(item.format)}
                              </span>
                              <span className="pointer-events-none mt-1 font-mono text-[11px]">
                                {isOriginal
                                  ? t('original')
                                  : unavailable
                                    ? supported
                                      ? t('unavailable')
                                      : t('checking')
                                    : ''}
                              </span>
                            </label>
                          );
                        })}
                      </div>
                      <p id={`${formatId}-help`} className="mt-3 text-xs leading-6 text-muted">
                        {formats.find((item) => item.format === format)?.description}.
                      </p>
                    </fieldset>
                  )}
                  {supported && !supported.includes('image/webp') && (
                    <p className="mt-2 text-xs leading-6 text-muted">
                      {' '}
                      {t('thisBrowserCannotCreateWebpUseJpgOr')}{' '}
                    </p>
                  )}
                  {selected.frames > 1 && (
                    <p className="mt-4 rounded-lg bg-accent-soft px-3 py-2 text-xs leading-5">
                      {t('gifAnimatedNotice', { frames: selected.frames })}
                    </p>
                  )}
                  {selected.svgSizes && (
                    <fieldset className="mt-5" disabled={!!busy}>
                      <legend className="text-sm font-medium">{t('convertSvgSize')}</legend>
                      <div className="mt-3 grid grid-cols-3 gap-2">
                        {selected.svgSizes.map(([scale, width, height]) => (
                          <label
                            key={scale}
                            className={`relative flex min-h-14 flex-col items-center justify-center rounded-lg border px-1 py-2 text-sm transition-colors ${svgScale === scale ? 'border-ink bg-ink text-surface' : 'cursor-pointer border-line hover:border-ink'}`}
                          >
                            <input
                              type="radio"
                              name={`${formatId}-scale`}
                              checked={svgScale === scale}
                              aria-label={t('formatConvertOutputSize', { width, height })}
                              className="peer absolute inset-0 size-full cursor-pointer opacity-0"
                              onChange={() => {
                                setSvgScale(scale);
                                changeSettings();
                              }}
                            />
                            <span
                              className="pointer-events-none absolute inset-0 rounded-lg peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-accent"
                              aria-hidden="true"
                            />
                            <span className="pointer-events-none font-semibold">{`${scale}×`}</span>
                            <span className="pointer-events-none mt-0.5 font-mono text-[11px]">
                              {t('formatConvertOutputSize', {
                                width: width.toLocaleString(locale),
                                height: height.toLocaleString(locale),
                              })}
                            </span>
                          </label>
                        ))}
                      </div>
                    </fieldset>
                  )}
                  {format === 'image/jpeg' && (
                    <div className="mt-5">
                      <label htmlFor={backgroundId} className="text-sm font-medium">
                        {' '}
                        {t('jpgBackground')}{' '}
                      </label>
                      <div className="mt-3 flex items-center gap-3">
                        <input
                          id={backgroundId}
                          name="background"
                          type="color"
                          value={background}
                          disabled={!!busy}
                          className="h-11 w-14 cursor-pointer rounded-lg border border-line bg-surface p-1"
                          onChange={(event) => {
                            setBackground(event.target.value);
                            changeSettings();
                          }}
                        />
                        <output htmlFor={backgroundId} className="text-sm uppercase tabular-nums">
                          {background}
                        </output>
                      </div>
                      <p className="mt-2 text-xs leading-6 text-muted">
                        {' '}
                        {t('replacesTransparencyDefaultWhite')}{' '}
                      </p>
                    </div>
                  )}
                  {format !== 'image/png' ? (
                    <div className="mt-5">
                      <div className="flex justify-between gap-3">
                        <label htmlFor={qualityId} className="text-sm font-medium">
                          {' '}
                          {t('quality')}{' '}
                        </label>
                        <output
                          htmlFor={qualityId}
                          className="font-mono text-sm font-medium text-ink tabular-nums"
                        >
                          {new Intl.NumberFormat(locale, { style: 'percent' }).format(
                            quality / 100,
                          )}
                        </output>
                      </div>
                      <input
                        id={qualityId}
                        name="quality"
                        type="range"
                        min="10"
                        max="100"
                        step="1"
                        value={quality}
                        disabled={!!busy}
                        aria-describedby={`${qualityId}-help`}
                        className="my-2 block min-h-11 w-full cursor-pointer accent-accent"
                        onChange={(event) => {
                          setQuality(Number(event.target.value));
                          changeSettings();
                        }}
                      />
                      <p id={`${qualityId}-help`} className="text-xs leading-6 text-muted">
                        {' '}
                        {t('lowerQualityCanReduceSizeAndDetail')}{' '}
                      </p>
                    </div>
                  ) : (
                    <p className="mt-5 rounded-xl bg-canvas p-4 text-sm leading-6 text-muted">
                      {' '}
                      {t('losslessWithTransparencyFileSizeMayIncrease')}{' '}
                    </p>
                  )}
                  {!result && (
                    <button
                      type="button"
                      className={`${primaryButton} mt-5 w-full`}
                      disabled={!!busy || !supported?.includes(format)}
                      onClick={() => void convert()}
                    >
                      {busy === 'converting'
                        ? t('converting')
                        : t('convertToFormat', { format: formatLabel(format) })}
                    </button>
                  )}
                  {result && (
                    <div className="mt-6 border-t border-line pt-5">
                      <dl className="grid grid-cols-2 gap-3 text-sm">
                        <div>
                          <dt className="text-xs text-muted">
                            {' '}
                            {t('original2')} {selected.label}
                          </dt>
                          <dd className="mt-1 font-mono font-medium tabular-nums">
                            {formatBytes(selected.file.size, locale)}
                          </dd>
                        </div>
                        <div>
                          <dt className="text-xs text-muted">
                            {' '}
                            {t('converted')} {formatLabel(result.format)}
                          </dt>
                          <dd className="mt-1 font-mono font-medium tabular-nums">
                            {formatBytes(result.size, locale)}
                          </dd>
                        </div>
                      </dl>
                      <p className="mt-4 rounded-xl bg-accent-soft p-3 text-sm leading-6">
                        {selected.label} → {formatLabel(result.format)}
                        {result.width === selected.width && result.height === selected.height
                          ? t('dimensionsUnchanged2')
                          : ` · ${t('formatConvertOutputSize', {
                              width: result.width.toLocaleString(locale),
                              height: result.height.toLocaleString(locale),
                            })}.`}{' '}
                        {result.size > selected.file.size ? t('thisFormatMadeALargerFile') : ''}
                      </p>
                      <a
                        ref={downloadLink}
                        href={result.url}
                        download={convertedFilename(
                          selected.file.name,
                          result.format,
                          locale === 'fr' ? 'convertie' : 'converted',
                        )}
                        className={`${primaryButton} mt-4 w-full`}
                      >
                        {' '}
                        {t('download')} {formatLabel(result.format)}
                      </a>
                      <FileDetails>
                        {' '}
                        {t('reEncodingRemovesExifMetadataIncludingGpsColor')}{' '}
                      </FileDetails>
                    </div>
                  )}
                  {!preset && (
                    <div className="mt-6 border-t border-line pt-5">
                      <button
                        type="button"
                        className={`${secondaryButton} w-full`}
                        disabled={!!busy}
                        onClick={() => openAddPicker({ format, quality, background })}
                      >
                        {t('batchAddMore')}
                      </button>
                      <p className="mt-2 text-xs leading-5 text-muted">
                        {t('convertAddMoreHelp', { count: MAX_BATCH_FILES })}
                      </p>
                    </div>
                  )}
                </div>
              </div>
            )}
            {!batch && (
              <p
                role="status"
                aria-label={t('conversionStatus')}
                aria-live="polite"
                aria-atomic="true"
                className={
                  busy ? 'border-t border-line px-5 py-4 text-sm text-muted sm:px-6' : 'sr-only'
                }
              >
                {status}
              </p>
            )}
            {error && (
              <div
                role="alert"
                className="border-t border-line px-5 py-4 text-sm leading-6 sm:px-6"
              >
                <strong className="font-semibold">{t('couldnTFinish')}</strong> {error}
                {wrongSource && (
                  <>
                    {' '}
                    <a
                      href={localePath(routes.convert, locale)}
                      className="font-medium text-accent underline underline-offset-4"
                    >
                      {t('openTheImageConverter')}
                    </a>
                  </>
                )}
              </div>
            )}
          </>
        );
      }}
    </ImageFileWorkspace>
  );
}
