// T-P1-01 and P1-01 (screens 3.2, 3.4): GSTIN/state validation, create and update with audit rows, permissions.
import { randomBytes } from 'node:crypto';
import { disconnect, seedRolePermissions, withTenant, type StaffRole } from '@platform/db';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import { authorize, type Access } from '../src/lib/auth/access';
import { createClient, getClient, listClients, parseListQuery, updateClient } from '../src/lib/clients';
import { clientSchema, GSTIN_PATTERN } from '../src/lib/schemas/client';
import { GST_STATES } from '../src/lib/schemas/gst-states';
import { formatPhone } from '../src/lib/format';
import { validEnv } from './valid-env';

vi.setConfig({ testTimeout: 30_000 });

const url = process.env.TEST_DATABASE_URL;
if (!url) throw new Error('TEST_DATABASE_URL is not set (see .env.example)');

beforeAll(async () => {
  for (const [name, value] of Object.entries(validEnv)) vi.stubEnv(name, value);
  process.env.DATABASE_URL = url;
  await seedRolePermissions();
});

const base = {
  legalName: 'Acme Builders Pvt Ltd',
  brandName: 'Acme',
  gstin: '',
  addressLine1: '1 Main Road',
  addressLine2: '',
  city: 'Lucknow',
  stateCode: '09',
  pincode: '226001',
  notes: '',
  contacts: [{ kind: 'PRIMARY' as const, name: 'Asha', email: 'asha@example.com', phone: '9876543210' }],
};
const GSTIN_UP = '09ABCDE1234F1Z5';

describe('T-P1-01 GSTIN and state', () => {
  it('rejects a GSTIN whose state digits do not match the chosen state', () => {
    const result = clientSchema.safeParse({ ...base, gstin: '27ABCDE1234F1Z5' });
    expect(result.success).toBe(false);
    const issue = result.error?.issues[0];
    expect(issue?.path).toEqual(['gstin']);
    expect(issue?.message).toMatch(/does not match/);
  });

  it('accepts a matching GSTIN (and lowercase input) and an empty one', () => {
    expect(clientSchema.safeParse({ ...base, gstin: GSTIN_UP }).success).toBe(true);
    expect(clientSchema.safeParse({ ...base, gstin: GSTIN_UP.toLowerCase() }).success).toBe(true);
    expect(clientSchema.safeParse(base).success).toBe(true);
  });

  it('rejects a malformed GSTIN, a bad PIN, an unknown state and a missing primary contact', () => {
    expect(GSTIN_PATTERN.test('09ABCDE1234F0Z5')).toBe(false);
    expect(clientSchema.safeParse({ ...base, gstin: '09ABC' }).success).toBe(false);
    expect(clientSchema.safeParse({ ...base, pincode: '2260' }).success).toBe(false);
    expect(clientSchema.safeParse({ ...base, stateCode: '25' }).success).toBe(false);
    expect(clientSchema.safeParse({ ...base, contacts: [] }).success).toBe(false);
  });

  it('stores the phone as E.164 and shows it as +91 98765 43210', () => {
    const parsed = clientSchema.parse(base);
    expect(parsed.contacts[0]?.phone).toBe('+919876543210');
    expect(formatPhone('+919876543210')).toBe('+91 98765 43210');
  });

  it('has the standard GST codes (01-24, 26-38, 97, 99) without duplicates', () => {
    expect(new Set(GST_STATES.map((s) => s.code)).size).toBe(GST_STATES.length);
    expect(GST_STATES).toHaveLength(39);
  });
});

describe('list query from the URL', () => {
  it('falls back to defaults for unknown values', () => {
    expect(parseListQuery({ page: '-3', size: '7', status: 'x', sort: 'y', dir: 'z' })).toEqual({
      page: 1, pageSize: 25, status: undefined, sort: 'createdAt', dir: 'desc',
    });
    expect(parseListQuery({ page: '2', size: '50', status: 'SUSPENDED', sort: 'brandName', dir: 'asc' })).toMatchObject({
      page: 2, pageSize: 50, status: 'SUSPENDED', sort: 'brandName', dir: 'asc',
    });
  });
});

describe('P1-01 permissions (RBAC-001)', () => {
  const staff = (role: StaffRole): Access => ({ kind: 'staff', userId: 'u', role, scope: null });

  it.each([
    ['OWNER', true, true],
    ['ADMIN', true, true],
    ['SUPPORT', true, false],
    ['ACCOUNTS', true, false],
    ['DEVELOPER', false, false],
  ] as const)('%s: view %s, manage %s', async (role, view, manage) => {
    expect((await authorize(staff(role), 'clients.view')) !== null).toBe(view);
    expect((await authorize(staff(role), 'clients.manage')) !== null).toBe(manage);
  });
});

