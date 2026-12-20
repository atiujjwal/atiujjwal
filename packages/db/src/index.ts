// @platform/db: tenant access and Prisma types. The raw client is never exported (DB-005, D-045).
export { $Enums, Prisma } from '@prisma/client';
export type * from '@prisma/client';
export { disconnect } from './client';
export { pingDatabase, queueLagSeconds } from './health';
export { authContext, systemContext, withTenant, type TenantContext } from './tenant';
