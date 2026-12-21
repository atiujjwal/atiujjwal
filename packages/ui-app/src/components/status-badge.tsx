import { CheckCircle2, CircleDashed, Clock, Info, XCircle } from 'lucide-react';
import type { ReactNode } from 'react';
import { cn } from '../lib/cn';

// DS-004: fixed meanings; never colour alone, always an icon and a label.
export const STATUS_TONES = ['green', 'amber', 'red', 'blue', 'grey'] as const;
export type StatusTone = (typeof STATUS_TONES)[number];

const ICONS = {
  green: CheckCircle2,
  amber: Clock,
  red: XCircle,
  blue: Info,
  grey: CircleDashed,
} as const;

const TONE_CLASS: Record<StatusTone, string> = {
  green: 'bg-status-green-bg text-status-green',
  amber: 'bg-status-amber-bg text-status-amber',
  red: 'bg-status-red-bg text-status-red',
  blue: 'bg-status-blue-bg text-status-blue',
  grey: 'bg-status-grey-bg text-status-grey',
};

export function StatusBadge({ tone, children }: { tone: StatusTone; children: ReactNode }) {
  const Icon = ICONS[tone];
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-medium',
        TONE_CLASS[tone],
      )}
    >
      <Icon aria-hidden className="size-3.5" />
      {children}
    </span>
  );
}

/** Plain badge for counts and tags. */
export function Badge({ children }: { children: ReactNode }) {
  return (
    <span className="rounded-full bg-muted px-2 py-0.5 text-xs font-medium text-muted-foreground">
      {children}
    </span>
  );
}
