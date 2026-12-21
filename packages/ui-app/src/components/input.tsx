import type { InputHTMLAttributes } from 'react';
import { cn } from '../lib/cn';

// A11Y-001: callers pair it with a <label>; errors link through aria-describedby.
export function Input({ className, ...props }: InputHTMLAttributes<HTMLInputElement>) {
  return (
    <input
      className={cn(
        'motion min-h-11 w-full rounded-md border border-border bg-card px-3 text-sm text-foreground placeholder:text-muted-foreground aria-[invalid=true]:border-destructive md:min-h-9',
        className,
      )}
      {...props}
    />
  );
}
