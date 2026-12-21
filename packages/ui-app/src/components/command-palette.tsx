'use client';
import { Command } from 'cmdk';
import { useEffect, useState } from 'react';

export interface PaletteItem {
  id: string;
  label: string;
  group: string;
  /** Called when chosen. Unbuilt actions pass nothing and are shown disabled. */
  onSelect?: () => void;
}

// DS-003, UX-H01: opens with Ctrl/Cmd + K. `open` can also be driven from outside (the search box).
export function CommandPalette(props: {
  items: PaletteItem[];
  open: boolean;
  onOpenChange: (open: boolean) => void;
  placeholder?: string;
}) {
  const { open, onOpenChange } = props;
  const [query, setQuery] = useState('');

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        onOpenChange(!open);
      }
    }
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [open, onOpenChange]);

  const groups = [...new Set(props.items.map((i) => i.group))];
  return (
    <Command.Dialog
      open={open}
      onOpenChange={(next) => {
        if (!next) setQuery('');
        onOpenChange(next);
      }}
      label="Command palette"
      overlayClassName="fixed inset-0 z-40 bg-black/50"
      contentClassName="fixed top-[15%] left-1/2 z-50 w-[calc(100%-2rem)] max-w-lg -translate-x-1/2 overflow-hidden rounded-lg border border-border bg-card text-foreground shadow-lg"
    >
      <Command.Input
        value={query}
        onValueChange={setQuery}
        placeholder={props.placeholder ?? 'Type a command'}
        className="min-h-11 w-full border-b border-border bg-transparent px-4 text-sm outline-none placeholder:text-muted-foreground"
      />
      <Command.List className="max-h-80 overflow-y-auto p-2">
        <Command.Empty className="p-4 text-center text-sm text-muted-foreground">
          Nothing found
        </Command.Empty>
        {groups.map((group) => (
          <Command.Group
            key={group}
            heading={group}
            className="text-xs text-muted-foreground [&_[cmdk-group-heading]]:px-2 [&_[cmdk-group-heading]]:py-1"
          >
            {props.items
              .filter((i) => i.group === group)
              .map((i) => (
                <Command.Item
                  key={i.id}
                  value={i.label}
                  disabled={!i.onSelect}
                  onSelect={() => {
                    onOpenChange(false);
                    i.onSelect?.();
                  }}
                  className="flex min-h-11 cursor-pointer items-center rounded-sm px-2 text-sm text-foreground data-[disabled=true]:opacity-50 data-[selected=true]:bg-muted md:min-h-8"
                >
                  {i.label}
                </Command.Item>
              ))}
          </Command.Group>
        ))}
      </Command.List>
    </Command.Dialog>
  );
}
