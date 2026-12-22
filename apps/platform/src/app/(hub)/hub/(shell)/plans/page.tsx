// Screen 3.7 Plans and catalogue. RBAC-001: platform.settings on the server (plan catalogue, SPEC-04).
// Tabs here: Plans, Add-ons, Credit packs, Credit weights. Industry presets are not part of P1-02.
import Link from 'next/link';
import { EmptyState, StatusBadge, cn, type StatusTone } from '@platform/ui-app';
import { requirePermission } from '../../../../../lib/auth/permissions';
import { getCatalog } from '../../../../../lib/catalog';
import { formatDate, formatInr, paiseToRupeesText } from '../../../../../lib/format';
import {
  CREDIT_FEATURE_LABEL,
  FEATURE_KEYS,
  FEATURE_LABEL,
  LIMIT_KEYS,
  LIMIT_LABEL,
} from '../../../../../lib/schemas/catalog';
import { EditAddOn, EditCreditPack, EditCreditWeight, EditPlan } from './catalog-forms';

const TABS = [
  { key: 'plans', label: 'Plans' },
  { key: 'addons', label: 'Add-ons' },
  { key: 'packs', label: 'Credit packs' },
  { key: 'weights', label: 'Credit weights' },
] as const;

const PLAN_TONE: Record<string, StatusTone> = { ACTIVE: 'green', HIDDEN: 'grey', RETIRED: 'red' };
const PLAN_LABEL: Record<string, string> = { ACTIVE: 'Active', HIDDEN: 'Hidden', RETIRED: 'Retired' };
const SUPPORT_LABEL: Record<string, string> = { BASIC: 'Basic', GROWTH: 'Growth', PRO: 'Pro' };

const n = (value: number) => value.toLocaleString('en-IN');

function featureText(stored: unknown): string {
  const f = (stored ?? {}) as Record<string, boolean>;
  const on = FEATURE_KEYS.filter((k) => f[k] === true).map((k) => FEATURE_LABEL[k]);
  return on.length ? on.join(', ') : 'None';
}

function limitText(stored: unknown): string {
  const l = (stored ?? {}) as Record<string, number>;
  const set = LIMIT_KEYS.filter((k) => l[k] !== undefined).map((k) => `${LIMIT_LABEL[k]} ${n(l[k])}`);
  return set.length ? set.join(', ') : 'None set';
}

/** Add-ons list what they switch on and the limits they raise; empty parts are left out. */
function switchesOn(features: unknown, limits: unknown): string {
  const f = (features ?? {}) as Record<string, boolean>;
  const hasFeatures = FEATURE_KEYS.some((k) => f[k] === true);
  const hasLimits = LIMIT_KEYS.some((k) => ((limits ?? {}) as Record<string, number>)[k] !== undefined);
  const parts = [hasFeatures ? featureText(features) : '', hasLimits ? limitText(limits) : ''].filter(Boolean);
  return parts.length ? parts.join('; ') : 'Nothing';
}

