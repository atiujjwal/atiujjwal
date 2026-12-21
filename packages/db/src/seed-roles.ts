// RBAC-005: writes the default roles. Adds what is missing and removes nothing (D-064).
import { authContext, withTenant } from './tenant';
import { CLIENT_ROLE_PERMISSIONS, STAFF_ROLE_PERMISSIONS } from './roles';

export async function seedRolePermissions(): Promise<number> {
  const data = Object.entries({ ...STAFF_ROLE_PERMISSIONS, ...CLIENT_ROLE_PERMISSIONS }).flatMap(
    ([role, permissions]) => permissions.map((permission) => ({ role, permission })),
  );
  return withTenant(authContext(), async (tx) => {
    const added = await tx.rolePermission.createManyAndReturn({ data, skipDuplicates: true });
    if (added.length > 0) {
      // SEC-025: one audit row per row created.
      await tx.auditLog.createMany({
        data: added.map((row) => ({
          actorType: 'SYSTEM' as const,
          action: 'role_permission.create',
          entityType: 'RolePermission',
          entityId: `${row.role}:${row.permission}`,
        })),
      });
    }
    return added.length;
  });
}
