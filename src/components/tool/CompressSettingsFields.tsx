import { useToolLocale } from '../../i18n/ToolLocale';
import { useId } from 'react';
import { Choice } from './FormControls';
import { formatLabel, type ImageFormat } from '../../lib/image/image';
import { targetLimit, type CompressSettings } from '../../lib/image/compress';
import { sizeUnitLabel, type CompressedImage, type SizeUnit } from '../../lib/image/target-size';

const presets: { target: string; unit: SizeUnit }[] = [
  { target: '20', unit: 'KB' },
  { target: '50', unit: 'KB' },
  { target: '100', unit: 'KB' },
  { target: '200', unit: 'KB' },
  { target: '500', unit: 'KB' },
  { target: '1', unit: 'MB' },
];

/** What a size-limited file changed besides its size, for example "quality 63% · JPG". */
export function useTargetSummary() {
  const { t, locale } = useToolLocale();
  return (
    result: Pick<CompressedImage, 'format' | 'width' | 'height' | 'quality'>,
    source: { format: ImageFormat; width: number; height: number },
  ) =>
    [
      result.quality === null
        ? t('targetLossless')
        : t('targetQuality', {
            percent: new Intl.NumberFormat(locale, { style: 'percent' }).format(
              result.quality / 100,
            ),
          }),
      result.width === source.width && result.height === source.height
        ? t('targetSameDimensions')
        : t('targetNewDimensions', {
            width: result.width.toLocaleString(locale),
            height: result.height.toLocaleString(locale),
          }),
      ...(result.format === source.format
        ? []
        : [t('targetSavedAs', { format: formatLabel(result.format) })]),
    ].join(' · ');
}

interface Props {
  settings: CompressSettings;
  disabled: boolean;
  /** Whether the selection has PNG files, and whether it has anything else. */
  hasPng: boolean;
  hasLossy: boolean;
  /** Several images share these settings. */
  batch?: boolean;
  onChange: (settings: CompressSettings) => void;
}