describe('P1-01 create and update (SEC-025)', () => {
  const run = randomBytes(4).toString('hex');
  const tenant = { siteIds: [], clientId: null, isStaff: true };
  const actor = { kind: 'staff' as const, id: '', clientId: null };
  const request = { ip: '127.0.0.1', userAgent: 'test', requestId: `req-${run}` };
  let staffId = '';
  let clientId = '';

  beforeAll(async () => {
    const user = await withTenant(tenant, (tx) =>
      tx.staffUser.create({
        data: { email: `p101-${run}@example.com`, name: 'Tester', role: 'ADMIN', status: 'ACTIVE' },
      }),
    );
    staffId = user.id;
    actor.id = staffId;
  });
  afterAll(async () => {
    // Leave no test client in the local database (contacts go with the client; audit rows stay).
    await withTenant(tenant, async (tx) => {
      if (clientId) await tx.client.delete({ where: { id: clientId } });
      await tx.staffUser.deleteMany({ where: { id: staffId } });
    });
    await disconnect();
  });

  const auditRows = (entityId: string) =>
    withTenant(tenant, (tx) => tx.auditLog.findMany({ where: { entityId }, orderBy: { createdAt: 'asc' } }));

  it('creates a client with contacts and audit rows', async () => {
    const input = clientSchema.parse({ ...base, brandName: `Acme ${run}`, gstin: GSTIN_UP });
    ({ id: clientId } = await createClient(tenant, actor, request, input));
    const client = await getClient(tenant, clientId);
    expect(client).toMatchObject({ brandName: `Acme ${run}`, gstin: GSTIN_UP, stateCode: '09' });
    expect(client?.publicId).toMatch(/^cli_[A-Z2-9]{8}$/);
    expect(client?.contacts).toHaveLength(1);
    expect((await auditRows(clientId)).map((r) => r.action)).toEqual(['client.create']);
    expect((await auditRows(client!.contacts[0].id)).map((r) => r.action)).toEqual(['contact.create']);
  });

  it('lists the client with its primary contact and filters by status', async () => {
    const all = await listClients(tenant, parseListQuery({ size: '100' }));
    const row = all.rows.find((r) => r.id === clientId);
    expect(row?.contacts[0]?.name).toBe('Asha');
    const none = await listClients(tenant, parseListQuery({ status: 'ARCHIVED', size: '100' }));
    expect(none.rows.find((r) => r.id === clientId)).toBeUndefined();
  });

  it('updates only what changed, with before and after, and adds, edits and removes contacts', async () => {
    const before = await getClient(tenant, clientId);
    const primary = before!.contacts[0];
    const input = clientSchema.parse({
      ...base,
      brandName: `Acme ${run}`,
      gstin: '09ABCDE1234F1Z5',
      city: 'Kanpur',
      contacts: [
        { id: primary.id, kind: 'PRIMARY', name: 'Asha K', email: 'asha@example.com', phone: '9876543210' },
        { kind: 'BILLING', name: 'Bela', email: '', phone: '' },
      ],
    });
    expect(await updateClient(tenant, actor, request, clientId, input)).toBe(true);

    const rows = await auditRows(clientId);
    const update = rows.find((r) => r.action === 'client.update');
    expect(update?.before).toEqual({ city: 'Lucknow' });
    expect(update?.after).toEqual({ city: 'Kanpur' });
    expect((await auditRows(primary.id)).map((r) => r.action)).toContain('contact.update');

    const after = await getClient(tenant, clientId);
    expect(after?.contacts.map((c) => c.kind).sort()).toEqual(['BILLING', 'PRIMARY']);
    const billing = after!.contacts.find((c) => c.kind === 'BILLING')!;
    expect((await auditRows(billing.id)).map((r) => r.action)).toEqual(['contact.create']);

    // Remove the billing contact: it is left out of the list.
    const without = clientSchema.parse({ ...input, contacts: [{ ...input.contacts[0], id: primary.id }] });
    await updateClient(tenant, actor, request, clientId, without);
    expect((await auditRows(billing.id)).map((r) => r.action)).toEqual(['contact.create', 'contact.delete']);
  });

  it('writes no audit row when nothing changed', async () => {
    const current = await getClient(tenant, clientId);
    const input = clientSchema.parse({
      ...base,
      brandName: `Acme ${run}`,
      gstin: GSTIN_UP,
      city: 'Kanpur',
      contacts: [{ id: current!.contacts[0].id, kind: 'PRIMARY', name: 'Asha K', email: 'asha@example.com', phone: '9876543210' }],
    });
    const count = (await auditRows(clientId)).length;
    await updateClient(tenant, actor, request, clientId, input);
    expect((await auditRows(clientId)).length).toBe(count);
  });

  it('returns false for a client that does not exist', async () => {
    const input = clientSchema.parse(base);
    expect(await updateClient(tenant, actor, request, '00000000-0000-4000-8000-000000000000', input)).toBe(false);
    expect(await getClient(tenant, 'not-an-id')).toBeNull();
  });
});
