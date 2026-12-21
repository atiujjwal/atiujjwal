// SEC-025: one AuditLog row per change, written in the same transaction as the change (D-062, D-066).
// Rows go through insert_audit_log() (migration 0005, Q-026) so client contexts can write them too.
// The list of valid actions is in ./registry.ts; tests/audit-registry.test.ts enforces it (T-P0-10).
import type { Prisma } from '@platform/db';

export interface RequestInfo {
  ip: string;
  userAgent: string;
  requestId: string;
}

/** Who a change belongs to. */
export interface Actor {
  kind: 'staff' | 'client';
  id: string;
  clientId: string | null;
  /** RBAC-004: set while staff view as a client; clientId is then that client. */
  impersonatedBy?: string;
}

export async function audit(
  tx: Prisma.TransactionClient,
  actor: Actor,
  request: RequestInfo,
  change: {
    action: string;
    entityType: string;
    entityId: string;
    siteId?: string;
    // Never a password, hash or token.
    before?: Prisma.InputJsonObject;
    after?: Prisma.InputJsonObject;
  },
): Promise<void> {
  const actorType = actor.kind === 'staff' ? 'STAFF' : 'CLIENT_USER';
  const json = (value: Prisma.InputJsonObject | undefined) =>
    value === undefined ? null : JSON.stringify(value);
  await tx.$executeRaw`SELECT insert_audit_log(
    ${actorType}::"ActorType", ${actor.id}, ${actor.impersonatedBy ?? null}::uuid,
    ${actor.clientId}::uuid, ${change.siteId ?? null}::uuid, ${change.action},
    ${change.entityType}, ${change.entityId}, ${json(change.before)}::jsonb,
    ${json(change.after)}::jsonb, ${request.ip}, ${request.requestId})`;
}
