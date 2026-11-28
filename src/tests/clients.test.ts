import { afterEach, describe, expect, it, vi } from 'vitest';
import { initialAssist, respond } from '../lib/assist';
import { buildAssistRequest, streamAssist } from '../lib/assist/ai';
import { clearTranslationCache, translateText } from '../lib/translate';

const realFetch = globalThis.fetch;
afterEach(() => {
  globalThis.fetch = realFetch;
  clearTranslationCache();
});

const sseResponse = (events: object[], type = 'text/event-stream') =>
  new Response(events.map((e) => `data: ${JSON.stringify(e)}\n\n`).join(''), { status: 200, headers: { 'content-type': type } });

describe('translateText (Sarvam via /api/translate)', () => {
  it('masks before sending, masks the answer, and caches', async () => {
    const spy = vi.fn(async (_u: string | URL | Request, init?: RequestInit) => {
      const b = JSON.parse(String(init?.body));
      expect(b.text).not.toContain('482913');
      expect(b).toMatchObject({ source: 'en-IN', target: 'hi-IN' });
      return new Response(JSON.stringify({ translatedText: 'अनुवाद OTP 482913' }), { status: 200 });
    });
    globalThis.fetch = spy as typeof fetch;
    const a = await translateText('Your OTP 482913 is secret', 'hi', { source: 'en' });
    expect(a).toBe('अनुवाद OTP ••••••');
    await translateText('Your OTP 482913 is secret', 'hi', { source: 'en' });
    expect(spy).toHaveBeenCalledTimes(1);
  });
  it('returns undefined when the key is not set or the call fails', async () => {
    globalThis.fetch = (async () => new Response(JSON.stringify({ translateAvailable: false, message: 'Sarvam key not set' }), { status: 200 })) as typeof fetch;
    expect(await translateText('hello', 'te')).toBeUndefined();
    globalThis.fetch = (async () => new Response('{}', { status: 502 })) as typeof fetch;
    expect(await translateText('hello again', 'te')).toBeUndefined();
    globalThis.fetch = (async () => {
      throw new Error('offline');
    }) as typeof fetch;
    expect(await translateText('hello once more', 'te')).toBeUndefined();
    expect(await translateText('   ', 'te')).toBeUndefined();
  });
});

describe('streamAssist (AI mode)', () => {
  it('builds a masked request with history', () => {
    const s = respond(initialAssist(), 'my phone was stolen', 'en');
    const req = buildAssistRequest(s, 'otp 482913 bhi bataya', 'hi', 'likely: OTP shared');
    expect(req.messages.map((m) => m.role)).toEqual(['user', 'assistant', 'user']);
    expect(req.messages.at(-1)!.text).not.toContain('482913');
    expect(req.context).toBe('likely: OTP shared');
  });
  it('accumulates deltas and returns the masked full reply', async () => {
    globalThis.fetch = (async () => sseResponse([{ delta: 'Call 1930. ' }, { delta: 'OTP 123456 never.' }, { done: true }])) as typeof fetch;
    const seen: string[] = [];
    const out = await streamAssist({ lang: 'en', messages: [{ role: 'user', text: 'help' }] }, (t) => seen.push(t));
    expect(out).toBe('Call 1930. OTP •••••• never.');
    expect(seen).toEqual(['Call 1930. ', 'Call 1930. OTP •••••• never.']);
  });
  it('falls back (undefined) on no key, error events, cut-off streams and network errors', async () => {
    const req = { lang: 'en' as const, messages: [{ role: 'user' as const, text: 'help' }] };
    globalThis.fetch = (async () => new Response(JSON.stringify({ aiAvailable: false }), { status: 200, headers: { 'content-type': 'application/json' } })) as typeof fetch;
    expect(await streamAssist(req, () => undefined)).toBeUndefined();
    globalThis.fetch = (async () => sseResponse([{ delta: 'Hi' }, { error: 'down' }])) as typeof fetch;
    expect(await streamAssist(req, () => undefined)).toBeUndefined();
    globalThis.fetch = (async () => sseResponse([{ delta: 'Hi' }])) as typeof fetch;
    expect(await streamAssist(req, () => undefined)).toBeUndefined();
    globalThis.fetch = (async () => {
      throw new Error('offline');
    }) as typeof fetch;
    expect(await streamAssist(req, () => undefined)).toBeUndefined();
  });
});
