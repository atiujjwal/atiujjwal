import { requireSession } from '../../../lib/auth/request';

export default async function DashboardPage() {
  await requireSession();
  return (
    <main>
      <h1>Dashboard</h1>
    </main>
  );
}
