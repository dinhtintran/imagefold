import { loadOrientedImage, originalRotation, type Rotation } from '../../lib/image/rotate';
import { useEffect, useId, useRef, useState } from 'react';
import FileDetails from './FileDetails';
import ImageFileWorkspace, { primaryButton } from './ImageFileWorkspace';
import ImagePreview from './ImagePreview';
import { convertImage, convertedFilename, supportedOutputFormats } from '../../lib/image/convert';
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
interface ConversionResult {
  url: string;
  previewUrl: string;
  size: number;
  format: ImageFormat;
}
const formats: { format: ImageFormat; description: string }[] = [
  { format: 'image/jpeg', description: 'Widely compatible' },
  { format: 'image/png', description: 'Lossless, keeps transparency' },
  { format: 'image/webp', description: 'Compact, keeps transparency' },
];

export default function ConverterWorkspace() {
  const qualityId = useId();
  const backgroundId = useId();
  const formatId = useId();
  const operation = useRef(0);
  const downloadLink = useRef<HTMLAnchorElement>(null);
  const resources = useRef<{
    image: LoadedImage | null;
    urls: Set<string>;
    resultUrls: Set<string>;
  }>({ image: null, urls: new Set(), resultUrls: new Set() });
  const [orientation, setOrientation] = useState<Rotation>(originalRotation);
  const [selected, setSelected] = useState<SelectedImage | null>(null);
  const [result, setResult] = useState<ConversionResult | null>(null);
  const [format, setFormat] = useState<ImageFormat>('image/png');
  const [quality, setQuality] = useState(90);
  const [background, setBackground] = useState('#ffffff');
  const [supported, setSupported] = useState<ImageFormat[] | null>(null);
  const [busy, setBusy] = useState<'reading' | 'converting' | null>(null);
  const [error, setError] = useState('');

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
          setError(
            'Your browser could not check image format support. Try reloading or using another browser.',
          );
        }
      });
    const ownedResources = resources.current;
    return () => {
      active = false;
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
    setOrientation(originalRotation);
    setSelected(null);
    setBusy(null);
    setError('');
    setQuality(90);
    setBackground('#ffffff');
  }
  function changeSettings() {
    clearResult();
    setError('');
  }
  async function selectFiles(files: File[]) {
    if (files.length !== 1) {
      setError('Choose one image at a time. Batch conversion is not available.');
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
      setFormat(image.format === 'image/jpeg' ? 'image/png' : 'image/jpeg');
    } catch (cause) {
      if (request !== operation.current) return;
      setError(
        cause instanceof ImageProcessingError
          ? cause.message
          : 'This image could not be read. Try another image.',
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
      resources.current.image?.bitmap.close();
      for (const oldUrl of resources.current.urls) URL.revokeObjectURL(oldUrl);
      resources.current.urls.clear();
      resources.current.urls.add(url);
      resources.current.image = image;
      setSelected({ ...selected, url, width: image.width, height: image.height });
      setOrientation(next);
    } catch (cause) {
      if (request === operation.current)
        setError(
          cause instanceof ImageProcessingError
            ? cause.message
            : 'The image could not be rotated. Try again or choose a smaller image.',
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
      const { blob, preview } = await convertImage(image, format, quality, background);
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
          ? cause.message
          : 'Something interrupted conversion. Try again or choose a smaller image.',
      );
    } finally {
      if (request === operation.current) setBusy(null);
    }
  }
  const status =
    busy === 'reading'
      ? 'Reading your image…'
      : busy === 'converting'
        ? 'Converting on your device…'
        : result
          ? `${formatLabel(result.format)} image ready. Dimensions unchanged.`
          : selected && !error
            ? 'Choose your output format, then convert.'
            : '';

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
                <h3 className="text-sm font-semibold">Conversion settings</h3>
                <fieldset className="mt-5" disabled={!!busy} aria-describedby={`${formatId}-help`}>
                  <legend className="text-sm font-medium">Convert to</legend>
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
                              ? 'Original'
                              : unavailable
                                ? supported
                                  ? 'Unavailable'
                                  : 'Checking…'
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
                {supported && !supported.includes('image/webp') && (
                  <p className="mt-2 text-xs leading-6 text-muted">
                    This browser cannot create WebP. Use JPG or PNG, or try another browser.
                  </p>
                )}
                {format === 'image/jpeg' && (
                  <div className="mt-5">
                    <label htmlFor={backgroundId} className="text-sm font-medium">
                      JPG background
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
                      Replaces transparency. Default: white.
                    </p>
                  </div>
                )}
                {format !== 'image/png' ? (
                  <div className="mt-5">
                    <div className="flex justify-between gap-3">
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
                      Lower quality can reduce size and detail.
                    </p>
                  </div>
                ) : (
                  <p className="mt-5 rounded-xl bg-canvas p-4 text-sm leading-6 text-muted">
                    Lossless with transparency. File size may increase.
                  </p>
                )}
                {!result && (
                  <button
                    type="button"
                    className={`${primaryButton} mt-5 w-full`}
                    disabled={!!busy || !supported?.includes(format)}
                    onClick={() => void convert()}
                  >
                    {busy === 'converting' ? 'Converting…' : `Convert to ${formatLabel(format)}`}
                  </button>
                )}
                {result && (
                  <div className="mt-6 border-t border-line pt-5">
                    <dl className="grid grid-cols-2 gap-3 text-sm">
                      <div>
                        <dt className="text-xs text-muted">
                          Original · {formatLabel(selected.format)}
                        </dt>
                        <dd className="mt-1 font-mono font-medium tabular-nums">
                          {formatBytes(selected.file.size)}
                        </dd>
                      </div>
                      <div>
                        <dt className="text-xs text-muted">
                          Converted · {formatLabel(result.format)}
                        </dt>
                        <dd className="mt-1 font-mono font-medium tabular-nums">
                          {formatBytes(result.size)}
                        </dd>
                      </div>
                    </dl>
                    <p className="mt-4 rounded-xl bg-accent-soft p-3 text-sm leading-6">
                      {formatLabel(selected.format)} → {formatLabel(result.format)}. Dimensions
                      unchanged.
                      {result.size > selected.file.size ? ' This format made a larger file.' : ''}
                    </p>
                    <a
                      ref={downloadLink}
                      href={result.url}
                      download={convertedFilename(selected.file.name, result.format)}
                      className={`${primaryButton} mt-4 w-full`}
                    >
                      Download {formatLabel(result.format)}
                    </a>
                    <FileDetails>
                      Re-encoding removes EXIF metadata, including GPS. Color profiles may change.
                    </FileDetails>
                  </div>
                )}
              </div>
            </div>
          )}
          <p
            role="status"
            aria-label="Conversion status"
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
              <strong className="font-semibold">Couldn’t finish.</strong> {error}
            </div>
          )}
        </>
      )}
    </ImageFileWorkspace>
  );
}
