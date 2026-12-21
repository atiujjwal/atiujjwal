// P0-11, D-021, ENV-002, Q-057 (1)(8): the internal client and the 3 demo clients with their data.
import { createHash, randomBytes } from 'node:crypto';
import type { Prisma } from '@prisma/client';
import { authContext, withTenant } from '../tenant';
import { auditCreated } from './audit';
import { financialYear } from './settings';

const ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const token = (length: number): string =>
  Array.from(randomBytes(length), (b) => ALPHABET[b % ALPHABET.length]).join('');
const sha256 = (value: string): string => createHash('sha256').update(value).digest('hex');

interface SiteSpec {
  slug: string;
  name: string;
  presetKey: string;
}

/** One site with a fresh API key. The key itself is never stored or shown (SEC-012: only the hash). */
async function createSite(
  tx: Prisma.TransactionClient,
  clientId: string,
  spec: SiteSpec,
): Promise<string> {
  const apiKey = randomBytes(32).toString('hex');
  const site = await tx.site.create({
    data: {
      publicId: `site_${token(8)}`,
      clientId,
      slug: spec.slug,
      name: spec.name,
      presetKey: spec.presetKey,
      status: 'DRAFT',
      apiKeyHash: sha256(apiKey),
      apiKeyPrefix: apiKey.slice(0, 8),
      publicKey: `pk_${randomBytes(16).toString('hex')}`,
      // DB-006 encryption helper does not exist yet; this is a placeholder, not a secret (Q-058).
      revalidateSecretEnc: 'seed-placeholder',
    },
  });
  await auditCreated(tx, 'Site', 'site.create', [site.id], clientId);
  return site.id;
}

/** D-021: the internal client for Ujjwal's own site. No subscription, no invoices. */
export async function seedInternalClient(): Promise<boolean> {
  const legalName = 'atiujjwal (internal)';
  return withTenant(authContext(), async (tx) => {
    if (await tx.client.findFirst({ where: { legalName } })) return false;
    const client = await tx.client.create({
      data: {
        publicId: `cli_${token(8)}`,
        legalName,
        brandName: legalName,
        addressLine1: 'DUMMY ADDRESS',
        city: 'DUMMY',
        stateCode: '09',
        pincode: '000000',
      },
    });
    await auditCreated(tx, 'Client', 'client.create', [client.id], client.id);
    // Preset "services" (Professional services) is my pick for his services home page (Q-058).
    await createSite(tx, client.id, {
      slug: 'atiujjwal',
      name: 'atiujjwal',
      presetKey: 'services',
    });
    return true;
  });
}

const DEMOS = [
  {
    legalName: 'Demo Construction Co',
    city: 'Lucknow',
    stateCode: '09',
    pincode: '226001',
    slug: 'demo-construction',
    presetKey: 'construction',
    collection: 'projects',
  },
  {
    legalName: 'Demo Travels',
    city: 'Jaipur',
    stateCode: '08',
    pincode: '302001',
    slug: 'demo-travels',
    presetKey: 'travel',
    collection: 'tour-packages',
  },
  {
    legalName: 'Demo Clinic',
    city: 'Pune',
    stateCode: '27',
    pincode: '411001',
    slug: 'demo-clinic',
    presetKey: 'clinic',
    collection: 'doctors',
  },
] as const;

const ENQUIRY_STATUSES = ['NEW', 'NEW', 'CONTACTED', 'QUALIFIED', 'WON', 'LOST'] as const;
const BOOKING_STATUSES = ['CONFIRMED', 'PENDING', 'COMPLETED', 'CANCELLED', 'NO_SHOW'] as const;
const DAY = 86_400_000;

