import { setTimeout as delay } from 'node:timers/promises';
import { read, requireDriver, type Source } from './env';
import { appendOutbox } from './outbox';

export interface ChatMessage {
  role: 'user' | 'assistant';
  content: string;
}

export interface ChatRequest {
  system: string;
  messages: ChatMessage[];
  maxTokens: number;
}

export interface ChatResult {
  text: string;
  /** The mock counts words (D-056). */
  usage: { inputTokens: number; outputTokens: number };
}

export interface AiAdapter {
  chat(request: ChatRequest): Promise<ChatResult>;
  /** The reply word by word; joining the pieces gives the text of chat(). */
  chatStream(request: ChatRequest): AsyncIterable<string>;
}

const words = (text: string) => text.split(/\s+/).filter(Boolean).length;

/** ADP-002: records the prompt and replies with MOCK_AI_REPLY after MOCK_AI_LATENCY_MS. */
export function aiAdapter(source: Source = process.env): AiAdapter {
  requireDriver(source, 'AI_DRIVER', 'mock');

  async function reply(request: ChatRequest): Promise<string> {
    const text = read(source, 'MOCK_AI_REPLY') ?? 'This is a test reply from the mock assistant.';
    appendOutbox('ai', { channel: 'ai', driver: 'mock', ...request, reply: text }, source);
    await delay(Number(read(source, 'MOCK_AI_LATENCY_MS') ?? 600));
    return text;
  }

  return {
    async chat(request) {
      const text = await reply(request);
      const prompt = [request.system, ...request.messages.map((m) => m.content)].join(' ');
      return { text, usage: { inputTokens: words(prompt), outputTokens: words(text) } };
    },
    async *chatStream(request) {
      const text = await reply(request);
      yield* text.match(/\s*\S+\s*/g) ?? [];
    },
  };
}
