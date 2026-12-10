import { runMigrations } from '../migrations.js';
import {
  DEFAULT_MIGRATIONS_DIR,
  parseEnv,
  postgresUrl,
  resolveDatabase,
  runCli,
} from './common.js';

/** `pnpm db:migrate [--database <name>]` — applies pending migrations as `scanflow_owner`. */
await runCli(async () => {
  const env = parseEnv({ MIGRATION_DATABASE_URL: postgresUrl });
  const { url, database, dir } = resolveDatabase(env.MIGRATION_DATABASE_URL, process.argv.slice(2));

  const result = await runMigrations({
    url,
    directory: dir ?? DEFAULT_MIGRATIONS_DIR,
    log: (message) => console.log(`migrate[${database}]: ${message}`),
  });
  console.log(
    `migrate[${database}]: ${result.applied.length} applied now, ${result.alreadyApplied} previously applied`,
  );
});
