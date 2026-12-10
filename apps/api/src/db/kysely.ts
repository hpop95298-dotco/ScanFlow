import { Kysely, PostgresDialect } from 'kysely';
import pg from 'pg';

/**
 * Kysely instance for the database scripts (bootstrap, migrations, integration tests).
 * One connection is enough: the scripts work sequentially and the migration runner must keep
 * its advisory lock on a single session.
 */
export function createScriptKysely<DB>(connectionString: string, applicationName: string) {
  const pool = new pg.Pool({
    connectionString,
    max: 1,
    connectionTimeoutMillis: 5_000,
    application_name: applicationName,
  });
  pool.on('error', () => {});
  return new Kysely<DB>({ dialect: new PostgresDialect({ pool }) });
}

/** Returns `url` with its database (path) replaced, keeping credentials and options. */
export function withDatabase(url: string, database: string): string {
  const parsed = new URL(url);
  parsed.pathname = `/${database}`;
  return parsed.toString();
}

/** Database name from a connection URL's path. */
export function databaseOf(url: string): string {
  return decodeURIComponent(new URL(url).pathname.replace(/^\//, ''));
}
