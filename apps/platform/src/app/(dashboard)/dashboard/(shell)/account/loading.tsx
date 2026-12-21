import { Skeleton } from '@platform/ui-app';

export default function Loading() {
  return (
    <main aria-busy="true" className="flex flex-col gap-3 p-6">
      <h1 className="sr-only">Account</h1>
      <Skeleton className="h-8 w-48" />
      <Skeleton className="h-32 w-full max-w-xl" />
    </main>
  );
}
