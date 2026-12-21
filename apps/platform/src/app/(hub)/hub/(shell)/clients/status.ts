import type { StatusTone } from '@platform/ui-app';

export const STATUS_TONE: Record<string, StatusTone> = {
  ACTIVE: 'green',
  SUSPENDED: 'red',
  EXITING: 'amber',
  ARCHIVED: 'grey',
};
export const STATUS_LABEL: Record<string, string> = {
  ACTIVE: 'Active',
  SUSPENDED: 'Suspended',
  EXITING: 'Exiting',
  ARCHIVED: 'Archived',
};
