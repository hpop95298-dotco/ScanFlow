import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';
import { DEFAULT_LOCALE, directionOf, isLocale, type Locale } from '@scanflow/shared';
import { en } from './en';
import { ar } from './ar';
import { readPreference, writePreference } from '../lib/preferences';

const LOCALE_KEY = 'scanflow.locale';

function initialLocale(): Locale {
  const saved = readPreference(LOCALE_KEY);
  if (isLocale(saved)) return saved;
  const browser = typeof navigator !== 'undefined' ? navigator.language.slice(0, 2) : '';
  return isLocale(browser) ? browser : DEFAULT_LOCALE;
}

/** Keeps <html lang/dir> in sync so the whole layout mirrors for RTL. */
export function applyDocumentLocale(locale: Locale): void {
  document.documentElement.lang = locale;
  document.documentElement.dir = directionOf(locale);
}

export async function setLocale(locale: Locale): Promise<void> {
  await i18n.changeLanguage(locale);
  applyDocumentLocale(locale);
  writePreference(LOCALE_KEY, locale);
}

const locale = initialLocale();

void i18n.use(initReactI18next).init({
  resources: { en: { translation: en }, ar: { translation: ar } },
  lng: locale,
  fallbackLng: DEFAULT_LOCALE,
  interpolation: { escapeValue: false }, // React already escapes output
  initAsync: false,
});

applyDocumentLocale(locale);

export { i18n };
