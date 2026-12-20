// ENV-001: the app refuses to start if a required variable is missing or malformed.
import { assertProductionDrivers, createAdapters } from '@platform/adapters';
import { env } from '../../env';
import { logger } from './logger';

try {
  env();
  // ADP-004 first, then ADP-001: a driver that is not built stops the app (D-057).
  assertProductionDrivers(process.env);
  createAdapters(process.env);
} catch (error) {
  logger.error(error instanceof Error ? error.message : 'Invalid environment variables');
  process.exit(1);
}
