'use client';
// Screen 3.4 Details: edit client fields and contacts. The schema is the one the action uses.
// GSTIN change warns that only future invoices use it (02 section 3.4).
import { useEffect, useState, useTransition } from 'react';
import { useForm, type Resolver } from 'react-hook-form';
import { Button, Input, toast } from '@platform/ui-app';
import { clientSchema, CONTACT_KINDS, type ClientInput } from '../../../../../../lib/schemas/client';
import { GST_STATES } from '../../../../../../lib/schemas/gst-states';
import { updateClientAction } from './actions';

type Kind = (typeof CONTACT_KINDS)[number];
const SLOT = { PRIMARY: 'primary', BILLING: 'billing', TECHNICAL: 'technical' } as const;
const SLOT_LABEL: Record<Kind, string> = {
  PRIMARY: 'Primary contact (owner)',
  BILLING: 'Billing contact',
  TECHNICAL: 'Technical contact',
};
const CLIENT_KEYS = [
  'legalName', 'brandName', 'gstin', 'addressLine1', 'addressLine2',
  'city', 'stateCode', 'pincode', 'notes',
] as const;

type Values = Record<string, string>;

const slotKey = (kind: Kind, field: 'Name' | 'Email' | 'Phone') => `${SLOT[kind]}${field}`;

/** The form is flat; this turns it into the shape the schema and the action use. */
function toInput(values: Values, ids: Partial<Record<Kind, string>>): { input: ClientInput; kinds: Kind[] } {
  const kinds = CONTACT_KINDS.filter((k) =>
    (['Name', 'Email', 'Phone'] as const).some((f) => (values[slotKey(k, f)] ?? '').trim() !== ''),
  );
  const input = {
    ...Object.fromEntries(CLIENT_KEYS.map((k) => [k, values[k] ?? ''])),
    contacts: kinds.map((kind) => ({
      id: ids[kind],
      kind,
      name: values[slotKey(kind, 'Name')] ?? '',
      email: values[slotKey(kind, 'Email')] ?? '',
      phone: values[slotKey(kind, 'Phone')] ?? '',
    })),
  } as ClientInput;
  return { input, kinds };
}

