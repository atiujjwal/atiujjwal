// T-P0-02 (amended by D-020) to T-P0-06 and the session rules of SEC-001..005.
import { randomBytes } from 'node:crypto';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { readOutbox, resetOutbox } from '@platform/adapters';
import { disconnect, withTenant } from '@platform/db';
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import { changePassword } from '../src/lib/auth/account';
import {
  acceptInvite,
  confirmEmailChange,
  createInvite,
  findInvite,
  requestEmailChange,
  requestReset,
  resetPassword,
} from '../src/lib/auth/links';
import { isLocked, login, verifyOtp } from '../src/lib/auth/login';
import { hashPassword } from '../src/lib/auth/password';
import { requireSession } from '../src/lib/auth/request';
import { findSession } from '../src/lib/auth/sessions';
import { readSigned, signToken } from '../src/lib/auth/tokens';
import { findAccount } from '../src/lib/auth/users';
import { MESSAGES, phoneSchema, strength, type Audience } from '../src/lib/schemas/auth';
import { validEnv } from './valid-env';

const browser = vi.hoisted(() => ({ cookie: undefined as string | undefined }));
vi.mock('next/headers', () => ({
  headers: () => Promise.resolve(new Headers({ host: 'hub.localhost:3000' })),
  cookies: () => Promise.resolve({ get: () => browser.cookie && { value: browser.cookie } }),
}));
vi.mock('next/navigation', () => ({
  redirect: (to: string) => {
    throw new Error(`redirect:${to}`);
  },
}));

// Each sign-in is several database round trips, and these tests do many of them.
vi.setConfig({ testTimeout: 30_000 });

const url = process.env.TEST_DATABASE_URL;
if (!url) throw new Error('TEST_DATABASE_URL is not set (see .env.example)');

const outbox = mkdtempSync(join(tmpdir(), 'auth-outbox-'));
const run = randomBytes(6).toString('hex');
const staff = { siteIds: [], clientId: null, isStaff: true };
const password = 'Correct-Horse-9';
let count = 0;
let clientId = '';
const staffIds: string[] = [];
const emails: string[] = [];

// Its own address for every request, so the per-IP limit of one test cannot touch another.
const request = (userAgent = 'Browser A') => {
  count += 1;
  return { ip: `${run}-${count}`, userAgent, requestId: `test-${run}` };
};
const address = () => {
  count += 1;
  const email = `auth-${run}-${count}@example.com`;
  emails.push(email);
  return email;
};

async function makeStaff(status: 'ACTIVE' | 'INVITED' = 'ACTIVE') {
  const passwordHash = status === 'ACTIVE' ? await hashPassword(password) : null;
  const user = await withTenant(staff, (tx) =>
    tx.staffUser.create({
      data: { name: 'Test', email: address(), role: 'ADMIN', status, passwordHash },
    }),
  );
  staffIds.push(user.id);
  return user;
}

async function signIn(email: string, kind: Audience = 'staff', userAgent?: string) {
  const info = request(userAgent);
  const result = await login(kind, { email, password }, info);
  if (!result.ok) throw new Error(result.error);
  expect(await verifyOtp(kind, result.token, '123456', info)).toEqual({ ok: true });
  return result.token;
}

const mails = (to: string) => readOutbox('email').filter((line) => line.to === to);
const linkToken = (to: string) => String(mails(to).at(-1)?.text).split('/').at(-1)!;
const later = (ms: number) => vi.setSystemTime(Date.now() + ms);
const minutes = (n: number) => n * 60_000;

beforeAll(async () => {
  for (const [name, value] of Object.entries(validEnv)) vi.stubEnv(name, value);
  vi.stubEnv('DATABASE_URL', url);
  vi.stubEnv('MOCK_OUTBOX_DIR', outbox);
  const client = await withTenant(staff, (tx) =>
    tx.client.create({
      data: {
        publicId: `cli_auth_${run}`,
        legalName: 'x',
        brandName: 'x',
        addressLine1: 'x',
        city: 'x',
        stateCode: '09',
        pincode: '000000',
      },
    }),
  );
  clientId = client.id;
});

