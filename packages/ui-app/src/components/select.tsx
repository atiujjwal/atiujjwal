'use client';
import * as RadixSelect from '@radix-ui/react-select';
import { Check, ChevronDown } from 'lucide-react';
import { cn } from '../lib/cn';

export interface SelectOption {
  value: string;
  label: string;
}

export function Select(props: {
  label: string;
  options: SelectOption[];
  value?: string;
  onValueChange?: (value: string) => void;
  placeholder?: string;
  className?: string;
}) {
  return (
    <RadixSelect.Root value={props.value} onValueChange={props.onValueChange}>
      <RadixSelect.Trigger
        aria-label={props.label}
        className={cn(
          'motion inline-flex min-h-11 w-full items-center justify-between gap-2 rounded-md border border-border bg-card px-3 text-sm md:min-h-9',
          props.className,
        )}
      >
        <RadixSelect.Value placeholder={props.placeholder} />
        <ChevronDown aria-hidden className="size-4 text-muted-foreground" />
      </RadixSelect.Trigger>
      <RadixSelect.Portal>
        <RadixSelect.Content
          position="popper"
          sideOffset={4}
          className="z-50 min-w-[var(--radix-select-trigger-width)] rounded-md border border-border bg-card p-1 shadow-md"
        >
          <RadixSelect.Viewport>
            {props.options.map((o) => (
              <RadixSelect.Item
                key={o.value}
                value={o.value}
                className="flex min-h-11 cursor-pointer items-center justify-between gap-2 rounded-sm px-2 text-sm outline-none data-[highlighted]:bg-muted md:min-h-8"
              >
                <RadixSelect.ItemText>{o.label}</RadixSelect.ItemText>
                <RadixSelect.ItemIndicator>
                  <Check aria-hidden className="size-4" />
                </RadixSelect.ItemIndicator>
              </RadixSelect.Item>
            ))}
          </RadixSelect.Viewport>
        </RadixSelect.Content>
      </RadixSelect.Portal>
    </RadixSelect.Root>
  );
}
