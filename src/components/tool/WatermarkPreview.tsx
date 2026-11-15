import { useToolLocale } from '../../i18n/ToolLocale';
import { useEffect, useRef, useState } from 'react';
import type { LoadedImage } from '../../lib/image/image';
import {
  clampPosition,
  loadWatermarkFont,
  renderWatermarkPreview,
  type WatermarkSettings,
  type WatermarkBounds,
} from '../../lib/image/watermark';

interface Props {
  image: LoadedImage;
  logo: LoadedImage | null;
  settings: WatermarkSettings;
  disabled: boolean;
  resultUrl?: string;
  onPosition: (x: number, y: number) => void;
  onError: (message: string) => void;
}
export default function WatermarkPreview({
  image,
  logo,
  settings,
  disabled,
  resultUrl,
  onPosition,
  onError,
}: Props) {
  const { t, errorText } = useToolLocale();
  const canvas = useRef<HTMLCanvasElement>(null);
  const frame = useRef<HTMLDivElement>(null);
  const drag = useRef<{
    pointer: number;
    x: number;
    y: number;
    startX: number;
    startY: number;
  } | null>(null);
  const [bounds, setBounds] = useState<WatermarkBounds | null>(null);
  useEffect(() => {
    let active = true;
    void (async () => {
      try {
        if (settings.kind === 'text') await loadWatermarkFont(settings.text);
        if (active && canvas.current)
          setBounds(renderWatermarkPreview(canvas.current, image, settings, logo));
      } catch (cause) {
        if (active) {
          setBounds(null);
          onError(cause instanceof Error ? errorText(cause) : t('couldNotPreviewThisWatermark'));
        }
      }
    })();
    return () => {
      active = false;
    };
  }, [image, logo, settings, onError]);
  useEffect(() => {
    drag.current = null;
  }, [image, logo, settings.kind, settings.text, settings.size]);
  return (
    <div
      ref={frame}
      className="relative max-w-full"
      style={{ width: `min(100%, ${(image.width / image.height) * 320}px)` }}
    >
      <canvas
        ref={canvas}
        aria-label={t('watermarkPreview')}
        className={`block h-auto w-full ${resultUrl ? 'invisible' : ''}`}
        style={{ aspectRatio: `${image.width}/${image.height}` }}
      />
      {resultUrl && (
        <img
          width={image.width}
          height={image.height}
          src={resultUrl}
          alt={t('savedWatermarkedImage')}
          className="absolute inset-0 h-full w-full object-contain"
        />
      )}
      {bounds && (
        <button
          type="button"
          aria-label={t('moveWatermark')}
          disabled={disabled}
          className="absolute min-h-11 min-w-11 cursor-move touch-none rounded-sm border border-dashed border-accent bg-transparent select-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
          style={{
            left: `${((bounds.x + bounds.width / 2) / image.width) * 100}%`,
            top: `${((bounds.y + bounds.height / 2) / image.height) * 100}%`,
            width: `${(bounds.width / image.width) * 100}%`,
            height: `${(bounds.height / image.height) * 100}%`,
            transform: 'translate(-50%, -50%)',
          }}
          onPointerDown={(event) => {
            if (disabled) return;
            event.preventDefault();
            event.currentTarget.focus();
            event.currentTarget.setPointerCapture(event.pointerId);
            drag.current = {
              pointer: event.pointerId,
              x: event.clientX,
              y: event.clientY,
              startX: settings.x,
              startY: settings.y,
            };
          }}
          onPointerMove={(event) => {
            const current = drag.current,
              rect = frame.current?.getBoundingClientRect();
            if (!current || current.pointer !== event.pointerId || !rect) return;
            onPosition(
              clampPosition(
                current.startX +
                  (bounds.travelX
                    ? ((event.clientX - current.x) * image.width) / rect.width / bounds.travelX
                    : 0),
              ),
              clampPosition(
                current.startY +
                  (bounds.travelY
                    ? ((event.clientY - current.y) * image.height) / rect.height / bounds.travelY
                    : 0),
              ),
            );
          }}
          onPointerUp={() => {
            drag.current = null;
          }}
          onPointerCancel={() => {
            drag.current = null;
          }}
          onLostPointerCapture={() => {
            drag.current = null;
          }}
          onKeyDown={(event) => {
            const step = event.shiftKey ? 10 : 1;
            const arrows: Record<string, [number, number]> = {
              ArrowLeft: [-step, 0],
              ArrowRight: [step, 0],
              ArrowUp: [0, -step],
              ArrowDown: [0, step],
            };
            const delta = arrows[event.key];
            if (delta) {
              event.preventDefault();
              onPosition(
                clampPosition(settings.x + delta[0] / (bounds.travelX || 1)),
                clampPosition(settings.y + delta[1] / (bounds.travelY || 1)),
              );
            }
          }}
        />
      )}
    </div>
  );
}
