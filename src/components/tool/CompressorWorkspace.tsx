import { ToolLocaleProvider, type ToolLocaleProps, useToolLocale } from '../../i18n/ToolLocale';
import { useEffect, useRef, useState } from 'react';

import ImagePreview from './ImagePreview';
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
import {
  compressImage,
  defaultCompressSettings,
  targetLimit,
  type CompressSettings,
} from '../../lib/image/compress';
import { RESIZE_QUALITY, formatDecimalBytes } from '../../lib/image/target-size';
import CompressBatch from './CompressBatch';
import CompressResult, { isOnlyRotated, type CompressionResult } from './CompressResult';
import CompressSettingsFields, { useTargetSummary } from './CompressSettingsFields';
import {
  loadOrientedImage,
  originalRotation,
  hasRotation,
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

export default function CompressorWorkspace(props: ToolLocaleProps) {
  return (
    <ToolLocaleProvider {...props}>
      <Workspace />
    </ToolLocaleProvider>
  );
}
function Workspace() {
  const { t, locale, errorText } = useToolLocale();
  const targetSummary = useTargetSummary();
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
  const [batch, setBatch] = useState<{ files: File[]; id: number } | null>(null);
  const [orientation, setOrientation] = useState<Rotation>(originalRotation);
  const [result, setResult] = useState<CompressionResult | null>(null);
  const [settings, setSettings] = useState<CompressSettings>(defaultCompressSettings);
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

  function reset(nextSettings = defaultCompressSettings) {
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
    setSettings(nextSettings);
  }

  async function processImage(
    image: LoadedImage,
    file: File,
    chosen: CompressSettings,
    request: number,
    edited = hasRotation(orientation),
  ) {
    setError('');
    clearResult();
    const limit = targetLimit(chosen);
    const limitText = limit ? formatDecimalBytes(limit, locale) : '';
    // A file already under the limit is offered unchanged instead of losing quality.
    if (limit && file.size <= limit && !edited) {
      setBusy(null);
      setResult({
        edited,
        url: null,
        previewUrl: null,
        size: file.size,
        savedPercent: 0,
        format: image.format,
        target: { limit: limitText, summary: '', lowQuality: false },
      });
      return;
    }
    setBusy('compressing');
    try {
      const output = await compressImage(
        image,
        chosen,
        locale,
        () => request !== operation.current,
      );
      if (!output || request !== operation.current) return;
      const { blob, preview: previewBlob } = output;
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
        format: output.format,
        target: limit
          ? {
              limit: limitText,
              summary: targetSummary(output, image),
              lowQuality: output.quality !== null && output.quality < RESIZE_QUALITY,
            }
          : null,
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

  /** Adds picked images to the current image or batch, keeping the settings chosen so far. */
  function addFiles(added: File[]) {
    const current = batch?.files ?? (selected ? [selected.file] : []);
    void selectFiles([...current, ...added], settings);
  }

  /** A new image starts at the default quality again, but keeps a chosen size limit. */
  async function selectFiles(
    files: File[],
    startSettings = { ...settings, quality: DEFAULT_QUALITY },
  ) {
    if (files.length > MAX_BATCH_FILES) {
      setError(t('batchTooMany', { count: MAX_BATCH_FILES }));
      return;
    }
    if (files.reduce((sum, file) => sum + file.size, 0) > MAX_BATCH_BYTES) {
      setError(t('batchTooLarge', { size: formatBytes(MAX_BATCH_BYTES, locale) }));
      return;
    }
    reset(startSettings);
    if (files.length > 1) {
      setBatch({ files, id: (batch?.id ?? 0) + 1 });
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
      if (startSettings.mode === 'size' && !targetLimit(startSettings)) setBusy(null);
      else await processImage(image, file, startSettings, request, false);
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
      if (settings.mode === 'size' && !targetLimit(settings)) setBusy(null);
      else await processImage(image, selected.file, settings, request, hasRotation(next));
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
          : result?.target
            ? result.url
              ? t('targetReady', {
                  size: formatDecimalBytes(result.size, locale),
                  limit: result.target.limit,
                })
              : t('targetAlreadyUnder', { limit: result.target.limit })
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
  const limit = targetLimit(settings);
  const size = (bytes: number) =>
    settings.mode === 'size' ? formatDecimalBytes(bytes, locale) : formatBytes(bytes, locale);
  const onlyRotated = isOnlyRotated(result);

  return (
    <ImageFileWorkspace
      selected={
        batch
          ? { name: '', details: '' }
          : selected
            ? {
                name: selected.file.name,
                details: `${formatLabel(selected.format)} · ${selected.width.toLocaleString(locale)} × ${selected.height.toLocaleString(locale)} px · ${size(selected.file.size)}`,
              }
            : null
      }
      reading={busy === 'reading'}
      onFiles={(files, append) => (append ? addFiles(files) : void selectFiles(files))}
      onReset={() => reset()}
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
      {(imageActions, imageInfo, pickMore) => (
        <>
          {batch && (
            <CompressBatch
              key={batch.id}
              files={batch.files}
              settings={settings}
              onSettings={setSettings}
              actions={imageActions}
              onAdd={batch.files.length < MAX_BATCH_FILES ? pickMore : undefined}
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
                    resultLabel={onlyRotated ? 'Processed' : 'Compressed'}
                  />
                </div>
                <div className="min-w-0 p-5 sm:p-6">
                  <h3 className="text-sm font-semibold">{t('compressionSettings')}</h3>
                  <CompressSettingsFields
                    settings={settings}
                    disabled={!!busy}
                    hasPng={isPng}
                    hasLossy={!isPng}
                    onChange={(next) => {
                      setSettings(next);
                      clearResult();
                      setError('');
                    }}
                  />
                  {!result && (
                    <button
                      type="button"
                      className={`${primaryButton} mt-6 w-full`}
                      disabled={!!busy || (settings.mode === 'size' && !limit)}
                      onClick={() => {
                        const image = resources.current.image;
                        if (image)
                          void processImage(image, selected.file, settings, ++operation.current);
                      }}
                    >
                      {busy === 'compressing'
                        ? t('compressing')
                        : limit
                          ? t('compressToLimit', { limit: formatDecimalBytes(limit, locale) })
                          : t('compressImage')}
                    </button>
                  )}
                  <dl className="mt-6 grid grid-cols-2 gap-4 border-t border-line pt-5 text-sm">
                    <div>
                      <dt className="text-xs text-muted">{t('original')}</dt>
                      <dd className="mt-1 font-mono text-lg font-medium tabular-nums">
                        {size(selected.file.size)}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-xs text-muted">
                        {onlyRotated ? t('rotated') : result?.url ? t('compressed') : t('output')}
                      </dt>
                      <dd className="mt-1 font-mono text-lg font-medium tabular-nums">
                        {result ? size(result.size) : '—'}
                      </dd>
                    </div>
                  </dl>
                  {result && (
                    <CompressResult
                      result={result}
                      name={selected.file.name}
                      originalUrl={selected.originalUrl}
                      isPng={isPng}
                      downloadLink={downloadLink}
                    />
                  )}
                  <div className="mt-6 border-t border-line pt-5">
                    <button
                      type="button"
                      className={`${secondaryButton} w-full`}
                      disabled={!!busy}
                      onClick={pickMore}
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
      )}
    </ImageFileWorkspace>
  );
}
