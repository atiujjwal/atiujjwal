// API-002: every request gets a new requestId, returned in X-Request-Id and written to the logs.
export function respond(requestId: string, body: object, status = 200): Response {
  return Response.json(body, {
    status,
    headers: { 'X-Request-Id': requestId, 'Cache-Control': 'no-store' },
  });
}
