import { describe, expect, it } from 'vitest';
import { directionOf, isLocale } from './i18n';

describe('i18n helpers', () => {
  it('maps Arabic to RTL and English to LTR', () => {
    expect(directionOf('ar')).toBe('rtl');
    expect(directionOf('en')).toBe('ltr');
  });

  it('validates locale values', () => {
    expect(isLocale('en')).toBe(true);
    expect(isLocale('ar')).toBe(true);
    expect(isLocale('fr')).toBe(false);
    expect(isLocale(undefined)).toBe(false);
  });
});
