import { read, requireDriver, type Source } from './env';
import { appendOutbox } from './outbox';
import { mockStatus, type MessageContext, type SendResult } from './send';

export interface SmsMessage extends MessageContext {
  to: string;
  templateKey: string;
  vars: Record<string, string>;
  senderId: string;
}

export interface SmsAdapter {
  send(message: SmsMessage): Promise<SendResult>;
}

/** ADP-002: sends nothing, writes the full payload, returns the values from env. */
export function smsAdapter(source: Source = process.env): SmsAdapter {
  requireDriver(source, 'SMS_DRIVER', 'mock');
  return {
    send({ templateKey, ...message }) {
      const result: SendResult = {
        providerMessageId: read(source, 'MOCK_SMS_MESSAGE_ID') ?? 'MOCK-SMS-0001',
        status: mockStatus(source, 'MOCK_SMS_STATUS'),
      };
      appendOutbox(
        'sms',
        { channel: 'sms', driver: 'mock', ...message, template: templateKey, result },
        source,
      );
      return Promise.resolve(result);
    },
  };
}
