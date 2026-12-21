import type { ReactNode } from 'react';
import { ThemeProvider, Toaster } from '@platform/ui-app';
import { loadAccess } from '../../../lib/auth/access';
import { currentSession } from '../../../lib/auth/request';
import { ViewAsBanner } from '../../_auth/view-as-banner';

// DS-001: the Dashboard defaults to light.
export default async function DashboardLayout({ children }: { children: ReactNode }) {
  const session = await currentSession();
  const access = session?.verified ? await loadAccess(session) : null;
  return (
    <ThemeProvider defaultTheme="light">
      {/* RBAC-004. No session reaches this until the P1 start flow (D-064). */}
      {access?.kind === 'viewing' && (
        <ViewAsBanner clientName={access.clientName} staffName={access.staffName} />
      )}
      {children}
      <Toaster />
    </ThemeProvider>
  );
}
