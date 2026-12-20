// What the three message channels share.
import { read, type Source } from './env';

export type SendStatus = 'delivered' | 'sent' | 'failed';

export interface SendResult {
  providerMessageId: string;
  status: SendStatus;
}

/** Whose message it is, where known (PB-10 outbox line). */
export interface MessageContext {
  siteId?: string;
  clientId?: string;
}

/** ADP-002: the status comes from env; "failed" lets testers exercise failure paths. */
export function mockStatus(source: Source, name: string): SendStatus {
  const value = read(source, name) ?? 'delivered';
  if (value === 'delivered' || value === 'sent' || value === 'failed') return value;
  throw new Error(`${name} must be delivered, sent or failed.`);
}
