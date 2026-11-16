import { ToolLocaleProvider, type ToolLocaleProps, useToolLocale } from '../../i18n/ToolLocale';
import { useEffect, useId, useRef, useState } from 'react';
import FileDetails from './FileDetails';
import ImageFileWorkspace, { primaryButton } from './ImageFileWorkspace';
import ImagePreview from './ImagePreview';
import {
  convertHeic,
  heicFilename,
  loadHeicImage,
  type HeicImage,
  type HeicOutputFormat,
} from '../../lib/image/heic';
import { ImageProcessingError, formatBytes, formatLabel } from '../../lib/image/image';

interface SelectedImage {
  file: File;
  url: string;
  width: number;
  height: number;
}
interface ConversionResult {
  url: string;
  previewUrl: string;
  size: number;
  format: HeicOutputFormat;
}

export default function HeicWorkspace(props: ToolLocaleProps) {
  return (
    <ToolLocaleProvider {...props}>
      <Workspace />
    </ToolLocaleProvider>
  );
}
function Workspace() {
  const { t, locale, errorText } = useToolLocale();
  const formats: { format: HeicOutputFormat; description: string }[] = [
    { format: 'image/jpeg', description: t('widelyCompatible') },
    { format: 'image/png', description: t('losslessKeepsTransparency') },
  ];
  const qualityId = useId();
  const formatId = useId();
  const operation = useRef(0);
  const downloadLink = useRef<HTMLAnchorElement>(null);
  const resources = useRef<{
    image: HeicImage | null;
    urls: Set<string>;
    resultUrls: Set<string>;
  }>({ image: null, urls: new Set(), resultUrls: new Set() });
  const [selected, setSelected] = useState<SelectedImage | null>(null);
  const [result, setResult] = useState<ConversionResult | null>(null);
  const [format, setFormat] = useState<HeicOutputFormat>('image/jpeg');
  const [quality, setQuality] = useState(90);
  const [busy, setBusy] = useState<'reading' | 'converting' | null>(null);
  const [error, setError] = useState('');

  useEffect(() => {
    if (result) downloadLink.current?.focus({ preventScroll: true });
  }, [result]);

  useEffect(() => {
    const ownedResources = resources.current;
    return () => {
      operation.current++;
      ownedResources.image?.bitmap.close();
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
    resources.current.image?.bitmap.close();
    resources.current.image = null;
    for (const url of resources.current.urls) URL.revokeObjectURL(url);
    resources.current.urls.clear();
    clearResult();
    setSelected(null);
    setBusy(null);
    setError('');
    setFormat('image/jpeg');
    setQuality(90);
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
      const image = await loadHeicImage(file);
      if (request !== operation.current) {
        image.bitmap.close();
        return;
      }
      resources.current.image = image;
      const url = URL.createObjectURL(image.preview);
      resources.current.urls.add(url);
      setSelected({ file, url, width: image.width, height: image.height });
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
  async function convert() {
    const image = resources.current.image;
    if (!image || !selected || busy) return;
    const request = ++operation.current;
    clearResult();
    setError('');
    setBusy('converting');
    try {
      const { blob, preview } = await convertHeic(image, format, quality);
      if (request !== operation.current) return;
      const url = URL.createObjectURL(blob);
      resources.current.resultUrls.add(url);
      const previewUrl = preview ? URL.createObjectURL(preview) : url;
      resources.current.resultUrls.add(previewUrl);
      setResult({ url, previewUrl, size: blob.size, format });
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
      ? t('heicDecodingOnYourDevice')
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
        selected
          ? {
              name: selected.file.name,
              details: `HEIC · ${selected.width.toLocaleString(locale)} × ${selected.height.toLocaleString(locale)} px · ${formatBytes(selected.file.size, locale)}`,
            }
          : null
      }
      reading={busy === 'reading'}
      onFiles={(files) => void selectFiles(files)}
      onReset={reset}
      accept="image/heic,image/heif,.heic,.heif"
      formatsHint={t('heicFormatsHint')}
    >
      {(imageActions, imageInfo) => (
        <>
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
                {format === 'image/jpeg' ? (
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
                          {' '}
                          {t('original2')} {'HEIC'}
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
                      {`HEIC → ${formatLabel(result.format)}`}
                      {t('dimensionsUnchanged2')}{' '}
                      {result.size > selected.file.size ? t('thisFormatMadeALargerFile') : ''}
                    </p>
                    <a
                      ref={downloadLink}
                      href={result.url}
                      download={heicFilename(selected.file.name, result.format)}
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
