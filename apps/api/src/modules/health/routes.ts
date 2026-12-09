import type { FastifyPluginAsync } from 'fastify';
import type { Liveness, Readiness } from '@scanflow/shared';
import type { Database } from '../../db/pool';
import { API_VERSION } from '../../version';

interface HealthRoutesOptions {
  db: Database;
}

/**
 * GET /health        — liveness: the process is running.
 * GET /health/ready  — readiness: dependencies (PostgreSQL) are reachable.
 */
export const healthRoutes: FastifyPluginAsync<HealthRoutesOptions> = async (app, { db }) => {
  app.get('/health', async (): Promise<Liveness> => {
    return {
      status: 'ok',
      service: 'scanflow-api',
      version: API_VERSION,
      uptimeSeconds: Math.round(process.uptime()),
    };
  });

  app.get('/health/ready', async (request, reply): Promise<Readiness> => {
    const started = performance.now();
    try {
      await db.ping();
      return {
        status: 'ready',
        checks: {
          database: { status: 'up', latencyMs: Math.round(performance.now() - started) },
        },
      };
    } catch (error) {
      request.log.warn({ err: error }, 'database readiness check failed');
      reply.code(503);
      // Do not leak connection details to the client.
      return {
        status: 'not_ready',
        checks: { database: { status: 'down', error: 'database unreachable' } },
      };
    }
  });
};
