import { Skeleton } from '@platform/ui-app';

// Screen specs 1: data tables show 8 skeleton rows.
export default function Loading() {
  return (
    <main className="space-y-4 p-4 md:p-6" aria-busy="true">
      <Skeleton className="h-8 w-40" />
      <div className="space-y-2">
        {Array.from({ length: 8 }, (_, i) => (
          <Skeleton key={i} className="h-12 w-full" />
        ))}
      </div>
    </main>
  );
}
