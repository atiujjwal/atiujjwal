// SEC-003, SEC-005: random tokens, stored only as keyed hashes; signed session cookie values.
import { createHmac, randomBytes, timingSafeEqual } from 'node:crypto';
import { env } from '../../../env';

const hmac = (key: string, value: string) =>
  createHmac('sha256', key).update(value).digest('base64url');

export const newToken = (): string => randomBytes(32).toString('base64url');
/** 05 section 1: HASH_PEPPER is added to token and IP hashes. */
export const hashToken = (value: string): string => hmac(env().HASH_PEPPER, value);
export const signToken = (token: string): string => `${token}.${hmac(env().SESSION_SECRET, token)}`;

/** The token inside a cookie value, or null if the signature is not ours. */
export function readSigned(value: string | undefined): string | null {
  const [token, signature, extra] = value?.split('.') ?? [];
  if (!token || !signature || extra !== undefined) return null;
  const expected = Buffer.from(hmac(env().SESSION_SECRET, token));
  const given = Buffer.from(signature);
  return given.length === expected.length && timingSafeEqual(given, expected) ? token : null;
}