afterEach(() => {
  vi.useRealTimers();
  resetOutbox();
  browser.cookie = undefined;
});

// Audit rows stay: the app role cannot delete them (SEC-025).
afterAll(async () => {
  await withTenant(staff, async (tx) => {
    const users = await tx.clientUser.findMany({ where: { clientId }, select: { id: true } });
    const owners = [...staffIds, ...users.map((u) => u.id)];
    const either = { OR: [{ staffId: { in: owners } }, { clientUserId: { in: owners } }] };
    await tx.session.deleteMany({ where: either });
    await tx.authToken.deleteMany({ where: either });
    await tx.loginAttempt.deleteMany({ where: { email: { in: emails } } });
    await tx.clientUser.deleteMany({ where: { clientId } });
    await tx.staffUser.deleteMany({ where: { id: { in: staffIds } } });
    await tx.client.delete({ where: { id: clientId } });
  });
  await disconnect();
  rmSync(outbox, { recursive: true, force: true });
  vi.unstubAllEnvs();
});

describe('T-P0-02 login asks for the OTP step (SEC-002, D-020)', () => {
  it('opens nothing until DEV_STATIC_OTP is given, and rejects other codes', async () => {
    const user = await makeStaff();
    const info = request();
    const result = await login('staff', { email: user.email, password }, info);
    if (!result.ok) throw new Error(result.error);
    browser.cookie = signToken(result.token);
    await expect(requireSession()).rejects.toThrow('redirect:/login/mfa');
    expect(await verifyOtp('staff', result.token, '000000', info)).toMatchObject({
      error: MESSAGES.badCode,
      ended: false,
    });
    await expect(requireSession()).rejects.toThrow('redirect:/login/mfa');
    expect(await verifyOtp('staff', result.token, '123456', info)).toEqual({ ok: true });
    await expect(requireSession()).resolves.toMatchObject({ verified: true });
  });

  it('sends a visitor without a valid cookie to sign in', async () => {
    await expect(requireSession()).rejects.toThrow('redirect:/login');
    browser.cookie = 'forged.signature';
    await expect(requireSession()).rejects.toThrow('redirect:/login');
  });

  it('signs a staff account in on the Hub only (D-062)', async () => {
    const user = await makeStaff();
    const result = await login('client', { email: user.email, password }, request());
    expect(result).toEqual({ ok: false, error: MESSAGES.badLogin });
    const token = await signIn(user.email);
    expect(await findSession(token, 'client')).toBeNull();
  });
});

describe('T-P0-03 lockout (SEC-004)', () => {
  it('refuses the 6th attempt for 15 minutes and sends one lockout email', async () => {
    vi.useFakeTimers({ toFake: ['Date'] });
    const user = await makeStaff();
    const attempt = (given: string) =>
      login('staff', { email: user.email, password: given }, request());
    for (let i = 0; i < 5; i += 1)
      expect(await attempt('wrong password')).toEqual({ ok: false, error: MESSAGES.badLogin });
    expect(await attempt(password)).toEqual({ ok: false, error: MESSAGES.locked });
    expect(mails(user.email).map((m) => m.subject)).toEqual([MESSAGES.locked]);
    later(minutes(14));
    expect(await attempt(password)).toEqual({ ok: false, error: MESSAGES.locked });
    later(minutes(2));
    expect(await attempt(password)).toMatchObject({ ok: true });
  });

  it('locks an address after 5 failures across accounts', async () => {
    const info = request();
    for (let i = 0; i < 5; i += 1)
      await login('staff', { email: address(), password: 'wrong password' }, info);
    const user = await makeStaff();
    expect(await login('staff', { email: user.email, password }, info)).toEqual({
      ok: false,
      error: MESSAGES.locked,
    });
  });

  it('counts wrong codes and ends the attempt at the fifth', async () => {
    const user = await makeStaff();
    const info = request();
    const result = await login('staff', { email: user.email, password }, info);
    if (!result.ok) throw new Error(result.error);
    for (let i = 0; i < 4; i += 1)
      expect(await verifyOtp('staff', result.token, '000000', info)).toMatchObject({
        ended: false,
      });
    expect(await verifyOtp('staff', result.token, '000000', info)).toMatchObject({ ended: true });
    expect(await findSession(result.token, 'staff')).toBeNull();
  });

  it('holds against guesses sent at the same time', async () => {
    const user = await makeStaff();
    const results = await Promise.all(
      Array.from({ length: 8 }, () =>
        login('staff', { email: user.email, password: 'wrong password' }, request()),
      ),
    );
    expect(results.filter((r) => !r.ok && r.error === MESSAGES.badLogin)).toHaveLength(5);
  });

  it('needs the 5 failures inside one 15 minute window', () => {
    const now = Date.now();
    const ago = (...list: number[]) => list.map((m) => new Date(now - minutes(m)));
    expect(isLocked(ago(20, 15, 10, 5, 1), now)).toBe(false);
    expect(isLocked(ago(14, 10, 8, 5, 1), now)).toBe(true);
    expect(isLocked(ago(30, 28, 26, 24, 16), now)).toBe(false);
  });
});

