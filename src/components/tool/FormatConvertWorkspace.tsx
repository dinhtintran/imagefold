import { useToolLocale } from '../../i18n/ToolLocale';
import { useEffect, useId, useRef, useState } from 'react';
import FileDetails from './FileDetails';
import ImageFileWorkspace, { primaryButton, secondaryButton } from './ImageFileWorkspace';
import ImagePreview from './ImagePreview';
import {
  ImageProcessingError,
  formatBytes,
  formatLabel,
  outputFilename,
} from '../../lib/image/image';

export type StillFormat = 'image/jpeg' | 'image/png';

interface SourceImage {
  width: number;
  height: number;
  /** Always a still preview: most source formats cannot be shown as they are. */
  preview: Blob;
}

/**
 * One input format that converts to JPG or PNG: HEIC, SVG, or GIF and BMP.
 * The tool wrapper supplies the decoder, its texts and the optional controls.
 */
export interface FormatSource<T extends SourceImage> {
  accept: string;
  formatsHint: string;
  readingStatus: string;
  load: (file: File) => Promise<T>;
  /** Format name shown beside the file, and an optional notice such as a dropped animation. */
  describe: (image: T) => { label: string; notice?: string };
  convert: (
    image: T,
    format: StillFormat,
    quality: number,
    background: string,
    width: number,
  ) => Promise<{ blob: Blob; preview: Blob | null }>;
  release: (image: T) => void;
  /** Vector input is drawn again at the chosen width instead of keeping its pixels. */
  scalable?: {
    defaultWidth: (image: T) => number;
    maxWidth: (image: T) => number;
    height: (image: T, width: number) => number;
  };
  /** Offer a JPG background color for sources that can be transparent. */
  background?: boolean;
  /** Selected output before the user picks one; JPG unless set. */
  defaultFormat?: StillFormat;
}

interface SelectedImage {
  file: File;
  url: string;
  width: number;
  height: number;
  label: string;
  notice?: string;
}
interface ConversionResult {
  url: string;
  previewUrl: string;
  size: number;
  format: StillFormat;
  width: number;
  height: number;
}

const SCALES = [1, 2, 4] as const;

