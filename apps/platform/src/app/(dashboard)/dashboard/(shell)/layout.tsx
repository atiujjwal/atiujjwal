import type { ReactNode } from 'react';
import { signOutAction } from '../../../_auth/account-actions';
import { requireSession } from '../../../../lib/auth/request';
import { DashboardShell } from '../../../_shell/dashboard-shell';

// UX-D06: no logo or brand colour is stored yet (they come with site settings), so the header shows the
// product name until then (Q-056).
export default async function DashboardShellLayout({ children }: { children: ReactNode }) {
  const session = await requireSession();
  const { name, email } = session.account;
  return (
    <DashboardShell
      brand={{ name: 'atiujjwal' }}
      sites={[]}
      user={{ name, email }}
      signOut={signOutAction.bind(null, session.id)}
    >
      {children}
    </DashboardShell>
  );
}
