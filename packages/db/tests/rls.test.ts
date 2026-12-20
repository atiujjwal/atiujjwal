import { randomBytes, randomUUID } from 'node:crypto';
import { PrismaClient } from '@prisma/client';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { disconnect, withTenant, type Prisma, type TenantContext } from '../src/index';

const url = process.env.TEST_DATABASE_URL;
const ownerUrl = process.env.DIRECT_URL;
if (!url || !ownerUrl) throw new Error('TEST_DATABASE_URL and DIRECT_URL must be set');
process.env.DATABASE_URL = url;

// The owner connection only lists the tables and removes the test rows (D-046).
const owner = new PrismaClient({ datasourceUrl: ownerUrl });
const staff: TenantContext = { siteIds: [], clientId: null, isStaff: true };

const listed = await owner.$queryRaw<{ name: string }[]>`
  SELECT c.relname::text AS name FROM pg_class c
  WHERE c.relnamespace = 'public'::regnamespace AND c.relkind IN ('r', 'p') AND c.relrowsecurity
  ORDER BY 1`;
const tables = listed.map((row) => row.name);

const run = randomBytes(6).toString('hex');
const day = new Date('2026-01-01');
let actorA: TenantContext;
/** One row per table that client A must not reach, as jsonb text. Kept in creation order. */
const targets = new Map<string, string>();
const created: { table: string; row: string }[] = [];

async function remember(tx: Prisma.TransactionClient, table: string, where: string, value: string) {
  const [found] = await tx.$queryRawUnsafe<{ row: string }[]>(
    `SELECT to_jsonb(t)::text AS row FROM "${table}" t WHERE ${where} LIMIT 1`,
    value,
  );
  if (!found) throw new Error(`No fixture row in ${table}`);
  targets.set(table, found.row);
  created.push({ table, row: found.row });
}