export default function FormatConvertWorkspace<T extends SourceImage>({
  source,
}: {
  source: FormatSource<T>;
}) {
  const { t, locale, errorText } = useToolLocale();
  const formats: { format: StillFormat; description: string }[] = [
    { format: 'image/jpeg', description: t('widelyCompatible') },
    { format: 'image/png', description: t('losslessKeepsTransparency') },
  ];
  const qualityId = useId();
  const formatId = useId();
  const widthId = useId();
  const backgroundId = useId();
  const operation = useRef(0);
  const downloadLink = useRef<HTMLAnchorElement>(null);
  const resources = useRef<{ image: T | null; urls: Set<string>; resultUrls: Set<string> }>({
    image: null,
    urls: new Set(),
    resultUrls: new Set(),
  });
  const [image, setImage] = useState<T | null>(null);
  const [selected, setSelected] = useState<SelectedImage | null>(null);
  const [result, setResult] = useState<ConversionResult | null>(null);
  const [format, setFormat] = useState<StillFormat>(source.defaultFormat ?? 'image/jpeg');
  const [quality, setQuality] = useState(90);
  const [background, setBackground] = useState('#ffffff');
  const [width, setWidth] = useState('');
  const [busy, setBusy] = useState<'reading' | 'converting' | null>(null);
  const [error, setError] = useState('');
  const pixels = (value: number) => value.toLocaleString(locale);

  useEffect(() => {
    if (result) downloadLink.current?.focus({ preventScroll: true });
  }, [result]);

  useEffect(() => {
    const owned = resources.current;
    return () => {
      operation.current++;
      if (owned.image) source.release(owned.image);
      for (const url of owned.urls) URL.revokeObjectURL(url);
      for (const url of owned.resultUrls) URL.revokeObjectURL(url);
    };
  }, [source]);

  function clearResult() {
    for (const url of resources.current.resultUrls) URL.revokeObjectURL(url);
    resources.current.resultUrls.clear();
    setResult(null);
  }
  function reset() {
    operation.current++;
    if (resources.current.image) source.release(resources.current.image);
    resources.current.image = null;
    setImage(null);
    for (const url of resources.current.urls) URL.revokeObjectURL(url);
    resources.current.urls.clear();
    clearResult();
    setSelected(null);
    setBusy(null);
    setError('');
    setFormat(source.defaultFormat ?? 'image/jpeg');
    setQuality(90);
    setBackground('#ffffff');
    setWidth('');
  }
  function changeSettings() {
    clearResult();
    setError('');
  }
  async function selectFiles(files: File[]) {
    if (files.length !== 1) {
      setError(t('chooseOneImageAtATimeBatchConversion'));
      return;
    }
    const file = files[0]!;
    reset();
    const request = operation.current;
    setBusy('reading');
    try {
      const image = await source.load(file);
      if (request !== operation.current) {
        source.release(image);
        return;
      }
      resources.current.image = image;
      setImage(image);
      const url = URL.createObjectURL(image.preview);
      resources.current.urls.add(url);
      if (source.scalable) setWidth(String(source.scalable.defaultWidth(image)));
      setSelected({
        file,
        url,
        width: Math.round(image.width),
        height: Math.round(image.height),
        ...source.describe(image),
      });
    } catch (cause) {
      if (request !== operation.current) return;
      setError(
        cause instanceof ImageProcessingError
          ? errorText(cause)
          : t('thisImageCouldNotBeReadTryAnother'),
      );
    } finally {
      if (request === operation.current) setBusy(null);
    }
  }
  const outputWidth = source.scalable && /^\d+$/.test(width.trim()) ? Number(width) : null;
  const outputHeight =
    image && source.scalable && outputWidth ? source.scalable.height(image, outputWidth) : null;

  async function convert() {
    if (!image || !selected || busy) return;
    const request = ++operation.current;
    clearResult();
    setError('');
    setBusy('converting');
    try {
      // Non-numeric text is passed on as NaN so the decoder reports it like any invalid width.
      const targetWidth = source.scalable ? (outputWidth ?? NaN) : selected.width;
      const { blob, preview } = await source.convert(
        image,
        format,
        quality,
        background,
        targetWidth,
      );
      if (request !== operation.current) return;
      const url = URL.createObjectURL(blob);
      resources.current.resultUrls.add(url);
      const previewUrl = preview ? URL.createObjectURL(preview) : url;
      resources.current.resultUrls.add(previewUrl);
      setResult({
        url,
        previewUrl,
        size: blob.size,
        format,
        width: targetWidth,
        height: source.scalable ? source.scalable.height(image, targetWidth) : selected.height,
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
      ? source.readingStatus
      : busy === 'converting'
        ? t('convertingOnYourDevice')
        : result
          ? source.scalable
            ? t('formatConvertReadyAtSize', {
                format: formatLabel(result.format),
                width: pixels(result.width),
                height: pixels(result.height),
              })
            : t('convertedReady', { format: formatLabel(result.format) })
          : selected && !error
            ? t('chooseYourOutputFormatThenConvert')
            : '';

  return (
    <ImageFileWorkspace
      selected={
        selected
          ? {
              name: selected.file.name,
              details: `${selected.label} · ${pixels(selected.width)} × ${pixels(selected.height)} px · ${formatBytes(selected.file.size, locale)}`,
            }
          : null
      }
      reading={busy === 'reading'}
      onFiles={(files) => void selectFiles(files)}
      onReset={reset}
      accept={source.accept}
      formatsHint={source.formatsHint}
    >
      {(imageActions, imageInfo) => (
        <>
          {selected && image && (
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
                {selected.notice && (
                  <p className="mt-4 rounded-xl bg-accent-soft p-3 text-sm leading-6">
                    {selected.notice}
                  </p>
                )}
                <fieldset className="mt-5" disabled={!!busy} aria-describedby={`${formatId}-help`}>
                  <legend className="text-sm font-medium">{t('convertTo')}</legend>
                  <div className="mt-3 grid grid-cols-2 gap-2">
                    {formats.map((item) => (
                      <label
                        key={item.format}
                        className={`relative flex min-h-14 min-w-0 cursor-pointer items-center justify-center rounded-lg border px-1 py-3 text-sm transition-colors ${format === item.format ? 'border-ink bg-ink text-surface' : 'border-line hover:border-ink'}`}
                      >
                        <input
                          type="radio"
                          name={formatId}
                          value={item.format}
                          aria-label={formatLabel(item.format)}
                          checked={format === item.format}
                          className="peer absolute inset-0 size-full cursor-pointer opacity-0"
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
                      </label>
                    ))}
                  </div>
                  <p id={`${formatId}-help`} className="mt-3 text-xs leading-6 text-muted">
                    {formats.find((item) => item.format === format)?.description}.
                  </p>
                </fieldset>
                {source.scalable && (
                  <div className="mt-5">
                    <label htmlFor={widthId} className="text-sm font-medium">
                      {t('formatConvertOutputWidth')}
                    </label>
                    <div className="mt-3 flex flex-wrap items-center gap-2">
                      <div className="relative min-w-0 flex-1 basis-32">
                        <input
                          id={widthId}
                          name="width"
                          type="text"
                          inputMode="numeric"
                          autoComplete="off"
                          value={width}
                          disabled={!!busy}
                          aria-describedby={`${widthId}-help`}
                          className="min-h-11 w-full rounded-lg border border-line bg-surface py-2 pr-10 pl-3 font-mono text-sm tabular-nums focus-visible:border-ink"
                          onChange={(event) => {
                            setWidth(event.target.value);
                            changeSettings();
                          }}
                        />
                        <span
                          className="pointer-events-none absolute inset-y-0 right-3 flex items-center text-sm text-muted"
                          aria-hidden="true"
                        >
                          px
                        </span>
                      </div>
                      {SCALES.map((scale) => {
                        const scaled = Math.max(1, Math.round(image.width * scale));
                        return (
                          <button
                            key={scale}
                            type="button"
                            className={`${secondaryButton} px-3 font-mono`}
                            disabled={!!busy || scaled > source.scalable!.maxWidth(image)}
                            aria-label={t('formatConvertScaleButton', { scale })}
                            aria-pressed={outputWidth === scaled}
                            onClick={() => {
                              setWidth(String(scaled));
                              changeSettings();
                            }}
                          >
                            {`${scale}×`}
                          </button>
                        );
                      })}
                    </div>
                    <p
                      id={`${widthId}-help`}
                      className="mt-3 rounded-lg bg-canvas px-3 py-2 font-mono text-sm tabular-nums"
                      aria-live="polite"
                    >
                      {outputWidth && outputHeight
                        ? t('formatConvertOutputSize', {
                            width: pixels(outputWidth),
                            height: pixels(outputHeight),
                          })
                        : t('formatConvertEnterWidth')}
                    </p>
                    <p className="mt-2 text-xs leading-6 text-muted">
                      {t('formatConvertScaleHint')}
                    </p>
                  </div>
                )}
                {source.background && format === 'image/jpeg' && (
                  <div className="mt-5">
                    <label htmlFor={backgroundId} className="text-sm font-medium">
                      {t('jpgBackground')}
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
                      {t('replacesTransparencyDefaultWhite')}
                    </p>
                  </div>
                )}
                {format === 'image/jpeg' ? (
                  <div className="mt-5">
                    <div className="flex justify-between gap-3">
                      <label htmlFor={qualityId} className="text-sm font-medium">
                        {t('quality')}
                      </label>
                      <output
                        htmlFor={qualityId}
                        className="font-mono text-sm font-medium text-ink tabular-nums"
                      >
                        {new Intl.NumberFormat(locale, { style: 'percent' }).format(quality / 100)}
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
                      {t('lowerQualityCanReduceSizeAndDetail')}
                    </p>
                  </div>
                ) : (
                  <p className="mt-5 rounded-xl bg-canvas p-4 text-sm leading-6 text-muted">
                    {t('losslessWithTransparencyFileSizeMayIncrease')}
                  </p>
                )}
                {!result && (
                  <button
                    type="button"
                    className={`${primaryButton} mt-5 w-full`}
                    disabled={!!busy}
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
                          {t('original2')} {selected.label}
                        </dt>
                        <dd className="mt-1 font-mono font-medium tabular-nums">
                          {formatBytes(selected.file.size, locale)}
                        </dd>
                      </div>
                      <div>
                        <dt className="text-xs text-muted">
                          {t('converted')} {formatLabel(result.format)}
                        </dt>
                        <dd className="mt-1 font-mono font-medium tabular-nums">
                          {formatBytes(result.size, locale)}
                        </dd>
                      </div>
                    </dl>
                    <p className="mt-4 rounded-xl bg-accent-soft p-3 text-sm leading-6">
                      {`${selected.label} → ${formatLabel(result.format)}`}
                      {source.scalable
                        ? ` · ${t('formatConvertOutputSize', { width: pixels(result.width), height: pixels(result.height) })}`
                        : t('dimensionsUnchanged2')}{' '}
                      {!source.scalable && result.size > selected.file.size
                        ? t('thisFormatMadeALargerFile')
                        : ''}
                    </p>
                    <a
                      ref={downloadLink}
                      href={result.url}
                      download={outputFilename(selected.file.name, result.format)}
                      className={`${primaryButton} mt-4 w-full`}
                    >
                      {t('download')} {formatLabel(result.format)}
                    </a>
                    <FileDetails>{t('reEncodingRemovesExifMetadataIncludingGpsColor')}</FileDetails>
                  </div>
                )}
              </div>
            </div>
          )}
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
          {error && (
            <div role="alert" className="border-t border-line px-5 py-4 text-sm leading-6 sm:px-6">
              <strong className="font-semibold">{t('couldnTFinish')}</strong> {error}
            </div>
          )}
        </>
      )}
    </ImageFileWorkspace>
  );
}
