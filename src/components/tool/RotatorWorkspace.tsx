import { ToolLocaleProvider, type ToolLocaleProps, useToolLocale } from '../../i18n/ToolLocale';
import { useEffect, useId, useRef, useState } from 'react';
import FileDetails from './FileDetails';
import ImageFileWorkspace, { primaryButton, secondaryButton } from './ImageFileWorkspace';
import {
  ImageProcessingError,
  formatBytes,
  formatLabel,
  loadImage,
  type LoadedImage,
  type ImageFormat,
} from '../../lib/image/image';
import {
  originalRotation,
  turnImage,
  rotationGeometry,
  hasRotation,
  rotateImage,
  rotatedFilename,
  type Rotation,
} from '../../lib/image/rotate';

interface SelectedImage {
  file: File;
  url: string;
  width: number;
  height: number;
  format: ImageFormat;
}
interface RotationResult {
  url: string;
  previewUrl: string;
  size: number;
  width: number;
  height: number;
}

export default function RotatorWorkspace(props: ToolLocaleProps) {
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
    urls: Set<string>;
    resultUrls: Set<string>;
  }>({ image: null, urls: new Set(), resultUrls: new Set() });
  const [selected, setSelected] = useState<SelectedImage | null>(null);
  const [rotation, setRotation] = useState<Rotation>(originalRotation);
  const [quality, setQuality] = useState(90);
  const [result, setResult] = useState<RotationResult | null>(null);
  const [busy, setBusy] = useState<'reading' | 'saving' | null>(null);
  const [error, setError] = useState('');

  useEffect(() => {
    if (result) downloadLink.current?.focus({ preventScroll: true });
  }, [result]);
  useEffect(() => {
    const owned = resources.current;
    return () => {
      operation.current++;
      owned.image?.bitmap.close();
      for (const url of [...owned.urls, ...owned.resultUrls]) URL.revokeObjectURL(url);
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
    setSelected(null);
    setRotation(originalRotation);
    setQuality(90);
    setBusy(null);
  }
  async function selectFiles(files: File[]) {
    if (files.length !== 1) {
      setError(t('chooseOneImageAtATimeBatchRotation'));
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
    } catch (cause) {
      if (request === operation.current)
        setError(
          cause instanceof ImageProcessingError
            ? errorText(cause)
            : t('thisImageCouldNotBeReadTryAnother'),
        );
    } finally {
      if (request === operation.current) setBusy(null);
    }
  }
  function changeRotation(next: Rotation) {
    clearResult();
    setRotation(next);
  }
  const changed = hasRotation(rotation);
  const geometry = selected ? rotationGeometry(selected.width, selected.height, rotation) : null;
  async function apply() {
    const image = resources.current.image;
    if (!image || !selected || busy || !changed || !geometry) return;
    const request = ++operation.current;
    clearResult();
    setBusy('saving');
    try {
      const { blob, preview } = await rotateImage(image, rotation, quality);
      if (request !== operation.current) return;
      const url = URL.createObjectURL(blob),
        previewUrl = preview ? URL.createObjectURL(preview) : url;
      resources.current.resultUrls.add(url);
      resources.current.resultUrls.add(previewUrl);
      setResult({
        url,
        previewUrl,
        size: blob.size,
        width: geometry.width,
        height: geometry.height,
      });
    } catch (cause) {
      if (request === operation.current)
        setError(
          cause instanceof ImageProcessingError
            ? errorText(cause)
            : t('somethingInterruptedSavingTryAgainOrChooseA'),
        );
    } finally {
      if (request === operation.current) setBusy(null);
    }
  }
  const status =
    busy === 'reading'
      ? t('openingYourImage')
      : busy === 'saving'
        ? t('applyingChanges')
        : result
          ? t('rotatedReady', {
              width: result.width.toLocaleString(locale),
              height: result.height.toLocaleString(locale),
            })
          : selected
            ? changed
              ? t('previewUpdatedApplyChangesToPrepareYourDownload')
              : t('rotateOrFlipYourImageToGetStarted')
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
    >
      {(imageActions, imageInfo) => (
        <>
          {selected && geometry && (
            <div className="grid md:grid-cols-[1.2fr_1fr]">
              <div className="min-w-0 border-b border-line p-5 sm:p-6 md:border-r md:border-b-0">
                <figure>
                  <h3 className="mb-4 text-sm font-semibold">
                    {result ? t('savedPreview') : t('imagePreview')}
                  </h3>
                  <div className="relative h-72 overflow-hidden rounded-lg border border-line bg-checker sm:h-96">
                    {imageActions}
                    <button
                      type="button"
                      aria-label={t('resetChanges')}
                      title={t('resetChanges')}
                      disabled={!!busy || !changed}
                      onClick={() => changeRotation(originalRotation)}
                      className="absolute top-2 left-2 z-20 flex size-11 items-center justify-center rounded-lg border border-line bg-surface text-muted hover:text-accent disabled:opacity-40"
                    >
                      <svg
                        aria-hidden="true"
                        className="size-5"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="1.8"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      >
                        <path d="M3 10a9 9 0 1 1 2 8M3 4v6h6" />
                      </svg>
                    </button>
                    <div className="size-full px-3 pt-16 pb-3">
                      {result ? (
                        <img
                          src={result.previewUrl}
                          alt={t('rotatedImagePreview')}
                          width={result.width}
                          height={result.height}
                          className="size-full object-contain"
                        />
                      ) : (
                        <svg
                          role="img"
                          aria-label={t('rotationPreview')}
                          viewBox={`0 0 ${geometry.width} ${geometry.height}`}
                          className="size-full"
                        >
                          <image
                            href={selected.url}
                            width={selected.width}
                            height={selected.height}
                            transform={`matrix(${geometry.matrix.join(' ')})`}
                          />
                        </svg>
                      )}
                    </div>
                  </div>
                  <figcaption className="mt-3">
                    {imageInfo}
                    <p className="mt-1 font-mono text-xs leading-5 text-muted" aria-live="polite">
                      {' '}
                      {t('output2')} {geometry.width.toLocaleString(locale)} ×{' '}
                      {geometry.height.toLocaleString(locale)} px
                    </p>
                  </figcaption>
                </figure>
              </div>
              <div className="min-w-0 p-5 sm:p-6">
                <h3 className="text-sm font-semibold">{t('rotateFlip')}</h3>
                <fieldset disabled={!!busy} className="mt-5">
                  <legend className="sr-only">{t('imageOrientation')}</legend>
                  <p className="mb-2 text-xs font-medium text-muted">{t('rotate')}</p>
                  <div className="grid grid-cols-3 gap-2">
                    {(
                      [
                        {
                          label: t('left90'),
                          accessible: t('rotateLeft90Degrees'),
                          turns: -1,
                          path: 'M3 10a9 9 0 1 1 2 8M3 4v6h6',
                        },
                        {
                          label: '180°',
                          accessible: t('rotate180Degrees'),
                          turns: 2,
                          path: 'M3 10a9 9 0 0 1 16-5m2 9A9 9 0 0 1 5 19M3 4v6h6m12 10v-6h-6',
                        },
                        {
                          label: t('right90'),
                          accessible: t('rotateRight90Degrees'),
                          turns: 1,
                          path: 'M21 10a9 9 0 1 0-2 8m2-14v6h-6',
                        },
                      ] as const
                    ).map((action) => (
                      <button
                        key={action.turns}
                        type="button"
                        aria-label={action.accessible}
                        className={`${secondaryButton} flex-col gap-2 px-2 py-3`}
                        onClick={() => changeRotation(turnImage(rotation, action.turns))}
                      >
                        <svg
                          aria-hidden="true"
                          className="size-5"
                          viewBox="0 0 24 24"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth="1.7"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                        >
                          <path d={action.path} />
                        </svg>
                        <span className="text-xs">{action.label}</span>
                      </button>
                    ))}
                  </div>
                  <p className="mt-5 mb-2 text-xs font-medium text-muted">{t('flip')}</p>
                  <div className="grid grid-cols-2 gap-2">
                    {(['horizontal', 'vertical'] as const).map((axis) => (
                      <button
                        key={axis}
                        type="button"
                        aria-label={
                          axis === 'horizontal' ? t('flipHorizontally') : t('flipVertically')
                        }
                        aria-pressed={rotation[axis]}
                        className={`${secondaryButton} gap-2 px-2 aria-pressed:border-accent aria-pressed:bg-accent-soft aria-pressed:text-accent`}
                        onClick={() => changeRotation({ ...rotation, [axis]: !rotation[axis] })}
                      >
                        <svg
                          aria-hidden="true"
                          className="size-5"
                          viewBox="0 0 24 24"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth="1.7"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          style={{ transform: axis === 'vertical' ? 'rotate(90deg)' : undefined }}
                        >
                          <path d="M12 3v18M3 7l5 5-5 5V7Zm18 0-5 5 5 5V7Z" />
                        </svg>
                        <span className="text-xs">
                          {axis === 'horizontal' ? t('horizontal') : t('vertical')}
                        </span>
                      </button>
                    ))}
                  </div>
                  {selected.format !== 'image/png' && (
                    <div className="mt-5">
                      <div className="flex justify-between text-sm">
                        <label htmlFor={qualityId}>{t('quality')}</label>
                        <output htmlFor={qualityId} className="font-mono">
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
                        value={quality}
                        className="mt-1 block min-h-11 w-full accent-accent"
                        onChange={(event) => {
                          setQuality(Number(event.target.value));
                          clearResult();
                        }}
                      />
                    </div>
                  )}
                </fieldset>
                {!result && (
                  <>
                    <button
                      type="button"
                      disabled={!!busy || !changed}
                      className={`${primaryButton} mt-6 w-full`}
                      onClick={() => void apply()}
                    >
                      {busy === 'saving' ? t('applying') : t('applyChanges')}
                    </button>
                    <p className="mt-3 text-xs leading-6 text-muted">
                      {changed
                        ? t('sameFormatFullResolutionFileSizeMayChange')
                        : t('rotateOrFlipToPrepareYourDownload')}
                    </p>
                  </>
                )}
                {result && (
                  <div className="mt-6 border-t border-line pt-5">
                    <p className="text-sm font-medium">
                      {formatLabel(selected.format)} · {formatBytes(result.size, locale)}
                    </p>
                    {result.size > selected.file.size && (
                      <p className="mt-2 text-xs text-muted">
                        {' '}
                        {t('theSavedFileIsLargerThanYourOriginal')}{' '}
                      </p>
                    )}
                    <a
                      ref={downloadLink}
                      className={`${primaryButton} mt-4 w-full`}
                      href={result.url}
                      download={rotatedFilename(
                        selected.file.name,
                        selected.format,
                        locale === 'fr' ? 'pivotee' : 'rotated',
                      )}
                    >
                      {' '}
                      {t('downloadRotatedImage')}{' '}
                    </a>
                    <FileDetails>
                      {' '}
                      {t('savedAs')} {formatLabel(selected.format)}
                      {t('pngAndWebpKeepTransparencyReEncodingCan')}{' '}
                    </FileDetails>
                  </div>
                )}
              </div>
            </div>
          )}
          <p
            role="status"
            aria-label={t('rotationStatus')}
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
              <strong>{t('couldnTFinish')}</strong> {error}
            </div>
          )}
        </>
      )}
    </ImageFileWorkspace>
  );
}
