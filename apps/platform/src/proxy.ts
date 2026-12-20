// SPEC-05 host routing (Next.js 16 calls middleware "proxy").
import { NextResponse, type NextRequest } from 'next/server';
import { env } from '../env';
import { cookieOptions, SESSION_COOKIE } from './lib/auth/cookie';
import { internalPath } from './lib/hosts';
import { IDLE_MS } from './lib/schemas/auth';

export function proxy(request: NextRequest): NextResponse {
  const { pathname } = request.nextUrl;
  const path = internalPath(request.headers.get('host'), pathname, env());
  if (path === null) return NextResponse.next();
  const url = request.nextUrl.clone();
  url.pathname = path;
  return keepSignedIn(request, NextResponse.rewrite(url));
}

// SEC-003: the timeout is idle time, so each page view renews the cookie; the server still decides.
// GET only, so this never overwrites the cookie a sign-in or sign-out action is setting.
function keepSignedIn(request: NextRequest, response: NextResponse): NextResponse {
  const value = request.cookies.get(SESSION_COOKIE)?.value;
  const host = request.headers.get('host')?.toLowerCase();
  const { HUB_URL, APP_URL } = env();
  const idle =
    host === new URL(HUB_URL).host
      ? IDLE_MS.staff
      : host === new URL(APP_URL).host
        ? IDLE_MS.client
        : null;
  if (value && idle && request.method === 'GET')
    response.cookies.set(SESSION_COOKIE, value, cookieOptions(idle));
  return response;
}

export const config = { matcher: ['/((?!_next/|favicon.ico).*)'] };
