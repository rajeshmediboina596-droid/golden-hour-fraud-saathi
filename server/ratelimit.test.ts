import type { AddressInfo } from 'node:net';
import type { Server } from 'node:http';
import { afterEach, describe, expect, it } from 'vitest';
import { createApp } from './index';
import { clientKey, limitsFromEnv, routeOf } from './ratelimit';

let server: Server;
afterEach(() => server?.close());
const start = (limits: Parameters<typeof createApp>[0]) => {
  server = createApp(limits).listen(0);
  return `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
};
const post = (base: string, path: string) =>
  fetch(base + path, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ text: 'hi' }) });

describe('rate limits', () => {
  it('per-minute limit returns 429 with Retry-After and JSON', async () => {
    const base = start({ perMinute: 3, perDay: 0, globalPerDay: 0 });
    for (let i = 0; i < 3; i++) expect((await post(base, '/api/extract')).status).toBe(200);
    const r = await post(base, '/api/extract');
    expect(r.status).toBe(429);
    expect(Number(r.headers.get('retry-after'))).toBeGreaterThan(0);
    const j = await r.json();
    expect(j.error).toMatch(/too many/i);
    expect(j.aiAvailable).toBe(false);
  });

  it('health is never limited', async () => {
    const base = start({ perMinute: 1, perDay: 1, globalPerDay: 1 });
    for (let i = 0; i < 5; i++) expect((await fetch(base + '/api/health')).status).toBe(200);
  });

  it('daily AI cap blocks AI routes with a clear message', async () => {
    const base = start({ perMinute: 0, perDay: 2, globalPerDay: 0 });
    expect((await post(base, '/api/extract')).status).toBe(200);
    expect((await post(base, '/api/chat')).status).toBe(200);
    const r = await post(base, '/api/assist');
    expect(r.status).toBe(429);
    expect((await r.json()).error).toMatch(/daily/i);
  });

  it('global daily cap applies across routes', async () => {
    const base = start({ perMinute: 0, perDay: 0, globalPerDay: 1 });
    expect((await post(base, '/api/extract')).status).toBe(200);
    expect((await post(base, '/api/translate')).status).toBe(429);
  });

  it('no limits are applied in tests unless passed in', async () => {
    const base = start(undefined);
    for (let i = 0; i < 80; i++) expect((await post(base, '/api/extract')).status).toBe(200);
  });

  it('reads limits from env with safe defaults', () => {
    expect(limitsFromEnv({})).toEqual({ perMinute: 60, perDay: 150, globalPerDay: 5000 });
    expect(limitsFromEnv({ RATE_LIMIT_PER_MINUTE: '5', AI_DAILY_CAP_PER_IP: 'x', AI_DAILY_CAP_GLOBAL: '0' })).toEqual({ perMinute: 5, perDay: 150, globalPerDay: 0 });
  });

  it('case and trailing-slash variants of an AI route count against the same cap', async () => {
    const base = start({ perMinute: 0, perDay: 2, globalPerDay: 0 });
    expect((await post(base, '/api/extract')).status).toBe(200);
    expect((await post(base, '/API/Extract/')).status).toBe(200);
    expect((await post(base, '/api/EXTRACT')).status).toBe(429);
    expect((await fetch(base + '/API/Health/')).status).toBe(200);
  });

  it('normalises client keys and routes', () => {
    expect(clientKey('::ffff:203.0.113.7')).toBe('203.0.113.7');
    expect(clientKey('2001:db8:1:2:aaaa:bbbb:cccc:dddd')).toBe(clientKey('2001:DB8:1:2::1'));
    expect(clientKey('2001:db8:1:3::1')).not.toBe(clientKey('2001:db8:1:2::1'));
    expect(clientKey(undefined)).toBe('unknown');
    expect(routeOf('/Extract/')).toBe('/extract');
  });
});