/** ENV-002: 3 demo clients, only when SEED_DEMO_DATA=true. Returns how many were created. */
export async function seedDemoClients(ownerId: string, now: Date = new Date()): Promise<number> {
  let created = 0;
  for (const demo of DEMOS) {
    const made = await withTenant(authContext(), async (tx) => {
      if (await tx.client.findFirst({ where: { legalName: demo.legalName } })) return null;
      const client = await tx.client.create({
        data: {
          publicId: `cli_${token(8)}`,
          legalName: demo.legalName,
          brandName: demo.legalName,
          addressLine1: 'DEMO ADDRESS',
          city: demo.city,
          stateCode: demo.stateCode,
          pincode: demo.pincode,
        },
      });
      await auditCreated(tx, 'Client', 'client.create', [client.id], client.id);
      const id = await createSite(tx, client.id, {
        slug: demo.slug,
        name: demo.legalName,
        presetKey: demo.presetKey,
      });

      // Content (placeholder shapes until the P2 schema format): a home page and 3 collection entries.
      const entries = [
        { typeKey: 'home', kind: 'SINGLETON' as const, slug: 'home', title: demo.legalName },
        ...[1, 2, 3].map((n) => ({
          typeKey: demo.collection,
          kind: 'COLLECTION' as const,
          slug: `${demo.collection}-${n}`,
          title: `Demo ${demo.collection} ${n}`,
        })),
      ];
      await tx.contentEntry.createMany({
        data: entries.map((e, i) => ({
          siteId: id,
          typeKey: e.typeKey,
          kind: e.kind,
          slug: e.slug,
          status: 'PUBLISHED' as const,
          data: { title: e.title },
          draftData: { title: e.title },
          sortOrder: i,
          publishedAt: now,
        })),
      });

      await tx.enquiry.createMany({
        data: Array.from({ length: 20 }, (_, i) => ({
          siteId: id,
          source: 'FORM',
          name: `Demo Visitor ${i + 1}`,
          email: `visitor${i + 1}@example.com`,
          phone: `+91900000${String(i + 1).padStart(4, '0')}`,
          data: { message: `Demo enquiry ${i + 1}` },
          status: ENQUIRY_STATUSES[i % ENQUIRY_STATUSES.length],
          consentText: 'DEMO consent text',
          consentAt: now,
          createdAt: new Date(now.getTime() - i * DAY),
        })),
      });

      const service = await tx.bookingService.create({
        data: { siteId: id, key: 'consultation', name: 'Consultation', durationMin: 30 },
      });
      await tx.booking.createMany({
        data: Array.from({ length: 10 }, (_, i) => {
          const start = new Date(
            Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() + i + 1, 10),
          );
          return {
            publicRef: `BK-${token(5)}`,
            siteId: id,
            serviceId: service.id,
            slotStart: start,
            slotEnd: new Date(start.getTime() + 30 * 60_000),
            status: BOOKING_STATUSES[i % BOOKING_STATUSES.length],
            name: `Demo Visitor ${i + 1}`,
            phone: `+91900000${String(i + 1).padStart(4, '0')}`,
            data: {},
            manageTokenHash: sha256(randomBytes(16).toString('hex')),
            source: 'MANUAL',
            consentText: 'DEMO consent text',
            consentAt: now,
          };
        }),
      });
      return { clientId: client.id, siteId: id };
    });
    if (!made) continue;
    await seedDemoBilling(made.clientId, made.siteId, demo, ownerId, now);
    created += 1;
  }
  return created;
}

