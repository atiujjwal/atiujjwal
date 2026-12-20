import { createHash } from 'node:crypto';
import { requireDriver, type Source } from './env';

/** The size of knowledge_chunks.embedding, vector(1536) in 01. */
export const EMBEDDING_SIZE = 1536;

export interface EmbedAdapter {
  embed(texts: string[]): Promise<number[][]>;
}

// Deterministic, unit length, from SHA-256 of the text (D-057).
function vector(text: string): number[] {
  const bytes = createHash('shake256', { outputLength: EMBEDDING_SIZE }).update(
    createHash('sha256').update(text).digest(),
  );
  const values = [...bytes.digest()].map((byte) => byte - 127.5);
  const length = Math.hypot(...values);
  return values.map((value) => value / length);
}

export function embedAdapter(source: Source = process.env): EmbedAdapter {
  requireDriver(source, 'EMBED_DRIVER', 'mock');
  return { embed: (texts) => Promise.resolve(texts.map(vector)) };
}
