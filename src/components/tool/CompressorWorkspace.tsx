import { useEffect, useId, useRef, useState } from 'react';

import ImagePreview from './ImagePreview';
import FileDetails from './FileDetails';
import ImageFileWorkspace, { primaryButton, secondaryButton } from './ImageFileWorkspace';

import {
  DEFAULT_QUALITY,
  ImageProcessingError,
  formatBytes,
  formatLabel,
  loadImage,
  type ImageFormat,
  type LoadedImage,
} from '../../lib/image/image';
import { compressImage, compressedFilename } from '../../lib/image/compress';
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

export default function CompressorWorkspace() {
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
          ? cause.message
          : 'Something interrupted compression. Try again or choose a smaller image.',
      );
    } finally {
      if (request === operation.current) setBusy(null);
    }
  }

  async function selectFiles(files: File[]) {
    if (files.length !== 1) {
      setError('Choose one image at a time. Batch compression is not available.');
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
          ? cause.message
          : 'This image could not be read. Try choosing it again.',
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
            ? cause.message
            : 'The image could not be rotated. Try another image.',
        );
      }
    }
  }

  const status =
    error && !busy
      ? ''
      : busy === 'reading'
        ? 'Reading your image…'
        : busy === 'compressing'
          ? 'Compressing on your device…'
          : result?.edited && result.savedPercent === 0
            ? 'Rotated image ready. The file did not get smaller.'
            : result?.url
              ? `Compressed image ready. ${result.savedPercent < 1 ? 'Less than 1' : Math.floor(result.savedPercent)}% smaller.`
              : result
                ? 'No smaller file at this setting. Your original has been kept.'
                : selected
                  ? 'Settings changed. Compress the image to see a new result.'
                  : '';
  const isPng = selected?.format === 'image/png';

  return (
    <ImageFileWorkspace
      selected={
        selected
          ? {
              name: selected.file.name,
              details: `${formatLabel(selected.format)} · ${selected.width.toLocaleString('en')} × ${selected.height.toLocaleString('en')} px · ${formatBytes(selected.file.size)}`,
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
                  <h3 className="text-sm font-semibold">Compression settings</h3>
                  {isPng ? (
                    <div className="mt-5 rounded-xl bg-canvas p-4 text-sm leading-6">
                      <p className="font-medium">PNG keeps its original quality.</p>
                      <p className="mt-1 text-muted">
                        Transparency stays intact. Already optimized PNGs may not get smaller.
                      </p>
                    </div>
                  ) : (
                    <div className="mt-6">
                      <div className="flex items-center justify-between gap-3">
                        <label htmlFor={qualityId} className="text-sm font-medium">
                          Quality
                        </label>
                        <output
                          htmlFor={qualityId}
                          className="font-mono text-sm font-medium text-ink tabular-nums"
                        >
                          {quality}%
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
                        <span>Smaller file</span>
                        <span>More detail</span>
                      </div>
                      <p id={`${qualityId}-help`} className="sr-only">
                        Lower quality can reduce size and detail.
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
                      {busy === 'compressing' ? 'Compressing…' : 'Compress image'}
                    </button>
                  )}
                  <dl className="mt-6 grid grid-cols-2 gap-4 border-t border-line pt-5 text-sm">
                    <div>
                      <dt className="text-xs text-muted">Original</dt>
                      <dd className="mt-1 font-mono text-lg font-medium tabular-nums">
                        {formatBytes(selected.file.size)}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-xs text-muted">
                        {result?.edited && result.savedPercent === 0
                          ? 'Rotated'
                          : result?.url
                            ? 'Compressed'
                            : 'Output'}
                      </dt>
                      <dd className="mt-1 font-mono text-lg font-medium tabular-nums">
                        {result ? formatBytes(result.size) : '—'}
                      </dd>
                    </div>
                  </dl>
                  {result && (
                    <div className="mt-5">
                      <p className="rounded-lg bg-accent-soft px-3 py-3 text-sm leading-6">
                        {result.edited && result.savedPercent === 0 ? (
                          <>
                            Rotation applied. The file did not get smaller. Download keeps your new
                            orientation.
                          </>
                        ) : result.url ? (
                          <>
                            <strong className="font-semibold text-accent">
                              {result.savedPercent < 1
                                ? 'Less than 1'
                                : Math.floor(result.savedPercent)}
                              % smaller.
                            </strong>{' '}
                            {result.edited ? 'Full resolution kept.' : 'Dimensions unchanged.'}
                          </>
                        ) : (
                          <>
                            <strong className="font-medium">
                              No smaller file at this setting.
                            </strong>{' '}
                            Your original has been kept.{' '}
                            {isPng
                              ? 'This PNG may need a different format to get smaller.'
                              : 'Try lowering the quality.'}
                          </>
                        )}
                      </p>
                      <a
                        ref={downloadLink}
                        className={`${result.url ? primaryButton : secondaryButton} mt-4 w-full`}
                        href={result.url ?? selected.originalUrl}
                        download={
                          result.edited && result.savedPercent === 0
                            ? rotatedFilename(selected.file.name, selected.format)
                            : result.url
                              ? compressedFilename(selected.file.name, selected.format)
                              : selected.file.name
                        }
                      >
                        {result.edited && result.savedPercent === 0
                          ? 'Download rotated image'
                          : result.url
                            ? 'Download compressed image'
                            : 'Download original'}
                      </a>
                      <FileDetails>
                        {result.url
                          ? 'Re-encoding removes EXIF metadata, including GPS. Color profiles may change.'
                          : 'The original download is unchanged, including any metadata it contains.'}
                      </FileDetails>
                    </div>
                  )}
                </div>
              </div>
            </>
          )}
          <p
            role="status"
            aria-label="Compression status"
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
          {error && (
            <p
              role="alert"
              className="border-t border-line px-5 py-4 text-sm leading-6 text-ink sm:px-6"
            >
              <strong className="font-semibold">Couldn’t finish. </strong>
              {error}
            </p>
          )}
        </>
      )}
    </ImageFileWorkspace>
  );
}
