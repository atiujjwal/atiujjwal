'use client';
import { Menu, Search } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useMemo, useState, type ReactNode } from 'react';
import {
  CommandPalette,
  Dialog,
  DialogContent,
  DialogTrigger,
  ThemeToggle,
  type PaletteItem,
} from '@platform/ui-app';
import { AccountMenu } from './account-menu';
import { HUB_NAV, OUTBOX_NAV } from './nav';
import { NavList } from './use-nav';

// UX-H01: left sidebar, global search (placeholder, Q-056), command palette. UX-D01 does not apply:
// the Hub is usable from 768 px up, and below that the sidebar is a menu sheet so nothing overflows.
export function HubShell(props: {
  user: { name: string; email: string };
  signOut: () => Promise<void>;
  /** MOCK-002: false in production, where the outbox page does not exist. */
  showOutbox: boolean;
  children: ReactNode;
}) {
  const router = useRouter();
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const nav = useMemo(
    () => (props.showOutbox ? [...HUB_NAV, OUTBOX_NAV] : HUB_NAV),
    [props.showOutbox],
  );

  const items = useMemo<PaletteItem[]>(
    () => [
      {
        id: 'search',
        group: 'Search',
        label: 'Search clients, sites, invoices and domains (arrives in a later phase)',
      },
      { id: 'a-pay', group: 'Actions', label: 'Record payment (not built yet)' },
      { id: 'a-deploy', group: 'Actions', label: 'Redeploy site (not built yet)' },
      ...nav.map((n) => ({
        id: `go-${n.href}`,
        group: 'Go to',
        label: n.label,
        onSelect: () => router.push(n.href),
      })),
    ],
    [router, nav],
  );

  return (
    <div className="flex min-h-screen">
      <aside className="hidden w-60 shrink-0 border-r border-border bg-card p-3 md:block">
        <p className="px-3 py-2 text-sm font-semibold">atiujjwal Hub</p>
        <nav aria-label="Hub">
          <NavList items={nav} />
        </nav>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="flex items-center gap-2 border-b border-border bg-card px-3 py-2">
          <Dialog open={menuOpen} onOpenChange={setMenuOpen}>
            <DialogTrigger
              aria-label="Open menu"
              className="inline-flex size-11 shrink-0 items-center justify-center rounded-md hover:bg-muted md:hidden"
            >
              <Menu aria-hidden className="size-5" />
            </DialogTrigger>
            <DialogContent title="Menu" side="left">
              <nav aria-label="Hub menu">
                <NavList items={nav} onNavigate={() => setMenuOpen(false)} />
              </nav>
            </DialogContent>
          </Dialog>

          <button
            type="button"
            onClick={() => setPaletteOpen(true)}
            className="motion flex min-h-11 min-w-0 flex-1 items-center gap-2 rounded-md border border-border bg-background px-3 text-sm text-muted-foreground hover:bg-muted md:min-h-9 md:max-w-md"
          >
            <Search aria-hidden className="size-4 shrink-0" />
            <span className="truncate">Search or run a command</span>
            <kbd className="ml-auto hidden rounded border border-border px-1.5 font-mono text-xs sm:inline">
              Ctrl K
            </kbd>
          </button>

          <div className="ml-auto flex items-center">
            <ThemeToggle />
            <AccountMenu name={props.user.name} email={props.user.email} signOut={props.signOut} />
          </div>
        </header>

        <div className="min-w-0 flex-1">{props.children}</div>
      </div>

      <CommandPalette
        items={items}
        open={paletteOpen}
        onOpenChange={setPaletteOpen}
        placeholder="Search or type a command"
      />
    </div>
  );
}
