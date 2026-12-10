import { createHash } from 'node:crypto';
import { readdir, readFile } from 'node:fs/promises';
import path from 'node:path';
import { sql, type Generated, type Kysely } from 'kysely';
import { createScriptKysely } from './kysely.js';
import { APP_SCHEMA } from './roles.js';

/**
 * Migration runner (docs/ARCHITECTURE_PLAN.md §13.1 D2): hand-written SQL files in
 * `db/migrations/`, each applied in its own transaction together with its bookkeeping row,
 * under a session advisory lock, with SHA-256 checksums of every applied file re-validated
 * before anything new runs.
 */

export interface MigrationFile {
  version: number;
  name: string;
  fileName: string;
  sql: string;
  checksum: string;
}

export interface AppliedMigration {
  version: number;
  name: string;
  checksum: string;
}

interface SchemaMigrationsTable {
  version: number;
  name: string;
  checksum: string;
  applied_at: Generated<Date>;
  execution_ms: number;
}

interface MigrationDatabase {
  'scanflow.schema_migrations': SchemaMigrationsTable;
}

const BOM = String.fromCharCode(0xfeff);
const FILE_PATTERN = /^(\d{3})_([a-z0-9_]+)\.sql$/;

// Two-key advisory lock ("SCAN", 1): held for a whole run so runs never overlap.
const LOCK_KEY_1 = 0x5343_414e;
const LOCK_KEY_2 = 1;

export class MigrationError extends Error {
  override name = 'MigrationError';
}

/** Line endings and a BOM must not change the checksum (Git may check files out with CRLF). */
export function normalizeSql(content: string): string {
  const withoutBom = content.startsWith(BOM) ? content.slice(1) : content;
  return withoutBom.replace(/\r\n?/g, '\n');
}

export function checksumOf(content: string): string {
  return createHash('sha256').update(normalizeSql(content), 'utf8').digest('hex');
}

export function parseMigrationFileName(fileName: string): { version: number; name: string } {
  const match = FILE_PATTERN.exec(fileName);
  if (!match) {
    throw new MigrationError(
      `Invalid migration file name "${fileName}" (expected NNN_lower_snake_name.sql).`,
    );
  }
  const version = Number(match[1]);
  if (version < 1) {
    throw new MigrationError(`Migration "${fileName}": version must be at least 001.`);
  }
  return { version, name: match[2]! };
}

export function toMigrationFile(fileName: string, content: string): MigrationFile {
  const { version, name } = parseMigrationFileName(fileName);
  const normalized = normalizeSql(content);
  if (normalized.trim() === '') {
    throw new MigrationError(`Migration "${fileName}" is empty.`);
  }
  return { version, name, fileName, sql: normalized, checksum: checksumOf(normalized) };
}

/** Reads every `.sql` file in `directory`, sorted by version. Other files are ignored. */
export async function loadMigrations(directory: string): Promise<MigrationFile[]> {
  const entries = await readdir(directory, { withFileTypes: true });
  const files: MigrationFile[] = [];
  for (const entry of entries) {
    if (!entry.isFile() || !entry.name.endsWith('.sql')) continue;
    files.push(
      toMigrationFile(entry.name, await readFile(path.join(directory, entry.name), 'utf8')),
    );
  }
  files.sort((a, b) => a.version - b.version);
  for (let i = 1; i < files.length; i++) {
    if (files[i]!.version === files[i - 1]!.version) {
      throw new MigrationError(
        `Duplicate migration version ${files[i]!.version}: ${files[i - 1]!.fileName}, ${files[i]!.fileName}.`,
      );
    }
  }
  return files;
}

/**
 * Validates applied migrations against the files and returns the pending ones in order.
 * Refuses to continue if an applied file is missing, renamed or modified, or if a new file
 * would run before an already-applied version.
 */
export function planMigrations(
  files: MigrationFile[],
  applied: AppliedMigration[],
): MigrationFile[] {
  const problems: string[] = [];
  const byVersion = new Map(files.map((file) => [file.version, file]));
  for (const row of applied) {
    const file = byVersion.get(row.version);
    if (!file) {
      problems.push(`applied migration ${row.version} (${row.name}) has no file`);
    } else if (file.name !== row.name) {
      problems.push(`migration ${row.version} was renamed from "${row.name}" to "${file.name}"`);
    } else if (file.checksum !== row.checksum) {
      problems.push(`checksum mismatch for applied migration ${file.fileName}`);
    }
  }
  const appliedVersions = new Set(applied.map((row) => row.version));
  const maxApplied = Math.max(0, ...appliedVersions);
  const pending = files.filter((file) => !appliedVersions.has(file.version));
  for (const file of pending) {
    if (file.version < maxApplied) {
      problems.push(
        `${file.fileName} is older than the latest applied migration (${maxApplied}); add a new version instead`,
      );
    }
  }
  if (problems.length > 0) {
    throw new MigrationError(`Migrations cannot run:\n  - ${problems.join('\n  - ')}`);
  }
  return pending;
}

