import type { ReactNode } from 'react';
import { signOutAction } from '../../../_auth/account-actions';
import { requireSession } from '../../../../lib/auth/request';
import { outboxVisible } from '../../../../lib/outbox';
import { HubShell } from '../../../_shell/hub-shell';

// UX-H01: the signed-in Hub pages sit in the shell; sign-in pages do not.
export default async function HubShellLayout({ children }: { children: ReactNode }) {
  const session = await requireSession();
  const { name, email } = session.account;
  return (
    <HubShell user={{ name, email }} signOut={signOutAction.bind(null, session.id)}
      showOutbox={outboxVisible()}
    >
      {children}
    </HubShell>
  );
}
