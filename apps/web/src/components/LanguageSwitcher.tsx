import { useTranslation } from 'react-i18next';
import { Languages } from 'lucide-react';
import { isLocale, type Locale } from '@scanflow/shared';
import { setLocale } from '../i18n';

const LABELS: Record<Locale, string> = { en: 'English', ar: 'العربية' };

export function LanguageSwitcher() {
  const { t, i18n } = useTranslation();
  const current = isLocale(i18n.language) ? i18n.language : 'en';

  return (
    <label className="flex items-center gap-1.5 text-sm text-fg-muted">
      <Languages className="hidden size-4 sm:block" aria-hidden="true" />
      <span className="sr-only">{t('shell.language')}</span>
      <select
        className="rounded-md border border-line bg-surface px-2 py-1 text-sm text-fg"
        value={current}
        onChange={(event) => {
          const next = event.target.value;
          if (isLocale(next)) void setLocale(next);
        }}
      >
        {(Object.keys(LABELS) as Locale[]).map((locale) => (
          <option key={locale} value={locale} lang={locale}>
            {LABELS[locale]}
          </option>
        ))}
      </select>
    </label>
  );
}
