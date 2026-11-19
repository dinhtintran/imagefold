import { useToolLocale } from '../../i18n/ToolLocale';
import { useId, useState, type ReactNode } from 'react';
import BatchWorkspace from './BatchWorkspace';
import { formatLabel, type ImageFormat } from '../../lib/image/image';
import { convertedFilename } from '../../lib/image/convert';
import { convertSourceImage, loadSourceImage, releaseSourceImage } from '../../lib/image/source';

export interface ConvertSettings {
  format: ImageFormat;
  quality: number;
  background: string;
}

interface Props {
  files: File[];
  /** Starting settings, carried over when images are added to an earlier selection. */
  settings: ConvertSettings;
  /** Formats this browser can write; null while it is being checked. */
  supported: ImageFormat[] | null;
  actions: ReactNode;
  onAdd?: (settings: ConvertSettings) => void;
}

const outputFormats: ImageFormat[] = ['image/jpeg', 'image/png', 'image/webp'];

/** Converts several images, of any accepted input format, to one output format. */
export default function ConvertBatch({ files, settings: start, supported, actions, onAdd }: Props) {
  const { t, locale } = useToolLocale();
  const formatId = useId();
  const qualityId = useId();
  const backgroundId = useId();
  const [settings, setSettings] = useState(start);
  const { format, quality, background } = settings;
  const change = (next: Partial<ConvertSettings>) => setSettings({ ...settings, ...next });

  async function process(file: File) {
    const image = await loadSourceImage(file, false);
    try {
      // A file already in the chosen format goes into the ZIP unchanged.
      if (image.format === format)
        return {
          blob: file,
          name: file.name,
          kept: true,
          note: t('convertBatchAlready', { format: formatLabel(format) }),
        };
      const { blob } = await convertSourceImage(image, format, quality, background);
      return {
        blob,
        name: convertedFilename(file.name, format, locale === 'fr' ? 'convertie' : 'converted'),
        kept: false,
        note: `${image.label} → ${formatLabel(format)}`,
      };
    } finally {
      releaseSourceImage(image);
    }
  }

  return (
    <BatchWorkspace
      files={files}
      actions={actions}
      settingsKey={`${format}|${quality}|${background}`}
      process={process}
      onAdd={onAdd && (() => onAdd(settings))}
      text={{
        start: t('convertBatchStart', { count: files.length, format: formatLabel(format) }),
        working: t('converting'),
        outputTotal: t('converted'),
        zipName: locale === 'fr' ? 'imagefold-converties.zip' : 'imagefold-converted.zip',
        details: t('convertBatchDetails'),
        statusLabel: t('conversionStatus'),
      }}
      settings={(running) => (
        <div className="mt-4 grid max-w-xl gap-5">
          <fieldset disabled={running}>
            <legend className="text-sm font-medium">{t('convertTo')}</legend>
            <div className="mt-3 grid grid-cols-3 gap-2">
              {outputFormats.map((item) => {
                const unavailable = !supported?.includes(item);
                return (
                  <label
                    key={item}
                    className={`relative flex min-h-12 items-center justify-center rounded-lg border px-1 text-sm font-semibold transition-colors ${format === item ? 'border-ink bg-ink text-surface' : unavailable ? 'cursor-not-allowed border-line text-muted' : 'cursor-pointer border-line hover:border-ink'}`}
                  >
                    <input
                      type="radio"
                      name={formatId}
                      aria-label={formatLabel(item)}
                      checked={format === item}
                      disabled={unavailable}
                      className="peer absolute inset-0 size-full cursor-pointer opacity-0 disabled:cursor-not-allowed"
                      onChange={() => change({ format: item })}
                    />
                    <span
                      className="pointer-events-none absolute inset-0 rounded-lg peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-accent"
                      aria-hidden="true"
                    />
                    <span className="pointer-events-none">{formatLabel(item)}</span>
                  </label>
                );
              })}
            </div>
            <p className="mt-2 text-xs leading-5 text-muted">{t('convertBatchFormatHelp')}</p>
          </fieldset>
          {format === 'image/jpeg' && (
            <div>
              <label htmlFor={backgroundId} className="text-sm font-medium">
                {t('jpgBackground')}
              </label>
              <div className="mt-2 flex items-center gap-3">
                <input
                  id={backgroundId}
                  type="color"
                  value={background}
                  disabled={running}
                  className="h-11 w-14 cursor-pointer rounded-lg border border-line bg-surface p-1"
                  onChange={(event) => change({ background: event.target.value })}
                />
                <output htmlFor={backgroundId} className="text-sm uppercase tabular-nums">
                  {background}
                </output>
              </div>
            </div>
          )}
          {format !== 'image/png' && (
            <div>
              <div className="flex justify-between gap-3">
                <label htmlFor={qualityId} className="text-sm font-medium">
                  {t('quality')}
                </label>
                <output
                  htmlFor={qualityId}
                  className="font-mono text-sm font-medium text-ink tabular-nums"
                >
                  {new Intl.NumberFormat(locale, { style: 'percent' }).format(quality / 100)}
                </output>
              </div>
              <input
                id={qualityId}
                type="range"
                min="10"
                max="100"
                step="1"
                value={quality}
                disabled={running}
                className="my-2 block min-h-11 w-full cursor-pointer accent-accent disabled:cursor-wait"
                onChange={(event) => change({ quality: Number(event.target.value) })}
              />
            </div>
          )}
        </div>
      )}
    />
  );
}
