// SEC-004 lockout, D-020 password then OTP, T-P0-03, T-P0-04.
import { createAdapters } from '@platform/adapters';
import { authContext, withTenant, type Prisma } from '@platform/db';
import { audit, type RequestInfo } from '../audit/audit';
import { sendLockout, sendNewDevice } from './emails';
import { verifyPassword } from './password';
import { FAILURE_WINDOW_MS, LOCK_MS, MAX_FAILURES, MESSAGES, type Audience } from '../schemas/auth';
import { findSession, openSession } from './sessions';
import { hashToken } from './tokens';
import { actorOf, findAccount, sessionOwner, updateAccount } from './users';

/** True if any 5 failures fell inside 15 minutes and the 5th is under 15 minutes old. */
export function isLocked(failures: Date[], now = Date.now()): boolean {
  const times = failures.map((d) => d.getTime()).sort((a, b) => a - b);
  return times.some((last, i) => {
    const first = times[i - (MAX_FAILURES - 1)];
    return first !== undefined && last - first <= FAILURE_WINDOW_MS && now - last < LOCK_MS;
  });
}

// Attempts for one account or address wait for each other, so parallel guesses cannot slip past.
async function guard(tx: Prisma.TransactionClient, email: string, ipHash: string) {
  for (const key of [`login:email:${email}`, `login:ip:${ipHash}`].sort()) {
    await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${key}))`;
  }
}

async function failures(
  tx: Prisma.TransactionClient,
  where: { email: string } | { ipHash: string },
) {
  const rows = await tx.loginAttempt.findMany({
    where: {
      ...where,
      success: false,
      createdAt: { gt: new Date(Date.now() - FAILURE_WINDOW_MS - LOCK_MS) },
    },
    select: { createdAt: true },
  });
  return rows.map((row) => row.createdAt);
}

const locked = async (tx: Prisma.TransactionClient, email: string, ipHash: string) =>
  isLocked(await failures(tx, { email })) || isLocked(await failures(tx, { ipHash }));

/** Records a failure; returns true if it is the one that locks. */
async function recordFailure(tx: Prisma.TransactionClient, email: string, ipHash: string) {
  await tx.loginAttempt.create({ data: { email, ipHash, success: false, createdAt: new Date() } });
  return locked(tx, email, ipHash);
}

export type LoginResult = { ok: true; token: string } | { ok: false; error: string };

export async function login(
  kind: Audience,
  input: { email: string; password: string },
  request: RequestInfo,
): Promise<LoginResult> {
  const { email } = input;
  const ipHash = hashToken(request.ip);
  // Mail goes out after the transaction has committed.
  const after: (() => Promise<void>)[] = [];
  const result = await withTenant(authContext(), async (tx): Promise<LoginResult> => {
    await guard(tx, email, ipHash);
    if (await locked(tx, email, ipHash)) return { ok: false, error: MESSAGES.locked };
    const account = await findAccount(tx, kind, { email });
    const matches = await verifyPassword(account?.passwordHash ?? null, input.password);
    if (!account?.canSignIn || !matches) {
      if ((await recordFailure(tx, email, ipHash)) && account) {
        await audit(tx, actorOf(account), request, {
          action: 'auth.lockout',
          entityType: kind === 'staff' ? 'StaffUser' : 'ClientUser',
          entityId: account.id,
        });
        after.push(() => sendLockout(account.email));
      }
      return { ok: false, error: MESSAGES.badLogin };
    }
    after.push(() => createAdapters().otp.start({ userId: account.id, email: account.email }));
    return { ok: true, token: await openSession(tx, account, request) };
  });
  for (const task of after) await task();
  return result;
}

export type OtpResult = { ok: true } | { ok: false; error: string; ended: boolean };

/** The second step. Wrong codes count as failures; five end the attempt (02 section 2). */
export async function verifyOtp(
  kind: Audience,
  token: string,
  code: string,
  request: RequestInfo,
): Promise<OtpResult> {
  const ended = { ok: false, error: MESSAGES.attemptEnded, ended: true } as const;
  const session = await findSession(token, kind);
  if (!session) return ended;
  if (session.verified) return { ok: true };
  const { account } = session;
  const matches = await createAdapters().otp.verify({ userId: account.id, code });
  const ipHash = hashToken(request.ip);
  const after: (() => Promise<void>)[] = [];
  const result = await withTenant(authContext(), async (tx): Promise<OtpResult> => {
    await guard(tx, account.email, ipHash);
    const revoke = async () => {
      await tx.session.update({ where: { id: session.id }, data: { revokedAt: new Date() } });
      await audit(tx, actorOf(account), request, {
        action: 'session.revoke',
        entityType: 'Session',
        entityId: session.id,
      });
    };
    if (await locked(tx, account.email, ipHash)) {
      await revoke();
      return { ...ended, error: MESSAGES.locked };
    }
    if (!matches) {
      if (!(await recordFailure(tx, account.email, ipHash)))
        return { ok: false, error: MESSAGES.badCode, ended: false };
      await revoke();
      after.push(() => sendLockout(account.email));
      return { ...ended, error: MESSAGES.locked };
    }
    // SEC-004: a new device is a user agent no earlier sign-in used; the first sign-in is not one.
    const earlier = await tx.session.findMany({
      where: { ...sessionOwner(account), mfaPassedAt: { not: null } },
      select: { userAgent: true },
    });
    if (earlier.length > 0 && !earlier.some((s) => s.userAgent === request.userAgent))
      after.push(() => sendNewDevice(account.email, request.userAgent));
    const now = new Date();
    await tx.session.update({ where: { id: session.id }, data: { mfaPassedAt: now } });
    await updateAccount(tx, account, { lastLoginAt: now });
    await tx.loginAttempt.create({
      data: { email: account.email, ipHash, success: true, createdAt: now },
    });
    await audit(tx, actorOf(account), request, {
      action: 'auth.login',
      entityType: 'Session',
      entityId: session.id,
    });
    return { ok: true };
  });
  for (const task of after) await task();
  return result;
}
