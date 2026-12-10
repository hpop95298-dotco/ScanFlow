/**
 * docs/design/DESIGN_TOKENS.json → apps/web/src/styles/tokens.css
 *
 *   pnpm --filter @scanflow/web tokens            # write
 *   pnpm --filter @scanflow/web tokens -- --check # fail if out of date (also enforced by tokens.test.ts)
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { renderTokensCss, type DesignTokens } from '../src/design/tokensCss.ts';

const here = dirname(fileURLToPath(import.meta.url));
const source = join(here, '..', '..', '..', 'docs', 'design', 'DESIGN_TOKENS.json');
const target = join(here, '..', 'src', 'styles', 'tokens.css');

const css = renderTokensCss(JSON.parse(readFileSync(source, 'utf8')) as DesignTokens);
if (process.argv.includes('--check')) {
  if (readFileSync(target, 'utf8') !== css) {
    console.error('src/styles/tokens.css is out of date. Run: pnpm --filter @scanflow/web tokens');
    process.exit(1);
  }
  console.log('tokens.css is up to date');
} else {
  writeFileSync(target, css);
  console.log('wrote src/styles/tokens.css');
}
