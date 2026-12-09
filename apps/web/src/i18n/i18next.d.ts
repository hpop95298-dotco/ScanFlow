import 'i18next';
import type { TranslationShape } from './en';

// Type-safe translation keys: `t('nav.dashboard')` is checked at compile time.
declare module 'i18next' {
  interface CustomTypeOptions {
    defaultNS: 'translation';
    resources: { translation: TranslationShape };
  }
}
