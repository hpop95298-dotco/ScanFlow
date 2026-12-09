import { Link } from 'react-router';
import { useTranslation } from 'react-i18next';
import { Construction } from 'lucide-react';
import type { NavItem } from '../app/navigation';
import { PageHeader } from '../components/PageHeader';
import { StatusBadge } from '../components/StatusBadge';

/** Honest placeholder for modules that are not built yet — no fake data, no fake UI. */
export function PlannedModulePage({ item }: { item: NavItem }) {
  const { t } = useTranslation();
  const name = t(item.labelKey);
  return (
    <div className="space-y-6">
      <PageHeader title={name} actions={<StatusBadge status="planned" />} />
      <div className="flex flex-col items-center rounded-xl border border-dashed border-line bg-surface px-6 py-16 text-center">
        <Construction className="size-10 text-fg-muted" aria-hidden="true" />
        <p className="mt-4 max-w-md text-sm text-fg-muted">
          {t('placeholder.body', { step: item.plannedStep })}
        </p>
        <Link to="/" className="mt-6 text-sm font-medium text-brand hover:text-brand-hover">
          {t('placeholder.back')}
        </Link>
      </div>
    </div>
  );
}
