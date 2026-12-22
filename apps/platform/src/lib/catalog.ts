// P1-02 (PLN-001, PLN-002, CRD-002; screen 3.7): the plan catalogue. Server only.
// PLN-001: editing a plan never changes a version; it writes a new one, so subscribers keep theirs.
// SEC-025: every change writes audit rows in the same transaction. Callers check the permission first.
import { withTenant, type Prisma, type TenantContext } from '@platform/db';
import { audit, type Actor, type RequestInfo } from './audit/audit';
import {
  CREDIT_FEATURES,
  FEATURE_KEYS,
  LIMIT_KEYS,
  type AddOnInput,
  type CreditPackInput,
  type CreditWeightInput,
  type PlanInput,
} from './schemas/catalog';

type Json = Prisma.InputJsonObject;
type Tx = Prisma.TransactionClient;

/** Stored feature flags: every known flag is written, other flags already stored are kept as they are. */
export function featuresJson(input: PlanInput['features'], existing: unknown = {}): Record<string, boolean> {
  const kept = typeof existing === 'object' && existing !== null ? (existing as Record<string, boolean>) : {};
  return { ...kept, ...Object.fromEntries(FEATURE_KEYS.map((k) => [k, input[k]])) };
}

/** Stored limits: a blank limit is left out; limits already stored under other keys are kept. */
export function limitsJson(input: PlanInput['limits'], existing: unknown = {}): Record<string, number> {
  const kept = typeof existing === 'object' && existing !== null ? { ...(existing as Record<string, number>) } : {};
  for (const k of LIMIT_KEYS) {
    const value = input[k];
    if (value === undefined) delete kept[k];
    else kept[k] = value;
  }
  return kept;
}

const sorted = <T extends boolean | number>(o: Record<string, T>): Record<string, T> =>
  Object.fromEntries(Object.entries(o).sort(([a], [b]) => a.localeCompare(b)));

/** The fields of one version as plain JSON, used for the audit row and to see whether anything changed. */
function versionFields(v: {
  monthlyPaise: bigint;
  yearlyPaise: bigint;
  setupFeePaise: bigint;
  features: unknown;
  limits: unknown;
  includedCredits: number;
  creditRollover: boolean;
  purchasedCreditsExpireDays: number | null;
  supportLevel: string;
  graceDays: number;
}): Json {
  return {
    monthlyPaise: v.monthlyPaise.toString(),
    yearlyPaise: v.yearlyPaise.toString(),
    setupFeePaise: v.setupFeePaise.toString(),
    features: sorted(v.features as Record<string, boolean>),
    limits: sorted(v.limits as Record<string, number>),
    includedCredits: v.includedCredits,
    creditRollover: v.creditRollover,
    purchasedCreditsExpireDays: v.purchasedCreditsExpireDays,
    supportLevel: v.supportLevel,
    graceDays: v.graceDays,
  };
}

export async function getCatalog(tenant: TenantContext) {
  return withTenant(tenant, async (tx) => {
    const [plans, addOns, packs, weights] = await Promise.all([
      tx.plan.findMany({
        orderBy: [{ sortOrder: 'asc' }, { key: 'asc' }],
        include: { versions: { orderBy: { version: 'desc' } } },
      }),
      tx.addOn.findMany({ orderBy: [{ isActive: 'desc' }, { monthlyPaise: 'asc' }, { key: 'asc' }] }),
      tx.creditPack.findMany({ orderBy: [{ isActive: 'desc' }, { credits: 'asc' }] }),
      tx.creditWeight.findMany(),
    ]);

    // Screen 3.7: each weight shows who changed it last, read from the audit log.
    const changes = await tx.auditLog.findMany({
      where: { entityType: 'CreditWeight', action: 'credit_weight.update' },
      orderBy: { createdAt: 'desc' },
    });
    const staff = await tx.staffUser.findMany({
      where: { id: { in: [...new Set(changes.map((c) => c.actorId).filter((id): id is string => !!id))] } },
      select: { id: true, name: true },
    });
    const names = new Map(staff.map((s) => [s.id, s.name]));
    const lastChange = new Map<string, { by: string | null; at: Date }>();
    for (const c of changes) {
      if (!lastChange.has(c.entityId)) {
        lastChange.set(c.entityId, { by: (c.actorId && names.get(c.actorId)) || null, at: c.createdAt });
      }
    }

    return {
      plans,
      addOns,
      packs,
      weights: CREDIT_FEATURES.map((feature) => ({
        feature,
        weight: weights.find((w) => w.feature === feature)?.weight ?? 1,
        changed: lastChange.get(feature) ?? null,
      })),
    };
  });
}

