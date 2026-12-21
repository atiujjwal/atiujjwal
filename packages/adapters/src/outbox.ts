// The mock outbox (PB-10, D-023): what each mock channel would have sent.
import {
  appendFileSync,
  existsSync,
  mkdirSync,
  readdirSync,
  readFileSync,
  renameSync,
  rmSync,
  statSync,
  writeFileSync,
} from 'node:fs';
import { dirname, isAbsolute, join, resolve } from 'node:path';
import { read, type Source } from './env';

export const CHANNELS = ['sms', 'whatsapp', 'email', 'otp', 'ai', 'provision'] as const;
export type OutboxChannel = (typeof CHANNELS)[number];

/** MOCK-006: files rotate at 5 MB per channel. */
export const ROTATE_AT_BYTES = 5 * 1024 * 1024;

export type OutboxEntry = Record<string, unknown>;

// The Platform runs from apps/platform, but the outbox lives at the repo root (D-023).
function repoRoot(): string {
  let dir = /*turbopackIgnore: true*/ process.cwd();
  for (;;) {
    const manifest = join(dir, 'package.json');
    if (
      existsSync(/*turbopackIgnore: true*/ manifest) &&
      /"workspaces"/.test(readFileSync(/*turbopackIgnore: true*/ manifest, 'utf8'))
    )
      return dir;
    if (dirname(dir) === dir) return /*turbopackIgnore: true*/ process.cwd();
    dir = dirname(dir);
  }
}

export function outboxDir(source: Source = process.env): string {
  const dir = read(source, 'MOCK_OUTBOX_DIR') ?? '.mock-outbox';
  return isAbsolute(dir) ? dir : resolve(/*turbopackIgnore: true*/ repoRoot(), dir);
}

// email keeps its index and HTML files in a folder of its own (PB-10).
function location(channel: OutboxChannel, source: Source) {
  const root = outboxDir(source);
  return channel === 'email'
    ? { dir: join(root, 'email'), name: 'index' }
    : { dir: root, name: channel };
}

export function currentFile(channel: OutboxChannel, source: Source = process.env): string {
  const { dir, name } = location(channel, source);
  return join(dir, `${name}.jsonl`);
}

/** The channel's files, oldest first: name.1.jsonl, name.2.jsonl, ..., name.jsonl. */
function files(channel: OutboxChannel, source: Source): string[] {
  const { dir, name } = location(channel, source);
  if (!existsSync(/*turbopackIgnore: true*/ dir)) return [];
  const pattern = new RegExp(`^${name}(?:\\.(\\d+))?\\.jsonl$`);
  return readdirSync(/*turbopackIgnore: true*/ dir)
    .flatMap((file) => {
      const match = pattern.exec(file);
      return match ? [{ file, order: match[1] ? Number(match[1]) : Infinity }] : [];
    })
    .sort((a, b) => a.order - b.order)
    .map(({ file }) => join(dir, file));
}

export function appendOutbox(
  channel: OutboxChannel,
  entry: OutboxEntry,
  source: Source = process.env,
): void {
  const { dir, name } = location(channel, source);
  mkdirSync(/*turbopackIgnore: true*/ dir, { recursive: true });
  const file = currentFile(channel, source);
  // MOCK-006: the full file is renamed, never deleted (D-057).
  if (
    existsSync(/*turbopackIgnore: true*/ file) &&
    statSync(/*turbopackIgnore: true*/ file).size >= ROTATE_AT_BYTES
  ) {
    let next = 1;
    while (existsSync(/*turbopackIgnore: true*/ join(dir, `${name}.${next}.jsonl`))) next += 1;
    renameSync(/*turbopackIgnore: true*/ file, join(dir, `${name}.${next}.jsonl`));
  }
  appendFileSync(
    /*turbopackIgnore: true*/ file,
    `${JSON.stringify({ at: new Date().toISOString(), ...entry })}\n`,
    'utf8',
  );
}

