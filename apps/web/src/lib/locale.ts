import { useTranslation } from 'react-i18next';
import { isLocale, type Locale, type LocalizedText } from '@scanflow/shared';

/**
 * Current locale plus a picker for co-located bilingual copy.
 * Page-specific copy is written next to the page as `{ en, ar }` pairs (both required by the
 * type), while shared UI strings live in src/i18n. Arabic copy is written for Arabic readers,
 * not machine-mirrored (DESIGN_SYSTEM §6.4).
 */
export function useLocale(): {
  locale: Locale;
  tx: (text: LocalizedText) => string;
  dir: 'ltr' | 'rtl';
} {
  const { i18n } = useTranslation();
  const locale: Locale = isLocale(i18n.language) ? i18n.language : 'en';
  return { locale, tx: (text) => text[locale], dir: locale === 'ar' ? 'rtl' : 'ltr' };
}

/** Shorthand for writing bilingual copy. */
export const L = (en: string, ar: string): LocalizedText => ({ en, ar });
