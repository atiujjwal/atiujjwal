import { read, requireDriver, type Source } from './env';
import { appendOutbox } from './outbox';

export interface OtpAdapter {
  start(user: { userId: string; email: string }): Promise<void>;
  verify(attempt: { userId: string; code: string }): Promise<boolean>;
}

/**
 * D-020: DEV_STATIC_OTP is accepted for every user. Lockout on wrong codes belongs to
 * authentication (P0-07). The code itself is never written to the outbox.
 */
export function otpAdapter(source: Source = process.env): OtpAdapter {
  requireDriver(source, 'OTP_DRIVER', 'static');
  return {
    start({ userId, email }) {
      appendOutbox('otp', { channel: 'otp', driver: 'static', userId, to: email }, source);
      return Promise.resolve();
    },
    verify: ({ code }) => Promise.resolve(code === (read(source, 'DEV_STATIC_OTP') ?? '123456')),
  };
}
