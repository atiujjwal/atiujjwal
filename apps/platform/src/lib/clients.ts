// P1-01 (screens 3.2, 3.4): client list, one client, create and update with contacts. Server only.
// SEC-025: every change writes audit rows in the same transaction. Callers check the permission first.
import { randomBytes } from 'node:crypto';
import { withTenant, type Prisma, type TenantContext } from '@platform/db';
import { audit, type Actor, type RequestInfo } from './audit/audit';
import type { ClientInput } from './schemas/client';

const ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const publicId = (): string =>
  `cli_${Array.from(randomBytes(8), (b) => ALPHABET[b % ALPHABET.length]).join('')}`;

export const PAGE_SIZES = [25, 50, 100] as const;
export const CLIENT_STATUSES = ['ACTIVE', 'SUSPENDED', 'EXITING', 'ARCHIVED'] as const;
export type ClientStatusValue = (typeof CLIENT_STATUSES)[number];
export const CLIENT_SORTS = ['brandName', 'createdAt', 'status'] as const;
export type ClientSort = (typeof CLIENT_SORTS)[number];

export interface ClientListQuery {
  page: number;
  pageSize: number;
  status?: ClientStatusValue;
  sort: ClientSort;
  dir: 'asc' | 'desc';
}

/** Screen specs 1: the list state lives in the URL; anything unknown falls back to the default. */
export function parseListQuery(params: Record<string, string | undefined>): ClientListQuery {
  const size = Number(params.size);
  const page = Number(params.page);
  return {
    page: Number.isInteger(page) && page > 0 ? page : 1,
    pageSize: PAGE_SIZES.find((s) => s === size) ?? PAGE_SIZES[0],
    status: CLIENT_STATUSES.find((s) => s === params.status),
    sort: CLIENT_SORTS.find((s) => s === params.sort) ?? 'createdAt',
    dir: params.dir === 'asc' ? 'asc' : 'desc',
  };
}

/** The owner contact of the screens is the PRIMARY contact (Q-059 f). */
const PRIMARY = { where: { kind: 'PRIMARY' }, take: 1 } as const;

export async function listClients(tenant: TenantContext, query: ClientListQuery) {
  const where: Prisma.ClientWhereInput = {
    deletedAt: null,
    ...(query.status && { status: query.status }),
  };
  return withTenant(tenant, async (tx) => {
    const [total, rows] = await Promise.all([
      tx.client.count({ where }),
      tx.client.findMany({
        where,
        orderBy: [{ [query.sort]: query.dir }, { id: 'asc' }],
        skip: (query.page - 1) * query.pageSize,
        take: query.pageSize,
        select: {
          id: true,
          brandName: true,
          legalName: true,
          status: true,
          createdAt: true,
          _count: { select: { sites: { where: { deletedAt: null } } } },
          contacts: { ...PRIMARY, select: { name: true, email: true, phone: true } },
        },
      }),
    ]);
    return { total, rows };
  });
}

export async function getClient(tenant: TenantContext, id: string) {
  if (!/^[0-9a-f-]{36}$/i.test(id)) return null;
  return withTenant(tenant, (tx) =>
    tx.client.findFirst({
      where: { id, deletedAt: null },
      include: {
        contacts: { orderBy: { createdAt: 'asc' } },
        _count: { select: { sites: { where: { deletedAt: null } } } },
      },
    }),
  );
}

function clientRow(input: ClientInput) {
  const { contacts, ...fields } = input;
  void contacts; // saved separately
  return {
    ...fields,
    gstin: fields.gstin || null,
    addressLine2: fields.addressLine2 || null,
    notes: fields.notes || null,
  };
}

const contactRow = (c: { kind: string; name: string; email: string | null; phone: string | null }) => ({
  kind: c.kind,
  name: c.name,
  email: c.email || null,
  phone: c.phone || null,
});

/** T-P1-01 (via the P1-08 wizard later): creates a client and its contacts. */
export async function createClient(
  tenant: TenantContext,
  actor: Actor,
  request: RequestInfo,
  input: ClientInput,
): Promise<{ id: string }> {
  return withTenant(tenant, async (tx) => {
    const client = await tx.client.create({ data: { publicId: publicId(), ...clientRow(input) } });
    await audit(tx, { ...actor, clientId: client.id }, request, {
      action: 'client.create',
      entityType: 'Client',
      entityId: client.id,
      after: { ...clientRow(input) },
    });
    for (const c of input.contacts) {
      const row = await tx.contact.create({ data: { clientId: client.id, ...contactRow(c) } });
      await audit(tx, { ...actor, clientId: client.id }, request, {
        action: 'contact.create',
        entityType: 'Contact',
        entityId: row.id,
        after: contactRow(c),
      });
    }
    return { id: client.id };
  });
}

type Changed = Record<string, string | null>;

/** Only the fields that differ, as before and after maps. */
function diff(before: Changed, after: Changed): { before: Changed; after: Changed } | null {
  const keys = Object.keys(after).filter((k) => before[k] !== after[k]);
  if (keys.length === 0) return null;
  return {
    before: Object.fromEntries(keys.map((k) => [k, before[k] ?? null])),
    after: Object.fromEntries(keys.map((k) => [k, after[k] ?? null])),
  };
}

/** Screen 3.4 Details: edits the client and its contacts. Returns false when the client is not found. */
export async function updateClient(
  tenant: TenantContext,
  actor: Actor,
  request: RequestInfo,
  id: string,
  input: ClientInput,
): Promise<boolean> {
  return withTenant(tenant, async (tx) => {
    const current = await tx.client.findFirst({
      where: { id, deletedAt: null },
      include: { contacts: true },
    });
    if (!current) return false;
    const who = { ...actor, clientId: id };

    const next = clientRow(input);
    const fields = [
      'legalName', 'brandName', 'gstin', 'addressLine1', 'addressLine2',
      'city', 'stateCode', 'pincode', 'notes',
    ] as const;
    const pick = (o: Record<string, unknown>): Changed =>
      Object.fromEntries(fields.map((f) => [f, (o[f] as string | null) ?? null]));
    const changed = diff(pick(current), pick(next));
    if (changed) {
      await tx.client.update({ where: { id }, data: next });
      await audit(tx, who, request, {
        action: 'client.update',
        entityType: 'Client',
        entityId: id,
        before: changed.before,
        after: changed.after,
      });
    }

    const existing = new Map(current.contacts.map((c) => [c.id, c]));
    const kept = new Set<string>();
    for (const c of input.contacts) {
      const old = c.id ? existing.get(c.id) : undefined;
      if (!old) {
        const row = await tx.contact.create({ data: { clientId: id, ...contactRow(c) } });
        await audit(tx, who, request, {
          action: 'contact.create',
          entityType: 'Contact',
          entityId: row.id,
          after: contactRow(c),
        });
        continue;
      }
      kept.add(old.id);
      const d = diff(contactRow(old), contactRow(c));
      if (!d) continue;
      await tx.contact.update({ where: { id: old.id }, data: contactRow(c) });
      await audit(tx, who, request, {
        action: 'contact.update',
        entityType: 'Contact',
        entityId: old.id,
        before: d.before,
        after: d.after,
      });
    }
    for (const old of current.contacts.filter((c) => !kept.has(c.id))) {
      await tx.contact.delete({ where: { id: old.id } });
      await audit(tx, who, request, {
        action: 'contact.delete',
        entityType: 'Contact',
        entityId: old.id,
        before: contactRow(old),
      });
    }
    return true;
  });
}
