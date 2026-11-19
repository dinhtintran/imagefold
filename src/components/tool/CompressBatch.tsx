import { useToolLocale } from '../../i18n/ToolLocale';
import { useId, useState, type ReactNode } from 'react';
import BatchWorkspace from './BatchWorkspace';
import { loadImage } from '../../lib/image/image';
import { compressImage, compressedFilename } from '../../lib/image/compress';

interface Props {
  files: File[];
  /** Starting quality, carried over when images are added to an earlier selection. */
  quality: number;
  actions: ReactNode;
  /** Opens the picker for more images; absent once the limit is reached. */
  onAdd?: (quality: number) => void;
}

/** Compresses several images with one quality setting. */
export default function CompressBatch({ files, quality: startQuality, actions, onAdd }: Props) {
  const { t, locale } = useToolLocale();
  const qualityId = useId();
  const [quality, setQuality] = useState(startQuality);
  const allPng = files.every((file) => file.type === 'image/png');

  async function process(file: File) {
    const image = await loadImage(file, false);
    let blob: Blob;
    try {
      ({ blob } = await compressImage(image, quality));
    } finally {
      image.bitmap.close();
    }
    // As in single mode, a file that does not get smaller is kept unchanged.
    if (blob.size >= file.size)
      return { blob: file, name: file.name, kept: true, note: t('compressBatchKept') };
    const saved = (1 - blob.size / file.size) * 100;
    return {
      blob,
      name: compressedFilename(
        file.name,
        image.format,
        locale === 'fr' ? 'compressee' : 'compressed',
      ),
      kept: false,
      note: t('compressBatchSmaller', {
        percent: saved < 1 ? t('lessThan1') : Math.floor(saved).toLocaleString(locale),
      }),
    };
  }

  return (
    <BatchWorkspace
      files={files}
      actions={actions}
      settingsKey={String(quality)}
      process={process}
      onAdd={onAdd && (() => onAdd(quality))}
      text={{
        start: t('compressBatchStart', { count: files.length }),
        working: t('compressing'),
        outputTotal: t('compressed'),
        zipName: locale === 'fr' ? 'imagefold-compressees.zip' : 'imagefold-compressed.zip',
        details: t('compressBatchDetails'),
        statusLabel: t('compressionStatus'),
        done: (ready, original, output) => {
          const saved = original ? (1 - output / original) * 100 : 0;
          return t('compressBatchDone', {
            ready,
            total: files.length,
            percent: saved < 1 ? t('lessThan1') : Math.floor(saved).toLocaleString(locale),
          });
        },
      }}
      settings={(running) =>
        allPng ? (
          <p className="mt-3 text-sm leading-6 text-muted">
            {t('transparencyStaysIntactAlreadyOptimizedPngsMayNot')}
          </p>
        ) : (
          <div className="mt-4 max-w-md">
            <div className="flex items-center justify-between gap-3">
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
              aria-describedby={`${qualityId}-help`}
              className="my-3 block min-h-11 w-full cursor-pointer accent-accent disabled:cursor-wait"
              onChange={(event) => setQuality(Number(event.target.value))}
            />
            <p id={`${qualityId}-help`} className="text-xs leading-5 text-muted">
              {t('compressBatchQualityHelp')}
            </p>
          </div>
        )
      }
    />
  );
}
