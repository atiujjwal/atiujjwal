'use server';
// Sign-in, reset and invitation actions. They are for people who are not signed in yet, so there is
// no permission to check; each validates its input (API-005). CSRF: Next.js origin checks (SEC-022).
import { redirect } from 'next/navigation';
import {
  acceptInvite,
  confirmEmailChange,
  requestReset,
  resetPassword,
} from '../../lib/auth/links';
import { login, verifyOtp } from '../../lib/auth/login';
import {
  audience,
  clearSessionCookie,
  requestInfo,
  sessionToken,
  setSessionCookie,
} from '../../lib/auth/request';
import {
  forgotSchema,
  inviteSchema,
  loginSchema,
  MESSAGES,
  otpSchema,
  resetSchema,
} from '../../lib/schemas/auth';
import type { FormState } from './form';

const invalid: FormState = { error: 'Check the form and try again' };

export async function loginAction(values: unknown): Promise<FormState> {
  const input = loginSchema.safeParse(values);
  if (!input.success) return invalid;
  const kind = await audience();
  const result = await login(kind, input.data, await requestInfo());
  if (!result.ok) return { error: result.error };
  await setSessionCookie(kind, result.token);
  redirect('/login/mfa');
}

export async function otpAction(values: unknown): Promise<FormState> {
  const input = otpSchema.safeParse(values);
  if (!input.success) return invalid;
  const token = await sessionToken();
  if (!token) return { error: MESSAGES.attemptEnded };
  const result = await verifyOtp(await audience(), token, input.data.code, await requestInfo());
  if (!result.ok) {
    if (result.ended) await clearSessionCookie();
    return { error: result.error };
  }
  redirect('/');
}

export async function forgotAction(values: unknown): Promise<FormState> {
  const input = forgotSchema.safeParse(values);
  if (!input.success) return invalid;
  await requestReset(await audience(), input.data.email, await requestInfo());
  return { message: MESSAGES.forgotSent };
}

export async function resetAction(token: string, values: unknown): Promise<FormState> {
  const input = resetSchema.safeParse(values);
  if (!input.success) return invalid;
  const result = await resetPassword(
    await audience(),
    String(token),
    input.data.password,
    await requestInfo(),
  );
  if (!result.ok) return { error: result.error };
  await clearSessionCookie();
  redirect('/login');
}

export async function inviteAction(token: string, values: unknown): Promise<FormState> {
  const input = inviteSchema.safeParse(values);
  if (!input.success) return invalid;
  const result = await acceptInvite(
    await audience(),
    String(token),
    input.data,
    await requestInfo(),
  );
  if (!result.ok) return { error: result.error };
  redirect('/login');
}

export async function confirmEmailAction(token: string): Promise<FormState> {
  const result = await confirmEmailChange(await audience(), String(token), await requestInfo());
  return result.ok ? { message: 'Your email address is changed' } : { error: result.error };
}
