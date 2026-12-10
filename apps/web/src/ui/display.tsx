import type { HTMLAttributes, ReactNode } from 'react';
import { Link } from 'react-router';
import { Tooltip } from 'radix-ui';
import {
  ArrowDownRight,
  ArrowUpRight,
  ChevronRight,
  Info,
  Minus,
  type LucideIcon,
} from 'lucide-react';
import { cn } from '../lib/cn';
import { L, useLocale } from '../lib/locale';

/* ───────────────────────── Badge ───────────────────────── */

export type Tone = 'neutral' | 'primary' | 'accent' | 'success' | 'warning' | 'danger';

const softTones: Record<Tone, string> = {
  neutral: 'bg-surface-sunken text-text-muted',
  primary: 'bg-primary-soft text-primary-soft-fg',
  accent: 'bg-accent-soft text-accent-soft-fg',
  success: 'bg-success-soft text-success-soft-fg',
  warning: 'bg-warning-soft text-warning-soft-fg',
  danger: 'bg-danger-soft text-danger-soft-fg',
};
const dotTones: Record<Tone, string> = {
  neutral: 'bg-text-subtle',
  primary: 'bg-primary',
  accent: 'bg-accent',
  success: 'bg-success-solid',
  warning: 'bg-warning-solid',
  danger: 'bg-danger-solid',
};

export function Badge({
  tone = 'neutral',
  icon: Icon,
  dot,
  variant = 'soft',
  className,
  children,
}: {
  tone?: Tone;
  icon?: LucideIcon;
  dot?: boolean;
  variant?: 'soft' | 'outline';
  className?: string;
  children: ReactNode;
}) {
  return (
    <span
      className={cn(
        'inline-flex h-6 shrink-0 items-center gap-1.5 rounded-full px-2.5 text-caption whitespace-nowrap',
        variant === 'soft' ? softTones[tone] : 'border border-border-strong text-text-muted',
        className,
      )}
    >
      {dot && <span className={cn('size-1.5 rounded-full', dotTones[tone])} aria-hidden="true" />}
      {Icon && <Icon className="size-3.5" aria-hidden="true" />}
      {children}
    </span>
  );
}

/* ───────────────────────── Tooltip ───────────────────────── */

export function Tip({ content, children }: { content: ReactNode; children: ReactNode }) {
  return (
    <Tooltip.Root>
      <Tooltip.Trigger asChild>{children}</Tooltip.Trigger>
      <Tooltip.Portal>
        <Tooltip.Content
          sideOffset={6}
          className="z-[90] max-w-xs animate-fade-in rounded-md bg-surface-inverse px-2.5 py-1.5 text-caption text-text-inverse shadow-md"
        >
          {content}
        </Tooltip.Content>
      </Tooltip.Portal>
    </Tooltip.Root>
  );
}

/** Small "i" button revealing a definition — keyboard reachable. */
export function InfoTip({ label, children }: { label: string; children: ReactNode }) {
  return (
    <Tip content={children}>
      <button
        type="button"
        aria-label={label}
        className="inline-flex size-5 items-center justify-center rounded-full text-text-subtle hover:text-text"
      >
        <Info className="size-3.5" aria-hidden="true" />
      </button>
    </Tip>
  );
}

/* ───────────────────────── SampleTag ───────────────────────── */

/** Marks illustrative figures. Required on every sample value (DESIGN_SYSTEM §9). */
export function SampleTag({ className }: { className?: string }) {
  const { tx } = useLocale();
  return (
    <Tip
      content={tx(
        L('Illustrative data — not from your organization.', 'بيانات توضيحية — ليست من مؤسستك.'),
      )}
    >
      <span
        tabIndex={0}
        className={cn(
          'inline-flex h-5 items-center rounded-sm border border-dashed border-accent px-1.5 text-overline text-accent uppercase',
          className,
        )}
      >
        {tx(L('Sample', 'عيّنة'))}
      </span>
    </Tip>
  );
}

/* ───────────────────────── Ltr ───────────────────────── */

/** Isolates codes, SKUs, ids, emails and numbers with units so they never reorder in RTL. */
export function Ltr({
  children,
  mono,
  className,
}: {
  children: ReactNode;
  mono?: boolean;
  className?: string;
}) {
  return (
    <bdi dir="ltr" className={cn(mono && 'font-mono text-[0.92em]', className)}>
      {children}
    </bdi>
  );
}

/* ───────────────────────── Card ───────────────────────── */

export function Card({
  className,
  tone = 'default',
  ...props
}: HTMLAttributes<HTMLElement> & { tone?: 'default' | 'sunken' }) {
  return (
    <section
      className={cn(
        'rounded-lg border border-border',
        tone === 'default' ? 'bg-surface shadow-xs' : 'bg-surface-sunken',
        className,
      )}
      {...props}
    />
  );
}

export function CardHeader({
  title,
  titleId,
  description,
  actions,
  meta,
  className,
}: {
  title: ReactNode;
  titleId?: string;
  description?: ReactNode;
  actions?: ReactNode;
  meta?: ReactNode;
  className?: string;
}) {
  return (
    <header
      className={cn(
        'flex flex-wrap items-start justify-between gap-x-4 gap-y-2 px-5 pt-4',
        className,
      )}
    >
      <div className="min-w-0">
        <div className="flex flex-wrap items-center gap-2">
          <h2 id={titleId} className="text-h3 text-text">
            {title}
          </h2>
          {meta}
        </div>
        {description && <p className="mt-0.5 text-body-sm text-text-muted">{description}</p>}
      </div>
      {actions && <div className="flex shrink-0 items-center gap-1">{actions}</div>}
    </header>
  );
}

export function CardBody({ className, ...props }: HTMLAttributes<HTMLDivElement>) {
  return <div className={cn('px-5 pt-3 pb-5', className)} {...props} />;
}