describe('T-P0-04 unknown email and wrong password look the same', () => {
  it('gives the same text in similar time', async () => {
    const user = await makeStaff();
    const time = async (email: string) => {
      const start = performance.now();
      const result = await login('staff', { email, password: 'wrong password' }, request());
      expect(result).toEqual({ ok: false, error: MESSAGES.badLogin });
      return performance.now() - start;
    };
    await time(address());
    const unknown: number[] = [];
    const wrong: number[] = [];
    for (let i = 0; i < 4; i += 1) {
      unknown.push(await time(address()));
      wrong.push(await time(user.email));
    }
    const median = (list: number[]) => list.sort((a, b) => a - b)[2];
    expect(median(unknown) / median(wrong)).toBeGreaterThan(0.5);
    expect(median(unknown) / median(wrong)).toBeLessThan(2);
  });
});

describe('T-P0-05 password reset (SEC-005)', () => {
  it('works once and revokes other sessions', async () => {
    const user = await makeStaff();
    const session = await signIn(user.email);
    await requestReset('staff', user.email, request());
    const token = linkToken(user.email);
    expect(await resetPassword('staff', token, 'Another-Horse-9', request())).toEqual({ ok: true });
    expect(await findSession(session, 'staff')).toBeNull();
    expect(await resetPassword('staff', token, 'Third-Horse-99', request())).toEqual({
      ok: false,
      error: MESSAGES.badReset,
    });
  });

  it('is rejected after 30 minutes', async () => {
    vi.useFakeTimers({ toFake: ['Date'] });
    const user = await makeStaff();
    await requestReset('staff', user.email, request());
    later(minutes(31));
    expect(
      await resetPassword('staff', linkToken(user.email), 'Another-Horse-9', request()),
    ).toEqual({ ok: false, error: MESSAGES.badReset });
  });

  it('sends nothing for an unknown email and refuses a breached password', async () => {
    const unknown = address();
    await requestReset('staff', unknown, request());
    expect(mails(unknown)).toEqual([]);
    expect(await resetPassword('staff', 'x', 'password123', request())).toEqual({
      ok: false,
      error: MESSAGES.breached,
    });
  });
});

