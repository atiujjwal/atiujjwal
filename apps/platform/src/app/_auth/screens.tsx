// The auth screens of 02 section 2, the same for the Hub and the Dashboard. Unstyled until P0-10.
import Link from 'next/link';
import { redirect } from 'next/navigation';
import { findInvite, resetIsValid } from '../../lib/auth/links';
import { audience, currentSession, requireSession } from '../../lib/auth/request';
import { listSessions } from '../../lib/auth/sessions';
import { MESSAGES } from '../../lib/schemas/auth';
import {
  emailAction,
  passwordAction,
  profileAction,
  signOutAction,
  signOutEverywhereAction,
} from './account-actions';
import { forgotAction, inviteAction, loginAction, otpAction, resetAction } from './actions';
import { ConfirmEmail } from './confirm-email';
import { AuthForm, type Field } from './form';

export interface TokenProps {
  params: Promise<{ token: string }>;
}

const email: Field = { name: 'email', label: 'Email', type: 'email', autoComplete: 'username' };
const password = (name: string, label: string, meter = false): Field => ({
  name,
  label,
  type: 'password',
  autoComplete: name === 'current' ? 'current-password' : 'new-password',
  meter,
});
const newPassword = [
  password('password', 'New password', true),
  password('confirm', 'New password again'),
];

export function LoginScreen() {
  return (
    <main>
      <h1>Sign in</h1>
      <AuthForm
        schema="login"
        action={loginAction}
        submit="Sign in"
        fields={[email, { ...password('password', 'Password'), autoComplete: 'current-password' }]}
      />
      <p>
        <Link href="/forgot">Forgot password</Link>
      </p>
    </main>
  );
}

export async function CodeScreen() {
  const session = await currentSession();
  if (session?.verified) redirect('/');
  return (
    <main>
      <h1>Enter your code</h1>
      <AuthForm
        schema="otp"
        action={otpAction}
        submit="Continue"
        autoSubmitAt={6}
        fields={[
          { name: 'code', label: '6-digit code', type: 'text', autoComplete: 'one-time-code' },
        ]}
      />
      <p>
        <Link href="/login">Back to sign in</Link>
      </p>
    </main>
  );
}

export function ForgotScreen() {
  return (
    <main>
      <h1>Forgot password</h1>
      <AuthForm schema="forgot" action={forgotAction} submit="Send link" fields={[email]} />
      <p>
        <Link href="/login">Back to sign in</Link>
      </p>
    </main>
  );
}

export async function ResetScreen({ params }: TokenProps) {
  const { token } = await params;
  const valid = await resetIsValid(await audience(), token);
  return (
    <main>
      <h1>Reset your password</h1>
      {valid ? (
        <AuthForm
          schema="reset"
          action={resetAction.bind(null, token)}
          submit="Save password"
          fields={newPassword}
        />
      ) : (
        <p>
          {MESSAGES.badReset}. <Link href="/forgot">Forgot password</Link>
        </p>
      )}
    </main>
  );
}

export async function InviteScreen({ params }: TokenProps) {
  const { token } = await params;
  const invite = await findInvite(await audience(), token);
  return (
    <main>
      <h1>Accept your invitation</h1>
      {invite ? (
        <>
          <p>
            {invite.invitedByName} invited you as {invite.role}
            {invite.siteNames.length > 0 && ` for ${invite.siteNames.join(', ')}`}.
          </p>
          <AuthForm
            schema="invite"
            action={inviteAction.bind(null, token)}
            submit="Accept invitation"
            defaults={{ name: invite.name }}
            fields={[
              { name: 'name', label: 'Name', type: 'text', autoComplete: 'name' },
              ...newPassword,
            ]}
          />
        </>
      ) : (
        <p>{MESSAGES.badInvite}</p>
      )}
    </main>
  );
}

export async function EmailConfirmScreen({ params }: TokenProps) {
  const { token } = await params;
  return (
    <main>
      <h1>Confirm your new email address</h1>
      <ConfirmEmail token={token} />
      <p>
        <Link href="/account">Account</Link>
      </p>
    </main>
  );
}

const time = new Intl.DateTimeFormat('en-IN', {
  timeZone: 'Asia/Kolkata',
  dateStyle: 'medium',
  timeStyle: 'short',
});

export async function AccountScreen() {
  const { id, account } = await requireSession();
  const sessions = await listSessions(account);
  const client = account.kind === 'client';
  return (
    <main style={{ overflowWrap: 'anywhere' }}>
      <h1>Account</h1>
      <h2>Profile</h2>
      <AuthForm
        schema="profile"
        action={profileAction}
        submit="Save profile"
        warnUnsaved
        defaults={{ name: account.name, phone: account.phone ?? (client ? '+91' : '') }}
        fields={[
          { name: 'name', label: 'Name', type: 'text', autoComplete: 'name' },
          ...(client
            ? [{ name: 'phone', label: 'Phone', type: 'tel', autoComplete: 'tel' } as const]
            : []),
        ]}
      />
      <h2>Email</h2>
      <p>{account.email}</p>
      <AuthForm
        schema="email"
        action={emailAction}
        submit="Change email"
        fields={[{ ...email, label: 'New email', autoComplete: 'email' }]}
      />
      <h2>Password</h2>
      <AuthForm
        schema="password"
        action={passwordAction}
        submit="Change password"
        fields={[password('current', 'Current password'), ...newPassword]}
      />
      <h2>Active sessions</h2>
      <ul>
        {sessions.map((session) => (
          <li key={session.id}>
            {session.userAgent}
            <br />
            {session.ip}, last active {time.format(session.lastSeenAt)}
            {session.id === id && ' (this device)'}
            <form action={signOutAction.bind(null, session.id)}>
              <button type="submit">Sign out</button>
            </form>
          </li>
        ))}
      </ul>
      <form action={signOutEverywhereAction}>
        <button type="submit">Sign out everywhere</button>
      </form>
    </main>
  );
}
