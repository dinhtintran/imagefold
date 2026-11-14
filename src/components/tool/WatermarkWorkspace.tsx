import { useCallback, useEffect, useRef, useState } from 'react';
import ImageFileWorkspace, { primaryButton, secondaryButton } from './ImageFileWorkspace';
import FileDetails from './FileDetails';
import WatermarkPreview from './WatermarkPreview';
import { loadImage, formatBytes, formatLabel, type LoadedImage } from '../../lib/image/image';
import {
  defaultWatermark,
  watermarkImage,
  watermarkedFilename,
  type WatermarkSettings,
} from '../../lib/image/watermark';

interface Source {
  file: File;
  image: LoadedImage;
}
interface Result {
  url: string;
  previewUrl: string;
  size: number;
}
const positions = [
  'Top left',
  'Top center',
  'Top right',
  'Middle left',
  'Center',
  'Middle right',
  'Bottom left',
  'Bottom center',
  'Bottom right',
];
export default function WatermarkWorkspace() {
  const [source, setSource] = useState<Source | null>(null);
  const [logo, setLogo] = useState<Source | null>(null);
  const [settings, setSettings] = useState<WatermarkSettings>(defaultWatermark);
  const [quality, setQuality] = useState(90);
  const [result, setResult] = useState<Result | null>(null);
  const [busy, setBusy] = useState<'reading' | 'logo' | 'saving' | null>(null);
  const [error, setError] = useState('');
  const sourceRequest = useRef(0),
    logoRequest = useRef(0),
    saveRequest = useRef(0);
  const owned = useRef<{ image: LoadedImage | null; logo: LoadedImage | null; urls: Set<string> }>({
    image: null,
    logo: null,
    urls: new Set(),
  });
  const logoInput = useRef<HTMLInputElement>(null),
    download = useRef<HTMLAnchorElement>(null);
  const reportError = useCallback((message: string) => setError(message), []);
  useEffect(() => {
    if (result) download.current?.focus({ preventScroll: true });
  }, [result]);
  useEffect(() => {
    const resources = owned.current;
    return () => {
      sourceRequest.current++;
      logoRequest.current++;
      saveRequest.current++;
      resources.image?.bitmap.close();
      resources.logo?.bitmap.close();
      for (const url of resources.urls) URL.revokeObjectURL(url);
    };
  }, []);
  function clearResult() {
    saveRequest.current++;
    for (const url of owned.current.urls) URL.revokeObjectURL(url);
    owned.current.urls.clear();
    setResult(null);
    setError('');
  }
  function reset() {
    sourceRequest.current++;
    logoRequest.current++;
    clearResult();
    owned.current.image?.bitmap.close();
    owned.current.logo?.bitmap.close();
    owned.current.image = null;
    owned.current.logo = null;
    setSource(null);
    setLogo(null);
    setSettings(defaultWatermark);
    setQuality(90);
    setBusy(null);
  }
  async function selectFiles(files: File[]) {
    if (files.length !== 1) {
      setError('Choose one image at a time. Batch watermarking is not available.');
      return;
    }
    reset();
    const request = sourceRequest.current;
    setBusy('reading');
    try {
      const image = await loadImage(files[0]!, false);
      if (request !== sourceRequest.current) {
        image.bitmap.close();
        return;
      }
      owned.current.image = image;
      setSource({ file: files[0]!, image });
    } catch (cause) {
      if (request === sourceRequest.current)
        setError(cause instanceof Error ? cause.message : 'This image could not be read.');
    } finally {
      if (request === sourceRequest.current) setBusy(null);
    }
  }
  async function selectLogo(file: File) {
    clearResult();
    owned.current.logo?.bitmap.close();
    owned.current.logo = null;
    setLogo(null);
    const request = ++logoRequest.current;
    setBusy('logo');
    try {
      const image = await loadImage(file, false);
      if (request !== logoRequest.current) {
        image.bitmap.close();
        return;
      }
      owned.current.logo = image;
      setLogo({ file, image });
    } catch (cause) {
      if (request === logoRequest.current)
        setError(cause instanceof Error ? cause.message : 'This logo could not be read.');
    } finally {
      if (request === logoRequest.current) setBusy(null);
    }
  }
  function change(patch: Partial<WatermarkSettings>) {
    clearResult();
    setSettings((previous) => ({ ...previous, ...patch }));
  }
  const ready = !!source && (settings.kind === 'text' ? !!settings.text.trim() : !!logo);
  async function apply() {
    if (!source || !ready || busy) return;
    clearResult();
    const request = saveRequest.current;
    setBusy('saving');
    try {
      const { blob, preview } = await watermarkImage(
        source.image,
        settings,
        logo?.image ?? null,
        quality,
      );
      if (request !== saveRequest.current) return;
      const url = URL.createObjectURL(blob),
        previewUrl = preview ? URL.createObjectURL(preview) : url;
      owned.current.urls.add(url);
      owned.current.urls.add(previewUrl);
      setResult({ url, previewUrl, size: blob.size });
    } catch (cause) {
      if (request === saveRequest.current)
        setError(
          cause instanceof Error
            ? cause.message
            : 'Could not save this image. Try a smaller image.',
        );
    } finally {
      if (request === saveRequest.current) setBusy(null);
    }
  }
  return (
    <ImageFileWorkspace
      selected={
        source
          ? {
              name: source.file.name,
              details: `${formatLabel(source.image.format)} · ${source.image.width.toLocaleString('en')} × ${source.image.height.toLocaleString('en')} px · ${formatBytes(source.file.size)}`,
            }
          : null
      }
      reading={busy === 'reading'}
      onFiles={(files) => void selectFiles(files)}
      onReset={reset}
    >
      {(imageActions, imageInfo) => (
        <>
          {source && (
            <div className="grid md:grid-cols-[1.4fr_1fr]">
              <div className="min-w-0 border-b border-line p-3 sm:p-5 md:border-r md:border-b-0">
                <div className="relative flex min-h-80 items-center justify-center overflow-hidden rounded-lg bg-checker bg-canvas px-6 pt-16 pb-6">
                  {imageActions}
                  <WatermarkPreview
                    image={source.image}
                    logo={logo?.image ?? null}
                    settings={settings}
                    disabled={!!busy}
                    resultUrl={result?.previewUrl}
                    onPosition={(x, y) => change({ x, y })}
                    onError={reportError}
                  />
                </div>
                <div className="mt-3 px-1">{imageInfo}</div>
                <p className="mt-3 px-1 text-xs leading-5 text-muted">
                  Drag the watermark to move it. Arrow keys move 1 px; Shift moves 10 px.
                </p>
              </div>
              <div className="min-w-0 p-5 sm:p-6">
                <fieldset disabled={!!busy}>
                  <legend className="mb-4 text-sm font-semibold">Watermark</legend>
                  <div
                    role="group"
                    aria-label="Watermark type"
                    className="mb-5 grid grid-cols-2 gap-1 rounded-lg border border-line bg-canvas p-1"
                  >
                    {(['text', 'logo'] as const).map((kind) => (
                      <button
                        key={kind}
                        type="button"
                        aria-pressed={settings.kind === kind}
                        className={`min-h-11 rounded-md text-sm font-medium ${settings.kind === kind ? 'bg-surface text-accent shadow-sm' : 'text-muted hover:text-ink'}`}
                        onClick={() => {
                          if (settings.kind !== kind)
                            change({ kind, size: kind === 'text' ? 6 : 25 });
                        }}
                      >
                        {kind === 'text' ? 'Text' : 'Logo'}
                      </button>
                    ))}
                  </div>
                  {settings.kind === 'text' ? (
                    <label className="block text-sm font-medium">
                      Watermark text
                      <input
                        type="text"
                        name="watermark-text"
                        autoComplete="off"
                        maxLength={120}
                        value={settings.text}
                        placeholder="Your name or brand…"
                        className="mt-2 min-h-11 w-full rounded-lg border border-line bg-surface px-3 font-normal"
                        onChange={(event) =>
                          change({ text: event.target.value.replace(/[\r\n\t]/g, ' ') })
                        }
                      />
                    </label>
                  ) : (
                    <div>
                      <input
                        ref={logoInput}
                        type="file"
                        className="hidden"
                        accept="image/jpeg,image/png,image/webp,.jpg,.jpeg,.png,.webp"
                        aria-label="Choose watermark logo"
                        onChange={(event) => {
                          const file = event.currentTarget.files?.[0];
                          event.currentTarget.value = '';
                          if (file) void selectLogo(file);
                        }}
                      />
                      <button
                        type="button"
                        className={`${secondaryButton} w-full`}
                        onClick={() => logoInput.current?.click()}
                      >
                        {logo ? 'Change logo' : 'Choose logo'}
                      </button>
                      {logo ? (
                        <p className="mt-2 truncate text-xs text-muted" title={logo.file.name}>
                          {logo.file.name} · {logo.image.width} × {logo.image.height} px
                        </p>
                      ) : (
                        <p className="mt-2 text-xs text-muted">
                          JPG, PNG or WebP. PNG keeps transparent areas.
                        </p>
                      )}
                    </div>
                  )}
                  <div className="mt-5">
                    <label
                      className="flex items-center justify-between text-sm"
                      htmlFor="watermark-size"
                    >
                      Size <span className="font-mono text-xs">{settings.size}%</span>
                    </label>
                    <input
                      aria-label="Size"
                      id="watermark-size"
                      type="range"
                      min={settings.kind === 'text' ? 2 : 5}
                      max={settings.kind === 'text' ? 20 : 70}
                      value={settings.size}
                      onChange={(event) => change({ size: Number(event.target.value) })}
                      className="min-h-11 w-full accent-accent"
                    />
                    <label
                      className="flex items-center justify-between text-sm"
                      htmlFor="watermark-opacity"
                    >
                      Opacity <span className="font-mono text-xs">{settings.opacity}%</span>
                    </label>
                    <input
                      aria-label="Opacity"
                      id="watermark-opacity"
                      type="range"
                      min="10"
                      max="100"
                      value={settings.opacity}
                      onChange={(event) => change({ opacity: Number(event.target.value) })}
                      className="min-h-11 w-full accent-accent"
                    />
                  </div>
                  <div className="mt-3 flex items-start justify-between gap-5">
                    <div>
                      <p id="watermark-position" className="mb-2 text-sm">
                        Position
                      </p>
                      <div
                        role="group"
                        aria-labelledby="watermark-position"
                        className="grid grid-cols-3 gap-1 rounded-lg border border-line p-1"
                      >
                        {positions.map((name, index) => {
                          const x = (index % 3) / 2,
                            y = Math.floor(index / 3) / 2;
                          const active = settings.x === x && settings.y === y;
                          return (
                            <button
                              type="button"
                              key={name}
                              aria-label={name}
                              aria-pressed={active}
                              className={`flex size-11 items-center justify-center rounded-md ${active ? 'bg-accent-soft text-accent' : 'text-muted hover:bg-canvas'}`}
                              onClick={() => change({ x, y })}
                            >
                              <svg width="20" height="20" viewBox="0 0 20 20" aria-hidden="true">
                                <rect
                                  x="2"
                                  y="3"
                                  width="16"
                                  height="14"
                                  rx="2"
                                  stroke="currentColor"
                                  fill="none"
                                  opacity=".4"
                                />
                                <circle cx={5 + x * 10} cy={6 + y * 8} r="2" fill="currentColor" />
                              </svg>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                    {settings.kind === 'text' && (
                      <label className="text-sm">
                        Color
                        <input
                          aria-label="Text color"
                          type="color"
                          value={settings.color}
                          onChange={(event) => change({ color: event.target.value })}
                          className="mt-2 block h-11 w-14 cursor-pointer rounded-lg border border-line bg-surface p-1"
                        />
                      </label>
                    )}
                  </div>
                  <details className="mt-5 border-t border-line pt-3 text-xs text-muted">
                    <summary className="min-h-7 cursor-pointer">Output settings</summary>
                    {source.image.format !== 'image/png' && (
                      <label className="mt-3 block">
                        Quality · {quality}%
                        <input
                          aria-label="Quality"
                          type="range"
                          min="10"
                          max="100"
                          value={quality}
                          onChange={(event) => {
                            clearResult();
                            setQuality(Number(event.target.value));
                          }}
                          className="block min-h-11 w-full accent-accent"
                        />
                      </label>
                    )}
                    <p className="mt-2 leading-5">
                      Original format and resolution. Long text shrinks to fit. Text size is
                      relative to the shorter image edge; logo size to its width.
                    </p>
                  </details>
                </fieldset>
                {result ? (
                  <div className="mt-5 border-t border-line pt-4">
                    <p className="text-sm font-medium">
                      {formatLabel(source.image.format)} · {formatBytes(result.size)}
                    </p>
                    {result.size > source.file.size && (
                      <p className="mt-2 text-xs text-muted">
                        The saved file is larger than your original.
                      </p>
                    )}
                    <a
                      ref={download}
                      href={result.url}
                      download={watermarkedFilename(source.file.name, source.image.format)}
                      className={`${primaryButton} mt-4 w-full`}
                    >
                      Download watermarked image
                    </a>
                    <FileDetails>
                      One watermark is baked into the image. PNG and WebP keep transparency.
                      Re-encoding can change quality, color profiles and file size. EXIF metadata
                      including GPS is removed.
                    </FileDetails>
                  </div>
                ) : (
                  <>
                    <button
                      type="button"
                      disabled={!ready || !!busy}
                      onClick={() => void apply()}
                      className={`${primaryButton} mt-5 w-full`}
                    >
                      {busy === 'saving' ? 'Applying…' : 'Apply watermark'}
                    </button>
                    {!ready && (
                      <p className="mt-3 text-xs text-muted">
                        {settings.kind === 'text'
                          ? 'Enter your text to get started.'
                          : 'Choose a logo to get started.'}
                      </p>
                    )}
                  </>
                )}
              </div>
            </div>
          )}
          <p
            role="status"
            aria-label="Watermark status"
            aria-live="polite"
            className={busy ? 'border-t border-line px-5 py-3 text-sm text-muted' : 'sr-only'}
          >
            {busy === 'reading'
              ? 'Opening image…'
              : busy === 'logo'
                ? 'Opening logo…'
                : busy === 'saving'
                  ? 'Applying watermark…'
                  : result
                    ? 'Ready to download.'
                    : ''}
          </p>
          {error && (
            <p role="alert" className="border-t border-line px-5 py-4 text-sm">
              <strong>Couldn’t finish.</strong> {error}
            </p>
          )}
        </>
      )}
    </ImageFileWorkspace>
  );
}
