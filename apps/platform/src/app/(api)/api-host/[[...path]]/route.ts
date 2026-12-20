// What api.* serves: the placeholder at "/" and a 404 for everything else (API-001, API-002, D-059).
import { respond } from '../../../../lib/respond';

export const dynamic = 'force-dynamic';

interface Context {
  params: Promise<{ path?: string[] }>;
}

function notFound(): Response {
  const requestId = crypto.randomUUID();
  return respond(
    requestId,
    { error: { code: 'not_found', message: 'Page not found', requestId } },
    404,
  );
}

export async function GET(_request: Request, { params }: Context): Promise<Response> {
  const { path } = await params;
  if (path) return notFound();
  return respond(crypto.randomUUID(), { service: 'atiujjwal API' });
}

export { notFound as POST, notFound as PUT, notFound as PATCH, notFound as DELETE };
