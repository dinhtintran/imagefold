import { useToolLocale } from '../../i18n/ToolLocale';
import type { ReactNode } from 'react';
import BatchWorkspace from './BatchWorkspace';
import CompressSettingsFields, { useTargetSummary } from './CompressSettingsFields';
import { loadImage } from '../../lib/image/image';
import {
  compressImage,
  compressedFilename,
  targetLimit,
  type CompressSettings,
} from '../../lib/image/compress';
import { formatDecimalBytes } from '../../lib/image/target-size';

interface Props {
  files: File[];
  settings: CompressSettings;
  onSettings: (settings: CompressSettings) => void;
  actions: ReactNode;
  /** Opens the picker for more images; absent once the limit is reached. */
  onAdd?: () => void;
}

/** Compresses several images with the same quality or the same size limit. */
export default function CompressBatch({ files, settings, onSettings, actions, onAdd }: Props) {
  const { t, locale } = useToolLocale();
  const summary = useTargetSummary();
  const bySize = settings.mode === 'size';
  const limit = targetLimit(settings);
  const limitText = limit ? formatDecimalBytes(limit, locale) : '';

  async function process(file: File) {
    if (limit && file.size <= limit)
      return {
        blob: file,
        name: file.name,
        kept: true,
        note: t('targetBatchKept', { limit: limitText }),
      };
    const image = await loadImage(file, false);
    try {
      const result = (await compressImage(image, settings, locale))!;
      // As in single mode, a file that does not get smaller is kept unchanged.
      if (result.blob.size >= file.size)
        return { blob: file, name: file.name, kept: true, note: t('compressBatchKept') };
      const saved = (1 - result.blob.size / file.size) * 100;
      return {
        blob: result.blob,
        name: compressedFilename(file.name, result.format, t('fileSuffixCompressed')),
        kept: false,
        note: bySize
          ? summary(result, image)
          : t('compressBatchSmaller', {
              percent: saved < 1 ? t('lessThan1') : Math.floor(saved).toLocaleString(locale),
            }),
      };
    } finally {
      image.bitmap.close();
    }
  }

  return (
    <BatchWorkspace
      files={files}
      actions={actions}
      settingsKey={JSON.stringify(settings)}
      canStart={!bySize || !!limit}
      process={process}
      onAdd={onAdd}
      formatSize={bySize ? formatDecimalBytes : undefined}
      text={{
        start: t('compressBatchStart', { count: files.length }),
        working: t('compressing'),
        outputTotal: t('compressed'),
        zipName: t('zipNameCompressed'),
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
      settings={(running) => (
        <div className="max-w-md">
          <CompressSettingsFields
            settings={settings}
            disabled={running}
            hasPng={files.some((file) => file.type === 'image/png')}
            hasLossy={files.some((file) => file.type !== 'image/png')}
            batch
            onChange={onSettings}
          />
        </div>
      )}
    />
  );
}
