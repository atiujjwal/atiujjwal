import { disconnect } from '@platform/db';
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import { validEnv } from './valid-env';

const url = process.env.TEST_DATABASE_URL;
if (!url) throw new Error('TEST_DATABASE_URL is not set (see .env.example)');

beforeAll(() => {
  for (const [name, value] of Object.entries(validEnv)) vi.stubEnv(name, value);
  for (const name of ['SUPABASE_URL', 'SUPABASE_SERVICE_ROLE_KEY', 'REDIS_URL', 'REDIS_TOKEN']) {
    vi.stubEnv(name, '');
  }
});
afterEach(() => disconnect());
afterAll(() => vi.unstubAllEnvs());

async function deep(databaseUrl: string) {
  vi.stubEnv('DATABASE_URL', databaseUrl);
  vi.resetModules();
  const { GET } = await import('../src/app/api/health/deep/route');
  const response = await GET();
  const body = (await response.json()) as {
    status: string;
    components: Record<string, { status: string }>;
  };
  return { response, body };
}

describe('T-P0-13 health endpoints (OPS-002)', () => {
  it('/api/health returns 200 with component statuses and a request ID', async () => {
    const { GET } = await import('../src/app/api/health/route');
    const response = GET();
    expect(response.status).toBe(200);
    expect(response.headers.get('X-Request-Id')).toMatch(/^[0-9a-f-]{36}$/);
    expect(await response.json()).toEqual({ status: 'ok', components: { app: { status: 'up' } } });
  });

  it('/api/health/deep returns 200 with component statuses', async () => {
    const { response, body } = await deep(url);
    expect(response.status).toBe(200);
    expect(body.components.database?.status).toBe('up');
    expect(body.components.queue?.status).toBe('up');
    expect(body.components.storage?.status).toBe('not_configured');
    expect(body.components.redis?.status).toBe('not_configured');
  });

  it('/api/health/deep returns 503 when the database is down', async () => {
    const { response, body } = await deep('postgresql://app_user:x@127.0.0.1:1/postgres');
    expect(response.status).toBe(503);
    expect(body.status).toBe('degraded');
    expect(body.components.database?.status).toBe('down');
  });
});

describe('storage and Redis checks', () => {
  it('report down, with 200, when they do not answer (D-053)', async () => {
    vi.resetModules();
    const { deepHealth } = await import('../src/lib/health');
    const { parseEnv } = await import('../env');
    vi.stubGlobal(
      'fetch',
      vi.fn((input: string) =>
        Promise.resolve(new Response('', { status: input.includes('redis') ? 500 : 200 })),
      ),
    );
    const config = parseEnv({
      ...validEnv,
      SUPABASE_URL: 'http://storage.test',
      SUPABASE_SERVICE_ROLE_KEY: 'test',
      REDIS_URL: 'http://redis.test',
      REDIS_TOKEN: 'test',
    });
    vi.stubEnv('DATABASE_URL', url);
    const { httpStatus, body } = await deepHealth(config, 'test');
    vi.unstubAllGlobals();
    expect(httpStatus).toBe(200);
    expect(body.components.storage.status).toBe('up');
    expect(body.components.redis.status).toBe('down');
  });
});
