/**
 * Brand geometry — SINGLE SOURCE for the mark, the wordmark and their colours.
 *
 * Used by the in-app <Logo> components and by `scripts/generate-brand-assets.ts`, which writes the
 * static SVG files in `public/brand/`. Change the geometry here, then regenerate:
 *   node apps/web/scripts/generate-brand-assets.ts
 *
 * The mark (“Trace Frame”) is name-independent: a scan frame (four corner brackets) around ledger
 * rows; the middle row is the trace that leaves the frame — every movement leaves a record.
 * See docs/design/BRAND_GUIDELINES.md.
 */

/** Brand colours (must match DESIGN_TOKENS.json → color.brand / color.primary / color.accent). */
export const BRAND_COLORS = {
  ink: '#111A33',
  cobalt: '#2E4BD1',
  cobaltLight: '#8EA5F6',
  trace: '#0A9CB1',
  traceLight: '#4FD0DE',
  white: '#FFFFFF',
} as const;

/** The mark is drawn on a 48 × 48 grid. */
export const MARK_SIZE = 48;
export const MARK_STROKE = 4;

/** Corner brackets (stroked, round caps). */
export const MARK_FRAME_PATHS = [
  'M4 15V9a5 5 0 0 1 5-5h6',
  'M33 4h6a5 5 0 0 1 5 5v6',
  'M44 33v6a5 5 0 0 1-5 5h-6',
  'M15 44H9a5 5 0 0 1-5-5v-6',
] as const;

/** Ledger rows (filled rounded bars). */
export const MARK_ROWS = [
  { x: 13, y: 15.5, width: 15, height: 4.5 },
  { x: 13, y: 28, width: 9, height: 4.5 },
] as const;

/** The trace: the middle row plus the point where it leaves the frame. */
export const MARK_TRACE = { x: 13, y: 21.75, width: 21, height: 4.5 } as const;
export const MARK_TRACE_POINT = { cx: 40.5, cy: 24, r: 3 } as const;

/**
 * “ScanFlow” wordmark — monoline geometric letterforms, drawn (not typeset) so the logo does not
 * depend on any installed font. Grid: cap height 10→40, x-height 20→40, baseline 40.
 */
export const WORDMARK_STROKE = 4.2;
export const WORDMARK_VIEWBOX = { x: -2.2, y: 7.8, width: 167.4, height: 34.4 } as const;
export const WORDMARK_PATHS = [
  // S
  'M14 15.2C12.6 11.9 10.3 10 7.6 10C4 10 1.4 12.6 1.4 16.1C1.4 24.6 15 21.6 15 31.9C15 36.7 11.8 40 7.6 40C4.2 40 1.6 38.1 0 34.8',
  // c
  'M37.66 23.57A10 10 0 1 0 37.66 36.43',
  // a
  'M61 30A10 10 0 1 1 41 30A10 10 0 1 1 61 30M61 20V40',
  // n
  'M67 40V20M67 28a8 8 0 0 1 16 0V40',
  // F
  'M90 40V10H105M90 24H102',
  // l
  'M111 10V40',
  // o
  'M137 30A10 10 0 1 1 117 30A10 10 0 1 1 137 30',
  // w
  'M141 20L146.5 40L152 24.5L157.5 40L163 20',
] as const;

/**
 * Concept wordmark for the recommended name “athar” (docs/design/BRAND_STRATEGY.md §4).
 * CONCEPT ONLY — not used in the product until the owners approve a rename.
 */
export const CONCEPT_ATHAR_VIEWBOX = { x: -2.2, y: 7.8, width: 105.4, height: 34.4 } as const;
export const CONCEPT_ATHAR_PATHS = [
  // a
  'M20 30A10 10 0 1 1 0 30A10 10 0 1 1 20 30M20 20V40',
  // t
  'M30 12V34a6 6 0 0 0 6 6h2M25 20H37',
  // h
  'M44 10V40M44 28a8 8 0 0 1 16 0V40',
  // a
  'M86 30A10 10 0 1 1 66 30A10 10 0 1 1 86 30M86 20V40',
  // r
  'M92 40V20M92 29a9 9 0 0 1 9-9',
] as const;
