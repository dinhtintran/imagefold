import { useId } from 'react';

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
