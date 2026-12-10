import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import {
  AlertTriangle,
  CheckCircle2,
  CircleSlash,
  Construction,
  Eye,
  Info,
  Lock,
  RefreshCw,
  XCircle,
  type LucideIcon,
} from 'lucide-react';
import { cn } from '../lib/cn';
import { L, useLocale } from '../lib/locale';
import { ROLE_LABELS, type Role } from '../app/access';
import { useAccess } from '../app/access';
import { Badge, Breadcrumbs } from './display';
import { Button } from './Button';
import { FrameCorners } from '../brand/FrameCorners';

/* ───────────────────────── Feature status ───────────────────────── */

export type FeatureStatus =
  'implemented' | 'limited' | 'simulated' | 'planned' | 'inProgress' | 'preview';

const statusTone = {
  implemented: 'success',
  limited: 'warning',
  simulated: 'danger',
  planned: 'neutral',
  inProgress: 'primary',
  preview: 'accent',
} as const;

/** Honest feature status (docs/ARCHITECTURE_PLAN.md §10). */
export function StatusBadge({ status }: { status: FeatureStatus }) {
  const { t } = useTranslation();
  return (
    <Badge tone={statusTone[status]} dot>
      {t(`status.${status}`)}
    </Badge>
  );
}

/* ───────────────────────── Page header ───────────────────────── */

