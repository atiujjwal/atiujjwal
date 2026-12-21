'use server';
// MOCK-002: the Clear button. Needs a signed-in staff session; writes an audit row (SEC-025).
import { revalidatePath } from 'next/cache';
import { requestInfo, requireSession } from '../../../../../../lib/auth/request';
import { clearOutbox } from '../../../../../../lib/outbox';

export async function clearOutboxAction(): Promise<void> {
  const session = await requireSession();
  await clearOutbox(session, await requestInfo());
  revalidatePath('/system/outbox');
}