/** Compression by quality, or down to a file size limit. */
export default function CompressSettingsFields({
  settings,
  disabled,
  hasPng,
  hasLossy,
  batch = false,
  onChange,
}: Props) {
  const { t, locale } = useToolLocale();
  const id = useId();
  const invalid = settings.mode === 'size' && !targetLimit(settings);
  const update = (next: Partial<CompressSettings>) => onChange({ ...settings, ...next });

  return (
    <div className="mt-4 space-y-5">
      <Choice
        legend={t('compressBy')}
        value={settings.mode}
        disabled={disabled}
        options={[
          { value: 'quality', label: hasLossy ? t('quality') : t('compressLossless') },
          { value: 'size', label: t('compressBySize') },
        ]}
        onChange={(mode) => update({ mode })}
      />
      {settings.mode === 'quality' && !hasLossy && (
        <div className="rounded-xl bg-canvas p-4 text-sm leading-6">
          <p className="font-medium">{t('pngKeepsItsOriginalQuality')}</p>
          <p className="mt-1 text-muted">
            {t('transparencyStaysIntactAlreadyOptimizedPngsMayNot')}
          </p>
        </div>
      )}
      {settings.mode === 'quality' && hasLossy && (
        <div>
          <div className="flex items-center justify-between gap-3">
            <label htmlFor={`${id}-quality`} className="text-sm font-medium">
              {t('quality')}
            </label>
            <output
              htmlFor={`${id}-quality`}
              className="font-mono text-sm font-medium text-ink tabular-nums"
            >
              {new Intl.NumberFormat(locale, { style: 'percent' }).format(settings.quality / 100)}
            </output>
          </div>
          <input
            id={`${id}-quality`}
            type="range"
            min="10"
            max="100"
            step="1"
            value={settings.quality}
            disabled={disabled}
            aria-describedby={`${id}-quality-help`}
            className="my-3 block min-h-11 w-full cursor-pointer accent-accent disabled:cursor-wait"
            onChange={(event) => update({ quality: Number(event.target.value) })}
          />
          <div className="flex justify-between text-xs text-muted">
            <span>{t('smallerFile')}</span>
            <span>{t('moreDetail')}</span>
          </div>
          <p
            id={`${id}-quality-help`}
            className={batch ? 'mt-2 text-xs leading-5 text-muted' : 'sr-only'}
          >
            {batch ? t('compressBatchQualityHelp') : t('lowerQualityCanReduceSizeAndDetail')}
          </p>
        </div>
      )}
      {settings.mode === 'size' && (
        <fieldset disabled={disabled}>
          <label htmlFor={`${id}-target`} className="text-sm font-medium">
            {batch ? t('targetSizeEach') : t('targetSize')}
          </label>
          <div className="mt-2 flex gap-2">
            <input
              id={`${id}-target`}
              type="text"
              inputMode="decimal"
              autoComplete="off"
              maxLength={8}
              value={settings.target}
              aria-invalid={invalid}
              aria-describedby={`${id}-target-help`}
              className={`min-h-11 w-full min-w-0 rounded-lg border bg-surface px-3 font-mono text-sm tabular-nums ${invalid ? 'border-ink' : 'border-line'}`}
              onChange={(event) => update({ target: event.target.value })}
            />
            <select
              aria-label={t('targetSizeUnit')}
              value={settings.unit}
              className="min-h-11 rounded-lg border border-line bg-surface px-3 text-sm"
              onChange={(event) => update({ unit: event.target.value === 'MB' ? 'MB' : 'KB' })}
            >
              {(['KB', 'MB'] as const).map((unit) => (
                <option key={unit} value={unit}>
                  {sizeUnitLabel(unit, locale)}
                </option>
              ))}
            </select>
          </div>
          <p id={`${id}-target-help`} className="mt-2 text-xs leading-5 text-muted">
            {invalid ? (
              <span className="font-medium text-ink">{t('error_target_size_invalid')}</span>
            ) : (
              t('targetSizeHelp')
            )}
          </p>
          <div
            role="group"
            aria-label={t('targetSizePresets')}
            className="mt-2 grid grid-cols-3 gap-1.5"
          >
            {presets.map((preset) => {
              const active = preset.target === settings.target && preset.unit === settings.unit;
              return (
                <button
                  key={preset.target + preset.unit}
                  type="button"
                  aria-pressed={active}
                  className={`min-h-11 rounded-lg border px-2 text-sm font-medium transition-colors ${active ? 'border-accent bg-accent-soft text-accent' : 'border-line bg-surface text-muted hover:border-ink hover:text-ink'}`}
                  onClick={() => update(preset)}
                >
                  {`${preset.target} ${sizeUnitLabel(preset.unit, locale)}`}
                </button>
              );
            })}
          </div>
          <div className="mt-3">
            {hasPng && (
              <Permission
                label={t('targetAllowJpg')}
                help={t('targetAllowJpgHelp')}
                checked={settings.allowJpg}
                onChange={(allowJpg) => update({ allowJpg })}
              />
            )}
            <Permission
              label={t('targetAllowResize')}
              help={t('targetAllowResizeHelp')}
              checked={settings.allowResize}
              onChange={(allowResize) => update({ allowResize })}
            />
          </div>
        </fieldset>
      )}
    </div>
  );
}

function Permission({
  label,
  help,
  checked,
  onChange,
}: {
  label: string;
  help: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
}) {
  const id = useId();
  return (
    <div className="flex items-start gap-3 py-2">
      <input
        id={id}
        type="checkbox"
        checked={checked}
        aria-describedby={`${id}-help`}
        className="mt-0.5 size-5 shrink-0 cursor-pointer accent-accent"
        onChange={(event) => onChange(event.target.checked)}
      />
      <div className="text-sm leading-6">
        <label htmlFor={id} className="cursor-pointer font-medium">
          {label}
        </label>
        <p id={`${id}-help`} className="text-xs leading-5 text-muted">
          {help}
        </p>
      </div>
    </div>
  );
}
