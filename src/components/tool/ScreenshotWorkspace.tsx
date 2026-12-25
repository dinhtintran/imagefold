import { ToolLocaleProvider, type ToolLocaleProps, useToolLocale } from '../../i18n/ToolLocale';
import { useEffect, useRef, useState } from 'react';
import ImageFileWorkspace, { primaryButton, secondaryButton } from './ImageFileWorkspace';
import { formatBytes, formatLabel, loadImage, type ImageFormat } from '../../lib/image/image';
import {
  autoGradient,
  defaultScreenshotStyle,
  drawScreenshot,
  exportScreenshot,
  screenshotLayout,
  type ScreenshotStyle,
} from '../../lib/image/screenshot';
import { gradientPresets, type GradientStops } from '../../lib/image/screenshot-backgrounds';
import { Choice, Slider } from './FormControls';
import { BackgroundPicker, SizeSelect, backgroundFor } from './StyleControls';

interface Screenshot {
  file: File;
  bitmap: ImageBitmap;
  /** A smaller copy for the live preview, so dragging a slider stays fast. */
  preview: ImageBitmap;
  width: number;
  height: number;
  format: ImageFormat;
  auto: GradientStops;
}
type OutputFormat = 'image/png' | 'image/jpeg';
const PREVIEW_EDGE = 1000;
/** The shape the empty preview takes before a screenshot is added: a common laptop capture. */
const PLACEHOLDER = { width: 1280, height: 800 };

export default function ScreenshotWorkspace(props: ToolLocaleProps) {
  return (
    <ToolLocaleProvider {...props}>
      <Workspace />
    </ToolLocaleProvider>
  );
}

