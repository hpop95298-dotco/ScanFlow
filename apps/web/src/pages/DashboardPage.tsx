import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { CheckCircle2, CircleDashed, XCircle } from 'lucide-react';
import type { Readiness } from '@scanflow/shared';
import { fetchReadiness } from '../lib/api';
import { StatusBadge, type FeatureStatus } from '../components/StatusBadge';
import { PageHeader } from '../components/PageHeader';

type HealthState =
  { kind: 'loading' } | { kind: 'unreachable' } | { kind: 'loaded'; readiness: Readiness };

/** Roadmap status — updated by hand as each step is implemented AND tested. */
const ROADMAP: { key: `s${number}`; status: FeatureStatus }[] = [
  { key: 's0', status: 'implemented' },
  { key: 's1', status: 'planned' },
  { key: 's2', status: 'planned' },
  { key: 's3', status: 'planned' },
  { key: 's4', status: 'planned' },
  { key: 's5', status: 'planned' },
  { key: 's6', status: 'planned' },
  { key: 's7', status: 'planned' },
  { key: 's8', status: 'planned' },
  { key: 's9', status: 'planned' },
];

function StatusRow({ label, up, detail }: { label: string; up: boolean | null; detail: string }) {
  const Icon = up === null ? CircleDashed : up ? CheckCircle2 : XCircle;
  const color = up === null ? 'text-fg-muted' : up ? 'text-success' : 'text-danger';
  return (
    <div className="flex items-center justify-between gap-4 py-3">
      <span className="text-sm font-medium">{label}</span>
      <span className={`flex items-center gap-1.5 text-sm ${color}`}>
        <Icon className="size-4" aria-hidden="true" />
        {detail}
      </span>
    </div>
  );
}

export function DashboardPage() {
  const { t } = useTranslation();
  const [health, setHealth] = useState<HealthState>({ kind: 'loading' });

  useEffect(() => {
    const controller = new AbortController();
    fetchReadiness(controller.signal)
      .then((readiness) => setHealth({ kind: 'loaded', readiness }))
      .catch((error: unknown) => {
        if (error instanceof DOMException && error.name === 'AbortError') return;
        setHealth({ kind: 'unreachable' });
      });
    return () => controller.abort();
  }, []);

  const apiUp = health.kind === 'loading' ? null : health.kind === 'loaded';
  const db = health.kind === 'loaded' ? health.readiness.checks.database : undefined;
  const dbUp = health.kind === 'loading' ? null : db?.status === 'up';

  return (
    <div className="space-y-6">
      <PageHeader title={t('dashboard.title')} subtitle={t('dashboard.subtitle')} />

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,2fr)]">
        <section
          className="rounded-xl border border-line bg-surface p-5"
          aria-labelledby="sys-status"
        >
          <h2 id="sys-status" className="text-sm font-semibold">
            {t('dashboard.systemStatus')}
          </h2>
          <div className="mt-2 divide-y divide-line">
            <StatusRow
              label={t('dashboard.api')}
              up={apiUp}
              detail={
                apiUp === null
                  ? t('dashboard.checking')
                  : apiUp
                    ? t('dashboard.up')
                    : t('dashboard.down')
              }
            />
            <StatusRow
              label={t('dashboard.database')}
              up={dbUp}
              detail={
                dbUp === null
                  ? t('dashboard.checking')
                  : dbUp
                    ? `${t('dashboard.up')} · ${t('dashboard.latency', { ms: db?.latencyMs ?? 0 })}`
                    : t('dashboard.down')
              }
            />
          </div>
          {health.kind === 'unreachable' && (
            <p className="mt-3 rounded-md bg-danger-soft px-3 py-2 text-xs text-danger">
              {t('dashboard.unreachable')}
            </p>
          )}
        </section>

        <section className="rounded-xl border border-line bg-surface p-5" aria-labelledby="roadmap">
          <h2 id="roadmap" className="text-sm font-semibold">
            {t('dashboard.roadmap')}
          </h2>
          <p className="mt-1 text-xs text-fg-muted">{t('dashboard.roadmapNote')}</p>
          <ol className="mt-3 divide-y divide-line">
            {ROADMAP.map(({ key, status }, index) => (
              <li key={key} className="flex items-start gap-3 py-2.5">
                <span className="mt-0.5 w-5 shrink-0 text-xs font-semibold tabular-nums text-fg-muted">
                  {index}
                </span>
                <span className="flex-1 text-sm">
                  {t(`dashboard.steps.${key}` as 'dashboard.steps.s0')}
                </span>
                <StatusBadge status={status} />
              </li>
            ))}
          </ol>
        </section>
      </div>
    </div>
  );
}
