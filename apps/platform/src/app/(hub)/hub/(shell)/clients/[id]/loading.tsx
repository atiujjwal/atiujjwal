import { Skeleton } from '@platform/ui-app';

export default function Loading() {
  return (
    <main className="space-y-4 p-4 md:p-6" aria-busy="true">
      <Skeleton className="h-8 w-56" />
      <Skeleton className="h-9 w-full" />
      <Skeleton className="h-48 w-full" />
    </main>
  );
}
