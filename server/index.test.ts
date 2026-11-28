import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import type { Server } from 'node:http';
import { createApp, scrub } from './index';

let server: Server;
let base = '';

beforeAll(async () => {
  delete process.env.ANTHROPIC_API_KEY;
  delete process.env.SARVAM_API_KEY;
  server = createApp().listen(0);
  await new Promise((r) => server.once('listening', r));
  const addr = server.address();
  base = `http://localhost:${typeof addr === 'object' && addr ? addr.port : 0}`;
});
afterAll(() => server.close());

describe('server with no API key', () => {
  it('reports health ok and AI unavailable', async () => {
    const r = await fetch(`${base}/api/health`);
    expect(r.status).toBe(200);
    expect(await r.json()).toEqual({ ok: true, aiAvailable: false, aiProvider: null, sttAvailable: false, message: 'AI key not set' });
    expect(r.headers.get('x-content-type-options')).toBe('nosniff');
  });
  it('answers /api/extract gracefully', async () => {
    const r = await fetch(`${base}/api/extract`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ text: 'SBI se 5000 gaye' }) });
    expect(r.status).toBe(200);
    expect(await r.json()).toEqual({ aiAvailable: false, message: 'AI key not set' });
  });
  it('answers /api/stt gracefully without a Sarvam key', async () => {
    const r = await fetch(`${base}/api/stt?lang=hi`, { method: 'POST', headers: { 'content-type': 'audio/webm' }, body: new Uint8Array(2000) });
    expect(r.status).toBe(200);
    expect(await r.json()).toEqual({ sttAvailable: false, message: 'Sarvam key not set' });
  });
  it('404s unknown API routes', async () => {
    expect((await fetch(`${base}/api/nope`)).status).toBe(404);
  });
  it('scrubs OTPs and card numbers before anything could leave the server', () => {
    expect(scrub('otp 123456 and card 4111 1111 1111 1111, utr 633112345678')).toBe('otp •••••• and card ••••••, utr 633112345678');
  });
});
