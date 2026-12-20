import { read, requireDriver, type Source } from './env';
import { appendOutbox, type OutboxEntry } from './outbox';
import { mockStatus, type MessageContext, type SendResult } from './send';

export interface WhatsAppTemplateMessage extends MessageContext {
  to: string;
  templateName: string;
  lang: string;
  vars: Record<string, string>;
}

export interface WhatsAppTextMessage extends MessageContext {
  to: string;
  text: string;
}

export interface WhatsAppAdapter {
  sendTemplate(message: WhatsAppTemplateMessage): Promise<SendResult>;
  sendText(message: WhatsAppTextMessage): Promise<SendResult>;
}

/** ADP-002: sends nothing, writes the full payload, returns the values from env. */
export function whatsappAdapter(source: Source = process.env): WhatsAppAdapter {
  requireDriver(source, 'WHATSAPP_DRIVER', 'mock');
  const record = (entry: OutboxEntry): Promise<SendResult> => {
    const result: SendResult = {
      providerMessageId: read(source, 'MOCK_WHATSAPP_MESSAGE_ID') ?? 'MOCK-WA-0001',
      status: mockStatus(source, 'MOCK_WHATSAPP_STATUS'),
    };
    appendOutbox('whatsapp', { channel: 'whatsapp', driver: 'mock', ...entry, result }, source);
    return Promise.resolve(result);
  };
  return {
    sendTemplate: ({ templateName, ...message }) => record({ ...message, template: templateName }),
    sendText: ({ text, ...message }) => record({ ...message, body: text }),
  };
}
