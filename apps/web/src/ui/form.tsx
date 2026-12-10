import {
  cloneElement,
  forwardRef,
  isValidElement,
  useId,
  type InputHTMLAttributes,
  type ReactElement,
  type ReactNode,
  type SelectHTMLAttributes,
  type TextareaHTMLAttributes,
} from 'react';
import { Checkbox as RCheckbox, RadioGroup as RRadio, Switch as RSwitch } from 'radix-ui';
import { Check, ChevronDown, Minus, Plus, Search, X, type LucideIcon } from 'lucide-react';
import { cn } from '../lib/cn';
import { L, useLocale } from '../lib/locale';

const controlBase =
  'w-full rounded-md border border-border-input bg-surface text-text placeholder:text-text-subtle ' +
  'transition-colors duration-[var(--sf-duration-instant)] hover:border-text-subtle ' +
  'focus-visible:border-focus focus-visible:outline-2 focus-visible:outline-offset-0 ' +
  'disabled:cursor-not-allowed disabled:bg-surface-sunken disabled:text-text-subtle ' +
  'read-only:bg-surface-sunken aria-invalid:border-danger';

const controlSize = {
  sm: 'h-8 px-2.5 text-body-sm',
  md: 'h-10 px-3 text-body',
  lg: 'h-12 px-3.5 text-body-lg',
};

/**
 * Field wrapper: visible label, hint and error, wired with htmlFor / aria-describedby /
 * aria-invalid on the single child control.
 */
export function Field({
  label,
  hint,
  error,
  required,
  children,
  className,
  labelHidden,
}: {
  label: string;
  hint?: ReactNode;
  error?: string;
  required?: boolean;
  children: ReactElement<Record<string, unknown>>;
  className?: string;
  labelHidden?: boolean;
}) {
  const { tx } = useLocale();
  const id = useId();
  const hintId = `${id}-hint`;
  const errorId = `${id}-error`;
  const describedBy =
    [hint ? hintId : null, error ? errorId : null].filter(Boolean).join(' ') || undefined;
  const control = isValidElement(children)
    ? cloneElement(children, {
        id,
        'aria-describedby': describedBy,
        'aria-invalid': error ? true : undefined,
        'aria-required': required || undefined,
      })
    : children;
  return (
    <div className={cn('space-y-1.5', className)}>
      <label
        htmlFor={id}
        className={cn('block text-body-sm font-medium text-text', labelHidden && 'sr-only')}
      >
        {label}
        {required && (
          <span className="ms-1 font-normal text-text-subtle">({tx(L('required', 'مطلوب'))})</span>
        )}
      </label>
      {control}
      {hint && !error && (
        <p id={hintId} className="text-caption font-normal text-text-subtle">
          {hint}
        </p>
      )}
      {error && (
        <p id={errorId} className="text-caption text-danger">
          {error}
        </p>
      )}
    </div>
  );
}

export const TextInput = forwardRef<
  HTMLInputElement,
  Omit<InputHTMLAttributes<HTMLInputElement>, 'size'> & {
    size?: 'sm' | 'md' | 'lg';
    startIcon?: LucideIcon;
    endSlot?: ReactNode;
  }
>(function TextInput({ size = 'md', startIcon: Icon, endSlot, className, ...props }, ref) {
  if (!Icon && !endSlot) {
    return <input ref={ref} className={cn(controlBase, controlSize[size], className)} {...props} />;
  }
  return (
    <div className="relative">
      {Icon && (
        <Icon
          className="pointer-events-none absolute start-3 top-1/2 size-4 -translate-y-1/2 text-text-subtle"
          aria-hidden="true"
        />
      )}
      <input
        ref={ref}
        className={cn(
          controlBase,
          controlSize[size],
          Icon && 'ps-9',
          endSlot ? 'pe-10' : undefined,
          className,
        )}
        {...props}
      />
      {endSlot && <div className="absolute end-1 top-1/2 -translate-y-1/2">{endSlot}</div>}
    </div>
  );
});

export const Textarea = forwardRef<
  HTMLTextAreaElement,
  TextareaHTMLAttributes<HTMLTextAreaElement>
>(function Textarea({ className, rows = 4, ...props }, ref) {
  return (
    <textarea
      ref={ref}
      rows={rows}
      className={cn(controlBase, 'h-auto px-3 py-2 text-body', className)}
      {...props}
    />
  );
});

