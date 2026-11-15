import { ToolLocaleProvider, type ToolLocaleProps, useToolLocale } from '../../i18n/ToolLocale';
import { loadOrientedImage, originalRotation, type Rotation } from '../../lib/image/rotate';
import { useEffect, useId, useRef, useState } from 'react';
import ImageFileWorkspace, { primaryButton } from './ImageFileWorkspace';
import CropSelection from './CropSelection';
import FileDetails from './FileDetails';
import {
  centeredCrop,
  cropDraft,
  cropImage,
  croppedFilename,
  readCrop,
  ratioValue,
  type CropDraft,
  type CropRatio,
  type CropRect,
} from '../../lib/image/crop';
import {
  ImageProcessingError,
  formatBytes,
  formatLabel,
  loadImage,
  type ImageFormat,
  type LoadedImage,
} from '../../lib/image/image';

interface SelectedImage {
  file: File;
  url: string;
  width: number;
  height: number;
  format: ImageFormat;
}
interface CropResult {
  url: string;
  previewUrl: string;
  size: number;
  rect: CropRect;
}
const ratios: CropRatio[] = ['free', '1:1', '4:3', '16:9'];
const emptyRect: CropRect = { x: 0, y: 0, width: 1, height: 1 };

export default function CropperWorkspace(props: ToolLocaleProps) {
  return (
    <ToolLocaleProvider {...props}>
      <Workspace />
    </ToolLocaleProvider>
  );
}
function Workspace() {
  const { t, locale, errorText } = useToolLocale();
  const id = useId();
  const operation = useRef(0),
    downloadLink = useRef<HTMLAnchorElement>(null),
    editor = useRef<HTMLDivElement>(null);
  const resources = useRef<{
    image: LoadedImage | null;
    urls: Set<string>;
    resultUrls: Set<string>;
  }>({ image: null, urls: new Set(), resultUrls: new Set() });
  const [orientation, setOrientation] = useState<Rotation>(originalRotation);
  const [selected, setSelected] = useState<SelectedImage | null>(null);
  const [rect, setRect] = useState<CropRect>(emptyRect);
  const [draft, setDraft] = useState<CropDraft>(cropDraft(emptyRect));
  const [ratio, setRatio] = useState<CropRatio>('free');
  const [quality, setQuality] = useState(90);
  const [result, setResult] = useState<CropResult | null>(null);
  const [busy, setBusy] = useState<'reading' | 'cropping' | null>(null);
  const [error, setError] = useState('');
  const [validation, setValidation] = useState('');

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
    setRect(emptyRect);
    setDraft(cropDraft(emptyRect));
    setRatio('free');
    setQuality(90);
    setBusy(null);
    setValidation('');
  }
  function updateRect(next: CropRect) {
    clearResult();
    setRect(next);
    setDraft(cropDraft(next));
    setValidation('');
  }
  async function selectFiles(files: File[]) {
    if (files.length !== 1) {
      setError(t('chooseOneImageAtATimeBatchCropping'));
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
      updateRect(centeredCrop(image, 'free'));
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
  function changeRatio(next: CropRatio) {
    if (!selected) return;
    setRatio(next);
    updateRect(centeredCrop(selected, next));
  }
  function changeField(field: keyof CropRect, value: string) {
    if (!selected) return;
    clearResult();
    const next = { ...draft, [field]: value };
    const r = ratioValue(ratio);
    if (
      r &&
      /^\d+$/.test(value.trim()) &&
      Number.isSafeInteger(Number(value)) &&
      Number(value) > 0
    ) {
      if (field === 'width') next.height = String(Math.max(1, Math.round(Number(value) / r)));
      if (field === 'height') next.width = String(Math.max(1, Math.round(Number(value) * r)));
    }
    setDraft(next);
    try {
      setRect(readCrop(next, selected));
      setValidation('');
    } catch (cause) {
      setValidation(
        cause instanceof ImageProcessingError ? errorText(cause) : t('checkTheCropDimensions'),
      );
    }
  }
  function editCrop() {
    clearResult();
    requestAnimationFrame(() =>
      editor.current
        ?.querySelector<HTMLButtonElement>('[data-crop-move]')
        ?.focus({ preventScroll: true }),
    );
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
      resources.current.image?.bitmap.close();
      for (const oldUrl of resources.current.urls) URL.revokeObjectURL(oldUrl);
      resources.current.urls.clear();
      resources.current.urls.add(url);
      resources.current.image = image;
      setSelected({ ...selected, url, width: image.width, height: image.height });
      setOrientation(next);
      updateRect(centeredCrop(image, ratio));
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
  async function applyCrop() {
    const image = resources.current.image;
    if (!image || !selected || busy || validation) return;
    const request = ++operation.current;
    clearResult();
    setBusy('cropping');
    try {
      const current = readCrop(draft, image);
      const { blob, preview } = await cropImage(image, current, quality);
      if (request !== operation.current) return;
      const url = URL.createObjectURL(blob),
        previewUrl = preview ? URL.createObjectURL(preview) : url;
      resources.current.resultUrls.add(url);
      resources.current.resultUrls.add(previewUrl);
      setResult({ url, previewUrl, size: blob.size, rect: current });
    } catch (cause) {
      if (request === operation.current)
        setError(
          cause instanceof ImageProcessingError
            ? errorText(cause)
            : t('croppingWasInterruptedTryAgainOrChooseA'),
        );
    } finally {
      if (request === operation.current) setBusy(null);
    }
  }
  const status =
    busy === 'reading'
      ? t('readingYourImage')
      : busy === 'cropping'
        ? t('croppingOnYourDevice')
        : result
          ? t('croppedReady', {
              width: result.rect.width.toLocaleString(locale),
              height: result.rect.height.toLocaleString(locale),
            })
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
        notice: t('orientationAdjustedCropReset'),
      }}
    >
      {(imageActions, imageInfo) => (
        <>
          {selected && (
            <div className="grid md:grid-cols-[1.2fr_1fr]">
              <div
                ref={editor}
                className="min-w-0 border-b border-line p-5 sm:p-6 md:border-r md:border-b-0"
              >
                {result ? (
                  <figure>
                    <div className="mb-4 flex items-center justify-between gap-3">
                      <h3 className="text-sm font-semibold">{t('croppedPreview')}</h3>
                      <button
                        type="button"
                        onClick={editCrop}
                        className="min-h-11 px-2 text-sm font-medium text-accent hover:underline"
                      >
                        {' '}
                        {t('editCrop')}{' '}
                      </button>
                    </div>
                    <div className="relative h-72 overflow-hidden rounded-lg border border-line bg-checker sm:h-96">
                      {imageActions}
                      <img
                        src={result.previewUrl}
                        alt={t('croppedImagePreview')}
                        width={result.rect.width}
                        height={result.rect.height}
                        className="size-full object-contain p-3"
                      />
                    </div>
                    <figcaption className="mt-3">
                      {imageInfo}
                      <p className="mt-1 text-xs leading-5 text-muted">
                        {' '}
                        {t('crop')} {result.rect.width.toLocaleString(locale)} ×{' '}
                        {result.rect.height.toLocaleString(locale)} px
                      </p>
                    </figcaption>
                  </figure>
                ) : (
                  <CropSelection
                    actions={imageActions}
                    info={imageInfo}
                    url={selected.url}
                    width={selected.width}
                    height={selected.height}
                    crop={rect}
                    ratio={ratio}
                    disabled={!!busy}
                    onChange={updateRect}
                  />
                )}
              </div>
              <div className="min-w-0 p-5 sm:p-6">
                <h3 className="text-sm font-semibold">{t('cropSettings')}</h3>
                <form
                  className="mt-5"
                  noValidate
                  onSubmit={(event) => {
                    event.preventDefault();
                    void applyCrop();
                  }}
                >
                  <fieldset disabled={!!busy}>
                    <legend className="sr-only">{t('cropDimensions')}</legend>
                    <fieldset>
                      <legend className="text-sm font-medium">{t('aspectRatio')}</legend>
                      <div className="mt-3 grid grid-cols-4 gap-2">
                        {ratios.map((value) => (
                          <label
                            key={value}
                            className={`relative flex min-h-11 cursor-pointer items-center justify-center rounded-lg border text-sm font-medium ${ratio === value ? 'border-ink bg-ink text-surface' : 'border-line hover:border-ink'}`}
                          >
                            <input
                              type="radio"
                              name={`${id}-ratio`}
                              value={value}
                              checked={ratio === value}
                              className="peer absolute inset-0 size-full cursor-pointer opacity-0"
                              onChange={() => changeRatio(value)}
                              aria-label={value === 'free' ? t('free') : value}
                            />
                            <span
                              className="pointer-events-none absolute inset-0 rounded-lg peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-accent"
                              aria-hidden="true"
                            />
                            <span className="pointer-events-none">
                              {value === 'free' ? t('free') : value}
                            </span>
                          </label>
                        ))}
                      </div>
                    </fieldset>
                    <div className="mt-5 grid grid-cols-2 gap-3">
                      {(['x', 'y', 'width', 'height'] as const).map((field) => (
                        <div key={field} className="min-w-0">
                          <label htmlFor={`${id}-${field}`} className="text-sm font-medium">
                            {field === 'x'
                              ? 'X'
                              : field === 'y'
                                ? 'Y'
                                : field === 'width'
                                  ? t('width')
                                  : t('height')}
                          </label>
                          <div className="relative mt-2">
                            <input
                              id={`${id}-${field}`}
                              name={field}
                              type="text"
                              inputMode="numeric"
                              autoComplete="off"
                              pattern="[0-9]*"
                              value={draft[field]}
                              aria-invalid={!!validation}
                              aria-describedby={`${id}-validation`}
                              className="min-h-11 w-full min-w-0 rounded-lg border border-line bg-surface pr-8 pl-3 font-mono text-base tabular-nums"
                              onChange={(event) => changeField(field, event.target.value)}
                            />
                            <span className="pointer-events-none absolute inset-y-0 right-3 flex items-center text-xs text-muted">
                              px
                            </span>
                          </div>
                        </div>
                      ))}
                    </div>
                    <p
                      id={`${id}-validation`}
                      aria-live="polite"
                      className={validation ? 'mt-3 text-sm leading-6' : 'sr-only'}
                    >
                      {validation || t('coordinatesUsePixelsFromTheOrientedOriginalImage')}
                    </p>
                    <button
                      type="button"
                      className="mt-2 min-h-11 text-xs font-medium text-muted hover:text-accent"
                      onClick={() => updateRect(centeredCrop(selected, ratio))}
                    >
                      {' '}
                      {t('resetCrop')}{' '}
                    </button>
                    {selected.format !== 'image/png' && (
                      <div className="mt-3">
                        <div className="flex justify-between gap-3">
                          <label htmlFor={`${id}-quality`} className="text-sm font-medium">
                            {' '}
                            {t('quality')}{' '}
                          </label>
                          <output
                            htmlFor={`${id}-quality`}
                            className="font-mono text-sm font-medium text-ink tabular-nums"
                          >
                            {new Intl.NumberFormat(locale, { style: 'percent' }).format(
                              quality / 100,
                            )}
                          </output>
                        </div>
                        <input
                          id={`${id}-quality`}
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
                      </div>
                    )}
                  </fieldset>
                  {!result && (
                    <button
                      type="submit"
                      className={`${primaryButton} mt-4 w-full`}
                      disabled={!!busy || !!validation}
                    >
                      {busy === 'cropping' ? t('cropping') : t('cropImage')}
                    </button>
                  )}
                </form>
                {result && (
                  <div className="mt-5 border-t border-line pt-5">
                    <dl className="grid grid-cols-2 gap-3 text-sm">
                      <div>
                        <dt className="text-xs text-muted">{t('original')}</dt>
                        <dd className="mt-1 font-mono font-medium tabular-nums">
                          {formatBytes(selected.file.size, locale)}
                        </dd>
                      </div>
                      <div>
                        <dt className="text-xs text-muted">
                          {' '}
                          {t('cropped')} {result.rect.width.toLocaleString(locale)} ×{' '}
                          {result.rect.height.toLocaleString(locale)}
                        </dt>
                        <dd className="mt-1 font-mono font-medium tabular-nums">
                          {formatBytes(result.size, locale)}
                        </dd>
                      </div>
                    </dl>
                    {result.size > selected.file.size && (
                      <p className="mt-3 text-xs leading-6 text-muted">
                        {' '}
                        {t('theCroppedFileIsLargerThanYourOriginal')}{' '}
                      </p>
                    )}
                    <a
                      ref={downloadLink}
                      href={result.url}
                      download={croppedFilename(
                        selected.file.name,
                        selected.format,
                        locale === 'fr' ? 'recadree' : 'cropped',
                      )}
                      className={`${primaryButton} mt-4 w-full`}
                    >
                      {' '}
                      {t('downloadCroppedImage')}{' '}
                    </a>
                    <FileDetails>
                      {' '}
                      {t('savedAs')} {formatLabel(selected.format)}{' '}
                      {t('atOriginalPixelResolutionPngWebpKeepTransparency')}{' '}
                    </FileDetails>
                  </div>
                )}
              </div>
            </div>
          )}
          <p
            role="status"
            aria-label={t('cropStatus')}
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
