import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterAll, beforeEach, describe, expect, it } from 'vitest';
import {
  aiAdapter,
  captchaAdapter,
  createAdapters,
  emailAdapter,
  embedAdapter,
  EMBEDDING_SIZE,
  otpAdapter,
  outboxDir,
  readOutbox,
  resetOutbox,
  smsAdapter,
  whatsappAdapter,
} from '../src';

const dir = mkdtempSync(join(tmpdir(), 'outbox-drivers-'));
const source = {
  MOCK_OUTBOX_DIR: dir,
  OTP_DRIVER: 'static',
  SMS_DRIVER: 'mock',
  WHATSAPP_DRIVER: 'mock',
  EMAIL_DRIVER: 'mock',
  AI_DRIVER: 'mock',
  EMBED_DRIVER: 'mock',
  CAPTCHA_DRIVER: 'mock',
  MOCK_AI_LATENCY_MS: '0',
};
const sms = {
  to: '+919876543210',
  templateKey: 'enquiry.alert',
  vars: { name: 'A' },
  senderId: 'X',
};

beforeEach(() => resetOutbox(source));
afterAll(() => rmSync(dir, { recursive: true, force: true }));

describe('ADP-001 driver selection', () => {
  it('builds every adapter from env', () => {
    expect(Object.keys(createAdapters(source))).toHaveLength(7);
    expect(outboxDir(source)).toBe(dir);
  });

  it('refuses a driver that is not built, or not set, naming the variable', () => {
    expect(() => createAdapters({ ...source, EMAIL_DRIVER: 'zeptomail' })).toThrow(/EMAIL_DRIVER/);
    expect(() => createAdapters({ ...source, SMS_DRIVER: '' })).toThrow(/SMS_DRIVER is not set/);
  });
});

describe('ADP-002 SMS mock', () => {
  it('writes the full payload and returns the stated defaults', async () => {
    const result = await smsAdapter(source).send(sms);
    expect(result).toEqual({ providerMessageId: 'MOCK-SMS-0001', status: 'delivered' });
    expect(readOutbox('sms', source)).toMatchObject([
      { driver: 'mock', to: sms.to, template: 'enquiry.alert', vars: { name: 'A' }, result },
    ]);
  });

  it('returns the values from env, so failure paths can be tested', async () => {
    const adapter = smsAdapter({ ...source, MOCK_SMS_STATUS: 'failed', MOCK_SMS_MESSAGE_ID: 'I' });
    expect(await adapter.send(sms)).toEqual({ providerMessageId: 'I', status: 'failed' });
  });
});

describe('ADP-002 WhatsApp mock', () => {
  it('records templates and texts', async () => {
    const adapter = whatsappAdapter(source);
    await adapter.sendTemplate({ to: '+91', templateName: 't', lang: 'en', vars: {} });
    const result = await adapter.sendText({ to: '+91', text: 'hello' });
    expect(result.providerMessageId).toBe('MOCK-WA-0001');
    expect(readOutbox('whatsapp', source)).toMatchObject([
      { template: 't', lang: 'en' },
      { body: 'hello' },
    ]);
  });
});

describe('ADP-002 email mock', () => {
  it('saves the html file and an index line', async () => {
    const message = { to: 'a@example.com', subject: 'Hi: ../there', html: '<p>x</p>', text: 'x' };
    await emailAdapter(source).send(message);
    await emailAdapter(source).send(message);
    const [first, second] = readOutbox('email', source);
    expect(first?.file).toMatch(/^[\dTZ.-]+-a-example-com-Hi-there(-2)?\.html$/);
    expect(second?.file).not.toBe(first?.file);
    expect(readFileSync(join(dir, 'email', String(first?.file)), 'utf8')).toBe('<p>x</p>');
  });
});

describe('ADP-002 AI mock', () => {
  const request = {
    system: 'be brief',
    messages: [{ role: 'user' as const, content: 'hi there' }],
    maxTokens: 100,
  };

  it('replies with MOCK_AI_REPLY, counts words and records the prompt', async () => {
    const adapter = aiAdapter({ ...source, MOCK_AI_REPLY: 'one two three' });
    expect(await adapter.chat(request)).toEqual({
      text: 'one two three',
      usage: { inputTokens: 4, outputTokens: 3 },
    });
    expect(readOutbox('ai', source)).toMatchObject([{ system: 'be brief', maxTokens: 100 }]);
  });

  it('streams the same reply word by word', async () => {
    const pieces: string[] = [];
    for await (const piece of aiAdapter(source).chatStream(request)) pieces.push(piece);
    expect(pieces.length).toBeGreaterThan(1);
    expect(pieces.join('')).toBe('This is a test reply from the mock assistant.');
  });
});

describe('embedding and captcha mocks', () => {
  it('gives the same unit vector for the same text', async () => {
    const [a, b, c] = await embedAdapter(source).embed(['x', 'x', 'y']);
    expect(a).toHaveLength(EMBEDDING_SIZE);
    expect(a).toEqual(b);
    expect(a).not.toEqual(c);
    expect(Math.hypot(...(a ?? []))).toBeCloseTo(1);
  });

  it('passes every captcha token', async () => {
    expect(await captchaAdapter(source).verify('mock-pass', '127.0.0.1')).toBe(true);
  });
});

describe('D-020 static OTP', () => {
  it('accepts DEV_STATIC_OTP and rejects any other code', async () => {
    const adapter = otpAdapter({ ...source, DEV_STATIC_OTP: '654321' });
    expect(await adapter.verify({ userId: 'u', code: '654321' })).toBe(true);
    expect(await adapter.verify({ userId: 'u', code: '123456' })).toBe(false);
    expect(await otpAdapter(source).verify({ userId: 'u', code: '123456' })).toBe(true);
  });

  it('records which login asked, without the code', async () => {
    await otpAdapter(source).start({ userId: 'u', email: 'a@example.com' });
    expect(readOutbox('otp', source)).toMatchObject([{ userId: 'u', to: 'a@example.com' }]);
    expect(JSON.stringify(readOutbox('otp', source))).not.toContain('123456');
  });
});
