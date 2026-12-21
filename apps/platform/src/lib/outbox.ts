// MOCK-002, MOCK-003, MOCK-005: the Hub's view of the mock outbox. Server only.
import { resetOutbox } from '@platform/adapters';
import { authContext, withTenant } from '@platform/db';
import { env } from '../../env';
import { audit, type RequestInfo } from './audit/audit';
import type { Session } from './auth/sessions';
import { actorOf } from './auth/users';

/** MOCK-002: the page and its email route do not exist in production. */
export function outboxVisible(): boolean {
  return env().APP_ENV !== 'production';
}

/** MOCK-002: staff only (D-069 default: any signed-in staff user). */
export function mayViewOutbox(session: Session): boolean {
  return outboxVisible() && session.account.kind === 'staff';
}

/** MOCK-002, SEC-025: empties the mock outbox files and records who did it. */
export async function clearOutbox(session: Session, request: RequestInfo): Promise<void> {
  if (!mayViewOutbox(session)) throw new Error('The outbox is not available');
  resetOutbox();
  await withTenant(authContext(), async (tx) => {
    await audit(tx, actorOf(session.account), request, {
      action: 'mock_outbox.clear',
      entityType: 'MockOutbox',
      entityId: 'mock-outbox',
    });
  });
}
