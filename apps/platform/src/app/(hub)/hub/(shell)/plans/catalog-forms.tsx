'use client';
// Screen 3.7: the four edit forms, each in a dialog. The schemas are the ones the server actions use.
// RBAC-001: the page only renders these for staff who may change the catalogue; the actions check again.
import { Fragment, useState, useTransition, type ReactNode } from 'react';
import { useForm, type Resolver } from 'react-hook-form';
import type { ZodType } from 'zod';
import { Button, Dialog, DialogContent, DialogTrigger, Input, toast } from '@platform/ui-app';
import {
  CREDIT_FEATURES,
  CREDIT_FEATURE_LABEL,
  FEATURE_KEYS,
  FEATURE_LABEL,
  LIMIT_KEYS,
  LIMIT_LABEL,
  PLAN_STATUSES,
  SUPPORT_LEVELS,
  addOnSchema,
  creditPackSchema,
  creditWeightSchema,
  planSchema,
} from '../../../../../lib/schemas/catalog';
import {
  saveAddOnAction,
  saveCreditPackAction,
  saveCreditWeightAction,
  savePlanAction,
  type CatalogFormState,
} from './actions';

type Values = Record<string, string | boolean>;
const STATUS_TEXT = { ACTIVE: 'Active', HIDDEN: 'Hidden', RETIRED: 'Retired' } as const;
const SUPPORT_TEXT = { BASIC: 'Basic', GROWTH: 'Growth', PRO: 'Pro' } as const;

/** The flat form values become the nested shape the schema reads. */
const nested = (v: Values) => ({
  ...v,
  features: Object.fromEntries(FEATURE_KEYS.map((k) => [k, v[`feature_${k}`] === true])),
  limits: Object.fromEntries(LIMIT_KEYS.map((k) => [k, String(v[`limit_${k}`] ?? '')])),
});

/** Maps schema issues back onto flat field names so each message shows under its own field. */
function flatName(path: PropertyKey[]): string {
  const [head, key] = path;
  if (head === 'features' && typeof key === 'string') return `feature_${key}`;
  if (head === 'limits' && typeof key === 'string') return `limit_${key}`;
  return String(head);
}

function resolverFor(schema: ZodType): Resolver<Values> {
  return (values) => {
    const result = schema.safeParse(nested(values));
    if (result.success) return { values, errors: {} };
    const errors: Record<string, { type: string; message: string }> = {};
    for (const issue of result.error.issues) errors[flatName(issue.path)] ??= { type: 'zod', message: issue.message };
    return { values: {}, errors };
  };
}

interface Helpers {
  field: (name: string, label: string, opts?: { numeric?: boolean; hint?: string; disabled?: boolean }) => ReactNode;
  check: (name: string, label: string) => ReactNode;
  select: (name: string, label: string, options: { value: string; label: string }[]) => ReactNode;
}

