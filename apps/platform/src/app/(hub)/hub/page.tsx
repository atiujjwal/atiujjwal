import { requireSession } from '../../../lib/auth/request';

export default async function HubPage() {
  await requireSession();
  return (
    <main>
      <h1>Hub</h1>
    </main>
  );
}
