// Outside services behind adapters (SPEC-10, PB-10).
import { aiAdapter } from './ai';
import { captchaAdapter } from './captcha';
import { emailAdapter } from './email';
import { embedAdapter } from './embed';
import type { Source } from './env';
import { otpAdapter } from './otp';
import { smsAdapter } from './sms';
import { whatsappAdapter } from './whatsapp';

export * from './ai';
export * from './captcha';
export * from './email';
export * from './embed';
export * from './guard';
export * from './otp';
export * from './send';
export * from './sms';
export * from './whatsapp';
export {
  CHANNELS,
  currentFile,
  isMockChannel,
  listOutbox,
  outboxDir,
  readEmailFile,
  readOutbox,
  resetOutbox,
  type OutboxChannel,
  type OutboxEntry,
} from './outbox';
export type { Source } from './env';

/** ADP-001: every adapter as env selects it. Throws if a selected driver is not built. */
export function createAdapters(source: Source = process.env) {
  return {
    otp: otpAdapter(source),
    sms: smsAdapter(source),
    whatsapp: whatsappAdapter(source),
    email: emailAdapter(source),
    ai: aiAdapter(source),
    embed: embedAdapter(source),
    captcha: captchaAdapter(source),
  };
}
