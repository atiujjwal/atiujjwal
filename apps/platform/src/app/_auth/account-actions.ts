'use server';
// /account. Each action needs a signed-in session and touches only that user's own records
// (SEC-010; role permissions arrive with requirePermission in P0-08).
import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { z } from 'zod';
import { changePassword, updateProfile } from '../../lib/auth/account';
import { requestEmailChange } from '../../lib/auth/links';
import { clearSessionCookie, requestInfo, requireSession } from '../../lib/auth/request';
import { signOut } from '../../lib/auth/sessions';
import { emailChangeSchema, passwordChangeSchema, profileSchema } from '../../lib/schemas/auth';
import type { FormState } from './form';

const invalid: FormState = { error: 'Check the form and try again' };

export async function profileAction(values: unknown): Promise<FormState> {
  const { account } = await requireSession();
  const input = profileSchema.safeParse(values);
  if (!input.success) return invalid;
  await updateProfile(account, input.data, await requestInfo());
  revalidatePath('/account');
  return { message: 'Profile saved' };
}

export async function passwordAction(values: unknown): Promise<FormState> {
  const { account } = await requireSession();
  const input = passwordChangeSchema.safeParse(values);
  if (!input.success) return invalid;
  const result = await changePassword(account, input.data, await requestInfo());
  return result.ok ? { message: 'Password changed' } : { error: result.error };
}

export async function emailAction(values: unknown): Promise<FormState> {
  const { account } = await requireSession();
  const input = emailChangeSchema.safeParse(values);
  if (!input.success) return invalid;
  const result = await requestEmailChange(account, input.data.email, await requestInfo());
  return result.ok
    ? { message: 'Check the new address for a confirmation link' }
    : { error: result.error };
}

export async function signOutAction(sessionId: string): Promise<void> {
  const session = await requireSession();
  const id = z.uuid().parse(sessionId);
  await signOut(session.account, await requestInfo(), id);
  if (id !== session.id) return revalidatePath('/account');
  await clearSessionCookie();
  redirect('/login');
}

export async function signOutEverywhereAction(): Promise<void> {
  const { account } = await requireSession();
  await signOut(account, await requestInfo());
  await clearSessionCookie();
  redirect('/login');
}
