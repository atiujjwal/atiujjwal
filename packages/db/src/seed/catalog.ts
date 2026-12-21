// P0-11 / 01 section 11, Q-057: plans, add-ons, credit packs, credit weights, industry presets.
// Prices are SPEC-18 (proposed) in integer paise (CLAUDE.md); Hub edits them later (PLN-001).
import { withTenant, authContext } from '../tenant';
import { auditCreated } from './audit';

const rupees = (n: number): bigint => BigInt(n) * 100n;

const PLANS = [
  {
    key: 'essential',
    name: 'Essential',
    sortOrder: 1,
    monthly: 1499,
    yearly: 14990,
    features: {
      blog: false,
      bookings: false,
      messaging: false,
      chatbot: false,
      footerCreditRemovable: false,
    },
    limits: { users: 3, storageGb: 2, monthlyEmails: 0 },
    includedCredits: 100,
    supportLevel: 'BASIC',
  },
  {
    key: 'growth',
    name: 'Growth',
    sortOrder: 2,
    monthly: 2999,
    yearly: 29990,
    features: {
      blog: true,
      bookings: true,
      messaging: true,
      chatbot: false,
      footerCreditRemovable: false,
    },
    limits: { users: 5, storageGb: 10, monthlyEmails: 5000 },
    includedCredits: 500,
    supportLevel: 'GROWTH',
  },
  {
    key: 'pro',
    name: 'Pro',
    sortOrder: 3,
    monthly: 5999,
    yearly: 59990,
    features: {
      blog: true,
      bookings: true,
      messaging: true,
      chatbot: true,
      footerCreditRemovable: true,
    },
    limits: { users: 10, storageGb: 25, monthlyEmails: 20000 },
    includedCredits: 2000,
    supportLevel: 'PRO',
  },
] as const;

// Yearly add-on price = 10 x monthly, like the plans ("2 months free"), Q-057 (2).
const ADD_ONS = [
  { key: 'chatbot', name: 'AI chatbot', monthly: 1499, features: { chatbot: true }, limits: {} },
  { key: 'bookings', name: 'Bookings', monthly: 799, features: { bookings: true }, limits: {} },
  {
    key: 'newsletter',
    name: 'Blog + newsletter',
    monthly: 499,
    features: { blog: true, newsletter: true },
    limits: {},
  },
  {
    key: 'messaging',
    name: 'SMS + WhatsApp alerts',
    monthly: 499,
    features: { messaging: true },
    limits: {},
  },
  {
    key: 'storage10',
    name: 'Extra 10 GB storage',
    monthly: 299,
    features: {},
    limits: { storageGb: 10 },
  },
] as const;

const CREDIT_PACKS = [
  { credits: 500, price: 500 },
  { credits: 2000, price: 1800 },
  { credits: 10000, price: 8000 },
] as const;

// SPEC-18 default weights (CRD-002).
const CREDIT_WEIGHTS = [
  { feature: 'SMS', weight: 1 },
  { feature: 'WHATSAPP_UTILITY', weight: 1 },
  { feature: 'WHATSAPP_MARKETING', weight: 2 },
  { feature: 'AI_REPLY', weight: 1 },
  { feature: 'EMAIL_NEWSLETTER', weight: 0 },
] as const;

// SPEC-06 table. schema and seedContent wait for the P2 content-schema format (Q-057 (3)).
export const PRESETS = [
  {
    key: 'construction',
    name: 'Construction and infrastructure',
    addOnHints: ['enquiries', 'whatsapp', 'chatbot'],
  },
  { key: 'travel', name: 'Tours and travel', addOnHints: ['bookings', 'chatbot', 'whatsapp'] },
  { key: 'clinic', name: 'Hospital and clinic', addOnHints: ['appointments', 'sms', 'chatbot'] },
  { key: 'school', name: 'School and coaching', addOnHints: ['enquiries', 'sms', 'newsletter'] },
  { key: 'hotel', name: 'Hotel and restaurant', addOnHints: ['bookings', 'whatsapp'] },
  {
    key: 'services',
    name: 'Professional services',
    addOnHints: ['bookings', 'blog', 'newsletter'],
  },
  { key: 'generic', name: 'Generic business', addOnHints: ['enquiries'] },
] as const;

/** Adds what is missing and changes nothing that exists, so Hub edits survive a re-seed. */
export async function seedCatalog(): Promise<number> {
  return withTenant(authContext(), async (tx) => {
    let created = 0;

    for (const p of PLANS) {
      if (await tx.plan.findUnique({ where: { key: p.key } })) continue;
      const plan = await tx.plan.create({
        data: { key: p.key, name: p.name, sortOrder: p.sortOrder },
      });
      const version = await tx.planVersion.create({
        data: {
          planId: plan.id,
          version: 1,
          monthlyPaise: rupees(p.monthly),
          yearlyPaise: rupees(p.yearly),
          setupFeePaise: 0n,
          features: p.features,
          limits: p.limits,
          includedCredits: p.includedCredits,
          creditRollover: false,
          purchasedCreditsExpireDays: null,
          supportLevel: p.supportLevel,
          graceDays: 15,
        },
      });
      await auditCreated(tx, 'Plan', 'plan.create', [plan.id]);
      await auditCreated(tx, 'PlanVersion', 'plan_version.create', [version.id]);
      created += 1;
    }

    for (const a of ADD_ONS) {
      if (await tx.addOn.findUnique({ where: { key: a.key } })) continue;
      const row = await tx.addOn.create({
        data: {
          key: a.key,
          name: a.name,
          monthlyPaise: rupees(a.monthly),
          yearlyPaise: rupees(a.monthly * 10),
          grantsFeatures: a.features,
          grantsLimits: a.limits,
        },
      });
      await auditCreated(tx, 'AddOn', 'add_on.create', [row.id]);
      created += 1;
    }

    if ((await tx.creditPack.count()) === 0) {
      for (const c of CREDIT_PACKS) {
        const row = await tx.creditPack.create({
          data: { credits: c.credits, pricePaise: rupees(c.price) },
        });
        await auditCreated(tx, 'CreditPack', 'credit_pack.create', [row.id]);
        created += 1;
      }
    }

    for (const w of CREDIT_WEIGHTS) {
      if (await tx.creditWeight.findUnique({ where: { feature: w.feature } })) continue;
      await tx.creditWeight.create({ data: w });
      await auditCreated(tx, 'CreditWeight', 'credit_weight.create', [w.feature]);
      created += 1;
    }

    for (const p of PRESETS) {
      if (await tx.industryPreset.findUnique({ where: { key: p.key } })) continue;
      await tx.industryPreset.create({
        data: {
          key: p.key,
          name: p.name,
          schema: {},
          seedContent: {},
          addOnHints: [...p.addOnHints],
        },
      });
      await auditCreated(tx, 'IndustryPreset', 'industry_preset.create', [p.key]);
      created += 1;
    }

    return created;
  });
}
