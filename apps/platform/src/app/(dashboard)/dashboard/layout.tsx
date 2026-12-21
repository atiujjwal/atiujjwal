import type { ReactNode } from 'react';
import { loadAccess } from '../../../lib/auth/access';
import { currentSession } from '../../../lib/auth/request';
import { ViewAsBanner } from '../../_auth/view-as-banner';

export default async function DashboardLayout({ children }: { children: ReactNode }) {
  const session = await currentSession();
  const access = session?.verified ? await loadAccess(session) : null;
  return (
    <>
      {/* RBAC-004. No session reaches this until the P1 start flow (D-064). */}
      {access?.kind === 'viewing' && (
        <ViewAsBanner clientName={access.clientName} staffName={access.staffName} />
      )}
      {children}
    </>
  );
}