export default async function PlansPage(props: { searchParams: Promise<{ tab?: string }> }) {
  const { tenant } = await requirePermission('platform.settings');
  const wanted = (await props.searchParams).tab;
  const tab = TABS.find((t) => t.key === wanted)?.key ?? 'plans';
  const catalog = await getCatalog(tenant).catch(() => null);

  return (
    <main className="space-y-4 p-4 md:p-6">
      <h1 className="text-xl font-semibold">Plans and add-ons</h1>

      <nav aria-label="Catalogue sections" className="flex flex-wrap gap-1 border-b border-border">
        {TABS.map((t) => (
          <Link
            key={t.key}
            href={`/plans?tab=${t.key}`}
            aria-current={tab === t.key ? 'page' : undefined}
            className={cn(
              'motion flex min-h-11 items-center px-3 text-sm md:min-h-9',
              tab === t.key ? 'border-b-2 border-accent font-medium' : 'text-muted-foreground hover:bg-muted',
            )}
          >
            {t.label}
          </Link>
        ))}
      </nav>

      {!catalog ? (
        <p role="alert" className="text-sm text-destructive">
          The catalogue could not be loaded. Reload the page to try again.
        </p>
      ) : tab === 'plans' ? (
        catalog.plans.length === 0 ? (
          <EmptyState message="No plans yet. Run the seed to add the three standard plans." />
        ) : (
          <ul className="space-y-4">
            {catalog.plans.map((plan) => {
              const latest = plan.versions[0];
              if (!latest) return null;
              return (
                <li key={plan.id} className="space-y-3 rounded-lg border border-border p-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <h2 className="text-base font-semibold">{plan.name}</h2>
                      <StatusBadge tone={PLAN_TONE[plan.status] ?? 'grey'}>
                        {PLAN_LABEL[plan.status] ?? plan.status}
                      </StatusBadge>
                      <span className="text-sm text-muted-foreground">Version {latest.version}</span>
                    </div>
                    <EditPlan
                      planId={plan.id}
                      version={latest.version}
                      plan={{
                        name: plan.name,
                        status: plan.status,
                        monthly: paiseToRupeesText(latest.monthlyPaise),
                        yearly: paiseToRupeesText(latest.yearlyPaise),
                        setupFee: paiseToRupeesText(latest.setupFeePaise),
                        features: latest.features,
                        limits: latest.limits,
                        includedCredits: latest.includedCredits,
                        creditRollover: latest.creditRollover,
                        purchasedCreditsExpireDays: latest.purchasedCreditsExpireDays,
                        supportLevel: latest.supportLevel,
                        graceDays: latest.graceDays,
                      }}
                    />
                  </div>
                  <dl className="grid gap-x-6 gap-y-2 text-sm md:grid-cols-2">
                    <div>
                      <dt className="text-muted-foreground">Price</dt>
                      <dd>
                        {formatInr(latest.monthlyPaise)} a month, {formatInr(latest.yearlyPaise)} a year
                        {latest.setupFeePaise > 0n ? `, setup ${formatInr(latest.setupFeePaise)}` : ''}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-muted-foreground">Credits</dt>
                      <dd>
                        {n(latest.includedCredits)} a month,{' '}
                        {latest.creditRollover ? 'unused roll over' : 'no rollover'}; purchased{' '}
                        {latest.purchasedCreditsExpireDays === null
                          ? 'never expire'
                          : `expire after ${n(latest.purchasedCreditsExpireDays)} days`}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-muted-foreground">Features</dt>
                      <dd>{featureText(latest.features)}</dd>
                    </div>
                    <div>
                      <dt className="text-muted-foreground">Limits</dt>
                      <dd>{limitText(latest.limits)}</dd>
                    </div>
                    <div>
                      <dt className="text-muted-foreground">Support and grace</dt>
                      <dd>
                        {SUPPORT_LABEL[latest.supportLevel] ?? latest.supportLevel} support, {latest.graceDays} grace
                        days
                      </dd>
                    </div>
                  </dl>
                  <details>
                    <summary className="min-h-11 cursor-pointer py-2 text-sm text-muted-foreground md:min-h-9">
                      Version history ({plan.versions.length})
                    </summary>
                    <div className="overflow-x-auto">
                      <table className="w-full text-sm">
                        <thead>
                          <tr className="border-b border-border text-left">
                            <th scope="col" className="px-3 py-2 font-medium">Version</th>
                            <th scope="col" className="px-3 py-2 font-medium">Month</th>
                            <th scope="col" className="px-3 py-2 font-medium">Year</th>
                            <th scope="col" className="px-3 py-2 font-medium">Credits</th>
                            <th scope="col" className="px-3 py-2 font-medium">Created</th>
                          </tr>
                        </thead>
                        <tbody>
                          {plan.versions.map((v) => (
                            <tr key={v.id} className="border-b border-border">
                              <td className="px-3 py-2">{v.version}</td>
                              <td className="px-3 py-2">{formatInr(v.monthlyPaise)}</td>
                              <td className="px-3 py-2">{formatInr(v.yearlyPaise)}</td>
                              <td className="px-3 py-2">{n(v.includedCredits)}</td>
                              <td className="px-3 py-2">{formatDate(v.createdAt)}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </details>
                </li>
              );
            })}
          </ul>
        )
      ) : tab === 'addons' ? (
        <section className="space-y-3">
          <div className="flex justify-end">
            <EditAddOn id={null} addOn={null} />
          </div>
          {catalog.addOns.length === 0 ? (
            <EmptyState message="No add-ons yet." />
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-border text-left">
                    <th scope="col" className="px-3 py-2 font-medium">Add-on</th>
                    <th scope="col" className="px-3 py-2 font-medium">Month</th>
                    <th scope="col" className="px-3 py-2 font-medium">Year</th>
                    <th scope="col" className="px-3 py-2 font-medium">Switches on</th>
                    <th scope="col" className="px-3 py-2 font-medium">Status</th>
                    <th scope="col" className="px-3 py-2"><span className="sr-only">Actions</span></th>
                  </tr>
                </thead>
                <tbody>
                  {catalog.addOns.map((a) => (
                    <tr key={a.id} className="border-b border-border">
                      <td className="px-3 py-2">
                        {a.name} <span className="text-muted-foreground">({a.key})</span>
                      </td>
                      <td className="px-3 py-2">{formatInr(a.monthlyPaise)}</td>
                      <td className="px-3 py-2">{formatInr(a.yearlyPaise)}</td>
                      <td className="px-3 py-2">
                        {switchesOn(a.grantsFeatures, a.grantsLimits)}
                      </td>
                      <td className="px-3 py-2">
                        <StatusBadge tone={a.isActive ? 'green' : 'grey'}>{a.isActive ? 'Active' : 'Inactive'}</StatusBadge>
                      </td>
                      <td className="px-3 py-2 text-right">
                        <EditAddOn
                          id={a.id}
                          addOn={{
                            key: a.key,
                            name: a.name,
                            monthly: paiseToRupeesText(a.monthlyPaise),
                            yearly: paiseToRupeesText(a.yearlyPaise),
                            features: a.grantsFeatures,
                            limits: a.grantsLimits,
                            isActive: a.isActive,
                          }}
                        />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      ) : tab === 'packs' ? (
        <section className="space-y-3">
          <div className="flex justify-end">
            <EditCreditPack id={null} pack={null} />
          </div>
          {catalog.packs.length === 0 ? (
            <EmptyState message="No credit packs yet." />
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-border text-left">
                    <th scope="col" className="px-3 py-2 font-medium">Credits</th>
                    <th scope="col" className="px-3 py-2 font-medium">Price (before GST)</th>
                    <th scope="col" className="px-3 py-2 font-medium">Status</th>
                    <th scope="col" className="px-3 py-2"><span className="sr-only">Actions</span></th>
                  </tr>
                </thead>
                <tbody>
                  {catalog.packs.map((k) => (
                    <tr key={k.id} className="border-b border-border">
                      <td className="px-3 py-2">{n(k.credits)}</td>
                      <td className="px-3 py-2">{formatInr(k.pricePaise)}</td>
                      <td className="px-3 py-2">
                        <StatusBadge tone={k.isActive ? 'green' : 'grey'}>{k.isActive ? 'Active' : 'Inactive'}</StatusBadge>
                      </td>
                      <td className="px-3 py-2 text-right">
                        <EditCreditPack
                          id={k.id}
                          pack={{ credits: k.credits, price: paiseToRupeesText(k.pricePaise), isActive: k.isActive }}
                        />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      ) : (
        <section className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-border text-left">
                <th scope="col" className="px-3 py-2 font-medium">Feature</th>
                <th scope="col" className="px-3 py-2 font-medium">Credits per use</th>
                <th scope="col" className="px-3 py-2 font-medium">Last changed by</th>
                <th scope="col" className="px-3 py-2"><span className="sr-only">Actions</span></th>
              </tr>
            </thead>
            <tbody>
              {catalog.weights.map((w) => (
                <tr key={w.feature} className="border-b border-border">
                  <td className="px-3 py-2">{CREDIT_FEATURE_LABEL[w.feature]}</td>
                  <td className="px-3 py-2">{w.weight}</td>
                  <td className="px-3 py-2">
                    {w.changed ? `${w.changed.by ?? 'Unknown'}, ${formatDate(w.changed.at)}` : 'Not changed since setup'}
                  </td>
                  <td className="px-3 py-2 text-right">
                    <EditCreditWeight feature={w.feature} weight={w.weight} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>
      )}
    </main>
  );
}
