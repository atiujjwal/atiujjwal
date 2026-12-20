// ENV-001: the app refuses to start if a required variable is missing or malformed.
import { env } from '../../env';
import { logger } from './logger';

try {
  env();
} catch (error) {
  logger.error(error instanceof Error ? error.message : 'Invalid environment variables');
  process.exit(1);
}
