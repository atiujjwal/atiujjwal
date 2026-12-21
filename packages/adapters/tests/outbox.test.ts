import { existsSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterAll, beforeEach, describe, expect, it } from 'vitest';
import { readOutbox, resetOutbox } from '../src';
import {
  appendOutbox,
  isMockChannel,
  listOutbox,
  readEmailFile,
  ROTATE_AT_BYTES,
  writeEmailFile,
} from '../src/outbox';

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

describe('MOCK-002 viewer helpers', () => {
  it('lists newest first and filters by search text, any case', () => {
    appendOutbox('sms', { to: '+911', body: 'Hello Ravi' }, source);
    appendOutbox('sms', { to: '+912', body: 'Other' }, source);
    expect(listOutbox('sms', '', source).map((l) => l.to)).toEqual(['+912', '+911']);
    expect(listOutbox('sms', ' RAVI ', source).map((l) => l.to)).toEqual(['+911']);
  });

  it('reads a saved email and refuses any other name', () => {
    const file = writeEmailFile('a@b.in', 'Hi', '<p>x</p>', source);
    expect(readEmailFile(file, source)).toBe('<p>x</p>');
    expect(readEmailFile('../../package.json', source)).toBeNull();
    expect(readEmailFile('..\\2026-12-20T1.html', source)).toBeNull();
    expect(readEmailFile('2026-12-20T1-missing.html', source)).toBeNull();
  });
});

describe('MOCK-005 mock channels', () => {
  it('flags mock and static drivers only', () => {
    const s = { OTP_DRIVER: 'static', SMS_DRIVER: 'mock', EMAIL_DRIVER: 'zeptomail' };
    expect(isMockChannel('otp', s)).toBe(true);
    expect(isMockChannel('sms', s)).toBe(true);
    expect(isMockChannel('email', s)).toBe(false);
    expect(isMockChannel('ai', s)).toBe(false);
  });
});

describe('MOCK-002 viewer shows an OTP login and a test email', () => {
  it('lists both from the real drivers', async () => {
    const { otpAdapter } = await import('../src/otp');
    const { emailAdapter } = await import('../src/email');
    const s = { ...source, OTP_DRIVER: 'static', EMAIL_DRIVER: 'mock' };
    await otpAdapter(s).start({ userId: 'u1', email: 'owner@example.in' });
    await emailAdapter(s).send({
      to: 'a@example.in',
      subject: 'Test email',
      html: '<p>Hello</p>',
      text: 'Hello',
    });
    expect(listOutbox('otp', 'owner@example.in', s)).toHaveLength(1);
    const [mail] = listOutbox('email', 'test email', s);
    expect(readEmailFile(String(mail?.file), s)).toContain('<p>Hello</p>');
  });
});
