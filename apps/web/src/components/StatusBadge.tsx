import { useTranslation } from 'react-i18next';

export type FeatureStatus = 'implemented' | 'limited' | 'simulated' | 'planned' | 'inProgress';

const styles: Record<FeatureStatus, string> = {
  implemented: 'bg-success-soft text-success',
  limited: 'bg-warning-soft text-warning',
  simulated: 'bg-danger-soft text-danger',
  planned: 'bg-surface-muted text-fg-muted',
  inProgress: 'bg-brand-soft text-brand',
};

/** Every feature shown in the UI declares honestly whether it is real, limited, simulated or planned. */
export function StatusBadge({ status }: { status: FeatureStatus }) {
  const { t } = useTranslation();
  return (
    <span
      className={`inline-flex shrink-0 items-center rounded-full px-2.5 py-0.5 text-xs font-medium ${styles[status]}`}
    >
      {t(`status.${status}`)}
    </span>
  );
}
