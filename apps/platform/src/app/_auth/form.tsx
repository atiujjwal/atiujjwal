'use client';
// One form for every auth screen: React Hook Form with the schema the action also uses (02 section 1).
import { useEffect, useState, useTransition } from 'react';
import { useForm, useWatch, type Resolver } from 'react-hook-form';
import type { z } from 'zod';
import * as auth from '../../lib/schemas/auth';

export type FormState = { error?: string; message?: string } | undefined;
type Values = Record<string, string>;

export interface Field {
  name: string;
  label: string;
  type: 'text' | 'email' | 'password' | 'tel';
  autoComplete?: string;
  meter?: boolean;
}

// Named, because a schema cannot be passed from a server page to the browser.
const schemas = {
  login: auth.loginSchema,
  otp: auth.otpSchema,
  forgot: auth.forgotSchema,
  reset: auth.resetSchema,
  invite: auth.inviteSchema,
  profile: auth.profileSchema,
  password: auth.passwordChangeSchema,
  email: auth.emailChangeSchema,
};

const resolverFor =
  (schema: z.ZodType): Resolver<Values> =>
  (input) => {
    const result = schema.safeParse(input);
    if (result.success) return { values: result.data as Values, errors: {} };
    const errors: Record<string, { type: string; message: string }> = {};
    for (const issue of result.error.issues)
      errors[String(issue.path[0])] ??= { type: 'zod', message: issue.message };
    return { values: {}, errors };
  };

const strengthLabels = ['Too short', 'Weak', 'Fair', 'Good', 'Strong'];

export function AuthForm({
  schema,
  action,
  fields,
  submit,
  defaults,
  autoSubmitAt,
  warnUnsaved,
}: {
  schema: keyof typeof schemas;
  action: (values: Values) => Promise<FormState>;
  fields: Field[];
  submit: string;
  defaults?: Values;
  autoSubmitAt?: number;
  warnUnsaved?: boolean;
}) {
  const [state, setState] = useState<FormState>();
  const [pending, startTransition] = useTransition();
  const form = useForm<Values>({
    resolver: resolverFor(schemas[schema]),
    defaultValues: Object.fromEntries(fields.map((f) => [f.name, defaults?.[f.name] ?? ''])),
  });
  const { errors, isDirty } = form.formState;
  const values = useWatch({ control: form.control });
  const send = form.handleSubmit((input) =>
    startTransition(async () => setState(await action(input))),
  );

  const typed = fields[0] ? (values[fields[0].name]?.length ?? 0) : 0;
  useEffect(() => {
    if (autoSubmitAt && typed === autoSubmitAt) void send();
    // send is new on every render; only the length matters here.
  }, [typed, autoSubmitAt]);

  useEffect(() => {
    if (!warnUnsaved || !isDirty) return;
    const warn = (event: BeforeUnloadEvent) => event.preventDefault();
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [warnUnsaved, isDirty]);

  return (
    // method="post": a submit before the page is ready must not put a password in the address.
    <form method="post" onSubmit={(event) => void send(event)} noValidate>
      {state?.error && <p role="alert">{state.error}</p>}
      {state?.message && <p role="status">{state.message}</p>}
      {fields.map((field) => {
        const error = errors[field.name]?.message;
        const id = `${schema}-${field.name}`;
        const score = auth.strength(values[field.name] ?? '');
        return (
          <p key={field.name}>
            <label htmlFor={id}>{field.label}</label>
            <br />
            <input
              id={id}
              type={field.type}
              autoComplete={field.autoComplete}
              aria-invalid={error ? true : undefined}
              aria-describedby={error ? `${id}-error` : undefined}
              defaultValue={defaults?.[field.name]}
              {...form.register(field.name)}
            />
            {field.meter && values[field.name] && (
              <span>
                <br />
                <meter min={0} max={4} value={score} aria-label="Password strength" />{' '}
                {strengthLabels[score]}
              </span>
            )}
            {error && (
              <span id={`${id}-error`}>
                <br />
                {error}
              </span>
            )}
          </p>
        );
      })}
      <button type="submit" disabled={pending}>
        {pending ? 'Please wait' : submit}
      </button>
    </form>
  );
}
