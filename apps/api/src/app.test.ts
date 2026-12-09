import { afterEach, describe, expect, it } from 'vitest';
import type { FastifyInstance } from 'fastify';
import { livenessSchema, readinessSchema } from '@scanflow/shared';
import { buildApp, type AppDependencies } from './app';
import type { Database } from './db/pool';

const testConfig: AppDependencies['config'] = {
  NODE_ENV: 'test',
  LOG_LEVEL: 'silent',
  CORS_ORIGINS: ['http://localhost:5173'],
};

function fakeDb(healthy: boolean): Database {
  return {
    ping: async () => {
      if (!healthy) throw new Error('connect ECONNREFUSED 127.0.0.1:5432 (secret details)');
    },
    close: async () => {},
  };
}

let app: FastifyInstance | undefined;
afterEach(async () => {
  await app?.close();
  app = undefined;
});

describe('health endpoints', () => {
  it('GET /health reports liveness', async () => {
    app = await buildApp({ config: testConfig, db: fakeDb(true) });
    const res = await app.inject({ method: 'GET', url: '/health' });
    expect(res.statusCode).toBe(200);
    expect(livenessSchema.parse(res.json()).service).toBe('scanflow-api');
  });

  it('GET /health/ready returns 200 when the database is reachable', async () => {
    app = await buildApp({ config: testConfig, db: fakeDb(true) });
    const res = await app.inject({ method: 'GET', url: '/health/ready' });
    expect(res.statusCode).toBe(200);
    expect(readinessSchema.parse(res.json()).checks.database.status).toBe('up');
  });

  it('GET /health/ready returns 503 without leaking connection details', async () => {
    app = await buildApp({ config: testConfig, db: fakeDb(false) });
    const res = await app.inject({ method: 'GET', url: '/health/ready' });
    expect(res.statusCode).toBe(503);
    expect(res.json().status).toBe('not_ready');
    expect(res.body).not.toContain('ECONNREFUSED');
    expect(res.body).not.toContain('secret');
  });
});

describe('meta endpoint', () => {
  it('exposes the approved project credits', async () => {
    app = await buildApp({ config: testConfig, db: fakeDb(true) });
    const res = await app.inject({ method: 'GET', url: '/api/v1/meta' });
    expect(res.statusCode).toBe(200);
    const body = res.json();
    expect(body.product).toBe('ScanFlow');
    expect(body.tagline.en).toBe('Scan Smarter. Manage Better.');
    expect(body.credits.conceptAndDirection.en).toBe('ScanFlow Project Team');
  });
});

describe('security defaults', () => {
  it('sets security headers and returns JSON 404s', async () => {
    app = await buildApp({ config: testConfig, db: fakeDb(true) });
    const res = await app.inject({ method: 'GET', url: '/does-not-exist' });
    expect(res.statusCode).toBe(404);
    expect(res.json().error.code).toBe('NOT_FOUND');
    expect(res.headers['x-content-type-options']).toBe('nosniff');
  });

  it('only allows configured CORS origins', async () => {
    app = await buildApp({ config: testConfig, db: fakeDb(true) });
    const allowed = await app.inject({
      method: 'GET',
      url: '/health',
      headers: { origin: 'http://localhost:5173' },
    });
    expect(allowed.headers['access-control-allow-origin']).toBe('http://localhost:5173');
    const denied = await app.inject({
      method: 'GET',
      url: '/health',
      headers: { origin: 'https://evil.example' },
    });
    expect(denied.headers['access-control-allow-origin']).toBeUndefined();
  });
});