async function seed(tx: Prisma.TransactionClient) {
  const add = async (table: string, row: Promise<object>, column = 'id') => {
    const data = (await row) as Record<string, unknown>;
    await remember(tx, table, `t."${column}"::text = $1`, String(data[column]));
    return data;
  };
  const client = (name: string) => ({
    publicId: `cli_${name}_${run}`,
    legalName: name,
    brandName: name,
    addressLine1: 'x',
    city: 'x',
    stateCode: '09',
    pincode: '000000',
  });
  const site = (name: string, clientId: string) => ({
    publicId: `site_${name}_${run}`,
    clientId,
    slug: `rls-${name}-${run}`,
    name,
    presetKey: 'generic',
    apiKeyHash: 'x',
    apiKeyPrefix: 'x',
    publicKey: `pk_${name}_${run}`,
    revalidateSecretEnc: 'x',
  });

  const clientA = await tx.client.create({ data: client('a') });
  created.push(...(await rowsOf(tx, 'clients', clientA.id)));
  const siteA = await tx.site.create({ data: site('a', clientA.id) });
  created.push(...(await rowsOf(tx, 'sites', siteA.id)));
  actorA = { siteIds: [siteA.id], clientId: clientA.id, isStaff: false };

  const clientId = (await add('clients', tx.client.create({ data: client('b') })))['id'] as string;
  const siteId = (await add('sites', tx.site.create({ data: site('b', clientId) })))[
    'id'
  ] as string;
  const email = `rls-${run}@example.test`;
  const bySite = { siteId };
  const byClient = { clientId };

  const user = await tx.clientUser.create({ data: { ...byClient, name: 'b', email } });
  await remember(tx, 'client_users', 't.id::text = $1', user.id);
  await add(
    'site_memberships',
    tx.siteMembership.create({ data: { ...bySite, userId: user.id, role: 'EDITOR' } }),
    'userId',
  );
  await add('contacts', tx.contact.create({ data: { ...byClient, name: 'b', kind: 'PRIMARY' } }));
  const staffUser = await tx.staffUser.create({ data: { name: 'b', email, role: 'DEVELOPER' } });
  await remember(tx, 'staff_users', 't.id::text = $1', staffUser.id);
  await add(
    'staff_site_scopes',
    tx.staffSiteScope.create({ data: { ...bySite, staffId: staffUser.id } }),
    'staffId',
  );

  await add(
    'site_settings',
    tx.siteSettings.create({ data: { ...bySite, draft: {}, published: {} } }),
    'siteId',
  );
  await add(
    'domains',
    tx.domain.create({ data: { ...bySite, hostname: `${run}.example.test`, kind: 'CUSTOM' } }),
  );
  await add(
    'deployments',
    tx.deployment.create({ data: { ...bySite, vercelDeploymentId: run, status: 'READY' } }),
  );
  await add('provision_steps', tx.provisionStep.create({ data: { ...bySite, step: 'RECORDS' } }));
  await add(
    'content_schemas',
    tx.contentSchema.create({ data: { ...bySite, version: 1, definition: {} } }),
  );
  const entry = await add(
    'content_entries',
    tx.contentEntry.create({
      data: { ...bySite, typeKey: 'home', kind: 'SINGLETON', slug: 'home', draftData: {} },
    }),
  );
  const entryId = entry['id'] as string;
  await add(
    'content_versions',
    tx.contentVersion.create({ data: { ...bySite, entryId, version: 1, data: {} } }),
  );
  await add(
    'menus',
    tx.menu.create({ data: { ...bySite, key: 'header', items: [], draftItems: [] } }),
  );
  const media = await add(
    'media',
    tx.media.create({
      data: { ...bySite, path: run, fileName: 'x', mime: 'image/png', sizeBytes: 1 },
    }),
  );
  await add(
    'media_usages',
    tx.mediaUsage.create({ data: { ...bySite, entryId, mediaId: media['id'] as string } }),
    'mediaId',
  );
  await add('redirects', tx.redirect.create({ data: { ...bySite, fromPath: '/a', toPath: '/b' } }));
  const form = await add(
    'forms',
    tx.form.create({
      data: { ...bySite, key: 'contact', name: 'x', fields: [], consentText: 'x', recipients: {} },
    }),
  );
  const enquiry = await add(
    'enquiries',
    tx.enquiry.create({
      data: {
        ...bySite,
        formId: form['id'] as string,
        source: 'FORM',
        data: {},
        consentText: 'x',
        consentAt: day,
      },
    }),
  );
  await add(
    'enquiry_notes',
    tx.enquiryNote.create({
      data: { ...bySite, enquiryId: enquiry['id'] as string, authorId: user.id, body: 'x' },
    }),
  );
  const service = await add(
    'booking_services',
    tx.bookingService.create({ data: { ...bySite, key: 'x', name: 'x', durationMin: 30 } }),
  );
  const serviceId = service['id'] as string;
  await add(
    'availability',
    tx.availability.create({
      data: { ...bySite, serviceId, weekday: 1, startTime: '09:00', endTime: '10:00' },
    }),
  );
  await add('blackout_dates', tx.blackoutDate.create({ data: { ...bySite, date: day } }));
  await add(
    'bookings',
    tx.booking.create({
      data: {
        ...bySite,
        serviceId,
        publicRef: `BK-${run}`,
        slotStart: day,
        slotEnd: day,
        status: 'CONFIRMED',
        name: 'x',
        phone: 'x',
        data: {},
        manageTokenHash: run,
        source: 'MANUAL',
        consentText: 'x',
        consentAt: day,
      },
    }),
  );
  const subscriber = await add(
    'subscribers',
    tx.subscriber.create({
      data: { ...bySite, email, source: 'MANUAL', consentText: 'x', consentAt: day },
    }),
  );
  const campaign = await add(
    'campaigns',
    tx.campaign.create({
      data: { ...bySite, subject: 'x', bodyJson: {}, bodyHtml: 'x', createdById: user.id },
    }),
  );
  await add(
    'campaign_sends',
    tx.campaignSend.create({
      data: {
        ...bySite,
        campaignId: campaign['id'] as string,
        subscriberId: subscriber['id'] as string,
      },
    }),
  );
  await add(
    'chatbot_configs',
    tx.chatbotConfig.create({ data: { ...bySite, greeting: 'x' } }),
    'siteId',
  );
  await add(
    'knowledge_chunks',
    tx.knowledgeChunk.create({
      data: {
        ...bySite,
        sourceType: 'QA',
        sourceId: 'x',
        text: 'x',
        tokenCount: 1,
        contentHash: 'x',
      },
    }),
  );
  const conversation = await add(
    'chat_conversations',
    tx.chatConversation.create({ data: { ...bySite, visitorId: 'x' } }),
  );
  await add(
    'chat_messages',
    tx.chatMessage.create({
      data: { ...bySite, conversationId: conversation['id'] as string, role: 'BOT', text: 'x' },
    }),
  );
  await add(
    'alert_rules',
    tx.alertRule.create({
      data: { ...bySite, event: 'CHAT_LEAD', channel: 'EMAIL', recipients: {} },
    }),
  );
  await add(
    'message_templates',
    tx.messageTemplate.create({ data: { ...bySite, key: run, channel: 'EMAIL', body: 'x' } }),
  );
  await add(
    'message_logs',
    tx.messageLog.create({
      data: { ...bySite, channel: 'EMAIL', driver: 'mock', recipient: email, payload: {} },
    }),
  );
  await add(
    'opt_outs',
    tx.optOut.create({ data: { ...bySite, channel: 'SMS', address: run } }),
    'address',
  );

  const plan = await add('plans', tx.plan.create({ data: { key: run, name: 'x' } }));
  const planVersion = await add(
    'plan_versions',
    tx.planVersion.create({
      data: {
        planId: plan['id'] as string,
        version: 1,
        monthlyPaise: 1,
        yearlyPaise: 1,
        features: {},
        limits: {},
        includedCredits: 0,
        supportLevel: 'BASIC',
      },
    }),
  );
  const addOn = await add(
    'add_ons',
    tx.addOn.create({
      data: { key: run, name: 'x', monthlyPaise: 1, yearlyPaise: 1, grantsFeatures: {} },
    }),
  );
  await add('credit_packs', tx.creditPack.create({ data: { credits: 1, pricePaise: 1 } }));
  // The primary key is an enum, so a seeded database already has the rows: use one and keep it.
  const existing = await tx.creditWeight.findFirst();
  const weight = existing ?? (await tx.creditWeight.create({ data: { feature: 'SMS' } }));
  await remember(tx, 'credit_weights', 't.feature::text = $1', weight.feature);
  if (existing) created.pop();

  const subscription = await add(
    'subscriptions',
    tx.subscription.create({
      data: {
        ...byClient,
        planVersionId: planVersion['id'] as string,
        cycle: 'MONTHLY',
        startDate: day,
        currentPeriodStart: day,
        currentPeriodEnd: day,
        nextRenewalDate: day,
      },
    }),
  );
  const subscriptionId = subscription['id'] as string;
  await add(
    'subscription_items',
    tx.subscriptionItem.create({
      data: { ...byClient, subscriptionId, addOnId: addOn['id'] as string },
    }),
  );
  await add(
    'subscription_sites',
    tx.subscriptionSite.create({ data: { ...bySite, subscriptionId } }),
    'subscriptionId',
  );
  const invoice = await add('invoices', tx.invoice.create({ data: byClient }));
  const invoiceId = invoice['id'] as string;
  await add(
    'invoice_lines',
    tx.invoiceLine.create({
      data: {
        ...byClient,
        invoiceId,
        type: 'OTHER',
        description: 'x',
        quantity: 1,
        unitPaise: 1,
        taxablePaise: 1,
        totalPaise: 1,
      },
    }),
  );
  await add(
    'credit_notes',
    tx.creditNote.create({
      data: {
        ...byClient,
        invoiceId,
        number: run,
        issueDate: day,
        reason: 'x',
        lines: [],
        totalPaise: 1,
        createdById: staffUser.id,
      },
    }),
  );
  const payment = await add(
    'payments',
    tx.payment.create({
      data: {
        ...byClient,
        receiptNumber: run,
        amountPaise: 1,
        receivedOn: day,
        mode: 'UPI',
        recordedById: staffUser.id,
      },
    }),
  );
  await add(
    'payment_allocations',
    tx.paymentAllocation.create({
      data: { ...byClient, invoiceId, paymentId: payment['id'] as string, amountPaise: 1 },
    }),
    'paymentId',
  );
  await add('credit_wallets', tx.creditWallet.create({ data: byClient }), 'clientId');
  await add(
    'credit_ledger_entries',
    tx.creditLedgerEntry.create({
      data: { ...byClient, type: 'GRANT', bucket: 'INCLUDED', amount: 1, balanceAfter: 1 },
    }),
  );
  const ticket = await add(
    'support_tickets',
    tx.supportTicket.create({
      data: {
        ...byClient,
        subject: 'x',
        category: 'OTHER',
        createdByType: 'STAFF',
        createdById: staffUser.id,
      },
    }),
  );
  await add(
    'ticket_messages',
    tx.ticketMessage.create({
      data: {
        ...byClient,
        ticketId: ticket['id'] as string,
        authorType: 'STAFF',
        authorId: staffUser.id,
        body: 'x',
      },
    }),
  );

  const product = await add(
    'products',
    tx.product.create({ data: { key: run, name: 'x', plans: [] } }),
  );
  const productId = product['id'] as string;
  const licence = await add(
    'product_licences',
    tx.productLicence.create({
      data: {
        ...byClient,
        productId,
        externalTenantId: run,
        planKey: 'x',
        status: 'TRIAL',
        features: {},
        limits: {},
        validUntil: day,
      },
    }),
  );
  await add(
    'integration_keys',
    tx.integrationKey.create({ data: { productId, keyHash: run, keyPrefix: 'x', label: 'x' } }),
  );
  await add(
    'usage_reports',
    tx.usageReport.create({
      data: {
        productId,
        licenceId: licence['id'] as string,
        metric: 'rooms',
        value: 1,
        periodStart: day,
        idempotencyKey: run,
      },
    }),
  );
  await add('jobs', tx.job.create({ data: { type: 'revalidate', payload: {} } }));
  await add(
    'webhook_deliveries',
    tx.webhookDelivery.create({
      data: { target: 'PRODUCT', url: 'http://x.test', event: 'x', body: {} },
    }),
  );
  await add('settings', tx.setting.create({ data: { key: `rls.${run}`, value: true } }), 'key');
  await add(
    'industry_presets',
    tx.industryPreset.create({
      data: { key: run, name: 'x', schema: {}, seedContent: {}, addOnHints: [] },
    }),
    'key',
  );
  await add(
    'invoice_series',
    tx.invoiceSeries.create({ data: { financialYear: run, kind: 'INVOICE', prefix: 'x' } }),
  );
  await add(
    'audit_logs',
    tx.auditLog.create({
      data: {
        ...byClient,
        ...bySite,
        actorType: 'SYSTEM',
        action: 'test.rls',
        entityType: 'x',
        entityId: randomUUID(),
      },
    }),
  );
}

