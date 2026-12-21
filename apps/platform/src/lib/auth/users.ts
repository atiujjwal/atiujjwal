// Staff and client users behind one shape, so the auth flows are written once.
import type { Prisma } from '@platform/db';
import type { Actor } from '../audit/audit';
import type { Audience } from '../schemas/auth';

export interface Account {
  id: string;
  kind: Audience;
  clientId: string | null;
  name: string;
  email: string;
  phone: string | null;
  passwordHash: string | null;
  status: 'INVITED' | 'ACTIVE' | 'DISABLED';
  /** May sign in now: active, not deleted, and inside any access end date (RBAC-006). */
  canSignIn: boolean;
}

type Where = { id: string } | { email: string };

export async function findAccount(
  tx: Prisma.TransactionClient,
  kind: Audience,
  where: Where,
): Promise<Account | null> {
  if (kind === 'staff') {
    const user = await tx.staffUser.findUnique({ where });
    if (!user) return null;
    const open = !user.accessEndsAt || user.accessEndsAt > new Date();
    const { id, name, email, passwordHash, status } = user;
    const canSignIn = status === 'ACTIVE' && !user.deletedAt && open;
    return { id, kind, clientId: null, name, email, phone: null, passwordHash, status, canSignIn };
  }
  const user = await tx.clientUser.findUnique({ where });
  if (!user) return null;
  const { id, clientId, name, email, phone, passwordHash, status } = user;
  const canSignIn = status === 'ACTIVE' && !user.deletedAt;
  return { id, kind, clientId, name, email, phone, passwordHash, status, canSignIn };
}

export async function updateAccount(
  tx: Prisma.TransactionClient,
  account: Pick<Account, 'id' | 'kind'>,
  data: {
    name?: string;
    email?: string;
    passwordHash?: string;
    status?: 'ACTIVE';
    lastLoginAt?: Date;
  },
): Promise<void> {
  const where = { id: account.id };
  if (account.kind === 'staff') await tx.staffUser.update({ where, data });
  else await tx.clientUser.update({ where, data });
}

export const actorOf = (account: Pick<Account, 'id' | 'kind' | 'clientId'>): Actor => ({
  kind: account.kind,
  id: account.id,
  clientId: account.clientId,
});

export const sessionOwner = (account: Pick<Account, 'id' | 'kind'>) =>
  account.kind === 'staff' ? { staffId: account.id } : { clientUserId: account.id };