const clean = (text: string) =>
  text
    .replace(/[^a-zA-Z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 60);

/** Saves an email as its own .html file and returns the file name (D-057). */
export function writeEmailFile(
  to: string,
  subject: string,
  html: string,
  source: Source = process.env,
): string {
  const { dir } = location('email', source);
  mkdirSync(/*turbopackIgnore: true*/ dir, { recursive: true });
  const base = `${new Date().toISOString().replaceAll(':', '')}-${clean(to)}-${clean(subject)}`;
  let file = `${base}.html`;
  for (let n = 2; existsSync(/*turbopackIgnore: true*/ join(dir, file)); n += 1)
    file = `${base}-${n}.html`;
  writeFileSync(/*turbopackIgnore: true*/ join(dir, file), html, 'utf8');
  return file;
}

/** MOCK-003: every line a channel has written, oldest first. */
export function readOutbox(channel: OutboxChannel, source: Source = process.env): OutboxEntry[] {
  return files(channel, source).flatMap((file) =>
    readFileSync(/*turbopackIgnore: true*/ file, 'utf8')
      .split('\n')
      .filter((line) => line !== '')
      .map((line) => JSON.parse(line) as OutboxEntry),
  );
}

/**
 * MOCK-003: empties the outbox. Only files the outbox writes are removed, so a wrong
 * MOCK_OUTBOX_DIR cannot delete anything else.
 */
export function resetOutbox(source: Source = process.env): void {
  for (const channel of CHANNELS) {
    for (const file of files(channel, source))
      rmSync(/*turbopackIgnore: true*/ file, { force: true });
  }
  const { dir } = location('email', source);
  if (!existsSync(/*turbopackIgnore: true*/ dir)) return;
  for (const file of readdirSync(/*turbopackIgnore: true*/ dir)) {
    // Only names that writeEmailFile produces: they start with the time.
    if (/^\d{4}-\d{2}-\d{2}T.*\.html$/.test(file))
      rmSync(/*turbopackIgnore: true*/ join(dir, file), { force: true });
  }
}

/** MOCK-002: a channel's lines, newest first, keeping those whose text contains the search (any case). */
export function listOutbox(
  channel: OutboxChannel,
  search: string,
  source: Source = process.env,
): OutboxEntry[] {
  const needle = search.trim().toLowerCase();
  const lines = readOutbox(channel, source).reverse();
  return needle === ''
    ? lines
    : lines.filter((line) => JSON.stringify(line).toLowerCase().includes(needle));
}

/**
 * MOCK-002: the saved HTML of one email. Only names writeEmailFile produces are accepted,
 * so a name from the URL can never reach another file (path traversal). Null if absent.
 */
export function readEmailFile(name: string, source: Source = process.env): string | null {
  if (!/^\d{4}-\d{2}-\d{2}T[A-Za-z0-9.-]*\.html$/.test(name)) return null;
  const file = join(location('email', source).dir, name);
  return existsSync(/*turbopackIgnore: true*/ file)
    ? readFileSync(/*turbopackIgnore: true*/ file, 'utf8')
    : null;
}

/** MOCK-005, ADP-004: the env switch of each channel and the value that means "mock". */
const CHANNEL_SWITCH: Record<OutboxChannel, { name: string; mock: string }> = {
  sms: { name: 'SMS_DRIVER', mock: 'mock' },
  whatsapp: { name: 'WHATSAPP_DRIVER', mock: 'mock' },
  email: { name: 'EMAIL_DRIVER', mock: 'mock' },
  otp: { name: 'OTP_DRIVER', mock: 'static' },
  ai: { name: 'AI_DRIVER', mock: 'mock' },
  provision: { name: 'PROVISION_DRIVER', mock: 'mock' },
};

/** MOCK-005: true when the channel runs a mock (or static OTP) driver. */
export function isMockChannel(channel: OutboxChannel, source: Source = process.env): boolean {
  const { name, mock } = CHANNEL_SWITCH[channel];
  return read(source, name) === mock;
}
