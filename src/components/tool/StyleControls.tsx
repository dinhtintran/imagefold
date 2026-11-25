// Style controls shared by the screenshot beautifier and the notes mockup.
import { useToolLocale } from '../../i18n/ToolLocale';
import { useId, type ReactNode } from 'react';
import {
  sizeGroups,
  sizePresets,
  solidPresets,
  type ScreenshotBackground,
  type SizeLabel,
} from '../../lib/image/screenshot';
import {
  gradientCss,
  gradientPresets,
  meshCss,
  meshPresets,
  type GradientStops,
} from '../../lib/image/screenshot-backgrounds';

/** A labeled group of mutually exclusive buttons. */
export function Choice<T extends string>({
  legend,
  value,
  options,
  disabled,
  onChange,
}: {
  legend: string;
  value: T;
  options: readonly { value: T; label: string }[];
  disabled: boolean;
  onChange: (value: T) => void;
}) {
  const name = useId();
  return (
    <fieldset disabled={disabled}>
      <legend className="text-sm font-medium">{legend}</legend>
      <div className="mt-2 grid auto-cols-fr grid-flow-col gap-1 rounded-lg bg-canvas p-1">
        {options.map((option) => (
          <label
            key={option.value}
            className={`relative flex min-h-10 cursor-pointer items-center justify-center rounded-md px-2 text-sm transition-colors ${value === option.value ? 'bg-surface font-semibold text-ink shadow-sm' : 'text-muted hover:text-ink'}`}
          >
            <input
              type="radio"
              name={name}
              checked={value === option.value}
              className="peer absolute inset-0 size-full cursor-pointer opacity-0"
              onChange={() => onChange(option.value)}
            />
            <span
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 rounded-md peer-focus-visible:outline-2 peer-focus-visible:outline-accent"
            />
            <span className="pointer-events-none">{option.label}</span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}

export function Slider({
  label,
  value,
  min,
  max,
  unit,
  disabled,
  onChange,
}: {
  label: string;
  value: number;
  min: number;
  max: number;
  unit: string;
  disabled: boolean;
  onChange: (value: number) => void;
}) {
  const id = useId();
  return (
    <div>
      <div className="flex items-center justify-between gap-3">
        <label htmlFor={id} className="text-sm font-medium">
          {label}
        </label>
        <output htmlFor={id} className="font-mono text-sm text-ink tabular-nums">
          {`${value}${unit}`}
        </output>
      </div>
      <input
        id={id}
        type="range"
        min={min}
        max={max}
        step="1"
        value={value}
        disabled={disabled}
        className="mt-1 block min-h-11 w-full cursor-pointer accent-accent"
        onChange={(event) => onChange(Number(event.target.value))}
      />
    </div>
  );
}

/**
 * The background a picker choice stands for: `gradient-3`, `mesh-1`, `solid-0`, `transparent`,
 * `custom`, or `auto` for the gradient taken from the image.
 */
export function backgroundFor(
  choice: string,
  custom: string,
  auto: GradientStops = gradientPresets[0]!.colors,
): ScreenshotBackground {
  const [kind, index] = choice.split('-');
  const gradient = kind === 'gradient' ? gradientPresets[Number(index)] : undefined;
  const mesh = kind === 'mesh' ? meshPresets[Number(index)] : undefined;
  const solid = kind === 'solid' ? solidPresets[Number(index)] : undefined;
  if (choice === 'transparent') return { kind: 'transparent' };
  if (choice === 'custom') return { kind: 'solid', color: custom };
  if (solid) return { kind: 'solid', color: solid };
  if (mesh) return { kind: 'mesh', mesh };
  if (gradient) return { kind: 'gradient', ...gradient };
  return { kind: 'gradient', colors: auto };
}

/**
 * Gradient, mesh and solid swatches, transparency and a custom color. `auto` adds a first swatch
 * for a gradient taken from the image; tools without an image leave it out.
 */
export function BackgroundPicker({
  choice,
  custom,
  auto,
  disabled,
  onChoose,
  onCustom,
}: {
  choice: string;
  custom: string;
  auto?: GradientStops;
  disabled: boolean;
  onChoose: (choice: string) => void;
  onCustom: (color: string) => void;
}) {
  const { t } = useToolLocale();
  const name = useId();
  const option = (value: string, label: string, swatch: ReactNode) => (
    <label
      key={value}
      title={label}
      className={`relative flex size-10 cursor-pointer items-center justify-center rounded-lg border-2 ${choice === value ? 'border-ink' : 'border-transparent'}`}
    >
      <input
        type="radio"
        name={name}
        aria-label={label}
        checked={choice === value}
        className="peer absolute inset-0 size-full cursor-pointer opacity-0"
        onChange={() => onChoose(value)}
      />
      <span
        aria-hidden="true"
        className="pointer-events-none absolute -inset-0.5 rounded-lg peer-focus-visible:outline-2 peer-focus-visible:outline-accent"
      />
      {swatch}
    </label>
  );
  const swatch = (value: string, label: string, css: string) =>
    option(
      value,
      label,
      <span
        className="pointer-events-none size-8 rounded-md border border-line"
        style={{ background: css }}
      />,
    );
  return (
    <fieldset disabled={disabled}>
      <legend className="text-sm font-medium">{t('screenshotBackground')}</legend>
      <p className="mt-2 text-xs font-medium text-muted">{t('screenshotGradients')}</p>
      <div className="mt-1.5 flex flex-wrap gap-1.5">
        {auto &&
          option(
            'auto',
            t('screenshotAutoBackground'),
            <span
              className="pointer-events-none flex size-8 items-center justify-center rounded-md text-[10px] font-semibold text-surface"
              style={{ background: gradientCss({ colors: auto }) }}
            >
              {t('screenshotAuto')}
            </span>,
          )}
        {gradientPresets.map((gradient, index) =>
          swatch(
            `gradient-${index}`,
            t('screenshotGradientNumber', { number: index + 1 }),
            gradientCss(gradient),
          ),
        )}
      </div>
      <p className="mt-3 text-xs font-medium text-muted">{t('screenshotMeshes')}</p>
      <div className="mt-1.5 flex flex-wrap gap-1.5">
        {meshPresets.map((mesh, index) =>
          swatch(`mesh-${index}`, t('screenshotMeshNumber', { number: index + 1 }), meshCss(mesh)),
        )}
      </div>
      <p className="mt-3 text-xs font-medium text-muted">{t('screenshotSolids')}</p>
      <div className="mt-1.5 flex flex-wrap gap-1.5">
        {solidPresets.map((color, index) =>
          swatch(`solid-${index}`, t('screenshotSolidColor', { color }), color),
        )}
        {option(
          'transparent',
          t('screenshotTransparent'),
          <span className="pointer-events-none size-8 rounded-md border border-line bg-checker" />,
        )}
        {option(
          'custom',
          t('screenshotCustomColor'),
          <span
            className="pointer-events-none size-8 rounded-md border border-line"
            style={{ background: custom }}
          />,
        )}
      </div>
      {choice === 'custom' && (
        <label className="mt-3 flex items-center gap-3 text-sm">
          <input
            type="color"
            value={custom}
            aria-label={t('screenshotCustomColor')}
            className="h-11 w-14 cursor-pointer rounded-lg border border-line bg-surface p-1"
            onChange={(event) => onCustom(event.target.value)}
          />
          <span className="font-mono uppercase">{custom}</span>
        </label>
      )}
    </fieldset>
  );
}

/**
 * Output size: Fit, or a preset grouped by where the image goes. Several platforms share a size,
 * so the choice is kept by preset id rather than by size.
 */
export function SizeSelect({
  value,
  fitLabel,
  disabled,
  onChange,
}: {
  value: string;
  fitLabel: string;
  disabled: boolean;
  onChange: (id: string, size: { width: number; height: number } | null) => void;
}) {
  const { t } = useToolLocale();
  const id = useId();
  const sizeLabels: Record<SizeLabel, string> = {
    link: t('screenshotSizeLink'),
    wide: t('screenshotSizeWide'),
    fourK: t('screenshotSizeFourK'),
    square: t('screenshotSizeSquare'),
    portrait: t('screenshotSizePortrait'),
    slide: t('screenshotSizeSlide'),
    post: t('screenshotSizePost'),
    postSquare: t('screenshotSizePostSquare'),
    postPortrait: t('screenshotSizePostPortrait'),
    postLandscape: t('screenshotSizePostLandscape'),
    story: t('screenshotSizeStory'),
    storyReels: t('screenshotSizeStoryReels'),
    cover: t('screenshotSizeCover'),
    header: t('screenshotSizeHeader'),
    thumbnail: t('screenshotSizeThumbnail'),
    banner: t('screenshotSizeBanner'),
    pin: t('screenshotSizePin'),
    videoCover: t('screenshotSizeVideoCover'),
    dribbble: t('screenshotSizeDribbble'),
    productHunt: t('screenshotSizeProductHunt'),
  };
  const groupNames: Record<string, string> = {
    general: t('screenshotSizeGeneral'),
    showcase: t('screenshotSizeShowcase'),
  };
  return (
    <div>
      <label htmlFor={id} className="text-sm font-medium">
        {t('screenshotSize')}
      </label>
      <select
        id={id}
        value={value}
        disabled={disabled}
        className="mt-2 block min-h-11 w-full rounded-lg border border-line bg-surface px-3 text-sm"
        onChange={(event) => {
          const preset = sizePresets.find((item) => item.id === event.target.value);
          onChange(
            preset ? preset.id : 'auto',
            preset ? { width: preset.width, height: preset.height } : null,
          );
        }}
      >
        <option value="auto">{fitLabel}</option>
        {sizeGroups.map((group) => (
          <optgroup key={group.id} label={'name' in group ? group.name : groupNames[group.id]}>
            {group.sizes.map((item) => (
              <option key={item.id} value={item.id}>
                {`${sizeLabels[item.label]} · ${item.width} × ${item.height}`}
              </option>
            ))}
          </optgroup>
        ))}
      </select>
    </div>
  );
}
