// MOCK-002: one saved email, for the iframe on /system/outbox. Staff only, never in production.
import { readEmailFile } from '@platform/adapters';
import { requireSession } from '../../../../../../../lib/auth/request';
import { mayViewOutbox } from '../../../../../../../lib/outbox';

export async function GET(_request: Request, ctx: { params: Promise<{ file: string }> }) {
  const session = await requireSession();
  if (!mayViewOutbox(session)) return new Response('Not found', { status: 404 });
  const html = readEmailFile((await ctx.params).file);
  if (html === null) return new Response('Not found', { status: 404 });
  return new Response(html, {
    headers: {
      'content-type': 'text/html; charset=utf-8',
      // No scripts, no forms, no outside loads, even if the page is opened on its own.
      'content-security-policy': "sandbox; default-src 'none'; img-src data: https:; style-src 'unsafe-inline'",
      'x-content-type-options': 'nosniff',
      'cache-control': 'no-store',
    },
  });
}
