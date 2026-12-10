/**
 * Writes the static brand SVGs in apps/web/public/brand/ (and the favicon) from
 * src/brand/geometry.ts. Run with Node 22.18+ (native TypeScript type stripping):
 *
 *   node apps/web/scripts/generate-brand-assets.ts          # write files
 *   node apps/web/scripts/generate-brand-assets.ts --check  # fail if files are out of date
 */
import { mkdirSync, readFileSync, writeFileSync, existsSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  BRAND_COLORS as C,
  CONCEPT_ATHAR_PATHS,
  CONCEPT_ATHAR_VIEWBOX,
  MARK_FRAME_PATHS,
  MARK_ROWS,
  MARK_SIZE,
  MARK_STROKE,
  MARK_TRACE,
  MARK_TRACE_POINT,
  WORDMARK_PATHS,
  WORDMARK_STROKE,
  WORDMARK_VIEWBOX,
} from '../src/brand/geometry.ts';

const root = join(dirname(fileURLToPath(import.meta.url)), '..', 'public');
const check = process.argv.includes('--check');

interface MarkColors {
  frame: string;
  rows: string;
  trace: string;
}
const LIGHT: MarkColors = { frame: C.cobalt, rows: C.ink, trace: C.trace };
const DARK: MarkColors = { frame: C.cobaltLight, rows: C.white, trace: C.traceLight };
const MONO: MarkColors = { frame: 'currentColor', rows: 'currentColor', trace: 'currentColor' };

const r = (n: number) => Math.round(n * 1000) / 1000;

/** The mark as SVG elements, placed at (x, y) and scaled to `size`. */
function markGroup(colors: MarkColors, x = 0, y = 0, size = MARK_SIZE): string {
  const s = size / MARK_SIZE;
  const bar = (b: { x: number; y: number; width: number; height: number }, fill: string) =>
    `<rect x="${b.x}" y="${b.y}" width="${b.width}" height="${b.height}" rx="${b.height / 2}" fill="${fill}"/>`;
  return [
    `<g transform="translate(${r(x)} ${r(y)}) scale(${r(s)})">`,
    `<g fill="none" stroke="${colors.frame}" stroke-width="${MARK_STROKE}" stroke-linecap="round" stroke-linejoin="round">`,
    ...MARK_FRAME_PATHS.map((d) => `<path d="${d}"/>`),
    '</g>',
    ...MARK_ROWS.map((b) => bar(b, colors.rows)),
    bar(MARK_TRACE, colors.trace),
    `<circle cx="${MARK_TRACE_POINT.cx}" cy="${MARK_TRACE_POINT.cy}" r="${MARK_TRACE_POINT.r}" fill="${colors.trace}"/>`,
    '</g>',
  ].join('');
}

/** Wordmark paths placed so that its cap height (grid 10→40) maps onto [top, top + capHeight]. */
function wordmarkGroup(
  paths: readonly string[],
  color: string,
  x: number,
  top: number,
  capHeight: number,
): string {
  const s = capHeight / 30;
  return [
    `<g transform="translate(${r(x)} ${r(top - 10 * s)}) scale(${r(s)})" fill="none" stroke="${color}" stroke-width="${WORDMARK_STROKE}" stroke-linecap="round" stroke-linejoin="round">`,
    ...paths.map((d) => `<path d="${d}"/>`),
    '</g>',
  ].join('');
}

const svg = (w: number, h: number, title: string, body: string, background?: string) =>
  [
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${r(w)} ${r(h)}" width="${r(w)}" height="${r(h)}" role="img" aria-label="${title}">`,
    `<title>${title}</title>`,
    background ? `<rect width="100%" height="100%" fill="${background}"/>` : '',
    body,
    '</svg>',
    '',
  ].join('');

// Lockup geometry: mark 48, cap height 22 centred on the mark, 14 units of space.
const CAP = 22;
const wordWidth = (vb: { width: number }) => vb.width * (CAP / 30);
const horizontal = (
  colors: MarkColors,
  ink: string,
  paths = WORDMARK_PATHS,
  vb = WORDMARK_VIEWBOX,
) => {
  const w = MARK_SIZE + 14 + wordWidth(vb);
  return {
    w,
    h: MARK_SIZE,
    body:
      markGroup(colors) +
      wordmarkGroup(paths, ink, MARK_SIZE + 14 - vb.x * (CAP / 30), (MARK_SIZE - CAP) / 2, CAP),
  };
};
const vertical = (colors: MarkColors, ink: string) => {
  const ww = wordWidth(WORDMARK_VIEWBOX);
  const w = Math.max(ww, 64) + 16;
  const markSize = 64;
  const body =
    markGroup(colors, (w - markSize) / 2, 8, markSize) +
    wordmarkGroup(
      WORDMARK_PATHS,
      ink,
      (w - ww) / 2 - WORDMARK_VIEWBOX.x * (CAP / 30),
      8 + markSize + 18,
      CAP,
    );
  return { w, h: 8 + markSize + 18 + CAP + 10, body };
};

