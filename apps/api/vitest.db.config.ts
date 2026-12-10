import { defineConfig } from 'vitest/config';

/**
 * Database integration tests (`pnpm test:db`). They need a running PostgreSQL 16 and the
 * BOOTSTRAP_DATABASE_URL / SCANFLOW_*_PASSWORD variables, and work only in the dedicated
 * `scanflow_test` database, which they drop and re-provision on every run. Not part of
 * `pnpm test` / `pnpm check`.
 */
export default defineConfig({
  test: {
    include: ['src/**/*.dbtest.ts'],
    fileParallelism: false,
    testTimeout: 30_000,
    hookTimeout: 60_000,
  },
});
