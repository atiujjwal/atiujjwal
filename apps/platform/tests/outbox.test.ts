// MOCK-002: the outbox page is staff only and absent in production. T-P0-12 is the manual shell check.
import { afterEach, describe, expect, it, vi } from 'vitest';

afterEach(() => {
  vi.doUnmock('../env');
  vi.resetModules();
});

async function load(appEnv: string) {
  vi.resetModules();
  vi.doMock('../env', () => ({ env: () => ({ APP_ENV: appEnv }) }));
  return import('../src/lib/outbox');
}

const session = (kind: 'staff' | 'client') => ({ account: { kind } }) as never;

describe('MOCK-002 access', () => {
  it('lets staff open it outside production', async () => {
    const { mayViewOutbox } = await load('local');
    expect(mayViewOutbox(session('staff'))).toBe(true);
  });

  it('refuses client users', async () => {
    const { mayViewOutbox } = await load('local');
    expect(mayViewOutbox(session('client'))).toBe(false);
  });

  it('hides the page in production, even from staff', async () => {
    const { mayViewOutbox, outboxVisible } = await load('production');
    expect(outboxVisible()).toBe(false);
    expect(mayViewOutbox(session('staff'))).toBe(false);
  });

  it('refuses to clear in production', async () => {
    const { clearOutbox } = await load('production');
    await expect(
      clearOutbox(session('staff'), { ip: '', userAgent: '', requestId: '' }),
    ).rejects.toThrow('not available');
  });
});
