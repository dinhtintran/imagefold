import '@fontsource/anton';
import { useCallback, useEffect, useId, useRef, useState } from 'react';
import { ToolLocaleProvider, useToolLocale, type ToolLocaleProps } from '../../i18n/ToolLocale';
import { memeTemplates, type MemeTemplate } from '../../config/meme-templates';
import {
  loadImage,
  ImageProcessingError,
  formatBytes,
  formatLabel,
  type LoadedImage,
} from '../../lib/image/image';
import {
  createMeme,
  defaultMeme,
  hasMemeCaption,
  memeFilename,
  type MemeSettings,
} from '../../lib/image/meme';
import ImageFileWorkspace, { primaryButton } from './ImageFileWorkspace';
import FileDetails from './FileDetails';
import MemePreview from './MemePreview';

interface Source {
  file: File;
  image: LoadedImage;
  templateId?: string;
}
interface Result {
  url: string;
  previewUrl: string;
  size: number;
  width: number;
  height: number;
}
export default function MemeWorkspace(props: ToolLocaleProps) {
  return (
    <ToolLocaleProvider {...props}>
      <Workspace />
    </ToolLocaleProvider>
  );
}
function Workspace() {
  const { t, locale, errorText } = useToolLocale();
  const id = useId();
  const [source, setSource] = useState<Source | null>(null);
  const [settings, setSettings] = useState<MemeSettings>(defaultMeme);
  const [quality, setQuality] = useState(90);
  const [templateSearch, setTemplateSearch] = useState('');
  const [activeRegion, setActiveRegion] = useState<number | null>(null);
  const [result, setResult] = useState<Result | null>(null);
  const [busy, setBusy] = useState<'reading' | 'saving' | null>(null);
  const [error, setError] = useState('');
  const [previewError, setPreviewError] = useState('');
  const request = useRef(0);
  const owned = useRef<{
    image: LoadedImage | null;
    urls: Set<string>;
    controller: AbortController | null;
  }>({ image: null, urls: new Set(), controller: null });
  const download = useRef<HTMLAnchorElement>(null);
  useEffect(() => {
    if (result) download.current?.focus({ preventScroll: true });
  }, [result]);
  useEffect(() => {
    const resources = owned.current;
    return () => {
      request.current++;
      resources.controller?.abort();
      resources.image?.bitmap.close();
      for (const url of resources.urls) URL.revokeObjectURL(url);
    };
  }, []);
  const reportPreviewError = useCallback(
    (cause: unknown) => {
      if (owned.current.image === source?.image) setPreviewError(errorText(cause));
    },
    [source, errorText],
  );
  const reportPreviewReady = useCallback(() => {
    if (owned.current.image === source?.image) setPreviewError('');
  }, [source]);
  function clearResult() {
    for (const url of owned.current.urls) URL.revokeObjectURL(url);
    owned.current.urls.clear();
    setResult(null);
  }
  function reset() {
    request.current++;
    owned.current.controller?.abort();
    owned.current.controller = null;
    owned.current.image?.bitmap.close();
    owned.current.image = null;
    clearResult();
    setSource(null);
    setSettings(defaultMeme);
    setQuality(90);
    setTemplateSearch('');
    setActiveRegion(null);
    setBusy(null);
    setError('');
    setPreviewError('');
  }
  function change(next: Partial<MemeSettings>) {
    request.current++;
    clearResult();
    setSettings((current) => {
      const updated = { ...current, ...next };
      if (updated.template && (next.color !== undefined || next.outline !== undefined)) {
        updated.template = {
          ...updated.template,
          regions: updated.template.regions.map((region) => ({
            ...region,
            ...(next.color !== undefined ? { color: next.color } : {}),
            ...(next.outline !== undefined ? { outline: next.outline } : {}),
          })),
        };
      }
      return updated;
    });
    setError('');
    setPreviewError('');
  }
  async function selectImage(file: File | null, template?: MemeTemplate) {
    const current = ++request.current;
    owned.current.controller?.abort();
    const controller = new AbortController();
    owned.current.controller = controller;
    clearResult();
    setBusy('reading');
    setError('');
    setPreviewError('');
    try {
      if (template) {
        const response = await fetch(template.image, { signal: controller.signal });
        if (!response.ok) throw new ImageProcessingError('meme_template_unavailable');
        const blob = await response.blob();
        file = new File([blob], `${template.id}.jpg`, { type: blob.type });
      }
      if (!file) return;
      const image = await loadImage(file);
      if (current !== request.current) {
        image.bitmap.close();
        return;
      }
      owned.current.image?.bitmap.close();
      owned.current.image = image;
      setSource({ file, image, templateId: template?.id });
      setActiveRegion(null);
      setSettings((previous) => {
        const captions = previous.template?.captions ?? [previous.top, previous.bottom];
        if (template?.regions) {
          const style =
            template.captionStyle === 'classic'
              ? defaultMeme
              : {
                  ...defaultMeme,
                  font: 'clean' as const,
                  uppercase: false,
                  color: template.captionStyle === 'light' ? '#ffffff' : '#111a2e',
                  outline: template.captionStyle === 'light',
                };
          return {
            ...style,
            uppercase: template.uppercase ?? style.uppercase,
            top: captions[0] ?? '',
            bottom: captions[1] ?? '',
            template: {
              regions: template.regions,
              captions: template.regions.map((_, index) => captions[index] ?? ''),
            },
          };
        }
        return {
          ...(previous.template ? defaultMeme : previous),
          template: undefined,
          top: captions[0] ?? '',
          bottom: captions[1] ?? '',
        };
      });
    } catch (cause) {
      if (current === request.current)
        setError(cause instanceof ImageProcessingError ? errorText(cause) : t('memeCouldNotOpen'));
    } finally {
      if (current === request.current) {
        setBusy(null);
        owned.current.controller = null;
      }
    }
  }
  async function save() {
    if (!source || busy || previewError || !hasMemeCaption(settings)) return;
    const current = ++request.current;
    clearResult();
    setBusy('saving');
    setError('');
    try {
      const { blob, preview, width, height } = await createMeme(source.image, settings, quality);
      if (current !== request.current) return;
      const url = URL.createObjectURL(blob);
      owned.current.urls.add(url);
      const previewUrl = preview ? URL.createObjectURL(preview) : url;
      owned.current.urls.add(previewUrl);
      setResult({ url, previewUrl, size: blob.size, width, height });
    } catch (cause) {
      if (current === request.current)
        setError(cause instanceof ImageProcessingError ? errorText(cause) : t('memeCouldNotSave'));
    } finally {
      if (current === request.current) setBusy(null);
    }
  }
  function templates() {
    const normalize = (text: string) =>
      text
        .normalize('NFD')
        .replace(/\p{M}/gu, '')
        .toLocaleLowerCase(locale)
        .replace(/[^\p{L}\p{N}]+/gu, ' ')
        .trim();
    const query = normalize(templateSearch);
    const filtered = memeTemplates.filter((template) =>
      normalize(`${t(template.label)} ${template.id}`).includes(query),
    );
    return (
      <div>
        <label htmlFor={`${id}-template-search`} className="sr-only">
          {t('memeSearchTemplates')}
        </label>
        <input
          id={`${id}-template-search`}
          type="search"
          name="template-search"
          autoComplete="off"
          value={templateSearch}
          onChange={(event) => setTemplateSearch(event.target.value)}
          placeholder={t('memeSearchTemplatesPlaceholder')}
          className="mb-3 block min-h-11 w-full rounded-lg border border-line bg-surface px-3 text-sm"
        />
        <p role="status" className="mb-3 text-xs text-muted">
          {t('memeTemplateCount', {
            count: filtered.length.toLocaleString(locale),
            total: memeTemplates.length.toLocaleString(locale),
          })}
        </p>
        <div className="grid max-h-96 grid-cols-2 gap-3 overflow-y-auto overscroll-contain p-1 sm:grid-cols-4">
          {filtered.map((template) => (
            <button
              key={template.id}
              type="button"
              aria-pressed={source?.templateId === template.id}
              onClick={() => void selectImage(null, template)}
              className="group min-w-0 overflow-hidden rounded-lg border border-line bg-surface text-left hover:border-accent aria-pressed:border-accent aria-pressed:bg-accent-soft"
            >
              <img
                src={template.thumbnail}
                alt=""
                loading="lazy"
                width="250"
                height="180"
                className="aspect-[4/3] h-auto w-full bg-canvas object-contain"
              />
              <span className="flex min-h-11 items-center px-3 py-2 text-xs font-medium">
                {t(template.label)}
              </span>
            </button>
          ))}
        </div>
        {filtered.length === 0 && <p className="py-6 text-sm text-muted">{t('memeNoTemplates')}</p>}
      </div>
    );
  }
  const empty = !hasMemeCaption(settings);
  const sourceTemplate = memeTemplates.find((template) => template.id === source?.templateId);
  const status =
    busy === 'reading'
      ? t('memeOpeningImage')
      : busy === 'saving'
        ? t('memeCreating')
        : result
          ? t('memeReady')
          : '';
  return (
    <ImageFileWorkspace
      selected={
        source
          ? {
              name: source.file.name,
              details: `${formatLabel(source.image.format)} · ${source.image.width.toLocaleString(locale)} × ${source.image.height.toLocaleString(locale)} px · ${formatBytes(source.file.size, locale)}`,
            }
          : null
      }
      reading={busy === 'reading'}
      onFiles={(files) => {
        if (files.length !== 1) {
          setError(t('memeChooseOneImage'));
          return;
        }
        void selectImage(files[0]!);
      }}
      onReset={reset}
    >
      {(actions, info) => (
        <>
          {!source ? (
            <section
              className="border-t border-line px-5 pt-5 pb-6 sm:px-6"
              aria-labelledby={`${id}-templates`}
            >
              <h3 id={`${id}-templates`} className="mb-4 text-sm font-semibold">
                {t('memeChooseTemplate')}
              </h3>
              {templates()}
            </section>
          ) : (
            <div className="grid md:grid-cols-[1.2fr_1fr]">
              <div className="min-w-0 border-b border-line p-5 sm:p-6 md:border-r md:border-b-0">
                <MemePreview
                  image={source.image}
                  settings={settings}
                  activeRegion={activeRegion}
                  result={result}
                  actions={actions}
                  info={info}
                  onError={reportPreviewError}
                  onReady={reportPreviewReady}
                />
                <details className="mt-4 border-t border-line">
                  <summary className="disclosure flex min-h-12 cursor-pointer items-center gap-2 text-sm font-medium">
                    {t('memeSwitchTemplate')}
                  </summary>
                  <div className="pb-2">{templates()}</div>
                </details>
              </div>
              <div className="min-w-0 p-5 sm:p-6">
                <h3 className="text-sm font-semibold">{t('memeCaptions')}</h3>
                <div className="mt-4 space-y-4">
                  {settings.template ? (
                    settings.template.captions.map((text, index) => (
                      <label
                        key={`${source?.templateId}-${index}`}
                        className="block text-sm font-medium"
                      >
                        {t('memeRegionLabel', {
                          number: (index + 1).toLocaleString(locale),
                          name: t(sourceTemplate!.regions![index]!.label),
                        })}
                        <textarea
                          id={`${id}-caption-${index}`}
                          name={`caption-${index}`}
                          value={text}
                          maxLength={240}
                          rows={2}
                          autoComplete="off"
                          placeholder={t('memeRegionPlaceholder')}
                          disabled={!!busy}
                          onFocus={() => setActiveRegion(index)}
                          onBlur={() => setActiveRegion(null)}
                          onChange={(event) => {
                            if (!settings.template) return;
                            change({
                              template: {
                                ...settings.template,
                                captions: settings.template.captions.map((caption, position) =>
                                  position === index ? event.target.value : caption,
                                ),
                              },
                            });
                          }}
                          className="mt-2 block min-h-20 w-full resize-y rounded-lg border border-line bg-surface px-3 py-2 leading-6 font-normal"
                        />
                      </label>
                    ))
                  ) : (
                    <>
                      <label className="block text-sm font-medium">
                        {t('memeTopText')}
                        <textarea
                          value={settings.top}
                          name="top-caption"
                          maxLength={240}
                          rows={2}
                          autoComplete="off"
                          placeholder={t('memeTopPlaceholder')}
                          disabled={!!busy}
                          onChange={(e) => change({ top: e.target.value })}
                          className="mt-2 block min-h-20 w-full resize-y rounded-lg border border-line bg-surface px-3 py-2 leading-6 font-normal"
                        />
                      </label>
                      <label className="block text-sm font-medium">
                        {t('memeBottomText')}
                        <textarea
                          value={settings.bottom}
                          name="bottom-caption"
                          maxLength={240}
                          rows={2}
                          autoComplete="off"
                          placeholder={t('memeBottomPlaceholder')}
                          disabled={!!busy}
                          onChange={(e) => change({ bottom: e.target.value })}
                          className="mt-2 block min-h-20 w-full resize-y rounded-lg border border-line bg-surface px-3 py-2 leading-6 font-normal"
                        />
                      </label>
                    </>
                  )}
                </div>
                {settings.template ? (
                  <p className="mt-4 text-xs leading-6 text-muted">{t('memeTemplateLayoutHint')}</p>
                ) : (
                  <fieldset disabled={!!busy} className="mt-5">
                    <legend className="text-sm font-medium">{t('memeLayout')}</legend>
                    <div className="mt-2 grid grid-cols-2 gap-2">
                      {(['overlay', 'bands'] as const).map((layout) => (
                        <label
                          key={layout}
                          className="relative flex min-h-11 cursor-pointer items-center justify-center rounded-md border border-line px-2 text-center text-sm has-checked:border-ink has-checked:bg-ink has-checked:text-surface"
                        >
                          <input
                            type="radio"
                            name={`${id}-layout`}
                            value={layout}
                            checked={settings.layout === layout}
                            onChange={() =>
                              change({
                                layout,
                                color: layout === 'bands' ? '#111a2e' : '#ffffff',
                                outline: layout === 'overlay',
                              })
                            }
                            className="peer absolute inset-0 size-full cursor-pointer opacity-0"
                          />
                          <span className="pointer-events-none absolute inset-0 rounded-md peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-accent" />
                          {layout === 'overlay' ? t('memeOnImage') : t('memeOutsideImage')}
                        </label>
                      ))}
                    </div>
                  </fieldset>
                )}
                <details className="mt-4 border-y border-line">
                  <summary className="disclosure flex min-h-12 cursor-pointer items-center gap-2 text-sm font-medium">
                    {t('memeTextStyle')}
                  </summary>
                  <fieldset disabled={!!busy} className="space-y-4 pt-1 pb-5">
                    <label className="block text-sm">
                      {t('memeFont')}
                      <select
                        value={settings.font}
                        onChange={(e) => change({ font: e.target.value as MemeSettings['font'] })}
                        className="mt-2 block min-h-11 w-full rounded-md border border-line bg-surface px-3"
                      >
                        {(['classic', 'clean'] as const).map((font) => (
                          <option key={font} value={font}>
                            {font === 'classic' ? t('memeClassic') : t('memeClean')}
                          </option>
                        ))}
                      </select>
                    </label>
                    <label htmlFor={`${id}-size`} className="block text-sm">
                      {t('memeTextSize')}{' '}
                      <output className="font-mono text-xs">
                        {new Intl.NumberFormat(locale, { style: 'percent' }).format(
                          settings.size / 100,
                        )}
                      </output>
                      <input
                        type="range"
                        id={`${id}-size`}
                        name="caption-size"
                        min="4"
                        max="16"
                        step="1"
                        value={settings.size}
                        onChange={(e) => change({ size: Number(e.target.value) })}
                        className="mt-2 block min-h-11 w-full accent-accent"
                      />
                    </label>
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <label className="flex min-h-11 items-center gap-2 text-sm">
                        <input
                          type="checkbox"
                          checked={settings.uppercase}
                          onChange={(e) => change({ uppercase: e.target.checked })}
                          className="size-4 accent-accent"
                        />
                        {t('memeUppercase')}
                      </label>
                      <label className="flex min-h-11 items-center gap-2 text-sm">
                        <input
                          type="checkbox"
                          checked={settings.outline}
                          onChange={(e) => change({ outline: e.target.checked })}
                          className="size-4 accent-accent"
                        />
                        {t('memeOutline')}
                      </label>
                    </div>
                    <label className="flex min-h-11 items-center justify-between gap-3 text-sm">
                      {t('memeTextColor')}
                      <input
                        type="color"
                        value={settings.color}
                        onChange={(e) => change({ color: e.target.value })}
                        className="h-11 w-14 cursor-pointer rounded-md border border-line bg-surface p-1"
                      />
                    </label>
                    {source.image.format !== 'image/png' ? (
                      <label htmlFor={`${id}-quality`} className="block text-sm">
                        {t('quality')}{' '}
                        <output className="font-mono text-xs">
                          {new Intl.NumberFormat(locale, { style: 'percent' }).format(
                            quality / 100,
                          )}
                        </output>
                        <input
                          type="range"
                          id={`${id}-quality`}
                          name="quality"
                          min="10"
                          max="100"
                          step="1"
                          value={quality}
                          onChange={(e) => {
                            request.current++;
                            clearResult();
                            setQuality(Number(e.target.value));
                          }}
                          className="mt-2 block min-h-11 w-full accent-accent"
                        />
                      </label>
                    ) : (
                      <p className="text-xs leading-6 text-muted">{t('memePngQuality')}</p>
                    )}
                  </fieldset>
                </details>
                {result ? (
                  <div className="mt-5">
                    <a
                      ref={download}
                      href={result.url}
                      download={memeFilename(source.file.name, source.image.format)}
                      className={`${primaryButton} w-full`}
                    >
                      {t('memeDownload')}
                    </a>
                    <p className="mt-3 text-center font-mono text-xs text-muted">
                      {formatLabel(source.image.format)} · {result.width.toLocaleString(locale)} ×{' '}
                      {result.height.toLocaleString(locale)} {'px'} ·{' '}
                      {formatBytes(result.size, locale)}
                    </p>
                    <FileDetails>{t('memeDownloadDetails')}</FileDetails>
                  </div>
                ) : (
                  <>
                    <button
                      type="button"
                      disabled={!!busy || empty || !!previewError}
                      onClick={() => void save()}
                      className={`${primaryButton} mt-5 w-full`}
                    >
                      {busy === 'saving' ? t('memeCreating') : t('memeCreate')}
                    </button>
                    <p className="mt-3 text-xs leading-6 text-muted">
                      {empty ? t('memeAddCaptionHint') : t('memePreviewHint')}
                    </p>
                  </>
                )}
              </div>
            </div>
          )}
          <p
            role="status"
            aria-label={t('memeStatus')}
            aria-live="polite"
            aria-atomic="true"
            className={
              busy ? 'border-t border-line px-5 py-3 text-sm text-muted sm:px-6' : 'sr-only'
            }
          >
            {status}
          </p>
          {(error || previewError) && (
            <p role="alert" className="border-t border-line px-5 py-4 text-sm leading-6 sm:px-6">
              <strong>{t('couldnTFinish')} </strong>
              {error || previewError}
            </p>
          )}
        </>
      )}
    </ImageFileWorkspace>
  );
}