export interface MigrateOptions {
  /** Connection URL of the schema owner (`scanflow_owner`). */
  url: string;
  directory: string;
  log?: (message: string) => void;
}

export interface MigrateResult {
  applied: MigrationFile[];
  alreadyApplied: number;
}

export async function runMigrations(options: MigrateOptions): Promise<MigrateResult> {
  const log = options.log ?? (() => {});
  const files = await loadMigrations(options.directory);
  const db = createScriptKysely<MigrationDatabase>(options.url, 'scanflow-migrate');
  try {
    return await db.connection().execute(async (conn) => {
      await assertMigrationRole(conn);

      const locked = await sql<{ locked: boolean }>`
        SELECT pg_try_advisory_lock(${LOCK_KEY_1}, ${LOCK_KEY_2}) AS locked
      `.execute(conn);
      if (!locked.rows[0]?.locked) {
        throw new MigrationError(
          'Another migration run holds the migration lock; try again later.',
        );
      }
      try {
        const applied = await readApplied(conn);
        const pending = planMigrations(files, applied);
        if (pending.length === 0) {
          log(`database is up to date (${applied.length} migration(s) applied)`);
        }
        for (const file of pending) {
          const started = performance.now();
          await conn.transaction().execute(async (trx) => {
            await sql`SET LOCAL lock_timeout = '10s'`.execute(trx);
            await sql`SET LOCAL search_path = ${sql.id(APP_SCHEMA)}`.execute(trx);
            // No parameters: node-postgres uses the simple protocol, so a file may hold
            // several statements. They all run inside this transaction.
            await sql.raw(file.sql).execute(trx);
            await trx
              .insertInto('scanflow.schema_migrations')
              .values({
                version: file.version,
                name: file.name,
                checksum: file.checksum,
                execution_ms: Math.round(performance.now() - started),
              })
              .execute();
          });
          log(`applied ${file.fileName} (sha256 ${file.checksum.slice(0, 12)}…)`);
        }
        return { applied: pending, alreadyApplied: applied.length };
      } finally {
        await sql`SELECT pg_advisory_unlock(${LOCK_KEY_1}, ${LOCK_KEY_2})`.execute(conn);
      }
    });
  } finally {
    await db.destroy();
  }
}

/** Migrations must run as the non-superuser schema owner, so objects get the right owner. */
async function assertMigrationRole(db: Kysely<MigrationDatabase>): Promise<void> {
  const result = await sql<{
    rolsuper: boolean;
    rolbypassrls: boolean;
    owns_schema: boolean | null;
  }>`
    SELECT r.rolsuper, r.rolbypassrls,
           (SELECT n.nspowner = r.oid FROM pg_catalog.pg_namespace n WHERE n.nspname = ${APP_SCHEMA})
             AS owns_schema
    FROM pg_catalog.pg_roles r
    WHERE r.rolname = current_user
  `.execute(db);
  const row = result.rows[0];
  if (!row) throw new MigrationError('Cannot read the current role.');
  if (row.rolsuper || row.rolbypassrls) {
    throw new MigrationError(
      'db:migrate refuses to run as a superuser or BYPASSRLS role; connect as scanflow_owner.',
    );
  }
  if (row.owns_schema === null) {
    throw new MigrationError(`Schema "${APP_SCHEMA}" does not exist; run db:bootstrap first.`);
  }
  if (!row.owns_schema) {
    throw new MigrationError(`The current role does not own schema "${APP_SCHEMA}".`);
  }
}

async function readApplied(db: Kysely<MigrationDatabase>): Promise<AppliedMigration[]> {
  const exists = await sql<{ exists: boolean }>`
    SELECT pg_catalog.to_regclass('scanflow.schema_migrations') IS NOT NULL AS exists
  `.execute(db);
  if (!exists.rows[0]?.exists) return [];
  return db
    .selectFrom('scanflow.schema_migrations')
    .select(['version', 'name', 'checksum'])
    .orderBy('version')
    .execute();
}
