import { ToolLocaleProvider, type ToolLocaleProps, useToolLocale } from '../../i18n/ToolLocale';
import { useEffect, useId, useMemo, useRef, useState } from 'react';
import { primaryButton, secondaryButton } from './ImageFileWorkspace';
import { Choice, Slider } from './FormControls';
import { BackgroundPicker, SizeSelect, backgroundFor } from './StyleControls';
import { formatBytes } from '../../lib/image/image';
import {
  MAX_NOTE_LINES,
  SMALL_TEXT_PX,
  drawMockup,
  exportMockup,
  formatNoteDate,
  loadNoteFonts,
  mockupLayout,
  noteLayout,
  type MockupStyle,
  type NoteContent,
} from '../../lib/image/mockup';

type OutputFormat = 'image/png' | 'image/jpeg';
const PREVIEW_EDGE = 1000;
const field =
  'mt-2 block w-full rounded-lg border border-line bg-surface px-3 text-sm text-ink placeholder:text-muted/70';

export default function MockupWorkspace(props: ToolLocaleProps) {
  return (
    <ToolLocaleProvider {...props}>
      <Workspace />
    </ToolLocaleProvider>
  );
}

function Workspace() {
  const { t, locale, errorText } = useToolLocale();
  const titleId = useId();
  const bodyId = useId();
  const dateId = useId();
  const canvas = useRef<HTMLCanvasElement>(null);
  const operation = useRef(0);
  const savedUrl = useRef<string | null>(null);
  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');
  const [dateValue, setDateValue] = useState('');
  const [style, setStyle] = useState<MockupStyle>({
    background: backgroundFor('gradient-3', '#e7ecfc'),
    padding: 8,
    shadow: 'soft',
    theme: 'light',
    size: null,
  });
  const [background, setBackground] = useState('gradient-3');
  const [custom, setCustom] = useState('#e7ecfc');
  const [sizeChoice, setSizeChoice] = useState('auto');
  const [format, setFormat] = useState<OutputFormat>('image/png');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [status, setStatus] = useState('');
  const [canCopy, setCanCopy] = useState(false);
  // Measuring text needs the browser, so layout starts once the island is running.
  const [ready, setReady] = useState(false);
  const [fontsLoaded, setFontsLoaded] = useState(0);

  useEffect(() => {
    setReady(true);
    setCanCopy(typeof ClipboardItem !== 'undefined' && !!navigator.clipboard?.write);
    return () => {
      operation.current++;
      if (savedUrl.current) URL.revokeObjectURL(savedUrl.current);
    };
  }, []);

  const date = formatNoteDate(dateValue, locale);
  const hasText = !!(title.trim() || body.trim());
  // Before anything is typed the preview shows greyed example text; it is never downloaded.
  const content: NoteContent = useMemo(
    () =>
      hasText
        ? { title, body, date }
        : { title: t('mockupExampleTitle'), body: t('mockupExampleBody'), date, placeholder: true },
    [hasText, title, body, date, t],
  );
  useEffect(() => {
    let live = true;
    void loadNoteFonts(content).then(() => live && setFontsLoaded((count) => count + 1));
    return () => {
      live = false;
    };
  }, [content]);
  // `fontsLoaded` re-measures the text once the font files for new characters arrive.
  const note = useMemo(() => (ready ? noteLayout(content) : null), [ready, content, fontsLoaded]);
  const layout = note ? mockupLayout(note, style) : null;
  const tooLong = hasText && !!note && note.lines > MAX_NOTE_LINES;

  useEffect(() => {
    const element = canvas.current;
    if (!element || !note || !layout) return;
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
    drawMockup(context, note, layout, style);
  });

  function changed() {
    setStatus('');
    setError('');
  }
  function update(next: Partial<MockupStyle>) {
    setStyle((previous) => ({ ...previous, ...next }));
    changed();
  }
  function chooseBackground(choice: string) {
    setBackground(choice);
    update({ background: backgroundFor(choice, custom) });
    // Transparency only survives in PNG.
    if (choice === 'transparent') setFormat('image/png');
  }

  const canSave = hasText && !tooLong && !saving;
  const saved = (output: OutputFormat) =>
    `${t('fileNameMockup')}.${output === 'image/png' ? 'png' : 'jpg'}`;

  async function download() {
    if (!canSave) return;
    const request = ++operation.current;
    setSaving(true);
    changed();
    try {
      const blob = await exportMockup({ title, body, date }, style, format);
      if (request !== operation.current) return;
      if (savedUrl.current) URL.revokeObjectURL(savedUrl.current);
      savedUrl.current = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = savedUrl.current;
      link.download = saved(format);
      link.click();
      setStatus(t('screenshotSaved', { size: formatBytes(blob.size, locale) }));
    } catch (cause) {
      if (request === operation.current) setError(errorText(cause));
    } finally {
      if (request === operation.current) setSaving(false);
    }
  }

  async function copy() {
    if (!canSave) return;
    const request = ++operation.current;
    setSaving(true);
    changed();
    try {
      // The item is created synchronously with a pending blob, which Safari requires.
      await navigator.clipboard.write([
        new ClipboardItem({ 'image/png': exportMockup({ title, body, date }, style, 'image/png') }),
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
      if (request === operation.current) setSaving(false);
    }
  }

  return (
    <div
      data-has-local-work={hasText ? 'true' : 'false'}
      // `overflow-clip` rounds the corners without stopping the preview from sticking.
      className="w-full overflow-clip rounded-xl border border-line bg-surface"
    >
      <h2 className="sr-only">{t('mockupWorkspace')}</h2>
      <div className="grid md:grid-cols-[1.25fr_1fr]">
        <div className="min-w-0 border-b border-line p-5 sm:p-6 md:border-r md:border-b-0">
          <h3 className="mb-2 text-sm font-semibold">{t('preview')}</h3>
          <div className="flex min-h-64 items-center justify-center overflow-hidden rounded-lg border border-line bg-checker p-4 md:sticky md:top-20">
            <canvas
              ref={canvas}
              role="img"
              aria-label={hasText ? t('mockupPreview') : t('mockupPreviewExample')}
              className="block h-auto max-h-[36rem] max-w-full"
              style={layout ? { aspectRatio: `${layout.width} / ${layout.height}` } : undefined}
            />
          </div>
          {layout && (
            <p className="mt-3 font-mono text-xs text-muted">
              {t('formatConvertOutputSize', {
                width: layout.width.toLocaleString(locale),
                height: layout.height.toLocaleString(locale),
              })}
            </p>
          )}
        </div>
        <div className="min-w-0 space-y-5 p-5 sm:p-6">
          <div>
            <label htmlFor={titleId} className="text-sm font-medium">
              {t('mockupTitle')}
            </label>
            <input
              id={titleId}
              type="text"
              value={title}
              placeholder={t('mockupExampleTitle')}
              className={`${field} min-h-11`}
              onChange={(event) => {
                setTitle(event.target.value);
                changed();
              }}
            />
          </div>
          <div>
            <label htmlFor={bodyId} className="text-sm font-medium">
              {t('mockupBody')}
            </label>
            <textarea
              id={bodyId}
              value={body}
              rows={7}
              placeholder={t('mockupExampleBody')}
              aria-describedby={tooLong ? `${bodyId}-long` : undefined}
              className={`${field} resize-y py-2.5 leading-6`}
              onChange={(event) => {
                setBody(event.target.value);
                changed();
              }}
            />
            {tooLong && (
              <p id={`${bodyId}-long`} className="mt-2 text-sm leading-6 text-ink">
                <strong className="font-semibold">{t('mockupTooLongTitle')} </strong>
                {t('mockupTooLong', { max: MAX_NOTE_LINES })}
              </p>
            )}
          </div>
          <div>
            <label htmlFor={dateId} className="text-sm font-medium">
              {t('mockupDate')}
            </label>
            <p id={`${dateId}-hint`} className="mt-1 text-xs leading-5 text-muted">
              {t('mockupDateHint')}
            </p>
            <div className="mt-2 flex items-center gap-2">
              <input
                id={dateId}
                type="datetime-local"
                value={dateValue}
                aria-describedby={`${dateId}-hint`}
                // iOS draws date fields taller with the text at the top unless the height is fixed.
                className={`${field} mt-0 h-11 min-w-0 flex-1 appearance-none leading-[2.625rem] [&::-webkit-date-and-time-value]:text-left`}
                onChange={(event) => {
                  setDateValue(event.target.value);
                  changed();
                }}
              />
              {dateValue && (
                <button
                  type="button"
                  className={secondaryButton}
                  onClick={() => {
                    setDateValue('');
                    changed();
                  }}
                >
                  {t('mockupRemoveDate')}
                </button>
              )}
            </div>
          </div>
          <Choice
            legend={t('mockupTheme')}
            value={style.theme}
            disabled={saving}
            options={[
              { value: 'light', label: t('screenshotLight') },
              { value: 'dark', label: t('screenshotDark') },
            ]}
            onChange={(theme) => update({ theme })}
          />
          <BackgroundPicker
            choice={background}
            custom={custom}
            disabled={saving}
            onChoose={chooseBackground}
            onCustom={(color) => {
              setCustom(color);
              update({ background: { kind: 'solid', color } });
            }}
          />
          <SizeSelect
            value={sizeChoice}
            fitLabel={t('mockupSizeFit')}
            disabled={saving}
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
            disabled={saving}
            onChange={(padding) => update({ padding })}
          />
          <Choice
            legend={t('screenshotShadow')}
            value={style.shadow}
            disabled={saving}
            options={[
              { value: 'none', label: t('screenshotNone') },
              { value: 'soft', label: t('screenshotSoft') },
              { value: 'strong', label: t('screenshotStrong') },
            ]}
            onChange={(shadow) => update({ shadow })}
          />
          <div className="border-t border-line pt-5">
            <Choice
              legend={t('screenshotFormat')}
              value={format}
              disabled={saving}
              options={[
                { value: 'image/png', label: 'PNG' },
                { value: 'image/jpeg', label: 'JPG' },
              ]}
              onChange={(next) => {
                setFormat(next);
                changed();
              }}
            />
            {format === 'image/jpeg' && style.background.kind === 'transparent' && (
              <p className="mt-2 text-xs leading-5 text-muted">{t('screenshotJpgWhite')}</p>
            )}
            {hasText && layout && layout.bodyPx < SMALL_TEXT_PX && (
              <p className="mt-2 text-xs leading-5 text-ink">
                {t('mockupSmallText', { size: Math.round(layout.bodyPx) })}
              </p>
            )}
            {!hasText && (
              <p className="mt-2 text-xs leading-5 text-muted">{t('mockupTypeFirst')}</p>
            )}
            <div className="mt-4 grid gap-2 sm:grid-cols-2">
              <button
                type="button"
                className={`${primaryButton} w-full`}
                disabled={!canSave}
                onClick={() => void download()}
              >
                {t('download')} {format === 'image/png' ? 'PNG' : 'JPG'}
              </button>
              {canCopy && (
                <button
                  type="button"
                  className={`${secondaryButton} min-h-12 w-full`}
                  disabled={!canSave}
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
        aria-label={t('mockupStatus')}
        aria-live="polite"
        aria-atomic="true"
        className={
          saving || status
            ? 'border-t border-line px-5 py-3 text-sm leading-6 text-muted sm:px-6'
            : 'sr-only'
        }
      >
        {saving ? t('screenshotSaving') : status}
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
    </div>
  );
}