export function DetailsForm(props: {
  clientId: string;
  defaults: Values;
  contactIds: Partial<Record<Kind, string>>;
  canEdit: boolean;
}) {
  const [pending, start] = useTransition();
  const [formError, setFormError] = useState<string>();
  const resolver: Resolver<Values> = (values) => {
    const { input, kinds } = toInput(values, props.contactIds);
    const result = clientSchema.safeParse(input);
    if (result.success) return { values, errors: {} };
    const errors: Record<string, { type: string; message: string }> = {};
    for (const issue of result.error.issues) {
      const [head, index, field] = issue.path;
      let name = String(head);
      if (head === 'contacts') {
        const kind = typeof index === 'number' ? kinds[index] : undefined;
        name = slotKey(kind ?? 'PRIMARY', (field === 'email' ? 'Email' : field === 'phone' ? 'Phone' : 'Name'));
      }
      errors[name] ??= { type: 'zod', message: issue.message };
    }
    return { values: {}, errors };
  };
  const form = useForm<Values>({ resolver, defaultValues: props.defaults });
  const { errors, isDirty } = form.formState;
  const gstin = form.watch('gstin') ?? '';
  const gstinChanged = gstin.trim().toUpperCase() !== (props.defaults.gstin ?? '');

  // Screen specs 1: unsaved-change warning on leave.
  useEffect(() => {
    if (!isDirty) return;
    const warn = (event: BeforeUnloadEvent) => event.preventDefault();
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [isDirty]);

  const save = form.handleSubmit((values) =>
    start(async () => {
      setFormError(undefined);
      const result = await updateClientAction(props.clientId, toInput(values, props.contactIds).input);
      if (result.error) setFormError(result.error);
      else {
        toast.success(result.message ?? 'Saved');
        form.reset(values);
      }
    }),
  );

  const field = (name: string, label: string, opts: { type?: string; hint?: string } = {}) => {
    const error = errors[name]?.message;
    const id = `client-${name}`;
    return (
      <div className="space-y-1">
        <label htmlFor={id} className="text-sm font-medium">
          {label}
        </label>
        <Input
          id={id}
          type={opts.type ?? 'text'}
          disabled={!props.canEdit}
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? `${id}-error` : undefined}
          {...form.register(name)}
        />
        {opts.hint && !error ? <p className="text-xs text-muted-foreground">{opts.hint}</p> : null}
        {error ? (
          <p id={`${id}-error`} className="text-sm text-destructive">
            {error}
          </p>
        ) : null}
      </div>
    );
  };

  const stateError = errors.stateCode?.message;
  return (
    <form onSubmit={(e) => void save(e)} noValidate className="max-w-3xl space-y-6">
      {formError ? (
        <p role="alert" className="rounded-md border border-destructive p-3 text-sm text-destructive">
          {formError}
        </p>
      ) : null}
      <fieldset className="grid gap-4 md:grid-cols-2" disabled={!props.canEdit}>
        <legend className="mb-2 text-base font-semibold">Client</legend>
        {field('legalName', 'Legal name')}
        {field('brandName', 'Brand name')}
        <div className="md:col-span-2">{field('gstin', 'GSTIN (optional)')}</div>
        {gstinChanged ? (
          <p role="status" className="text-sm text-status-amber md:col-span-2">
            Only invoices raised from now on use the new GSTIN. Existing invoices keep the old one.
          </p>
        ) : null}
        {field('addressLine1', 'Address line 1')}
        {field('addressLine2', 'Address line 2')}
        {field('city', 'City')}
        <div className="space-y-1">
          <label htmlFor="client-stateCode" className="text-sm font-medium">
            State
          </label>
          <select
            id="client-stateCode"
            aria-invalid={stateError ? true : undefined}
            aria-describedby={stateError ? 'client-stateCode-error' : undefined}
            className="motion min-h-11 w-full rounded-md border border-border bg-card px-3 text-sm md:min-h-9"
            {...form.register('stateCode')}
          >
            <option value="">Choose a state</option>
            {GST_STATES.map((s) => (
              <option key={s.code} value={s.code}>
                {s.code} {s.name}
              </option>
            ))}
          </select>
          {stateError ? (
            <p id="client-stateCode-error" className="text-sm text-destructive">
              {stateError}
            </p>
          ) : null}
        </div>
        {field('pincode', 'PIN code')}
        <div className="space-y-1 md:col-span-2">
          <label htmlFor="client-notes" className="text-sm font-medium">
            Notes
          </label>
          <textarea
            id="client-notes"
            rows={3}
            className="w-full rounded-md border border-border bg-card p-3 text-sm"
            {...form.register('notes')}
          />
        </div>
      </fieldset>

      <fieldset className="space-y-4" disabled={!props.canEdit}>
        <legend className="mb-2 text-base font-semibold">Contacts</legend>
        {CONTACT_KINDS.map((kind) => (
          <div key={kind} className="grid gap-4 rounded-lg border border-border p-3 md:grid-cols-3">
            <p className="text-sm font-medium md:col-span-3">{SLOT_LABEL[kind]}</p>
            {field(slotKey(kind, 'Name'), 'Name')}
            {field(slotKey(kind, 'Email'), 'Email', { type: 'email' })}
            {field(slotKey(kind, 'Phone'), 'Mobile', { type: 'tel', hint: '10 digits, +91 is added' })}
          </div>
        ))}
        <p className="text-xs text-muted-foreground">
          Leave a billing or technical contact empty to remove it.
        </p>
      </fieldset>

      {props.canEdit ? (
        <Button type="submit" disabled={pending}>
          {pending ? 'Saving' : 'Save changes'}
        </Button>
      ) : (
        <p className="text-sm text-muted-foreground">You can view these details but not change them.</p>
      )}
    </form>
  );
}