export type SavePlanResult = 'notfound' | 'unchanged' | { version: number | null };

/**
 * PLN-001: saves the plan's name and status, and writes a new version when any version field changed.
 * Two staff saving at the same moment hit the unique (planId, version) index; the caller reports that.
 */
export async function savePlan(
  tenant: TenantContext,
  actor: Actor,
  request: RequestInfo,
  planId: string,
  input: PlanInput,
): Promise<SavePlanResult> {
  return withTenant(tenant, async (tx) => {
    const plan = await tx.plan.findUnique({
      where: { id: planId },
      include: { versions: { orderBy: { version: 'desc' }, take: 1 } },
    });
    const latest = plan?.versions[0];
    if (!plan || !latest) return 'notfound' as const;

    let changed = false;
    if (plan.name !== input.name || plan.status !== input.status) {
      await tx.plan.update({ where: { id: plan.id }, data: { name: input.name, status: input.status } });
      await audit(tx, actor, request, {
        action: 'plan.update',
        entityType: 'Plan',
        entityId: plan.id,
        before: { name: plan.name, status: plan.status },
        after: { name: input.name, status: input.status },
      });
      changed = true;
    }

    const next = {
      monthlyPaise: input.monthly,
      yearlyPaise: input.yearly,
      setupFeePaise: input.setupFee,
      features: featuresJson(input.features, latest.features),
      limits: limitsJson(input.limits, latest.limits),
      includedCredits: input.includedCredits,
      creditRollover: input.creditRollover,
      purchasedCreditsExpireDays: input.purchasedCreditsExpireDays ?? null,
      supportLevel: input.supportLevel,
      graceDays: input.graceDays,
    };
    const before = versionFields(latest);
    const after = versionFields(next);
    if (JSON.stringify(before) === JSON.stringify(after)) return changed ? { version: null } : 'unchanged';

    const created = await tx.planVersion.create({
      data: { planId: plan.id, version: latest.version + 1, ...next },
    });
    await audit(tx, actor, request, {
      action: 'plan_version.create',
      entityType: 'PlanVersion',
      entityId: created.id,
      before: { version: latest.version, ...before },
      after: { version: created.version, ...after },
    });
    return { version: created.version };
  });
}

const addOnRow = (input: AddOnInput, existing?: { grantsFeatures: unknown; grantsLimits: unknown }) => ({
  name: input.name,
  monthlyPaise: input.monthly,
  yearlyPaise: input.yearly,
  grantsFeatures: featuresJson(input.features, existing?.grantsFeatures),
  grantsLimits: limitsJson(input.limits, existing?.grantsLimits),
  isActive: input.isActive,
});

const addOnAudit = (r: ReturnType<typeof addOnRow>): Json => ({
  name: r.name,
  monthlyPaise: r.monthlyPaise.toString(),
  yearlyPaise: r.yearlyPaise.toString(),
  grantsFeatures: sorted(r.grantsFeatures),
  grantsLimits: sorted(r.grantsLimits),
  isActive: r.isActive,
});

