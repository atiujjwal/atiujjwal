'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { cn } from '@platform/ui-app';
import type { NavItem } from './nav';

export function isActive(pathname: string, href: string): boolean {
  return href === '/' ? pathname === '/' : pathname === href || pathname.startsWith(href + '/');
}

/** One sidebar list, used by the desktop sidebar and the mobile menu sheet. */
export function NavList({ items, onNavigate }: { items: NavItem[]; onNavigate?: () => void }) {
  const pathname = usePathname();
  return (
    <ul className="flex flex-col gap-0.5">
      {items.map(({ label, href, icon: Icon }) => {
        const active = isActive(pathname, href);
        return (
          <li key={href}>
            <Link
              href={href}
              onClick={onNavigate}
              aria-current={active ? 'page' : undefined}
              className={cn(
                'motion flex min-h-11 items-center gap-3 rounded-md px-3 text-sm md:min-h-9',
                active ? 'bg-muted font-medium text-foreground' : 'text-muted-foreground hover:bg-muted',
              )}
            >
              <Icon aria-hidden className="size-4 shrink-0" />
              {label}
            </Link>
          </li>
        );
      })}
    </ul>
  );
}
