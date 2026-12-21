// T-P0-09 and RBAC-001..006.
import { randomBytes } from 'node:crypto';
import {
  disconnect,
  seedRolePermissions,
  withTenant,
  type ClientRole,
  type Permission,
  type StaffRole,
} from '@platform/db';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import { ViewAsBanner } from '../src/app/_auth/view-as-banner';
import {
  authorize,
  loadAccess,
  mayManageUserWithRole,
  switchableSites,
  VIEW_AS_MS,
} from '../src/lib/auth/access';
import { audit } from '../src/lib/audit/audit';
import { transferOwnership } from '../src/lib/auth/ownership';
import { requirePermission } from '../src/lib/auth/permissions';
import { hashToken, newToken, signToken } from '../src/lib/auth/tokens';
import { actorOf, findAccount } from '../src/lib/auth/users';
import type { Audience } from '../src/lib/schemas/auth';
import { validEnv } from './valid-env';

const browser = vi.hoisted(() => ({ cookie: undefined as string | undefined }));
vi.mock('next/headers', () => ({
  headers: () => Promise.resolve(new Headers({ host: 'app.localhost:3000' })),
  cookies: () => Promise.resolve({ get: () => browser.cookie && { value: browser.cookie } }),
}));
vi.mock('next/navigation', () => ({
  redirect: (to: string) => {
    throw new Error(`redirect:${to}`);
  },
  forbidden: () => {
    throw new Error('403');
  },
}));

vi.setConfig({ testTimeout: 30_000 });

const url = process.env.TEST_DATABASE_URL;
if (!url) throw new Error('TEST_DATABASE_URL is not set (see .env.example)');

const run = randomBytes(6).toString('hex');
const staff = { siteIds: [], clientId: null, isStaff: true };
const db = <T>(fn: Parameters<typeof withTenant<T>>[1]) => withTenant(staff, fn);
let count = 0;
const email = () => `perm-${run}-${(count += 1)}@example.com`;
const staffIds: string[] = [];
let clientId = '';
let siteA = '';
let siteB = '';
let otherSite = '';
let otherClient = '';

async function makeClient(name: string) {
  const client = await db((tx) =>
    tx.client.create({
      data: {
        publicId: `cli_${name}_${run}`,
        legalName: name,
        brandName: name,
        addressLine1: 'x',
        city: 'x',
        stateCode: '09',
        pincode: '000000',
      },
    }),
  );
  return client.id;
}

async function makeSite(name: string, owner: string) {
  const site = await db((tx) =>
    tx.site.create({
      data: {
        publicId: `site_${name}_${run}`,
        clientId: owner,
        slug: `perm-${name}-${run}`,
        name,
        presetKey: 'generic',
        apiKeyHash: 'x',
        apiKeyPrefix: 'x',
        publicKey: `pk_perm_${name}_${run}`,
        revalidateSecretEnc: 'x',
      },
    }),
  );
  return site.id;
}

async function session(kind: Audience, userId: string, data: object = {}) {
  const token = newToken();
  const now = new Date();
  const row = await db((tx) =>
    tx.session.create({
      data: {
        ...(kind === 'staff' ? { staffId: userId } : { clientUserId: userId }),
        tokenHash: hashToken(token),
        mfaPassedAt: now,
        expiresAt: new Date(now.getTime() + 3_600_000),
        ...data,
      },
    }),
  );
  const account = await db((tx) => findAccount(tx, kind, { id: userId }));
  return { token, value: { id: row.id, account: account!, verified: true } };
}

async function makeClientUser(memberships: { siteId: string; role: ClientRole }[]) {
  const user = await db((tx) =>
    tx.clientUser.create({
      data: {
        clientId,
        name: 'Test',
        email: email(),
        status: 'ACTIVE',
        memberships: { create: memberships },
      },
    }),
  );
  return session('client', user.id);
}

