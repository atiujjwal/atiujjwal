'use client';
import * as RadixDialog from '@radix-ui/react-dialog';
import { X } from 'lucide-react';
import type { ReactNode } from 'react';
import { cn } from '../lib/cn';

export const Dialog = RadixDialog.Root;
export const DialogTrigger = RadixDialog.Trigger;
export const DialogClose = RadixDialog.Close;

interface ContentProps {
  title: string;
  description?: string;
  children: ReactNode;
  /** "dialog" is centred; "drawer" slides in from the left (menus) or right. */
  side?: 'dialog' | 'left' | 'right';
}

// DS-003: dialog and drawer share one primitive. The title gives the screen-reader name (A11Y-001).
export function DialogContent({ title, description, children, side = 'dialog' }: ContentProps) {
  return (
    <RadixDialog.Portal>
      <RadixDialog.Overlay className="fixed inset-0 z-40 bg-black/50" />
      <RadixDialog.Content
        {...(description ? {} : { 'aria-describedby': undefined })}
        className={cn(
          'fixed z-50 bg-card p-6 text-foreground shadow-lg',
          side === 'dialog' &&
            'top-1/2 left-1/2 w-[calc(100%-2rem)] max-w-md -translate-x-1/2 -translate-y-1/2 rounded-lg border border-border',
          side === 'left' && 'inset-y-0 left-0 w-72 max-w-[85%] overflow-y-auto border-r border-border',
          side === 'right' && 'inset-y-0 right-0 w-96 max-w-[90%] overflow-y-auto border-l border-border',
        )}
      >
        <RadixDialog.Title className="text-base font-semibold">{title}</RadixDialog.Title>
        {description ? (
          <RadixDialog.Description className="mt-1 text-sm text-muted-foreground">
            {description}
          </RadixDialog.Description>
        ) : null}
        <div className="mt-4">{children}</div>
        <RadixDialog.Close
          aria-label="Close"
          className="absolute top-3 right-3 inline-flex size-11 items-center justify-center rounded-md hover:bg-muted md:size-8"
        >
          <X aria-hidden className="size-4" />
        </RadixDialog.Close>
      </RadixDialog.Content>
    </RadixDialog.Portal>
  );
}
