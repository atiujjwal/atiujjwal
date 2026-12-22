// SEC-025, T-P0-10 (D-066): every operation that creates, updates or deletes data is listed here with the
// audit actions it writes. tests/audit-registry.test.ts fails when a server action is missing from this list,
// when an audit() call in src uses an action that is not listed, or when a listed action is never written.

/** Audit action keys: "<entity>.<verb>", the value stored in audit_logs.action. */
export const AUDIT_ACTIONS = [
  'account.email_change',
  'account.password_change',
  'account.update',
  'auth.invite_accept',
  'auth.lockout',
  'auth.login',
  'auth.password_reset',
  'auth_token.create',
  'add_on.create',
  'add_on.update',
  'client.create',
  'client.transfer_ownership',
  'client.update',
  'contact.create',
  'contact.delete',
  'contact.update',
  'credit_pack.create',
  'credit_pack.update',
  'credit_weight.update',
  'mock_outbox.clear',
  'plan.update',
  'plan_version.create',
  'session.create',
  'session.revoke',
  'site_membership.create',
  'site_membership.update',
] as const;

export type AuditAction = (typeof AUDIT_ACTIONS)[number];

export interface RegisteredOperation {
  /** Exported server action name, or the lib function that has no server action yet. */
  name: string;
  kind: 'server-action' | 'lib';
  writes: readonly AuditAction[];
}

export const OPERATIONS: readonly RegisteredOperation[] = [
  {
    name: 'loginAction',
    kind: 'server-action',
    writes: ['auth.login', 'auth.lockout', 'session.create'],
  },
  {
    name: 'otpAction',
    kind: 'server-action',
    writes: ['auth.login', 'session.create', 'session.revoke'],
  },
  { name: 'forgotAction', kind: 'server-action', writes: ['auth_token.create'] },
  { name: 'resetAction', kind: 'server-action', writes: ['auth.password_reset'] },
  { name: 'inviteAction', kind: 'server-action', writes: ['auth.invite_accept'] },
  { name: 'confirmEmailAction', kind: 'server-action', writes: ['account.email_change'] },
  { name: 'profileAction', kind: 'server-action', writes: ['account.update'] },
  { name: 'passwordAction', kind: 'server-action', writes: ['account.password_change'] },
  { name: 'emailAction', kind: 'server-action', writes: ['auth_token.create'] },
  { name: 'signOutAction', kind: 'server-action', writes: ['session.revoke'] },
  { name: 'signOutEverywhereAction', kind: 'server-action', writes: ['session.revoke'] },
  { name: 'clearOutboxAction', kind: 'server-action', writes: ['mock_outbox.clear'] },
  {
    name: 'updateClientAction',
    kind: 'server-action',
    writes: ['client.update', 'contact.create', 'contact.update', 'contact.delete'],
  },
  // P1-02 (PLN-001, PLN-002, CRD-002): the plan catalogue.
  { name: 'savePlanAction', kind: 'server-action', writes: ['plan.update', 'plan_version.create'] },
  { name: 'saveAddOnAction', kind: 'server-action', writes: ['add_on.create', 'add_on.update'] },
  {
    name: 'saveCreditPackAction',
    kind: 'server-action',
    writes: ['credit_pack.create', 'credit_pack.update'],
  },
  { name: 'saveCreditWeightAction', kind: 'server-action', writes: ['credit_weight.update'] },
  // No server action until the P1-08 wizard (Q-059 b).
  { name: 'createClient', kind: 'lib', writes: ['client.create', 'contact.create'] },
  // No server action until the P1 client screens (D-065).
  {
    name: 'transferOwnership',
    kind: 'lib',
    writes: ['client.transfer_ownership', 'site_membership.create', 'site_membership.update'],
  },
];