/** Native select, styled: robust on mobile and fully accessible. */
export const NativeSelect = forwardRef<
  HTMLSelectElement,
  Omit<SelectHTMLAttributes<HTMLSelectElement>, 'size'> & { size?: 'sm' | 'md' | 'lg' }
>(function NativeSelect({ size = 'md', className, children, ...props }, ref) {
  return (
    <div className="relative">
      <select
        ref={ref}
        className={cn(controlBase, controlSize[size], 'appearance-none pe-9', className)}
        {...props}
      >
        {children}
      </select>
      <ChevronDown
        className="pointer-events-none absolute end-3 top-1/2 size-4 -translate-y-1/2 text-text-subtle"
        aria-hidden="true"
      />
    </div>
  );
});

export function SearchInput({
  value,
  onChange,
  placeholder,
  label,
  className,
}: {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  label: string;
  className?: string;
}) {
  const { tx } = useLocale();
  return (
    <div className={cn('relative', className)}>
      <TextInput
        type="search"
        aria-label={label}
        startIcon={Search}
        value={value}
        placeholder={placeholder}
        onChange={(event) => onChange(event.target.value)}
        onKeyDown={(event) => event.key === 'Escape' && onChange('')}
        className="[&::-webkit-search-cancel-button]:hidden"
        endSlot={
          value ? (
            <button
              type="button"
              aria-label={tx(L('Clear search', 'مسح البحث'))}
              onClick={() => onChange('')}
              className="inline-flex size-8 items-center justify-center rounded-sm text-text-subtle hover:text-text"
            >
              <X className="size-4" aria-hidden="true" />
            </button>
          ) : undefined
        }
      />
    </div>
  );
}

export function Checkbox({
  label,
  description,
  checked,
  onCheckedChange,
  disabled,
  id,
}: {
  label: ReactNode;
  description?: ReactNode;
  checked: boolean | 'indeterminate';
  onCheckedChange?: (checked: boolean) => void;
  disabled?: boolean;
  id?: string;
}) {
  const autoId = useId();
  const cid = id ?? autoId;
  return (
    <div className="flex items-start gap-2.5">
      <RCheckbox.Root
        id={cid}
        checked={checked}
        disabled={disabled}
        onCheckedChange={(value) => onCheckedChange?.(value === true)}
        className="mt-0.5 inline-flex size-[1.125rem] shrink-0 items-center justify-center rounded-xs border border-border-input bg-surface data-[state=checked]:border-primary data-[state=checked]:bg-primary data-[state=indeterminate]:border-primary data-[state=indeterminate]:bg-primary disabled:opacity-50"
      >
        <RCheckbox.Indicator className="text-on-primary">
          {checked === 'indeterminate' ? (
            <Minus className="size-3.5" />
          ) : (
            <Check className="size-3.5" strokeWidth={3} />
          )}
        </RCheckbox.Indicator>
      </RCheckbox.Root>
      <label htmlFor={cid} className="text-body-sm text-text">
        {label}
        {description && (
          <span className="block text-caption font-normal text-text-muted">{description}</span>
        )}
      </label>
    </div>
  );
}

export function Switch({
  label,
  description,
  checked,
  onCheckedChange,
  disabled,
}: {
  label: ReactNode;
  description?: ReactNode;
  checked: boolean;
  onCheckedChange?: (checked: boolean) => void;
  disabled?: boolean;
}) {
  const id = useId();
  return (
    <div className="flex items-start justify-between gap-4">
      <label htmlFor={id} className="text-body-sm text-text">
        {label}
        {description && (
          <span className="block text-caption font-normal text-text-muted">{description}</span>
        )}
      </label>
      <RSwitch.Root
        id={id}
        checked={checked}
        disabled={disabled}
        onCheckedChange={onCheckedChange}
        className="relative inline-flex h-6 w-10 shrink-0 items-center rounded-full bg-border-strong transition-colors data-[state=checked]:bg-primary disabled:opacity-50"
      >
        <RSwitch.Thumb className="block size-5 translate-x-0.5 rounded-full bg-surface shadow-sm transition-transform data-[state=checked]:translate-x-[1.125rem] rtl:-translate-x-0.5 rtl:data-[state=checked]:-translate-x-[1.125rem]" />
      </RSwitch.Root>
    </div>
  );
}

