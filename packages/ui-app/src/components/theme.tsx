'use client';
import { Moon, Sun } from 'lucide-react';
import { ThemeProvider as NextThemes, useTheme } from 'next-themes';
import { useEffect, useState, type ReactNode } from 'react';

// DS-001: the Hub defaults to dark, the Dashboard to light.
export function ThemeProvider({
  defaultTheme,
  children,
}: {
  defaultTheme: 'light' | 'dark';
  children: ReactNode;
}) {
  return (
    <NextThemes attribute="class" defaultTheme={defaultTheme} enableSystem={false} disableTransitionOnChange>
      {children}
    </NextThemes>
  );
}

export function ThemeToggle() {
  const { resolvedTheme, setTheme } = useTheme();
  // The theme is only known in the browser; render the icon after mount so server and client match.
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);
  const dark = mounted && resolvedTheme === 'dark';
  return (
    <button
      type="button"
      onClick={() => setTheme(dark ? 'light' : 'dark')}
      aria-label={!mounted ? 'Switch theme' : dark ? 'Switch to light theme' : 'Switch to dark theme'}
      className="motion inline-flex size-11 shrink-0 items-center justify-center rounded-md hover:bg-muted md:size-9"
    >
      {!mounted ? null : dark ? <Sun aria-hidden className="size-4" /> : <Moon aria-hidden className="size-4" />}
    </button>
  );
}
