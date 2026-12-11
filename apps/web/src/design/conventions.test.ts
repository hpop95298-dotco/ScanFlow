import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';
import { describe, expect, it } from 'vitest';
import { parseGs1 } from '../pages/workspace/ScanPage';
import { splitCsvLine } from '../pages/admin/AdminPages';

/**
 * Design conventions enforced in CI (docs/design/DESIGN_QA_CHECKLIST.md):
 * logical properties only (RTL-safe) and colors from tokens only.
 */
const SRC = join(__dirname, '..');
const EXCLUDE = [/\.test\.tsx?$/, /[\\/]brand[\\/]geometry\.ts$/, /[\\/]design[\\/]tokensCss\.ts$/];

function files(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const path = join(dir, name);
    if (statSync(path).isDirectory()) return files(path);
    return /\.(tsx|ts)$/.test(name) && !EXCLUDE.some((re) => re.test(path)) ? [path] : [];
  });
}

/** String literals that appear on className / cn( lines. */
function classStrings(source: string): string[] {
  return source
    .split('\n')
    .filter((line) => /className=|\bcn\(|buttonClasses|const \w+ = \{|: '/.test(line))
    .flatMap((line) => [...line.matchAll(/(["'`])((?:(?!\1).)*)\1/g)].map((m) => m[2] ?? ''));
}

/** A physical utility with a value, e.g. `ml-2`, `left-0`, `rtl:pr-[3px]`, or `text-left`. Bare words such as "left" are data, not classes. */
const PHYSICAL =
  /^(?:[a-z0-9-]+:)*(?:-?(?:ml|mr|pl|pr|left|right|border-l|border-r|rounded-l|rounded-r|rounded-tl|rounded-tr|rounded-bl|rounded-br|scroll-m[lr]|scroll-p[lr])-(?:\d|\[|px$|auto$|full$)|(?:border-[lr]|rounded-[lr]|rounded-[tb][lr])$|text-(?:left|right)$|float-(?:left|right)$)/;

describe('design conventions', () => {
  const sources = files(SRC).map((path) => ({
    path: relative(SRC, path),
    text: readFileSync(path, 'utf8'),
  }));

  it('only uses colour utilities the generated theme defines', () => {
    // The theme resets Tailwind's palette (--color-*: initial), so an undefined colour
    // utility silently renders nothing — e.g. invisible white text on a dark panel.
    const theme = readFileSync(join(SRC, 'styles', 'tokens.css'), 'utf8');
    const defined = new Set([...theme.matchAll(/--color-([a-z0-9-]+):/g)].map((m) => m[1]));
    const colour =
      /^(?:[a-z0-9-]+:)*(?:text|bg|border|ring|outline|fill|stroke|from|to|via|divide|placeholder|decoration|accent|caret)-(white|black|(?:slate|gray|zinc|neutral|stone|red|orange|amber|yellow|lime|green|emerald|teal|cyan|sky|blue|indigo|violet|purple|fuchsia|pink|rose)-\d+)(?:\/\d+)?$/;
    const missing = sources.flatMap(({ path, text }) =>
      classStrings(text)
        .flatMap((s) => s.split(/\s+/))
        .map((c) => c.match(colour)?.[1])
        .filter((name): name is string => Boolean(name) && !defined.has(name!))
        .map((name) => `${path}: ${name}`),
    );
    expect(missing).toEqual([]);
  });

  it('uses logical (start/end) utilities instead of left/right', () => {
    const offenders = sources.flatMap(({ path, text }) =>
      classStrings(text)
        .flatMap((s) => s.split(/\s+/))
        .filter((token) => PHYSICAL.test(token))
        .map((token) => `${path}: ${token}`),
    );
    expect(offenders).toEqual([]);
  });

  it('uses color tokens instead of raw hex values in components', () => {
    const offenders = sources
      .filter(({ text }) =>
        /#[0-9a-fA-F]{6}\b|#[0-9a-fA-F]{3}\b(?![\w-])/.test(
          text.replace(/\/\/.*$|\/\*[\s\S]*?\*\//gm, ''),
        ),
      )
      .map((s) => s.path);
    expect(offenders).toEqual([]);
  });
});

describe('GS1 parsing', () => {
  it('reads bracketed element strings', () => {
    expect(parseGs1('(01)06221025004512(17)270108(10)PCM-2611-A')).toEqual({
      gtin: '06221025004512',
      expiry: '2027-01-08',
      lot: 'PCM-2611-A',
    });
  });
  it('reads raw element strings', () => {
    expect(parseGs1('0106221025004512172701081' + '0LOT7')).toEqual({
      gtin: '06221025004512',
      expiry: '2027-01-08',
      lot: 'LOT7',
    });
  });
  it('maps day 00 to the last day of the month and rejects plain codes', () => {
    expect(parseGs1('(01)06221025004512(17)270100')?.expiry).toBe('2027-01-31');
    expect(parseGs1('6221025004512')).toBeNull();
  });
});

describe('CSV import', () => {
  it('splits quoted fields and escaped quotes', () => {
    expect(splitCsvLine('MED-1,"Gloves, size M","Say ""hi""",box')).toEqual([
      'MED-1',
      'Gloves, size M',
      'Say "hi"',
      'box',
    ]);
  });
});
