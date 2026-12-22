'use server';
// Screen 3.7 Plans and catalogue. RBAC-001: permission first (plan catalogue = platform.settings, SPEC-04).
// SEC-025: the audit rows are written by the functions in lib/catalog.ts.
import { Prisma } from '@platform/db';
import { revalidatePath } from 'next/cache';
import { requestInfo, requireSession } from '../../../../../lib/auth/request';
import { requirePermission } from '../../../../../lib/auth/permissions';
import { actorOf } from '../../../../../lib/auth/users';
import { saveAddOn, saveCreditPack, saveCreditWeight, savePlan } from '../../../../../lib/catalog';
import {
  addOnSchema,
  creditPackSchema,
  creditWeightSchema,
  planSchema,
} from '../../../../../lib/schemas/catalog';

export type CatalogFormState = { error?: string; message?: string };

const INVALID = 'Check the form and try again';
const GONE = 'This item no longer exists. Reload the page';
const CLASH = 'Someone else saved this at the same moment. Reload the page and try again';

/** Unique-index clash: a second save of the same plan version, or a repeated add-on key. */
const isClash = (error: unknown) =>
  error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002';

async function context() {
  const { tenant } = await requirePermission('platform.settings');
  const session = await requireSession();
  return { tenant, actor: actorOf(session.account), request: await requestInfo() };
}

export async function savePlanAction(planId: string, values: unknown): Promise<CatalogFormState> {
  const c = await context();
  const input = planSchema.safeParse(values);
  if (!input.success) return { error: INVALID };
  try {
    const result = await savePlan(c.tenant, c.actor, c.request, planId, input.data);
    if (result === 'notfound') return { error: GONE };
    revalidatePath('/plans');
    if (result === 'unchanged') return { message: 'Nothing changed' };
    return {
      message: result.version
        ? `Saved as version ${result.version}. Existing subscribers keep their version`
        : 'Plan saved',
    };
  } catch (error) {
    if (isClash(error)) return { error: CLASH };
    throw error;
  }
}

/** id null creates an add-on. */
export async function saveAddOnAction(id: string | null, values: unknown): Promise<CatalogFormState> {
  const c = await context();
  const input = addOnSchema.safeParse(values);
  if (!input.success) return { error: INVALID };
  try {
    const result = await saveAddOn(c.tenant, c.actor, c.request, id, input.data);
    if (result === 'notfound') return { error: GONE };
    revalidatePath('/plans');
    return { message: result === 'unchanged' ? 'Nothing changed' : 'Add-on saved' };
  } catch (error) {
    if (isClash(error)) return { error: 'An add-on with this key already exists' };
    throw error;
  }
}

/** id null creates a credit pack. */
export async function saveCreditPackAction(id: string | null, values: unknown): Promise<CatalogFormState> {
  const c = await context();
  const input = creditPackSchema.safeParse(values);
  if (!input.success) return { error: INVALID };
  const result = await saveCreditPack(c.tenant, c.actor, c.request, id, input.data);
  if (result === 'notfound') return { error: GONE };
  revalidatePath('/plans');
  return { message: result === 'unchanged' ? 'Nothing changed' : 'Credit pack saved' };
}

export async function saveCreditWeightAction(values: unknown): Promise<CatalogFormState> {
  const c = await context();
  const input = creditWeightSchema.safeParse(values);
  if (!input.success) return { error: INVALID };
  const result = await saveCreditWeight(c.tenant, c.actor, c.request, input.data);
  revalidatePath('/plans');
  return { message: result === 'unchanged' ? 'Nothing changed' : 'Credit weight saved' };
}
