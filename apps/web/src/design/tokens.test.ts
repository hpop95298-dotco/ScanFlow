import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { renderTokensCss, type DesignTokens } from './tokensCss';

const repo = join(__dirname, '..', '..', '..', '..');
const tokens = JSON.parse(
  readFileSync(join(repo, 'docs', 'design', 'DESIGN_TOKENS.json'), 'utf8'),
) as DesignTokens;

/** WCAG 2.x relative luminance / contrast ratio. */
function luminance(hex: string): number {
  const [r, g, b] = [1, 3, 5].map((i) => {
    const c = parseInt(hex.slice(i, i + 2), 16) / 255;
    return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r! + 0.7152 * g! + 0.0722 * b!;
}
function contrast(a: string, b: string): number {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi! + 0.05) / (lo! + 0.05);
}

/** [foreground role, background role] pairs used for text: WCAG 1.4.3 AA needs 4.5:1. */
const TEXT_PAIRS: [string, string][] = [
  ['text', 'bg'],
  ['text', 'surface'],
  ['text', 'surface-sunken'],
  ['text-muted', 'surface'],
  ['text-muted', 'bg'],
  ['text-muted', 'surface-sunken'],
  ['text-subtle', 'surface'],
  ['text-subtle', 'bg'],
  ['primary', 'surface'],
  ['primary', 'bg'],
  ['on-primary', 'primary'],
  ['on-primary', 'primary-hover'],
  ['on-primary', 'danger'],
  ['on-primary', 'success'],
  ['primary-soft-fg', 'primary-soft'],
  ['primary-soft-fg', 'surface-selected'],
  ['accent', 'surface'],
  ['accent-soft-fg', 'accent-soft'],
  ['success', 'surface'],
  ['success-soft-fg', 'success-soft'],
  ['warning', 'surface'],
  ['warning-soft-fg', 'warning-soft'],
  ['danger', 'surface'],
  ['danger-soft-fg', 'danger-soft'],
  ['info', 'surface'],
  ['info', 'info-soft'],
  ['text-inverse', 'surface-inverse'],
  ['console-chrome-fg', 'console-chrome'],
  ['console-chrome-muted', 'console-chrome'],
  ['console-chrome-fg', 'console-chrome-active'],
];

/** Non-text UI (input borders, focus ring, solid status marks): WCAG 1.4.11 needs 3:1. */
const UI_PAIRS: [string, string][] = [
  ['border-input', 'surface'],
  ['focus', 'surface'],
  ['focus', 'bg'],
  ['success-solid', 'surface'],
  ['warning', 'surface'],
  ['danger-solid', 'surface'],
  ['primary', 'surface'],
];

describe('design tokens', () => {
  it('src/styles/tokens.css is generated from DESIGN_TOKENS.json (run `pnpm --filter @scanflow/web tokens`)', () => {
    const committed = readFileSync(join(__dirname, '..', 'styles', 'tokens.css'), 'utf8');
    expect(committed).toBe(renderTokensCss(tokens));
  });

  it('light and dark themes define exactly the same roles', () => {
    expect(Object.keys(tokens.theme.dark).sort()).toEqual(Object.keys(tokens.theme.light).sort());
  });

  for (const mode of ['light', 'dark'] as const) {
    const theme = tokens.theme[mode];
    it.each(TEXT_PAIRS)(`${mode}: text %s on %s meets 4.5:1`, (fg, bg) => {
      expect(contrast(theme[fg]!, theme[bg]!)).toBeGreaterThanOrEqual(4.5);
    });
    it.each(UI_PAIRS)(`${mode}: UI %s on %s meets 3:1`, (fg, bg) => {
      expect(contrast(theme[fg]!, theme[bg]!)).toBeGreaterThanOrEqual(3);
    });
  }
});
