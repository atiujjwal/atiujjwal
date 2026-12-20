// SEC-001: Argon2id hashes and the breached-password check.
import { randomBytes } from 'node:crypto';
import { hash, verify } from '@node-rs/argon2';

// The library's default algorithm is Argon2id.
export const hashPassword = (password: string): Promise<string> => hash(password);

let dummy: Promise<string> | undefined;

/**
 * T-P0-04: an unknown account still costs one Argon2 check, so timing does not reveal whether an
 * email exists.
 */
export async function verifyPassword(stored: string | null, password: string): Promise<boolean> {
  dummy ??= hash(randomBytes(32).toString('hex'));
  const matches = await verify(stored ?? (await dummy), password);
  return stored !== null && matches;
}

// Mock of the breached-password list (D-062): no outside service is called in development.
const breached = new Set([
  '1234567890',
  '0123456789',
  '1111111111',
  'password123',
  'password1234',
  'qwertyuiop',
  'qwerty12345',
  'iloveyou123',
  '1q2w3e4r5t',
  'abcdefghij',
]);

/** SEC-001. BREACHED_PASSWORD_CHECK=false turns it off (05 section 1). */
export function isBreached(password: string): boolean {
  if (process.env.BREACHED_PASSWORD_CHECK === 'false') return false;
  return breached.has(password.toLowerCase());
}
