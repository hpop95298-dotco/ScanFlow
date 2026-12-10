import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { BarChart3, ClipboardCheck, Lightbulb, ScanLine, TrendingUp } from 'lucide-react';
import { PROJECT_CREDITS, isLocale, type LocalizedText } from '@scanflow/shared';
import { BrandLogo } from '../brand/BrandMark';
import { L, useLocale } from '../lib/locale';
import { Card } from '../ui/display';
import { PageHeader } from '../ui/feedback';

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
      <dt className="text-body-sm text-text-muted">{label}</dt>
      <dd className="text-body-sm font-medium text-text">{children}</dd>
    </div>
  );
}

/**
 * About & Credits — required page. All attribution comes from PROJECT_CREDITS
 * (packages/shared/src/credits.ts); nothing here is hard-coded or invented.
 */
export function AboutCreditsPage() {
  const { t, i18n } = useTranslation();
  const { tx } = useLocale();
  const locale = isLocale(i18n.language) ? i18n.language : 'en';
  const credits = PROJECT_CREDITS;

  /** In Arabic, show the translation plus the official English wording. */
  const bilingual = (text: LocalizedText) =>
    locale === 'en' ? (
      text.en
    ) : (
      <>
        <span>{text[locale]}</span>
        <span className="mt-0.5 block text-caption font-normal text-text-muted">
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
      <span className="font-normal italic text-text-muted">{t('credits.pending')}</span>
    ) : (
      value
    );

  return (
    <div className="mx-auto max-w-[var(--sf-content-max)] space-y-6 px-4 py-10 sm:px-6 lg:px-8">
      <PageHeader
        title={t('credits.title')}
        description={tx(
          L(
            'Why this product exists, the principles it is built on, and the people it belongs to.',
            'لماذا وُجد هذا المنتج، والمبادئ التي بُني عليها، ولمن ينتمي.',
          ),
        )}
      />

      <section className="grid gap-4 md:grid-cols-3" aria-label={tx(L('Principles', 'المبادئ'))}>
        {(
          [
            [
              L('Truth over decoration', 'الحقيقة قبل الزينة'),
              L(
                'Every number has a source and a status. Nothing pretends to be live when it is not.',
                'لكل رقم مصدر وحالة. لا شيء يدّعي أنه مباشر وهو ليس كذلك.',
              ),
            ],
            [
              L('One system, every sector', 'نظام واحد لكل القطاعات'),
              L(
                'Pharmacies, restaurants, universities and factories share one engine with their own vocabulary.',
                'الصيدليات والمطاعم والجامعات والمصانع تتشارك محركًا واحدًا بمفرداتها الخاصة.',
              ),
            ],
            [
              L('Arabic and English as equals', 'العربية والإنجليزية على قدم المساواة'),
              L(
                'Both directions are designed and tested; neither is an afterthought.',
                'الاتجاهان مصممان ومختبران؛ لا أحدهما فكرة لاحقة.',
              ),
            ],
          ] as const
        ).map(([title, body]) => (
          <Card key={title.en} className="p-5">
            <h2 className="text-h3 text-text">{tx(title)}</h2>
            <p className="mt-1.5 text-body-sm text-text-muted">{tx(body)}</p>
          </Card>
        ))}
      </section>

      <Card className="p-6">
        <BrandLogo />
        <p className="mt-2 text-caption text-text-muted" dir="ltr">
          {credits.tagline.en}
        </p>
        <dl className="mt-4 divide-y divide-line">
          <Row label={t('credits.projectName')}>
            <span dir="ltr">{credits.projectName}</span>
          </Row>
          <Row label={t('credits.category')}>{bilingual(credits.officialCategory)}</Row>
          <Row label={t('credits.tagline')}>{bilingual(credits.tagline)}</Row>
          <Row label={t('credits.concept')}>{bilingual(credits.conceptAndDirection)}</Row>
          <Row label={t('credits.contributors')}>
            {credits.contributors.length === 0 ? (
              <span className="font-normal italic text-text-muted">
                {t('credits.contributorsPending')}
              </span>
            ) : (
              <ul className="space-y-1">
                {credits.contributors.map((person) => (
                  <li key={person.name}>
                    {person.name} — <span className="text-text-muted">{person.role[locale]}</span>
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
          <p className="mt-4 text-caption text-text-muted">{t('credits.translationNote')}</p>
        )}
      </Card>

      <Card className="p-6" aria-labelledby="pillars">
        <h2 id="pillars" className="text-h3 text-text">
          {t('credits.pillarsTitle')}
        </h2>
        <ul className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
          {PILLARS.map(({ key, icon: Icon }) => (
            <li key={key} className="rounded-lg bg-surface-sunken p-4">
              <Icon className="size-5 text-primary" aria-hidden="true" />
              <div className="mt-2 text-body-sm font-semibold text-text">
                {t(`credits.pillarNames.${key}`)}
              </div>
              <p className="mt-1 text-caption text-text-muted">{t(`credits.pillars.${key}`)}</p>
            </li>
          ))}
        </ul>
      </Card>

      <p className="text-caption text-text-muted">{t('credits.attributionPolicy')}</p>
    </div>
  );
}
