// P0-11: bun db:seed gives a usable app (ENV-002, INV-007, D-021, SEC-025). Needs the migrated test database.
import { hash, verify } from '@node-rs/argon2';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { disconnect, withTenant } from '../src/index';
import { runSeed, type SeedResult } from '../src/seed';

const url = process.env.TEST_DATABASE_URL;
if (!url) throw new Error('TEST_DATABASE_URL is not set (see .env.example)');
process.env.DATABASE_URL = url;

const staff = { siteIds: [], clientId: null, isStaff: true };
const email = 'seed-test@example.com';
const password = 'seed-test-password-1';
const demoNames = ['Demo Construction Co', 'Demo Travels', 'Demo Clinic'];

let second: SeedResult;

beforeAll(async () => {
  const options = { ownerEmail: email, ownerPasswordHash: await hash(password), demo: true };
  await runSeed(options);
  second = await runSeed(options);
}, 60_000);

afterAll(() => disconnect());

describe('P0-11 seed is safe to run twice', () => {
  it('adds nothing the second time', () => {
    expect(second).toEqual({
      rolePermissions: 0,
      catalog: 0,
      settings: 0,
      owner: false,
      internalClient: false,
      demoClients: 0,
    });
  });
});

describe('P0-11 catalogue (01 section 11, SPEC-18)', () => {
  it('has 3 plans at version 1 with the proposed prices in paise', async () => {
    const plans = await withTenant(staff, (tx) =>
      tx.planVersion.findMany({ where: { version: 1 }, include: { plan: true } }),
    );
    const price = Object.fromEntries(
      plans.map((p) => [p.plan.key, [p.monthlyPaise, p.yearlyPaise, p.includedCredits]]),
    );
    expect(price.essential).toEqual([149_900n, 1_499_000n, 100]);
    expect(price.growth).toEqual([299_900n, 2_999_000n, 500]);
    expect(price.pro).toEqual([599_900n, 5_999_000n, 2000]);
  });

  it('has add-ons, credit packs, credit weights and 7 presets', async () => {
    const found = await withTenant(staff, async (tx) => ({
      addOns: (await tx.addOn.findMany()).map((a) => a.key).sort(),
      packs: (await tx.creditPack.findMany()).map((c) => [c.credits, c.pricePaise]),
      weights: Object.fromEntries(
        (await tx.creditWeight.findMany()).map((w) => [w.feature, w.weight]),
      ),
      presets: (await tx.industryPreset.findMany()).map((p) => p.key).sort(),
    }));
    // P1-02: the catalogue tests add and remove rows in the same tables while files run in parallel,
    // and Hub edits are allowed (PLN-002), so the seeded rows are checked as a subset.
    expect(found.addOns).toEqual(
      expect.arrayContaining(['bookings', 'chatbot', 'messaging', 'newsletter', 'storage10']),
    );
    expect(found.packs).toEqual(
      expect.arrayContaining([
        [500, 50_000n],
        [2000, 180_000n],
        [10_000, 800_000n],
      ]),
    );
    // SMS is changed briefly by the P1-02 weight test, so its value is not compared here.
    expect({ ...found.weights, SMS: 1 }).toEqual({
      SMS: 1,
      WHATSAPP_UTILITY: 1,
      WHATSAPP_MARKETING: 2,
      AI_REPLY: 1,
      EMAIL_NEWSLETTER: 0,
    });
    expect(found.presets).toEqual([
      'clinic',
      'construction',
      'generic',
      'hotel',
      'school',
      'services',
      'travel',
    ]);
  });
});

