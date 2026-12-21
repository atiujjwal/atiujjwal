// SEC-003: the session cookie, and who is calling. Server only.
import { randomUUID } from 'node:crypto';
import { cookies, headers } from 'next/headers';
import { redirect } from 'next/navigation';
import { env } from '../../../env';
import { IDLE_MS, type Audience } from '../schemas/auth';
import type { RequestInfo } from '../audit/audit';
import { SESSION_COOKIE, cookieOptions } from './cookie';
import { findSession, type Session } from './sessions';
import { readSigned, signToken } from './tokens';

/** Taken from the host, never from anything the form sends (D-062). */
export async function audience(): Promise<Audience> {
  const host = (await headers()).get('host')?.toLowerCase();
  if (host === new URL(env().HUB_URL).host) return 'staff';
  if (host === new URL(env().APP_URL).host) return 'client';
  throw new Error('Sign-in is served on the Hub and Dashboard hosts only');
}

export async function requestInfo(): Promise<RequestInfo> {
  const all = await headers();
  return {
    ip: all.get('x-forwarded-for')?.split(',')[0]?.trim() || 'unknown',
    userAgent: (all.get('user-agent') ?? 'unknown').slice(0, 300),
    requestId: randomUUID(),
  };
}

export async function sessionToken(): Promise<string | null> {
  return readSigned((await cookies()).get(SESSION_COOKIE)?.value);
}

export async function setSessionCookie(kind: Audience, token: string): Promise<void> {
  (await cookies()).set(SESSION_COOKIE, signToken(token), cookieOptions(IDLE_MS[kind]));
}

export async function clearSessionCookie(): Promise<void> {
  (await cookies()).delete(SESSION_COOKIE);
}

export async function currentSession(): Promise<Session | null> {
  const token = await sessionToken();
  return token ? findSession(token, await audience()) : null;
}

/** The signed-in session; anyone else is sent to sign in (T-P0-02). */
export async function requireSession(): Promise<Session> {
  const session = await currentSession();
  if (!session) redirect('/login');
  if (!session.verified) redirect('/login/mfa');
  return session;
}
