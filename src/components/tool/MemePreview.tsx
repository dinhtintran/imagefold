import { useEffect, useRef, useState, type ReactNode } from 'react';
import { secondaryButton } from './ImageFileWorkspace';
import { useToolLocale } from '../../i18n/ToolLocale';
import type { LoadedImage } from '../../lib/image/image';
import {
  loadMemeFont,
  renderMemePreview,
  type MemeGeometry,
  type MemeSettings,
} from '../../lib/image/meme';
interface Props {
  image: LoadedImage;
  settings: MemeSettings;
  activeRegion: number | null;
  result: { previewUrl: string; width: number; height: number } | null;
  actions: ReactNode;
  info: ReactNode;
  onError: (cause: unknown) => void;
  onReady: () => void;
}
export default function MemePreview({
  image,
  settings,
  activeRegion,
  result,
  actions,
  info,
  onError,
  onReady,
}: Props) {
  const { t, locale } = useToolLocale();
  const canvas = useRef<HTMLCanvasElement>(null);
  const renderedImage = useRef<LoadedImage | null>(null);
  const renderedSettings = useRef<MemeSettings | null>(null);
  const [geometry, setGeometry] = useState<MemeGeometry | null>(null);
  const [ready, setReady] = useState(false);
  const [failed, setFailed] = useState(false);
  const [updating, setUpdating] = useState(true);
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    let active = true;
    let frame = 0;
    if (renderedImage.current !== image) setReady(false);
    setFailed(false);
    setUpdating(true);
    void loadMemeFont(settings)
      .then(() => {
        if (!active) return;
        frame = requestAnimationFrame(() => {
          if (!active || !canvas.current) return;
          try {
            setGeometry(renderMemePreview(canvas.current, image, settings));
            renderedImage.current = image;
            renderedSettings.current = settings;
            onReady();
            setReady(true);
            setUpdating(false);
          } catch (cause) {
            setFailed(true);
            setReady(false);
            setGeometry(null);
            setUpdating(false);
            onError(cause);
          }
        });
      })
      .catch((cause) => {
        if (active) {
          setFailed(true);
          setUpdating(false);
          setReady(false);
          setGeometry(null);
          onError(cause);
        }
      });
    return () => {
      active = false;
      cancelAnimationFrame(frame);
    };
  }, [image, settings, onError, onReady, attempt]);
  const output = result ?? geometry;
  const preparing =
    !result &&
    !failed &&
    (updating || renderedImage.current !== image || renderedSettings.current !== settings);
  return (
    <figure aria-busy={preparing}>
      <h3 className="mb-2 text-sm font-semibold">{t('memePreviewHeading')}</h3>
      <div
        className="relative flex min-h-72 items-center justify-center overflow-hidden rounded-lg border border-line bg-checker px-3 pt-20 pb-4"
        aria-busy={preparing}
      >
        {actions}
        <div
          data-meme-canvas
          className={`${result || !ready ? 'hidden' : 'block'} relative max-w-full`}
          style={{
            width: geometry
              ? Math.min(geometry.width, (geometry.width / geometry.height) * 384)
              : undefined,
          }}
        >
          <canvas
            ref={canvas}
            role="img"
            aria-label={t('memePreviewImage')}
            className="block h-auto w-full"
          />
          {activeRegion !== null &&
            settings.template?.regions[activeRegion] &&
            (() => {
              const region = settings.template.regions[activeRegion]!;
              return (
                <div
                  data-meme-region={activeRegion}
                  aria-hidden="true"
                  className="pointer-events-none absolute outline-2 outline-accent outline-solid"
                  style={{
                    left: `${region.x * 100}%`,
                    top: `${region.y * 100}%`,
                    width: `${region.width * 100}%`,
                    height: `${region.height * 100}%`,
                  }}
                >
                  <span className="absolute bottom-full left-0 mb-1 bg-accent px-1.5 py-0.5 text-xs font-semibold text-surface">
                    {(activeRegion + 1).toLocaleString(locale)}
                  </span>
                </div>
              );
            })()}
        </div>
        {result && (
          <img
            src={result.previewUrl}
            alt={t('memeSavedImage')}
            width={result.width}
            height={result.height}
            className="block h-auto max-h-96 max-w-full object-contain"
          />
        )}
        {!ready && !result && (
          <p role="status" className="py-16 text-sm text-muted">
            {failed ? t('memePreviewUnavailable') : t('memePreparingPreview')}
            {failed && (
              <button
                type="button"
                className={`${secondaryButton} mt-3 block`}
                onClick={() => setAttempt((value) => value + 1)}
              >
                {t('memeRetryPreview')}
              </button>
            )}
          </p>
        )}
      </div>
      <figcaption className="mt-3">
        {info}
        {output && (
          <p className="mt-1 text-xs leading-5 text-muted">
            {t('memeOutputDimensions', {
              width: output.width.toLocaleString(locale),
              height: output.height.toLocaleString(locale),
            })}
          </p>
        )}
      </figcaption>
    </figure>
  );
}
