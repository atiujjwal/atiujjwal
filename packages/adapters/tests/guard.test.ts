import { describe, expect, it } from 'vitest';
import { assertProductionDrivers } from '../src';

const production = { APP_ENV: 'production', SMS_DRIVER: 'mock', OTP_DRIVER: 'static' };

describe('ADP-004, MOCK-005 production guard', () => {
  it('refuses mock and static drivers, naming them', () => {
    expect(() => assertProductionDrivers(production)).toThrow(/OTP_DRIVER=static, SMS_DRIVER=mock/);
  });

  it('allows them with ALLOW_MOCK_IN_PRODUCTION=true, or outside production', () => {
    expect(() =>
      assertProductionDrivers({ ...production, ALLOW_MOCK_IN_PRODUCTION: 'true' }),
    ).not.toThrow();
    expect(() => assertProductionDrivers({ ...production, APP_ENV: 'staging' })).not.toThrow();
  });
});
