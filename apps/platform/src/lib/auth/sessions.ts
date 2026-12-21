// SEC-003: server-stored sessions with an idle timeout that users can see and revoke.
import { authContext, withTenant, type Prisma } from '@platform/db';
import { audit, type RequestInfo } from '../audit/audit';
import { IDLE_MS, MINUTE, type Audience } from '../schemas/auth';
import { hashToken, newToken } from './tokens';
import { actorOf, findAccount, sessionOwner, type Account } from './users';

export interface Session {
  id: string;
  account: Account;
  /** False until the OTP step is passed (D-020): such a session opens nothing. */
  verified: boolean;
}

const expiry = (kind: Audience) => new Date(Date.now() + IDLE_MS[kind]);

/** Starts a session that still needs the OTP step. Returns the token for the cookie. */
export async function openSession(
  tx: Prisma.TransactionClient,
  account: Account,
  request: RequestInfo,
): Promise<string> {
  const token = newToken();
  const now = new Date();
  const session = await tx.session.create({
    data: {
      ...sessionOwner(account),
      tokenHash: hashToken(token),
      ip: request.ip,
      userAgent: request.userAgent,
      createdAt: now,
      lastSeenAt: now,
      expiresAt: expiry(account.kind),
    },
  });
  await audit(tx, actorOf(account), request, {
    action: 'session.create',
    entityType: 'Session',
    entityId: session.id,
  });
  return token;
}

/** The live session behind a token, for this audience only. Reading it keeps it alive. */
export async function findSession(token: string, kind: Audience): Promise<Session | null> {
  return withTenant(authContext(), async (tx) => {
    const row = await tx.session.findUnique({ where: { tokenHash: hashToken(token) } });
    const userId = kind === 'staff' ? row?.staffId : row?.clientUserId;
    if (!row || !userId || row.revokedAt) return null;
    const now = Date.now();
    if (row.expiresAt.getTime() <= now || now - row.lastSeenAt.getTime() >= IDLE_MS[kind])
      return null;
    const account = await findAccount(tx, kind, { id: userId });
    if (!account?.canSignIn) return null;
    // Activity time only, at most once a minute; not a change to audit.
    if (now - row.lastSeenAt.getTime() >= MINUTE) {
      await tx.session.update({
        where: { id: row.id },
        data: { lastSeenAt: new Date(now), expiresAt: expiry(kind) },
      });
    }
    return { id: row.id, account, verified: row.mfaPassedAt !== null };
  });
}

/** Active signed-in sessions, newest activity first (/account). */
export async function listSessions(account: Account) {
  return withTenant(authContext(), (tx) =>
    tx.session.findMany({
      where: {
        ...sessionOwner(account),
        revokedAt: null,
        mfaPassedAt: { not: null },
        expiresAt: { gt: new Date() },
      },
      orderBy: { lastSeenAt: 'desc' },
      select: { id: true, ip: true, userAgent: true, lastSeenAt: true },
    }),
  );
}

/** Revokes the user's own sessions: one by id, or all of them. */
export async function revokeSessions(
  tx: Prisma.TransactionClient,
  account: Account,
  request: RequestInfo,
  sessionId?: string,
): Promise<void> {
  const rows = await tx.session.findMany({
    where: { ...sessionOwner(account), revokedAt: null, ...(sessionId && { id: sessionId }) },
    select: { id: true },
  });
  for (const { id } of rows) {
    await tx.session.update({ where: { id }, data: { revokedAt: new Date() } });
    await audit(tx, actorOf(account), request, {
      action: 'session.revoke',
      entityType: 'Session',
      entityId: id,
    });
  }
}

export const signOut = (account: Account, request: RequestInfo, sessionId?: string) =>
  withTenant(authContext(), (tx) => revokeSessions(tx, account, request, sessionId));
