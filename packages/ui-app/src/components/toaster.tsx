'use client';
import { Toaster as Sonner, toast } from 'sonner';

// DS-003: toasts. Stays on screen long enough to read; motion follows the browser setting.
export function Toaster() {
  return <Sonner position="bottom-right" closeButton />;
}
export { toast };
