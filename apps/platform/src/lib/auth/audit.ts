// SEC-025: one AuditLog row per change, written in the same transaction (D-062; P0-09 extends this).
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
    // Never a password, hash or token.
    before?: Prisma.InputJsonObject;
    after?: Prisma.InputJsonObject;
  },
): Promise<void> {
  await tx.auditLog.create({
    data: {
      actorType: actor.kind === 'staff' ? 'STAFF' : 'CLIENT_USER',
      actorId: actor.id,
      clientId: actor.clientId,
      impersonatedBy: actor.impersonatedBy,
      ip: request.ip,
      requestId: request.requestId,
      ...change,
    },
  });
}
