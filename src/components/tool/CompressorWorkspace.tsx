import { ToolLocaleProvider, type ToolLocaleProps, useToolLocale } from '../../i18n/ToolLocale';
import { useEffect, useId, useRef, useState } from 'react';

import ImagePreview from './ImagePreview';
import FileDetails from './FileDetails';
import ImageFileWorkspace, { primaryButton, secondaryButton } from './ImageFileWorkspace';

import {
  DEFAULT_QUALITY,
  ImageProcessingError,
  MAX_BATCH_BYTES,
  MAX_BATCH_FILES,
  formatBytes,
  formatLabel,
  loadImage,
  type ImageFormat,
  type LoadedImage,
} from '../../lib/image/image';
import { compressImage, compressedFilename } from '../../lib/image/compress';
import CompressBatch from './CompressBatch';
import {
  loadOrientedImage,
  originalRotation,
  hasRotation,
  rotatedFilename,
  type Rotation,
} from '../../lib/image/rotate';

interface SelectedImage {
  file: File;
  url: string;
  originalUrl: string;
  width: number;
  height: number;
  format: ImageFormat;
}

interface CompressionResult {
  edited: boolean;
  url: string | null;
  previewUrl: string | null;
  size: number;
  savedPercent: number;
}

export default function CompressorWorkspace(props: ToolLocaleProps) {
  return (
    <ToolLocaleProvider {...props}>
      <Workspace />
    </ToolLocaleProvider>
  );
}
function Workspace() {
  const { t, locale, errorText } = useToolLocale();
  const qualityId = useId();
  const operation = useRef(0);
  const downloadLink = useRef<HTMLAnchorElement>(null);
  const resources = useRef<{
    image: LoadedImage | null;
    originalUrl: string | null;
    originalPreviewUrl: string | null;
    resultUrl: string | null;
    resultPreviewUrl: string | null;
  }>({
    image: null,
    originalUrl: null,
    originalPreviewUrl: null,
    resultUrl: null,
    resultPreviewUrl: null,
  });
  const [selected, setSelected] = useState<SelectedImage | null>(null);
  // Several files switch the workspace to the batch list; `id` remounts it for a new set.
  const [batch, setBatch] = useState<{ files: File[]; id: number; quality: number } | null>(null);
  const addQuality = useRef(DEFAULT_QUALITY);
  const [orientation, setOrientation] = useState<Rotation>(originalRotation);
  const [result, setResult] = useState<CompressionResult | null>(null);
  const [quality, setQuality] = useState(DEFAULT_QUALITY);
  const [busy, setBusy] = useState<'reading' | 'compressing' | null>(null);
  const [error, setError] = useState('');

  useEffect(() => {
    if (result) downloadLink.current?.focus({ preventScroll: true });
  }, [result]);

  useEffect(() => {
    const ownedResources = resources.current;
    return () => {
      operation.current++;
      ownedResources.image?.bitmap.close();
      if (ownedResources.originalUrl) URL.revokeObjectURL(ownedResources.originalUrl);
      if (ownedResources.resultUrl) URL.revokeObjectURL(ownedResources.resultUrl);
      if (ownedResources.originalPreviewUrl) URL.revokeObjectURL(ownedResources.originalPreviewUrl);
      if (ownedResources.resultPreviewUrl) URL.revokeObjectURL(ownedResources.resultPreviewUrl);
    };
  }, []);

  function clearResult() {
    if (resources.current.resultUrl) URL.revokeObjectURL(resources.current.resultUrl);
    if (resources.current.resultPreviewUrl) URL.revokeObjectURL(resources.current.resultPreviewUrl);
    resources.current.resultUrl = null;
    resources.current.resultPreviewUrl = null;
    setResult(null);
  }

  function reset() {
    operation.current++;
    resources.current.image?.bitmap.close();
    if (resources.current.originalUrl) URL.revokeObjectURL(resources.current.originalUrl);
    if (resources.current.originalPreviewUrl)
      URL.revokeObjectURL(resources.current.originalPreviewUrl);
    resources.current.image = null;
    resources.current.originalUrl = null;
    resources.current.originalPreviewUrl = null;
    clearResult();
    setSelected(null);
    setBatch(null);
    setOrientation(originalRotation);
    setBusy(null);
    setError('');
    setQuality(DEFAULT_QUALITY);
  }

  async function processImage(
    image: LoadedImage,
    file: File,
    chosenQuality: number,
    request: number,
    edited = hasRotation(orientation),
  ) {
    setBusy('compressing');
    setError('');
    clearResult();
    try {
      const { blob, preview: previewBlob } = await compressImage(image, chosenQuality);
      if (request !== operation.current) return;
      const isSmaller = blob.size < file.size;
      const url = isSmaller || edited ? URL.createObjectURL(blob) : null;
      resources.current.resultUrl = url;
      const previewUrl =
        (isSmaller || edited) && previewBlob ? URL.createObjectURL(previewBlob) : null;
      resources.current.resultPreviewUrl = previewUrl;
      setResult({
        edited,
        url,
        previewUrl: previewUrl ?? url,
        size: isSmaller || edited ? blob.size : file.size,
        savedPercent: isSmaller ? (1 - blob.size / file.size) * 100 : 0,
      });
    } catch (cause) {
      if (request !== operation.current) return;
      setError(
        cause instanceof ImageProcessingError
          ? errorText(cause)
          : t('somethingInterruptedCompressionTryAgainOrChooseA'),
      );
    } finally {
      if (request === operation.current) setBusy(null);
    }
  }

  /** Adds picked images to the current image or batch, keeping the quality chosen so far. */
  function addFiles(added: File[]) {
    const current = batch?.files ?? (selected ? [selected.file] : []);
    void selectFiles([...current, ...added], addQuality.current);
  }

  async function selectFiles(files: File[], startQuality = DEFAULT_QUALITY) {
    if (files.length > MAX_BATCH_FILES) {
      setError(t('batchTooMany', { count: MAX_BATCH_FILES }));
      return;
    }
    if (files.reduce((sum, file) => sum + file.size, 0) > MAX_BATCH_BYTES) {
      setError(t('batchTooLarge', { size: formatBytes(MAX_BATCH_BYTES, locale) }));
      return;
    }
    reset();
    if (files.length > 1) {
      setBatch({ files, id: (batch?.id ?? 0) + 1, quality: startQuality });
      return;
    }
    const file = files[0]!;
    const request = operation.current;
    setBusy('reading');
    try {
      const image = await loadImage(file);
      if (request !== operation.current) {
        image.bitmap.close();
        return;
      }
      const url = URL.createObjectURL(file);
      resources.current.image = image;
      resources.current.originalUrl = url;
      const previewUrl = image.preview ? URL.createObjectURL(image.preview) : null;
      resources.current.originalPreviewUrl = previewUrl;
      setSelected({
        file,
        url: previewUrl ?? url,
        originalUrl: url,
        width: image.width,
        height: image.height,
        format: image.format,
      });
      await processImage(image, file, DEFAULT_QUALITY, request, false);
    } catch (cause) {
      if (request !== operation.current) return;
      setBusy(null);
      setError(
        cause instanceof ImageProcessingError
          ? errorText(cause)
          : t('thisImageCouldNotBeReadTryChoosing'),
      );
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
      const previewUrl = image.preview ? URL.createObjectURL(image.preview) : null;
      resources.current.image?.bitmap.close();
      if (resources.current.originalPreviewUrl)
        URL.revokeObjectURL(resources.current.originalPreviewUrl);
      resources.current.image = image;
      resources.current.originalPreviewUrl = previewUrl;
      setSelected({
        ...selected,
        url: previewUrl ?? selected.originalUrl,
        width: image.width,
        height: image.height,
      });
      setOrientation(next);
      await processImage(image, selected.file, quality, request, hasRotation(next));
    } catch (cause) {
      if (request === operation.current) {
        setBusy(null);
        setError(
          cause instanceof ImageProcessingError
            ? errorText(cause)
            : t('theImageCouldNotBeRotatedTryAnother'),
        );
      }
    }
  }

  const status =
    error && !busy
      ? ''
      : busy === 'reading'
        ? t('readingYourImage')
        : busy === 'compressing'
          ? t('compressingOnYourDevice')
          : result?.edited && result.savedPercent === 0
            ? t('rotatedImageReadyTheFileDidNotGet')
            : result?.url
              ? t('compressedReady', {
                  percent:
                    result.savedPercent < 1
                      ? t('lessThan1')
                      : Math.floor(result.savedPercent).toLocaleString(locale),
                })
              : result
                ? t('noSmallerFileAtThisSettingYourOriginal')
                : selected
                  ? t('settingsChangedCompressTheImageToSeeA')
                  : '';
  const isPng = selected?.format === 'image/png';

  return (
    <ImageFileWorkspace
      selected={
        batch
          ? { name: '', details: '' }
          : selected
            ? {
                name: selected.file.name,
                details: `${formatLabel(selected.format)} · ${selected.width.toLocaleString(locale)} × ${selected.height.toLocaleString(locale)} px · ${formatBytes(selected.file.size, locale)}`,
              }
            : null
      }
      reading={busy === 'reading'}
      onFiles={(files, append) => (append ? addFiles(files) : void selectFiles(files))}
      onReset={reset}
      multiple={{
        hint: t('batchLimitHint', {
          count: MAX_BATCH_FILES,
          size: formatBytes(MAX_BATCH_BYTES, locale),
        }),
      }}
      formatsHint={t('compressFormatsHint')}
      orientation={
        batch
          ? undefined
          : {
              value: orientation,
              onChange: (next) => void rotateInput(next),
              disabled: !!busy,
            }
      }
    >
      {(imageActions, imageInfo, pickMore) => {
        const openAddPicker = (currentQuality: number) => {
          addQuality.current = currentQuality;
          pickMore();
        };
        return (
          <>
            {batch && (
              <CompressBatch
                key={batch.id}
                files={batch.files}
                quality={batch.quality}
                actions={imageActions}
                onAdd={batch.files.length < MAX_BATCH_FILES ? openAddPicker : undefined}
              />
            )}
            {selected && (
              <>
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
                      resultLabel={
                        result?.edited && result.savedPercent === 0 ? 'Processed' : 'Compressed'
                      }
                    />
                  </div>
                  <div className="min-w-0 p-5 sm:p-6">
                    <h3 className="text-sm font-semibold">{t('compressionSettings')}</h3>
                    {isPng ? (
                      <div className="mt-5 rounded-xl bg-canvas p-4 text-sm leading-6">
                        <p className="font-medium">{t('pngKeepsItsOriginalQuality')}</p>
                        <p className="mt-1 text-muted">
                          {' '}
                          {t('transparencyStaysIntactAlreadyOptimizedPngsMayNot')}{' '}
                        </p>
                      </div>
                    ) : (
                      <div className="mt-6">
                        <div className="flex items-center justify-between gap-3">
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
                          type="range"
                          min="10"
                          max="100"
                          step="1"
                          value={quality}
                          disabled={!!busy}
                          aria-describedby={`${qualityId}-help`}
                          className="my-3 block min-h-11 w-full cursor-pointer accent-accent disabled:cursor-wait"
                          onChange={(event) => {
                            setQuality(Number(event.target.value));
                            clearResult();
                            setError('');
                          }}
                        />
                        <div className="flex justify-between text-xs text-muted">
                          <span>{t('smallerFile')}</span>
                          <span>{t('moreDetail')}</span>
                        </div>
                        <p id={`${qualityId}-help`} className="sr-only">
                          {' '}
                          {t('lowerQualityCanReduceSizeAndDetail')}{' '}
                        </p>
                      </div>
                    )}
                    {!result && (
                      <button
                        type="button"
                        className={`${primaryButton} mt-6 w-full`}
                        disabled={!!busy}
                        onClick={() => {
                          const image = resources.current.image;
                          if (image)
                            void processImage(image, selected.file, quality, ++operation.current);
                        }}
                      >
                        {busy === 'compressing' ? t('compressing') : t('compressImage')}
                      </button>
                    )}
                    <dl className="mt-6 grid grid-cols-2 gap-4 border-t border-line pt-5 text-sm">
                      <div>
                        <dt className="text-xs text-muted">{t('original')}</dt>
                        <dd className="mt-1 font-mono text-lg font-medium tabular-nums">
                          {formatBytes(selected.file.size, locale)}
                        </dd>
                      </div>
                      <div>
                        <dt className="text-xs text-muted">
                          {result?.edited && result.savedPercent === 0
                            ? t('rotated')
                            : result?.url
                              ? t('compressed')
                              : t('output')}
                        </dt>
                        <dd className="mt-1 font-mono text-lg font-medium tabular-nums">
                          {result ? formatBytes(result.size, locale) : '—'}
                        </dd>
                      </div>
                    </dl>
                    {result && (
                      <div className="mt-5">
                        <p className="rounded-lg bg-accent-soft px-3 py-3 text-sm leading-6">
                          {result.edited && result.savedPercent === 0 ? (
                            <> {t('rotationAppliedTheFileDidNotGetSmaller')} </>
                          ) : result.url ? (
                            <>
                              <strong className="font-semibold text-accent">
                                {result.savedPercent < 1
                                  ? t('lessThan1')
                                  : Math.floor(result.savedPercent)}{' '}
                                {t('smaller')}{' '}
                              </strong>{' '}
                              {result.edited ? t('fullResolutionKept') : t('dimensionsUnchanged')}
                            </>
                          ) : (
                            <>
                              <strong className="font-medium">
                                {' '}
                                {t('noSmallerFileAtThisSetting')}{' '}
                              </strong>{' '}
                              {t('yourOriginalHasBeenKept')}{' '}
                              {isPng
                                ? t('thisPngMayNeedADifferentFormatTo')
                                : t('tryLoweringTheQuality')}
                            </>
                          )}
                        </p>
                        <a
                          ref={downloadLink}
                          className={`${result.url ? primaryButton : secondaryButton} mt-4 w-full`}
                          href={result.url ?? selected.originalUrl}
                          download={
                            result.edited && result.savedPercent === 0
                              ? rotatedFilename(
                                  selected.file.name,
                                  selected.format,
                                  locale === 'fr' ? 'pivotee' : 'rotated',
                                )
                              : result.url
                                ? compressedFilename(
                                    selected.file.name,
                                    selected.format,
                                    locale === 'fr' ? 'compressee' : 'compressed',
                                  )
                                : selected.file.name
                          }
                        >
                          {result.edited && result.savedPercent === 0
                            ? t('downloadRotatedImage')
                            : result.url
                              ? t('downloadCompressedImage')
                              : t('downloadOriginal')}
                        </a>
                        <FileDetails>
                          {result.url
                            ? t('reEncodingRemovesExifMetadataIncludingGpsColor')
                            : t('theOriginalDownloadIsUnchangedIncludingAnyMetadata')}
                        </FileDetails>
                      </div>
                    )}
                    <div className="mt-6 border-t border-line pt-5">
                      <button
                        type="button"
                        className={`${secondaryButton} w-full`}
                        disabled={!!busy}
                        onClick={() => openAddPicker(quality)}
                      >
                        {t('batchAddMore')}
                      </button>
                      <p className="mt-2 text-xs leading-5 text-muted">
                        {t('compressAddMoreHelp', { count: MAX_BATCH_FILES })}
                      </p>
                    </div>
                  </div>
                </div>
              </>
            )}
            {!batch && (
              <p
                role="status"
                aria-label={t('compressionStatus')}
                aria-live="polite"
                aria-atomic="true"
                className={
                  busy
                    ? 'border-t border-line px-5 py-3 text-sm leading-6 text-muted sm:px-6'
                    : 'sr-only'
                }
              >
                {status}
              </p>
            )}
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
        );
      }}
    </ImageFileWorkspace>
  );
}
