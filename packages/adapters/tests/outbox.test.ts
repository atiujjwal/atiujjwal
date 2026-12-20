import { existsSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterAll, beforeEach, describe, expect, it } from 'vitest';
import { readOutbox, resetOutbox } from '../src';
import { appendOutbox, ROTATE_AT_BYTES } from '../src/outbox';

const dir = mkdtempSync(join(tmpdir(), 'outbox-files-'));
const source = { MOCK_OUTBOX_DIR: dir };

beforeEach(() => resetOutbox(source));
afterAll(() => rmSync(dir, { recursive: true, force: true }));

describe('MOCK-006 rotation', () => {
  it('renames a full file and keeps every line, oldest first', () => {
    const big = 'x'.repeat(ROTATE_AT_BYTES);
    appendOutbox('sms', { n: 1, big }, source);
    appendOutbox('sms', { n: 2, big }, source);
    appendOutbox('sms', { n: 3 }, source);
    expect(existsSync(join(dir, 'sms.1.jsonl'))).toBe(true);
    expect(existsSync(join(dir, 'sms.2.jsonl'))).toBe(true);
    expect(readOutbox('sms', source).map((line) => line.n)).toEqual([1, 2, 3]);
  });
});

describe('MOCK-003 reset', () => {
  it('removes outbox files only', () => {
    appendOutbox('email', {}, source);
    mkdirSync(join(dir, 'email'), { recursive: true });
    writeFileSync(join(dir, 'email', '2026-12-20T1-a.html'), '');
    writeFileSync(join(dir, 'email', 'page.html'), '');
    writeFileSync(join(dir, 'keep.txt'), '');
    resetOutbox(source);
    expect(readOutbox('email', source)).toEqual([]);
    expect(existsSync(join(dir, 'email', '2026-12-20T1-a.html'))).toBe(false);
    expect(existsSync(join(dir, 'email', 'page.html'))).toBe(true);
    expect(existsSync(join(dir, 'keep.txt'))).toBe(true);
  });
});