function CatalogDialog(props: {
  title: string;
  trigger: ReactNode;
  defaults: Values;
  schema: ZodType;
  submit: (values: unknown) => Promise<CatalogFormState>;
  children: (h: Helpers) => ReactNode;
}) {
  const [open, setOpen] = useState(false);
  const [pending, start] = useTransition();
  const [formError, setFormError] = useState<string>();
  const form = useForm<Values>({ resolver: resolverFor(props.schema), defaultValues: props.defaults });
  const { errors } = form.formState;

  const save = form.handleSubmit((values) =>
    start(async () => {
      setFormError(undefined);
      const result = await props.submit(nested(values));
      if (result.error) return setFormError(result.error);
      toast.success(result.message ?? 'Saved');
      setOpen(false);
    }),
  );

  const field: Helpers['field'] = (name, label, opts = {}) => {
    const error = errors[name]?.message;
    const id = `${props.title.replace(/\W+/g, '-')}-${name}`;
    return (
      <div className="space-y-1">
        <label htmlFor={id} className="text-sm font-medium">
          {label}
        </label>
        <Input
          id={id}
          inputMode={opts.numeric ? 'decimal' : undefined}
          disabled={opts.disabled}
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? `${id}-error` : opts.hint ? `${id}-hint` : undefined}
          {...form.register(name)}
        />
        {opts.hint && !error ? (
          <p id={`${id}-hint`} className="text-xs text-muted-foreground">
            {opts.hint}
          </p>
        ) : null}
        {error ? (
          <p id={`${id}-error`} className="text-sm text-destructive">
            {error}
          </p>
        ) : null}
      </div>
    );
  };

  const check: Helpers['check'] = (name, label) => (
    <label className="flex min-h-11 items-center gap-2 text-sm md:min-h-9">
      <input type="checkbox" className="size-4" {...form.register(name)} />
      {label}
    </label>
  );

  const select: Helpers['select'] = (name, label, options) => (
    <div className="space-y-1">
      <label htmlFor={`${props.title}-${name}`} className="text-sm font-medium">
        {label}
      </label>
      <select
        id={`${props.title}-${name}`}
        className="motion min-h-11 w-full rounded-md border border-border bg-card px-3 text-sm md:min-h-9"
        {...form.register(name)}
      >
        {options.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </select>
    </div>
  );

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        setOpen(next);
        if (next) {
          form.reset(props.defaults);
          setFormError(undefined);
        }
      }}
    >
      <DialogTrigger asChild>{props.trigger}</DialogTrigger>
      <DialogContent title={props.title} side="right">
        <form onSubmit={(e) => void save(e)} noValidate className="space-y-4">
          {formError ? (
            <p role="alert" className="rounded-md border border-destructive p-3 text-sm text-destructive">
              {formError}
            </p>
          ) : null}
          {props.children({ field, check, select })}
          <Button type="submit" disabled={pending}>
            {pending ? 'Saving' : 'Save'}
          </Button>
        </form>
      </DialogContent>
    </Dialog>
  );
}


/** PLN-001, PLN-002: the same feature and limit inputs for plans and add-ons. */
function FeatureLimitFields({ h }: { h: Helpers }) {
  return (
    <>
      <fieldset className="space-y-1">
        <legend className="text-sm font-medium">Features</legend>
        {FEATURE_KEYS.map((k) => (
          <Fragment key={k}>{h.check(`feature_${k}`, FEATURE_LABEL[k])}</Fragment>
        ))}
      </fieldset>
      <fieldset className="grid grid-cols-2 gap-3">
        <legend className="mb-1 text-sm font-medium">Limits (empty = not set)</legend>
        {LIMIT_KEYS.map((k) => (
          <Fragment key={k}>{h.field(`limit_${k}`, LIMIT_LABEL[k], { numeric: true })}</Fragment>
        ))}
      </fieldset>
    </>
  );
}

const flags = (stored: unknown) => {
  const f = (stored ?? {}) as Record<string, boolean>;
  return Object.fromEntries(FEATURE_KEYS.map((k) => [`feature_${k}`, f[k] === true]));
};
const limitValues = (stored: unknown) => {
  const l = (stored ?? {}) as Record<string, number>;
  return Object.fromEntries(LIMIT_KEYS.map((k) => [`limit_${k}`, l[k] === undefined ? '' : String(l[k])]));
};

export interface PlanDefaults {
  name: string;
  status: string;
  monthly: string;
  yearly: string;
  setupFee: string;
  features: unknown;
  limits: unknown;
  includedCredits: number;
  creditRollover: boolean;
  purchasedCreditsExpireDays: number | null;
  supportLevel: string;
  graceDays: number;
}

