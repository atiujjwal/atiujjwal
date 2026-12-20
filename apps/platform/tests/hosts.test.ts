import { describe, expect, it } from 'vitest';
import { GET, POST } from '../src/app/(api)/api-host/[[...path]]/route';
import { internalPath, unknownHostPath } from '../src/lib/hosts';
import { validEnv } from './valid-env';

const urls = {
  HUB_URL: validEnv.HUB_URL,
  APP_URL: validEnv.APP_URL,
  API_URL: validEnv.API_URL,
};
const to = (host: string | null, path: string) => internalPath(host, path, urls);

describe('SPEC-05 host routing', () => {
  it('serves each host from its own folder', () => {
    expect(to('hub.localhost:3000', '/')).toBe('/hub');
    expect(to('app.localhost:3000', '/')).toBe('/dashboard');
    expect(to('API.localhost:3000', '/v1/x')).toBe('/api-host/v1/x');
  });

  it('keeps internal paths out of reach', () => {
    expect(to('hub.localhost:3000', '/hub')).toBe('/hub/hub');
    expect(to('app.localhost:3000', '/hub')).toBe('/dashboard/hub');
  });

  it('sends an unknown host to the 404 page', () => {
    for (const host of ['localhost:3000', 'hub.localhost:4000', 'evil.test', null]) {
      expect(to(host, '/')).toBe(unknownHostPath);
    }
  });

  it('matches a host that carries its default port', () => {
    const live = { HUB_URL: 'https://hub.x.test', APP_URL: urls.APP_URL, API_URL: urls.API_URL };
    expect(internalPath('hub.x.test:443', '/', live)).toBe('/hub');
  });

  it('answers the health checks on every host (OPS-002)', () => {
    for (const host of ['hub.localhost:3000', 'api.localhost:3000', 'evil.test']) {
      expect(to(host, '/api/health')).toBeNull();
      expect(to(host, '/api/health/deep')).toBeNull();
    }
  });
});

describe('API-001 api host', () => {
  const call = (path?: string[]) =>
    GET(new Request('http://api.localhost:3000'), { params: Promise.resolve({ path }) });

  it('answers "/" with the placeholder', async () => {
    const response = await call();
    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ service: 'atiujjwal API' });
  });

  it('answers anything else with 404 in the error shape and a request ID (API-002)', async () => {
    for (const response of [await call(['nope']), POST()]) {
      const requestId = response.headers.get('X-Request-Id');
      expect(response.status).toBe(404);
      expect(await response.json()).toEqual({
        error: { code: 'not_found', message: 'Page not found', requestId },
      });
    }
  });
});
