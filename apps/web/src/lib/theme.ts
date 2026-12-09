import { readPreference, writePreference } from './preferences';

export type ThemePreference = 'light' | 'dark' | 'system';
const THEME_KEY = 'scanflow.theme';

export function readTheme(): ThemePreference {
  const saved = readPreference(THEME_KEY);
  return saved === 'light' || saved === 'dark' ? saved : 'system';
}

export function applyTheme(theme: ThemePreference): void {
  if (theme === 'system') {
    delete document.documentElement.dataset.theme;
  } else {
    document.documentElement.dataset.theme = theme;
  }
  writePreference(THEME_KEY, theme);
}
