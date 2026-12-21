// P1-01: one schema for the client form and the server action (platform-app rules). 02 section 3.3 step 1.
// No server-only imports here.
import { z } from 'zod';
import { GST_STATE_CODES } from './gst-states';
import { emailSchema, nameSchema, phoneSchema } from './auth';

/** 02 section 3.3 step 1: GSTIN format. */
export const GSTIN_PATTERN = /^\d{2}[A-Z]{5}\d{4}[A-Z][1-9A-Z]Z[0-9A-Z]$/;

const text = (label: string, max = 200) =>
  z.string().trim().min(1, `Enter ${label}`).max(max);

export const CONTACT_KINDS = ['PRIMARY', 'BILLING', 'TECHNICAL'] as const;

export const contactSchema = z.object({
  /** Present for a saved contact, absent for a new one. */
  id: z.uuid().optional(),
  kind: z.enum(CONTACT_KINDS),
  name: nameSchema,
  email: emailSchema.or(z.literal('')),
  phone: phoneSchema,
});
export type ContactInput = z.infer<typeof contactSchema>;

const clientFields = z.object({
  legalName: text('the legal name'),
  brandName: text('the brand name'),
  // Empty means no GSTIN (optional).
  gstin: z
    .string()
    .trim()
    .toUpperCase()
    .pipe(z.string().regex(GSTIN_PATTERN, 'Enter a valid 15-character GSTIN').or(z.literal(''))),
  addressLine1: text('address line 1'),
  addressLine2: z.string().trim().max(200),
  city: text('the city', 100),
  stateCode: z.string().refine((c) => GST_STATE_CODES.includes(c), 'Choose a state'),
  pincode: z.string().trim().regex(/^\d{6}$/, 'PIN must be 6 digits'),
  notes: z.string().trim().max(5000),
});

/** T-P1-01: the first two digits of the GSTIN must equal the chosen state code. */
function gstinMatchesState(v: { gstin: string; stateCode: string }): boolean {
  return v.gstin === '' || v.gstin.slice(0, 2) === v.stateCode;
}
const STATE_MISMATCH = {
  message: 'GSTIN does not match the chosen state',
  path: ['gstin'],
};

export const clientSchema = clientFields
  .extend({
    contacts: z
      .array(contactSchema)
      .max(10)
      .refine((c) => c.some((x) => x.kind === 'PRIMARY'), 'Add a primary contact'),
  })
  .refine(gstinMatchesState, STATE_MISMATCH);
export type ClientInput = z.infer<typeof clientSchema>;
