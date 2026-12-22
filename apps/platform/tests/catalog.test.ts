// P1-02 (PLN-001, PLN-002, CRD-002; screen 3.7): amounts in paise, versioning, add-ons, packs, weights, permissions, audit.
import { randomBytes } from 'node:crypto';
import { disconnect, seedRolePermissions, withTenant, type StaffRole } from '@platform/db';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import { authorize, type Access } from '../src/lib/auth/access';
import { getCatalog, saveAddOn, saveCreditPack, saveCreditWeight, savePlan } from '../src/lib/catalog';
import { formatInr, paiseToRupeesText } from '../src/lib/format';
import {
  addOnSchema,
  creditPackSchema,
  creditWeightSchema,
  planSchema,
  rupeesToPaise,
} from '../src/lib/schemas/catalog';
import { validEnv } from './valid-env';

vi.setConfig({ testTimeout: 30_000 });

const url = process.env.TEST_DATABASE_URL;
if (!url) throw new Error('TEST_DATABASE_URL is not set (see .env.example)');

beforeAll(async () => {
  for (const [name, value] of Object.entries(validEnv)) vi.stubEnv(name, value);
  process.env.DATABASE_URL = url;
  await seedRolePermissions();
});

const none = { blog: false, newsletter: false, bookings: false, messaging: false, chatbot: false, footerCreditRemovable: false };
const noLimits = { sites: '', users: '', storageGb: '', monthlyEmails: '', forms: '', collections: '' };
const planForm = {
  name: 'Test plan',
  status: 'ACTIVE',
  monthly: '1499',
  yearly: '14990',
  setupFee: '0',
  features: none,
  limits: { ...noLimits, users: '3', storageGb: '2' },
  includedCredits: '100',
  creditRollover: false,
  purchasedCreditsExpireDays: '',
  supportLevel: 'BASIC',
  graceDays: '15',
};

describe('P1-02 money in paise (CLAUDE.md)', () => {
  it('turns rupees into integer paise and back', () => {
    expect(rupeesToPaise('1499')).toBe(149900n);
    expect(rupeesToPaise('1499.5')).toBe(149950n);
    expect(rupeesToPaise('0.05')).toBe(5n);
    expect(paiseToRupeesText(149900n)).toBe('1499');
    expect(paiseToRupeesText(149905n)).toBe('1499.05');
  });

  it('shows Indian digit grouping', () => {
    expect(formatInr(5999000n)).toBe('₹59,990');
    expect(formatInr(10000000n)).toBe('₹1,00,000');
    expect(formatInr(149950n)).toBe('₹1,499.50');
  });
});

describe('P1-02 form rules', () => {
  it('accepts a plan form and stores paise', () => {
    const plan = planSchema.parse(planForm);
    expect(plan.monthly).toBe(149900n);
    expect(plan.limits.users).toBe(3);
    expect(plan.limits.sites).toBeUndefined(); // blank limit is left out, never defaulted
    expect(plan.purchasedCreditsExpireDays).toBeUndefined();
  });

  it.each([
    ['monthly', '14.999'],
    ['monthly', '-5'],
    ['yearly', 'abc'],
    ['includedCredits', '1.5'],
    ['graceDays', '1000'],
    ['name', '  '],
  ])('rejects %s = %s', (field, value) => {
    expect(planSchema.safeParse({ ...planForm, [field]: value }).success).toBe(false);
  });

  it('allows weight 0 and rejects negative or fractional weights (CRD-002)', () => {
    expect(creditWeightSchema.safeParse({ feature: 'EMAIL_NEWSLETTER', weight: '0' }).success).toBe(true);
    expect(creditWeightSchema.safeParse({ feature: 'SMS', weight: '-1' }).success).toBe(false);
    expect(creditWeightSchema.safeParse({ feature: 'SMS', weight: '1.5' }).success).toBe(false);
    expect(creditWeightSchema.safeParse({ feature: 'NOPE', weight: '1' }).success).toBe(false);
  });

  it('checks add-on keys and credit packs', () => {
    const addOn = { key: 'extra-site', name: 'Extra site', monthly: '100', yearly: '1000', features: none, limits: noLimits, isActive: true };
    expect(addOnSchema.safeParse(addOn).success).toBe(true);
    expect(addOnSchema.safeParse({ ...addOn, key: 'Extra Site' }).success).toBe(false);
    expect(creditPackSchema.safeParse({ credits: '0', price: '10', isActive: true }).success).toBe(false);
    expect(creditPackSchema.safeParse({ credits: '500', price: '500', isActive: true }).success).toBe(true);
  });
});

