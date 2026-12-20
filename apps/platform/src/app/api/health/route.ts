// OPS-002: the app answers. Dependencies are checked by /api/health/deep.
import { logger } from '../../../lib/logger';
import { respond } from '../../../lib/respond';

export const dynamic = 'force-dynamic';

export function GET(): Response {
  const requestId = crypto.randomUUID();
  logger.debug('Health check', { requestId });
  return respond(requestId, { status: 'ok', components: { app: { status: 'up' } } });
}
