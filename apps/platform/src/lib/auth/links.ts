// SEC-005: single-use, hashed, expiring tokens for reset, invitation and email change.
import { authContext, withTenant, type Prisma } from '@platform/db';
import { z } from 'zod';
import { audit, type Actor, type RequestInfo } from '../audit/audit';
import { link, sendEmailChange, sendInvite, sendReset } from './emails';
import { hashPassword, isBreached } from './password';
import { EMAIL_CHANGE_MS, INVITE_MS, MESSAGES, RESET_MS, type Audience } from '../schemas/auth';
import { revokeSessions } from './sessions';
import { hashToken, newToken } from './tokens';
import { actorOf, findAccount, updateAccount, type Account } from './users';

type Purpose = 'INVITE' | 'PASSWORD_RESET' | 'EMAIL_CHANGE';
export type Result = { ok: true } | { ok: false; error: string };

const lifetime = { INVITE: INVITE_MS, PASSWORD_RESET: RESET_MS, EMAIL_CHANGE: EMAIL_CHANGE_MS };

const invitePayload = z.object({
  invitedByName: z.string(),
  role: z.string(),
  siteNames: z.array(z.string()),
});
export type InviteDetails = z.infer<typeof invitePayload>;

const entity = (kind: Audience) => (kind === 'staff' ? 'StaffUser' : 'ClientUser');

/** Creates a token and retires the user's earlier ones of the same purpose. */
async function issue(
  tx: Prisma.TransactionClient,
  purpose: Purpose,
  account: Account,
  actor: Actor,
  request: RequestInfo,
  email: string,
  payload?: InviteDetails,
): Promise<string> {
  const owner = account.kind === 'staff' ? { staffId: account.id } : { clientUserId: account.id };
  await tx.authToken.updateMany({
    where: { purpose, usedAt: null, ...owner },
    data: { usedAt: new Date() },
  });
  const token = newToken();
  const row = await tx.authToken.create({
    data: {
      purpose,
      tokenHash: hashToken(token),
      email,
      ...owner,
      payload,
      expiresAt: new Date(Date.now() + lifetime[purpose]),
    },
  });
  await audit(tx, actor, request, {
    action: 'auth_token.create',
    entityType: 'AuthToken',
    entityId: row.id,
    after: { purpose },
  });
  return token;
}

/** The unused, unexpired token row for this audience, or null. */
async function peek(tx: Prisma.TransactionClient, kind: Audience, purpose: Purpose, token: string) {
  const row = await tx.authToken.findUnique({ where: { tokenHash: hashToken(token) } });
  const userId = kind === 'staff' ? row?.staffId : row?.clientUserId;
  if (!row || !userId || row.purpose !== purpose || row.usedAt) return null;
  if (row.expiresAt.getTime() <= Date.now()) return null;
  const account = await findAccount(tx, kind, { id: userId });
  return account ? { row, account } : null;
}

/** Marks the token used; false if someone else used it first. */
async function spend(tx: Prisma.TransactionClient, id: string): Promise<boolean> {
  const { count } = await tx.authToken.updateMany({
    where: { id, usedAt: null },
    data: { usedAt: new Date() },
  });
  return count === 1;
}

/** Says nothing about whether the account exists (02 section 2). */
export async function requestReset(
  kind: Audience,
  email: string,
  request: RequestInfo,
): Promise<void> {
  const token = await withTenant(authContext(), async (tx) => {
    const account = await findAccount(tx, kind, { email });
    if (!account?.canSignIn) return null;
    return issue(tx, 'PASSWORD_RESET', account, actorOf(account), request, email);
  });
  if (token) await sendReset(email, link(kind, `/reset/${token}`));
}

export const resetIsValid = (kind: Audience, token: string): Promise<boolean> =>
  withTenant(authContext(), async (tx) => !!(await peek(tx, kind, 'PASSWORD_RESET', token)));