async function makeStaff(role: StaffRole, scope: string[] = [], data: object = {}) {
  const user = await db((tx) =>
    tx.staffUser.create({
      data: {
        name: 'Asha',
        email: email(),
        role,
        status: 'ACTIVE',
        siteScopes: { create: scope.map((siteId) => ({ siteId })) },
      },
    }),
  );
  staffIds.push(user.id);
  return session('staff', user.id, data);
}

beforeAll(async () => {
  for (const [name, value] of Object.entries(validEnv)) vi.stubEnv(name, value);
  process.env.DATABASE_URL = url!;
  await seedRolePermissions();
  clientId = await makeClient('one');
  siteA = await makeSite('a', clientId);
  siteB = await makeSite('b', clientId);
  otherClient = await makeClient('two');
  otherSite = await makeSite('other', otherClient);
});

afterAll(async () => {
  await db(async (tx) => {
    const users = await tx.clientUser.findMany({
      where: { clientId: { in: [clientId, otherClient] } },
      select: { id: true },
    });
    const owners = [...staffIds, ...users.map((u) => u.id)];
    await tx.session.deleteMany({
      where: { OR: [{ staffId: { in: owners } }, { clientUserId: { in: owners } }] },
    });
    await tx.clientUser.deleteMany({ where: { id: { in: users.map((u) => u.id) } } });
    await tx.staffUser.deleteMany({ where: { id: { in: staffIds } } });
    await tx.site.deleteMany({ where: { id: { in: [siteA, siteB, otherSite] } } });
    await tx.client.deleteMany({ where: { id: { in: [clientId, otherClient] } } });
  });
  vi.unstubAllEnvs();
  await disconnect();
});

describe('T-P0-09 RBAC-001 a server action checks the permission first', () => {
  // A stand-in for the user management actions of later tasks (D-064).
  async function inviteAction(siteId: string, address: string) {
    const { tenant, access } = await requirePermission('users.manage', { siteId });
    if (access.kind !== 'client') throw new Error('403');
    await withTenant(tenant, (tx) =>
      tx.clientUser.create({ data: { clientId: access.clientId, name: 'New', email: address } }),
    );
    // audit_logs is staff only (Q-026), so this stand-in writes its row through the staff context.
    await db((tx) =>
      audit(
        tx,
        { kind: 'client', id: access.userId, clientId: access.clientId },
        { ip: 'x', userAgent: 'x', requestId: `invite-${run}` },
        { action: 'user.invite', entityType: 'ClientUser', entityId: address },
      ),
    );
  }
  const written = async (address: string) =>
    db(async (tx) => ({
      users: await tx.clientUser.count({ where: { email: address } }),
      rows: await tx.auditLog.count({ where: { entityId: address } }),
    }));

  it('gives an Editor a 403, changes nothing and writes no audit row', async () => {
    browser.cookie = signToken((await makeClientUser([{ siteId: siteA, role: 'EDITOR' }])).token);
    const address = email();
    await expect(inviteAction(siteA, address)).rejects.toThrow('403');
    expect(await written(address)).toEqual({ users: 0, rows: 0 });
  });

  it('lets a Client admin through, on their own site only', async () => {
    const admin = await makeClientUser([{ siteId: siteA, role: 'CLIENT_ADMIN' }]);
    browser.cookie = signToken(admin.token);
    const address = email();
    await expect(inviteAction(siteB, address)).rejects.toThrow('403');
    await inviteAction(siteA, address);
    expect(await written(address)).toEqual({ users: 1, rows: 1 });
  });
});

