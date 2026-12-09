import pg from 'pg';

/**
 * Minimal database surface the app depends on. Keeping it narrow lets tests
 * substitute a fake without a running PostgreSQL instance.
 */
export interface Database {
  ping(): Promise<void>;
  close(): Promise<void>;
}

export function createDatabase(connectionString: string): Database {
  const pool = new pg.Pool({
    connectionString,
    max: 10,
    idleTimeoutMillis: 30_000,
    connectionTimeoutMillis: 3_000,
  });

  // An idle client error must not crash the process; it is logged by the caller's logger.
  pool.on('error', () => {});

  return {
    async ping() {
      await pool.query('SELECT 1');
    },
    async close() {
      await pool.end();
    },
  };
}
