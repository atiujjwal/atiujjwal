import { requireSession } from '../../../../lib/auth/request';

export default async function HubPage() {
  await requireSession();
  return (
    <main className="p-6">
      <h1 className="text-xl font-semibold">Hub</h1>
    </main>
  );
}
