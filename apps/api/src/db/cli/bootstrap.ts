import { z } from 'zod';
import { bootstrapDatabase } from '../bootstrap.js';
import { parseEnv, postgresUrl, resolveDatabase, runCli } from './common.js';

/** `pnpm db:bootstrap [--database <name>]` — provisions roles, database and schema. */
await runCli(async () => {
  const env = parseEnv({
    BOOTSTRAP_DATABASE_URL: postgresUrl,
    SCANFLOW_OWNER_PASSWORD: z.string().min(1),
    SCANFLOW_APP_PASSWORD: z.string().min(1),
  });
  const { database } = resolveDatabase(env.BOOTSTRAP_DATABASE_URL, process.argv.slice(2));

  const report = await bootstrapDatabase({
    bootstrapUrl: env.BOOTSTRAP_DATABASE_URL,
    database,
    ownerPassword: env.SCANFLOW_OWNER_PASSWORD,
    appPassword: env.SCANFLOW_APP_PASSWORD,
    log: (message) => console.log(`bootstrap: ${message}`),
  });

  console.log(
    `bootstrap: database "${database}" ${report.databaseCreated ? 'created' : 'already existed'}`,
  );
  console.table(report.roles);
  console.table(report.memberships);
  console.log('bootstrap: role verification passed');
});