export function EditPlan(props: { planId: string; plan: PlanDefaults; version: number }) {
  const p = props.plan;
  return (
    <CatalogDialog
      title={`Edit ${p.name}`}
      trigger={<Button variant="secondary">Edit (new version)</Button>}
      schema={planSchema}
      submit={(values) => savePlanAction(props.planId, values)}
      defaults={{
        name: p.name,
        status: p.status,
        monthly: p.monthly,
        yearly: p.yearly,
        setupFee: p.setupFee,
        includedCredits: String(p.includedCredits),
        creditRollover: p.creditRollover,
        purchasedCreditsExpireDays: p.purchasedCreditsExpireDays === null ? '' : String(p.purchasedCreditsExpireDays),
        supportLevel: p.supportLevel,
        graceDays: String(p.graceDays),
        ...flags(p.features),
        ...limitValues(p.limits),
      }}
    >
      {(h) => (
        <>
          <p className="text-sm text-muted-foreground">
            Saving price, feature or limit changes writes version {props.version + 1}. Subscribers keep their
            version until they are moved.
          </p>
          {h.field('name', 'Name')}
          {h.select('status', 'Status', PLAN_STATUSES.map((v) => ({ value: v, label: STATUS_TEXT[v] })))}
          <div className="grid grid-cols-2 gap-3">
            {h.field('monthly', 'Price per month (₹)', { numeric: true })}
            {h.field('yearly', 'Price per year (₹)', { numeric: true })}
            {h.field('setupFee', 'Setup fee (₹)', { numeric: true })}
            {h.field('includedCredits', 'Included credits a month', { numeric: true })}
          </div>
          {h.check('creditRollover', 'Unused included credits roll over')}
          {h.field('purchasedCreditsExpireDays', 'Purchased credits expire after (days)', {
            numeric: true,
            hint: 'Empty = never expire',
          })}
          {h.select('supportLevel', 'Support level', SUPPORT_LEVELS.map((v) => ({ value: v, label: SUPPORT_TEXT[v] })))}
          {h.field('graceDays', 'Grace days before suspension', { numeric: true })}
          <FeatureLimitFields h={h} />
        </>
      )}
    </CatalogDialog>
  );
}

export interface AddOnDefaults {
  key: string;
  name: string;
  monthly: string;
  yearly: string;
  features: unknown;
  limits: unknown;
  isActive: boolean;
}

/** addOn null = create. */
export function EditAddOn(props: { id: string | null; addOn: AddOnDefaults | null }) {
  const a = props.addOn;
  return (
    <CatalogDialog
      title={a ? `Edit ${a.name}` : 'New add-on'}
      trigger={<Button variant={a ? 'secondary' : 'primary'}>{a ? 'Edit' : 'New add-on'}</Button>}
      schema={addOnSchema}
      submit={(values) => saveAddOnAction(props.id, values)}
      defaults={{
        key: a?.key ?? '',
        name: a?.name ?? '',
        monthly: a?.monthly ?? '',
        yearly: a?.yearly ?? '',
        isActive: a?.isActive ?? true,
        ...flags(a?.features),
        ...limitValues(a?.limits),
      }}
    >
      {(h) => (
        <>
          {h.field('key', 'Key', { disabled: a !== null, hint: a ? 'The key cannot change' : 'Lowercase, like extra-site' })}
          {h.field('name', 'Name')}
          <div className="grid grid-cols-2 gap-3">
            {h.field('monthly', 'Price per month (₹)', { numeric: true })}
            {h.field('yearly', 'Price per year (₹)', { numeric: true })}
          </div>
          {h.check('isActive', 'Active (can be added to subscriptions)')}
          <FeatureLimitFields h={h} />
        </>
      )}
    </CatalogDialog>
  );
}

export function EditCreditPack(props: {
  id: string | null;
  pack: { credits: number; price: string; isActive: boolean } | null;
}) {
  const k = props.pack;
  return (
    <CatalogDialog
      title={k ? `Edit ${k.credits.toLocaleString('en-IN')} credit pack` : 'New credit pack'}
      trigger={<Button variant={k ? 'secondary' : 'primary'}>{k ? 'Edit' : 'New credit pack'}</Button>}
      schema={creditPackSchema}
      submit={(values) => saveCreditPackAction(props.id, values)}
      defaults={{ credits: k ? String(k.credits) : '', price: k?.price ?? '', isActive: k?.isActive ?? true }}
    >
      {(h) => (
        <>
          {h.field('credits', 'Credits', { numeric: true })}
          {h.field('price', 'Price (₹, before GST)', { numeric: true })}
          {h.check('isActive', 'Active (offered when recording a payment)')}
        </>
      )}
    </CatalogDialog>
  );
}

export function EditCreditWeight(props: { feature: (typeof CREDIT_FEATURES)[number]; weight: number }) {
  return (
    <CatalogDialog
      title={`Weight: ${CREDIT_FEATURE_LABEL[props.feature]}`}
      trigger={<Button variant="secondary">Edit</Button>}
      schema={creditWeightSchema}
      submit={(values) => saveCreditWeightAction(values)}
      defaults={{ feature: props.feature, weight: String(props.weight) }}
    >
      {(h) => h.field('weight', 'Credits per use', { numeric: true, hint: '0 means free' })}
    </CatalogDialog>
  );
}
