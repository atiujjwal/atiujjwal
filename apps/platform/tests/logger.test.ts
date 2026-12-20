import { afterEach, describe, expect, it, vi } from 'vitest';
import { logger } from '../src/lib/logger';

function capture(run: () => void): string {
  let output = '';
  const spy = vi.spyOn(process.stdout, 'write').mockImplementation((chunk) => {
    output += String(chunk);
    return true;
  });
  run();
  spy.mockRestore();
  return output;
}

afterEach(() => vi.restoreAllMocks());

describe('OPS-001 structured logs', () => {
  it('writes JSON with request, site and user IDs', () => {
    const line = JSON.parse(
      capture(() => logger.info('saved', { requestId: 'r1', siteId: 's1', userId: 'u1' })),
    ) as Record<string, unknown>;
    expect(line).toMatchObject({ level: 'info', requestId: 'r1', siteId: 's1', userId: 'u1' });
  });

  it('removes passwords and tokens, and masks phone numbers', () => {
    const output = capture(() =>
      logger.info('call +91 98765 43210', {
        password: 'hunter2',
        nested: { sessionToken: 'abc123', phone: '9876543210' },
        error: new Error('postgresql://app_user:s3cret@db/postgres refused'),
      }),
    );
    for (const hidden of ['hunter2', 'abc123', 's3cret', '98765']) {
      expect(output).not.toContain(hidden);
    }
    expect(output).toContain('******3210');
  });

  it('leaves UUIDs as they are', () => {
    const id = '01930000-1234-7000-8000-000000000001';
    expect(capture(() => logger.info('id', { jobId: id }))).toContain(id);
  });
});