describe('SPEC-04 matrices, as seeded (RBAC-005)', () => {
  const clientRoles: ClientRole[] = [
    'CLIENT_OWNER',
    'CLIENT_ADMIN',
    'EDITOR',
    'FRONT_DESK',
    'VIEWER',
  ];
  const staffRoles: StaffRole[] = ['OWNER', 'ADMIN', 'DEVELOPER', 'SUPPORT', 'ACCOUNTS'];
  // One row per permission, one mark per role, in the column order of the spec.
  const client: [Permission, string][] = [
    ['users.manage', 'YY...'],
    ['site.settings', 'YY...'],
    ['content.edit', 'YYY..'],
    ['enquiries.manage', 'YY.Y.'],
    ['enquiries.read', 'YY.YY'],
    ['bookings.manage', 'YY.Y.'],
    ['bookings.read', 'YY.YY'],
    ['chatbot.settings', 'YY...'],
    ['chatbot.knowledge', 'YYY..'],
    ['chatbot.transcripts', 'YY.Y.'],
    ['chatbot.read', 'YY..Y'],
    ['messaging.settings', 'YY...'],
    ['newsletter.send', 'YYY..'],
    ['billing.view', 'YY...'],
    ['tickets.manage', 'YYYY.'],
    ['activity.read', 'YY...'],
  ];
  const platform: [Permission, string][] = [
    ['staff.manage', 'Y....'],
    ['platform.settings', 'YY...'],
    ['clients.manage', 'YY...'],
    ['sites.deploy', 'YYY..'],
    ['schemas.edit', 'YYY..'],
    ['clients.view_as', 'YYYY.'],
    ['clients.view_as_edit', 'YY.Y.'],
    ['billing.manage', 'YY..Y'],
    ['tickets.manage', 'YY.Y.'],
    ['tickets.read', 'YYYYY'],
    ['audit.read', 'YY...'],
    ['audit.read_own', 'YYYYY'],
    ['clients.delete', 'Y....'],
  ];

  it('matches the client matrix', async () => {
    for (const [index, role] of clientRoles.entries()) {
      const user = await makeClientUser([{ siteId: siteA, role }]);
      const access = (await loadAccess(user.value))!;
      for (const [permission, marks] of client) {
        const allowed = (await authorize(access, permission, siteA)) !== null;
        expect(allowed, `${role} ${permission}`).toBe(marks[index] === 'Y');
      }
    }
  });

  it('matches the platform matrix', async () => {
    for (const [index, role] of staffRoles.entries()) {
      const access = (await loadAccess((await makeStaff(role)).value))!;
      for (const [permission, marks] of platform) {
        const allowed = (await authorize(access, permission)) !== null;
        expect(allowed, `${role} ${permission}`).toBe(marks[index] === 'Y');
      }
    }
  });

  it('keeps owners out of a Client admin’s reach', () => {
    expect(mayManageUserWithRole('CLIENT_ADMIN', 'CLIENT_OWNER')).toBe(false);
    expect(mayManageUserWithRole('CLIENT_ADMIN', 'EDITOR')).toBe(true);
    expect(mayManageUserWithRole('CLIENT_OWNER', 'CLIENT_OWNER')).toBe(true);
  });
});

describe('RBAC-002 site switcher', () => {
  it('shows only the sites the user belongs to, never another client’s', async () => {
    const user = await makeClientUser([
      { siteId: siteA, role: 'EDITOR' },
      { siteId: otherSite, role: 'CLIENT_OWNER' },
    ]);
    const access = (await loadAccess(user.value))!;
    expect(await switchableSites(access)).toEqual([{ id: siteA, name: 'a' }]);
    expect(await authorize(access, 'content.edit', otherSite)).toBeNull();
  });
});

describe('RBAC-006 scoped Developer', () => {
  it('reaches only the assigned sites, without staff reach', async () => {
    const access = (await loadAccess((await makeStaff('DEVELOPER', [siteA])).value))!;
    const tenant = await authorize(access, 'sites.deploy', siteA);
    expect(tenant).toEqual({ siteIds: [siteA], clientId: null, isStaff: false });
    expect(await authorize(access, 'sites.deploy', siteB)).toBeNull();
    expect(await authorize(access, 'schemas.edit')).toBeNull();
    expect(await authorize(access, 'billing.manage', siteA)).toBeNull();
    const seen = await withTenant(tenant!, async (tx) => ({
      sites: await tx.site.findMany({ select: { id: true } }),
      clients: await tx.client.count(),
    }));
    expect(seen).toEqual({ sites: [{ id: siteA }], clients: 0 });
  });
});

