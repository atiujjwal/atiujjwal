// OPS-002: component checks behind /api/health/deep.
import { pingDatabase, queueLagSeconds } from '@platform/db';
import type { Env } from '../../env';
import { logger } from './logger';

type Status = 'up' | 'down' | 'not_configured';

const TIMEOUT_MS = 3000;
// OPS-003: job queue lag over 5 minutes is a failure.
const MAX_QUEUE_LAG_SECONDS = 300;

function withTimeout<T>(work: Promise<T>): Promise<T> {
  let timer: NodeJS.Timeout | undefined;
  const timeout = new Promise<never>((_, reject) => {
    timer = setTimeout(() => reject(new Error(`No answer in ${TIMEOUT_MS} ms`)), TIMEOUT_MS);
  });
  return Promise.race([work, timeout]).finally(() => clearTimeout(timer));
}

async function check(component: string, requestId: string, run: () => Promise<Status>) {
  try {
    return await withTimeout(run());
  } catch (error) {
    logger.error('Health check failed', { requestId, component, error });
    return 'down' as const;
  }
}

async function reach(url: string, headers: Record<string, string>): Promise<Status> {
  const response = await fetch(url, { headers, signal: AbortSignal.timeout(TIMEOUT_MS) });
  if (!response.ok) throw new Error(`HTTP ${response.status}`);
  return 'up';
}

export async function deepHealth(config: Env, requestId: string) {
  let lagSeconds: number | null = null;
  const base = (value: string) => value.replace(/\/+$/, '');

  const [database, storage, redis, queue] = await Promise.all([
    check('database', requestId, async () => {
      await pingDatabase();
      return 'up';
    }),
    check('storage', requestId, async () => {
      const { SUPABASE_URL: url, SUPABASE_SERVICE_ROLE_KEY: key } = config;
      if (!url || !key) return 'not_configured';
      return reach(`${base(url)}/storage/v1/bucket`, {
        apikey: key,
        Authorization: `Bearer ${key}`,
      });
    }),
    check('redis', requestId, async () => {
      // D-051: not_configured until REDIS_URL is set.
      const { REDIS_URL: url, REDIS_TOKEN: token } = config;
      if (!url || !token) return 'not_configured';
      return reach(`${base(url)}/ping`, { Authorization: `Bearer ${token}` });
    }),
    check('queue', requestId, async () => {
      lagSeconds = await queueLagSeconds();
      return lagSeconds > MAX_QUEUE_LAG_SECONDS ? 'down' : 'up';
    }),
  ]);

  const components = {
    database: { status: database },
    storage: { status: storage },
    redis: { status: redis },
    queue: { status: queue, lagSeconds },
  };
  const degraded = [database, storage, redis, queue].includes('down');
  return {
    // D-053: only a database failure returns 503.
    httpStatus: database === 'down' ? 503 : 200,
    body: { status: degraded ? 'degraded' : 'ok', components },
  };
}
