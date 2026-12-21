// Screen 3.4 Client 360. Overview and Details are built in P1-01; the other tabs arrive with their tasks.
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { EmptyState, StatusBadge, cn } from '@platform/ui-app';
import { authorize } from '../../../../../../lib/auth/access';
import { requirePermission } from '../../../../../../lib/auth/permissions';
import { getClient } from '../../../../../../lib/clients';
import { formatDate, formatPhone } from '../../../../../../lib/format';
import { GST_STATES } from '../../../../../../lib/schemas/gst-states';
import { STATUS_LABEL, STATUS_TONE } from '../status';
import { DetailsForm } from './details-form';

const TABS = [
  'Overview', 'Details', 'Sites', 'Subscriptions', 'Invoices', 'Payments',
  'Credits', 'Users', 'Tickets', 'Licences', 'Activity', 'Exit',
] as const;

const digits = (phone: string) => phone.replace(/\D/g, '');

export default async function ClientPage(props: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ tab?: string }>;
}) {
  const { tenant, access } = await requirePermission('clients.view');
  const { id } = await props.params;
  const client = await getClient(tenant, id);
  if (!client) notFound();
  const wanted = (await props.searchParams).tab;
  const tab = TABS.find((t) => t.toLowerCase() === wanted) ?? 'Overview';
  const canEdit = (await authorize(access, 'clients.manage')) !== null;

  const owner = client.contacts.find((c) => c.kind === 'PRIMARY');
  const state = GST_STATES.find((s) => s.code === client.stateCode);
  const ids = Object.fromEntries(client.contacts.map((c) => [c.kind, c.id]));
  const contactOf = (kind: string) => client.contacts.find((c) => c.kind === kind);
  const defaults: Record<string, string> = {
    legalName: client.legalName,
    brandName: client.brandName,
    gstin: client.gstin ?? '',
    addressLine1: client.addressLine1,
    addressLine2: client.addressLine2 ?? '',
    city: client.city,
    stateCode: client.stateCode,
    pincode: client.pincode,
    notes: client.notes ?? '',
  };
  for (const kind of ['PRIMARY', 'BILLING', 'TECHNICAL'] as const) {
    const c = contactOf(kind);
    const p = kind.toLowerCase();
    defaults[`${p}Name`] = c?.name ?? '';
    defaults[`${p}Email`] = c?.email ?? '';
    defaults[`${p}Phone`] = c?.phone ?? '';
  }

  return (
    <main className="space-y-4 p-4 md:p-6">
      <header className="space-y-2">
        <div className="flex flex-wrap items-center gap-2">
          <h1 className="text-xl font-semibold">{client.brandName}</h1>
          <StatusBadge tone={STATUS_TONE[client.status] ?? 'grey'}>
            {STATUS_LABEL[client.status] ?? client.status}
          </StatusBadge>
        </div>
        <p className="text-sm text-muted-foreground">{client.legalName}</p>
        {owner ? (
          <p className="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm">
            <span>
              {owner.name} · {formatPhone(owner.phone)}
            </span>
            {owner.phone ? (
              <>
                <a className="underline" href={`tel:${owner.phone}`}>Call</a>
                <a className="underline" href={`https://wa.me/${digits(owner.phone)}`}>WhatsApp</a>
              </>
            ) : null}
            {owner.email ? <a className="underline" href={`mailto:${owner.email}`}>Email</a> : null}
          </p>
        ) : null}
      </header>

      <nav aria-label="Client sections" className="flex gap-1 overflow-x-auto border-b border-border">
        {TABS.map((t) => (
          <Link
            key={t}
            href={`/clients/${client.id}?tab=${t.toLowerCase()}`}
            aria-current={t === tab ? 'page' : undefined}
            className={cn(
              'motion flex min-h-11 shrink-0 items-center px-3 text-sm md:min-h-9',
              t === tab ? 'border-b-2 border-accent text-foreground' : 'text-muted-foreground hover:bg-muted',
            )}
          >
            {t}
          </Link>
        ))}
      </nav>

      {tab === 'Details' ? (
        <DetailsForm clientId={client.id} defaults={defaults} contactIds={ids} canEdit={canEdit} />
      ) : tab === 'Overview' ? (
        <section className="grid gap-4 md:grid-cols-2" aria-label="Overview">
          <div className="rounded-lg border border-border p-4 text-sm">
            <h2 className="mb-2 font-semibold">Business</h2>
            <p>{client.addressLine1}{client.addressLine2 ? `, ${client.addressLine2}` : ''}</p>
            <p>{client.city}, {state?.name ?? client.stateCode} {client.pincode}</p>
            <p className="mt-2">GSTIN: {client.gstin ?? 'not set'}</p>
            <p>Sites: {client._count.sites}</p>
            <p>Created {formatDate(client.createdAt)}</p>
          </div>
          <div className="rounded-lg border border-border p-4 text-sm">
            <h2 className="mb-2 font-semibold">Contacts</h2>
            {client.contacts.length === 0 ? (
              <p className="text-muted-foreground">No contacts yet.</p>
            ) : (
              <ul className="space-y-2">
                {client.contacts.map((c) => (
                  <li key={c.id}>
                    <span className="font-medium">{c.name}</span>{' '}
                    <span className="text-muted-foreground">({c.kind.toLowerCase()})</span>
                    <div>{c.email ?? '-'} · {formatPhone(c.phone)}</div>
                  </li>
                ))}
              </ul>
            )}
          </div>
          {client.notes ? (
            <div className="rounded-lg border border-border p-4 text-sm md:col-span-2">
              <h2 className="mb-2 font-semibold">Notes</h2>
              <p className="whitespace-pre-wrap">{client.notes}</p>
            </div>
          ) : null}
        </section>
      ) : (
        <EmptyState message={`${tab} is coming in a later task.`} />
      )}
    </main>
  );
}