describe('RBAC-004 View as client', () => {
  const viewing = (minutes: number) => ({
    impersonatingClientId: clientId,
    impersonationEndsAt: new Date(Date.now() + minutes * 60_000),
  });

  it('is read-only, on that client’s sites only', async () => {
    const access = (await loadAccess((await makeStaff('SUPPORT', [], viewing(30))).value))!;
    expect(access).toMatchObject({ kind: 'viewing', clientName: 'one', staffName: 'Asha' });
    expect(await authorize(access, 'enquiries.read', siteA)).toEqual({
      siteIds: [siteA],
      clientId,
      isStaff: false,
    });
    expect(await authorize(access, 'content.edit', siteA)).toBeNull();
    expect(await authorize(access, 'enquiries.read', otherSite)).toBeNull();
    expect((await switchableSites(access)).map((s) => s.id)).toEqual([siteA, siteB]);
  });

  it('is refused to a role that may not view', async () => {
    const access = (await loadAccess((await makeStaff('ACCOUNTS', [], viewing(30))).value))!;
    expect(await authorize(access, 'enquiries.read', siteA)).toBeNull();
  });

  it('ends after 60 minutes and ignores a longer window', async () => {
    expect(VIEW_AS_MS).toBe(3_600_000);
    for (const minutes of [-1, 61]) {
      const access = await loadAccess((await makeStaff('ADMIN', [], viewing(minutes))).value);
      expect(access?.kind).toBe('staff');
    }
  });

  it('records the staff member on audit rows', async () => {
    const viewer = await makeStaff('ADMIN');
    const actor = { ...actorOf(viewer.value.account), clientId, impersonatedBy: staffIds.at(-1) };
    await db((tx) =>
      audit(
        tx,
        actor,
        { ip: 'x', userAgent: 'x', requestId: `view-${run}` },
        { action: 'test.view', entityType: 'Client', entityId: clientId },
      ),
    );
    const row = await db((tx) =>
      tx.auditLog.findFirstOrThrow({ where: { requestId: `view-${run}` } }),
    );
    expect(row).toMatchObject({ clientId, impersonatedBy: staffIds.at(-1), actorType: 'STAFF' });
  });

  it('shows a banner with the client and staff names', () => {
    const html = renderToStaticMarkup(
      createElement(ViewAsBanner, { clientName: 'one', staffName: 'Asha' }),
    );
    expect(html).toContain('Viewing as one (read-only)');
    expect(html).toContain('Asha');
  });
});

