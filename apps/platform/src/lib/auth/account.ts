// /account: the signed-in user changes their own profile and password (02 section 2).
import { authContext, withTenant } from '@platform/db';
import { audit, type RequestInfo } from '../audit/audit';
import { hashPassword, isBreached, verifyPassword } from './password';
import { MESSAGES } from '../schemas/auth';
import type { Result } from './links';
import { actorOf, updateAccount, type Account } from './users';

export async function updateProfile(
  account: Account,
  input: { name: string; phone: string },
  request: RequestInfo,
): Promise<void> {
  // Staff users have no phone number (01 section 3).
  const phone = account.kind === 'client' ? input.phone || null : null;
  await withTenant(authContext(), async (tx) => {
    if (account.kind === 'staff') await updateAccount(tx, account, { name: input.name });
    else
      await tx.clientUser.update({ where: { id: account.id }, data: { name: input.name, phone } });
    await audit(tx, actorOf(account), request, {
      action: 'account.update',
      entityType: account.kind === 'staff' ? 'StaffUser' : 'ClientUser',
      entityId: account.id,
      before: { name: account.name, phone: account.phone },
      after: { name: input.name, phone },
    });
  });
}

export async function changePassword(
  account: Account,
  input: { current: string; password: string },
  request: RequestInfo,
): Promise<Result> {
  if (!(await verifyPassword(account.passwordHash, input.current)))
    return { ok: false, error: MESSAGES.wrongPassword };
  if (isBreached(input.password)) return { ok: false, error: MESSAGES.breached };
  const passwordHash = await hashPassword(input.password);
  await withTenant(authContext(), async (tx) => {
    await updateAccount(tx, account, { passwordHash });
    await audit(tx, actorOf(account), request, {
      action: 'account.password_change',
      entityType: account.kind === 'staff' ? 'StaffUser' : 'ClientUser',
      entityId: account.id,
    });
  });
  return { ok: true };
}
