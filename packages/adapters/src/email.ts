import { read, requireDriver, type Source } from './env';
import { appendOutbox, writeEmailFile } from './outbox';
import type { MessageContext, SendResult } from './send';

export interface EmailMessage extends MessageContext {
  to: string;
  subject: string;
  html: string;
  text: string;
  replyTo?: string;
  headers?: Record<string, string>;
}

export interface EmailAdapter {
  send(message: EmailMessage): Promise<SendResult>;
}

/** ADP-002: sends nothing; the message is saved as an .html file plus an index line (PB-10). */
export function emailAdapter(source: Source = process.env): EmailAdapter {
  requireDriver(source, 'EMAIL_DRIVER', 'mock');
  return {
    send({ html, ...message }) {
      const result: SendResult = {
        providerMessageId: read(source, 'MOCK_EMAIL_MESSAGE_ID') ?? 'MOCK-EMAIL-0001',
        status: 'delivered',
      };
      const file = writeEmailFile(message.to, message.subject, html, source);
      appendOutbox('email', { channel: 'email', driver: 'mock', ...message, file, result }, source);
      return Promise.resolve(result);
    },
  };
}