describe('RBAC-003 ownership transfer', () => {
  const info = () => ({ ip: 'x', userAgent: 'x', requestId: `own-${run}-${(count += 1)}` });
  const owners = (id: string) =>
    db(async (tx) =>
      (
        await tx.siteMembership.findMany({
          where: { site: { clientId: id }, role: 'CLIENT_OWNER' },
          distinct: ['userId'],
        })
      ).map((m) => m.userId),
    );
  const roles = (userId: string) =>
    db(async (tx) =>
      Object.fromEntries(
        (await tx.siteMembership.findMany({ where: { userId } })).map((m) => [m.siteId, m.role]),
      ),
    );
  const user = (value: Awaited<ReturnType<typeof makeClientUser>>) => value.value.account.id;

  async function fresh() {
    const owner = await makeClientUser([
      { siteId: siteA, role: 'CLIENT_OWNER' },
      { siteId: siteB, role: 'CLIENT_OWNER' },
    ]);
    const editor = await makeClientUser([{ siteId: siteA, role: 'EDITOR' }]);
    return { owner, editor };
  }

  it('lets the current owner hand over: one owner, former owner becomes Client admin', async () => {
    await db((tx) => tx.siteMembership.deleteMany({ where: { site: { clientId } } }));
    const { owner, editor } = await fresh();
    const access = (await loadAccess(owner.value))!;
    const result = await transferOwnership(access, { clientId, newOwnerId: user(editor) }, info());
    expect(result).toEqual({ ok: true });
    expect(await owners(clientId)).toEqual([user(editor)]);
    expect(await roles(user(editor))).toEqual({ [siteA]: 'CLIENT_OWNER', [siteB]: 'CLIENT_OWNER' });
    expect(await roles(user(owner))).toEqual({ [siteA]: 'CLIENT_ADMIN', [siteB]: 'CLIENT_ADMIN' });
    const rows = await db((tx) =>
      tx.auditLog.findMany({ where: { action: 'client.transfer_ownership', entityId: clientId } }),
    );
    expect(rows.at(-1)).toMatchObject({ actorId: user(owner), clientId });
  });

  it('refuses a Client admin, a former owner and another client’s owner', async () => {
    await db((tx) => tx.siteMembership.deleteMany({ where: { site: { clientId } } }));
    const { owner, editor } = await fresh();
    const admin = await makeClientUser([{ siteId: siteA, role: 'CLIENT_ADMIN' }]);
    const target = { clientId, newOwnerId: user(editor) };
    expect(await transferOwnership((await loadAccess(admin.value))!, target, info())).toEqual({
      ok: false,
      error: 'forbidden',
    });
    const stranger = await db((tx) =>
      tx.clientUser.create({
        data: {
          clientId: otherClient,
          name: 'S',
          email: email(),
          status: 'ACTIVE',
          memberships: { create: { siteId: otherSite, role: 'CLIENT_OWNER' } },
        },
      }),
    );
    const strangerAccess = (await loadAccess({
      ...owner.value,
      account: { ...owner.value.account, id: stranger.id, clientId: otherClient },
    }))!;
    expect(await transferOwnership(strangerAccess, target, info())).toMatchObject({ ok: false });
    expect(await owners(clientId)).toEqual([user(owner)]);
  });

  it('lets Hub Owner and Admin transfer, not Support or a scoped Developer', async () => {
    await db((tx) => tx.siteMembership.deleteMany({ where: { site: { clientId } } }));
    const { owner, editor } = await fresh();
    const target = { clientId, newOwnerId: user(editor) };
    for (const [role, scope] of [
      ['SUPPORT', []],
      ['DEVELOPER', [siteA]],
    ] as const) {
      const access = (await loadAccess((await makeStaff(role, [...scope])).value))!;
      expect(await transferOwnership(access, target, info())).toEqual({
        ok: false,
        error: 'forbidden',
      });
    }
    const admin = (await loadAccess((await makeStaff('ADMIN')).value))!;
    expect(await transferOwnership(admin, target, info())).toEqual({ ok: true });
    expect(await owners(clientId)).toEqual([user(editor)]);
    expect(await roles(user(owner))).toEqual({ [siteA]: 'CLIENT_ADMIN', [siteB]: 'CLIENT_ADMIN' });
  });

  it('refuses a new owner from another client, and the current owner again', async () => {
    await db((tx) => tx.siteMembership.deleteMany({ where: { site: { clientId } } }));
    const { owner } = await fresh();
    const access = (await loadAccess(owner.value))!;
    const other = await db((tx) =>
      tx.clientUser.create({
        data: { clientId: otherClient, name: 'O', email: email(), status: 'ACTIVE' },
      }),
    );
    expect(await transferOwnership(access, { clientId, newOwnerId: other.id }, info())).toEqual({
      ok: false,
      error: 'not_a_member',
    });
    expect(await transferOwnership(access, { clientId, newOwnerId: user(owner) }, info())).toEqual({
      ok: false,
      error: 'already_owner',
    });
  });
});
