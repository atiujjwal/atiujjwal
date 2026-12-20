// SPEC-05 host routing (Next.js 16 calls middleware "proxy").
import { NextResponse, type NextRequest } from 'next/server';
import { env } from '../env';
import { internalPath } from './lib/hosts';

export function proxy(request: NextRequest): NextResponse {
  const { pathname } = request.nextUrl;
  const path = internalPath(request.headers.get('host'), pathname, env());
  if (path === null) return NextResponse.next();
  const url = request.nextUrl.clone();
  url.pathname = path;
  return NextResponse.rewrite(url);
}

export const config = { matcher: ['/((?!_next/|favicon.ico).*)'] };
