import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { BarChart3, ClipboardCheck, Lightbulb, ScanLine, TrendingUp } from 'lucide-react';
import { PROJECT_CREDITS, isLocale, type LocalizedText } from '@scanflow/shared';
import { Logo } from '../components/Logo';
import { PageHeader } from '../components/PageHeader';

const PILLARS = [
  { key: 'scan', icon: ScanLine },
  { key: 'verify', icon: ClipboardCheck },
  { key: 'analyze', icon: BarChart3 },
  { key: 'predict', icon: TrendingUp },
  { key: 'optimize', icon: Lightbulb },
] as const;

function Row({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="grid gap-1 py-3 sm:grid-cols-[14rem_1fr] sm:gap-4">
      <dt className="text-sm text-fg-muted">{label}</dt>
      <dd className="text-sm font-medium">{children}</dd>
    </div>
  );
}

/**
 * About & Credits — required page. All attribution comes from PROJECT_CREDITS
 * (packages/shared/src/credits.ts); nothing here is hard-coded or invented.
 */
export function AboutCreditsPage() {
  const { t, i18n } = useTranslation();
  const locale = isLocale(i18n.language) ? i18n.language : 'en';
  const credits = PROJECT_CREDITS;

  /** In Arabic, show the translation plus the official English wording. */
  const bilingual = (text: LocalizedText) =>
    locale === 'en' ? (
      text.en
    ) : (
      <>
        <span>{text[locale]}</span>
        <span className="mt-0.5 block text-xs font-normal text-fg-muted">
          {t('credits.officialWording')}:{' '}
          {/* Isolate the English original so it keeps LTR order inside RTL text. */}
          <bdi dir="ltr" lang="en" data-testid="official-wording">
            {text.en}
          </bdi>
        </span>
      </>
    );

  const pendingValue = (value: string | number | null) =>
    value === null ? (
      <span className="font-normal italic text-fg-muted">{t('credits.pending')}</span>
    ) : (
      value
    );

  return (
    <div className="space-y-6">
      <PageHeader title={t('credits.title')} />

      <section className="rounded-xl border border-line bg-surface p-6">
        <Logo withTagline />
        <dl className="mt-4 divide-y divide-line">
          <Row label={t('credits.projectName')}>
            <span dir="ltr">{credits.projectName}</span>
          </Row>
          <Row label={t('credits.category')}>{bilingual(credits.officialCategory)}</Row>
          <Row label={t('credits.tagline')}>{bilingual(credits.tagline)}</Row>
          <Row label={t('credits.concept')}>{bilingual(credits.conceptAndDirection)}</Row>
          <Row label={t('credits.contributors')}>
            {credits.contributors.length === 0 ? (
              <span className="font-normal italic text-fg-muted">
                {t('credits.contributorsPending')}
              </span>
            ) : (
              <ul className="space-y-1">
                {credits.contributors.map((person) => (
                  <li key={person.name}>
                    {person.name} — <span className="text-fg-muted">{person.role[locale]}</span>
                  </li>
                ))}
              </ul>
            )}
          </Row>
          <Row label={t('credits.teamSize')}>{pendingValue(credits.pending.teamSize)}</Row>
          <Row label={t('credits.institution')}>{pendingValue(credits.pending.institution)}</Row>
          <Row label={t('credits.milestones')}>{pendingValue(credits.pending.milestones)}</Row>
        </dl>
        {locale !== 'en' && (
          <p className="mt-4 text-xs text-fg-muted">{t('credits.translationNote')}</p>
        )}
      </section>

      <section className="rounded-xl border border-line bg-surface p-6" aria-labelledby="pillars">
        <h2 id="pillars" className="text-sm font-semibold">
          {t('credits.pillarsTitle')}
        </h2>
        <ul className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
          {PILLARS.map(({ key, icon: Icon }) => (
            <li key={key} className="rounded-lg bg-surface-muted p-4">
              <Icon className="size-5 text-brand" aria-hidden="true" />
              <div className="mt-2 text-sm font-semibold uppercase tracking-wide">
                {t(`credits.pillarNames.${key}`)}
              </div>
              <p className="mt-1 text-xs text-fg-muted">{t(`credits.pillars.${key}`)}</p>
            </li>
          ))}
        </ul>
      </section>

      <p className="text-xs text-fg-muted">{t('credits.attributionPolicy')}</p>
    </div>
  );
}