async function rowsOf(tx: Prisma.TransactionClient, table: string, id: string) {
  const rows = await tx.$queryRawUnsafe<{ row: string }[]>(
    `SELECT to_jsonb(t)::text AS row FROM "${table}" t WHERE t.id::text = $1`,
    id,
  );
  return rows.map(({ row }) => ({ table, row }));
}

const match = (table: string) => `"${table}" t WHERE to_jsonb(t) = $1::jsonb`;

function target(table: string): string {
  const row = targets.get(table);
  if (!row) throw new Error(`${table} has Row Level Security but no case in this suite`);
  return row;
}

function countAs(ctx: TenantContext, table: string) {
  return withTenant(ctx, async (tx) => {
    const [result] = await tx.$queryRawUnsafe<{ n: number }[]>(
      `SELECT count(*)::int AS n FROM ${match(table)}`,
      target(table),
    );
    return result?.n;
  });
}

/** Rows affected. "permission denied" (append-only tables) counts as none (D-046). */
async function writeAs(ctx: TenantContext, sql: string, row: string): Promise<number> {
  try {
    return await withTenant(ctx, (tx) => tx.$executeRawUnsafe(sql, row));
  } catch (error) {
    if (/permission denied/.test(String(error))) return 0;
    throw error;
  }
}

