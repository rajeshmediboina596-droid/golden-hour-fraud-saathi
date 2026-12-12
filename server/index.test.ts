import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import type { Server } from 'node:http';
import { chatSystem, chatUserPrompt, cleanFields, cleanReply, createApp, readChatBody, scrub } from './index';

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
    expect(await r.json()).toEqual({ ok: true, aiAvailable: false, aiProvider: null, sttAvailable: false, ttsAvailable: false, translateAvailable: false, sarvamStatus: 'no-key', message: 'AI key not set', sarvam: 'Sarvam key not set' });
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
  it('scrubs Indian-script digits, number-before-keyword and "code", but not "pinned"', () => {
    expect(scrub('ओटीपी ४८२९१३ बताया')).toBe('ओटीपी •••••• बताया');
    expect(scrub('482913 OTP tha')).toBe('•••••• OTP tha');
    expect(scrub('code 482913 aaya')).toBe('code •••••• aaya');
    expect(scrub('OTP 4 8 2 9 1 3')).toBe('OTP ••••••');
    expect(scrub('OTP four eight two nine one three bataya')).toBe('OTP •••••• bataya');
    expect(scrub('otp bataya ek do teen chaar')).toBe('otp bataya ••••••');
    expect(scrub('pinned 5000 rupees')).toBe('pinned 5000 rupees');
  });
  it('whitelists and scrubs LLM fields', () => {
    expect(cleanFields({ amount: 5000, timeLabel: 'otp 482913 diya', bank: 'SBI', extra: 'x', utr: 42 })).toEqual({
      amount: 5000,
      bank: 'SBI',
      timeLabel: null,
      fraudType: null,
      fraudsterPhone: null,
      fraudsterUpi: null,
      utr: 42,
    });
    expect(cleanFields(null)).toEqual({});
    expect(cleanFields({ amount: Number.NaN }).amount).toBeNull();
  });
  it('answers malformed or oversized JSON with a small JSON error, no stack trace', async () => {
    for (const [body, status] of [
      ['{bad', 400],
      ['x'.repeat(20_000), 413],
      [JSON.stringify({ text: 'x'.repeat(20_000) }), 413],
    ] as const) {
      const r = await fetch(`${base}/api/chat`, { method: 'POST', headers: { 'content-type': 'application/json' }, body });
      expect(r.status).toBe(status);
      expect(r.headers.get('content-type')).toContain('application/json');
      const text = await r.text();
      expect(text).not.toMatch(/at |node_modules|\\|\//);
    }
  });
});

describe('chat helpers', () => {
  it('answers /api/chat gracefully without a key', async () => {
    const r = await fetch(`${base}/api/chat`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ text: 'hi', lang: 'hi' }) });
    expect(await r.json()).toEqual({ aiAvailable: false, message: 'AI key not set' });
  });
  it('validates and scrubs the chat body', () => {
    expect(readChatBody({ text: '   ' })).toBeUndefined();
    const b = readChatBody({
      text: 'card 4111111111111111',
      lang: 'xx',
      asking: 'bank',
      known: { amount: 5000, junk: { a: 1 } },
      skipped: ['utr', 'nope'],
      history: [{ role: 'user', text: 'pin 1234' }, { role: 'system', text: 'x' }, 42],
    })!;
    expect(b).toEqual({
      text: 'card ••••••',
      lang: 'en',
      asking: 'bank',
      known: { amount: 5000 },
      skipped: ['utr'],
      history: [
        { role: 'user', text: 'pin ••••••' },
        { role: 'assistant', text: 'x' },
      ],
    });
    const prompt = chatUserPrompt(b);
    expect(prompt).toContain('Already collected: {"amount":5000}');
    expect(prompt).toContain("Saathi's last question was about: bank");
    expect(chatSystem('te')).toContain('Telugu, in Telugu script');
  });
  it('cleans replies', () => {
    expect(cleanReply('  **Hello**   there ')).toBe('Hello there');
    expect(cleanReply(42)).toBeUndefined();
    expect(cleanReply('x'.repeat(500))).toBeUndefined();
  });
});
