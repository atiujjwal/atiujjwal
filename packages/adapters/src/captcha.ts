import { requireDriver, type Source } from './env';

export interface CaptchaAdapter {
  verify(token: string, ip: string): Promise<boolean>;
}

/** The mock passes every token (D-057). */
export function captchaAdapter(source: Source = process.env): CaptchaAdapter {
  requireDriver(source, 'CAPTCHA_DRIVER', 'mock');
  return { verify: () => Promise.resolve(true) };
}
