// RBAC-005: roles are data (role + permission keys). These are the seeded defaults: the two matrices in
// SPEC-04, row by row (keys confirmed in D-064). A "Yes" holds both the manage and the read key.
import type { ClientRole, StaffRole } from '@prisma/client';

export type StaffPermission =
  | 'staff.manage'
  | 'platform.settings'
  | 'clients.manage'
  | 'clients.delete'
  | 'clients.view_as'
  | 'clients.view_as_edit'
  | 'sites.deploy'
  | 'schemas.edit'
  | 'billing.manage'
  | 'tickets.manage'
  | 'tickets.read'
  | 'audit.read'
  | 'audit.read_own';

export type ClientPermission =
  | 'users.manage'
  | 'site.settings'
  | 'content.edit'
  | 'enquiries.manage'
  | 'enquiries.read'
  | 'bookings.manage'
  | 'bookings.read'
  | 'chatbot.settings'
  | 'chatbot.knowledge'
  | 'chatbot.transcripts'
  | 'chatbot.read'
  | 'messaging.settings'
  | 'newsletter.send'
  | 'billing.view'
  | 'tickets.manage'
  | 'activity.read';

export type Permission = StaffPermission | ClientPermission;

const ADMIN: StaffPermission[] = [
  'platform.settings',
  'clients.manage',
  'clients.view_as',
  'clients.view_as_edit',
  'sites.deploy',
  'schemas.edit',
  'billing.manage',
  'tickets.manage',
  'tickets.read',
  'audit.read',
  'audit.read_own',
];

export const STAFF_ROLE_PERMISSIONS: Record<StaffRole, readonly StaffPermission[]> = {
  OWNER: [...ADMIN, 'staff.manage', 'clients.delete'],
  ADMIN,
  DEVELOPER: ['sites.deploy', 'schemas.edit', 'clients.view_as', 'tickets.read', 'audit.read_own'],
  SUPPORT: [
    'clients.view_as',
    'clients.view_as_edit',
    'tickets.manage',
    'tickets.read',
    'audit.read_own',
  ],
  ACCOUNTS: ['billing.manage', 'tickets.read', 'audit.read_own'],
};

const CLIENT_ADMIN: ClientPermission[] = [
  'users.manage', // "not owners" is a rule in code (D-064)
  'site.settings',
  'content.edit',
  'enquiries.manage',
  'enquiries.read',
  'bookings.manage',
  'bookings.read',
  'chatbot.settings',
  'chatbot.knowledge',
  'chatbot.transcripts',
  'chatbot.read',
  'messaging.settings',
  'newsletter.send',
  'billing.view',
  'tickets.manage',
  'activity.read',
];

export const CLIENT_ROLE_PERMISSIONS: Record<ClientRole, readonly ClientPermission[]> = {
  CLIENT_OWNER: CLIENT_ADMIN,
  CLIENT_ADMIN,
  EDITOR: ['content.edit', 'chatbot.knowledge', 'newsletter.send', 'tickets.manage'],
  FRONT_DESK: [
    'enquiries.manage',
    'enquiries.read',
    'bookings.manage',
    'bookings.read',
    'chatbot.transcripts',
    'tickets.manage',
  ],
  VIEWER: ['enquiries.read', 'bookings.read', 'chatbot.read'],
};
