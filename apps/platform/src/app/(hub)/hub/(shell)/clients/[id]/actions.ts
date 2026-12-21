'use server';
// Screen 3.4 Details tab. RBAC-001: permission first. SEC-025: audit rows are written by updateClient.
import { revalidatePath } from 'next/cache';
import { requestInfo, requireSession } from '../../../../../../lib/auth/request';
import { requirePermission } from '../../../../../../lib/auth/permissions';
import { actorOf } from '../../../../../../lib/auth/users';
import { updateClient } from '../../../../../../lib/clients';
import { clientSchema } from '../../../../../../lib/schemas/client';

export type ClientFormState = { error?: string; message?: string };

export async function updateClientAction(id: string, values: unknown): Promise<ClientFormState> {
  const { tenant } = await requirePermission('clients.manage');
  const session = await requireSession();
  const input = clientSchema.safeParse(values);
  if (!input.success) return { error: 'Check the form and try again' };
  const found = await updateClient(
    tenant,
    actorOf(session.account),
    await requestInfo(),
    id,
    input.data,
  );
  if (!found) return { error: 'This client no longer exists' };
  revalidatePath('/clients');
  revalidatePath(`/clients/${id}`);
  return { message: 'Client details saved' };
}