describe('P1-02 permissions (RBAC-001, plan catalogue is Owner and Admin only)', () => {
  const staff = (role: StaffRole): Access => ({ kind: 'staff', userId: 'u', role, scope: null });
  it.each([
    ['OWNER', true],
    ['ADMIN', true],
    ['SUPPORT', false],
    ['ACCOUNTS', false],
    ['DEVELOPER', false],
  ] as const)('%s: %s', async (role, allowed) => {
    expect((await authorize(staff(role), 'platform.settings')) !== null).toBe(allowed);
  });
});

describe('P1-02 catalogue changes (PLN-001, PLN-002, CRD-002, SEC-025)', () => {
  const run = randomBytes(4).toString('hex');
  const tenant = { siteIds: [], clientId: null, isStaff: true };
  const actor = { kind: 'staff' as const, id: '', clientId: null };
  const request = { ip: '127.0.0.1', userAgent: 'test', requestId: `req-${run}` };
  let staffId = '';
  let planId = '';
  let addOnId = '';
  let packId = '';
  let originalWeight = 1;

  beforeAll(async () => {
    await withTenant(tenant, async (tx) => {
      const user = await tx.staffUser.create({
        data: { email: `p102-${run}@example.com`, name: `Tester ${run}`, role: 'ADMIN', status: 'ACTIVE' },
      });
      staffId = user.id;
      const plan = await tx.plan.create({ data: { key: `test-${run}`, name: 'Test plan', sortOrder: 99 } });
      planId = plan.id;
      await tx.planVersion.create({
        data: {
          planId,
          version: 1,
          monthlyPaise: 149900n,
          yearlyPaise: 1499000n,
          features: { blog: false, legacyFlag: true },
          limits: { users: 3, storageGb: 2, legacyLimit: 7 },
          includedCredits: 100,
          supportLevel: 'BASIC',
        },
      });
      originalWeight = (await tx.creditWeight.findUnique({ where: { feature: 'SMS' } }))?.weight ?? 1;
    });
    actor.id = staffId;
  });

  afterAll(async () => {
    await withTenant(tenant, async (tx) => {
      await tx.planVersion.deleteMany({ where: { planId } });
      await tx.plan.deleteMany({ where: { id: planId } });
      if (addOnId) await tx.addOn.deleteMany({ where: { id: addOnId } });
      if (packId) await tx.creditPack.deleteMany({ where: { id: packId } });
      await tx.creditWeight.upsert({
        where: { feature: 'SMS' },
        create: { feature: 'SMS', weight: originalWeight },
        update: { weight: originalWeight },
      });
      await tx.staffUser.deleteMany({ where: { id: staffId } });
    });
    await disconnect();
  });

  const auditRows = (entityType: string, entityId: string) =>
    withTenant(tenant, (tx) => tx.auditLog.findMany({ where: { entityType, entityId }, orderBy: { createdAt: 'asc' } }));
  const versions = () =>
    withTenant(tenant, (tx) => tx.planVersion.findMany({ where: { planId }, orderBy: { version: 'asc' } }));

  it('PLN-001: a price change writes version 2 and leaves version 1 as it was', async () => {
    const input = planSchema.parse({ ...planForm, monthly: '1599', features: { ...none, blog: true } });
    const result = await savePlan(tenant, actor, request, planId, input);
    expect(result).toEqual({ version: 2 });
    const [v1, v2] = await versions();
    expect(v1?.monthlyPaise).toBe(149900n);
    expect(v1?.features).toMatchObject({ blog: false });
    expect(v2?.monthlyPaise).toBe(159900n);
    expect(v2?.features).toMatchObject({ blog: true });
    // Values stored under keys the form does not know are carried forward.
    expect(v2?.features).toMatchObject({ legacyFlag: true });
    expect(v2?.limits).toMatchObject({ legacyLimit: 7, users: 3 });
    const rows = await auditRows('PlanVersion', v2?.id ?? '');
    expect(rows.map((r) => r.action)).toEqual(['plan_version.create']);
    expect(rows[0]?.actorId).toBe(staffId);
  });

  it('PLN-001: saving the same values writes no version and no audit row', async () => {
    const before = (await versions()).length;
    const same = planSchema.parse({ ...planForm, monthly: '1599', features: { ...none, blog: true } });
    expect(await savePlan(tenant, actor, request, planId, same)).toBe('unchanged');
    expect((await versions()).length).toBe(before);
  });

  it('PLN-001: a name or status change alone updates the plan, not its versions', async () => {
    const before = (await versions()).length;
    const input = planSchema.parse({ ...planForm, monthly: '1599', features: { ...none, blog: true }, name: 'Renamed', status: 'HIDDEN' });
    expect(await savePlan(tenant, actor, request, planId, input)).toEqual({ version: null });
    expect((await versions()).length).toBe(before);
    const plan = await withTenant(tenant, (tx) => tx.plan.findUnique({ where: { id: planId } }));
    expect(plan).toMatchObject({ name: 'Renamed', status: 'HIDDEN', key: `test-${run}` });
    expect((await auditRows('Plan', planId)).map((r) => r.action)).toEqual(['plan.update']);
  });

  it('returns notfound for an unknown plan', async () => {
    const input = planSchema.parse(planForm);
    expect(await savePlan(tenant, actor, request, '00000000-0000-7000-8000-000000000000', input)).toBe('notfound');
  });

  it('PLN-002: creates and edits an add-on, and refuses a repeated key', async () => {
    const form = { key: `addon-${run}`, name: 'Test add-on', monthly: '499', yearly: '4990', features: { ...none, chatbot: true }, limits: { ...noLimits, storageGb: '10' }, isActive: true };
    const created = await saveAddOn(tenant, actor, request, null, addOnSchema.parse(form));
    if (typeof created === 'string') throw new Error(created);
    addOnId = created.id;
    const row = await withTenant(tenant, (tx) => tx.addOn.findUnique({ where: { id: addOnId } }));
    expect(row).toMatchObject({ monthlyPaise: 49900n, grantsLimits: { storageGb: 10 }, isActive: true });

    const edited = addOnSchema.parse({ ...form, monthly: '599', isActive: false });
    expect(await saveAddOn(tenant, actor, request, addOnId, edited)).toEqual({ id: addOnId });
    expect(await saveAddOn(tenant, actor, request, addOnId, edited)).toBe('unchanged');
    expect((await auditRows('AddOn', addOnId)).map((r) => r.action)).toEqual(['add_on.create', 'add_on.update']);

    await expect(saveAddOn(tenant, actor, request, null, addOnSchema.parse(form))).rejects.toMatchObject({ code: 'P2002' });
  });

  it('CRD-007: creates and edits a credit pack', async () => {
    const created = await saveCreditPack(tenant, actor, request, null, creditPackSchema.parse({ credits: '777', price: '700', isActive: true }));
    if (typeof created === 'string') throw new Error(created);
    packId = created.id;
    const edited = creditPackSchema.parse({ credits: '777', price: '650.50', isActive: false });
    expect(await saveCreditPack(tenant, actor, request, packId, edited)).toEqual({ id: packId });
    const row = await withTenant(tenant, (tx) => tx.creditPack.findUnique({ where: { id: packId } }));
    expect(row).toMatchObject({ credits: 777, pricePaise: 65050n, isActive: false });
    expect((await auditRows('CreditPack', packId)).map((r) => r.action)).toEqual(['credit_pack.create', 'credit_pack.update']);
  });

  it('CRD-002: changes a weight, allows 0, and shows who changed it last', async () => {
    expect(await saveCreditWeight(tenant, actor, request, creditWeightSchema.parse({ feature: 'SMS', weight: '2' }))).toBe('saved');
    expect(await saveCreditWeight(tenant, actor, request, creditWeightSchema.parse({ feature: 'SMS', weight: '2' }))).toBe('unchanged');
    expect(await saveCreditWeight(tenant, actor, request, creditWeightSchema.parse({ feature: 'SMS', weight: '0' }))).toBe('saved');
    const catalog = await getCatalog(tenant);
    const sms = catalog.weights.find((w) => w.feature === 'SMS');
    expect(sms?.weight).toBe(0);
    expect(sms?.changed?.by).toBe(`Tester ${run}`);
    expect(catalog.weights).toHaveLength(5);
  });
});
