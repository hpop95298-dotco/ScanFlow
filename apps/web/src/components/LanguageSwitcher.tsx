import { useTranslation } from 'react-i18next';
import { Languages } from 'lucide-react';
import { isLocale, type Locale } from '@scanflow/shared';
import { setLocale } from '../i18n';
import { cn } from '../lib/cn';

const LABELS: Record<Locale, string> = { en: 'English', ar: 'العربية' };

/** Native select: robust on every platform; accessible name "Language" / "اللغة". */
export function LanguageSwitcher({ tone = 'default' }: { tone?: 'default' | 'console' }) {
  const { t, i18n } = useTranslation();
  const current = isLocale(i18n.language) ? i18n.language : 'en';
  return (
    <label
      className={cn(
        'relative flex h-9 items-center gap-1.5 rounded-md px-2 text-body-sm',
        tone === 'console'
          ? 'text-console-chrome-muted hover:bg-console-chrome-hover'
          : 'text-text-muted hover:bg-surface-hover',
      )}
    >
      <Languages className="size-4 shrink-0" aria-hidden="true" />
      <span className="sr-only">{t('shell.language')}</span>
      <select
        className={cn(
          'cursor-pointer appearance-none bg-transparent pe-1 text-body-sm font-medium outline-none',
          tone === 'console' ? 'text-console-chrome-fg' : 'text-text',
        )}
        value={current}
        onChange={(event) => {
          const next = event.target.value;
          if (isLocale(next)) void setLocale(next);
        }}
      >
        {(Object.keys(LABELS) as Locale[]).map((locale) => (
          <option key={locale} value={locale} lang={locale} className="bg-surface text-text">
            {LABELS[locale]}
          </option>
        ))}
      </select>
    </label>
  );
}
