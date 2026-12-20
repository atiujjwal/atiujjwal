// OPS-002: the two questions a health check may ask without a tenant context. No rows are returned.
import { prisma } from './client';

export async function pingDatabase(): Promise<void> {
  await prisma().$queryRaw`SELECT 1`;
}

/** Seconds the oldest due QUEUED job has been waiting; 0 when none is due (migration 0004). */
export async function queueLagSeconds(): Promise<number> {
  const rows = await prisma().$queryRaw<{ lag: number }[]>`SELECT app_queue_lag_seconds() AS lag`;
  return rows[0]?.lag ?? 0;
}
