import type { Locale } from '@scanflow/shared';

/**
 * All number/date formatting goes through Intl (DESIGN_SYSTEM §6.3).
 * Digits default to Latin in both languages; organizations may opt into Arabic-Indic digits.
 */
export type Numerals = 'latn' | 'arab';

function tag(locale: Locale, numerals: Numerals = 'latn'): string {
  return locale === 'ar' ? `ar-EG-u-nu-${numerals}` : 'en-GB';
}

export function formatNumber(
  value: number,
  locale: Locale,
  options: Intl.NumberFormatOptions = {},
  numerals?: Numerals,
): string {
  return new Intl.NumberFormat(tag(locale, numerals), options).format(value);
}

export function formatCurrency(value: number, locale: Locale, currency = 'EGP'): string {
  return formatNumber(value, locale, { style: 'currency', currency, maximumFractionDigits: 0 });
}

export function formatPercent(value: number, locale: Locale, digits = 1): string {
  return formatNumber(value, locale, {
    style: 'percent',
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
  });
}

export function formatDate(
  value: Date | string,
  locale: Locale,
  options: Intl.DateTimeFormatOptions = { day: 'numeric', month: 'short', year: 'numeric' },
): string {
  return new Intl.DateTimeFormat(tag(locale), options).format(new Date(value));
}

export function formatDateTime(value: Date | string, locale: Locale): string {
  return formatDate(value, locale, {
    day: 'numeric',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
  });
}

export function formatTime(value: Date | string, locale: Locale): string {
  return formatDate(value, locale, {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hourCycle: 'h23',
  });
}

export function formatRelativeDays(days: number, locale: Locale): string {
  return new Intl.RelativeTimeFormat(tag(locale), { numeric: 'auto' }).format(days, 'day');
}
