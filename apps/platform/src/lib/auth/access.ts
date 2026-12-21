// Who is asking and what they may reach (RBAC-001..006). Server only. It reads users and memberships
// before a tenant is known, so it lives in the auth module (D-062).
import {
  authContext,
  withTenant,
  type ClientRole,
  type Permission,
  type Prisma,
  type StaffRole,
  type TenantContext,
} from '@platform/db';
import type { Session } from './sessions';

/** RBAC-004: a "View as client" session lasts this long. */
export const VIEW_AS_MS = 60 * 60_000;

/** What viewing as a client may use: read-only (RBAC-004, D-064). */
const VIEW_AS_PERMISSIONS: readonly Permission[] = [
  'enquiries.read',
  'bookings.read',
  'chatbot.read',
  'chatbot.transcripts',
  'activity.read',
];

export type Access =
  | {
      kind: 'staff';
      userId: string;
      role: StaffRole;
      /** RBAC-006: the only sites a scoped Developer may touch, else null. */
      scope: string[] | null;
    }
  | {
      kind: 'client';
      userId: string;
      clientId: string;
      memberships: { siteId: string; role: ClientRole }[];
    }
  | {
      kind: 'viewing';
      staffId: string;
      staffName: string;
      clientId: string;
      clientName: string;
      role: StaffRole;
      scope: string[] | null;
      siteIds: string[];
      endsAt: Date;
    };

export async function loadAccess(session: Session): Promise<Access | null> {
  const { account } = session;
  return withTenant(authContext(), async (tx) => {
    if (account.kind === 'client') {
      if (!account.clientId) return null;
      const memberships = await tx.siteMembership.findMany({
        // RBAC-002: only sites of the user's own client.
        where: { userId: account.id, site: { clientId: account.clientId, deletedAt: null } },
        select: { siteId: true, role: true },
      });
      return { kind: 'client', userId: account.id, clientId: account.clientId, memberships };
    }

    const staff = await tx.staffUser.findUniqueOrThrow({
      where: { id: account.id },
      select: { role: true, name: true, siteScopes: { select: { siteId: true } } },
    });
    // RBAC-006: a Developer with any scope rows is limited to them.
    const scope =
      staff.role === 'DEVELOPER' && staff.siteScopes.length > 0
        ? staff.siteScopes.map((row) => row.siteId)
        : null;
    const viewing = await viewedClient(tx, session.id, scope);
    if (viewing) {
      const own = { staffId: account.id, staffName: staff.name, role: staff.role, scope };
      return { kind: 'viewing', ...own, ...viewing };
    }
    return { kind: 'staff', userId: account.id, role: staff.role, scope };
  });
}

async function viewedClient(
  tx: Prisma.TransactionClient,
  sessionId: string,
  scope: string[] | null,
) {
  const row = await tx.session.findUnique({
    where: { id: sessionId },
    select: { impersonatingClientId: true, impersonationEndsAt: true },
  });
  const { impersonatingClientId: clientId, impersonationEndsAt: endsAt } = row ?? {};
  if (!clientId || !endsAt) return null;
  const left = endsAt.getTime() - Date.now();
  // RBAC-004: over after its end, and an end further than 60 minutes away is not honoured.
  if (left <= 0 || left > VIEW_AS_MS) return null;
  const client = await tx.client.findUnique({
    where: { id: clientId },
    select: {
      brandName: true,
      sites: {
        where: { deletedAt: null, ...(scope && { id: { in: scope } }) },
        select: { id: true },
      },
    },
  });
  // RBAC-006: a scoped Developer cannot view a client they have no site of.
  if (!client || (scope && client.sites.length === 0)) return null;
  const siteIds = client.sites.map((site) => site.id);
  return { clientId, clientName: client.brandName, siteIds, endsAt };
}

async function rolePermissions(role: StaffRole | ClientRole): Promise<Set<string>> {
  // RBAC-005: roles are read from the database, not from the code.
  const rows = await withTenant(authContext(), (tx) =>
    tx.rolePermission.findMany({ where: { role }, select: { permission: true } }),
  );
  return new Set(rows.map((row) => row.permission));
}

/**
 * The tenant settings for this permission on this site, or null when it is not allowed (RBAC-001).
 * A client's role is per site, so a client is always checked against one site.
 */
export async function authorize(
  access: Access,
  permission: Permission,
  siteId?: string,
): Promise<TenantContext | null> {
  if (access.kind === 'client') {
    const member = access.memberships.find((m) => m.siteId === siteId);
    if (!member || !(await rolePermissions(member.role)).has(permission)) return null;
    return { siteIds: [member.siteId], clientId: access.clientId, isStaff: false };
  }

  // RBAC-006: a scoped Developer acts only on a named, assigned site, and never reaches billing.
  if (access.scope && (!siteId || !access.scope.includes(siteId))) return null;
  const staffPermissions = await rolePermissions(access.role);

  if (access.kind === 'viewing') {
    if (!staffPermissions.has('clients.view_as') || !VIEW_AS_PERMISSIONS.includes(permission))
      return null;
    if (!siteId || !access.siteIds.includes(siteId)) return null;
    const clientId = access.scope ? null : access.clientId;
    return { siteIds: [siteId], clientId, isStaff: false };
  }

  if (!staffPermissions.has(permission)) return null;
  if (access.scope) return { siteIds: access.scope, clientId: null, isStaff: false };
  return { siteIds: [], clientId: null, isStaff: true };
}

/** RBAC-002: the sites the site switcher may show. */
export async function switchableSites(access: Access): Promise<{ id: string; name: string }[]> {
  if (access.kind === 'staff') return [];
  const ids = access.kind === 'viewing' ? access.siteIds : access.memberships.map((m) => m.siteId);
  return withTenant({ siteIds: ids, clientId: access.clientId, isStaff: false }, (tx) =>
    tx.site.findMany({
      where: { id: { in: ids } },
      orderBy: { name: 'asc' },
      select: { id: true, name: true },
    }),
  );
}

/** "Client admin: manage client users (not owners)" (SPEC-04). Used on top of users.manage. */
export const mayManageUserWithRole = (actor: ClientRole, target: ClientRole): boolean =>
  actor === 'CLIENT_OWNER' || target !== 'CLIENT_OWNER';
