// RBAC-001: every server action and API route asks here before it does anything.
import type { Permission, TenantContext } from '@platform/db';
import { forbidden } from 'next/navigation';
import { authorize, loadAccess, type Access } from './access';
import { requireSession } from './request';

export async function requirePermission(
  permission: Permission,
  on: { siteId?: string } = {},
): Promise<{ access: Access; tenant: TenantContext }> {
  const access = await loadAccess(await requireSession());
  const tenant = access && (await authorize(access, permission, on.siteId));
  if (!access || !tenant) forbidden();
  return { access, tenant };
}
