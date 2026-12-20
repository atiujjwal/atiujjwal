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
