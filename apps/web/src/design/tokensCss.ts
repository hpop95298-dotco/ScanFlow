/**
 * Renders docs/design/DESIGN_TOKENS.json into the CSS consumed by the app (src/styles/tokens.css).
 * Pure function: used by scripts/build-tokens.ts (writes the file) and by tokens.test.ts
 * (fails if the committed CSS is out of date).
 */

type Scale = Record<string, { $value?: string } | string | number | undefined>;

export interface DesignTokens {
  color: Record<string, Scale | Record<string, Scale>>;
  theme: { light: Record<string, string>; dark: Record<string, string> };
  typography: {
    fontFamily: Record<'latin' | 'arabic' | 'mono', { $value: string[] }>;
    scale: Record<
      string,
      { size: number; lineHeight: number; lineHeightAr: number; weight: number; tracking: number }
    >;
    numerals: { featureSettings: string };
  };
  radius: Record<string, number | string>;
  shadow: { light: Record<string, string>; dark: Record<string, string> };
  motion: { duration: Record<string, number>; easing: Record<string, string> };
  layout: {
    sidebar: number;
    sidebarCollapsed: number;
    header: number;
    contentMax: number;
    readingMax: number;
  };
  density: Record<string, number | string>;
}

const rem = (px: number) => `${Math.round((px / 16) * 10000) / 10000}rem`;
const isMeta = (key: string) => key.startsWith('$');
const fontStack = (fonts: string[]) =>
  fonts.map((f) => (/^[a-z-]+$/.test(f) ? f : `'${f}'`)).join(', ');

function paletteVars(tokens: DesignTokens): string[] {
  const lines: string[] = [];
  for (const [family, scale] of Object.entries(tokens.color)) {
    if (isMeta(family) || family === 'chart') continue;
    for (const [step, token] of Object.entries(scale as Scale)) {
      if (isMeta(step) || typeof token !== 'object' || !token?.$value) continue;
      lines.push(`  --sf-${family}-${step}: ${token.$value};`);
    }
  }
  return lines;
}

function chartVars(tokens: DesignTokens, mode: 'light' | 'dark'): string[] {
  const chart = (tokens.color.chart as Record<string, Scale>)[mode]!;
  return Object.entries(chart)
    .filter(([k]) => !isMeta(k))
    .map(([k, v]) => `  --sf-chart-${k}: ${(v as { $value: string }).$value};`);
}

function themeVars(tokens: DesignTokens, mode: 'light' | 'dark'): string[] {
  return [
    ...Object.entries(tokens.theme[mode]).map(([role, value]) => `  --sf-${role}: ${value};`),
    ...Object.entries(tokens.shadow[mode]).map(([k, v]) => `  --sf-shadow-${k}: ${v};`),
    ...chartVars(tokens, mode),
    `  color-scheme: ${mode};`,
  ];
}

export function renderTokensCss(tokens: DesignTokens): string {
  const { typography: type } = tokens;
  const scale = Object.entries(type.scale).filter(([k]) => !isMeta(k));
  const radius = Object.entries(tokens.radius).filter(([k]) => !isMeta(k));
  const roles = Object.keys(tokens.theme.light);

  const out: string[] = [
    '/*',
    ' * GENERATED from docs/design/DESIGN_TOKENS.json by apps/web/scripts/build-tokens.ts.',
    ' * Do not edit by hand: change the JSON and run `pnpm --filter @scanflow/web tokens`.',
    ' */',
    '',
    ':root {',
    ...paletteVars(tokens),
    `  --sf-font-latin: ${fontStack(type.fontFamily.latin.$value)};`,
    `  --sf-font-arabic: ${fontStack(type.fontFamily.arabic.$value)};`,
    `  --sf-font-mono: ${fontStack(type.fontFamily.mono.$value)};`,
    '  --sf-font-sans: var(--sf-font-latin);',
    `  --sf-numerals: ${type.numerals.featureSettings};`,
    ...scale.map(([name, s]) => `  --sf-lh-${name}: ${rem(s.lineHeight)};`),
    ...scale.map(([name, s]) => `  --sf-tracking-${name}: ${s.tracking}em;`),
    ...Object.entries(tokens.motion.duration).map(([k, v]) => `  --sf-duration-${k}: ${v}ms;`),
    ...Object.entries(tokens.motion.easing).map(([k, v]) => `  --sf-ease-${k}: ${v};`),
    `  --sf-sidebar: ${rem(tokens.layout.sidebar)};`,
    `  --sf-sidebar-collapsed: ${rem(tokens.layout.sidebarCollapsed)};`,
    `  --sf-header: ${rem(tokens.layout.header)};`,
    `  --sf-content-max: ${rem(tokens.layout.contentMax)};`,
    `  --sf-reading-max: ${rem(tokens.layout.readingMax)};`,
    ...Object.entries(tokens.density)
      .filter(([k]) => !isMeta(k))
      .map(([k, v]) => `  --sf-density-${k}: ${rem(Number(v))};`),
    ...themeVars(tokens, 'light'),
    '}',
    '',
    ":root[data-theme='dark'] {",
    ...themeVars(tokens, 'dark'),
    '}',
    '',
    '@media (prefers-color-scheme: dark) {',
    "  :root:not([data-theme='light']) {",
    ...themeVars(tokens, 'dark').map((l) => `  ${l}`),
    '  }',
    '}',
    '',
    "html[lang='ar'] {",
    '  --sf-font-sans: var(--sf-font-arabic);',
    ...scale.map(([name, s]) => `  --sf-lh-${name}: ${rem(s.lineHeightAr)};`),
    /* Arabic is never letter-spaced: tracking breaks the joined script. */
    ...scale.map(([name]) => `  --sf-tracking-${name}: 0em;`),
    '}',
    '',
    '/* Tailwind theme: semantic tokens only. Default palettes, sizes, radii and shadows are removed. */',
    '@theme inline {',
    '  --color-*: initial;',
    // Absolute white/black stay available for content on fixed dark brand surfaces and for
    // barcode/label backgrounds that must stay white in every theme.
    '  --color-white: white;',
    '  --color-black: black;',
    ...roles.map((role) => `  --color-${role}: var(--sf-${role});`),
    '  --color-brand-ink: var(--sf-brand-ink);',
    ...[1, 2, 3, 4, 5, 6].map((n) => `  --color-chart-${n}: var(--sf-chart-${n});`),
    '  --font-sans: var(--sf-font-sans);',
    '  --font-mono: var(--sf-font-mono);',
    '  --text-*: initial;',
    ...scale.flatMap(([name, s]) => [
      `  --text-${name}: ${rem(s.size)};`,
      `  --text-${name}--line-height: var(--sf-lh-${name});`,
      `  --text-${name}--font-weight: ${s.weight};`,
      `  --text-${name}--letter-spacing: var(--sf-tracking-${name});`,
    ]),
    '  --radius-*: initial;',
    ...radius.map(([k, v]) => `  --radius-${k}: ${Number(v) >= 9999 ? '9999px' : rem(Number(v))};`),
    '  --shadow-*: initial;',
    ...Object.keys(tokens.shadow.light).map((k) => `  --shadow-${k}: var(--sf-shadow-${k});`),
    ...Object.keys(tokens.motion.easing).map((k) => `  --ease-${k}: var(--sf-ease-${k});`),
    '}',
    '',
  ];
  return out.join('\n');
}
