import { ToolLocaleProvider, type ToolLocaleProps, useToolLocale } from '../../i18n/ToolLocale';
import { loadOrientedImage, originalRotation, type Rotation } from '../../lib/image/rotate';
import { useEffect, useId, useRef, useState } from 'react';
import FileDetails from './FileDetails';
import ImageFileWorkspace, { primaryButton } from './ImageFileWorkspace';
import {
  ImageProcessingError,
  formatBytes,
  formatLabel,
  loadImage,
  type ImageFormat,
  type LoadedImage,
} from '../../lib/image/image';
import {
  linkedDimension,
  percentageDimensions,
  percentageValidation,
  resizeByPercentage,
  parseDimension,
  resizeImage,
  resizedFilename,
  resizeValidation,
} from '../../lib/image/resize';

interface SelectedImage {
  file: File;
  url: string;
  width: number;
  height: number;
  format: ImageFormat;
}
interface ResizeResult {
  url: string;
  previewUrl: string;
  size: number;
  width: number;
  height: number;
}

export default function ResizerWorkspace(props: ToolLocaleProps) {
  return (
    <ToolLocaleProvider {...props}>
      <Workspace />
    </ToolLocaleProvider>
  );
}
function Workspace() {
  const { t, locale, errorText } = useToolLocale();
  const widthId = useId(),
    heightId = useId(),
    percentageId = useId(),
    modeId = useId(),
    lockId = useId(),
    qualityId = useId(),
    helpId = useId();
  const widthInput = useRef<HTMLInputElement>(null);
  const percentageInput = useRef<HTMLInputElement>(null);
  const operation = useRef(0);
  const downloadLink = useRef<HTMLAnchorElement>(null);
  const resources = useRef<{
    image: LoadedImage | null;
    urls: Set<string>;
    resultUrls: Set<string>;
  }>({ image: null, urls: new Set(), resultUrls: new Set() });
  const [orientation, setOrientation] = useState<Rotation>(originalRotation);
  const [selected, setSelected] = useState<SelectedImage | null>(null);
  const [result, setResult] = useState<ResizeResult | null>(null);
  const [width, setWidth] = useState('');
  const [height, setHeight] = useState('');
  const [mode, setMode] = useState<'pixels' | 'percentage'>('pixels');
  const [percentage, setPercentage] = useState('100');
  const [locked, setLocked] = useState(true);
  const [lastEdited, setLastEdited] = useState<'width' | 'height'>('width');
  const [quality, setQuality] = useState(90);
  const [busy, setBusy] = useState<'reading' | 'resizing' | null>(null);
  const [error, setError] = useState('');

  useEffect(() => {
    if (result) downloadLink.current?.focus({ preventScroll: true });
  }, [result]);

  useEffect(() => {
    const owned = resources.current;
    return () => {
      operation.current++;
      owned.image?.bitmap.close();
      for (const url of owned.urls) URL.revokeObjectURL(url);
      for (const url of owned.resultUrls) URL.revokeObjectURL(url);
    };
  }, []);

  function clearResult() {
    for (const url of resources.current.resultUrls) URL.revokeObjectURL(url);
    resources.current.resultUrls.clear();
    setResult(null);
    setError('');
  }
  function reset() {
    operation.current++;
    resources.current.image?.bitmap.close();
    resources.current.image = null;
    for (const url of resources.current.urls) URL.revokeObjectURL(url);
    resources.current.urls.clear();
    clearResult();
    setOrientation(originalRotation);
    setSelected(null);
    setBusy(null);
    setWidth('');
    setHeight('');
    setMode('pixels');
    setPercentage('100');
    setLocked(true);
    setLastEdited('width');
    setQuality(90);
  }
  async function selectFiles(files: File[]) {
    if (files.length !== 1) {
      setError(t('chooseOneImageAtATimeBatchResizing'));
      return;
    }
    const file = files[0]!;
    reset();
    const request = operation.current;
    setBusy('reading');
    try {
      const image = await loadImage(file);
      if (request !== operation.current) {
        image.bitmap.close();
        return;
      }
      resources.current.image = image;
      const url = URL.createObjectURL(image.preview ?? file);
      resources.current.urls.add(url);
      setSelected({ file, url, width: image.width, height: image.height, format: image.format });
      setWidth(String(image.width));
      setHeight(String(image.height));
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
  function changeDimension(value: string, side: 'width' | 'height') {
    clearResult();
    setLastEdited(side);
    if (side === 'width') setWidth(value);
    else setHeight(value);
    if (locked && selected) {
      const linked = linkedDimension(value, side, selected);
      if (linked !== null) {
        if (side === 'width') setHeight(linked);
        else setWidth(linked);
      }
    }
  }
  function toggleLock(next: boolean) {
    clearResult();
    setLocked(next);
    if (next && selected) {
      const linked = linkedDimension(lastEdited === 'width' ? width : height, lastEdited, selected);
      if (linked !== null) {
        if (lastEdited === 'width') setHeight(linked);
        else setWidth(linked);
      }
    }
  }
  const percentageSize = selected ? percentageDimensions(percentage, selected) : null;
  const validationCode = selected
    ? mode === 'percentage'
      ? percentageValidation(percentage, selected)
      : resizeValidation(width, height)
    : null;
  const validation = validationCode ? t(`error_${validationCode}`) : null;
  const targetWidth =
      mode === 'percentage' ? (percentageSize?.width ?? null) : parseDimension(width),
    targetHeight =
      mode === 'percentage' ? (percentageSize?.height ?? null) : parseDimension(height);
  const unchanged =
    mode === 'pixels' &&
    !!selected &&
    targetWidth === selected.width &&
    targetHeight === selected.height;
  const enlarging =
    !!selected && !validation && (targetWidth! > selected.width || targetHeight! > selected.height);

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
      resources.current.image?.bitmap.close();
      for (const oldUrl of resources.current.urls) URL.revokeObjectURL(oldUrl);
      resources.current.urls.clear();
      resources.current.urls.add(url);
      resources.current.image = image;
      setSelected({ ...selected, url, width: image.width, height: image.height });
      setOrientation(next);
      if ((next.turns - orientation.turns + 4) % 2) {
        setWidth(height);
        setHeight(width);
        setLastEdited(lastEdited === 'width' ? 'height' : 'width');
      }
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
  async function resize() {
    const image = resources.current.image;
    if (!image || !selected || busy) return;
    if (validation || targetWidth === null || targetHeight === null) {
      (mode === 'percentage' ? percentageInput : widthInput).current?.focus();
      return;
    }
    const request = ++operation.current;
    clearResult();
    setBusy('resizing');
    try {
      const { blob, preview } = await (mode === 'percentage'
        ? resizeByPercentage(image, percentage, quality)
        : resizeImage(image, targetWidth, targetHeight, quality));
      if (request !== operation.current) return;
      const url = URL.createObjectURL(blob),
        previewUrl = preview ? URL.createObjectURL(preview) : url;
      resources.current.resultUrls.add(url);
      resources.current.resultUrls.add(previewUrl);
      setResult({ url, previewUrl, size: blob.size, width: targetWidth, height: targetHeight });
    } catch (cause) {
      if (request !== operation.current) return;
      setError(
        cause instanceof ImageProcessingError
          ? errorText(cause)
          : t('somethingInterruptedResizingTryAgainOrChooseA'),
      );
    } finally {
      if (request === operation.current) setBusy(null);
    }
  }
  const status =
    busy === 'reading'
      ? t('readingYourImage')
      : busy === 'resizing'
        ? t('resizingOnYourDevice')
        : result
          ? t('resizedReady', {
              width: result.width.toLocaleString(locale),
              height: result.height.toLocaleString(locale),
            })
          : selected && !error && !validation
            ? unchanged
              ? t('enterANewWidthOrHeightToResize')
              : t('settingsChangedResizeTheImageToPreviewThe')
            : '';

  return (
    <ImageFileWorkspace
      selected={
        selected
          ? {
              name: selected.file.name,
              details: `${formatLabel(selected.format)} · ${selected.width.toLocaleString(locale)} × ${selected.height.toLocaleString(locale)} px · ${formatBytes(selected.file.size, locale)}`,
            }
          : null
      }
      reading={busy === 'reading'}
      onFiles={(files) => void selectFiles(files)}
      onReset={reset}
      orientation={{
        value: orientation,
        onChange: (next) => void rotateInput(next),
        disabled: !!busy,
      }}
    >
      {(imageActions, imageInfo) => (
        <>
          {selected && (
            <div className="grid md:grid-cols-[1.2fr_1fr]">
              <div className="min-w-0 border-b border-line p-5 sm:p-6 md:border-r md:border-b-0">
                <figure>
                  <h3 className="mb-4 text-sm font-semibold">
                    {result ? t('resizedPreview') : t('originalPreview')}
                  </h3>
                  <div className="relative h-64 overflow-hidden rounded-lg border border-line bg-checker sm:h-80">
                    {imageActions}
                    <img
                      src={result?.previewUrl ?? selected.url}
                      alt={result ? t('resizedImagePreview') : t('originalImagePreview')}
                      width={result?.width ?? selected.width}
                      height={result?.height ?? selected.height}
                      className="size-full object-contain p-3"
                    />
                  </div>
                  <figcaption className="mt-3">
                    {imageInfo}
                    {result && (
                      <p className="mt-1 text-xs leading-5 text-muted">
                        {' '}
                        {t('output2')} {result.width.toLocaleString(locale)} ×{' '}
                        {result.height.toLocaleString(locale)} px
                      </p>
                    )}
                  </figcaption>
                </figure>
              </div>
              <div className="min-w-0 p-5 sm:p-6">
                <h3 className="text-sm font-semibold">{t('resizeSettings')}</h3>
                <form
                  className="mt-5"
                  noValidate
                  onSubmit={(event) => {
                    event.preventDefault();
                    void resize();
                  }}
                >
                  <fieldset disabled={!!busy}>
                    <legend className="sr-only">{t('outputDimensionsInPixels')}</legend>
                    <fieldset className="mb-5">
                      <legend className="sr-only">{t('resizeMethod')}</legend>
                      <div className="grid grid-cols-2 gap-2">
                        {(['pixels', 'percentage'] as const).map((value) => (
                          <label
                            key={value}
                            className="relative flex min-h-11 min-w-0 cursor-pointer items-center justify-center rounded-md border border-line px-3 py-2 text-center text-sm has-checked:border-ink has-checked:bg-ink has-checked:text-surface"
                          >
                            <input
                              type="radio"
                              name={modeId}
                              value={value}
                              checked={mode === value}
                              onChange={() => {
                                clearResult();
                                setMode(value);
                              }}
                              className="peer absolute inset-0 size-full cursor-pointer opacity-0"
                            />
                            <span className="pointer-events-none absolute inset-0 rounded-md peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-accent" />
                            <span className="min-w-0 wrap-anywhere">
                              {value === 'pixels' ? t('resizeByPixels') : t('resizeByPercentage')}
                            </span>
                          </label>
                        ))}
                      </div>
                    </fieldset>
                    {mode === 'percentage' ? (
                      <>
                        <label htmlFor={percentageId} className="text-sm font-medium">
                          {t('resizePercentage')}
                        </label>
                        <div className="relative mt-2">
                          <input
                            ref={percentageInput}
                            id={percentageId}
                            name="percentage"
                            type="text"
                            inputMode="decimal"
                            autoComplete="off"
                            value={percentage}
                            aria-invalid={!!validation}
                            aria-describedby={helpId}
                            className="min-h-12 w-full min-w-0 rounded-lg border border-line bg-surface pr-9 pl-3 font-mono text-base tabular-nums"
                            onChange={(event) => {
                              clearResult();
                              setPercentage(event.target.value);
                            }}
                          />
                          <span
                            aria-hidden="true"
                            className="pointer-events-none absolute inset-y-0 right-3 flex items-center text-xs text-muted"
                          >
                            %
                          </span>
                        </div>
                        <output
                          aria-label={t('outputDimensionsInPixels')}
                          className="mt-3 block rounded-lg border border-line bg-canvas px-3 py-3 font-mono text-sm wrap-break-word tabular-nums"
                        >
                          {t('resizePercentageOutput', {
                            width: percentageSize?.width.toLocaleString(locale) ?? '—',
                            height: percentageSize?.height.toLocaleString(locale) ?? '—',
                          })}
                        </output>
                        <p
                          id={helpId}
                          aria-live="polite"
                          className="mt-2 text-xs leading-6 text-muted"
                        >
                          {validation ?? t('resizePercentageHelp')}
                        </p>
                        {!validation &&
                          targetWidth === selected.width &&
                          targetHeight === selected.height && (
                            <p className="mt-2 text-xs leading-6 text-muted">
                              {t('resizePercentageSameSize')}
                            </p>
                          )}
                      </>
                    ) : (
                      <>
                        <div className="grid grid-cols-2 gap-3">
                          {(['width', 'height'] as const).map((side) => (
                            <div key={side} className="min-w-0">
                              <label
                                htmlFor={side === 'width' ? widthId : heightId}
                                className="text-sm font-medium"
                              >
                                {side === 'width' ? t('width') : t('height')}
                              </label>
                              <div className="relative mt-2">
                                <input
                                  ref={side === 'width' ? widthInput : undefined}
                                  id={side === 'width' ? widthId : heightId}
                                  name={side}
                                  type="text"
                                  inputMode="numeric"
                                  autoComplete="off"
                                  pattern="[0-9]*"
                                  value={side === 'width' ? width : height}
                                  aria-invalid={!!validation}
                                  aria-describedby={helpId}
                                  className="min-h-12 w-full min-w-0 rounded-lg border border-line bg-surface pr-9 pl-3 font-mono text-base tabular-nums"
                                  onChange={(event) => changeDimension(event.target.value, side)}
                                />
                                <span className="pointer-events-none absolute inset-y-0 right-3 flex items-center text-xs text-muted">
                                  px
                                </span>
                              </div>
                            </div>
                          ))}
                        </div>
                        <label
                          htmlFor={lockId}
                          className="mt-3 flex min-h-11 cursor-pointer items-center gap-3 text-sm font-medium"
                        >
                          <input
                            id={lockId}
                            name="aspect-ratio"
                            type="checkbox"
                            checked={locked}
                            className="size-4 accent-accent"
                            onChange={(event) => toggleLock(event.target.checked)}
                          />{' '}
                          {t('lockAspectRatio')}{' '}
                        </label>
                        <p
                          id={helpId}
                          aria-live="polite"
                          className="mt-1 text-xs leading-6 text-muted"
                        >
                          {validation ??
                            (locked
                              ? t('originalRatioRounded')
                              : t('changingTheRatioCanStretchTheImage'))}
                        </p>
                      </>
                    )}
                    <p className="mt-2 text-xs leading-6 text-muted">
                      {' '}
                      {t('max16383PxPerSide64Mp')}{' '}
                    </p>
                    {enlarging && (
                      <p className="mt-4 rounded-xl bg-accent-soft p-3 text-sm leading-6">
                        {' '}
                        {t('youReEnlargingThisImageItMayLook')}{' '}
                      </p>
                    )}
                    {selected.format !== 'image/png' && (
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
                          className="my-2 block min-h-11 w-full cursor-pointer accent-accent"
                          onChange={(event) => {
                            setQuality(Number(event.target.value));
                            clearResult();
                          }}
                        />
                        <p className="text-xs leading-6 text-muted">
                          {' '}
                          {t('lowerQualityCanReduceSizeAndDetail')}{' '}
                        </p>
                      </div>
                    )}
                  </fieldset>
                  {!result && (
                    <button
                      type="submit"
                      className={`${primaryButton} mt-5 w-full`}
                      disabled={!!busy || unchanged || !!validation}
                    >
                      {busy === 'resizing' ? t('resizing') : t('resizeImage')}
                    </button>
                  )}
                  {unchanged && (
                    <p className="mt-2 text-xs leading-6 text-muted">
                      {' '}
                      {t('theseAreTheOriginalDimensionsEnterADifferent')}{' '}
                    </p>
                  )}
                </form>
                {result && (
                  <div className="mt-6 border-t border-line pt-5">
                    <dl className="grid grid-cols-2 gap-3 text-sm">
                      <div>
                        <dt className="text-xs text-muted">{t('original')}</dt>
                        <dd className="mt-1 font-mono font-medium tabular-nums">
                          {selected.width.toLocaleString(locale)} ×{' '}
                          {selected.height.toLocaleString(locale)} px
                        </dd>
                        <dd className="mt-1 text-xs text-muted">
                          {formatBytes(selected.file.size, locale)}
                        </dd>
                      </div>
                      <div>
                        <dt className="text-xs text-muted">{t('resized')}</dt>
                        <dd className="mt-1 font-mono font-medium tabular-nums">
                          {result.width.toLocaleString(locale)} ×{' '}
                          {result.height.toLocaleString(locale)} px
                        </dd>
                        <dd className="mt-1 text-xs text-muted">
                          {formatBytes(result.size, locale)}
                        </dd>
                      </div>
                    </dl>
                    {result.size > selected.file.size && (
                      <p className="mt-3 text-xs leading-6 text-muted">
                        {' '}
                        {t('theResizedFileIsLargerThanYourOriginal')}{' '}
                      </p>
                    )}
                    <a
                      ref={downloadLink}
                      href={result.url}
                      download={resizedFilename(
                        selected.file.name,
                        selected.format,
                        result.width,
                        result.height,
                      )}
                      className={`${primaryButton} mt-4 w-full`}
                    >
                      {' '}
                      {t('downloadResizedImage')}{' '}
                    </a>
                    <FileDetails>
                      {' '}
                      {t('savedAs')} {formatLabel(selected.format)}
                      {t('transparencyIsKeptForPngAndWebpRe')}{' '}
                    </FileDetails>
                  </div>
                )}
              </div>
            </div>
          )}
          <p
            role="status"
            aria-label={t('resizeStatus')}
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
