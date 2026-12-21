// P0-11, INV-007, Q-057 (4)(5)(6): dummy business settings, invoice series, platform message templates.
import { withTenant, authContext } from '../tenant';
import { auditCreated } from './audit';

// INV-007: obvious dummy values until Ujjwal enters real details; isDummy is cleared only on edit.
const DUMMY_SETTINGS = {
  'business.legalName': 'DUMMY BUSINESS NAME',
  'business.gstin': 'DUMMY-GSTIN-0000',
  'business.address': 'DUMMY ADDRESS',
  'business.bankAccount': 'DUMMY',
  'business.upi': 'DUMMY',
} as const;

/** Financial year starts 1 April (Indian GST). Returns "2026-27" style and the 2-digit prefix part. */
export function financialYear(date: Date): { fy: string; short: string } {
  const month = date.getUTCMonth(); // 0 = Jan
  const start = month >= 3 ? date.getUTCFullYear() : date.getUTCFullYear() - 1;
  const end = String((start + 1) % 100).padStart(2, '0');
  const begin = String(start % 100).padStart(2, '0');
  return { fy: `${start}-${end}`, short: `${begin}-${end}` };
}

// Wording is a draft (Q-057 (6)); the Hub edits templates later.
const TEMPLATES = [
  {
    key: 'otp',
    channel: 'SMS',
    subject: null,
    body: 'Your atiujjwal verification code is {{code}}. It expires in {{minutes}} minutes.',
  },
  {
    key: 'invite',
    channel: 'EMAIL',
    subject: 'You are invited to {{siteName}}',
    body: 'Hello {{name}}, you have been invited to {{siteName}}. Set your password here: {{link}}',
  },
  {
    key: 'password_reset',
    channel: 'EMAIL',
    subject: 'Reset your password',
    body: 'Hello {{name}}, use this link to reset your password: {{link}}. If you did not ask for it, ignore this email.',
  },
  {
    key: 'enquiry_alert',
    channel: 'EMAIL',
    subject: 'New enquiry on {{siteName}}',
    body: '{{name}} sent an enquiry. Phone: {{phone}}. Email: {{email}}.',
  },
  {
    key: 'invoice_email',
    channel: 'EMAIL',
    subject: 'Invoice {{number}} from {{businessName}}',
    body: 'Hello {{name}}, invoice {{number}} for {{amount}} is attached. Due date: {{dueDate}}.',
  },
] as const;

export async function seedSettings(now: Date = new Date()): Promise<number> {
  const { fy, short } = financialYear(now);
  const series = [
    { kind: 'INVOICE', prefix: `WS/${short}/` },
    { kind: 'CREDIT_NOTE', prefix: `CN/${short}/` },
    { kind: 'RECEIPT', prefix: `RC/${short}/` },
  ] as const;

  return withTenant(authContext(), async (tx) => {
    let created = 0;

    for (const [key, value] of Object.entries(DUMMY_SETTINGS)) {
      if (await tx.setting.findUnique({ where: { key } })) continue;
      await tx.setting.create({ data: { key, value, isDummy: true } });
      await auditCreated(tx, 'Setting', 'setting.create', [key]);
      created += 1;
    }
    if (!(await tx.setting.findUnique({ where: { key: 'invoice.gstEnabled' } }))) {
      await tx.setting.create({
        data: { key: 'invoice.gstEnabled', value: false, isDummy: false },
      });
      await auditCreated(tx, 'Setting', 'setting.create', ['invoice.gstEnabled']);
      created += 1;
    }

    for (const s of series) {
      const where = { financialYear_kind: { financialYear: fy, kind: s.kind } };
      if (await tx.invoiceSeries.findUnique({ where })) continue;
      const row = await tx.invoiceSeries.create({
        data: { financialYear: fy, kind: s.kind, prefix: s.prefix, nextNumber: 1 },
      });
      await auditCreated(tx, 'InvoiceSeries', 'invoice_series.create', [row.id]);
      created += 1;
    }

    for (const t of TEMPLATES) {
      // The unique key has a NULL siteId, which Postgres does not compare, so look first.
      const found = await tx.messageTemplate.findFirst({
        where: { siteId: null, key: t.key, channel: t.channel },
      });
      if (found) continue;
      const row = await tx.messageTemplate.create({
        data: { siteId: null, key: t.key, channel: t.channel, subject: t.subject, body: t.body },
      });
      await auditCreated(tx, 'MessageTemplate', 'message_template.create', [row.id]);
      created += 1;
    }

    return created;
  });
}