async function firstColumn(table: string): Promise<string> {
  const [column] = await owner.$queryRaw<{ name: string }[]>`
    SELECT column_name::text AS name FROM information_schema.columns
    WHERE table_schema = 'public' AND table_name = ${table}
    ORDER BY ordinal_position LIMIT 1`;
  return column.name;
}

beforeAll(async () => {
  await withTenant(staff, seed);
}, 60_000);

afterAll(async () => {
  for (const { table, row } of [...created].reverse()) {
    await owner.$executeRawUnsafe(`DELETE FROM ${match(table)}`, row);
  }
  await owner.$disconnect();
  await disconnect();
}, 60_000);

describe('T-P0-07 RLS: client A against client B rows (SEC-011)', () => {
  it('covers every table that has Row Level Security', () => {
    expect([...targets.keys()].sort()).toEqual(tables);
  });

  describe.each(tables)('%s', (table) => {
    it('has a row that staff can see', async () => {
      expect(await countAs(staff, table)).toBe(1);
    });

    it('select returns zero rows', async () => {
      expect(await countAs(actorA, table)).toBe(0);
    });

    it('insert is rejected', async () => {
      const sql = `INSERT INTO "${table}" SELECT * FROM jsonb_populate_record(NULL::"${table}", $1::jsonb)`;
      await expect(
        withTenant(actorA, (tx) => tx.$executeRawUnsafe(sql, target(table))),
      ).rejects.toThrow(/row-level security/);
    });

    it('update affects zero rows', async () => {
      const column = await firstColumn(table);
      const sql = `UPDATE "${table}" t SET "${column}" = t."${column}" WHERE to_jsonb(t) = $1::jsonb`;
      expect(await writeAs(actorA, sql, target(table))).toBe(0);
    });

    it('delete affects zero rows', async () => {
      expect(await writeAs(actorA, `DELETE FROM ${match(table)}`, target(table))).toBe(0);
      expect(await countAs(staff, table)).toBe(1);
    });
  });
});

describe('T-P0-07 platform message templates (SEC-011, D-043)', () => {
  let id: string;

  beforeAll(async () => {
    const row = await withTenant(staff, (tx) =>
      tx.messageTemplate.create({ data: { key: `p-${run}`, channel: 'SMS', body: 'x' } }),
    );
    id = row.id;
  });

  afterAll(async () => {
    await withTenant(staff, (tx) => tx.messageTemplate.deleteMany({ where: { id } }));
  });

  it('are readable by a client', async () => {
    const found = await withTenant(actorA, (tx) => tx.messageTemplate.count({ where: { id } }));
    expect(found).toBe(1);
  });

  it('cannot be moved to the client site or deleted by a client', async () => {
    const moved = await withTenant(actorA, (tx) =>
      tx.messageTemplate.updateMany({ where: { id }, data: { siteId: actorA.siteIds[0] } }),
    );
    const deleted = await withTenant(actorA, (tx) =>
      tx.messageTemplate.deleteMany({ where: { id } }),
    );
    expect([moved.count, deleted.count]).toEqual([0, 0]);
  });
});
