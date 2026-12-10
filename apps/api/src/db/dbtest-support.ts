import { randomBytes } from 'node:crypto';
import { sql, type Kysely, type RawBuilder } from 'kysely';
import { bootstrapDatabase } from './bootstrap.js';
import { createScriptKysely, withDatabase } from './kysely.js';
import { ROLE_APP, ROLE_OWNER } from './roles.js';

/**
 * Shared helpers for the PostgreSQL integration tests (`*.dbtest.ts`). They only ever work in the
 * dedicated `scanflow_test` database. Not imported by application code.
 */
export const TEST_DB = 'scanflow_test';

function requireEnv(name: string): string {
  const value = process.env[name];
  if (!value) throw new Error(`${name} must be set for the database tests.`);
  return value;
}

export const bootstrapUrl = requireEnv('BOOTSTRAP_DATABASE_URL');
const ownerPassword = requireEnv('SCANFLOW_OWNER_PASSWORD');
const appPassword = requireEnv('SCANFLOW_APP_PASSWORD');

function urlFor(role: string, password: string): string {
  const url = new URL(withDatabase(bootstrapUrl, TEST_DB));
  url.username = role;
  url.password = password;
  return url.toString();
}

/** scanflow_owner (migrations), scanflow_app (runtime), bootstrap superuser (fixtures only). */
export const ownerUrl = urlFor(ROLE_OWNER, ownerPassword);
export const appUrl = urlFor(ROLE_APP, appPassword);
export const superUrl = withDatabase(bootstrapUrl, TEST_DB);

export class Connections {
  private readonly opened: Kysely<unknown>[] = [];

  /** A one-connection Kysely instance; every call is a separate session. */
  connect(url: string, name = 'scanflow-dbtest'): Kysely<unknown> {
    const db = createScriptKysely<unknown>(url, name);
    this.opened.push(db);
    return db;
  }

  async closeAll(): Promise<void> {
    await Promise.all(this.opened.splice(0).map((db) => db.destroy()));
  }
}

export async function rows<T>(db: Kysely<unknown>, query: RawBuilder<T>): Promise<T[]> {
  return (await query.execute(db)).rows;
}

/** Drops `scanflow_test` and re-provisions it with the bootstrap script (no migrations). */
export async function resetTestDatabase(): Promise<void> {
  const maintenance = createScriptKysely<unknown>(
    withDatabase(bootstrapUrl, 'postgres'),
    'scanflow-dbtest',
  );
  try {
    await sql`DROP DATABASE IF EXISTS ${sql.id(TEST_DB)} WITH (FORCE)`.execute(maintenance);
  } finally {
    await maintenance.destroy();
  }
  await bootstrapDatabase({ bootstrapUrl, database: TEST_DB, ownerPassword, appPassword });
}

/** RFC 9562 UUID version 7 (48-bit millisecond timestamp, random remainder). */
export function uuidv7(): string {
  const bytes = randomBytes(16);
  let ms = BigInt(Date.now());
  for (let i = 5; i >= 0; i--) {
    bytes[i] = Number(ms & 0xffn);
    ms >>= 8n;
  }
  bytes[6] = (bytes[6]! & 0x0f) | 0x70;
  bytes[8] = (bytes[8]! & 0x3f) | 0x80;
  const hex = bytes.toString('hex');
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`;
}

/** A syntactically valid Argon2id hash for fixtures (not the hash of any real password). */
export const FIXTURE_PASSWORD_HASH =
  '$argon2id$v=19$m=19456,t=2,p=1$c2FsdHNhbHRzYWx0c2FsdA$aGFzaGhhc2hoYXNoaGFzaGhhc2hoYXNoaGFzaGhhcw';
