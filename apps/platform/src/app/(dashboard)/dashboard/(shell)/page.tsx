import { requireSession } from '../../../../lib/auth/request';

export default async function DashboardPage() {
  await requireSession();
  return (
    <main className="p-6">
      <h1 className="text-xl font-semibold">Dashboard</h1>
    </main>
  );
}
