// Screen 3.2 Clients list. RBAC-001: clients.view on the server. Plan, MRR, outstanding and credits arrive with
// their tasks and show "-" until then (Q-059 d).
import Link from 'next/link';
import { Button, EmptyState, StatusBadge, cn } from '@platform/ui-app';
import { requirePermission } from '../../../../../lib/auth/permissions';
import {
  CLIENT_STATUSES,
  PAGE_SIZES,
  listClients,
  parseListQuery,
  type ClientListQuery,
} from '../../../../../lib/clients';
import { formatDate, formatPhone } from '../../../../../lib/format';
import { STATUS_LABEL, STATUS_TONE } from './status';

type Params = Record<string, string | undefined>;

/** Screen specs 1: filters, sort and page live in the URL so links can be shared. */
function href(query: ClientListQuery, change: Partial<Record<string, string | number | undefined>>) {
  const next: Record<string, string | number | undefined> = {
    status: query.status,
    sort: query.sort,
    dir: query.dir,
    size: query.pageSize,
    page: query.page,
    ...change,
  };
  const search = new URLSearchParams();
  for (const [k, v] of Object.entries(next)) if (v !== undefined && v !== '') search.set(k, String(v));
  return `/clients?${search.toString()}`;
}

function SortHead({ query, column, children }: { query: ClientListQuery; column: ClientListQuery['sort']; children: string }) {
  const active = query.sort === column;
  const dir = active && query.dir === 'asc' ? 'desc' : 'asc';
  return (
    <th scope="col" aria-sort={active ? (query.dir === 'asc' ? 'ascending' : 'descending') : undefined} className="px-3 py-2 text-left font-medium">
      <Link href={href(query, { sort: column, dir, page: 1 })} className="underline-offset-2 hover:underline">
        {children}
        {active ? (query.dir === 'asc' ? ' ▲' : ' ▼') : ''}
      </Link>
    </th>
  );
}

export default async function ClientsPage(props: { searchParams: Promise<Params> }) {
  const { tenant } = await requirePermission('clients.view');
  const query = parseListQuery(await props.searchParams);
  const data = await listClients(tenant, query).catch(() => null);
  const pages = data ? Math.max(1, Math.ceil(data.total / query.pageSize)) : 1;

  return (
    <main className="space-y-4 p-4 md:p-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h1 className="text-xl font-semibold">Clients</h1>
        <Button asChild>
          <Link href="/clients/new">New client</Link>
        </Button>
      </div>

      <nav aria-label="Filter by status" className="flex flex-wrap gap-1">
        {[undefined, ...CLIENT_STATUSES].map((s) => (
          <Link
            key={s ?? 'all'}
            href={href(query, { status: s, page: 1 })}
            aria-current={query.status === s ? 'page' : undefined}
            className={cn(
              'motion flex min-h-11 items-center rounded-md px-3 text-sm md:min-h-9',
              query.status === s ? 'bg-muted font-medium' : 'text-muted-foreground hover:bg-muted',
            )}
          >
            {s ? STATUS_LABEL[s] : 'All'}
          </Link>
        ))}
      </nav>

      {!data ? (
        <p role="alert" className="text-sm text-destructive">
          The clients could not be loaded. Reload the page to try again.
        </p>
      ) : data.rows.length === 0 ? (
        <EmptyState message={query.status ? 'No clients with this status.' : 'No clients yet. Add your first client.'} />
      ) : (
        <>
          <div className="overflow-x-auto rounded-lg border border-border">
            <table className="w-full min-w-[56rem] text-sm">
              <thead className="bg-muted text-muted-foreground">
                <tr>
                  <SortHead query={query} column="brandName">Client</SortHead>
                  <SortHead query={query} column="status">Status</SortHead>
                  <th scope="col" className="px-3 py-2 text-left font-medium">Sites</th>
                  <th scope="col" className="px-3 py-2 text-left font-medium">Plan</th>
                  <th scope="col" className="px-3 py-2 text-left font-medium">MRR</th>
                  <th scope="col" className="px-3 py-2 text-left font-medium">Outstanding</th>
                  <th scope="col" className="px-3 py-2 text-left font-medium">Credits</th>
                  <th scope="col" className="px-3 py-2 text-left font-medium">Owner contact</th>
                  <SortHead query={query} column="createdAt">Created</SortHead>
                </tr>
              </thead>
              <tbody>
                {data.rows.map((c) => {
                  const owner = c.contacts[0];
                  return (
                    <tr key={c.id} className="border-t border-border hover:bg-muted/50">
                      <td className="px-3 py-2">
                        <Link href={`/clients/${c.id}`} className="font-medium underline-offset-2 hover:underline">
                          {c.brandName}
                        </Link>
                        <div className="text-xs text-muted-foreground">{c.legalName}</div>
                      </td>
                      <td className="px-3 py-2">
                        <StatusBadge tone={STATUS_TONE[c.status] ?? 'grey'}>{STATUS_LABEL[c.status] ?? c.status}</StatusBadge>
                      </td>
                      <td className="px-3 py-2">{c._count.sites}</td>
                      <td className="px-3 py-2">-</td>
                      <td className="px-3 py-2">-</td>
                      <td className="px-3 py-2">-</td>
                      <td className="px-3 py-2">-</td>
                      <td className="px-3 py-2">
                        {owner ? (
                          <>
                            <div>{owner.name}</div>
                            <div className="text-xs text-muted-foreground">{formatPhone(owner.phone)}</div>
                          </>
                        ) : (
                          '-'
                        )}
                      </td>
                      <td className="px-3 py-2">{formatDate(c.createdAt)}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
            <p>
              {data.total} {data.total === 1 ? 'client' : 'clients'}, page {Math.min(query.page, pages)} of {pages}
            </p>
            <div className="flex items-center gap-1">
              <span className="text-muted-foreground">Per page</span>
              {PAGE_SIZES.map((s) => (
                <Link
                  key={s}
                  href={href(query, { size: s, page: 1 })}
                  aria-current={s === query.pageSize ? 'true' : undefined}
                  className={cn('flex min-h-11 items-center rounded-md px-2 md:min-h-9', s === query.pageSize ? 'bg-muted font-medium' : 'hover:bg-muted')}
                >
                  {s}
                </Link>
              ))}
              {query.page > 1 ? (
                <Link className="flex min-h-11 items-center px-2 underline md:min-h-9" href={href(query, { page: query.page - 1 })}>Previous</Link>
              ) : null}
              {query.page < pages ? (
                <Link className="flex min-h-11 items-center px-2 underline md:min-h-9" href={href(query, { page: query.page + 1 })}>Next</Link>
              ) : null}
            </div>
          </div>
        </>
      )}
    </main>
  );
}
