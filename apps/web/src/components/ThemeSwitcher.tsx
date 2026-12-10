import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Monitor, Moon, Sun } from 'lucide-react';
import { RadioGroup } from 'radix-ui';
import { applyTheme, readTheme, type ThemePreference } from '../lib/theme';
import { cn } from '../lib/cn';

const OPTIONS: {
  value: ThemePreference;
  icon: typeof Sun;
  key: 'shell.themeLight' | 'shell.themeDark' | 'shell.themeSystem';
}[] = [
  { value: 'light', icon: Sun, key: 'shell.themeLight' },
  { value: 'dark', icon: Moon, key: 'shell.themeDark' },
  { value: 'system', icon: Monitor, key: 'shell.themeSystem' },
];

export function ThemeSwitcher({ tone = 'default' }: { tone?: 'default' | 'console' }) {
  const { t } = useTranslation();
  const [theme, setTheme] = useState<ThemePreference>(readTheme);
  return (
    <RadioGroup.Root
      aria-label={t('shell.theme')}
      orientation="horizontal"
      value={theme}
      onValueChange={(value) => {
        const next = value as ThemePreference;
        setTheme(next);
        applyTheme(next);
      }}
      className={cn(
        'flex rounded-md p-0.5',
        tone === 'console' ? 'bg-console-chrome-hover' : 'border border-border bg-surface-sunken',
      )}
    >
      {OPTIONS.map(({ value, icon: Icon, key }) => (
        <RadioGroup.Item
          key={value}
          value={value}
          title={t(key)}
          className={cn(
            'inline-flex size-7 items-center justify-center rounded-sm transition-colors',
            tone === 'console'
              ? 'text-console-chrome-muted hover:text-console-chrome-fg data-[state=checked]:bg-console-chrome-active data-[state=checked]:text-console-chrome-fg'
              : 'text-text-subtle hover:text-text data-[state=checked]:bg-surface data-[state=checked]:text-text data-[state=checked]:shadow-xs',
          )}
        >
          <Icon className="size-4" aria-hidden="true" />
          <span className="sr-only">{t(key)}</span>
        </RadioGroup.Item>
      ))}
    </RadioGroup.Root>
  );
}
