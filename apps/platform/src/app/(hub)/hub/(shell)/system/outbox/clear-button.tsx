'use client';
// MOCK-002: Clear needs a confirmation, because it deletes every mock message.
import { Trash2 } from 'lucide-react';
import { useTransition } from 'react';
import { Button, Dialog, DialogClose, DialogContent, DialogTrigger } from '@platform/ui-app';
import { clearOutboxAction } from './actions';

export function ClearButton() {
  const [pending, start] = useTransition();
  return (
    <Dialog>
      <DialogTrigger asChild>
        <Button variant="secondary">
          <Trash2 aria-hidden className="size-4" />
          Clear
        </Button>
      </DialogTrigger>
      <DialogContent
        title="Clear the mock outbox?"
        description="This deletes every mock SMS, WhatsApp, email, OTP, AI and provisioning record. It cannot be undone."
      >
        <div className="flex justify-end gap-2">
          <DialogClose asChild>
            <Button variant="secondary">Cancel</Button>
          </DialogClose>
          <DialogClose asChild>
            <Button variant="destructive" disabled={pending} onClick={() => start(() => clearOutboxAction())}>
              Clear everything
            </Button>
          </DialogClose>
        </div>
      </DialogContent>
    </Dialog>
  );
}
