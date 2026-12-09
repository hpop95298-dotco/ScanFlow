import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Monitor, Moon, Sun } from 'lucide-react';
import { applyTheme, readTheme, type ThemePreference } from '../lib/theme';

const OPTIONS: {
  value: ThemePreference;
  icon: typeof Sun;
  key: 'shell.themeLight' | 'shell.themeDark' | 'shell.themeSystem';
}[] = [
  { value: 'light', icon: Sun, key: 'shell.themeLight' },
  { value: 'dark', icon: Moon, key: 'shell.themeDark' },
  { value: 'system', icon: Monitor, key: 'shell.themeSystem' },
];

export function ThemeSwitcher() {
  const { t } = useTranslation();
  const [theme, setTheme] = useState<ThemePreference>(readTheme);

  return (
    <div
      role="radiogroup"
      aria-label={t('shell.theme')}
      className="flex rounded-md border border-line bg-surface p-0.5"
    >
      {OPTIONS.map(({ value, icon: Icon, key }) => (
        <button
          key={value}
          type="button"
          role="radio"
          aria-checked={theme === value}
          title={t(key)}
          onClick={() => {
            setTheme(value);
            applyTheme(value);
          }}
          className={`rounded p-1.5 ${theme === value ? 'bg-brand-soft text-brand' : 'text-fg-muted hover:text-fg'}`}
        >
          <Icon className="size-4" aria-hidden="true" />
          <span className="sr-only">{t(key)}</span>
        </button>
      ))}
    </div>
  );
}
