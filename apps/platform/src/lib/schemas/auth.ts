// Limits shared by the server and the forms (SEC-001, SEC-003..005). No server-only imports here.
import { z } from 'zod';

export const MINUTE = 60_000;
export const HOUR = 60 * MINUTE;

/** SEC-003: idle timeout of a session. */
export const IDLE_MS = { staff: 12 * HOUR, client: 7 * 24 * HOUR } as const;
/** SEC-004: this many failures inside the window locks for LOCK_MS. */
export const MAX_FAILURES = 5;
export const FAILURE_WINDOW_MS = 15 * MINUTE;
export const LOCK_MS = 15 * MINUTE;
/** SEC-005: single-use token lifetimes. */
export const INVITE_MS = 48 * HOUR;
export const RESET_MS = 30 * MINUTE;
/** 02 section 2 gives no lifetime for the email confirmation; the reset lifetime is used (Q-047). */
export const EMAIL_CHANGE_MS = RESET_MS;

/** Screen audience: hub.* signs in staff, app.* signs in clients (D-062). */
export type Audience = 'staff' | 'client';

export const MESSAGES = {
  badLogin: 'Email or password is wrong',
  locked: 'Your account is locked for 15 minutes',
  forgotSent: "If that email exists, we've sent a link",
  badCode: 'That code is wrong',
  attemptEnded: 'Please sign in again',
  badReset: 'This link has expired. Ask for a new one',
  badInvite: 'This invitation has expired: ask for a new invitation',
  breached: 'This password is too common. Choose another',
  wrongPassword: 'Current password is wrong',
  emailTaken: 'That email cannot be used',
} as const;

// API-005: trimmed and length-capped. Passwords are never trimmed.
export const emailSchema = z.string().trim().toLowerCase().pipe(z.email().max(254));
export const newPasswordSchema = z
  .string()
  .min(10, 'Use at least 10 characters')
  .max(128, 'Use at most 128 characters');
const givenPassword = z.string().min(1, 'Enter your password').max(128);
export const nameSchema = z.string().trim().min(1, 'Enter your name').max(100);
/** Screen specs 1: phone stored as E.164, +91 by default. Empty means no phone. */
export const phoneSchema = z
  .string()
  .max(20)
  .transform((value) => value.replace(/[\s-]/g, ''))
  .transform((value) => (/^\d{10}$/.test(value) ? `+91${value}` : value === '+91' ? '' : value))
  .pipe(z.string().regex(/^(\+[1-9]\d{7,14})?$/, 'Enter a valid phone number'));

const twice = <T extends { password: string; confirm: string }>(value: T) =>
  value.password === value.confirm;
const twiceError = { path: ['confirm'], message: 'The passwords do not match' };

export const loginSchema = z.strictObject({ email: emailSchema, password: givenPassword });
export const otpSchema = z.strictObject({ code: z.string().regex(/^\d{6}$/, 'Enter 6 digits') });
export const forgotSchema = z.strictObject({ email: emailSchema });
export const resetSchema = z
  .strictObject({ password: newPasswordSchema, confirm: z.string() })
  .refine(twice, twiceError);
export const inviteSchema = z
  .strictObject({ name: nameSchema, password: newPasswordSchema, confirm: z.string() })
  .refine(twice, twiceError);
export const profileSchema = z.strictObject({ name: nameSchema, phone: phoneSchema.default('') });
export const passwordChangeSchema = z
  .strictObject({ current: givenPassword, password: newPasswordSchema, confirm: z.string() })
  .refine(twice, twiceError);
export const emailChangeSchema = z.strictObject({ email: emailSchema });

/** 02 section 2: strength meter, from length and character kinds (D-062). 0 to 4. */
export function strength(password: string): number {
  if (password.length < 10) return 0;
  const kinds = [/[a-z]/, /[A-Z]/, /\d/, /[^a-zA-Z0-9]/].filter((kind) => kind.test(password));
  return Math.min(4, 1 + (password.length >= 14 ? 1 : 0) + Math.max(0, kinds.length - 1));
}