const files: Record<string, string> = {};
const put = (name: string, content: string) => (files[name] = content);

put('brand/mark.svg', svg(48, 48, 'ScanFlow mark', markGroup(LIGHT)));
put('brand/mark-reversed.svg', svg(48, 48, 'ScanFlow mark (reversed)', markGroup(DARK)));
put('brand/mark-mono.svg', svg(48, 48, 'ScanFlow mark (single colour)', markGroup(MONO)));

const wm = WORDMARK_VIEWBOX;
put(
  'brand/wordmark.svg',
  svg(wm.width, wm.height, 'ScanFlow', wordmarkGroup(WORDMARK_PATHS, C.ink, -wm.x, 10 - wm.y, 30)),
);
put(
  'brand/wordmark-reversed.svg',
  svg(
    wm.width,
    wm.height,
    'ScanFlow',
    wordmarkGroup(WORDMARK_PATHS, C.white, -wm.x, 10 - wm.y, 30),
  ),
);

const hl = horizontal(LIGHT, C.ink);
put('brand/logo-horizontal.svg', svg(hl.w, hl.h, 'ScanFlow', hl.body));
const hd = horizontal(DARK, C.white);
put('brand/logo-horizontal-reversed.svg', svg(hd.w, hd.h, 'ScanFlow', hd.body));
const vl = vertical(LIGHT, C.ink);
put('brand/logo-vertical.svg', svg(vl.w, vl.h, 'ScanFlow', vl.body));
const vd = vertical(DARK, C.white);
put('brand/logo-vertical-reversed.svg', svg(vd.w, vd.h, 'ScanFlow', vd.body));

// App icon (512, ink tile, reversed mark at 62 %) and favicon (same tile, larger mark for small sizes).
const tile = (size: number, radius: number, markScale: number) => {
  const m = size * markScale;
  return `<rect width="${size}" height="${size}" rx="${radius}" fill="${C.ink}"/>${markGroup(DARK, (size - m) / 2, (size - m) / 2, m)}`;
};
put('brand/app-icon.svg', svg(512, 512, 'ScanFlow app icon', tile(512, 112, 0.62)));
put('favicon.svg', svg(32, 32, 'ScanFlow', tile(32, 7, 0.84)));

// Brand pattern: corner ticks and traces on a 96 grid; used at 4–8 % opacity behind hero areas.
put(
  'brand/pattern-trace.svg',
  svg(
    96,
    96,
    'ScanFlow trace pattern',
    [
      `<g fill="none" stroke="${C.cobalt}" stroke-width="1.5" stroke-linecap="round">`,
      '<path d="M6 14V6h8M90 82v8h-8"/>',
      '<path d="M54 30h18M54 38h28"/>',
      '<path d="M14 66h22"/>',
      '</g>',
      `<circle cx="86" cy="38" r="2" fill="${C.trace}"/>`,
      `<circle cx="40" cy="66" r="2" fill="${C.trace}"/>`,
    ].join(''),
  ),
);

// Concept lockup for the recommended name (not used in the product).
const cl = horizontal(LIGHT, C.ink, CONCEPT_ATHAR_PATHS, CONCEPT_ATHAR_VIEWBOX);
put('brand/concepts/athar-logo-horizontal.svg', svg(cl.w, cl.h, 'Athar — naming concept', cl.body));

let stale = 0;
for (const [name, content] of Object.entries(files)) {
  const path = join(root, name);
  if (check) {
    if (!existsSync(path) || readFileSync(path, 'utf8') !== content) {
      console.error(`out of date: public/${name}`);
      stale++;
    }
    continue;
  }
  mkdirSync(dirname(path), { recursive: true });
  writeFileSync(path, content);
  console.log(`wrote public/${name}`);
}
if (stale) {
  console.error(
    `${stale} brand asset(s) out of date. Run: node apps/web/scripts/generate-brand-assets.ts`,
  );
  process.exit(1);
}