describe('P0-11 dummy business settings (INV-007)', () => {
  it('marks every business value isDummy and has a series per kind', async () => {
    const found = await withTenant(staff, async (tx) => ({
      settings: await tx.setting.findMany({ where: { key: { startsWith: 'business.' } } }),
      series: await tx.invoiceSeries.findMany({ orderBy: { kind: 'asc' } }),
      templates: await tx.messageTemplate.findMany({ where: { siteId: null } }),
    }));
    expect(found.settings.length).toBeGreaterThanOrEqual(5);
    expect(found.settings.every((s) => s.isDummy)).toBe(true);
    expect(found.settings.find((s) => s.key === 'business.gstin')?.value).toBe('DUMMY-GSTIN-0000');
    expect(found.series.map((s) => s.kind)).toEqual(
      expect.arrayContaining(['CREDIT_NOTE', 'INVOICE', 'RECEIPT']),
    );
    expect(found.series.every((s) => s.prefix.length < 16)).toBe(true);
    expect(found.templates.map((t) => t.key)).toEqual(
      expect.arrayContaining(['otp', 'invite', 'password_reset', 'enquiry_alert', 'invoice_email']),
    );
  });
});

describe('P0-11 Owner and internal client (D-021, SEC-001)', () => {
  it('creates an active Owner whose password is an Argon2id hash', async () => {
    const owner = await withTenant(staff, (tx) =>
      tx.staffUser.findUniqueOrThrow({ where: { email } }),
    );
    expect(owner.role).toBe('OWNER');
    expect(owner.status).toBe('ACTIVE');
    expect(owner.passwordHash).toMatch(/^\$argon2id\$/);
    expect(await verify(owner.passwordHash!, password)).toBe(true);
  });

  it('has the internal client with site atiujjwal and no invoices', async () => {
    const client = await withTenant(staff, (tx) =>
      tx.client.findFirstOrThrow({
        where: { legalName: 'atiujjwal (internal)' },
        include: { sites: true, invoices: true, subscriptions: true },
      }),
    );
    expect(client.sites.map((s) => s.slug)).toEqual(['atiujjwal']);
    expect(client.invoices).toHaveLength(0);
    expect(client.subscriptions).toHaveLength(0);
  });
});

describe('P0-11 demo clients (ENV-002)', () => {
  it('has 3 clients each with 20 enquiries, 10 bookings, an issued invoice, a part payment and credit use', async () => {
    const clients = await withTenant(staff, (tx) =>
      tx.client.findMany({
        where: { legalName: { in: demoNames } },
        include: {
          sites: {
            include: {
              enquiries: true,
              bookingServices: { include: { bookings: true } },
              entries: true,
            },
          },
          invoices: true,
          payments: { include: { allocations: true } },
          wallet: { include: { entries: true } },
        },
      }),
    );
    expect(clients).toHaveLength(3);
    for (const c of clients) {
      const site = c.sites[0];
      expect(site.enquiries).toHaveLength(20);
      expect(site.bookingServices.flatMap((s) => s.bookings)).toHaveLength(10);
      expect(site.entries.length).toBeGreaterThan(0);
      const invoice = c.invoices[0];
      expect(c.invoices).toHaveLength(1);
      expect(invoice.number).toMatch(/^WS\/\d\d-\d\d\/\d{4}$/);
      expect(invoice.status).toBe('PARTLY_PAID');
      expect(invoice.isDummy).toBe(true); // INV-007
      expect(c.payments).toHaveLength(1);
      expect(c.payments[0].amountPaise).toBe(invoice.paidPaise);
      expect(invoice.paidPaise).toBeLessThan(invoice.totalPaise);
      // CRD-004: the cached balance equals the ledger.
      const ledger = c.wallet!.entries.reduce((sum, e) => sum + e.amount, 0);
      expect(c.wallet!.includedBalance).toBe(ledger);
      expect(c.wallet!.entries.length).toBeGreaterThan(1);
    }
  });
});

describe('P0-11 audit (SEC-025)', () => {
  it('wrote an audit row for the seeded owner, plans and clients', async () => {
    const rows = await withTenant(staff, (tx) =>
      tx.auditLog.groupBy({
        by: ['action'],
        where: {
          action: { in: ['staff_user.create', 'plan.create', 'client.create', 'invoice.create'] },
        },
      }),
    );
    expect(rows.map((r) => r.action).sort()).toEqual([
      'client.create',
      'invoice.create',
      'plan.create',
      'staff_user.create',
    ]);
  });
});
