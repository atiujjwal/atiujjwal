import { randomUUID } from 'node:crypto';
import { PrismaClient } from '@prisma/client';
import { afterAll, describe, expect, it } from 'vitest';

const url = process.env.TEST_DATABASE_URL;
if (!url) throw new Error('TEST_DATABASE_URL is not set (see .env.example)');
const app = new PrismaClient({ datasourceUrl: url });

afterAll(() => app.$disconnect());

describe('T-P0-11 UPDATE audit_logs as app_user', () => {
  it('connects as app_user', async () => {
    const rows = await app.$queryRaw<{ name: string }[]>`SELECT current_user::text AS name`;
    expect(rows[0]?.name).toBe('app_user');
  });

  it('is denied permission (SEC-025)', async () => {
    await expect(app.$executeRaw`UPDATE audit_logs SET action = action`).rejects.toThrow(
      /permission denied/,
    );
  });
});

describe('T-P0-11 DELETE audit_logs as app_user', () => {
  it('is denied permission (SEC-025)', async () => {
    await expect(app.$executeRaw`DELETE FROM audit_logs`).rejects.toThrow(/permission denied/);
  });
});

describe('insert_audit_log() (SEC-025, Q-026)', () => {
  const client = randomUUID();
  const other = randomUUID();
  const run = randomUUID();

  async function insertAs(contextClient: string, rowClient: string, type: string) {
    return app.$transaction(async (tx) => {
      await tx.$executeRaw`SELECT set_config('app.client_id', ${contextClient}, true),
        set_config('app.is_staff', 'false', true)`;
      await tx.$executeRaw`SELECT insert_audit_log(
        ${type}::"ActorType", 'u1', NULL::uuid, ${rowClient}::uuid, NULL::uuid, 'test.write',
        'Thing', ${run}, NULL::jsonb, '{"a":1}'::jsonb, '127.0.0.1', ${run})`;
    });
  }

  it('lets a client context write a row for its own client', async () => {
    await insertAs(client, client, 'CLIENT_USER');
    const rows = await app.$transaction(async (tx) => {
      await tx.$executeRaw`SELECT set_config('app.is_staff', 'true', true)`;
      return tx.$queryRaw<
        { after: { a: number } }[]
      >`SELECT after FROM audit_logs WHERE "entityId" = ${run}`;
    });
    expect(rows[0]?.after).toEqual({ a: 1 });
  });

  it('rejects a row for another client or a non-client actor type', async () => {
    await expect(insertAs(client, other, 'CLIENT_USER')).rejects.toThrow(/does not belong/);
    await expect(insertAs(client, client, 'STAFF')).rejects.toThrow(/does not belong/);
  });

  it('gives a client context no read access to audit_logs', async () => {
    const count = await app.$transaction(async (tx) => {
      await tx.$executeRaw`SELECT set_config('app.client_id', ${client}, true),
        set_config('app.is_staff', 'false', true)`;
      return tx.$queryRaw<{ n: bigint }[]>`SELECT count(*) AS n FROM audit_logs`;
    });
    expect(count[0]?.n).toBe(0n);
  });
});
