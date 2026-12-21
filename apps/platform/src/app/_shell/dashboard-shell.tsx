'use client';
import { Menu } from 'lucide-react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useState, type ReactNode } from 'react';
import {
  Dialog,
  DialogContent,
  DialogTrigger,
  Select,
  ThemeToggle,
  cn,
} from '@platform/ui-app';
import { AccountMenu } from './account-menu';
import { DASHBOARD_NAV, DASHBOARD_TABS } from './nav';
import { NavList, isActive } from './use-nav';

export interface Brand {
  name: string;
  logoUrl?: string | null;
  /** Hex colour from the client's settings. */
  color?: string | null;
}

// UX-D06: the client's logo and colour in the header. UX-D01: 360 px first, bottom tab bar on phones,
// 44 px tap targets. Site switcher takes the sites the user may open (RBAC-002); the list is empty until
// the routing task supplies it (Q-056).
export function DashboardShell(props: {
  brand: Brand;
  sites: { slug: string; name: string }[];
  user: { name: string; email: string };
  signOut: () => Promise<void>;
  children: ReactNode;
}) {
  const pathname = usePathname();
  const [menuOpen, setMenuOpen] = useState(false);
  const { brand } = props;
  const tabs = DASHBOARD_NAV.filter((n) => (DASHBOARD_TABS as readonly string[]).includes(n.href));

  return (
    <div className="flex min-h-screen flex-col pb-16 md:pb-0">
      <header
        className="flex items-center gap-2 border-b-4 border-border bg-card px-3 py-2"
        style={brand.color ? { borderBottomColor: brand.color } : undefined}
      >
        <Dialog open={menuOpen} onOpenChange={setMenuOpen}>
          <DialogTrigger
            aria-label="Open menu"
            className="inline-flex size-11 shrink-0 items-center justify-center rounded-md hover:bg-muted md:hidden"
          >
            <Menu aria-hidden className="size-5" />
          </DialogTrigger>
          <DialogContent title="Menu" side="left">
            <nav aria-label="Menu">
              <NavList items={DASHBOARD_NAV} onNavigate={() => setMenuOpen(false)} />
            </nav>
          </DialogContent>
        </Dialog>

        {brand.logoUrl ? (
          <img src={brand.logoUrl} alt="" className="size-8 rounded-md object-contain" />
        ) : (
          <span
            aria-hidden
            className="inline-flex size-8 items-center justify-center rounded-md border border-border bg-muted text-sm font-semibold"
          >
            {brand.name.slice(0, 1).toUpperCase()}
          </span>
        )}
        <span className="min-w-0 truncate text-sm font-semibold">{brand.name}</span>

        {props.sites.length > 1 && (
          <div className="ml-2 hidden w-48 sm:block">
            <Select
              label="Switch site"
              options={props.sites.map((s) => ({ value: s.slug, label: s.name }))}
              placeholder="Switch site"
            />
          </div>
        )}

        <div className="ml-auto flex items-center">
          <Link
            href="/support"
            className="inline-flex min-h-11 items-center rounded-md px-3 text-sm hover:bg-muted md:min-h-9"
          >
            Help
          </Link>
          <ThemeToggle />
          <AccountMenu name={props.user.name} email={props.user.email} signOut={props.signOut} />
        </div>
      </header>

      <div className="flex min-w-0 flex-1">
        <aside className="hidden w-56 shrink-0 border-r border-border bg-card p-3 md:block">
          <nav aria-label="Dashboard">
            <NavList items={DASHBOARD_NAV} />
          </nav>
        </aside>
        <div className="min-w-0 flex-1">{props.children}</div>
      </div>

      <nav
        aria-label="Quick links"
        className="fixed inset-x-0 bottom-0 z-30 grid grid-cols-4 border-t border-border bg-card md:hidden"
      >
        {tabs.map(({ label, href, icon: Icon }) => {
          const active = isActive(pathname, href);
          return (
            <Link
              key={href}
              href={href}
              aria-current={active ? 'page' : undefined}
              className={cn(
                'flex min-h-14 flex-col items-center justify-center gap-0.5 text-xs',
                active ? 'font-medium text-foreground' : 'text-muted-foreground',
              )}
            >
              <Icon aria-hidden className="size-5" />
              {label}
            </Link>
          );
        })}
      </nav>
    </div>
  );
}
