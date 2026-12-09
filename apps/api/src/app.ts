import Fastify, { type FastifyInstance } from 'fastify';
import helmet from '@fastify/helmet';
import cors from '@fastify/cors';
import type { AppConfig } from './config';
import type { Database } from './db/pool';
import { healthRoutes } from './modules/health/routes';
import { metaRoutes } from './modules/meta/routes';

export interface AppDependencies {
  config: Pick<AppConfig, 'NODE_ENV' | 'LOG_LEVEL' | 'CORS_ORIGINS'>;
  db: Database;
}

/**
 * Builds the Fastify application without starting it, so tests can use `app.inject()`.
 * Each business module registers its own routes under /api/v1.
 */
export async function buildApp({ config, db }: AppDependencies): Promise<FastifyInstance> {
  const app = Fastify({
    logger:
      config.NODE_ENV === 'test'
        ? false
        : {
            level: config.LOG_LEVEL,
            redact: ['req.headers.authorization', 'req.headers.cookie'],
          },
    bodyLimit: 1_048_576, // 1 MiB; file uploads will use a dedicated route
    trustProxy: false,
  });

  await app.register(helmet);
  await app.register(cors, {
    origin: config.CORS_ORIGINS,
    credentials: true,
  });

  app.setErrorHandler((error, request, reply) => {
    const statusCode =
      typeof (error as { statusCode?: unknown }).statusCode === 'number'
        ? (error as { statusCode: number }).statusCode
        : 500;
    if (statusCode >= 500) {
      request.log.error({ err: error }, 'unhandled error');
    }
    // Never expose internal error details for server errors.
    reply.code(statusCode).send({
      error: {
        code: statusCode >= 500 ? 'INTERNAL_ERROR' : 'REQUEST_ERROR',
        message: statusCode >= 500 ? 'An unexpected error occurred.' : (error as Error).message,
      },
    });
  });

  app.setNotFoundHandler((request, reply) => {
    reply.code(404).send({
      error: { code: 'NOT_FOUND', message: `Route ${request.method} ${request.url} not found.` },
    });
  });

  await app.register(healthRoutes, { db });
  await app.register(metaRoutes, { prefix: '/api/v1' });

  return app;
}
