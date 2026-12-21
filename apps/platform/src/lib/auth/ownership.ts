// RBAC-003: each client has exactly one Client owner. Only that owner, or Hub Owner/Admin, may transfer
// ownership (D-065). Server function only; no screen yet.
import { authContext, withTenant } from '@platform/db';
import { authorize, type Access } from './access';
import { audit, type Actor, type RequestInfo } from '../audit/audit';

export type TransferResult =
  { ok: true } | { ok: false; error: 'forbidden' | 'not_a_member' | 'already_owner' };

export async function transferOwnership(
  access: Access,
  input: { clientId: string; newOwnerId: string },
  request: RequestInfo,
): Promise<TransferResult> {
  const { clientId, newOwnerId } = input;
  let actor: Actor;
  if (access.kind === 'staff') {
    // clients.manage is Owner and Admin only; a scoped Developer never holds it.
    if (!(await authorize(access, 'clients.manage'))) return { ok: false, error: 'forbidden' };
    actor = { kind: 'staff', id: access.userId, clientId };
  } else if (access.kind === 'client') {
    const owner =
      access.clientId === clientId && access.memberships.some((m) => m.role === 'CLIENT_OWNER');
    if (!owner) return { ok: false, error: 'forbidden' };
    actor = { kind: 'client', id: access.userId, clientId };
  } else {
    return { ok: false, error: 'forbidden' };
  }

  return withTenant(authContext(), async (tx) => {
    const user = await tx.clientUser.findFirst({
      where: { id: newOwnerId, clientId, status: 'ACTIVE', deletedAt: null },
      select: { id: true },
    });
    if (!user) return { ok: false, error: 'not_a_member' } as const;

    const sites = await tx.site.findMany({
      where: { clientId, deletedAt: null },
      select: { id: true },
    });
    const siteIds = sites.map((site) => site.id);
    const members = await tx.siteMembership.findMany({ where: { siteId: { in: siteIds } } });
    const owners = new Set(members.filter((m) => m.role === 'CLIENT_OWNER').map((m) => m.userId));
    if (owners.size === 1 && owners.has(newOwnerId))
      return { ok: false, error: 'already_owner' } as const;

    for (const siteId of siteIds) {
      const mine = members.find((m) => m.siteId === siteId && m.userId === newOwnerId);
      if (mine?.role !== 'CLIENT_OWNER') {
        const where = { userId_siteId: { userId: newOwnerId, siteId } };
        await tx.siteMembership.upsert({
          where,
          create: { userId: newOwnerId, siteId, role: 'CLIENT_OWNER' },
          update: { role: 'CLIENT_OWNER' },
        });
        await audit(tx, actor, request, {
          action: mine ? 'site_membership.update' : 'site_membership.create',
          entityType: 'SiteMembership',
          entityId: `${newOwnerId}:${siteId}`,
          ...(mine && { before: { role: mine.role } }),
          after: { role: 'CLIENT_OWNER' },
        });
      }
      // The former owner stays on the site as Client admin.
      for (const old of members.filter(
        (m) => m.siteId === siteId && m.role === 'CLIENT_OWNER' && m.userId !== newOwnerId,
      )) {
        await tx.siteMembership.update({
          where: { userId_siteId: { userId: old.userId, siteId } },
          data: { role: 'CLIENT_ADMIN' },
        });
        await audit(tx, actor, request, {
          action: 'site_membership.update',
          entityType: 'SiteMembership',
          entityId: `${old.userId}:${siteId}`,
          before: { role: 'CLIENT_OWNER' },
          after: { role: 'CLIENT_ADMIN' },
        });
      }
    }

    // Exactly one owner, checked before the transaction commits.
    const left = await tx.siteMembership.findMany({
      where: { siteId: { in: siteIds }, role: 'CLIENT_OWNER' },
      distinct: ['userId'],
      select: { userId: true },
    });
    if (left.length !== 1) throw new Error('A client must have exactly one owner');

    await audit(tx, actor, request, {
      action: 'client.transfer_ownership',
      entityType: 'Client',
      entityId: clientId,
      before: { owners: [...owners] },
      after: { owner: newOwnerId },
    });
    return { ok: true } as const;
  });
}
