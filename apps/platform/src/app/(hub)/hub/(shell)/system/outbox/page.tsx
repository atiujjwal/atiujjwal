// MOCK-002, MOCK-005: what each mock channel would have sent. Staff only; absent in production.
import Link from 'next/link';
import { notFound } from 'next/navigation';
import {
  CHANNELS,
  isMockChannel,
  listOutbox,
  type OutboxChannel,
  type OutboxEntry,
} from '@platform/adapters';
import { Badge, Button, EmptyState, Input, cn } from '@platform/ui-app';
import { requireSession } from '../../../../../../lib/auth/request';
import { mayViewOutbox } from '../../../../../../lib/outbox';
import { ClearButton } from './clear-button';

const LABELS: Record<OutboxChannel, string> = {
  sms: 'SMS',
  whatsapp: 'WhatsApp',
  email: 'Email',
  otp: 'OTP',
  ai: 'AI',
  provision: 'Provisioning',
};

type Params = { channel?: string; q?: string; open?: string };

function text(value: unknown): string {
  if (typeof value === 'string') return value;
  if (typeof value === 'number' || typeof value === 'boolean') return String(value);
  return '';
}

function Row({ channel, entry, open }: { channel: OutboxChannel; entry: OutboxEntry; open?: string }) {
  const file = typeof entry.file === 'string' ? entry.file : null;
  const summary =
    text(entry.subject) || text(entry.template) || text(entry.body) || text(entry.prompt) || text(entry.email);
  return (
    <li className="rounded-lg border border-border bg-card p-3 text-sm">
      <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
        <time dateTime={text(entry.at)} className="text-xs text-muted-foreground">
          {new Date(text(entry.at)).toLocaleString('en-IN', { timeZone: 'Asia/Kolkata' })}
        </time>
        {entry.to ? <span className="break-all font-medium">{text(entry.to)}</span> : null}
      </div>
      {summary ? <p className="mt-1 break-words">{summary}</p> : null}
      {file ? (
        <p className="mt-2">
          <Link
            className="underline"
            href={`/system/outbox?channel=${channel}${open === file ? '' : `&open=${encodeURIComponent(file)}`}`}
          >
            {open === file ? 'Hide email' : 'Open email'}
          </Link>
        </p>
      ) : null}
      {file && open === file ? (
        <iframe
          title={`Email ${text(entry.subject)}`}
          sandbox=""
          src={`/system/outbox/email/${encodeURIComponent(file)}`}
          className="mt-2 h-96 w-full rounded-md border border-border bg-white"
        />
      ) : null}
      <details className="mt-2">
        <summary className="cursor-pointer text-xs text-muted-foreground">Raw line</summary>
        <pre className="mt-1 overflow-x-auto rounded-md bg-muted p-2 text-xs">
          {JSON.stringify(entry, null, 2)}
        </pre>
      </details>
    </li>
  );
}

export default async function OutboxPage(props: { searchParams: Promise<Params> }) {
  const session = await requireSession();
  if (!mayViewOutbox(session)) notFound();
  const params = await props.searchParams;
  const channel = CHANNELS.find((c) => c === params.channel) ?? CHANNELS[0];
  const q = (params.q ?? '').slice(0, 200);

  let entries: OutboxEntry[] = [];
  let failed = false;
  try {
    entries = listOutbox(channel, q);
  } catch {
    failed = true;
  }

  return (
    <main className="space-y-4 p-4 md:p-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h1 className="text-xl font-semibold">Mock outbox</h1>
        <ClearButton />
      </div>

      <nav aria-label="Channels" className="flex gap-1 overflow-x-auto border-b border-border">
        {CHANNELS.map((c) => (
          <Link
            key={c}
            href={`/system/outbox?channel=${c}`}
            aria-current={c === channel ? 'page' : undefined}
            className={cn(
              'motion flex min-h-11 shrink-0 items-center gap-2 px-3 text-sm md:min-h-9',
              c === channel
                ? 'border-b-2 border-accent text-foreground'
                : 'text-muted-foreground hover:bg-muted',
            )}
          >
            {LABELS[c]}
            {isMockChannel(c) ? <Badge>Mock</Badge> : null}
          </Link>
        ))}
      </nav>

      <form action="/system/outbox" className="flex gap-2" role="search">
        <input type="hidden" name="channel" value={channel} />
        <label className="sr-only" htmlFor="outbox-q">
          Search {LABELS[channel]}
        </label>
        <Input id="outbox-q" name="q" type="search" defaultValue={q} placeholder="Search this channel" />
        <Button type="submit" variant="secondary">
          Search
        </Button>
      </form>

      {failed ? (
        <p role="alert" className="text-sm text-destructive">
          The outbox files could not be read. Check MOCK_OUTBOX_DIR and try again.
        </p>
      ) : entries.length === 0 ? (
        <EmptyState message={q ? 'Nothing matches that search.' : `No ${LABELS[channel]} records yet.`} />
      ) : (
        <ul className="space-y-2">
          {entries.map((entry, i) => (
            <Row key={`${text(entry.at)}-${i}`} channel={channel} entry={entry} open={params.open} />
          ))}
        </ul>
      )}
    </main>
  );
}