function Workspace() {
  const { t, locale, errorText } = useToolLocale();
  const canvas = useRef<HTMLCanvasElement>(null);
  const operation = useRef(0);
  const current = useRef<Screenshot | null>(null);
  const savedUrl = useRef<string | null>(null);
  const [shot, setShot] = useState<Screenshot | null>(null);
  const [style, setStyle] = useState<ScreenshotStyle>(defaultScreenshotStyle);
  const [background, setBackground] = useState('auto');
  const [custom, setCustom] = useState('#e7ecfc');
  const [sizeChoice, setSizeChoice] = useState('auto');
  const [format, setFormat] = useState<OutputFormat>('image/png');
  const [busy, setBusy] = useState<'reading' | 'saving' | null>(null);
  const [error, setError] = useState('');
  const [status, setStatus] = useState('');
  const [canCopy, setCanCopy] = useState(false);

  function releaseShot() {
    current.current?.bitmap.close();
    current.current?.preview.close();
    current.current = null;
    if (savedUrl.current) URL.revokeObjectURL(savedUrl.current);
    savedUrl.current = null;
  }
  useEffect(() => {
    setCanCopy(typeof ClipboardItem !== 'undefined' && !!navigator.clipboard?.write);
    return () => {
      operation.current++;
      releaseShot();
    };
  }, []);

  function update(next: Partial<ScreenshotStyle>) {
    setStyle((previous) => ({ ...previous, ...next }));
    setStatus('');
    setError('');
  }
  function chooseBackground(choice: string, auto = shot?.auto) {
    setBackground(choice);
    update({ background: backgroundFor(choice, custom, auto) });
    // Transparency only survives in PNG.
    if (choice === 'transparent') setFormat('image/png');
  }

  function reset() {
    operation.current++;
    releaseShot();
    setShot(null);
    setBusy(null);
    setError('');
    setStatus('');
  }

  async function selectFiles(files: File[]) {
    if (files.length !== 1) {
      setError(t('screenshotOneImage'));
      return;
    }
    const file = files[0]!;
    reset();
    const request = operation.current;
    setBusy('reading');
    try {
      const image = await loadImage(file, false);
      const scale = Math.min(1, PREVIEW_EDGE / Math.max(image.width, image.height));
      const preview = await createImageBitmap(image.bitmap, {
        resizeWidth: Math.max(1, Math.round(image.width * scale)),
        resizeHeight: Math.max(1, Math.round(image.height * scale)),
        resizeQuality: 'high',
      });
      if (request !== operation.current) {
        image.bitmap.close();
        preview.close();
        return;
      }
      const next: Screenshot = {
        file,
        bitmap: image.bitmap,
        preview,
        width: image.width,
        height: image.height,
        format: image.format,
        auto: autoGradient(preview),
      };
      current.current = next;
      setShot(next);
      if (background === 'auto') chooseBackground('auto', next.auto);
      setBusy(null);
    } catch (cause) {
      if (request !== operation.current) return;
      setBusy(null);
      setError(errorText(cause));
    }
  }

  // Paste a screenshot straight from the clipboard, unless someone is typing in a field.
  useEffect(() => {
    function paste(event: ClipboardEvent) {
      const target = event.target as HTMLElement | null;
      if (target?.closest('input[type=text], textarea, [contenteditable=true]')) return;
      const files = Array.from(event.clipboardData?.files ?? []).filter((file) =>
        file.type.startsWith('image/'),
      );
      if (!files.length) return;
      event.preventDefault();
      void selectFiles(files.slice(0, 1));
    }
    document.addEventListener('paste', paste);
    return () => document.removeEventListener('paste', paste);
  });

  const layout = screenshotLayout(shot ?? PLACEHOLDER, style);
  useEffect(() => {
    const element = canvas.current;
    if (!element) return;
    const ratio = Math.min(
      1,
      (PREVIEW_EDGE * Math.min(2, window.devicePixelRatio || 1)) /
        Math.max(layout.width, layout.height),
    );
    element.width = Math.max(1, Math.round(layout.width * ratio));
    element.height = Math.max(1, Math.round(layout.height * ratio));
    const context = element.getContext('2d');
    if (!context) return;
    context.setTransform(ratio, 0, 0, ratio, 0, 0);
    drawScreenshot(context, shot?.preview ?? null, layout, style);
  });

  function filename(output: OutputFormat) {
    const base = shot!.file.name.replace(/\.[^.]*$/, '') || 'screenshot';
    return `${base}-${t('fileSuffixBeautified')}.${output === 'image/png' ? 'png' : 'jpg'}`;
  }

  async function download() {
    if (!shot || busy) return;
    const request = ++operation.current;
    setBusy('saving');
    setError('');
    setStatus('');
    try {
      const blob = await exportScreenshot(shot.bitmap, style, format);
      if (request !== operation.current) return;
      if (savedUrl.current) URL.revokeObjectURL(savedUrl.current);
      savedUrl.current = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = savedUrl.current;
      link.download = filename(format);
      link.click();
      setStatus(t('screenshotSaved', { size: formatBytes(blob.size, locale) }));
    } catch (cause) {
      if (request === operation.current) setError(errorText(cause));
    } finally {
      if (request === operation.current) setBusy(null);
    }
  }

  async function copy() {
    if (!shot || busy) return;
    const request = ++operation.current;
    setBusy('saving');
    setError('');
    setStatus('');
    try {
      // The item is created synchronously with a pending blob, which Safari requires.
      await navigator.clipboard.write([
        new ClipboardItem({ 'image/png': exportScreenshot(shot.bitmap, style, 'image/png') }),
      ]);
      if (request === operation.current) setStatus(t('screenshotCopied'));
    } catch (cause) {
      if (request === operation.current)
        setError(
          cause instanceof Error && cause.name === 'NotAllowedError'
            ? t('screenshotCopyBlocked')
            : errorText(cause),
        );
    } finally {
      if (request === operation.current) setBusy(null);
    }
  }

  const disabled = busy !== null;

  return (
    <ImageFileWorkspace
      selected={
        shot
          ? {
              name: shot.file.name,
              details: `${formatLabel(shot.format)} · ${shot.width.toLocaleString(locale)} × ${shot.height.toLocaleString(locale)} px · ${formatBytes(shot.file.size, locale)}`,
            }
          : null
      }
      reading={busy === 'reading'}
      onFiles={(files) => void selectFiles(files)}
      onReset={reset}
      formatsHint={t('screenshotFormatsHint')}
      promptInPreview
    >
      {(imageActions, imageInfo, _pickMore, prompt) => (
        <>
          <div className="grid md:grid-cols-[1.25fr_1fr]">
            <div className="min-w-0 border-b border-line p-5 sm:p-6 md:border-r md:border-b-0">
              <h3 className="mb-2 text-sm font-semibold">{t('preview')}</h3>
              <div
                className={`relative flex min-h-64 flex-col items-center justify-center overflow-hidden rounded-lg border border-line bg-checker p-4 ${shot ? 'pt-16' : 'sm:pt-16'}`}
              >
                {shot && imageActions}
                <canvas
                  ref={canvas}
                  role={shot ? 'img' : undefined}
                  aria-label={shot ? t('screenshotPreview') : undefined}
                  aria-hidden={shot ? undefined : true}
                  className="block h-auto max-h-[32rem] max-w-full"
                  style={{ aspectRatio: `${layout.width} / ${layout.height}` }}
                />
                {!shot && (
                  <div className="mt-4 flex w-full justify-center sm:absolute sm:inset-0 sm:mt-0 sm:items-center sm:p-4 sm:pt-16">
                    <div className="flex w-full max-w-sm flex-col items-center rounded-xl border border-line bg-surface px-5 py-6 text-center shadow-sm sm:px-6 sm:py-8">
                      {prompt}
                    </div>
                  </div>
                )}
              </div>
              <div className="mt-3">{imageInfo}</div>
            </div>
            <div className="min-w-0 space-y-5 p-5 sm:p-6">
              <BackgroundPicker
                choice={background}
                custom={custom}
                auto={shot?.auto ?? gradientPresets[0]!.colors}
                disabled={disabled}
                onChoose={(choice) => chooseBackground(choice)}
                onCustom={(color) => {
                  setCustom(color);
                  update({ background: { kind: 'solid', color } });
                }}
              />
              <SizeSelect
                value={sizeChoice}
                fitLabel={t('screenshotSizeAuto')}
                disabled={disabled}
                onChange={(id, size) => {
                  setSizeChoice(id);
                  update({ size });
                }}
              />
              <Slider
                label={t('screenshotPadding')}
                value={style.padding}
                min={0}
                max={20}
                unit="%"
                disabled={disabled}
                onChange={(padding) => update({ padding })}
              />
              <Slider
                label={t('screenshotBackgroundRadius')}
                value={style.backgroundRadius}
                min={0}
                max={15}
                unit="%"
                disabled={disabled}
                onChange={(backgroundRadius) => update({ backgroundRadius })}
              />
              <Slider
                label={t('screenshotRadius')}
                value={style.radius}
                min={0}
                max={48}
                unit=" px"
                disabled={disabled}
                onChange={(radius) => update({ radius })}
              />
              <Choice
                legend={t('screenshotShadow')}
                value={style.shadow}
                disabled={disabled}
                options={[
                  { value: 'none', label: t('screenshotNone') },
                  { value: 'soft', label: t('screenshotSoft') },
                  { value: 'strong', label: t('screenshotStrong') },
                ]}
                onChange={(shadow) => update({ shadow })}
              />
              <Choice
                legend={t('screenshotFrame')}
                value={style.frame}
                disabled={disabled}
                options={[
                  { value: 'none', label: t('screenshotNone') },
                  { value: 'macos', label: 'macOS' },
                  { value: 'browser', label: t('screenshotBrowser') },
                ]}
                onChange={(frame) => update({ frame })}
              />
              {style.frame !== 'none' && (
                <Choice
                  legend={t('screenshotFrameTheme')}
                  value={style.theme}
                  disabled={disabled}
                  options={[
                    { value: 'light', label: t('screenshotLight') },
                    { value: 'dark', label: t('screenshotDark') },
                  ]}
                  onChange={(theme) => update({ theme })}
                />
              )}
              <div className="border-t border-line pt-5">
                <Choice
                  legend={t('screenshotFormat')}
                  value={format}
                  disabled={disabled}
                  options={[
                    { value: 'image/png', label: 'PNG' },
                    { value: 'image/jpeg', label: 'JPG' },
                  ]}
                  onChange={(next) => {
                    setFormat(next);
                    setStatus('');
                  }}
                />
                {shot && (
                  <p className="mt-3 font-mono text-xs text-muted">
                    {t('formatConvertOutputSize', {
                      width: layout.width.toLocaleString(locale),
                      height: layout.height.toLocaleString(locale),
                    })}
                  </p>
                )}
                {format === 'image/jpeg' &&
                  (style.background.kind === 'transparent' || style.backgroundRadius > 0) && (
                    <p className="mt-2 text-xs leading-5 text-muted">{t('screenshotJpgWhite')}</p>
                  )}
                {shot && layout.scale > 1.05 && (
                  <p className="mt-2 text-xs leading-5 text-ink">
                    {t('screenshotEnlarged', {
                      scale: layout.scale.toLocaleString(locale, { maximumFractionDigits: 1 }),
                    })}
                  </p>
                )}
                <div className="mt-4 grid gap-2 sm:grid-cols-2">
                  <button
                    type="button"
                    className={`${primaryButton} w-full`}
                    disabled={disabled || !shot}
                    onClick={() => void download()}
                  >
                    {t('download')} {format === 'image/png' ? 'PNG' : 'JPG'}
                  </button>
                  {canCopy && (
                    <button
                      type="button"
                      className={`${secondaryButton} min-h-12 w-full`}
                      disabled={disabled || !shot}
                      onClick={() => void copy()}
                    >
                      {t('screenshotCopy')}
                    </button>
                  )}
                </div>
              </div>
            </div>
          </div>
          <p
            role="status"
            aria-label={t('screenshotStatus')}
            aria-live="polite"
            aria-atomic="true"
            className={
              busy || status
                ? 'border-t border-line px-5 py-3 text-sm leading-6 text-muted sm:px-6'
                : 'sr-only'
            }
          >
            {busy === 'reading'
              ? t('readingYourImage')
              : busy === 'saving'
                ? t('screenshotSaving')
                : status}
          </p>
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