export function PageHeader({
  title,
  description,
  status,
  breadcrumbs,
  actions,
  meta,
}: {
  title: string;
  description?: ReactNode;
  status?: FeatureStatus;
  breadcrumbs?: { label: string; to?: string }[];
  actions?: ReactNode;
  meta?: ReactNode;
}) {
  return (
    <header className="space-y-2">
      {breadcrumbs && <Breadcrumbs items={breadcrumbs} />}
      <div className="flex flex-wrap items-start justify-between gap-x-6 gap-y-3">
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
            <h1 className="text-h1 text-text">{title}</h1>
            {status && <StatusBadge status={status} />}
            {meta}
          </div>
          {description && <p className="mt-1 max-w-3xl text-body text-text-muted">{description}</p>}
        </div>
        {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
      </div>
    </header>
  );
}

/* ───────────────────────── Notices ───────────────────────── */

type NoticeTone = 'info' | 'success' | 'warning' | 'danger' | 'neutral';
const noticeStyles: Record<NoticeTone, { box: string; icon: LucideIcon }> = {
  info: { box: 'bg-info-soft text-accent-soft-fg border-accent/25', icon: Info },
  success: { box: 'bg-success-soft text-success-soft-fg border-success/25', icon: CheckCircle2 },
  warning: { box: 'bg-warning-soft text-warning-soft-fg border-warning/25', icon: AlertTriangle },
  danger: { box: 'bg-danger-soft text-danger-soft-fg border-danger/25', icon: XCircle },
  neutral: { box: 'bg-surface-sunken text-text-muted border-border', icon: Info },
};

export function Notice({
  tone = 'info',
  title,
  children,
  action,
  icon,
  className,
}: {
  tone?: NoticeTone;
  title?: ReactNode;
  children?: ReactNode;
  action?: ReactNode;
  icon?: LucideIcon;
  className?: string;
}) {
  const style = noticeStyles[tone];
  const Icon = icon ?? style.icon;
  return (
    <div
      role={tone === 'danger' ? 'alert' : 'status'}
      className={cn('flex gap-3 rounded-lg border px-4 py-3', style.box, className)}
    >
      <Icon className="mt-0.5 size-[1.125rem] shrink-0" aria-hidden="true" />
      <div className="min-w-0 flex-1 text-body-sm">
        {title && <p className="font-semibold">{title}</p>}
        {children && <div className={cn(title && 'mt-0.5')}>{children}</div>}
      </div>
      {action && <div className="shrink-0 self-center">{action}</div>}
    </div>
  );
}

/**
 * Page-level honesty banner for designed pages whose backend does not exist yet.
 * `step` names the roadmap step (docs/ARCHITECTURE_PLAN.md §8) or phase that connects it.
 */
export function AvailabilityBanner({
  status = 'preview',
  step,
  phase,
  children,
}: {
  status?: 'preview' | 'planned' | 'limited';
  step?: number;
  phase?: number;
  children?: ReactNode;
}) {
  const { tx } = useLocale();
  const when =
    step !== undefined
      ? tx(
          L(
            `Connects in Step ${step} of the roadmap.`,
            `يُربط بالخادم في الخطوة ${step} من خارطة الطريق.`,
          ),
        )
      : phase !== undefined
        ? tx(L(`Planned for Phase ${phase}.`, `مخطط للمرحلة ${phase}.`))
        : '';
  if (status === 'planned') {
    return (
      <Notice tone="neutral" icon={Construction} title={tx(L('Planned feature', 'ميزة مخططة'))}>
        {children ??
          tx(
            L('This feature is specified but not built yet.', 'هذه الميزة موصوفة ولم تُبنَ بعد.'),
          )}{' '}
        {when}
      </Notice>
    );
  }
  if (status === 'limited') {
    return (
      <Notice tone="warning" title={tx(L('Limited', 'محدود'))}>
        {children} {when}
      </Notice>
    );
  }
  return (
    <Notice
      tone="info"
      icon={Eye}
      title={tx(L('Preview — not connected yet', 'معاينة — غير متصلة بعد'))}
    >
      {children ??
        tx(
          L(
            'This screen shows the final design. Figures marked Sample are illustrative, and actions that need the server are disabled.',
            'تعرض هذه الشاشة التصميم النهائي. الأرقام الموسومة «عيّنة» توضيحية، والإجراءات التي تحتاج الخادم معطّلة.',
          ),
        )}{' '}
      {when}
    </Notice>
  );
}

/** Shown after a form validates when its API does not exist yet — never a fake success. */
export function NotConnectedNotice({ step }: { step?: number }) {
  const { tx } = useLocale();
  return (
    <Notice tone="warning" title={tx(L('Not saved', 'لم يُحفظ'))}>
      {tx(
        L(
          'Your input is valid, but the server feature is not available yet, so nothing was saved.',
          'المدخلات صحيحة، لكن ميزة الخادم غير متاحة بعد، لذلك لم يُحفظ شيء.',
        ),
      )}
      {step !== undefined &&
        ` ${tx(L(`Available after Step ${step}.`, `متاح بعد الخطوة ${step}.`))}`}
    </Notice>
  );
}

/** Reason text for disabled server actions. */
export function useUnavailable() {
  const { tx } = useLocale();
  return (step: number) =>
    tx(L(`Available after Step ${step} is implemented`, `متاح بعد تنفيذ الخطوة ${step}`));
}

/* ───────────────────────── States ───────────────────────── */

export function EmptyState({
  icon: Icon = CircleSlash,
  title,
  body,
  actions,
  compact,
  framed = true,
}: {
  icon?: LucideIcon;
  title: string;
  body?: ReactNode;
  actions?: ReactNode;
  compact?: boolean;
  framed?: boolean;
}) {
  return (
    <div
      className={cn('flex flex-col items-center text-center', compact ? 'px-4 py-8' : 'px-6 py-14')}
    >
      {framed ? (
        <FrameCorners className="mb-4 p-4">
          <Icon className="size-7 text-primary" aria-hidden="true" />
        </FrameCorners>
      ) : (
        <Icon className="mb-3 size-6 text-text-subtle" aria-hidden="true" />
      )}
      <h2 className="text-h3 text-text">{title}</h2>
      {body && <div className="mt-1.5 max-w-md text-body-sm text-text-muted">{body}</div>}
      {actions && <div className="mt-4 flex flex-wrap justify-center gap-2">{actions}</div>}
    </div>
  );
}

export function ErrorState({
  title,
  body,
  onRetry,
  reference,
}: {
  title?: string;
  body?: ReactNode;
  onRetry?: () => void;
  reference?: string;
}) {
  const { tx } = useLocale();
  return (
    <div role="alert" className="flex flex-col items-center px-6 py-12 text-center">
      <XCircle className="mb-3 size-7 text-danger" aria-hidden="true" />
      <h2 className="text-h3 text-text">{title ?? tx(L('Something went wrong', 'حدث خطأ'))}</h2>
      <div className="mt-1.5 max-w-md text-body-sm text-text-muted">
        {body ??
          tx(
            L('Your data is safe. Try again in a moment.', 'بياناتك آمنة. حاول مرة أخرى بعد قليل.'),
          )}
      </div>
      {onRetry && (
        <Button className="mt-4" icon={RefreshCw} onClick={onRetry}>
          {tx(L('Try again', 'إعادة المحاولة'))}
        </Button>
      )}
      {reference && (
        <p className="mt-3 text-caption text-text-subtle">
          {tx(L('Reference', 'المرجع'))}: <code>{reference}</code>
        </p>
      )}
    </div>
  );
}

/** Shown in place of a page or region the current role cannot use (UX only — the API enforces). */
export function PermissionState({ roles, what }: { roles: Role[]; what?: string }) {
  const { tx } = useLocale();
  const { role } = useAccess();
  const names = roles.map((r) => tx(ROLE_LABELS[r]));
  return (
    <div className="flex flex-col items-center px-6 py-14 text-center">
      <span className="mb-4 inline-flex size-12 items-center justify-center rounded-full bg-surface-sunken">
        <Lock className="size-5 text-text-muted" aria-hidden="true" />
      </span>
      <h2 className="text-h3 text-text">
        {tx(L('You don’t have access to this', 'ليست لديك صلاحية الوصول'))}
      </h2>
      <p className="mt-1.5 max-w-md text-body-sm text-text-muted">
        {what && `${what} `}
        {tx(L('Requires', 'يتطلب'))}: {names.join(tx(L(' or ', ' أو ')))}.{' '}
        {tx(L('Your role', 'دورك'))}: {tx(ROLE_LABELS[role])}.{' '}
        {tx(
          L('Ask an organization Owner to change your role.', 'اطلب من مالك المؤسسة تغيير دورك.'),
        )}
      </p>
    </div>
  );
}

export function Skeleton({ className }: { className?: string }) {
  return <div className={cn('skeleton h-4', className)} aria-hidden="true" />;
}

/** Ledger-row skeleton: loading looks like the brand (BRAND_GUIDELINES §7). */
export function SkeletonRows({ rows = 6, label }: { rows?: number; label: string }) {
  return (
    <div role="status" aria-busy="true" aria-label={label} className="space-y-3 p-5">
      {Array.from({ length: rows }, (_, i) => (
        <div key={i} className="flex items-center gap-4">
          <Skeleton className="h-3 w-1/3" />
          <Skeleton className="h-3 w-1/6" />
          <Skeleton className={cn('h-3', i % 2 ? 'w-1/5' : 'w-1/4')} />
        </div>
      ))}
    </div>
  );
}