describe('T-P0-06 invitations (SEC-005)', () => {
  const details = { invitedByName: 'Owner', role: 'ADMIN', siteNames: [] };

  async function invite() {
    const user = await makeStaff('INVITED');
    const actor = { kind: 'staff' as const, id: user.id, clientId: null };
    await createInvite('staff', user.id, details, actor, request());
    return { user, token: linkToken(user.email) };
  }

  it('activates the user once within 48 hours', async () => {
    const { user, token } = await invite();
    expect(await findInvite('staff', token)).toMatchObject(details);
    const input = { name: 'New Name', password };
    expect(await acceptInvite('staff', token, input, request())).toEqual({ ok: true });
    expect(await acceptInvite('staff', token, input, request())).toMatchObject({ ok: false });
    await signIn(user.email);
  });

  it('is rejected after 48 hours with "ask for a new invitation"', async () => {
    vi.useFakeTimers({ toFake: ['Date'] });
    const { token } = await invite();
    later(minutes(48 * 60 + 1));
    const result = await acceptInvite('staff', token, { name: 'x', password }, request());
    expect(result).toEqual({ ok: false, error: MESSAGES.badInvite });
    expect(MESSAGES.badInvite).toContain('ask for a new invitation');
  });
});

describe('sessions and account (SEC-003, SEC-004)', () => {
  it('ends a Hub session after 12 idle hours, and use keeps it alive', async () => {
    vi.useFakeTimers({ toFake: ['Date'] });
    const user = await makeStaff();
    const token = await signIn(user.email);
    later(minutes(11 * 60));
    expect(await findSession(token, 'staff')).not.toBeNull();
    later(minutes(11 * 60));
    expect(await findSession(token, 'staff')).not.toBeNull();
    later(minutes(12 * 60));
    expect(await findSession(token, 'staff')).toBeNull();
  });

  it('keeps a Dashboard session for 7 idle days and writes audit rows', async () => {
    vi.useFakeTimers({ toFake: ['Date'] });
    const email = address();
    const passwordHash = await hashPassword(password);
    const user = await withTenant(staff, (tx) =>
      tx.clientUser.create({
        data: { clientId, name: 'Client', email, status: 'ACTIVE', passwordHash },
      }),
    );
    const token = await signIn(email, 'client');
    later(minutes(6 * 24 * 60));
    expect(await findSession(token, 'client')).not.toBeNull();
    later(minutes(7 * 24 * 60));
    expect(await findSession(token, 'client')).toBeNull();
    const rows = await withTenant(staff, (tx) =>
      tx.auditLog.findMany({ where: { actorId: user.id }, orderBy: { id: 'asc' } }),
    );
    expect(rows.map((r) => r.action)).toEqual(['session.create', 'auth.login']);
    expect(rows.every((r) => r.clientId === clientId)).toBe(true);
  });

  it('alerts on a new device but not on the first or a known one', async () => {
    const user = await makeStaff();
    await signIn(user.email, 'staff', 'Browser A');
    await signIn(user.email, 'staff', 'Browser A');
    expect(mails(user.email)).toEqual([]);
    await signIn(user.email, 'staff', 'Browser B');
    expect(mails(user.email).map((m) => m.subject)).toEqual(['New sign-in to your account']);
  });

  it('changes the password only with the current one, and the email only after the link', async () => {
    const user = await makeStaff();
    const read = () => withTenant(staff, (tx) => findAccount(tx, 'staff', { id: user.id }));
    const account = (await read())!;
    const next = 'Another-Horse-9';
    expect(await changePassword(account, { current: 'no', password: next }, request())).toEqual({
      ok: false,
      error: MESSAGES.wrongPassword,
    });
    const email = address();
    await requestEmailChange(account, email, request());
    expect((await read())!.email).toBe(user.email);
    expect(await confirmEmailChange('staff', linkToken(email), request())).toEqual({ ok: true });
    expect((await read())!.email).toBe(email);
  });

  it('signs cookie values and checks form input', () => {
    expect(readSigned(signToken('abc'))).toBe('abc');
    expect(readSigned('abc.def')).toBeNull();
    expect(strength('short')).toBe(0);
    expect(strength('abcdefghijklmnO1!')).toBe(4);
    expect(phoneSchema.parse('98765 43210')).toBe('+919876543210');
    expect(phoneSchema.parse('+91')).toBe('');
    expect(phoneSchema.safeParse('123').success).toBe(false);
  });
});
