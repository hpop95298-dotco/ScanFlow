import { describe, expect, it } from 'vitest';
import {
  MigrationError,
  checksumOf,
  parseMigrationFileName,
  planMigrations,
  toMigrationFile,
} from './migrations.js';

const m1 = toMigrationFile('001_foundations.sql', 'SELECT 1;\n');
const m2 = toMigrationFile('002_identity.sql', 'SELECT 2;\n');
const m3 = toMigrationFile('003_tokens.sql', 'SELECT 3;\n');
const applied = (file: typeof m1) => ({
  version: file.version,
  name: file.name,
  checksum: file.checksum,
});

describe('migration files', () => {
  it('parses NNN_name.sql and rejects anything else', () => {
    expect(parseMigrationFileName('001_foundations.sql')).toEqual({
      version: 1,
      name: 'foundations',
    });
    for (const bad of ['1_x.sql', '001-x.sql', '001_X.sql', '001_.sql', '000_zero.sql', 'x.sql']) {
      expect(() => parseMigrationFileName(bad), bad).toThrow(MigrationError);
    }
  });

  it('checksums ignore CRLF line endings and a BOM but nothing else', () => {
    const bom = String.fromCharCode(0xfeff);
    expect(checksumOf(`${bom}SELECT 1;\r\nSELECT 2;\r\n`)).toBe(
      checksumOf('SELECT 1;\nSELECT 2;\n'),
    );
    expect(checksumOf('SELECT 1;\n')).not.toBe(checksumOf('SELECT 1; \n'));
    expect(checksumOf('SELECT 1;\n')).toMatch(/^[0-9a-f]{64}$/);
  });

  it('rejects empty files', () => {
    expect(() => toMigrationFile('001_empty.sql', ' \r\n')).toThrow(/empty/);
  });
});

describe('planMigrations', () => {
  it('returns every file in order on a fresh database', () => {
    expect(planMigrations([m1, m2], [])).toEqual([m1, m2]);
  });

  it('returns only pending files when some are applied', () => {
    expect(planMigrations([m1, m2, m3], [applied(m1)])).toEqual([m2, m3]);
    expect(planMigrations([m1, m2], [applied(m1), applied(m2)])).toEqual([]);
  });

  it('refuses a modified applied migration', () => {
    const modified = toMigrationFile('001_foundations.sql', 'SELECT 1; -- edited\n');
    expect(() => planMigrations([modified, m2], [applied(m1)])).toThrow(/checksum mismatch/);
  });

  it('refuses a renamed or missing applied migration', () => {
    const renamed = toMigrationFile('001_renamed.sql', 'SELECT 1;\n');
    expect(() => planMigrations([renamed], [applied(m1)])).toThrow(/renamed/);
    expect(() => planMigrations([m2], [applied(m1)])).toThrow(/has no file/);
  });

  it('refuses a new file older than the latest applied version', () => {
    expect(() => planMigrations([m1, m2, m3], [applied(m1), applied(m3)])).toThrow(/older than/);
  });
});
