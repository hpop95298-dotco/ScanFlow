import { describe, expect, it } from 'vitest';
import { VERIFIER_PATTERN, assertAcceptablePassword, scramSha256Verifier } from './scram.js';

describe('scramSha256Verifier', () => {
  it('produces a PostgreSQL SCRAM-SHA-256 verifier that never contains the password', () => {
    const password = 'Correct-Horse-Battery-9';
    const verifier = scramSha256Verifier(password);
    expect(verifier).toMatch(VERIFIER_PATTERN);
    expect(verifier.startsWith('SCRAM-SHA-256$4096:')).toBe(true);
    expect(verifier).not.toContain(password);
  });

  it('is deterministic for a given salt and random otherwise', () => {
    const salt = Buffer.alloc(16, 7);
    expect(scramSha256Verifier('a-long-enough-password', salt)).toBe(
      scramSha256Verifier('a-long-enough-password', salt),
    );
    expect(scramSha256Verifier('a-long-enough-password')).not.toBe(
      scramSha256Verifier('a-long-enough-password'),
    );
  });
});

describe('assertAcceptablePassword', () => {
  it('accepts 16-128 printable ASCII characters', () => {
    expect(() => assertAcceptablePassword('X', 'abcdefghijklmnop')).not.toThrow();
  });

  it('rejects short, spaced or non-ASCII passwords without echoing them', () => {
    for (const bad of ['short', 'has a space in it!!', 'pässwordpässword', 'x'.repeat(129)]) {
      expect(() => assertAcceptablePassword('X', bad)).toThrow(/^X must be/);
      try {
        assertAcceptablePassword('X', bad);
      } catch (error) {
        expect((error as Error).message).not.toContain(bad);
      }
    }
  });
});
