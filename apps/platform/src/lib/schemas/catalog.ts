// P1-02 (PLN-001, PLN-002, CRD-002; screen 3.7): one schema per catalogue form, shared by the forms and the
// server actions. Amounts are typed in rupees and become integer paise (CLAUDE.md). No server-only imports.
import { z } from 'zod';

/** PLN-001 lists these limits. A blank limit is left out of the stored JSON (never a made-up default). */
export const LIMIT_KEYS = ['sites', 'users', 'storageGb', 'monthlyEmails', 'forms', 'collections'] as const;
export const LIMIT_LABEL: Record<(typeof LIMIT_KEYS)[number], string> = {
  sites: 'Sites',
  users: 'Client users',
  storageGb: 'Storage (GB)',
  monthlyEmails: 'Monthly emails',
  forms: 'Forms',
  collections: 'Collections',
};

/** Feature flags already used by the seeded plans and add-ons (01 section 7 comments). */
export const FEATURE_KEYS = [
  'blog',
  'newsletter',
  'bookings',
  'messaging',
  'chatbot',
  'footerCreditRemovable',
] as const;
export const FEATURE_LABEL: Record<(typeof FEATURE_KEYS)[number], string> = {
  blog: 'Blog',
  newsletter: 'Newsletter',
  bookings: 'Bookings',
  messaging: 'SMS and WhatsApp alerts',
  chatbot: 'AI chatbot',
  footerCreditRemovable: '"Website by" credit removable',
};

export const PLAN_STATUSES = ['ACTIVE', 'HIDDEN', 'RETIRED'] as const;
export const SUPPORT_LEVELS = ['BASIC', 'GROWTH', 'PRO'] as const;
export const CREDIT_FEATURES = [
  'SMS',
  'WHATSAPP_UTILITY',
  'WHATSAPP_MARKETING',
  'AI_REPLY',
  'EMAIL_NEWSLETTER',
] as const;
export const CREDIT_FEATURE_LABEL: Record<(typeof CREDIT_FEATURES)[number], string> = {
  SMS: 'SMS sent',
  WHATSAPP_UTILITY: 'WhatsApp utility message',
  WHATSAPP_MARKETING: 'WhatsApp marketing message',
  AI_REPLY: 'AI chatbot reply',
  EMAIL_NEWSLETTER: 'Newsletter email',
};

/** "1499" or "1499.50" -> paise. At most 2 decimals; the cap keeps the total inside a database BigInt. */
export function rupeesToPaise(text: string): bigint {
  const [whole = '0', cents = ''] = text.split('.');
  return BigInt(whole) * 100n + BigInt(cents.padEnd(2, '0') || '0');
}

const rupees = (label: string) =>
  z
    .string()
    .trim()
    .regex(/^\d{1,9}(\.\d{1,2})?$/, `Enter ${label} in rupees, like 1499 or 1499.50`)
    .transform(rupeesToPaise);

const whole = (label: string, digits = 9) =>
  z
    .string()
    .trim()
    .regex(new RegExp(`^\\d{1,${digits}}$`), `Enter ${label} as a whole number`)
    .transform(Number);

const optionalWhole = (digits = 9) =>
  z
    .string()
    .trim()
    .regex(new RegExp(`^\\d{0,${digits}}$`), 'Enter a whole number or leave it empty')
    .transform((v) => (v === '' ? undefined : Number(v)));

const text = (label: string, max = 80) => z.string().trim().min(1, `Enter ${label}`).max(max);

const features = z.object(
  Object.fromEntries(FEATURE_KEYS.map((k) => [k, z.boolean()])) as Record<
    (typeof FEATURE_KEYS)[number],
    z.ZodBoolean
  >,
);
const limits = z.object(
  Object.fromEntries(LIMIT_KEYS.map((k) => [k, optionalWhole()])) as Record<
    (typeof LIMIT_KEYS)[number],
    ReturnType<typeof optionalWhole>
  >,
);

/** PLN-001: what one plan version holds, plus the plan's own name and status. */
export const planSchema = z.object({
  name: text('the plan name'),
  status: z.enum(PLAN_STATUSES),
  monthly: rupees('the monthly price'),
  yearly: rupees('the yearly price'),
  setupFee: rupees('the setup fee'),
  features,
  limits,
  includedCredits: whole('the included credits'),
  creditRollover: z.boolean(),
  // Blank = purchased credits never expire (schema: null).
  purchasedCreditsExpireDays: optionalWhole(5),
  supportLevel: z.enum(SUPPORT_LEVELS),
  graceDays: whole('the grace days', 3),
});
export type PlanInput = z.output<typeof planSchema>;

/** PLN-002. The key is set once, when the add-on is created. */
export const addOnSchema = z.object({
  key: z
    .string()
    .trim()
    .regex(/^[a-z0-9]+(-[a-z0-9]+)*$/, 'Use lowercase letters, numbers and hyphens')
    .max(40),
  name: text('the add-on name'),
  monthly: rupees('the monthly price'),
  yearly: rupees('the yearly price'),
  features,
  limits,
  isActive: z.boolean(),
});
export type AddOnInput = z.output<typeof addOnSchema>;

export const creditPackSchema = z.object({
  credits: whole('the credits').refine((n) => n >= 1, 'Enter at least 1 credit'),
  price: rupees('the price'),
  isActive: z.boolean(),
});
export type CreditPackInput = z.output<typeof creditPackSchema>;

/** CRD-002: 0 is allowed (newsletter email is 0 in SPEC-18). */
export const creditWeightSchema = z.object({
  feature: z.enum(CREDIT_FEATURES),
  weight: whole('the weight', 4),
});
export type CreditWeightInput = z.output<typeof creditWeightSchema>;