/** PLN-002: creates (id null) or edits an add-on. The key never changes after creation. */
export async function saveAddOn(
  tenant: TenantContext,
  actor: Actor,
  request: RequestInfo,
  id: string | null,
  input: AddOnInput,
): Promise<'notfound' | 'unchanged' | { id: string }> {
  return withTenant(tenant, async (tx) => {
    if (id === null) {
      const row = addOnRow(input);
      const created = await tx.addOn.create({ data: { key: input.key, ...row } });
      await audit(tx, actor, request, {
        action: 'add_on.create',
        entityType: 'AddOn',
        entityId: created.id,
        after: { key: created.key, ...addOnAudit(row) },
      });
      return { id: created.id };
    }
    const current = await tx.addOn.findUnique({ where: { id } });
    if (!current) return 'notfound' as const;
    const row = addOnRow(input, current);
    const before = addOnAudit(addOnRow({ ...input, ...asInput(current) }, current));
    const after = addOnAudit(row);
    if (JSON.stringify(before) === JSON.stringify(after)) return 'unchanged' as const;
    await tx.addOn.update({ where: { id }, data: row });
    await audit(tx, actor, request, {
      action: 'add_on.update',
      entityType: 'AddOn',
      entityId: id,
      before,
      after,
    });
    return { id };
  });
}

/** The stored add-on in the shape addOnRow reads, so before and after are built the same way. */
function asInput(a: {
  name: string;
  monthlyPaise: bigint;
  yearlyPaise: bigint;
  grantsFeatures: unknown;
  grantsLimits: unknown;
  isActive: boolean;
}) {
  const f = a.grantsFeatures as Record<string, boolean>;
  const l = a.grantsLimits as Record<string, number>;
  return {
    name: a.name,
    monthly: a.monthlyPaise,
    yearly: a.yearlyPaise,
    isActive: a.isActive,
    features: Object.fromEntries(FEATURE_KEYS.map((k) => [k, f[k] ?? false])) as AddOnInput['features'],
    limits: Object.fromEntries(LIMIT_KEYS.map((k) => [k, l[k]])) as AddOnInput['limits'],
  };
}

/** CRD-007: credit packs are defined here; the payment screen reads them later. */
export async function saveCreditPack(
  tenant: TenantContext,
  actor: Actor,
  request: RequestInfo,
  id: string | null,
  input: CreditPackInput,
): Promise<'notfound' | 'unchanged' | { id: string }> {
  const row = { credits: input.credits, pricePaise: input.price, isActive: input.isActive };
  const plain = (r: typeof row): Json => ({
    credits: r.credits,
    pricePaise: r.pricePaise.toString(),
    isActive: r.isActive,
  });
  return withTenant(tenant, async (tx: Tx) => {
    if (id === null) {
      const created = await tx.creditPack.create({ data: row });
      await audit(tx, actor, request, {
        action: 'credit_pack.create',
        entityType: 'CreditPack',
        entityId: created.id,
        after: plain(row),
      });
      return { id: created.id };
    }
    const current = await tx.creditPack.findUnique({ where: { id } });
    if (!current) return 'notfound' as const;
    const before = plain(current);
    if (JSON.stringify(before) === JSON.stringify(plain(row))) return 'unchanged' as const;
    await tx.creditPack.update({ where: { id }, data: row });
    await audit(tx, actor, request, {
      action: 'credit_pack.update',
      entityType: 'CreditPack',
      entityId: id,
      before,
      after: plain(row),
    });
    return { id };
  });
}

/** CRD-002: sets one feature's credit weight (0 allowed). */
export async function saveCreditWeight(
  tenant: TenantContext,
  actor: Actor,
  request: RequestInfo,
  input: CreditWeightInput,
): Promise<'unchanged' | 'saved'> {
  return withTenant(tenant, async (tx) => {
    const current = await tx.creditWeight.findUnique({ where: { feature: input.feature } });
    if (current?.weight === input.weight) return 'unchanged' as const;
    await tx.creditWeight.upsert({
      where: { feature: input.feature },
      create: { feature: input.feature, weight: input.weight },
      update: { weight: input.weight },
    });
    await audit(tx, actor, request, {
      action: 'credit_weight.update',
      entityType: 'CreditWeight',
      entityId: input.feature,
      before: { weight: current?.weight ?? null },
      after: { weight: input.weight },
    });
    return 'saved' as const;
  });
}