/** T-P0-05: single use, 30 minutes, and every session is revoked. */
export async function resetPassword(
  kind: Audience,
  token: string,
  password: string,
  request: RequestInfo,
): Promise<Result> {
  if (isBreached(password)) return { ok: false, error: MESSAGES.breached };
  const passwordHash = await hashPassword(password);
  return withTenant(authContext(), async (tx): Promise<Result> => {
    const found = await peek(tx, kind, 'PASSWORD_RESET', token);
    if (!found?.account.canSignIn || !(await spend(tx, found.row.id)))
      return { ok: false, error: MESSAGES.badReset };
    const { account } = found;
    await updateAccount(tx, account, { passwordHash });
    await audit(tx, actorOf(account), request, {
      action: 'auth.password_reset',
      entityType: entity(kind),
      entityId: account.id,
    });
    await revokeSessions(tx, account, request);
    return { ok: true };
  });
}

/**
 * Invites an existing user whose status is INVITED. No screen calls this yet (D-062); the caller
 * must have checked the permission to invite (SEC-010).
 */
export async function createInvite(
  kind: Audience,
  userId: string,
  details: InviteDetails,
  actor: Actor,
  request: RequestInfo,
): Promise<void> {
  const invite = await withTenant(authContext(), async (tx) => {
    const account = await findAccount(tx, kind, { id: userId });
    if (account?.status !== 'INVITED') throw new Error('Only an invited user can be invited');
    const token = await issue(tx, 'INVITE', account, actor, request, account.email, details);
    return { email: account.email, token };
  });
  await sendInvite(invite.email, link(kind, `/invite/${invite.token}`));
}

export async function findInvite(kind: Audience, token: string) {
  return withTenant(authContext(), async (tx) => {
    const found = await peek(tx, kind, 'INVITE', token);
    if (found?.account.status !== 'INVITED') return null;
    return { name: found.account.name, ...invitePayload.parse(found.row.payload) };
  });
}

/** T-P0-06: refused after 48 hours. */
export async function acceptInvite(
  kind: Audience,
  token: string,
  input: { name: string; password: string },
  request: RequestInfo,
): Promise<Result> {
  if (isBreached(input.password)) return { ok: false, error: MESSAGES.breached };
  const passwordHash = await hashPassword(input.password);
  return withTenant(authContext(), async (tx): Promise<Result> => {
    const found = await peek(tx, kind, 'INVITE', token);
    if (found?.account.status !== 'INVITED' || !(await spend(tx, found.row.id)))
      return { ok: false, error: MESSAGES.badInvite };
    const { account } = found;
    await updateAccount(tx, account, { name: input.name, passwordHash, status: 'ACTIVE' });
    await audit(tx, actorOf(account), request, {
      action: 'auth.invite_accept',
      entityType: entity(kind),
      entityId: account.id,
      before: { name: account.name, status: account.status },
      after: { name: input.name, status: 'ACTIVE' },
    });
    return { ok: true };
  });
}

/** 02 section 2: the new address gets a confirmation first. */
export async function requestEmailChange(
  account: Account,
  email: string,
  request: RequestInfo,
): Promise<Result> {
  const token = await withTenant(authContext(), async (tx) => {
    if (await findAccount(tx, account.kind, { email })) return null;
    return issue(tx, 'EMAIL_CHANGE', account, actorOf(account), request, email);
  });
  if (!token) return { ok: false, error: MESSAGES.emailTaken };
  await sendEmailChange(email, link(account.kind, `/account/email/${token}`));
  return { ok: true };
}

export async function confirmEmailChange(
  kind: Audience,
  token: string,
  request: RequestInfo,
): Promise<Result> {
  return withTenant(authContext(), async (tx): Promise<Result> => {
    const found = await peek(tx, kind, 'EMAIL_CHANGE', token);
    if (!found?.account.canSignIn) return { ok: false, error: MESSAGES.badReset };
    const { account, row } = found;
    if (await findAccount(tx, kind, { email: row.email }))
      return { ok: false, error: MESSAGES.emailTaken };
    if (!(await spend(tx, row.id))) return { ok: false, error: MESSAGES.badReset };
    await updateAccount(tx, account, { email: row.email });
    await audit(tx, actorOf(account), request, {
      action: 'account.email_change',
      entityType: entity(kind),
      entityId: account.id,
      before: { email: account.email },
      after: { email: row.email },
    });
    return { ok: true };
  });
}