export function RadioCards<T extends string>({
  value,
  onValueChange,
  options,
  label,
  columns = 2,
}: {
  value: T | undefined;
  onValueChange: (value: T) => void;
  options: {
    value: T;
    title: string;
    description?: string;
    icon?: LucideIcon;
    extra?: ReactNode;
  }[];
  label: string;
  columns?: 1 | 2 | 4;
}) {
  return (
    <RRadio.Root
      aria-label={label}
      value={value}
      onValueChange={(v) => onValueChange(v as T)}
      className={cn(
        'grid gap-3',
        columns === 2 && 'sm:grid-cols-2',
        columns === 4 && 'sm:grid-cols-2 xl:grid-cols-4',
      )}
    >
      {options.map(({ value: v, title, description, icon: Icon, extra }) => (
        <RRadio.Item
          key={v}
          value={v}
          className="group flex h-full flex-col items-start gap-2 rounded-lg border border-border bg-surface p-4 text-start shadow-xs transition-colors hover:border-border-strong data-[state=checked]:border-primary data-[state=checked]:bg-surface-selected"
        >
          <div className="flex w-full items-center gap-2">
            {Icon && <Icon className="size-5 text-primary" aria-hidden="true" />}
            <span className="flex-1 text-body font-semibold text-text">{title}</span>
            <span className="inline-flex size-[1.125rem] items-center justify-center rounded-full border border-border-input group-data-[state=checked]:border-primary">
              <RRadio.Indicator className="size-2.5 rounded-full bg-primary" />
            </span>
          </div>
          {description && <span className="text-body-sm text-text-muted">{description}</span>}
          {extra}
        </RRadio.Item>
      ))}
    </RRadio.Root>
  );
}

/** Quantity input with large − / + targets for counting and receiving screens. */
export function QuantityStepper({
  value,
  onChange,
  min = 0,
  step = 1,
  unit,
  label,
}: {
  value: number;
  onChange: (value: number) => void;
  min?: number;
  step?: number;
  unit?: string;
  label: string;
}) {
  const { tx } = useLocale();
  const btn =
    'inline-flex size-11 shrink-0 items-center justify-center rounded-md border border-border-strong bg-surface text-text hover:bg-surface-hover disabled:opacity-50';
  return (
    <div className="flex items-center gap-2">
      <button
        type="button"
        className={btn}
        aria-label={tx(L('Decrease', 'إنقاص'))}
        disabled={value <= min}
        onClick={() => onChange(Math.max(min, value - step))}
      >
        <Minus className="size-4" aria-hidden="true" />
      </button>
      <input
        type="number"
        inputMode="decimal"
        aria-label={label}
        min={min}
        step={step}
        value={Number.isNaN(value) ? '' : value}
        onChange={(event) => onChange(event.target.valueAsNumber)}
        className={cn(controlBase, 'tabular h-11 w-24 text-center text-h2')}
        dir="ltr"
      />
      <button
        type="button"
        className={btn}
        aria-label={tx(L('Increase', 'زيادة'))}
        onClick={() => onChange((Number.isNaN(value) ? 0 : value) + step)}
      >
        <Plus className="size-4" aria-hidden="true" />
      </button>
      {unit && <span className="text-body-sm text-text-muted">{unit}</span>}
    </div>
  );
}

/** Radio-group semantics, segmented look. */
export function SegmentedControl<T extends string>({
  value,
  onValueChange,
  options,
  label,
  size = 'md',
}: {
  value: T;
  onValueChange: (value: T) => void;
  options: { value: T; label: string; icon?: LucideIcon; count?: number }[];
  label: string;
  size?: 'sm' | 'md';
}) {
  return (
    <RRadio.Root
      aria-label={label}
      value={value}
      onValueChange={(v) => onValueChange(v as T)}
      orientation="horizontal"
      className="inline-flex max-w-full overflow-x-auto rounded-md border border-border bg-surface-sunken p-0.5"
    >
      {options.map(({ value: v, label: optionLabel, icon: Icon, count }) => (
        <RRadio.Item
          key={v}
          value={v}
          className={cn(
            'inline-flex shrink-0 items-center gap-1.5 rounded-sm px-3 font-medium text-text-muted whitespace-nowrap transition-colors hover:text-text data-[state=checked]:bg-surface data-[state=checked]:text-text data-[state=checked]:shadow-xs',
            size === 'sm' ? 'h-7 text-caption' : 'h-8 text-body-sm',
          )}
        >
          {Icon && <Icon className="size-4" aria-hidden="true" />}
          {optionLabel}
          {count !== undefined && (
            <span className="tabular text-caption text-text-subtle">{count}</span>
          )}
        </RRadio.Item>
      ))}
    </RRadio.Root>
  );
}
