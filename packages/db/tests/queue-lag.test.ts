import { PrismaClient } from '@prisma/client';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { disconnect, queueLagSeconds } from '../src/index';

const owner = new PrismaClient({ datasourceUrl: process.env.DIRECT_URL });
const type = 'test.queue-lag';
const realUrl = process.env.DATABASE_URL;

beforeAll(async () => {
  process.env.DATABASE_URL = process.env.TEST_DATABASE_URL;
  await owner.job.create({
    data: { type, payload: {}, runAt: new Date(Date.now() - 600_000) },
  });
});
afterAll(async () => {
  await owner.job.deleteMany({ where: { type } });
  await owner.$disconnect();
  await disconnect();
  process.env.DATABASE_URL = realUrl;
});

describe('queue lag (OPS-002, D-052)', () => {
  it('is readable by app_user without a tenant context', async () => {
    expect(await queueLagSeconds()).toBeGreaterThanOrEqual(600);
  });
});
