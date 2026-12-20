// OPS-002: database, storage, Redis and queue lag.
import { env } from '../../../../../env';
import { deepHealth } from '../../../../lib/health';
import { respond } from '../../../../lib/respond';

export const dynamic = 'force-dynamic';

export async function GET(): Promise<Response> {
  const requestId = crypto.randomUUID();
  const { httpStatus, body } = await deepHealth(env(), requestId);
  return respond(requestId, body, httpStatus);
}
