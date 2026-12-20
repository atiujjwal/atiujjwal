// Tenant access (DB-005, SEC-010, SEC-011; 01 section 9).
import type { Prisma } from '@prisma/client';
import { prisma } from './client';

export interface TenantContext {
  /** Sites the request may touch. */
  siteIds: readonly string[];
  /** Client the request acts for, or null. */
  clientId: string | null;
  isStaff: boolean;
}

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function uuid(value: string): string {
  // The ids are joined into a Postgres array literal, so nothing but a UUID may pass.
  if (!UUID.test(value)) throw new Error('Tenant context ids must be UUIDs');
  return value;
}

/** Context for public API routes and jobs: the one site being served (01 section 9, D-044). */
export function systemContext(siteId: string): TenantContext {
  return { siteIds: [siteId], clientId: null, isStaff: false };
}

/**
 * Context for the auth module only (D-062): a user must be read before a tenant is known. It has staff
 * reach, so nothing outside apps/platform/src/lib/auth may use it.
 */
export function authContext(): TenantContext {
  return { siteIds: [], clientId: null, isStaff: true };
}

/** Runs fn in a transaction whose Row Level Security settings are those of ctx (DB-005, SEC-011). */
export async function withTenant<T>(
  ctx: TenantContext,
  fn: (tx: Prisma.TransactionClient) => Promise<T>,
): Promise<T> {
  const siteIds = `{${ctx.siteIds.map(uuid).join(',')}}`;
  const clientId = ctx.clientId === null ? '' : uuid(ctx.clientId);
  const isStaff = ctx.isStaff ? 'true' : 'false';

  return prisma().$transaction(async (tx) => {
    await tx.$executeRaw`SELECT set_config('app.site_ids', ${siteIds}, true),
      set_config('app.client_id', ${clientId}, true),
      set_config('app.is_staff', ${isStaff}, true)`;
    return fn(tx);
  });
}