/* ───────────────────────── KPI tile ───────────────────────── */

export function KpiTile({
  label,
  value,
  unit,
  delta,
  definition,
  sample,
  to,
  tone,
}: {
  label: string;
  value: string;
  unit?: string;
  delta?: { direction: 'up' | 'down' | 'flat'; text: string; good?: boolean };
  definition?: string;
  sample?: boolean;
  to?: string;
  tone?: Tone;
}) {
  const { tx } = useLocale();
  const DeltaIcon =
    delta?.direction === 'up' ? ArrowUpRight : delta?.direction === 'down' ? ArrowDownRight : Minus;
  const deltaTone =
    delta?.good === undefined ? 'text-text-muted' : delta.good ? 'text-success' : 'text-danger';
  const body = (
    <>
      <div className="flex items-center gap-1.5">
        {tone && <span className={cn('size-2 rounded-full', dotTones[tone])} aria-hidden="true" />}
        <span className="text-caption text-text-muted">{label}</span>
        {sample && <SampleTag className="ms-auto" />}
      </div>
      <div className="mt-2 flex items-baseline gap-1.5">
        <span className="tabular text-h1 text-text">{value}</span>
        {unit && <span className="text-body-sm text-text-muted">{unit}</span>}
      </div>
      {delta && (
        <div className={cn('mt-1 flex items-center gap-1 text-caption', deltaTone)}>
          <DeltaIcon className="size-3.5" aria-hidden="true" />
          <span>{delta.text}</span>
        </div>
      )}
      {definition && <p className="sr-only">{definition}</p>}
    </>
  );
  const classes =
    'group block rounded-lg border border-border bg-surface p-4 shadow-xs transition-colors';
  return to ? (
    <Link
      to={to}
      className={cn(classes, 'hover:border-border-strong hover:bg-surface-hover')}
      title={definition}
    >
      {body}
      <span className="sr-only">{tx(L('Open details', 'فتح التفاصيل'))}</span>
    </Link>
  ) : (
    <div className={classes} title={definition}>
      {body}
    </div>
  );
}

/* ───────────────────────── Progress ───────────────────────── */

export function ProgressBar({
  value,
  max = 100,
  tone = 'primary',
  label,
  showValue,
  className,
}: {
  value: number;
  max?: number;
  tone?: Tone;
  label: string;
  showValue?: string;
  className?: string;
}) {
  const pct = Math.max(0, Math.min(100, (value / max) * 100));
  return (
    <div className={cn('flex items-center gap-2', className)}>
      <div
        role="progressbar"
        aria-label={label}
        aria-valuemin={0}
        aria-valuemax={max}
        aria-valuenow={value}
        aria-valuetext={showValue}
        className="h-1.5 flex-1 overflow-hidden rounded-full bg-surface-sunken"
      >
        <div
          className={cn('h-full rounded-full', dotTones[tone])}
          style={{ inlineSize: `${pct}%` }}
        />
      </div>
      {showValue && (
        <span className="tabular w-12 text-end text-caption text-text-muted">{showValue}</span>
      )}
    </div>
  );
}

/* ───────────────────────── Description list ───────────────────────── */

export function DescriptionList({
  items,
  columns = 1,
}: {
  items: { label: string; value: ReactNode }[];
  columns?: 1 | 2;
}) {
  return (
    <dl className={cn('grid gap-x-6', columns === 2 && 'sm:grid-cols-2')}>
      {items.map(({ label, value }) => (
        <div
          key={label}
          className="flex items-baseline justify-between gap-4 border-b border-border py-2.5 last:border-b-0"
        >
          <dt className="text-body-sm text-text-muted">{label}</dt>
          <dd className="text-end text-body-sm font-medium text-text">{value}</dd>
        </div>
      ))}
    </dl>
  );
}

/* ───────────────────────── Breadcrumbs ───────────────────────── */

export function Breadcrumbs({ items }: { items: { label: string; to?: string }[] }) {
  const { tx } = useLocale();
  return (
    <nav aria-label={tx(L('Breadcrumb', 'مسار التنقل'))}>
      <ol className="flex flex-wrap items-center gap-1 text-caption text-text-muted">
        {items.map((item, index) => (
          <li key={`${item.label}-${index}`} className="flex items-center gap-1">
            {index > 0 && (
              <ChevronRight className="flip-rtl size-3.5 text-text-subtle" aria-hidden="true" />
            )}
            {item.to && index < items.length - 1 ? (
              <Link to={item.to} className="rounded-xs hover:text-text hover:underline">
                {item.label}
              </Link>
            ) : (
              <span aria-current={index === items.length - 1 ? 'page' : undefined}>
                {item.label}
              </span>
            )}
          </li>
        ))}
      </ol>
    </nav>
  );
}

/* ───────────────────────── Avatar ───────────────────────── */

export function Avatar({
  name,
  size = 'md',
  className,
}: {
  name: string;
  size?: 'sm' | 'md';
  className?: string;
}) {
  const initials = name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0])
    .join('');
  return (
    <span
      role="img"
      aria-label={name}
      title={name}
      className={cn(
        'inline-flex shrink-0 items-center justify-center rounded-full bg-primary-soft font-semibold text-primary-soft-fg',
        size === 'sm' ? 'size-6 text-[0.625rem]' : 'size-8 text-caption',
        className,
      )}
    >
      {initials}
    </span>
  );
}

/* ───────────────────────── Kbd ───────────────────────── */

export function Kbd({ children }: { children: ReactNode }) {
  return (
    <kbd className="inline-flex h-5 min-w-5 items-center justify-center rounded-xs border border-border-strong bg-surface px-1 text-[0.6875rem] text-text-muted">
      {children}
    </kbd>
  );
}
