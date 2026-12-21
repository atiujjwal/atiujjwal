import { Skeleton } from '@platform/ui-app';

export default function Loading() {
  return (
    <main className="space-y-3 p-6" aria-busy="true">
      <Skeleton className="h-8 w-48" />
      <Skeleton className="h-11 w-full" />
      <Skeleton className="h-24 w-full" />
      <Skeleton className="h-24 w-full" />
    </main>
  );
}
