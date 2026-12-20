import { fileURLToPath } from 'node:url';
import { PrismaClient } from '@prisma/client';
import { ESLint } from 'eslint';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { disconnect, withTenant } from '../src/index';

const url = process.env.TEST_DATABASE_URL;
if (!url) throw new Error('TEST_DATABASE_URL is not set (see .env.example)');
process.env.DATABASE_URL = url;

const root = fileURLToPath(new URL('../../../', import.meta.url));
// One connection, so the query without context reuses the one withTenant used.
const raw = new PrismaClient({ datasourceUrl: `${url}?connection_limit=1` });
const staff = { siteIds: [], clientId: null, isStaff: true };
const key = `t-p0-08-${Date.now()}`;

async function lintRules(file: string, code: string): Promise<(string | null)[]> {
  const [result] = await new ESLint({ cwd: root }).lintText(code, { filePath: `${root}${file}` });
  return result?.messages.map((message) => message.ruleId) ?? [];
}

describe('T-P0-08 query a tenant table without withTenant', () => {
  beforeAll(async () => {
    await withTenant(staff, (tx) => tx.setting.create({ data: { key, value: true } }));
  });

  afterAll(async () => {
    await withTenant(staff, (tx) => tx.setting.delete({ where: { key } }));
    await raw.$disconnect();
    await disconnect();
  });

  it.each([
    "import { PrismaClient } from '@prisma/client';\nexport const db = new PrismaClient();\n",
    "export const db = await import('@prisma/client');\n",
  ])(
    'fails lint outside packages/db',
    async (code) => {
      const rules = await lintRules('apps/platform/src/index.ts', code);
      expect(rules.some((rule) => rule?.startsWith('no-restricted-'))).toBe(true);
    },
    30_000,
  );

  it('returns zero rows with no context set', async () => {
    expect(await raw.setting.count({ where: { key } })).toBe(0);
  });

  it('returns zero rows on a connection that has served a context', async () => {
    await raw.$transaction([
      raw.$executeRaw`SELECT set_config('app.is_staff', 'true', true)`,
      raw.setting.count(),
    ]);
    expect(await raw.setting.count({ where: { key } })).toBe(0);
  });
});
