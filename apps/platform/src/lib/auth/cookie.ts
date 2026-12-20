// SEC-003: HTTP-only, Secure, SameSite=Lax, and no Domain, so hub.* and app.* keep their own.
export const SESSION_COOKIE = 'sid';

export const cookieOptions = (maxAgeMs: number) => ({
  httpOnly: true,
  secure: true,
  sameSite: 'lax' as const,
  path: '/',
  maxAge: Math.floor(maxAgeMs / 1000),
});
