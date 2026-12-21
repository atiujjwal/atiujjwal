// Screen 3.3 is the P1-08 wizard. Until then the "New client" button lands here (Q-059 b).
import { EmptyState } from '@platform/ui-app';
import { requirePermission } from '../../../../../../lib/auth/permissions';

export default async function NewClientPage() {
  await requirePermission('clients.manage');
  return (
    <main className="space-y-4 p-4 md:p-6">
      <h1 className="text-xl font-semibold">New client</h1>
      <EmptyState message="The new client wizard is coming in a later task." />
    </main>
  );
}
