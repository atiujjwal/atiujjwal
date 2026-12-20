import { read, type Source } from './env';

// D-020, MOCK-005: every switch and its development value. PROVISION_DRIVER is guarded
// although its adapter comes in P3 (D-056).
const DEVELOPMENT_DRIVERS = {
  OTP_DRIVER: 'static',
  SMS_DRIVER: 'mock',
  WHATSAPP_DRIVER: 'mock',
  EMAIL_DRIVER: 'mock',
  AI_DRIVER: 'mock',
  EMBED_DRIVER: 'mock',
  CAPTCHA_DRIVER: 'mock',
  PROVISION_DRIVER: 'mock',
};

/**
 * ADP-004, MOCK-005: production refuses to start with a mock or static driver unless
 * ALLOW_MOCK_IN_PRODUCTION=true.
 */
export function assertProductionDrivers(source: Source): void {
  if (read(source, 'APP_ENV') !== 'production') return;
  if (read(source, 'ALLOW_MOCK_IN_PRODUCTION') === 'true') return;
  const mocked = Object.entries(DEVELOPMENT_DRIVERS)
    .filter(([name, value]) => read(source, name) === value)
    .map(([name, value]) => `${name}=${value}`);
  if (mocked.length === 0) return;
  throw new Error(
    `Production cannot start with ${mocked.join(', ')} unless ALLOW_MOCK_IN_PRODUCTION=true.`,
  );
}