async function seedDemoBilling(
  clientId: string,
  siteId: string,
  demo: (typeof DEMOS)[number],
  ownerId: string,
  now: Date,
): Promise<void> {
  const y = now.getUTCFullYear();
  const m = now.getUTCMonth();
  const { fy } = financialYear(now);
  const today = new Date(Date.UTC(y, m, now.getUTCDate()));
  const periodStart = new Date(Date.UTC(y, m, 1));
  const periodEnd = new Date(Date.UTC(y, m + 1, 0));
  const renewal = new Date(Date.UTC(y, m + 1, 1));

  await withTenant(authContext(), async (tx) => {
    const growth = await tx.planVersion.findFirstOrThrow({
      where: { plan: { key: 'growth' }, version: 1 },
    });
    const sub = await tx.subscription.create({
      data: {
        clientId,
        planVersionId: growth.id,
        cycle: 'MONTHLY',
        startDate: periodStart,
        currentPeriodStart: periodStart,
        currentPeriodEnd: periodEnd,
        nextRenewalDate: renewal,
      },
    });
    await tx.subscriptionSite.create({ data: { subscriptionId: sub.id, siteId } });
    await auditCreated(tx, 'Subscription', 'subscription.create', [sub.id], clientId);

    // Invoice number comes from the series (INV-001); issued and not paid in full, so the part payment shows.
    const invoiceSeries = await tx.invoiceSeries.update({
      where: { financialYear_kind: { financialYear: fy, kind: 'INVOICE' } },
      data: { nextNumber: { increment: 1 } },
    });
    const receiptSeries = await tx.invoiceSeries.update({
      where: { financialYear_kind: { financialYear: fy, kind: 'RECEIPT' } },
      data: { nextNumber: { increment: 1 } },
    });
    const pad = (n: number): string => String(n - 1).padStart(4, '0');
    const total = growth.monthlyPaise;
    const part = 100_000n; // ₹1,000 part payment

    const invoice = await tx.invoice.create({
      data: {
        clientId,
        subscriptionId: sub.id,
        number: `${invoiceSeries.prefix}${pad(invoiceSeries.nextNumber)}`,
        financialYear: fy,
        status: 'PARTLY_PAID',
        issueDate: today,
        dueDate: new Date(today.getTime() + 15 * DAY),
        periodStart,
        periodEnd,
        supplierSnapshot: { legalName: 'DUMMY BUSINESS NAME', isDummy: true },
        buyerSnapshot: { legalName: demo.legalName, stateCode: demo.stateCode },
        placeOfSupply: demo.stateCode,
        gstEnabled: false,
        isDummy: true, // INV-007: business settings are still dummy
        subtotalPaise: total,
        totalPaise: total,
        paidPaise: part,
        createdById: ownerId,
        lines: {
          create: {
            clientId,
            type: 'SUBSCRIPTION',
            description: 'Growth plan, monthly',
            quantity: 1,
            unitPaise: total,
            taxablePaise: total,
            totalPaise: total,
            siteId,
          },
        },
      },
    });
    await auditCreated(tx, 'Invoice', 'invoice.create', [invoice.id], clientId);

    const payment = await tx.payment.create({
      data: {
        clientId,
        receiptNumber: `${receiptSeries.prefix}${pad(receiptSeries.nextNumber)}`,
        amountPaise: part,
        receivedOn: today,
        mode: 'UPI',
        reference: 'DEMO',
        recordedById: ownerId,
        allocations: { create: { clientId, invoiceId: invoice.id, amountPaise: part } },
      },
    });
    await auditCreated(tx, 'Payment', 'payment.create', [payment.id], clientId);

    // Wallet: the plan's monthly credits granted, then 8 messages spent (CRD-001, CRD-004).
    const uses = [
      'SMS',
      'SMS',
      'SMS',
      'SMS',
      'WHATSAPP_UTILITY',
      'WHATSAPP_UTILITY',
      'AI_REPLY',
      'AI_REPLY',
    ] as const;
    await tx.creditWallet.create({
      data: {
        clientId,
        includedBalance: growth.includedCredits - uses.length,
        cycleResetAt: renewal,
      },
    });
    await tx.creditLedgerEntry.create({
      data: {
        clientId,
        type: 'GRANT',
        bucket: 'INCLUDED',
        amount: growth.includedCredits,
        balanceAfter: growth.includedCredits,
        note: 'DEMO monthly credits',
      },
    });
    let balance = growth.includedCredits;
    for (const [i, feature] of uses.entries()) {
      balance -= 1;
      await tx.creditLedgerEntry.create({
        data: {
          clientId,
          type: 'CONSUME',
          bucket: 'INCLUDED',
          amount: -1,
          balanceAfter: balance,
          siteId,
          feature,
          referenceType: 'MESSAGE_LOG',
          referenceId: `demo-${demo.slug}-${i}`,
        },
      });
    }
    await auditCreated(tx, 'CreditWallet', 'credit_wallet.create', [clientId], clientId);
  });
}
