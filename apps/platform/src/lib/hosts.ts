// SPEC-05: hub.* is the Hub, app.* the Dashboard, api.* the API, all in one app (D-058).

export interface HostUrls {
  HUB_URL: string;
  APP_URL: string;
  API_URL: string;
}

// The health checks answer on every host, so an uptime monitor can use any address (D-058).
const anyHostPaths = new Set(['/api/health', '/api/health/deep']);

// No route lives under a folder starting with "_", so this always ends on the 404 page.
export const unknownHostPath = '/_unknown-host';

const segments = [
  ['HUB_URL', '/hub'],
  ['APP_URL', '/dashboard'],
  ['API_URL', '/api-host'],
] as const;

// Returns the internal path to serve, or null to serve the path as requested.
export function internalPath(host: string | null, pathname: string, urls: HostUrls): string | null {
  if (anyHostPaths.has(pathname)) return null;
  const name = host?.toLowerCase().replace(/:(80|443)$/, '');
  const match = segments.find(([key]) => new URL(urls[key]).host === name);
  if (!match) return unknownHostPath;
  // Typing an internal path gives /hub/hub and so on, which does not exist.
  return pathname === '/' ? match[1] : `${match[1]}${pathname}`;
}
