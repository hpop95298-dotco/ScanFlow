import { fileURLToPath } from 'node:url';
import { parseArgs } from 'node:util';
import { z } from 'zod';
import { databaseOf, withDatabase } from '../kysely.js';
import { DATABASE_NAME_PATTERN } from '../roles.js';

export const postgresUrl = z
  .string()
  .refine((value) => /^postgres(ql)?:\/\//.test(value), 'must be a postgres:// connection URL');

/** Repository `db/migrations/` directory. */
export const DEFAULT_MIGRATIONS_DIR = fileURLToPath(
  new URL('../../../../../db/migrations/', import.meta.url),
);

/** Parses environment variables; error messages name the variable but never echo its value. */
export function parseEnv<T extends z.ZodRawShape>(shape: T, env: NodeJS.ProcessEnv = process.env) {
  const result = z.object(shape).safeParse(env);
  if (!result.success) {
    const issues = result.error.issues
      .map((issue) => `  - ${issue.path.join('.')}: ${issue.message}`)
      .join('\n');
    throw new Error(`Invalid environment configuration:\n${issues}`);
  }
  return result.data;
}

/** `--database <name>` overrides the database in the URL (used for `scanflow_test`). */
export function resolveDatabase(url: string, args: string[]) {
  const { values } = parseArgs({
    args,
    options: { database: { type: 'string' }, dir: { type: 'string' } },
    strict: true,
  });
  const database = values.database ?? databaseOf(url);
  if (!DATABASE_NAME_PATTERN.test(database)) {
    throw new Error(`Invalid database name "${database}".`);
  }
  return { url: withDatabase(url, database), database, dir: values.dir };
}

export async function runCli(main: () => Promise<void>): Promise<void> {
  try {
    await main();
  } catch (error) {
    // Messages are built by our code or PostgreSQL and never contain connection strings.
    console.error(`ERROR: ${error instanceof Error ? error.message : String(error)}`);
    process.exitCode = 1;
  }
}
