'use client';
// A button, so that opening the link alone changes nothing.
import { useState, useTransition } from 'react';
import { confirmEmailAction } from './actions';
import type { FormState } from './form';

export function ConfirmEmail({ token }: { token: string }) {
  const [state, setState] = useState<FormState>();
  const [pending, startTransition] = useTransition();
  if (state?.message) return <p role="status">{state.message}</p>;
  return (
    <>
      {state?.error && <p role="alert">{state.error}</p>}
      <button
        type="button"
        disabled={pending}
        onClick={() => startTransition(async () => setState(await confirmEmailAction(token)))}
      >
        Confirm my new email address
      </button>
    </>
  );
}
