import { notFound } from 'next/navigation';
import { EmptyState } from '@platform/ui-app';
import { navLabel, type NavItem } from './nav';

// Items in the sidebar whose screens come in later tasks; anything else is a real 404.
export async function ComingSoon(props: { slug: Promise<string[]>; items: NavItem[] }) {
  const path = '/' + (await props.slug).join('/');
  const label = navLabel(props.items, path);
  if (!label) notFound();
  return (
    <main className="p-6">
      <h1 className="mb-4 text-xl font-semibold">{label}</h1>
      <EmptyState message={`${label} is coming in a later phase.`} />
    </main>
  );
}
