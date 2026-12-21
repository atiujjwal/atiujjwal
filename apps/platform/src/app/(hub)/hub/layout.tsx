import type { ReactNode } from 'react';
import { ThemeProvider, Toaster } from '@platform/ui-app';

// DS-001: the Hub defaults to dark.
export default function HubLayout({ children }: { children: ReactNode }) {
  return (
    <ThemeProvider defaultTheme="dark">
      {children}
      <Toaster />
    </ThemeProvider>
  );
}
