// SEC-025: every row the seed creates gets an audit row (actor SYSTEM).
import type { Prisma } from '@prisma/client';

export async function auditCreated(
  tx: Prisma.TransactionClient,
  entityType: string,
  action: string,
  ids: readonly string[],
  clientId?: string,
): Promise<void> {
  if (ids.length === 0) return;
  await tx.auditLog.createMany({
    data: ids.map((entityId) => ({
      actorType: 'SYSTEM' as const,
      action,
      entityType,
      entityId,
      clientId: clientId ?? null,
    })),
  });
}
